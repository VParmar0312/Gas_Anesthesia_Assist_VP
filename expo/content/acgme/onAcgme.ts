/**
 * S-353 (D-118, D-119): before cases from a list or from the older log are added, the resident says which of them are
 * completely logged on ACGME already. Those are on ACGME by their word (S-351): never offered for filing, never `filed`.
 */
import type { AcgmeCase } from "./caseModel";
import { type FilingState, initialFiling, isByWord, isSent, nextFiling } from "./filingStatus";
import { rowOwes } from "../todayCases";

export const ANSWERS = ["Yes, all", "No", "Some"] as const;
/** "" until the resident answers; nothing is added before that. */
export type Answer = "" | (typeof ANSWERS)[number];

/** The rows the answer says are on ACGME; `picked` are the ones switched on under Some. */
export const saidOn = <T,>(answer: Answer, rows: readonly T[], picked: readonly T[]): T[] =>
  answer === "Yes, all" ? [...rows] : answer === "Some" ? rows.filter((r) => picked.includes(r)) : [];

/** "Add 40: 25 on ACGME, 15 not": what the button will do. `title` alone while there is no answer. */
export function answeredTitle(title: string, answer: Answer, n: number, on: number): string {
  if (!answer) return title;
  if (on && on < n) return `${title}: ${on} on ACGME, ${n - on} not`;
  return n === 1 ? `${title}: ${on ? "" : "not "}on ACGME` : `${title}: ${on ? "all" : "none"} on ACGME`;
}

/**
 * What was done with the rows just added, `done` being "added" or "brought in". `said` holds the labels of this answer: a
 * case Gas had as sent, filed or on ACGME by word before is told apart, never put in the resident's mouth (D-13).
 */
export function addedNote(
  rows: readonly AcgmeCase[],
  filing: Record<string, FilingState>,
  said: readonly string[],
  done: string,
): string {
  const n = rows.length;
  const now = (c: AcgmeCase) => isByWord(filing[c.caseId]) && said.includes(c.caseId);
  const on = rows.filter(now).length;
  const had = rows.filter((c) => !now(c) && (isSent(filing[c.caseId]) || isByWord(filing[c.caseId]))).length;
  const not = n - on - had;
  const owing = rows.filter((c) => !isSent(filing[c.caseId]) && rowOwes(c, filing[c.caseId])).length;
  if (!on && !had && owing === n) return `${n} ${done} under To finish`;
  const word = !on ? "" : on === n ? ", on ACGME by your word" : `: ${on} on ACGME by your word${not ? `, ${not} not` : ""}`;
  const before = had ? ` Gas already had ${had} marked as sent to ACGME or on it.` : "";
  const who = owing === n ? (n === 1 ? "It is" : "All are") : `${owing} ${owing === 1 ? "is" : "are"}`;
  return `${n} ${done}${word}.${before}${owing ? ` ${who} under To finish.` : ""}`;
}

/** The filing records with the resident's word on these cases; a case sent to ACGME or read there keeps its own. */
export function withWord(filing: Record<string, FilingState>, caseIds: readonly string[], now: Date): Record<string, FilingState> {
  if (!caseIds.length) return filing;
  const say = (id: string) => nextFiling(filing[id] ?? initialFiling(false), { type: "saidOnAcgme", at: now.toISOString() });
  return { ...filing, ...Object.fromEntries(caseIds.map((id) => [id, say(id)])) };
}
