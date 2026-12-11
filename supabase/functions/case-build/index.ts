/**
 * E-33c (D-53, ops/design/AI-CASE-BUILDER.md): the case-build Edge Function. Takes a de-identified plan, rechecks it,
 * calls Claude with the server's own prompt and schema, and returns the model's JSON, its stop reason and token use.
 * The app validates and merges the result (expo/content/ai/caseBuild.ts).
 *
 * Callers (C-22b): a signed-in resident sends their Supabase access token (`Authorization: Bearer …`, which
 * supabase.functions.invoke adds); the call is checked against the monthly budget (D-21) and charged to public.ai_usage.
 * The capped evaluation sends `x-gas-eval-token` instead and is not metered; GAS_EVAL_TOKEN is set on gas-dev only and
 * never on gas-prod (C-31 removes the path before release builds).
 *
 * Secrets (Supabase dashboard, Edge Functions > Secrets): ANTHROPIC_API_KEY (this project's workspace key), GAS_EVAL_TOKEN
 * (gas-dev only), GAS_DAILY_CEILING_USD (optional: the whole project's model spend per UTC day, default $10, L-25).
 * SUPABASE_URL and the project's keys are Supabase's own defaults. Deployed with JWT verification off, because this file
 * verifies the token itself. Request and response bodies are never logged.
 */
import Anthropic from "npm:@anthropic-ai/sdk@1.18.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import data from "../_shared/caseBuild.json" with { type: "json" };
import {
  buildRequest,
  type CaseBuildData,
  checkInput,
  sameToken,
} from "../_shared/request.ts";
import { dailyCeiling } from "../_shared/meter.ts";
import {
  type ChargeDeps,
  identify,
  meterAfter,
  reserve,
  usageRow,
} from "../_shared/charge.ts";

const MAX_BODY = 20_000;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Fingerprint of the prompt and schema, returned with every answer so the evaluation can confirm the deployed copy
// matches the repository (expo/scripts/eval-ai.ts computes the same).
const d = data as CaseBuildData;
const bytes = new TextEncoder().encode(d.system + JSON.stringify(d.schema));
const promptHash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
  .map((b) => b.toString(16).padStart(2, "0"))
  .join("")
  .slice(0, 16);

const client = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") ?? "" });

// Supabase's default secrets: the new key sets (JSON, name -> key) when present, else the legacy single keys.
const key = (set: string, legacy: string) => {
  try {
    const v = JSON.parse(Deno.env.get(set) ?? "{}").default;
    if (typeof v === "string" && v) return v;
  } catch {
    // fall through to the legacy key
  }
  return Deno.env.get(legacy) ?? "";
};
const url = Deno.env.get("SUPABASE_URL") ?? "";
const publishable = key("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const secret = key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const noSession = { persistSession: false, autoRefreshToken: false };
const admin = url && secret ? createClient(url, secret, { auth: noSession }) : null;

const deps: ChargeDeps = {
  verify: async (jwt) => {
    if (!admin) return null;
    const { data, error } = await admin.auth.getUser(jwt);
    return error || !data.user ? null : data.user.id;
  },
  // Run as the resident, so ai_usage's own read policy decides which rows count.
  spent: async (jwt) => {
    const asUser = createClient(url, publishable, {
      auth: noSession,
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });
    const { data, error } = await asUser.rpc("ai_month_spend");
    if (error) throw new Error(error.code ?? "rpc failed");
    return Number(data ?? 0);
  },
  // L-25: every account's spend today, read with the server key (the function is not executable by residents).
  spentToday: async () => {
    if (!admin) throw new Error("no admin client");
    const { data, error } = await admin.rpc("ai_day_spend_all");
    if (error) throw new Error(error.code ?? "rpc failed");
    return Number(data ?? 0);
  },
  record: async (row) => {
    if (!admin) throw new Error("no admin client");
    const { error } = await admin.from("ai_usage").insert(row);
    if (error) throw new Error(error.code ?? "insert failed");
  },
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!Deno.env.get("ANTHROPIC_API_KEY"))
    return json({ error: "server not configured" }, 503);

  // Who is calling: the evaluation (gas-dev only, unmetered) or a signed-in resident.
  const evalToken = Deno.env.get("GAS_EVAL_TOKEN");
  const given = req.headers.get("x-gas-eval-token");
  let caller: { userId: string; jwt: string } | null = null;
  if (given !== null) {
    if (!evalToken || !sameToken(evalToken, given))
      return json({ error: "unauthorized" }, 401);
  } else {
    if (!url || !publishable || !admin)
      return json({ error: "server not configured" }, 503);
    const who = await identify(deps, req.headers.get("Authorization"));
    if (!who.ok) return json(who.body, who.status);
    caller = { userId: who.userId, jwt: who.jwt };
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "body too large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "body must be JSON" }, 400);
  }
  const input = checkInput(d, body);
  if (!input.ok) return json({ error: input.error }, input.status);
  const model = input.call.model;
  const price = d.prices?.[model];

  let spentBefore = 0;
  if (caller) {
    const inputChars = d.system.length + JSON.stringify(d.schema).length + raw.length;
    const dayCap = dailyCeiling(Deno.env.get("GAS_DAILY_CEILING_USD"));
    const r = await reserve(deps, caller.jwt, price, inputChars, d.maxTokens, new Date(), dayCap);
    if (!r.ok) return json(r.body, r.status);
    spentBefore = r.decision.spentUsd;
  }

  try {
    // deno-lint-ignore no-explicit-any
    const msg = await client.messages.create(buildRequest(d, input.call) as any);
    const text = msg.content.find((b) => b.type === "text");
    let meter: { level: string; remainingUsd: number; charged: boolean } | undefined;
    if (caller && price) {
      // Charged at the requested model's price; the row is written before the answer goes back. Nothing is logged
      // (E-33c), so a failed write is reported in the answer instead and the paid-for answer is still returned.
      const row = usageRow(caller.userId, "case-build", model, price, msg.usage);
      let charged = true;
      try {
        await deps.record(row);
      } catch {
        charged = false;
      }
      meter = { ...meterAfter(spentBefore, row.cost_usd, new Date()), charged };
    }
    return json({
      version: d.version,
      promptHash,
      model: msg.model,
      stop_reason: msg.stop_reason,
      text: text && text.type === "text" ? text.text : "",
      usage: msg.usage,
      ...(meter ? { meter } : {}),
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError)
      return json({ error: "model call failed", status: e.status ?? 0 }, 502);
    return json({ error: "model call failed" }, 502);
  }
});
