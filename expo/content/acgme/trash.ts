/**
 * D-14: deleting a case moves it to a trash for 30 days, from which it can be restored; older trash is purged.
 * Pure functions over the two stored lists (services/data.ts acgmeCaseStore, trashStore).
 */
import { AcgmeCase, CaseTag } from "./caseModel";
import { isAcgmeCases } from "./quickLog";

export type Trashed = { case: AcgmeCase; deletedAt: string };
export const TRASH_DAYS = 30;

export function moveToTrash(
  cases: AcgmeCase[],
  trash: Trashed[],
  caseId: string,
  now: Date,
) {
  const target = cases.find((c) => c.caseId === caseId);
  if (!target) return { cases, trash };
  return {
    cases: cases.filter((c) => c.caseId !== caseId),
    trash: [
      { case: target, deletedAt: now.toISOString() },
      ...trash.filter((t) => t.case.caseId !== caseId),
    ],
  };
}

/** Restore puts the case back; if a case with the same ID exists (it should not), the trash copy is dropped. */
export function restoreFromTrash(
  cases: AcgmeCase[],
  trash: Trashed[],
  caseId: string,
) {
  const item = trash.find((t) => t.case.caseId === caseId);
  if (!item) return { cases, trash };
  const exists = cases.some((c) => c.caseId === caseId);
  return {
    cases: exists ? cases : [...cases, item.case],
    trash: trash.filter((t) => t.case.caseId !== caseId),
  };
}

/** Items deleted more than 30 days ago are removed for good. */
export function purgeTrash(trash: Trashed[], now: Date): Trashed[] {
  const limit = now.getTime() - TRASH_DAYS * 86_400_000;
  return trash.filter((t) => Date.parse(t.deletedAt) > limit);
}

export const daysLeft = (t: Trashed, now: Date) =>
  Math.max(
    0,
    Math.ceil(
      (Date.parse(t.deletedAt) + TRASH_DAYS * 86_400_000 - now.getTime()) /
        86_400_000,
    ),
  );

export function isTrash(value: unknown): value is Trashed[] {
  return (
    Array.isArray(value) &&
    value.every(
      (t) =>
        t &&
        typeof t.deletedAt === "string" &&
        !Number.isNaN(Date.parse(t.deletedAt)),
    ) &&
    isAcgmeCases(value.map((t: Trashed) => t.case))
  );
}

/** D-13: the case list's filter by private tag or any complication. */
export type CaseFilter = "All" | CaseTag | "Any complication";
export function filterCases(cases: AcgmeCase[], show: CaseFilter): AcgmeCase[] {
  if (show === "All") return [...cases];
  if (show === "Any complication")
    return cases.filter((c) => (c.complications ?? []).length > 0);
  return cases.filter((c) => (c.tags ?? []).includes(show));
}
