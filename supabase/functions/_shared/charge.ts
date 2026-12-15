/**
 * C-22b (D-21, ADR-005 §4): who is calling and whether this month's budget allows the call, then the ai_usage row
 * that charges it. Hand-written and free of Deno APIs, so the app's tests run it with fakes (expo/tests/charge.test.ts);
 * the Edge Function supplies the real Supabase calls.
 *
 * Fails closed: no token, a token Supabase does not recognise, or a meter that cannot be read all stop the call before
 * any model is reached. L-29: the last step before the model is a hold (public.ai_hold), which re-checks both ceilings
 * and writes a row at the call's worst case in one locked transaction, so calls in flight cannot pass a ceiling
 * together; the row is corrected to the real cost after the answer. C-14: the same hold counts the resident's calls this
 * UTC day (one ai_usage row each) against a request cap, so a runaway client stops even while each call is cheap.
 * C-31a: the capped evaluation (no resident) holds against the all-accounts day ceiling only (holdEval,
 * public.ai_hold_eval), with a row whose user_id is null, so its spend counts toward the day like everyone else's.
 */
import {
  BUDGET,
  costOf,
  DAILY_CEILING_USD,
  DAILY_REQUEST_CAP,
  dayDecision,
  meterDecision,
  nextDay,
  nextMonth,
  type MeterDecision,
  type MeterLevel,
  type Price,
  type UsageBlock,
  worstCaseUsd,
} from "./meter.ts";

export type UsageRow = {
  /** The resident charged, or null for the capped evaluation (C-31a), whose rows belong to no account. */
  user_id: string | null;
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
  /**
   * public.ai_hold with the server's secret key: under one lock, checks the user's calls today against the request cap
   * (C-14), this month's spend for the user and today's for everyone (holds in flight included) and, when all fit,
   * writes a row at the worst case and returns its id.
   */
  hold(args: {
    userId: string;
    task: string;
    model: string;
    worstUsd: number;
    monthCeilingUsd: number;
    dayCeilingUsd: number;
    dayRequestCap: number;
  }): Promise<{
    allowed: boolean;
    scope: "requests" | "month" | "day" | null;
    monthSpentUsd: number;
    holdId: number | null;
  }>;
  /**
   * C-31a: public.ai_hold_eval with the server's secret key, for the capped evaluation (no resident). Under the same
   * lock as `hold`, checks today's spend for everyone against the day ceiling and, when the worst case fits, writes a
   * row with user_id null and returns its id. No month ceiling or request cap: there is no resident.
   */
  holdEval(args: {
    task: string;
    model: string;
    worstUsd: number;
    dayCeilingUsd: number;
  }): Promise<{ allowed: boolean; scope: "day" | null; holdId: number | null }>;
  /** Corrects a hold to the finished call's tokens and cost, with the server's secret key. */
  settle(holdId: number, row: UsageRow): Promise<void>;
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

/** Step 1: the signed-in resident behind the request. Only `verify` is used, so delete-account (C-08) shares it. */
export async function identify(
  deps: Pick<ChargeDeps, "verify">,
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
): Promise<{ ok: true; decision: MeterDecision; worstUsd: number } | Refusal> {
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
  return { ok: true, decision, worstUsd: worst };
}

const meterDown: Refusal = {
  ok: false,
  status: 503,
  body: { error: "meter unavailable" },
};

/**
 * Step 3 (L-29): hold the worst case, atomically with both ceilings and (C-14) the resident's request cap for this UTC
 * day. The checks in step 2 refuse early and cheaply; this one is the one that holds when calls arrive together.
 * Refusals read as step 2's, and a reached request cap answers 429 with scope "requests"; anything unreadable fails
 * closed.
 */
export async function hold(
  deps: ChargeDeps,
  userId: string,
  task: string,
  model: string,
  worstUsd: number,
  now: Date,
  dailyCeilingUsd: number = DAILY_CEILING_USD,
  dailyRequestCap: number = DAILY_REQUEST_CAP,
): Promise<{ ok: true; holdId: number; spentUsd: number } | Refusal> {
  let h: Awaited<ReturnType<ChargeDeps["hold"]>>;
  try {
    h = await deps.hold({
      userId,
      task: task.slice(0, 40),
      model: model.slice(0, 60),
      worstUsd,
      monthCeilingUsd: BUDGET.ceilingUsd,
      dayCeilingUsd: dailyCeilingUsd,
      dayRequestCap: dailyRequestCap,
    });
  } catch {
    return meterDown;
  }
  const spent = Number(h?.monthSpentUsd);
  if (!h || !Number.isFinite(spent)) return meterDown;
  if (!h.allowed) {
    if (h.scope === "requests")
      return {
        ok: false,
        status: 429,
        body: {
          error: "daily request limit reached",
          scope: "requests",
          resumes: nextDay(now),
        },
      };
    if (h.scope === "day")
      return {
        ok: false,
        status: 429,
        body: {
          error: "daily AI limit reached",
          scope: "day",
          resumes: nextDay(now),
        },
      };
    return {
      ok: false,
      status: 429,
      body: {
        error: "monthly AI budget reached",
        level: "ceiling",
        resumes: nextMonth(now),
      },
    };
  }
  const id = Number(h.holdId);
  if (!Number.isSafeInteger(id) || id <= 0) return meterDown;
  return { ok: true, holdId: id, spentUsd: spent };
}

/**
 * C-31a: the capped evaluation's hold. Like a resident's call it must fit its worst case under today's ceiling for the
 * whole project (L-25), and it is held atomically with that ceiling (public.ai_hold_eval), so evaluation calls and
 * residents' calls arriving together cannot pass it together. An unpriced model is refused, a reached ceiling answers
 * 429 with scope "day", and anything unreadable fails closed, as for residents.
 */
export async function holdEval(
  deps: Pick<ChargeDeps, "holdEval">,
  task: string,
  model: string,
  price: Price | undefined,
  inputChars: number,
  maxTokens: number,
  now: Date,
  dailyCeilingUsd: number = DAILY_CEILING_USD,
): Promise<{ ok: true; holdId: number; worstUsd: number } | Refusal> {
  if (!price)
    return { ok: false, status: 500, body: { error: "model not priced" } };
  const worstUsd = worstCaseUsd(price, inputChars, maxTokens);
  let h: Awaited<ReturnType<ChargeDeps["holdEval"]>>;
  try {
    h = await deps.holdEval({
      task: task.slice(0, 40),
      model: model.slice(0, 60),
      worstUsd,
      dayCeilingUsd: dailyCeilingUsd,
    });
  } catch {
    return meterDown;
  }
  if (!h || typeof h.allowed !== "boolean") return meterDown;
  if (!h.allowed)
    return {
      ok: false,
      status: 429,
      body: {
        error: "daily AI limit reached",
        scope: "day",
        resumes: nextDay(now),
      },
    };
  const id = Number(h.holdId);
  if (!Number.isSafeInteger(id) || id <= 0) return meterDown;
  return { ok: true, holdId: id, worstUsd };
}

const count = (n: number | null | undefined) =>
  Number.isFinite(n) && (n as number) > 0 ? Math.floor(n as number) : 0;

/** Step 4: the row that charges one finished call (it replaces the hold's worst case). Cost rounds up to the column's 6 places, so it never undercounts. */
export function usageRow(
  userId: string | null,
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
