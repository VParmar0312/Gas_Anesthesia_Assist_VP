/**
 * U3.5 (S-007, B-15): the receipt after a Quick Log save, as a pure model. Every receipt offers Undo while its cases are
 * still in the log and none of them has gone to ACGME (a single save as well as a Repeat last × N batch); Undo removes
 * exactly the cases the save added (withoutBatch), never one logged since. A case that was submitted, filed or changed
 * since filing is never undone from the receipt: its filing record would be orphaned and read-back could no longer
 * confirm it (D-13, ADR-001); nor is any case while the filing store is loading or unreadable. The toast holds Undo and at most one other action: File now when the one case
 * can go to the filing screen at once. Save as template moved to the shortcuts (Save the last case as a template).
 */
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { FilingState } from "../../content/acgme/filingStatus";
import { withoutBatch } from "./tally";

export type ReceiptAction = "file" | undefined;

/** The cases one receipt covers: the batch while `saved` is its last case, else the one saved case. */
export function receiptCases(
  saved: AcgmeCase | null,
  batch: readonly AcgmeCase[],
): AcgmeCase[] {
  if (!saved) return [];
  return batch.length > 1 && batch[batch.length - 1] === saved ? [...batch] : [saved];
}

/** "G-7K3Q9", or "3 cases" for a batch. */
export function receiptLabel(all: readonly AcgmeCase[]): string {
  return all.length > 1 ? `${all.length} cases` : (all[0]?.caseId ?? "");
}

/** A filing state that means the case has gone to ACGME: Submit was tapped, read-back found it, or it changed since. */
const sentToAcgme = (s: FilingState | undefined): boolean =>
  s?.status === "submitted" || s?.status === "filed" || s?.status === "changed";

/**
 * Undo shows on a receipt whose cases are all still in the log and none of which has been submitted, filed or changed
 * since filing (`filing` is the filing store's snapshot: its data is keyed by case ID). While the filing store has not
 * loaded, or could not be read, a case's status is unknown and may be submitted, filed or changed: no Undo then
 * (D-13, ADR-001), as the single-case receipt's `actionable` check did before U3.5.
 */
export function receiptUndo(
  all: readonly AcgmeCase[],
  log: readonly AcgmeCase[],
  filing: {
    loaded: boolean;
    error: string | null;
    data: Readonly<Record<string, FilingState>>;
  },
): boolean {
  if (!filing.loaded || filing.error) return false;
  const ids = new Set(log.map((c) => c.caseId));
  return (
    all.length > 0 &&
    all.every((c) => ids.has(c.caseId) && !sentToAcgme(filing.data[c.caseId]))
  );
}

/** The toast's one other action: File now for a single case a resident can file now (canFileNow); none otherwise. */
export function receiptAction(
  all: readonly AcgmeCase[],
  canFile: boolean,
  acgme: boolean,
): ReceiptAction {
  return all.length === 1 && acgme && canFile ? "file" : undefined;
}

/** The log after Undo: the receipt's cases removed, by case ID, and nothing else. */
export const undoReceipt = (
  log: readonly AcgmeCase[],
  all: readonly AcgmeCase[],
): AcgmeCase[] => withoutBatch(log, all);

/**
 * One write at a time: while `flag.current` is set, a call is refused (false) and its action never starts. The flag is
 * set before the action and cleared after it, also when it throws (the error goes to the caller). The Quick Log's
 * write, and so Undo, run through this with the owner's `writing` ref.
 */
export async function exclusive(
  flag: { current: boolean },
  action: () => Promise<void>,
): Promise<boolean> {
  if (flag.current) return false;
  flag.current = true;
  try {
    await action();
    return true;
  } finally {
    flag.current = false;
  }
}
