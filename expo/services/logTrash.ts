import { mustKnow, type Cases, type CasesNow } from "./caseChange";
import { FINISH, notedFields, UNSURE, type AcgmeCase } from "../content/acgme/caseModel";
import { asOwed, ASKED, deriveStatus, doubtAsGiven, isGasCases, neverGiven, rowAsPage, rowComesBack, saidOtherwise, stillOwing, unsureCases, withDoubt, type GasCase } from "../content/caseWorkspace";
import { isSent } from "../content/acgme/filingStatus";
import { meet } from "../content/oneSet";
import { isSample } from "../content/sample";
import {
  DELETED_FROM_LOG,
  LIVE_AGAIN,
  RESTORED_TO_LOG,
  moveToTrash,
  restoreFromTrash,
  daysLeft,
  draftMark,
  fieldMarks,
  sameOlder,
  withPageEdits,
  type Trashed,
} from "../content/acgme/trash";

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
 * S-209: the delete keeps the case's updatedAt; Restore sets it.
 */
export function markLogged(c: GasCase, loggedAt: string | undefined, now: Date): GasCase {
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
 * S-208, S-227: the entry with the page's draft as it is now, so Restore can tell an edit made after this delete. S-585: an
 * entry of an older Gas that says nothing of a class or age band its page still asks for says so from now on.
 */
const withPage = (t: Trashed, page: GasCase, cleared: boolean): Trashed => ({
  ...t,
  ...(cleared ? { case: asOwed(t.case, page) } : {}),
  pageId: page.id,
  pageMark: draftMark(page.draft),
  pageFields: fieldMarks(page.draft),
  ...(cleared ? { loggedAt: page.loggedAt } : {}),
});

/**
 * S-586: finishes a delete that left the page marked logged with its row in Trash: a Gas before S-175 did, and so can one
 * closed between two writes on the old stores. The page and the entry are then as deleteLogged leaves them.
 */
export function finishDeletes(lists: CasesNow, sent: Sent): CasesNow {
  const inLog = new Set(lists.log.map((r) => r.caseId));
  let { trash } = lists;
  const pages = lists.pages.map((c) => {
    const t = clears(c, sent) && !inLog.has(c.draft.caseId) && trash.find((x) => x.case.caseId === c.draft.caseId);
    if (!t) return c;
    trash = trash.map((x) => (x === t ? withPage(t, c, true) : x));
    return markLogged(c, undefined, new Date(t.deletedAt));
  });
  return trash === lists.trash ? lists : { ...lists, pages, trash };
}

/** S-743: a label known only from a case that could not be read. It may be on ACGME, so its entry stays; its page is still asked. */
export const unproven = (lists: CasesNow, label: string): boolean => !!lists.unproven?.(label);
/** The delete of this entry took the logged mark of its page: the two were in step, and the case was not sent. */
const tookMark = (t: Trashed) => !!t.pageId && !!t.loggedAt;
/**
 * S-459: a page takes the values of its entry in Trash as those of the delete. Not from an entry deleted without a logged
 * page and not sent: then nothing tells which of the two is newer, so a class or band that they say otherwise is asked.
 * S-439: nor does it for one that the entry says may not have been answered.
 */
export function meetsEntry(lists: CasesNow, page: GasCase, gone: Trashed, now: Date, sent: Sent): GasCase {
  const entry = gone.case;
  const doubted = doubtAsGiven(entry, page) !== entry;
  const alone = !page.filedAt && (unproven(lists, entry.caseId) || ((!tookMark(gone) || doubted) && !sent(entry.caseId)));
  return meet(page, entry, now, { sent: !alone, old: alone }).page;
}

/**
 * D-14a. Moves the case from the log to Trash. A queued edit must never be discarded by a tap on an older rendering.
 * S-175: the case page's case for this row is marked not logged, so its page offers logging again; the trash entry keeps
 * when it was logged for Restore. A case `sent` names, or one filed after read-back, keeps its logged state.
 * S-348: the row, the entry and the page change in one write. On the old stores Trash is written first, so a stop leaves
 * the case in both lists; Delete, Restore or logging it again finishes (ADR-007 §10).
 */
export const deleteLogged = (cases: Cases, selected: AcgmeCase, now: Date, sent?: Sent): Promise<Trashed | undefined> =>
  cases.change((lists) => rowToTrash(lists, selected, now, sent));

export function rowToTrash(lists: CasesNow, selected: AcgmeCase, now: Date, sent?: Sent): { next: CasesNow; result: Trashed | undefined } {
  mustKnow(lists, "pages", "log");
  const current = lists.log.find((c) => c.caseId === selected.caseId);
  if (!current) return { next: lists, result: undefined };
  if (current !== selected) throw Error("This case changed. Check it again before deleting.");
  const labelled = lists.pages.filter((c) => c.draft.caseId === selected.caseId);
  const page = labelled.find((c) => clears(c, sent)) ?? labelled[0];
  const cleared = page && clears(page, sent);
  const { cases: log, trash } = moveToTrash(lists.log, lists.trash, selected.caseId, now);
  const result = page ? withPage(trash[0], page, !!cleared) : trash[0];
  return {
    next: {
      ...lists,
      log,
      trash: [result, ...trash.slice(1)],
      pages: cleared ? lists.pages.map((c) => (c === page ? markLogged(c, undefined, now) : c)) : lists.pages,
    },
    result,
  };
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
 * read, every case counts as sent. S-459: the entry keeps its own label, which may not be the page's any more. S-590: a
 * class or age band nobody answered on the page is no answer of the page's, so the row keeps its own under the note.
 */
function keepOwed(lists: CasesNow, page: GasCase, sent: Sent): CasesNow {
  const { row, entry } = owing(lists, page, sent);
  // A list that nothing changes stays the same one, so one that cannot be read does not hold up the page's delete.
  return {
    ...lists,
    log: lists.log.some((c) => row(c) !== c) ? lists.log.map(row) : lists.log,
    trash: lists.trash.some((t) => entry(t) !== t) ? lists.trash.map(entry) : lists.trash,
  };
}
/** What keepOwed makes of a log row and of a Trash entry. */
function owing(lists: CasesNow, page: GasCase, sent: Sent) {
  const label = page.draft.caseId;
  const never = neverGiven(page);
  const last = (c: AcgmeCase, isSent = sent(label)) => {
    if (isSent) return stillOwing(c, page);
    const own = {
      ...(never.includes(ASKED.asa) && c.kind === "procedure" ? { asa: c.asa, ...(c.emergency ? { emergency: true } : {}) } : {}),
      ...(never.includes(ASKED.ageBand) ? { ageBand: c.ageBand } : {}),
    };
    return rowAsPage(c, { ...page, draft: { ...page.draft, ...own } as AcgmeCase }, true);
  };
  const row = (c: AcgmeCase) => (c.caseId === label ? last(c) : c);
  const inLog = lists.log.find((c) => c.caseId === label);
  const entry = (t: Trashed) => {
    if (t.pageId !== page.id && t.case.caseId !== label) return t;
    // Another copy in the log (an older backup): Trash keeps its own, and the delete is refused (checkCollision).
    if (inLog && JSON.stringify(inLog) !== JSON.stringify(t.case)) return t;
    // A sent case whose page was never marked logged takes no value from it (D-13).
    // S-459: one whose delete took this page's logged mark was not sent, also while the filing record cannot be read.
    const isSent = sent(label) && !(lists.unreadable.has("filing") && t.pageId === page.id && tookMark(t));
    const edited = isSent && isOpen(page) ? t.case : { ...withPageEdits(t, page.draft), caseId: t.case.caseId };
    const kept = last(edited, isSent);
    return JSON.stringify(kept) === JSON.stringify(t.case) ? t : { ...t, case: kept };
  };
  return { row, entry };
}

/**
 * S-263: "Delete this case" on the case page: its log entry goes to the Trash and the page goes, in one change. A
 * submitted or filed case keeps its log entry (D-13, ADR-001); the page says so (deleteCaseLine).
 */
export const deleteCase = (cases: Cases, id: string, now: Date, sent: Sent): Promise<void> =>
  cases.change((lists) => {
    const page = lists.pages.find((c) => c.id === id);
    return { next: withoutPage(page ? entryToTrash(lists, page, now, sent) : lists, id, sent), result: undefined };
  });

/** The first half of deleteCase: the page stays, marked not logged. */
export const trashLogEntry = (cases: Cases, page: GasCase, now: Date, sent: Sent): Promise<void> =>
  cases.change((lists) => ({ next: entryToTrash(lists, page, now, sent), result: undefined }));

function entryToTrash(lists: CasesNow, page: GasCase, now: Date, sent: Sent): CasesNow {
  const kept = keepOwed(lists, page, sent);
  const row = rowToo(page, kept.log, sent);
  return row ? rowToTrash(kept, row, now, sent).next : kept;
}

/** The rows of pages about to be replaced by `next`, with what those pages still asked (keepOwed); the pages stay. */
export function owedOnRows(lists: CasesNow, next: readonly GasCase[], sent: Sent): CasesNow {
  const stay = new Set(next.map((c) => c.id));
  return lists.pages.filter((c) => !stay.has(c.id)).reduce((now, page) => keepOwed(now, page, sent), lists);
}

/** S-439: the pages of a stored list that read, also when others do not. `damaged`: the labels of those; absent when not every label is known. */
function pagesIn(text: string | null): { pages: GasCase[]; damaged?: ReadonlySet<string> } {
  try {
    const list = JSON.parse(text ?? "").data as GasCase[];
    const labels = list.filter((c) => !isGasCases([c])).map((c) => c?.draft?.caseId);
    return { pages: list.filter((c) => isGasCases([c])), damaged: labels.every(Boolean) ? new Set(labels) : undefined };
  } catch {
    return { pages: [] };
  }
}
/** Its class and band are those of its delete. After an earlier Reset it can have a later answer of its page than the copy before. */
function asDeleted({ case: c, pageFields: then }: Trashed): boolean {
  const now = fieldMarks(c);
  return !!then && ["asa", "emergency", "ageBand"].every((f) => now[f] === then[f]);
}
/**
 * S-439: owedOnRows when the list of pages (`held`) cannot be read. A page of it that does read tells what it asked; for
 * another the copy before the last change (`before`) does. A log row is in step with its page, so its own class and band are
 * the later ones. A page goes on without its Trash entry, so the entry takes what the copy was given since the delete, and
 * where nothing tells which is later it says so of a class or band that the copy has otherwise. A row that neither tells of
 * keeps its values, and says of a class or band that can be a placeholder that it may not have been answered, as in a backup
 * made then. Not one of a sent case (D-13).
 */
export function doubtOnRows(lists: CasesNow, held: string | null, before: string | null, next: readonly GasCase[], sent: Sent): CasesNow {
  const { pages, damaged } = pagesIn(held);
  const stays = new Set(next.map((c) => c.draft.caseId));
  const told = new Set([...stays, ...pages.flatMap((c) => [c.id, c.draft.caseId])]);
  const older = new Map(pagesIn(before).pages.flatMap((c) => [[c.draft.caseId, c], [c.id, c]]));
  const known = (c: AcgmeCase, pageId = "") =>
    isSent(lists.filing[c.caseId]) || isSample(c) || told.has(c.caseId) || told.has(pageId) || damaged?.has(c.caseId) === false;
  const doubt = (c: AcgmeCase, page: GasCase | undefined) => {
    if (page) return stillOwing(c, page);
    const { reconcile } = unsureCases([c])[0];
    return JSON.stringify(reconcile) === JSON.stringify(c.reconcile) ? c : { ...c, reconcile };
  };
  const { log, trash } = pages.filter((c) => !stays.has(c.draft.caseId)).reduce((now, page) => keepOwed(now, page, sent), lists);
  const row = (c: AcgmeCase) => (known(c) ? c : doubt(c, older.get(c.caseId)));
  const entry = (t: Trashed) => {
    if (known(t.case, t.pageId)) return t;
    const page = older.get(t.pageId ?? "") ?? older.get(t.case.caseId);
    if (page && tookMark(t) && asDeleted(t) && t.pageId === page.id) return owing(lists, page, sent).entry(t);
    const kept = doubt(t.case, page);
    const noted = (prefix: string) => notedFields(kept.reconcile, prefix);
    const differ = page ? saidOtherwise(kept, page).filter((f) => !noted(FINISH).includes(f) && !noted(UNSURE).includes(f)) : [];
    if (differ.length) return { ...t, case: withDoubt(kept, [...noted(UNSURE), ...differ]) };
    return kept === t.case ? t : { ...t, case: kept };
  };
  return {
    ...lists,
    log: log.some((c) => row(c) !== c) ? log.map(row) : log,
    trash: trash.some((t) => entry(t) !== t) ? trash.map(entry) : trash,
  };
}

/** S-456: takes the page itself away; its open questions stay with its row (keepOwed). */
export const removePage = (cases: Cases, id: string, sent: Sent): Promise<void> =>
  cases.change((lists) => ({ next: withoutPage(lists, id, sent), result: undefined }));

function withoutPage(lists: CasesNow, id: string, sent: Sent): CasesNow {
  const page = lists.pages.find((c) => c.id === id);
  return { ...(page ? keepOwed(lists, page, sent) : lists), pages: lists.pages.filter((c) => c.id !== id) };
}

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

/** On the old stores Trash is written last: closed before it, the case is in both lists and Restore can run again. A
 * second deletion creates a different trash entry even if its case and date are unchanged.
 * S-175: the case page's case is marked logged again (its old time), only while it is still not
 * logged; a case logged again since the delete keeps that later time.
 * S-208: if the case page's case (not logged, not filed) was edited since the delete, its draft no longer matches the
 * fingerprint the delete kept (`pageMark`); Restore then refuses and changes nothing, so the log never holds values the
 * page no longer shows. The page itself decides: a log row changed on the Log tab or a staff list that
 * changed since never refuses. An entry with no fingerprint (deleted before S-208) restores as before.
 * S-227: a case that kept its logged state (sent, filed, or its filing record not known at the delete) is never refused:
 * its page cannot log it again. The row comes back with the page's edits, so a filed case reads changed since filing
 * (ADR-001) and never returns to Ready to file. The page's case is found by its own id, so a case given a new Gas label
 * since the delete counts as edited, and its old label never comes back as a second row.
 * S-456: the row of a case not sent (`sent`) owes only what its page still asks. S-540: a class or age band it was given
 * comes back with it, and the page's history names the page's own (oneSet.ts). A page an older backup brought back after
 * the delete takes all of the row's answers. S-487: that is no edit since the delete, so it is not refused; such a page
 * has no line of this delete in its history.
 * S-488: refused while the log has another copy of the same older case. */
export const restoreLogged = (cases: Cases, selected: Trashed, now: Date, sent: Sent = () => false): Promise<void> =>
  cases.change((lists) => {
    mustKnow(lists, "pages", "log");
    const mine = lists.pages.filter((c) =>
      selected.pageId ? c.id === selected.pageId : c.draft.caseId === selected.case.caseId,
    );
    const page = mine.find(isOpen) ?? mine[0];
    if (!lists.trash.includes(selected) || !daysLeft(selected, now))
      throw Error("This Trash entry is no longer available. Check the case log.");
    if (lists.log.some((c) => c.caseId !== selected.case.caseId && sameOlder(c, selected.case))) throw Error(LIVE_AGAIN);
    // S-456: last touched before the delete, yet not the page the delete saw: an older backup brought it back.
    const older =
      !!page &&
      page.updatedAt < selected.deletedAt &&
      (!selected.pageId || draftMark(page.draft) !== selected.pageMark);
    const cameBack = older && !page.history.some((h) => h.at === selected.deletedAt);
    if (page && isOpen(page) && !cameBack && selected.pageMark !== undefined && draftMark(page.draft) !== selected.pageMark)
      throw Error(RESTORE_CHANGED);
    const edited = page && !older ? withPageEdits(selected, page.draft) : selected.case;
    const unsent = page && !sent(selected.case.caseId) && (isOpen(page) || selected.loggedAt || !selected.pageId);
    const row = unsent && !older ? rowComesBack(edited, page) : edited;
    const entries = lists.trash.map((t) => (t === selected ? { ...t, case: row } : t));
    // S-487, S-541: a page that came back from a backup, or was never marked logged, has no old time to take.
    const at = selected.loggedAt ?? now.toISOString();
    const back = (c: GasCase) => {
      if (c !== page) return c;
      const met = older ? meetsEntry(lists, c, selected, now, sent) : c;
      return isOpen(met) ? markLogged(met, at, now) : met;
    };
    return {
      next: {
        ...lists,
        log: restoreFromTrash(lists.log, entries, row.caseId).cases,
        pages: page ? lists.pages.map(back) : lists.pages,
        trash: lists.trash.filter((t) => t !== selected),
      },
      result: undefined,
      trashLast: true,
    };
  });
