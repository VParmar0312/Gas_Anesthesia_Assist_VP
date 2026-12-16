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
  /**
   * C-23 (ADR-005 §3): task → model and effort, generated from expo/content/ai/caseBuild.ts (CASE_BUILD_ROUTES). A
   * resident's call runs on its task's route; a route that is missing or names a model outside `models` falls back to
   * models[0] at low effort. `escalate` (ADR-005 §3, "when schema validation fails twice"): after `after` answers on
   * the routed model that fail the server's schema check, one more call on `escalate.model` (see _shared/attempts.ts).
   */
  routes?: Record<
    string,
    { model: string; effort: string; escalate?: { model: string; after: number } }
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
  /**
   * C-23: present only on a resident's call whose route escalates; the evaluation runs on the model it chose, once.
   * `after` answers on `model` that fail the server's schema check are followed by one call on `escalate.model`.
   */
  escalate?: Escalation;
};

export type Escalation = { model: string; after: number };

/** Most routed-model attempts before escalating: bounds one request to MAX_ESCALATE_AFTER + 1 model calls. */
export const MAX_ESCALATE_AFTER = 2;

export type InputCheck =
  | { ok: true; call: CaseBuildCall }
  | { ok: false; status: 400 | 422; error: string };

const MAX_STAFF = 40;
const MAX_NAME = 60;
const MAX_TITLE = 200;

/**
 * C-23: the model and effort the server runs `task` on (ADR-005 §3), and its escalation when the route names a valid
 * one: an allowed, priced model and a whole `after` from 1 to MAX_ESCALATE_AFTER. A broken escalation is dropped, never
 * widened.
 */
export function routeFor(
  data: CaseBuildData,
  task: string,
): { model: string; effort: "low" | "medium"; escalate?: Escalation } {
  const r = data.routes?.[task];
  if (
    r &&
    data.models.includes(r.model) &&
    (r.effort === "low" || r.effort === "medium")
  ) {
    const e = r.escalate;
    const escalate =
      e &&
      typeof e.model === "string" &&
      data.models.includes(e.model) &&
      data.prices?.[e.model] &&
      Number.isInteger(e.after) &&
      e.after >= 1 &&
      e.after <= MAX_ESCALATE_AFTER
        ? { model: e.model, after: e.after }
        : undefined;
    return escalate
      ? { model: r.model, effort: r.effort, escalate }
      : { model: r.model, effort: r.effort };
  }
  return { model: data.models[0], effort: "low" };
}

/**
 * Checks a case-build body. `caller` is callerKind's answer: only "eval" may choose the model and effort (C-23); any
 * other value, a signed-in resident included, gets the route.
 */
export function checkInput(
  data: CaseBuildData,
  body: unknown,
  caller: CallerKind,
): InputCheck {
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
  // C-23: a resident's call runs on the server's route; any model or effort the request names is ignored, so a
  // signed-in client cannot ask for a larger (dearer) model and a route change needs no app release. Ignoring rather
  // than refusing keeps every client working whatever it sends (the app sends neither field). Only the capped
  // evaluation may choose another model and effort, and only from the allowlist (E-31).
  const route = routeFor(data, "case-build");
  let model: unknown = route.model;
  let effort: unknown = route.effort;
  if (caller === "eval") {
    if (b.model !== undefined) model = b.model;
    if (b.effort !== undefined) effort = b.effort;
  }
  if (typeof model !== "string" || !data.models.includes(model))
    return { ok: false, status: 400, error: "model not allowed" };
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
      // C-23: only a resident's call escalates; the evaluation measures the model it chose, in one call (E-31).
      ...(caller !== "eval" && route.escalate ? { escalate: route.escalate } : {}),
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
