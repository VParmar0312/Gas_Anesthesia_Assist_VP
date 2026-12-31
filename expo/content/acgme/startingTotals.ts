/**
 * S-354: the totals ACGME shows on a day, typed by the resident, so that Progress starts from them and adds only the Gas
 * cases they cannot include. ACGME's number has no dates and no labels, so the rule errs low: a case that may be in it
 * already adds 0. Counts and dates only (D-07). Gas never reads these numbers from ACGME.
 */
import { dateTitleIn } from "../../utils/dayTitle";
import { validCaseDate } from "./caseDate";
import { type FilingState, isRead, isSent, leftAt, mayBeOffered, sentAt } from "./filingStatus";
import { rules } from "./rules";

export type StartingTotals = {
  /** The day (YYYY-MM-DD) ACGME showed these numbers. */
  asOf: string;
  /** The latest moment they can stand for: when they were saved, or the end of the as-of day if that is earlier. */
  cutoff: string;
  /** ACGME's number by rule id (rules.v1.json). A minimum that is not here was not given; 0 is zero. */
  counts: Record<string, number>;
};
/** What decides which cases a starting total cannot include. */
export type Start = { totals: StartingTotals | null; filings: Record<string, FilingState> };

const known = new Set(rules.minimums.map((m) => m.id));
const MAX_TOTAL = 9999;

export function isStartingTotals(value: unknown): value is StartingTotals {
  const v = value as StartingTotals;
  return (
    !!v &&
    typeof v === "object" &&
    typeof v.asOf === "string" &&
    validCaseDate(v.asOf) &&
    typeof v.cutoff === "string" &&
    Number.isFinite(Date.parse(v.cutoff)) &&
    !!v.counts &&
    typeof v.counts === "object" &&
    !Array.isArray(v.counts) &&
    Object.entries(v.counts).every(([id, n]) => known.has(id) && Number.isInteger(n) && n >= 0 && n <= MAX_TOTAL)
  );
}

const afterCutoff = (at: string, { cutoff }: StartingTotals) => Date.parse(at) > Date.parse(cutoff);

/**
 * Whether ACGME's number cannot include a case, so that Gas adds it: it is dated after the as-of day, or Gas sent it after
 * the cutoff and then read it on the list. One that Gas knows was on ACGME by the cutoff never adds, whatever its date says
 * now: sent by then, or, for one Gas did not send ("imported"), read on the list by then. `filedAt` is when Gas read the
 * list, not when the case got there, so it only ever leaves a case out. A receipt from before S-354 has no submit time and
 * is taken to be in the number, whatever its date. S-520: so is a case whose filled form was left on ACGME's page by the
 * cutoff, still looked for, found since or on ACGME by the resident's word: it may have been sent then. Not caught: a case
 * typed on ACGME by hand by the cutoff, which Gas learns of later or never, and whose date in Gas is then moved past the
 * as-of day.
 */
export function addsToTotals(totals: StartingTotals, date: string, filing?: FilingState): boolean {
  const left = leftAt(filing);
  if (left && !afterCutoff(left, totals)) return false;
  const at = filing && sentAt(filing);
  const there = at ?? (isRead(filing) ? (filing.fingerprint === "imported" ? filing.filedAt : totals.cutoff) : undefined);
  if (there !== undefined && !afterCutoff(there, totals)) return false;
  return date > totals.asOf || (isRead(filing) && at !== undefined);
}

/** A case that adds 0 now and 1 once Gas files it: not on ACGME as far as Gas knows, or sent and not read there yet. */
export const joinsWhenFiled = (totals: StartingTotals, date: string, filing?: FilingState): boolean =>
  date <= totals.asOf &&
  (mayBeOffered(filing) || (isSent(filing) && !isRead(filing) && afterCutoff(sentAt(filing!) ?? "", totals)));

/** The totals to save. Saved again with nothing changed, they keep the time they were first saved. */
export function startingTotals(asOf: string, counts: Record<string, number>, now: Date, was: StartingTotals | null): StartingTotals {
  if (was?.asOf === asOf && [...known].every((id) => was.counts[id] === counts[id])) return was;
  const [y, m, d] = asOf.split("-").map(Number);
  const dayEnds = new Date(y, m - 1, d + 1);
  return { asOf, cutoff: new Date(Math.min(now.getTime(), dayEnds.getTime())).toISOString(), counts };
}

/** The numbers typed, by rule id; a blank field is not given. */
export const typedCounts = (typed: Record<string, string>): Record<string, number> =>
  Object.fromEntries(Object.entries(typed).flatMap(([id, text]) => (text.trim() ? [[id, Number(text.trim())]] : [])));

/** Why the as-of date cannot be saved, or null when it can. */
export const asOfProblem = (asOf: string, today: string): string | null =>
  validCaseDate(asOf) && asOf <= today
    ? null
    : `Use a real date, today or earlier, written as year-month-day, for example ${today}.`;

/** Why the typed numbers cannot be saved, by rule id; empty when they can. A nested number needs its parent's. */
export function totalsProblems(typed: Record<string, string>, title: (id: string) => string): Record<string, string> {
  const out: Record<string, string> = {};
  const text = (id: string) => (typed[id] ?? "").trim();
  for (const { id } of rules.minimums)
    if (text(id) && !/^\d{1,4}$/.test(text(id))) out[id] = `Enter a whole number, at most ${MAX_TOTAL}.`;
  for (const { id, parent } of rules.minimums) {
    if (!parent || !text(id)) continue;
    if (!text(parent)) out[parent] = `Type this number too: ${title(id)} is part of it.`;
    else if (!out[id] && !out[parent] && Number(text(id)) > Number(text(parent)))
      out[id] = `At most ${Number(text(parent))}, the number for ${title(parent)}.`;
  }
  return out;
}

/** "31 from ACGME on 21 Dec + 4 in Gas" */
export const startLine = (from: { count: number; asOf: string }, completed: number, today: string): string =>
  `${from.count} from ACGME on ${dateTitleIn(from.asOf, today)} + ${completed - from.count} in Gas`;

/** "1 case dated on or before 21 Dec joins when it is filed." Empty when there is none. */
export function joinsLine(n: number, asOf: string, today: string): string {
  if (!n) return "";
  const day = dateTitleIn(asOf, today);
  return n === 1
    ? `1 case dated on or before ${day} joins when it is filed.`
    : `${n} cases dated on or before ${day} join when they are filed.`;
}
