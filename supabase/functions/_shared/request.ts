/**
 * E-33c: the case-build server's own checks and request body. Pure, so the app's tests can run it against the app's
 * builder (expo/tests/case-build-server.test.ts). `data` is caseBuild.json, generated from the app.
 *
 * The client sends only the de-identified plan, the staff names it keeps and the setup ids it offers; never a prompt.
 * The server rechecks the text for identifiers (D-07) and refuses it rather than cleaning it, so the device stays
 * the place where identifiers are removed and shown to the resident.
 */
import { findIdentifiers } from "./deidentify.ts";

export type CaseBuildData = {
  version: string;
  models: string[];
  /** C-22b: dollars per million tokens for each model in `models` (generated from expo/content/ai/pricing.ts). */
  prices?: Record<
    string,
    { input: number; output: number; cacheRead: number; cacheWrite: number }
  >;
  maxTokens: number;
  planChars: number;
  candidates: number;
  system: string;
  schema: unknown;
};

/** A setup the device offers: its id and title. The device rejects any id it did not offer, so the server checks form. */
export type Candidate = { id: string; title: string };

export type CaseBuildCall = {
  clean: string;
  staff: string[];
  candidates: Candidate[];
  model: string;
  effort: "low" | "medium";
};

export type InputCheck =
  | { ok: true; call: CaseBuildCall }
  | { ok: false; status: 400 | 422; error: string };

const MAX_STAFF = 40;
const MAX_NAME = 60;
const MAX_TITLE = 200;

export function checkInput(data: CaseBuildData, body: unknown): InputCheck {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const clean = b.clean;
  if (typeof clean !== "string" || !clean.trim())
    return { ok: false, status: 400, error: "clean text required" };
  if (clean.length > data.planChars)
    return { ok: false, status: 400, error: "plan too long" };
  const staff = Array.isArray(b.staff) ? b.staff : [];
  if (
    staff.length > MAX_STAFF ||
    !staff.every((s) => typeof s === "string" && s.trim() && s.length <= MAX_NAME)
  )
    return { ok: false, status: 400, error: "bad staff list" };
  const candidates = Array.isArray(b.candidates) ? b.candidates : [];
  if (
    candidates.length > data.candidates ||
    !candidates.every(
      (c) =>
        c &&
        typeof c.id === "string" &&
        /^setup-[a-z0-9-]{1,60}$/.test(c.id) &&
        typeof c.title === "string" &&
        c.title.trim() &&
        c.title.length <= MAX_TITLE &&
        !/[<>\n]/.test(c.title),
    )
  )
    return { ok: false, status: 400, error: "bad candidate list" };
  const model = b.model === undefined ? data.models[0] : b.model;
  if (typeof model !== "string" || !data.models.includes(model))
    return { ok: false, status: 400, error: "model not allowed" };
  const effort = b.effort === undefined ? "low" : b.effort;
  if (effort !== "low" && effort !== "medium")
    return { ok: false, status: 400, error: "effort not allowed" };
  // Each text is checked on its own: joined, a name at the end of the plan runs into the first title.
  const texts = [clean, ...(candidates as Candidate[]).map((c) => c.title)];
  if (texts.some((t) => findIdentifiers(t, staff as string[]).length))
    return { ok: false, status: 422, error: "identifiers found; de-identify on the device first" };
  return {
    ok: true,
    call: {
      clean,
      staff: staff as string[],
      candidates: (candidates as Candidate[]).map(({ id, title }) => ({ id, title })),
      model,
      effort,
    },
  };
}

const planForModel = (clean: string, max: number) =>
  clean.replace(/<\/?\s*plan\s*>/gi, " ").slice(0, max);

export function buildRequest(data: CaseBuildData, c: CaseBuildCall) {
  const staff = c.staff.length ? c.staff.join(", ") : "none";
  const setups = c.candidates.length
    ? c.candidates.map((x) => `- ${x.id}: ${x.title}`).join("\n")
    : "- none";
  return {
    model: c.model,
    max_tokens: data.maxTokens,
    system: [
      { type: "text" as const, text: data.system, cache_control: { type: "ephemeral" as const } },
    ],
    messages: [
      {
        role: "user" as const,
        content: `Staff names: ${staff}\nCandidate setups:\n${setups}\n<plan>\n${planForModel(c.clean, data.planChars)}\n</plan>`,
      },
    ],
    output_config: {
      effort: c.effort,
      format: { type: "json_schema" as const, schema: data.schema },
    },
  };
}

/** Constant-time comparison for the dev evaluation token. */
export function sameToken(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++)
    diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/**
 * C-31: who may call case-build. A signed-in resident ("user": the caller must then pass identify(), which needs a
 * valid Supabase access token, and is metered) is the default and the only path on gas-prod. The capped evaluation
 * (expo/scripts/eval-ai.ts) sends `x-gas-eval-token` instead; that header is honoured only when the project sets
 * GAS_ALLOW_EVAL_TOKEN to exactly "true" AND GAS_EVAL_TOKEN to the token. Otherwise the header is ignored and the
 * request needs a resident's token like any other. gas-prod must never set either secret. A wrong token while the path
 * is on is refused, so a guess never falls through to a different path.
 */
export type CallerKind = "user" | "eval" | "refuse";

export function callerKind(
  allowEval: string | undefined,
  evalToken: string | undefined,
  given: string | null,
): CallerKind {
  if (allowEval !== "true" || !evalToken || given === null) return "user";
  return sameToken(evalToken, given) ? "eval" : "refuse";
}
