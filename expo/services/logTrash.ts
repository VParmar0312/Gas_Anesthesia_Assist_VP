import type { Store } from "./store";
import type { AcgmeCase } from "../content/acgme/caseModel";
import {
  moveToTrash,
  restoreFromTrash,
  daysLeft,
  type Trashed,
} from "../content/acgme/trash";

type Log = Store<AcgmeCase[]>;
type Trash = Store<Trashed[]>;

/** D-14a. Lock the log first in both directions. A queued edit must never be
 * discarded by a tap on an older rendering. Save the destination first. */
export async function deleteLogged(
  log: Log,
  trash: Trash,
  selected: AcgmeCase,
  now: Date,
) {
  let removed: Trashed | undefined;
  await log.updateAfter(async (cases) => {
    const current = cases.find((c) => c.caseId === selected.caseId);
    if (!current) return cases;
    if (current !== selected)
      throw Error("This case changed. Check it again before deleting.");
    await trash.update((rows) => {
      const moved = moveToTrash(cases, rows, selected.caseId, now);
      removed = moved.trash[0];
      return moved.trash;
    });
    return cases.filter((c) => c !== current);
  });
  return removed;
}

/** If cleanup fails the identical copy is safe to retry. A second deletion
 * creates a different trash entry even if its case and date are unchanged. */
export async function restoreLogged(
  log: Log,
  trash: Trash,
  selected: Trashed,
  now: Date,
) {
  await log.updateAfter(async (cases) => {
    await trash.load();
    const { data, error } = trash.snapshot();
    if (error || !data.includes(selected) || !daysLeft(selected, now))
      throw Error(
        "This Trash entry is no longer available. Check the case log.",
      );
    return restoreFromTrash(cases, data, selected.case.caseId).cases;
  });
  await trash.update((rows) => rows.filter((item) => item !== selected));
}
