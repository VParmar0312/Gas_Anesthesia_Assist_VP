/**
 * C-22b (D-21, ADR-005 §4): who is calling and whether this month's budget allows the call, then the ai_usage row
 * that charges it. Hand-written and free of Deno APIs, so the app's tests run it with fakes (expo/tests/charge.test.ts);
 * the Edge Function supplies the real Supabase calls.
 *
 * Fails closed: no token, a token Supabase does not recognise, or a meter that cannot be read all stop the call before
 * any model is reached. Concurrent calls from one resident can each pass the check; one call's worst case is under
 * $0.06 (Sonnet, full output), so the ceiling can be passed by at most that much per call in flight.
 */
import {
  costOf,
  DAILY_CEILING_USD,
  dayDecision,
  meterDecision,
  type MeterDecision,
  type MeterLevel,
  type Price,
  type UsageBlock,
  worstCaseUsd,
} from "./meter.ts";

export type UsageRow = {
  user_id: string;
  task: string;
  model: string;
  input_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  output_tokens: number;
  cost_usd: number;
};

export type ChargeDeps = {
  /** The user id the access token belongs to, or null when it is missing, expired or not this project's. */
  verify(jwt: string): Promise<string | null>;
  /** This month's spend in dollars for the token's user (public.ai_month_spend, run as that user). */
  spent(jwt: string): Promise<number>;
  /** Today's spend in dollars across every account (public.ai_day_spend_all, server key only; L-25). */
  spentToday(): Promise<number>;
  /** Writes one ai_usage row with the server's secret key. */
  record(row: UsageRow): Promise<void>;
};

export type Refusal = {
  ok: false;
  status: number;
  body: Record<string, unknown>;
};

/** The access token from an `Authorization: Bearer …` header, or null. */
export function bearer(header: string | null | undefined): string | null {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return m ? m[1] : null;
}

/** Step 1: the signed-in resident behind the request. */
export async function identify(
  deps: ChargeDeps,
  authHeader: string | null | undefined,
): Promise<{ ok: true; userId: string; jwt: string } | Refusal> {
  const jwt = bearer(authHeader);
  if (!jwt)
    return { ok: false, status: 401, body: { error: "sign in required" } };
  let userId: string | null = null;
  try {
    userId = await deps.verify(jwt);
  } catch {
    userId = null;
  }
  if (!userId)
    return { ok: false, status: 401, body: { error: "sign in required" } };
  return { ok: true, userId, jwt };
}

/**
 * Step 2: whether the call's worst case fits under this month's ceiling for the resident and under today's ceiling for
 * the whole project (L-25). Both fail closed.
 */
export async function reserve(
  deps: ChargeDeps,
  jwt: string,
  price: Price | undefined,
  inputChars: number,
  maxTokens: number,
  now: Date,
  dailyCeilingUsd: number = DAILY_CEILING_USD,
): Promise<{ ok: true; decision: MeterDecision } | Refusal> {
  // A model with no price could not be charged, so it is refused rather than run free.
  if (!price)
    return { ok: false, status: 500, body: { error: "model not priced" } };
  let spent: number;
  try {
    spent = Number(await deps.spent(jwt));
  } catch {
    return { ok: false, status: 503, body: { error: "meter unavailable" } };
  }
  if (!Number.isFinite(spent))
    return { ok: false, status: 503, body: { error: "meter unavailable" } };
  const worst = worstCaseUsd(price, inputChars, maxTokens);
  const decision = meterDecision(spent, worst, now);
  if (!decision.allow)
    return {
      ok: false,
      status: 429,
      body: {
        error: "monthly AI budget reached",
        level: decision.level,
        resumes: decision.resumes,
      },
    };
  let today: number;
  try {
    today = Number(await deps.spentToday());
  } catch {
    return { ok: false, status: 503, body: { error: "meter unavailable" } };
  }
  if (!Number.isFinite(today))
    return { ok: false, status: 503, body: { error: "meter unavailable" } };
  const day = dayDecision(today, worst, dailyCeilingUsd, now);
  if (!day.allow)
    return {
      ok: false,
      status: 429,
      body: {
        error: "daily AI limit reached",
        scope: "day",
        resumes: day.resumes,
      },
    };
  return { ok: true, decision };
}

const count = (n: number | null | undefined) =>
  Number.isFinite(n) && (n as number) > 0 ? Math.floor(n as number) : 0;

/** Step 3: the row that charges one finished call. Cost rounds up to the column's 6 places, so it never undercounts. */
export function usageRow(
  userId: string,
  task: string,
  model: string,
  price: Price,
  usage: UsageBlock,
): UsageRow {
  const u = {
    input_tokens: count(usage.input_tokens),
    output_tokens: count(usage.output_tokens),
    cache_read_input_tokens: count(usage.cache_read_input_tokens),
    cache_creation_input_tokens: count(usage.cache_creation_input_tokens),
  };
  return {
    user_id: userId,
    task: task.slice(0, 40),
    model: model.slice(0, 60),
    input_tokens: u.input_tokens,
    cache_read_tokens: u.cache_read_input_tokens,
    cache_write_tokens: u.cache_creation_input_tokens,
    output_tokens: u.output_tokens,
    cost_usd: Math.ceil(costOf(price, u) * 1e6 - 1e-9) / 1e6,
  };
}

/** What the app is told after a call: the meter level and dollars left this month, both after this call's cost. */
export function meterAfter(
  spentBefore: number,
  costUsd: number,
  now: Date,
): { level: MeterLevel; remainingUsd: number } {
  const d = meterDecision(spentBefore + Math.max(0, costUsd), 0, now);
  return {
    level: d.level,
    remainingUsd: Math.floor(d.remainingUsd * 100) / 100,
  };
}
