import type { AcgmeCase } from "../content/acgme/caseModel";
import { milestone } from "../content/acgme/milestones";
import { progressLog } from "../content/cases";
import { missingFrom } from "../content/storedCase";
import { acgmeCaseStore, asRead, caseRecords, caseStore, filingStore, preferencesStore, startingTotalsStore, targetStore, trashStore, workspaceStore } from "./data";

/** S-735: whether every list a minimum is counted from was read, down to the last case, and the
 * resident's own targets (S-789): only then is a count said after a save. */
export const countsRead = (): boolean =>
  [acgmeCaseStore, caseStore, workspaceStore, filingStore, startingTotalsStore, targetStore].map((s) => asRead<unknown>(s)).every((s) => s.loaded && !s.error) &&
  !missingFrom(caseRecords.problems().unread, { log: acgmeCaseStore.snapshot().data, trash: trashStore.snapshot().data, filing: filingStore.snapshot().data }).length;

/**
 * K-29a: the line for the case or cases just logged, or null. Called once, after the save. What it says is kept, so an
 * undo or a delete and the same case logged again do not say it twice. Counts that cannot all be read say nothing.
 */
export function newMilestone(before: readonly AcgmeCase[], after: readonly AcgmeCase[] = acgmeCaseStore.snapshot().data): string | null {
  const [older, pages, filings, totals, prefs] = [asRead(caseStore), asRead(workspaceStore), asRead(filingStore), asRead(startingTotalsStore), asRead(preferencesStore)];
  if (!countsRead() || !prefs.loaded || prefs.error) return null;
  const counting = (log: readonly AcgmeCase[]) => progressLog(log, pages, filings);
  const found = milestone(older.data, counting(before), counting(after), { totals: totals.data, filings: filings.data }, prefs.data.milestones);
  if (!found) return null;
  // The case is saved; a phone too full to keep this may only say the line again.
  void preferencesStore.update((p) => ({ ...p, milestones: [...(p.milestones ?? []), ...found.ids] })).catch(() => {});
  return found.line;
}

let last: { caseId: string; line: string | null } | undefined;
/** A Quick Log save: the write, then what it reached, which its receipt shows. */
export async function logNew(rows: readonly AcgmeCase[], acgme: boolean): Promise<void> {
  await Promise.all([caseStore.load(), startingTotalsStore.load(), targetStore.load()]);
  const before = acgmeCaseStore.snapshot().data;
  await acgmeCaseStore.update((v) => [...v, ...rows]);
  last = { caseId: rows[rows.length - 1].caseId, line: acgme ? newMilestone(before) : null };
}
/** The line for the case the receipt ends on, when that save has one. */
export const reachedBy = (caseId: string): string | null => (last?.caseId === caseId ? last.line : null);
