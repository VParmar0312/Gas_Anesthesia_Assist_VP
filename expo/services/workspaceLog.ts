import type { Store } from "./store";
import { logCases, type LogResult } from "../content/caseNow";
import type { GasCase } from "../content/caseWorkspace";
import { asGiven, FINISH, type AcgmeCase } from "../content/acgme/caseModel";
import { asUnfinished } from "../content/acgme/quickLog";
import type { Trashed } from "../content/acgme/trash";
import { removedFromLog } from "../content/logFlow";
import { fixYears } from "../content/acgme/graduation";
import type { Residency } from "../content/acgme/pace";
import { answerLogQuestion, changeLogAnswer, savedFields, type LogField } from "../content/logQuestions";

/**
 * S-451: one tapped answer on a To finish row. When the case's page still asks the same question, the answer goes on the
 * page and the row together, so neither asks again; else `done` replaces the row.
 */
export async function answerLogged(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  done: AcgmeCase,
  field: LogField,
  value: string,
  now: Date,
) {
  const answer = (c: GasCase) => answerLogQuestion(c, field, [value], now);
  const page = workspace.snapshot().data.find((w) => w.draft.caseId === done.caseId);
  if (page?.loggedAt && !page.filedAt && answer(page) !== page)
    await editCaseFields(workspace, log, page.id, answer, (b, a) => savedFields(field, b, a));
  else await log.update((rows) => rows.map((r) => (r.caseId === done.caseId ? done : r)));
}

/**
 * Acquire the workspace queue first, then the log queue. Never write a render snapshot.
 * If the second disk write fails the preparation is still open. Retry finds the saved
 * caseId in the log and finishes the marker without appending another copy.
 * S-210: with `trash` (the case page's own Log case), a case removed from the log and logged again here is logged as
 * new: its old Trash entry is dropped in the same write (queues taken workspace, log, trash, as deleteLogged takes
 * them), so a later delete or Restore of that label never meets a stale copy. S-227: the entry is matched by the case's
 * own id too, so one deleted under a label since replaced goes with it. Only a case not logged and not filed is
 * logged here (logCases), so no filing record is touched.
 */
export async function saveToLog(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  ids: string[],
  now: Date,
  intent: "ready" | "finish-later",
  keep?: (c: GasCase) => boolean,
  trash?: Store<Trashed[]>,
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
      result = logCases(cases, current, take, now);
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
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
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
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  now: () => Date = () => new Date(),
): () => void {
  const ready = (s: Store<GasCase[]> | Store<AcgmeCase[]>) => s.snapshot().loaded && !s.snapshot().error;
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

/** Only copy explicitly edited fields. A more recent unrelated log edit must survive. */
export function editCaseFields(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
  id: string,
  change: (c: GasCase) => GasCase,
  /** The fields to copy, or how to name them from the stored case before and after the change. */
  fields: string[] | ((before: GasCase, after: GasCase) => string[]),
) {
  return workspace.updateAfter(async (cases) => {
    const c = cases.find((x) => x.id === id);
    if (!c) return cases;
    const next = change(c);
    if (next === c) return cases;
    if (c.loggedAt && !c.filedAt) {
      const copied = typeof fields === "function" ? fields(c, next) : fields;
      const patch = Object.fromEntries(
        Object.entries(next.draft).filter(([key]) => copied.includes(key)),
      );
      await log.update((rows) =>
        rows.map((r) => {
          if (r.caseId !== c.draft.caseId) return r;
          // S-376: a row whose own note says what it owes keeps that note true to what is still owed.
          return r.reconcile?.some((n) => n.startsWith(FINISH))
            ? asUnfinished({ ...asGiven(r), ...patch } as AcgmeCase)
            : ({ ...r, ...patch } as AcgmeCase);
        }),
      );
    }
    return cases.map((x) => (x === c ? next : x));
  });
}

/**
 * S-227: "Fix my year" on the log and on the case pages of the same cases, in one action, so a case deleted and logged
 * again keeps the corrected year. A case not in the log is not touched.
 */
export function fixLoggedYears(
  workspace: Store<GasCase[]>,
  log: Store<AcgmeCase[]>,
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
