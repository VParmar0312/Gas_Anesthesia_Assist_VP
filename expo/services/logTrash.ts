import type { Store } from "./store";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { deriveStatus, type GasCase } from "../content/caseWorkspace";
import {
  DELETED_FROM_LOG,
  RESTORED_TO_LOG,
  moveToTrash,
  restoreFromTrash,
  daysLeft,
  draftMark,
  type Trashed,
} from "../content/acgme/trash";

type Log = Store<AcgmeCase[]>;
type Trash = Store<Trashed[]>;
type Workspace = Store<GasCase[]>;
/** True for a case label whose case was submitted or filed on ACGME: its case page keeps its logged state. */
type Sent = (caseId: string) => boolean;

/**
 * S-175: the case page's own case for a log row: logged, not filed after read-back and not sent. A sent or filed case
 * keeps its logged state (D-13, ADR-001): clearing it would offer filing again for an entry already on ACGME.
 */
const pageCase = (cases: GasCase[], caseId: string, sent?: Sent) =>
  cases.find(
    (c) =>
      c.draft.caseId === caseId && !!c.loggedAt && !c.filedAt && !sent?.(caseId),
  );

/**
 * S-175: the case page's case with its logged state set or cleared, its status derived again, and a history line.
 * S-209: the delete keeps the case's updatedAt, so a deleted case never becomes the case touched last (OR's current
 * case); Restore sets it.
 */
function markLogged(c: GasCase, loggedAt: string | undefined, now: Date): GasCase {
  const at = now.toISOString();
  const next: GasCase = {
    ...c,
    updatedAt: loggedAt ? at : c.updatedAt,
    history: [
      ...c.history,
      {
        at,
        input: "manual",
        added: loggedAt ? RESTORED_TO_LOG : DELETED_FROM_LOG,
      },
    ],
  };
  if (loggedAt) next.loggedAt = loggedAt;
  else delete next.loggedAt;
  return { ...next, status: deriveStatus(next) };
}

/**
 * D-14a. Lock the log first in both directions. A queued edit must never be
 * discarded by a tap on an older rendering. Save the destination first.
 * S-175: with `workspace`, the queues are taken workspace, log, trash (as services/workspaceLog.ts does), and the case
 * page's case for this row is marked not logged, so its page offers logging again; the trash entry keeps when it was
 * logged for Restore. A case `sent` names, or one filed after read-back, keeps its logged state. If the last write
 * fails, the case is out of the log while its page still says logged; Restore, or logging it again, puts it back
 * (logCases never adds a second copy of a label already in the log).
 */
export async function deleteLogged(
  log: Log,
  trash: Trash,
  selected: AcgmeCase,
  now: Date,
  workspace?: Workspace,
  sent?: Sent,
) {
  let removed: Trashed | undefined;
  const fromLog = (mine?: GasCase) =>
    log.updateAfter(async (cases) => {
      const current = cases.find((c) => c.caseId === selected.caseId);
      if (!current) return cases;
      if (current !== selected)
        throw Error("This case changed. Check it again before deleting.");
      await trash.update((rows) => {
        const moved = moveToTrash(cases, rows, selected.caseId, now);
        const entry = moved.trash[0];
        // S-208: the page's draft as it is now, so Restore can tell an edit made after this delete.
        removed = mine?.loggedAt
          ? { ...entry, loggedAt: mine.loggedAt, pageMark: draftMark(mine.draft) }
          : entry;
        return [removed, ...moved.trash.slice(1)];
      });
      return cases.filter((c) => c !== current);
    });
  if (!workspace) {
    await fromLog();
    return removed;
  }
  await workspace.updateAfter(async (gas) => {
    const mine = pageCase(gas, selected.caseId, sent);
    await fromLog(mine);
    if (!mine || !removed) return gas;
    return gas.map((c) => (c === mine ? markLogged(c, undefined, now) : c));
  });
  return removed;
}

/** S-208: Restore's refusal when the case page's case was edited after its log row was deleted. */
export const RESTORE_CHANGED =
  "This case changed after it was deleted. Log it again from its page instead.";

/** If cleanup fails the identical copy is safe to retry. A second deletion
 * creates a different trash entry even if its case and date are unchanged.
 * S-175: with `workspace`, the case page's case is marked logged again (its old time), only while it is still not
 * logged; a case logged again since the delete keeps that later time.
 * S-208: if the case page's case (not logged, not filed) was edited since the delete, its draft no longer matches the
 * fingerprint the delete kept (`pageMark`); Restore then refuses and changes nothing, so the log never holds values the
 * page no longer shows. The page itself decides: a log row changed on the Log tab (Fix my year) or a staff list that
 * changed since never refuses. An entry with no fingerprint (deleted before S-208) restores as before. */
export async function restoreLogged(
  log: Log,
  trash: Trash,
  selected: Trashed,
  now: Date,
  workspace?: Workspace,
) {
  const toLog = (mine?: GasCase) =>
    log.updateAfter(async (cases) => {
      await trash.load();
      const { data, error } = trash.snapshot();
      if (error || !data.includes(selected) || !daysLeft(selected, now))
        throw Error(
          "This Trash entry is no longer available. Check the case log.",
        );
      if (mine && selected.pageMark !== undefined && draftMark(mine.draft) !== selected.pageMark)
        throw Error(RESTORE_CHANGED);
      return restoreFromTrash(cases, data, selected.case.caseId).cases;
    });
  if (!workspace) await toLog();
  else
    await workspace.updateAfter(async (gas) => {
      const mine = gas.find(
        (c) =>
          c.draft.caseId === selected.case.caseId && !c.loggedAt && !c.filedAt,
      );
      await toLog(mine);
      const at = selected.loggedAt;
      if (!mine || !at) return gas;
      return gas.map((c) => (c === mine ? markLogged(c, at, now) : c));
    });
  await trash.update((rows) => rows.filter((item) => item !== selected));
}
