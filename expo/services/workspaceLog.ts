import type { StoreView } from "./store";
import { logCases, type LogResult } from "../content/caseNow";
import { pageAsRow, pageMeetsRow, rowAsPage, type GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { confirmDraft } from "../content/acgme/quickLog";
import type { Trashed } from "../content/acgme/trash";
import { removedFromLog } from "../content/logFlow";
import { fixYears } from "../content/acgme/graduation";
import type { Residency } from "../content/acgme/pace";
import { mergeById } from "../content/workspaceBackup";
import { changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";

/** True for a case label that is, or may be, on ACGME (D-13). */
type Sent = (caseId: string) => boolean;

/** The page of a log row's case, by its label. */
const isPageOf = (row: AcgmeCase) => (c: GasCase) => c.draft.caseId === row.caseId;

/**
 * S-451, S-456: one tapped answer on a To finish row. When the case has a page, logged or not, the answer goes on the
 * page and the row together, so neither asks again; else, or when the page already says so, `done` replaces the row.
 */
export async function answerLogged(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  done: AcgmeCase,
  field: LogField,
  value: string,
  now: Date,
) {
  const answer = (c: GasCase) => changeLogAnswer(c, field, [value], now);
  const page = workspace.snapshot().data.find(isPageOf(done));
  if (page && !page.filedAt && answer(page) !== page)
    await editCaseFields(workspace, log, page.id, answer, (b, a) => savedFields(field, b, a));
  else await log.update((rows) => rows.map((r) => (r.caseId === done.caseId ? done : r)));
}

/**
 * S-456: a change to case pages and their log rows together. When the pages' write is refused, the rows it changed go
 * back to what they were and those it added go, so page and row still agree.
 */
async function changeBoth(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  change: (cases: GasCase[], setRows: (to: (rows: AcgmeCase[]) => AcgmeCase[]) => Promise<void>) => Promise<GasCase[]>,
) {
  const was = new Map<AcgmeCase, AcgmeCase[]>();
  const setRows = (to: (rows: AcgmeCase[]) => AcgmeCase[]) =>
    log.update((rows) => {
      const next = to(rows);
      next.forEach((r, i) => r !== rows[i] && was.set(r, rows.slice(i, i + 1)));
      return next;
    });
  try {
    await workspace.updateAfter((cases) => change(cases, setRows));
  } catch (e) {
    if (log.snapshot().data.some((r) => was.has(r)))
      await log.update((rows) => rows.flatMap((r) => was.get(r) ?? [r])).catch(() => {});
    throw e;
  }
}

/** S-456: the confirm sheet's Save. A case that has a page takes the same values there. */
export async function confirmLogged(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  original: AcgmeCase,
  edited: AcgmeCase,
) {
  const page = isPageOf(edited);
  if (!workspace.snapshot().data.some(page)) return log.update((rows) => confirmDraft(rows, original, edited));
  await changeBoth(workspace, log, async (cases, setRows) => {
    await setRows((rows) => confirmDraft(rows, original, edited));
    return cases.map((c) => (page(c) ? pageAsRow(c, { ...edited, reconcile: undefined }, original) : c));
  });
}

/**
 * S-456: adds log rows from a backup or a list, none over a row already here. One with a page here meets it
 * (pageMeetsRow); one `sent` names is added as it is. With no page to meet only the log is used, so the log can be
 * restored while the pages cannot be read.
 */
export async function addRows(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  rows: AcgmeCase[],
  sent: Sent = () => false,
) {
  let result = { added: 0, kept: 0 };
  let met: GasCase[] = [];
  const add = (cases: GasCase[]) => (have: AcgmeCase[]) => {
    const m = mergeById(have, rows, (c) => c.caseId);
    result = m;
    const fresh = new Map(m.merged.slice(have.length).filter((r) => !sent(r.caseId)).map((r) => [r.caseId, r]));
    met = cases.map((c) => {
      const row = c.filedAt ? undefined : fresh.get(c.draft.caseId);
      return row ? pageMeetsRow(c, row, false) : c;
    });
    return m.merged.map((r) => {
      const page = fresh.has(r.caseId) ? met.find(isPageOf(r)) : undefined;
      return page ? rowAsPage(r, page) : r;
    });
  };
  await workspace.load();
  await log.load();
  const here = new Set(log.snapshot().data.map((r) => r.caseId));
  const meets = rows.filter((r) => !here.has(r.caseId) && !sent(r.caseId));
  if (!workspace.snapshot().data.some((c) => meets.some((r) => isPageOf(r)(c)))) {
    await log.update(add([]));
    return result;
  }
  await changeBoth(workspace, log, async (cases, setRows) => {
    await setRows(add(cases));
    return met;
  });
  await markLogged(workspace, log);
  return result;
}

/** S-456: a page whose row a backup brought is marked logged now, not at the next launch, so a sent case reads as sent. */
const markLogged = (workspace: StoreView<GasCase[]>, log: StoreView<AcgmeCase[]>) =>
  finishLogged(workspace, log, new Date()).catch(() => {});

/** S-456: a change to the case pages that also brings the log rows they already have in line, but never one `sent` names. */
export function editPages(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  change: (cases: GasCase[]) => GasCase[],
  sent: Sent = () => false,
) {
  return changeBoth(workspace, log, async (cases, setRows) => {
    await log.load();
    const next = change(cases);
    const changed = next.filter((c) => !cases.includes(c) && !c.filedAt);
    const synced = (r: AcgmeCase) => {
      const page = sent(r.caseId) ? undefined : changed.find(isPageOf(r));
      return page ? rowAsPage(r, page) : r;
    };
    if (log.snapshot().data.some((r) => synced(r) !== r)) await setRows((rows) => rows.map(synced));
    return next;
  });
}

/**
 * S-456: adds case pages from a backup, none over a page already here. One whose log row is here meets it
 * (pageMeetsRow), or takes its values when `sent` names it. One whose row is in Trash takes that row's values: it was
 * deleted on this phone, after the backup.
 */
export async function addPages(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  pages: GasCase[],
  trash?: StoreView<Trashed[]>,
  sent: Sent = () => false,
) {
  let result = { added: 0, kept: 0 };
  await trash?.load();
  await editPages(workspace, log, (have) => {
    const m = mergeById(have, pages, (c) => c.id);
    result = m;
    return m.merged.map((c) => {
      if (have.includes(c)) return c;
      const row = log.snapshot().data.find((r) => isPageOf(r)(c));
      if (row) return sent(row.caseId) ? pageAsRow(c, row) : pageMeetsRow(c, row, true);
      const gone = trash?.snapshot().data.find((t) => t.pageId === c.id || isPageOf(t.case)(c));
      return gone ? pageAsRow(c, gone.case) : c;
    });
  }, sent);
  await markLogged(workspace, log);
  return result;
}

/**
 * Acquire the workspace queue first, then the log queue. Never write a render snapshot.
 * If the second disk write fails the preparation is still open. Retry finds the saved
 * caseId in the log and finishes the marker without appending another copy.
 * S-210: with `trash` (the case page's own Log case), a case removed from the log and logged again here is logged as
 * new: its old Trash entry is dropped in the same write (queues taken workspace, log, trash, as deleteLogged takes
 * them), so a later delete or Restore of that label never meets a stale copy. S-227: the entry is matched by the case's
 * own id too, so one deleted under a label since replaced goes with it. Only a case not logged and not filed is
 * logged here (logCases), so no filing record is touched. S-456: a row `sent` names stays as it is (D-13).
 */
export async function saveToLog(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  ids: string[],
  now: Date,
  intent: "ready" | "finish-later",
  keep?: (c: GasCase) => boolean,
  trash?: StoreView<Trashed[]>,
  sent: Sent = () => false,
) {
  let result: LogResult | undefined;
  // S-178 fix pass 2: the ids `keep` refused under this queue (a case changed since the caller drew it); not logged.
  let left: string[] = [];
  // S-007 (stranger review, run 144): the log as this write found it, so a count line compares against what was
  // stored, not a render snapshot that may not have loaded yet.
  let before: AcgmeCase[] = [];
  await workspace.updateAfter(async (cases) => {
    // Asked of each case as stored now, so a write queued after the caller's render is seen. An id with no case
    // passes, as before (logCases skips it).
    left = keep ? ids.filter((id) => cases.some((c) => c.id === id && !keep(c))) : [];
    const take = ids.filter((id) => !left.includes(id));
    await log.updateAfter(async (current) => {
      before = current;
      result = logCases(cases, current, take, now, sent);
      // Re-evaluate under both queues. An edit or cleanup can make a required
      // field missing after the confirmation card was drawn. Abort the whole batch.
      if (intent !== "finish-later" && result.owed.length)
        throw Error(
          "Some details are missing. Review the case or choose Finish later.",
        );
      const relogged = cases
        .filter((c) => take.includes(c.id) && removedFromLog(c))
        .filter((c) => result!.cases.some((x) => x.id === c.id && !!x.loggedAt));
      if (trash && relogged.length)
        await trash.update((rows) =>
          rows.filter(
            (t) => !relogged.some((c) => t.pageId === c.id || t.case.caseId === c.draft.caseId),
          ),
        );
      return result.log;
    });
    return result!.cases;
  });
  return { ...result!, before, left };
}

/**
 * S-252: Gas was closed between saveToLog's two writes, so a case is in the log while its page still reads not logged.
 * Marks each such case as saveToLog would have; the log is only read. A case removed from the log is left alone, and
 * one given a new label no longer matches its old row. Filing receipts are kept by label and never touched.
 */
export async function finishLogged(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  now: Date,
) {
  const unmarked = (cases: GasCase[]) => {
    const { data, loaded, error } = log.snapshot();
    if (!loaded || error) return [];
    const labels = new Set(data.map((r) => r.caseId));
    return cases
      .filter((c) => !c.loggedAt && !c.filedAt && !removedFromLog(c) && labels.has(c.draft.caseId))
      .map((c) => c.id);
  };
  // No write when there is nothing to finish, so the one-step backup keeps the last real change.
  if (!unmarked(workspace.snapshot().data).length) return;
  await workspace.update((cases) => logCases(cases, log.snapshot().data, unmarked(cases), now).cases);
}

/** S-252: runs finishLogged once, when both stores have loaded. Returns the unsubscribe. */
export function finishLoggedOnce(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  now: () => Date = () => new Date(),
): () => void {
  const ready = (s: StoreView<GasCase[]> | StoreView<AcgmeCase[]>) => s.snapshot().loaded && !s.snapshot().error;
  const run = () => {
    if (!ready(workspace) || !ready(log)) return;
    stop();
    void finishLogged(workspace, log, now()).catch(() => {
      // The case stays as it was; its page can log it again without a second copy, and the next launch tries again.
    });
  };
  const subs = [workspace.subscribe(run), log.subscribe(run)];
  const stop = () => subs.forEach((off) => off());
  run();
  return stop;
}

/**
 * Only copy explicitly edited fields. A more recent unrelated log edit must survive. S-456: and what must never differ
 * (rowAsPage), to any row the case has: a refused Log case or a restored backup leaves one before the page is logged.
 * The settled row of a logged page takes the edited fields only; so does the row of a logged case `sent` names (D-13).
 */
export function editCaseFields(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  id: string,
  change: (c: GasCase) => GasCase,
  /** The fields to copy, or how to name them from the stored case before and after the change. */
  fields: string[] | ((before: GasCase, after: GasCase) => string[]),
  sent: Sent = () => false,
) {
  return changeBoth(workspace, log, async (cases, setRows) => {
    const c = cases.find((x) => x.id === id);
    if (!c) return cases;
    const next = change(c);
    const copied = typeof fields === "function" ? fields(c, next) : fields;
    // The class takes Emergency with it, for a row a closed app left behind can still hold the last answer's; a sent
    // row takes the edited fields only.
    const patch = (r: AcgmeCase) =>
      Object.entries(next.draft).filter(
        ([key]) => copied.includes(key) || (key === "emergency" && copied.includes("asa") && !sent(r.caseId)),
      );
    // A new label parts the row from its page if the page's write is refused, so the row itself says what is owed.
    const parts = next.draft.caseId !== c.draft.caseId;
    const synced = (r: AcgmeCase) => {
      // An answer the page already shows still goes on a row that differs (a full disk can leave one). Never on a sent one,
      // which also takes nothing from a page that was not marked logged (D-13).
      if (!isPageOf(r)(c) || (sent(r.caseId) && (next === c || !c.loggedAt))) return r;
      const now = { ...r, ...Object.fromEntries(patch(r)) } as AcgmeCase;
      const edited = JSON.stringify(now) === JSON.stringify(r) ? r : now;
      const settled = sent(r.caseId) || (c.loggedAt && !r.reconcile?.length);
      return settled && !parts ? edited : rowAsPage(edited, next, parts);
    };
    const differs = async () => {
      await log.load();
      return log.snapshot().data.some((r) => synced(r) !== r);
    };
    if (!c.filedAt && ((c.loggedAt && next !== c) || (await differs())))
      await setRows((rows) => rows.map(synced));
    return next === c ? cases : cases.map((x) => (x === c ? next : x));
  });
}

/**
 * S-227: "Fix my year" on the log and on the case pages of the same cases, in one action, so a case deleted and logged
 * again keeps the corrected year. A case not in the log is not touched.
 */
export function fixLoggedYears(
  workspace: StoreView<GasCase[]>,
  log: StoreView<AcgmeCase[]>,
  residency: Residency,
  now: Date,
) {
  return workspace.updateAfter(async (cases) => {
    const years = new Map<string, string>();
    await log.update((rows) => {
      const fixed = fixYears(rows, residency);
      for (const r of fixed)
        if (r.date >= residency.start) years.set(r.caseId, String(r.yearInProgram));
      return fixed;
    });
    return cases.map((c) => {
      const year = years.get(c.draft.caseId);
      return year && year !== String(c.draft.yearInProgram)
        ? changeLogAnswer(c, "yearInProgram", [year], now)
        : c;
    });
  });
}
