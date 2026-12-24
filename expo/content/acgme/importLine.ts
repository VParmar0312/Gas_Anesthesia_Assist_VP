/** What the import screen says of a row, and of the case in the log that it is or may be. No I/O. */
import type { ImportRow } from "./caseImport";

export const SKIPPED: Record<Exclude<ImportRow["skip"], "not read" | "no date" | "two days" | undefined>, string> = {
  "in log": "Already in your log: ",
  "in trash": "In your Trash: ",
  duplicate: "Skipped (duplicate): ",
};

export const GONE = "It looked like a case that is no longer in your log.";
export const CHANGED = "It looked like a case that has changed since. To compare them again, discard this list and read it again.";
/** S-574: said in place of adding, over the list as it is read against the log of now. `rows`: those to ask about (asksAgain). */
export const notYet = ([first, ...more]: readonly ImportRow[]): string =>
  `Not added yet: ${first.draft.procedure ?? `line ${first.line}`}${more.length ? ` and ${more.length} more look` : " looks"} like a case logged or changed since. Look again and answer.`;
