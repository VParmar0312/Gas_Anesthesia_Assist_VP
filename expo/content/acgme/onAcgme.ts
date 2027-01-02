/**
 * S-353 (D-118, D-119): before cases from a list or from the older log are added, the resident says which of them are
 * completely logged on ACGME already. Those are on ACGME by their word (S-351): never offered for filing, never `filed`.
 */
import { type AcgmeCase, asGiven, caseProblems, inSentence, LATER, notedFields, UNSURE } from "./caseModel";
import { type FilingState, initialFiling, isByWord, isHeld, isSent, nextFiling } from "./filingStatus";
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

/** S-516: a case can take the resident's word only when the list says which one it is (caseImport.ts certain). */
const WHICH = "could be more than one case in your log";
/** S-567: why a case switched on stays: a detail corrected in Gas can make another line look like a new case. */
export const ANOTHER_LINE = "another line of the list may be this case";

/**
 * S-516: why a row's case, in Gas already, stays as it is. It stands after "Stays as it is:" and after a count. `could`:
 * every case in the log that the row could be, `ready` when it is in Ready to file, `changed` when it is no longer the
 * case that the list was read against.
 */
export function whyLeft(could: readonly { c: AcgmeCase; state?: FilingState; ready: boolean; changed?: boolean }[], today: string): string {
  const why = new Set(
    could.map(({ c, state, ready, changed }) => {
      if (changed) return "changed since the list was read";
      if (ready) return WHICH;
      if (isSent(state)) return "sent to ACGME";
      if (isByWord(state)) return "on ACGME by your word";
      if (isHeld(state)) return "to look for on your ACGME list";
      return c.date > today && !c.reconcile?.length ? "dated after today" : "under To finish";
    }),
  );
  return why.size === 1 ? [...why][0] : WHICH;
}

/** "3 in Gas stay as they are: 2 under To finish, 1 sent to ACGME.", or "…: sent to ACGME." Empty when there are none. */
export function leftLine(why: readonly string[]): string {
  if (!why.length) return "";
  const kinds = [...new Set(why)];
  const each = kinds.length === 1 ? kinds[0] : kinds.map((w) => `${why.filter((x) => x === w).length} ${w}`).join(", ");
  return `${why.length} in Gas ${why.length === 1 ? "stays as it is" : "stay as they are"}: ${each}.`;
}

/** S-516: after the tap: the cases already in Gas that are on ACGME by the resident's word now, and how to undo one. */
export const markedNote = (n: number): string =>
  n ? `${n} in Gas ${n === 1 ? "is" : "are"} on ACGME by your word now. To undo, open the case under Logged.` : "";

/** S-654: identify earlier marks by the source lines the resident saw, without retaining the pasted text. */
export function earlierMarks(lines: number[]): string {
  const sorted = [...new Set(lines)].sort((a, b) => a - b);
  if (!sorted.length) return "";
  if (sorted.length === 1) return `Line ${sorted[0]} remains marked on ACGME by your word.`;
  const ranges: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const first = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    ranges.push(first === sorted[i] ? String(first) : `${first}–${sorted[i]}`);
  }
  return `Lines ${ranges.join(", ")} remain marked on ACGME by your word.`;
}

/** S-518: what an added case still has to have confirmed, whatever the answer: "ASA class", "date after today". */
export const doubts = (c: AcgmeCase): string[] => [
  ...inSentence(notedFields(c.reconcile, UNSURE)),
  ...(c.reconcile?.includes(LATER) ? ["date after today"] : []),
];

/**
 * S-518: how many of the cases to add stay to finish even if all of them are on ACGME, in the question's words: the number
 * the note after the tap gives (addedNote). `rows` as the list gave them (asListed). Empty when none does.
 */
export function doubtLine(rows: readonly AcgmeCase[]): string {
  const owing = rows.filter((c) => rowOwes(c, { status: "byWord" }));
  const n = owing.length;
  if (!n) return "";
  const all = owing.flatMap(doubts);
  const why = [
    owing.some((c) => caseProblems(asGiven(c)).length) ? "a detail Gas did not find in the list" : "",
    all.some((d) => d !== "date after today") ? "an ASA class or age band that may never have been given" : "",
    all.includes("date after today") ? "a date after today" : "",
  ].filter(Boolean);
  return `${n} to add ${n === 1 ? "stays" : "stay"} under To finish and ${n === 1 ? "adds" : "add"} 0 until you confirm ${n === 1 ? "it" : "them"}, even if you answer Yes: ${why.join(", or ")}.`;
}

/** The filing records with the resident's word on these cases; a case sent to ACGME or read there keeps its own. */
export function withWord(filing: Record<string, FilingState>, caseIds: readonly string[], now: Date): Record<string, FilingState> {
  if (!caseIds.length) return filing;
  const say = (id: string) => nextFiling(filing[id] ?? initialFiling(false), { type: "saidOnAcgme", at: now.toISOString() });
  return { ...filing, ...Object.fromEntries(caseIds.map((id) => [id, say(id)])) };
}
