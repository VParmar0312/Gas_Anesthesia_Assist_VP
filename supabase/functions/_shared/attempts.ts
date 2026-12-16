/**
 * C-23 (ADR-005 §3): the case-build call with its escalation rule. For the plan → ACGME log task the router escalates
 * to a larger model "when schema validation fails twice". Hand-written and free of Deno APIs and of the SDK, so the
 * app's tests run it with a fake model and a fake meter (expo/tests/case-build-escalate.test.ts); the Edge Function
 * passes the SDK's messages.create and its own hold and settle (supabase/functions/case-build/index.ts).
 *
 * What "schema validation fails" means here, from what the server can see: the answer stopped at max_tokens, has no
 * text, its text is not JSON, or the JSON does not match the structured-output schema the request sent. The app's own
 * grounding checks (validateCaseBuild) run on the device and are not repeated here.
 *
 * A refusal (stop_reason "refusal") does not count and ends the request: it is the model declining the content, not
 * failing the format, so a second or larger model is no fix and asking again would only spend the resident's budget
 * trying to get round it. An API error does not count either: it is not an answer (S-034e decides its hold).
 *
 * One resident request makes at most `after` calls on the routed model, then one on the escalation model (with the
 * shipped route, after = 2: the routed call, one retry, one escalated call). Every attempt is held and charged on its
 * own, against the same per-user and daily ceilings and the daily request cap, before it is sent; if an attempt after
 * the first cannot be held, or fails to reach the model, the request stops and returns the last answer it has. A call
 * without `escalate` (the evaluation, or a route without one) makes exactly one call, as before.
 */
import {
  type CaseBuildCall,
  type CaseBuildData,
  buildRequest,
} from "./request.ts";
import { type Refusal, type UsageRow, usageRow } from "./charge.ts";
import type { Price, UsageBlock } from "./meter.ts";

export type ModelAnswer = {
  model: string;
  stop_reason: string | null;
  content: { type: string; text?: string }[];
  usage: UsageBlock;
};

export type AttemptDeps = {
  /** Sends one request body to the model (the SDK's messages.create on the server). */
  send(request: ReturnType<typeof buildRequest>): Promise<ModelAnswer>;
  /**
   * Holds the worst case of one attempt on `model` (reserve + hold for a resident, holdEval for the evaluation).
   * `spentUsd` is the resident's month spend before the hold.
   */
  hold(
    model: string,
  ): Promise<
    { ok: true; holdId: number; worstUsd: number; spentUsd: number } | Refusal
  >;
  /** Corrects a hold to the finished attempt's real cost. */
  settle(holdId: number, row: UsageRow): Promise<void>;
  /** Whether a failed call may release its hold to $0 (release.ts with the SDK's error classes). */
  releasable(e: unknown): boolean;
};

export type AttemptsResult =
  /** The first attempt could not be held: nothing was sent. */
  | { kind: "refused"; refusal: Refusal }
  /** The first attempt reached no answer. */
  | { kind: "error"; error: unknown }
  | {
      kind: "answer";
      /** The answer returned: the first that passed the check, a refusal, or the last one that failed. */
      answer: ModelAnswer;
      /** Calls that returned an answer, all charged. */
      attempts: number;
      models: string[];
      chargedUsd: number;
      spentBeforeUsd: number;
    };

/** The models one request may call, in order: `after` on the route, then the escalation model; or the one model. */
export function attemptModels(call: CaseBuildCall): string[] {
  const e = call.escalate;
  if (!e) return [call.model];
  return [...Array.from({ length: e.after }, () => call.model), e.model];
}

/** A small checker for the subset of JSON Schema the case-build schema uses (structured outputs keywords). */
export function matchesSchema(value: unknown, schema: unknown): boolean {
  const s = (schema && typeof schema === "object" ? schema : {}) as Record<
    string,
    unknown
  >;
  if (Array.isArray(s.enum) && !s.enum.includes(value)) return false;
  switch (s.type) {
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return Number.isInteger(value);
    case "boolean":
      return typeof value === "boolean";
    case "array":
      return (
        Array.isArray(value) && value.every((v) => matchesSchema(v, s.items))
      );
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value))
        return false;
      const v = value as Record<string, unknown>;
      const props = (s.properties ?? {}) as Record<string, unknown>;
      const required = Array.isArray(s.required)
        ? (s.required as string[])
        : [];
      if (!required.every((k) => k in v)) return false;
      if (
        s.additionalProperties === false &&
        !Object.keys(v).every((k) => k in props)
      )
        return false;
      return Object.entries(v).every(
        ([k, x]) => !(k in props) || matchesSchema(x, props[k]),
      );
    }
    default:
      return s.type === undefined;
  }
}

/** The server's check of one answer: "ok", "refusal" (ends the request), or "invalid" (may be retried). */
export function checkAnswer(
  answer: ModelAnswer,
  schema: unknown,
): "ok" | "refusal" | "invalid" {
  if (answer.stop_reason === "refusal") return "refusal";
  if (answer.stop_reason === "max_tokens") return "invalid";
  const text = answer.content.find((b) => b.type === "text")?.text;
  if (!text) return "invalid";
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "invalid";
  }
  return matchesSchema(raw, schema) ? "ok" : "invalid";
}

const ZERO: Price = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

export async function runAttempts(
  deps: AttemptDeps,
  data: CaseBuildData,
  call: CaseBuildCall,
  userId: string | null,
  task: string,
): Promise<AttemptsResult> {
  let last: ModelAnswer | null = null;
  const models: string[] = [];
  let chargedUsd = 0;
  let spentBeforeUsd = 0;
  for (const model of attemptModels(call)) {
    const price = data.prices?.[model];
    const h = await deps.hold(model);
    // A later attempt that the budget, the day ceiling or the request cap cannot cover is not sent.
    if (!h.ok) {
      if (!last) return { kind: "refused", refusal: h };
      break;
    }
    if (!last) spentBeforeUsd = h.spentUsd;
    let answer: ModelAnswer;
    try {
      answer = await deps.send(buildRequest(data, { ...call, model }));
    } catch (e) {
      let released = false;
      if (deps.releasable(e)) {
        try {
          await deps.settle(h.holdId, usageRow(userId, task, model, ZERO, {}));
          released = true;
        } catch {
          // Left at the worst case: overcounts, never undercounts.
        }
      }
      if (!last) return { kind: "error", error: e };
      // A hold left at its worst case counts in the meter the app shows, so the meter never undercounts (L-29).
      if (!released) chargedUsd += h.worstUsd;
      break;
    }
    // Charged at this attempt's model price; if the correction fails the hold keeps the worst case (over, never under).
    if (price) {
      const row = usageRow(userId, task, model, price, answer.usage ?? {});
      try {
        await deps.settle(h.holdId, row);
        chargedUsd += row.cost_usd;
      } catch {
        chargedUsd += Math.max(h.worstUsd, row.cost_usd);
      }
    } else chargedUsd += h.worstUsd;
    last = answer;
    models.push(model);
    if (checkAnswer(answer, data.schema) !== "invalid") break;
  }
  return {
    kind: "answer",
    answer: last as ModelAnswer,
    attempts: models.length,
    models,
    chargedUsd,
    spentBeforeUsd,
  };
}
