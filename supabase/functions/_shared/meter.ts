/**
 * C-22a (D-21, ADR-005 §4): the per-resident monthly AI budget, as pure functions the Edge Function calls before and
 * after each model call. Hand-written; the app's tests run it (expo/tests/meter.test.ts).
 *
 * Month spend comes from public.ai_usage (one row per call, written only by the server). Before a call, the call's
 * worst case (all input new, every output token used) must fit under the ceiling, so one call cannot jump past it.
 * At the ceiling, model features stop until the 1st of the next month (UTC); every on-device feature keeps working.
 */

/** D-21: target under $5, warning to the studio at $10, hard ceiling $15 per resident per month. */
export const BUDGET = { targetUsd: 5, warnUsd: 10, ceilingUsd: 15 } as const;

/**
 * L-25: a ceiling on the whole project's model spend per UTC day, across every account, so a run of new sign-ups cannot
 * spend without limit before any one of them reaches the monthly ceiling. The function reads GAS_DAILY_CEILING_USD;
 * this default applies when it is unset or not a positive number. Set the value on each project (OWNER-REVIEW, 110th run).
 */
export const DAILY_CEILING_USD = 10;

/** The day ceiling from the environment value, or the default. */
export function dailyCeiling(envValue: string | undefined | null): number {
  const n = Number(envValue);
  return envValue && Number.isFinite(n) && n > 0 ? n : DAILY_CEILING_USD;
}

/**
 * C-14 (ADR-005 §4, "a daily request cap stops a runaway client"): the most metered model calls one resident may make
 * per UTC day, counted in public.ai_usage by public.ai_hold under the same lock as the dollar ceilings. ADR-005 gives no
 * number; 60 is twice a typical resident's whole month of cases (about 30, ADR-003 §1) and the size of a heavy month
 * (60), so a real day never meets it while a looping client stops within minutes. The function reads
 * GAS_DAILY_REQUEST_CAP; this default applies when it is unset or not a positive whole number.
 */
export const DAILY_REQUEST_CAP = 60;

/** The per-resident request cap from the environment value, or the default. */
export function dailyRequestCap(envValue: string | undefined | null): number {
  const n = Number(envValue);
  return envValue && Number.isSafeInteger(n) && n > 0 ? n : DAILY_REQUEST_CAP;
}

/** Start of the current day, UTC, as an ISO timestamp (the all-accounts spend query's lower bound). */
export function dayStart(now: Date): string {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString();
}

/** The next UTC day, YYYY-MM-DD: when a day refusal lifts. */
export const nextDay = (now: Date) =>
  new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  )
    .toISOString()
    .slice(0, 10);

/** Whether today's spend across all accounts leaves room for this call's worst case; the day it resumes if not. */
export function dayDecision(
  spentTodayUsd: number,
  reserveUsd: number,
  ceilingUsd: number,
  now: Date,
): { allow: true } | { allow: false; resumes: string } {
  const spent =
    Number.isFinite(spentTodayUsd) && spentTodayUsd > 0 ? spentTodayUsd : 0;
  const reserve =
    Number.isFinite(reserveUsd) && reserveUsd > 0 ? reserveUsd : 0;
  return spent + reserve > ceilingUsd
    ? { allow: false, resumes: nextDay(now) }
    : { allow: true };
}

export type Price = {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
};

export type UsageBlock = {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

export type MeterLevel = "normal" | "over-target" | "warn" | "ceiling";

export type MeterDecision = {
  allow: boolean;
  level: MeterLevel;
  spentUsd: number;
  remainingUsd: number;
  /** First day of next month, UTC, as YYYY-MM-DD; set only when the call is refused. */
  resumes?: string;
};

/** Dollars for one call from its usage block; prices are per million tokens (ADR-005 §1). */
export function costOf(p: Price, u: UsageBlock): number {
  return (
    ((u.input_tokens ?? 0) * p.input +
      (u.output_tokens ?? 0) * p.output +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * p.cacheWrite) /
    1e6
  );
}

/**
 * The most one call can cost: every input token billed as new input (a cache miss), plus `maxTokens` of output.
 * Input tokens are over-estimated from characters (about 3 characters a token for English clinical text).
 */
export function worstCaseUsd(
  p: Price,
  inputChars: number,
  maxTokens: number,
): number {
  const inputTokens = Math.ceil(Math.max(0, inputChars) / 3);
  return costOf(p, {
    input_tokens: inputTokens,
    output_tokens: Math.max(0, maxTokens),
  });
}

/** Start of the current month, UTC, as an ISO timestamp (the ai_usage query's lower bound). */
export function monthStart(now: Date): string {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  ).toISOString();
}

export const nextMonth = (now: Date) =>
  new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1))
    .toISOString()
    .slice(0, 10);

/** Whether a call may run, given this month's spend so far and the call's worst-case cost. */
export function meterDecision(
  spentUsd: number,
  reserveUsd: number,
  now: Date,
): MeterDecision {
  const spent = Number.isFinite(spentUsd) && spentUsd > 0 ? spentUsd : 0;
  const reserve =
    Number.isFinite(reserveUsd) && reserveUsd > 0 ? reserveUsd : 0;
  const remainingUsd = Math.max(0, BUDGET.ceilingUsd - spent);
  if (spent + reserve > BUDGET.ceilingUsd)
    return {
      allow: false,
      level: "ceiling",
      spentUsd: spent,
      remainingUsd,
      resumes: nextMonth(now),
    };
  const level: MeterLevel =
    spent >= BUDGET.warnUsd
      ? "warn"
      : spent >= BUDGET.targetUsd
        ? "over-target"
        : "normal";
  return { allow: true, level, spentUsd: spent, remainingUsd };
}
