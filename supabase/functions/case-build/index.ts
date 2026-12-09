/**
 * E-33c (D-53, ops/design/AI-CASE-BUILDER.md): the case-build Edge Function. Takes a de-identified plan, rechecks it,
 * calls Claude with the server's own prompt and schema, and returns the model's JSON, its stop reason and token use.
 * The app validates and merges the result (expo/content/ai/caseBuild.ts).
 *
 * Secrets (Supabase dashboard, Edge Functions > Secrets): ANTHROPIC_API_KEY (this project's workspace key) and, on
 * gas-dev only, GAS_EVAL_TOKEN for the capped evaluation. Resident sign-in (C-03) and the per-user meter (C-22)
 * replace the token before any build reaches users. Request and response bodies are never logged.
 */
import Anthropic from "npm:@anthropic-ai/sdk@1.18.0";
import data from "../_shared/caseBuild.json" with { type: "json" };
import {
  buildRequest,
  type CaseBuildData,
  checkInput,
  sameToken,
} from "../_shared/request.ts";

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

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const token = Deno.env.get("GAS_EVAL_TOKEN");
  const given = req.headers.get("x-gas-eval-token");
  if (!token || !given || !sameToken(token, given))
    return json({ error: "unauthorized" }, 401);
  if (!Deno.env.get("ANTHROPIC_API_KEY"))
    return json({ error: "server not configured" }, 503);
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
  try {
    // deno-lint-ignore no-explicit-any
    const msg = await client.messages.create(buildRequest(d, input.call) as any);
    const text = msg.content.find((b) => b.type === "text");
    return json({
      version: d.version,
      promptHash,
      model: msg.model,
      stop_reason: msg.stop_reason,
      text: text && text.type === "text" ? text.text : "",
      usage: msg.usage,
    });
  } catch (e) {
    if (e instanceof Anthropic.APIError)
      return json({ error: "model call failed", status: e.status ?? 0 }, 502);
    return json({ error: "model call failed" }, 502);
  }
});
