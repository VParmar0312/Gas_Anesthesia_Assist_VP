/**
 * E-33c (D-53, ops/design/AI-CASE-BUILDER.md): the case-build Edge Function. Takes a de-identified plan, rechecks it,
 * calls Claude with the server's own prompt and schema, and returns the model's JSON, its stop reason and token use.
 * The app validates and merges the result (expo/content/ai/caseBuild.ts).
 *
 * Callers (C-22b): a signed-in resident sends their Supabase access token (`Authorization: Bearer …`, which
 * supabase.functions.invoke adds); the call is checked against the monthly budget (D-21) and charged to public.ai_usage.
 * The capped evaluation sends `x-gas-eval-token` instead; it has no monthly budget or request cap, but (C-31a) it is held
 * against the all-accounts daily ceiling like any call and charged to public.ai_usage with user_id null
 * (public.ai_hold_eval). C-31: that header counts only where
 * GAS_ALLOW_EVAL_TOKEN is exactly "true" and GAS_EVAL_TOKEN is set (gas-dev only); anywhere else it is ignored and the
 * request needs a resident's token (callerKind in _shared/request.ts). The app never sends the header.
 *
 * Secrets (Supabase dashboard, Edge Functions > Secrets): ANTHROPIC_API_KEY (this project's workspace key),
 * GAS_ALLOW_EVAL_TOKEN and GAS_EVAL_TOKEN (gas-dev only; gas-prod must never set either), GAS_DAILY_CEILING_USD
 * (optional: the whole project's model spend per UTC day, default $10, L-25), GAS_DAILY_REQUEST_CAP (optional: model
 * calls per resident per UTC day, default 60, C-14).
 * SUPABASE_URL and the project's keys are Supabase's own defaults. Deployed with JWT verification off, because this file
 * verifies the token itself. Request and response bodies are never logged.
 */
import Anthropic from "npm:@anthropic-ai/sdk@1.18.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import data from "../_shared/caseBuild.json" with { type: "json" };
import {
  buildRequest,
  type CaseBuildData,
  callerKind,
  checkInput,
} from "../_shared/request.ts";
import { dailyCeiling, dailyRequestCap } from "../_shared/meter.ts";
import { MAX_BODY_BYTES, readCapped } from "../_shared/body.ts";
import { releasable } from "../_shared/release.ts";
import {
  type ChargeDeps,
  hold,
  holdEval,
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
  // L-29: the check and a worst-case row in one locked transaction (public.ai_hold), then the real cost after.
  hold: async (a) => {
    if (!admin) throw new Error("no admin client");
    const { data, error } = await admin.rpc("ai_hold", {
      p_user: a.userId,
      p_task: a.task,
      p_model: a.model,
      p_worst: a.worstUsd,
      p_month_ceiling: a.monthCeilingUsd,
      p_day_ceiling: a.dayCeilingUsd,
      p_day_requests: a.dayRequestCap,
    });
    if (error) throw new Error(error.code ?? "rpc failed");
    const r = Array.isArray(data) ? data[0] : data;
    if (!r) throw new Error("no hold");
    return {
      allowed: r.allowed === true,
      scope:
        r.scope === "requests"
          ? "requests"
          : r.scope === "day"
            ? "day"
            : r.scope === "month"
              ? "month"
              : null,
      monthSpentUsd: Number(r.month_spent),
      holdId: r.hold_id === null ? null : Number(r.hold_id),
    };
  },
  // C-31a: the evaluation's hold, against the day ceiling only, with a row that belongs to no account.
  holdEval: async (a) => {
    if (!admin) throw new Error("no admin client");
    const { data, error } = await admin.rpc("ai_hold_eval", {
      p_task: a.task,
      p_model: a.model,
      p_worst: a.worstUsd,
      p_day_ceiling: a.dayCeilingUsd,
    });
    if (error) throw new Error(error.code ?? "rpc failed");
    const r = Array.isArray(data) ? data[0] : data;
    if (!r) throw new Error("no hold");
    return {
      allowed: r.allowed === true,
      scope: r.scope === "day" ? "day" : null,
      holdId: r.hold_id === null ? null : Number(r.hold_id),
    };
  },
  settle: async (holdId, row) => {
    if (!admin) throw new Error("no admin client");
    const update = admin
      .from("ai_usage")
      .update({
        input_tokens: row.input_tokens,
        cache_read_tokens: row.cache_read_tokens,
        cache_write_tokens: row.cache_write_tokens,
        output_tokens: row.output_tokens,
        cost_usd: row.cost_usd,
      })
      .eq("id", holdId);
    // An evaluation row (user_id null) is matched with IS NULL: `eq` would compare with the text "null".
    const { error } = await (row.user_id === null
      ? update.is("user_id", null)
      : update.eq("user_id", row.user_id));
    if (error) throw new Error(error.code ?? "update failed");
  },
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!Deno.env.get("ANTHROPIC_API_KEY"))
    return json({ error: "server not configured" }, 503);

  // Who is calling (C-31): a signed-in resident, or the evaluation only where GAS_ALLOW_EVAL_TOKEN is "true" (gas-dev).
  const kind = callerKind(
    Deno.env.get("GAS_ALLOW_EVAL_TOKEN"),
    Deno.env.get("GAS_EVAL_TOKEN"),
    req.headers.get("x-gas-eval-token"),
  );
  let caller: { userId: string; jwt: string } | null = null;
  if (kind === "refuse") return json({ error: "unauthorized" }, 401);
  // C-31a: the evaluation is held and charged too, so it needs the server key as much as a resident's call does.
  if (kind === "eval" && !admin)
    return json({ error: "server not configured" }, 503);
  if (kind === "user") {
    if (!url || !publishable || !admin)
      return json({ error: "server not configured" }, 503);
    const who = await identify(deps, req.headers.get("Authorization"));
    if (!who.ok) return json(who.body, who.status);
    caller = { userId: who.userId, jwt: who.jwt };
  }

  // C-14: a declared or streamed size over MAX_BODY_BYTES is refused before the body is buffered; then the old
  // character limit still applies to the decoded text.
  const read = await readCapped(req, MAX_BODY_BYTES);
  if (!read.ok) return json({ error: read.error }, read.status);
  const raw = read.text;
  if (raw.length > MAX_BODY) return json({ error: "body too large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "body must be JSON" }, 400);
  }
  const input = checkInput(d, body, kind);
  if (!input.ok) return json({ error: input.error }, input.status);
  const model = input.call.model;
  const price = d.prices?.[model];

  let spentBefore = 0;
  let holdId: number | null = null;
  let heldUsd = 0;
  const inputChars = d.system.length + JSON.stringify(d.schema).length + raw.length;
  const dayCap = dailyCeiling(Deno.env.get("GAS_DAILY_CEILING_USD"));
  // The task the row is charged under: the resident's call, or the evaluation's (whose row has no user_id).
  const task = caller ? "case-build" : "case-build-eval";
  if (caller) {
    const r = await reserve(deps, caller.jwt, price, inputChars, d.maxTokens, new Date(), dayCap);
    if (!r.ok) return json(r.body, r.status);
    const requestCap = dailyRequestCap(Deno.env.get("GAS_DAILY_REQUEST_CAP"));
    const h = await hold(deps, caller.userId, "case-build", model, r.worstUsd, new Date(), dayCap, requestCap);
    if (!h.ok) return json(h.body, h.status);
    spentBefore = h.spentUsd;
    holdId = h.holdId;
    heldUsd = r.worstUsd;
  } else {
    // C-31a: the evaluation (kind "eval") counts against the shared daily ceiling, atomically with residents' holds.
    const h = await holdEval(deps, task, model, price, inputChars, d.maxTokens, new Date(), dayCap);
    if (!h.ok) return json(h.body, h.status);
    holdId = h.holdId;
    heldUsd = h.worstUsd;
  }

  try {
    // deno-lint-ignore no-explicit-any
    const msg = await client.messages.create(buildRequest(d, input.call) as any);
    const text = msg.content.find((b) => b.type === "text");
    let meter: { level: string; remainingUsd: number; charged: boolean } | undefined;
    if (price && holdId !== null) {
      // Charged at the requested model's price: the hold is corrected to the real cost before the answer goes back.
      // Nothing is logged (E-33c). If the correction fails the hold keeps the worst case, so the call is still
      // charged (over, never under) and the paid-for answer is returned. The evaluation's row has no user (C-31a)
      // and its answer carries no meter: it has no monthly budget.
      const row = usageRow(caller ? caller.userId : null, task, model, price, msg.usage);
      let chargedUsd = row.cost_usd;
      try {
        await deps.settle(holdId, row);
      } catch {
        chargedUsd = Math.max(heldUsd, row.cost_usd);
      }
      if (caller)
        meter = { ...meterAfter(spentBefore, chargedUsd, new Date()), charged: true };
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
    if (e instanceof Anthropic.APIError) {
      // S-034e: only an API answer refusing the request (status 400-499: no answer, nothing billed) releases the hold.
      // A connection error, timeout, abort or 5xx answer (all APIError subclasses or statuses) may have been served,
      // so it keeps the hold at the worst case, as does any other failure.
      if (holdId !== null && releasable(e, Anthropic)) {
        try {
          const zero = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
          await deps.settle(holdId, usageRow(caller ? caller.userId : null, task, model, zero, {}));
        } catch {
          // Left at the worst case: overcounts, never undercounts.
        }
      }
      return json({ error: "model call failed", status: e.status ?? 0 }, 502);
    }
    return json({ error: "model call failed" }, 502);
  }
});
