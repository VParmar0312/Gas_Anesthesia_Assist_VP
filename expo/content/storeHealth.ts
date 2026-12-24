/**
 * B-20a: what the resident is told when Gas cannot read something it saved on the phone. The store keeps the raw data
 * as it was (services/store.ts never overwrites invalid data), so the message says nothing is lost and where the
 * export and restore are. Pure, so the wording is tested.
 */
import type { Unread } from "./storedCase";
import { dateTitle } from "../utils/dayTitle";

export type StoreState = {
  name: string;
  loaded: boolean;
  error: string | null;
  writeError?: string | null;
  notCopied?: boolean;
  /** S-728: the saved data was read, so `error` is only why a recovery was refused; the button that tried it says it. */
  sound?: boolean;
};
const unread = (s: StoreState) => s.loaded && !!s.error && !s.sound;

export function storeProblems(states: StoreState[]): string[] {
  return states.filter((s) => unread(s) && !s.notCopied).map((s) => s.name);
}

export const listOf = (names: string[]) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * S-490: the phone refused the first copy of the cases of v1.0.0. They are shown from where that version keeps them, and
 * the resident changed nothing, so this is not "your last change".
 */
export const NOT_COPIED =
  "Gas could not save its own copy of your older cases on this phone. They are safe where they are. Free some storage on the phone, then open Gas again.";

/** S-490: they could not be read either. There is no previous copy of them, and a reset would hide them for good. */
export const OLDER_UNREAD =
  "Gas could not read your older cases on this phone, so it changes nothing there. They are kept as they were. In Preferences & data, Storage recovery exports them.";
/** Said by a full restore on such a phone, which adds the rest. */
export const OLDER_NOT_ADDED = (n: number) =>
  `Older log: ${n} not added, for Gas could not read the older cases on this phone. Keep the backup file: it holds ${n === 1 ? "it" : "them"}.`;

/**
 * Y-07b: stores whose last change the phone refused, but whose saved data reads normally. S-728: a list of cases keeps a
 * refused recovery as both errors; that is no change of the resident's.
 */
export function storeWriteProblems(states: StoreState[]): string[] {
  return states
    .filter((s) => s.loaded && !unread(s) && s.writeError && s.writeError !== NOT_COPIED && s.writeError !== s.error)
    .map((s) => s.name);
}
export const notCopiedText = (states: StoreState[]): string | null =>
  states.some((s) => s.writeError === NOT_COPIED) ? NOT_COPIED : null;
export const olderUnreadText = (states: StoreState[]): string | null =>
  states.some((s) => unread(s) && s.notCopied) ? OLDER_UNREAD : null;

export function storeWriteText(names: string[]): string | null {
  if (!names.length) return null;
  return `Your last change to your ${listOf(names)} was not saved on this phone. What was saved before is kept; try again, and if it keeps failing, free some storage on the phone.`;
}

export function storeProblemText(names: string[]): string | null {
  if (!names.length) return null;
  const list = listOf(names);
  return `Gas could not read your ${list} on this phone, so new changes there are not saved. The saved data is kept as it was. In Preferences & data, Storage recovery exports it and can restore the previous copy.`;
}

/** S-467: what a file of the cases says when some could not be read, so they are not in it; "" when all are. */
export const notInFile = (unread: number, file = "file") =>
  unread
    ? `${unread} case${unread === 1 ? "" : "s"} could not be read and ${unread === 1 ? "is" : "are"} not in this ${file}.`
    : "";

/** S-465, S-734, S-735: said for a number when a list behind it could not be read; the storage notice above says why. */
export const NOT_COUNTED = "Cannot be counted";
/** Said beside a count of the case log's own cases when the older log could not be read. */
export const OLDER_NOT_COUNTED = "Older cases not counted";
/** S-789: said where the resident's own targets would have been counted against. */
export const TARGETS_UNREAD = "Your own targets could not be read, so these are ACGME's minimums.";
/** S-739: said beside a count that leaves out `unread` cases; "" when it leaves out none. */
export const notCounted = (unread: number) => (unread ? `${unread} case${unread === 1 ? "" : "s"} not counted` : "");

type Problems = { unread: readonly Unread[]; notComplete: number; tooMany: boolean; closed: boolean };
/** The four lists over the case records, by their names in services/data.ts allStores. */
const CASE_LISTS = ["case log", "cases", "deleted cases", "ACGME filing status"];
/** The stores that could not be read, by name, and the cases. The case records as a whole have a sentence of their own. */
export function storageText(names: string[], cases: Problems): string | null {
  const whole = cases.tooMany || cases.closed;
  const others = whole ? names.filter((n) => !CASE_LISTS.includes(n)) : names;
  return [caseText(cases), storeProblemText(others)].filter(Boolean).join(" ") || null;
}

/** ADR-007 §6.2 and §6.3: the case records as a whole, or single cases, that could not be read. */
export function caseText({ unread, notComplete, tooMany, closed }: Problems): string | null {
  if (tooMany)
    return `Gas could not read ${unread.length} of your cases, so it shows no cases and saves nothing new. They are kept as they were. Export the raw data in Preferences & data, then close Gas and open it again, or update it. If that does not help, remove the ${unread.length} cases under Recover or reset a local store.`;
  if (closed)
    return "Gas could not read your cases, so it shows none and saves no new ones. They are kept as they were. Export the raw data in Preferences & data, then close Gas and open it again, or update it.";
  const said: string[] = [];
  const n = unread.length;
  if (n) {
    const known = unread.every((u) => u.labels);
    const names = known ? `: ${unread.map((u) => u.labels![0]).join(", ")}` : "";
    said.push(`${n} case${n === 1 ? "" : "s"} could not be read${names}. Your other cases are fine.`);
    if (!known)
      said.push(
        `Until you restore or remove ${n === 1 ? "it" : "them"}, Gas asks you to check your ACGME list before you file a case you log now.`,
      );
  }
  if (notComplete)
    said.push(
      `${notComplete === 1 ? "1 case was" : `${notComplete} cases were`} not saved completely, and nothing is left of ${notComplete === 1 ? "it" : "them"}. If you were adding cases from a file, add it again: Gas adds only the ones that are missing.`,
    );
  return said.join(" ") || null;
}

export const unreadName = (u: Unread) => u.labels?.[0] ?? "the case that could not be read";
/** ADR-007 §7: what each action on unreadable cases asks before it runs. */
export const restoreAsk = (u: Unread) =>
  `Restore ${unreadName(u)} as it was before its last change? If it is not marked as sent to ACGME, Gas asks you to check your ACGME list before you file it.`;
/** `until`: the day up to which every case added from now on is held after this removal (§6.4). */
export function removeAsk(unread: readonly Unread[], until?: string): string {
  const n = unread.length;
  const kept = unread.filter((u) => u.text !== null || u.previous !== null).length;
  const ask =
    n === 1
      ? kept
        ? `Remove ${unreadName(unread[0])} from Gas? It could not be read. What is left of it stays in the raw export for at least 30 days.`
        : "Remove the case that could not be read? Nothing of it can be read, so Gas keeps no copy. This cannot be undone."
      : `Remove the ${n} cases that could not be read?` +
        (kept === n
          ? " What is left of them stays in the raw export for at least 30 days."
          : kept
            ? ` What is left of ${kept} of them stays in the raw export for at least 30 days. Nothing of the other ${n - kept} can be read.`
            : " Nothing of them can be read, so Gas keeps no copy. This cannot be undone.");
  return until
    ? `${ask} Gas will also ask you to check your ACGME list before you file a case you add from now on that is dated ${dateTitle(until)} or earlier.`
    : ask;
}
