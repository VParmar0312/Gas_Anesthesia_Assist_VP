import type { StoreView } from "./store";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { deriveStatus, pageAsRow, rowAsPage, stillOwing, type GasCase } from "../content/caseWorkspace";
import {
  DELETED_FROM_LOG,
  RESTORED_TO_LOG,
  moveToTrash,
  restoreFromTrash,
  daysLeft,
  draftMark,
  fieldMarks,
  withPageEdits,
  type Trashed,
} from "../content/acgme/trash";

type Log = StoreView<AcgmeCase[]>;
type Trash = StoreView<Trashed[]>;
type Workspace = StoreView<GasCase[]>;
/** True for a case label whose case was submitted or filed on ACGME: its case page keeps its logged state. */
type Sent = (caseId: string) => boolean;

/**
 * S-175: whether the delete clears this page case's logged state: logged, not filed after read-back and not sent. A
 * sent or filed case keeps it (D-13, ADR-001): clearing it would offer filing again for an entry already on ACGME.
 */
const clears = (c: GasCase, sent?: Sent) =>
  !!c.loggedAt && !c.filedAt && !sent?.(c.draft.caseId);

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
  const fromLog = (page?: GasCase) =>
    log.updateAfter(async (cases) => {
      const current = cases.find((c) => c.caseId === selected.caseId);
      if (!current) return cases;
      if (current !== selected)
        throw Error("This case changed. Check it again before deleting.");
      await trash.update((rows) => {
        const moved = moveToTrash(cases, rows, selected.caseId, now);
        const entry = moved.trash[0];
        // S-208, S-227: the page's draft as it is now, whatever its state, so Restore can tell an edit made after this
        // delete.
        removed = page
          ? {
              ...entry,
              pageId: page.id,
              pageMark: draftMark(page.draft),
              pageFields: fieldMarks(page.draft),
              ...(clears(page, sent) ? { loggedAt: page.loggedAt } : {}),
            }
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
    const labelled = gas.filter((c) => c.draft.caseId === selected.caseId);
    const page = labelled.find((c) => clears(c, sent)) ?? labelled[0];
    await fromLog(page);
    if (!page || !removed || !clears(page, sent)) return gas;
    return gas.map((c) => (c === page ? markLogged(c, undefined, now) : c));
  });
  return removed;
}

/** Not logged and not filed: its page can log it. */
const isOpen = (c: GasCase) => !c.loggedAt && !c.filedAt;

/** The log row a page's delete takes with it: this case's own, unless it was submitted or filed. */
const rowToo = (page: GasCase, rows: readonly AcgmeCase[], sent: Sent) =>
  page.filedAt || sent(page.draft.caseId)
    ? undefined
    : rows.find((r) => r.caseId === page.draft.caseId);

/**
 * S-376: a page about to be deleted takes its open ASA class or age band question with it, so its row, in the log or in
 * Trash, first takes the note that says it is owed; else it would stay or come back with Gas's placeholders as answers.
 * S-450: only the note. An open question can also be a pasted plan disagreeing with the resident's own answer, and that
 * answer stays on the row. S-456: with it go the answers given on the page since the row was deleted; the row of a case
 * sent to ACGME takes those only, and the note for a placeholder nobody answered: while the filing record cannot be
 * read, every case counts as sent.
 */
export async function keepOwed(page: GasCase, log: Log, trash: Trash, sent: Sent): Promise<void> {
  await log.load();
  await trash.load();
  const label = page.draft.caseId;
  const last = (c: AcgmeCase) => (sent(label) ? stillOwing(c, page) : rowAsPage(c, page, true));
  const row = (c: AcgmeCase) => (c.caseId === label ? last(c) : c);
  const inLog = log.snapshot().data.find((c) => c.caseId === label);
  const entry = (t: Trashed) => {
    if (t.pageId !== page.id && t.case.caseId !== label) return t;
    // Another copy in the log (an older backup): Trash keeps its own, and the delete is refused (checkCollision).
    if (inLog && JSON.stringify(inLog) !== JSON.stringify(t.case)) return t;
    // A sent case whose page was never marked logged takes no value from it (D-13).
    const kept = last(sent(label) && isOpen(page) ? t.case : withPageEdits(t, page.draft));
    return kept === t.case ? t : { ...t, case: kept };
  };
  if (log.snapshot().data.some((c) => row(c) !== c)) await log.update((rows) => rows.map(row));
  if (trash.snapshot().data.some((t) => entry(t) !== t)) await trash.update((rows) => rows.map(entry));
}

/**
 * S-263: "Delete this case" on the case page takes its log entry to the Trash first, in the same commit of the Undo
 * window; the page is deleted after it. A submitted or filed case keeps its log entry (D-13, ADR-001); the page says so
 * (deleteCaseLine). If the page's own delete then fails, the case stays, marked not logged (S-456), and Restore puts its
 * entry back.
 */
export async function trashLogEntry(
  page: GasCase,
  log: Log,
  trash: Trash,
  now: Date,
  sent: Sent,
  workspace?: Workspace,
): Promise<void> {
  await keepOwed(page, log, trash, sent);
  const row = rowToo(page, log.snapshot().data, sent);
  if (row) await deleteLogged(log, trash, row, now, workspace, sent);
}

/**
 * S-456: takes the page itself away, its open questions kept (keepOwed) in the same queue, so a Log case that lands in
 * the same instant leaves no row with Gas's placeholders as answers.
 */
export const removePage = (id: string, workspace: Workspace, log: Log, trash: Trash, sent: Sent) =>
  workspace.updateAfter(async (cases) => {
    const page = cases.find((c) => c.id === id);
    if (page) await keepOwed(page, log, trash, sent);
    return cases.filter((c) => c.id !== id);
  });

/** S-263: what deleting the case does to its log entry, said above the button; nothing for a case not in the log. */
export function deleteCaseLine(page: GasCase, rows: readonly AcgmeCase[], sent: Sent): string | undefined {
  if (!rows.some((r) => r.caseId === page.draft.caseId)) return undefined;
  return rowToo(page, rows, sent)
    ? "Its log entry moves to the Trash, where you can restore it for 30 days."
    : "Its log entry stays in your case log, because it may already be on ACGME.";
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
 * page no longer shows. The page itself decides: a log row changed on the Log tab or a staff list that
 * changed since never refuses. An entry with no fingerprint (deleted before S-208) restores as before.
 * S-227: a case that kept its logged state (sent, filed, or its filing record not known at the delete) is never refused:
 * its page cannot log it again. The row comes back with the page's edits, so a filed case reads changed since filing
 * (ADR-001) and never returns to Ready to file. The page's case is found by its own id, so a case given a new Gas label
 * since the delete counts as edited, and its old label never comes back as a second row.
 * S-456: the row of a case not sent (`sent`) owes only what its page still asks. A page an older backup
 * brought back after the delete takes the row's answers instead. */
export async function restoreLogged(
  log: Log,
  trash: Trash,
  selected: Trashed,
  now: Date,
  workspace?: Workspace,
  sent: Sent = () => false,
) {
  // S-456: last touched before the delete, yet not the page the delete saw: an older backup brought it back.
  const older = (page: GasCase) =>
    page.updatedAt < selected.deletedAt && (!selected.pageId || draftMark(page.draft) !== selected.pageMark);
  const toLog = (page?: GasCase) =>
    log.updateAfter(async (cases) => {
      await trash.load();
      const { data, error } = trash.snapshot();
      if (error || !data.includes(selected) || !daysLeft(selected, now))
        throw Error(
          "This Trash entry is no longer available. Check the case log.",
        );
      if (
        page &&
        isOpen(page) &&
        selected.pageMark !== undefined &&
        draftMark(page.draft) !== selected.pageMark
      )
        throw Error(RESTORE_CHANGED);
      const edited = page && !older(page) ? withPageEdits(selected, page.draft) : selected.case;
      const unsent =
        page && !sent(selected.case.caseId) && (isOpen(page) || selected.loggedAt || !selected.pageId);
      const row = unsent && !older(page) ? rowAsPage(edited, page) : edited;
      const entries = data.map((t) => (t === selected ? { ...t, case: row } : t));
      return restoreFromTrash(cases, entries, row.caseId).cases;
    });
  if (!workspace) await toLog();
  else
    await workspace.updateAfter(async (gas) => {
      const mine = gas.filter((c) =>
        selected.pageId
          ? c.id === selected.pageId
          : c.draft.caseId === selected.case.caseId,
      );
      const page = mine.find(isOpen) ?? mine[0];
      await toLog(page);
      const at = selected.loggedAt;
      if (page && older(page)) return gas.map((c) => (c === page ? pageAsRow(c, selected.case) : c));
      if (!page || !isOpen(page) || !at) return gas;
      return gas.map((c) => (c === page ? markLogged(c, at, now) : c));
    });
  await trash.update((rows) => rows.filter((item) => item !== selected));
}
