/** What the import screen says of a row, and of the case in the log that it is or may be. No I/O. */
import type { ImportRow } from "./caseImport";

export const SKIPPED: Record<Exclude<ImportRow["skip"], "not read" | "no date" | "two days" | undefined>, string> = {
  "in log": "Already in your log: ",
  "in trash": "In your Trash: ",
  duplicate: "Skipped (duplicate): ",
};

export const GONE = "It looked like a case that is no longer in your log.";
export const CHANGED = "It looked like a case that has changed since. To compare them again, discard this list and read it again.";
/** S-607: said of a row whose case, here by its Gas ID when the list was read, has left the log and the Trash since. */
export const LEFT = "Its case is no longer in Gas. To add it, discard this list and read it again.";
/** S-607: said of a row still to add when the log has come to hold its case; `found` names the case. Add asks first (asksAgain). */
export const nowHere = (skip: ImportRow["skip"], found: string): string =>
  `${skip === "in log" ? "This case is in your log now" : skip === "in trash" ? "This case is in your Trash now" : found}. Add will ask you about it first.`;
/** S-574: said in place of adding, over the list as it is read against the log of now. `rows`: those to ask about (asksAgain). */
export const notYet = ([first, ...more]: readonly ImportRow[]): string =>
  `Not added yet: ${first.draft.procedure ?? `line ${first.line}`}${more.length ? ` and ${more.length} more look` : " looks"} like a case logged or changed since. Look again and answer.`;
