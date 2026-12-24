/**
 * D-14: deleting a case moves it to a trash for 30 days, from which it can be restored; older trash is purged.
 * Pure functions over the two stored lists (services/data.ts acgmeCaseStore, trashStore).
 */
import { AcgmeCase, CaseTag } from "./caseModel";
import { isAcgmeCases } from "./quickLog";

/**
 * S-175: `loggedAt` is when the case page's own case was logged, kept so Restore can mark that case logged again
 * (services/logTrash.ts). Absent for a case with no case page, or one deleted before S-175.
 * S-227: `pageId` is the case page's own case, so the entry is still found after that case gets a new Gas label.
 * `pageFields` is a fingerprint of each field of its draft, so Restore can carry the fields edited since onto the row of
 * a case that kept its logged state (withPageEdits).
 * S-270: `place` is where the case stood in the log, counting the cases then in Trash as still there, so Restore puts it
 * back in its order. Absent for one deleted before S-270; it goes to the end.
 */
export type Trashed = {
  case: AcgmeCase;
  deletedAt: string;
  loggedAt?: string;
  pageMark?: string;
  pageId?: string;
  pageFields?: Record<string, string>;
  place?: number;
};
export const TRASH_DAYS = 30;
/** S-175: the history lines services/logTrash.ts writes on the case page's case when its log row is deleted or restored. */
export const DELETED_FROM_LOG = "deleted from the case log";
export const RESTORED_TO_LOG = "restored to the case log";
/** S-536: a logged case's page came from a backup, and its log entry did not: it reads not logged. */
export const WITHOUT_ENTRY = "restored without its log entry";
/** S-562: marked logged at an earlier launch, with its log entry nowhere on this phone: it reads not logged. */
export const NO_ENTRY = "no longer in the case log";
/** Restore's refusal when the same case is live already (S-488), here and in Recovery. */
export const LIVE_AGAIN = "This case is in your case log or Trash again, so this copy was not restored.";
/** S-488: two copies of one case of the older log. */
export const sameOlder = (a: AcgmeCase, b: AcgmeCase) => !!a.legacyId && a.legacyId === b.legacyId;

/** S-208: a value with its object keys sorted, so two copies of a case compare equal whatever their key order. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((k) => [k, sorted((value as Record<string, unknown>)[k])]),
  );
}

/**
 * S-208: `pageMark`, a fingerprint of the case page's draft when its log row was deleted (services/logTrash.ts), so
 * Restore can tell whether the page was edited since; a hash, so Trash keeps no second copy of the page's wording.
 * Key order, `reconcile` (which the log never keeps) and `respelled` (S-522, no edit of the page) are left out.
 * 53-bit cyrb53 string hash.
 */
export function draftMark(draft: AcgmeCase): string {
  const rest = { ...draft } as AcgmeCase;
  delete rest.reconcile;
  delete rest.respelled;
  const text = JSON.stringify(sorted(rest));
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** S-227: draftMark of each field on its own. */
export const fieldMarks = (draft: AcgmeCase): Record<string, string> =>
  Object.fromEntries(
    Object.entries(draft)
      .filter(([key, value]) => key !== "reconcile" && key !== "respelled" && value !== undefined)
      .map(([key, value]) => [key, draftMark({ [key]: value } as unknown as AcgmeCase)]),
  );

/**
 * S-227: the deleted row with the fields the case page changed since the delete, and only those, so a value corrected
 * on the log row alone stays. The same row when nothing changed or the entry has no field fingerprints.
 */
export function withPageEdits(t: Trashed, draft: AcgmeCase): AcgmeCase {
  const then = t.pageFields;
  if (!then) return t.case;
  const now = fieldMarks(draft);
  const edited = Object.keys({ ...then, ...now }).filter((key) => now[key] !== then[key]);
  if (!edited.length) return t.case;
  const row = { ...t.case } as Record<string, unknown>;
  for (const key of edited) {
    if (key in now) row[key] = (draft as unknown as Record<string, unknown>)[key];
    else delete row[key];
  }
  return row as unknown as AcgmeCase;
}

/** Duplicate copies after an interrupted write are safe to finish only when identical. */
function checkCollision(a: AcgmeCase | undefined, b: AcgmeCase) {
  if (a && JSON.stringify(a) !== JSON.stringify(b))
    throw Error(
      "The log and Trash have different cases with this label. Both copies were kept. Check both before continuing.",
    );
}

export function moveToTrash(
  cases: AcgmeCase[],
  trash: Trashed[],
  caseId: string,
  now: Date,
) {
  const target = cases.find((c) => c.caseId === caseId);
  if (!target) return { cases, trash };
  checkCollision(trash.find((t) => t.case.caseId === caseId)?.case, target);
  const others = trash.filter((t) => t.case.caseId !== caseId);
  // S-270: each case already in Trash that stood before this one moves it one place on.
  const place = others
    .map((t) => t.place ?? Infinity)
    .sort((a, b) => a - b)
    .reduce((at, p) => (p <= at ? at + 1 : at), cases.indexOf(target));
  return {
    cases: cases.filter((c) => c.caseId !== caseId),
    trash: [
      { case: target, deletedAt: now.toISOString(), place },
      ...others,
    ],
  };
}

/** Restore a missing case or finish the cleanup after a successful prior write. */
export function restoreFromTrash(
  cases: AcgmeCase[],
  trash: Trashed[],
  caseId: string,
) {
  const item = trash.find((t) => t.case.caseId === caseId);
  if (!item) return { cases, trash };
  const exists = cases.find((c) => c.caseId === caseId);
  checkCollision(exists, item.case);
  const rest = trash.filter((t) => t.case.caseId !== caseId);
  const place = item.place ?? Infinity;
  // S-270: the cases still in Trash that stood before it are not in the log, so its place there is that much earlier.
  const at = Math.max(0, place - rest.filter((t) => (t.place ?? Infinity) < place).length);
  return {
    cases: exists ? cases : [...cases.slice(0, at), item.case, ...cases.slice(at)],
    trash: rest,
  };
}

/**
 * Items deleted more than 30 days ago are removed for good. S-270: a kept entry's `place` counts the cases in Trash that
 * stood before it, so it moves back one for each of those removed here.
 */
export function purgeTrash(trash: Trashed[], now: Date): Trashed[] {
  const limit = now.getTime() - TRASH_DAYS * 86_400_000;
  const kept = (t: Trashed) => Date.parse(t.deletedAt) > limit;
  const gone = trash.filter((t) => !kept(t));
  return trash.filter(kept).map((t) => {
    const { place } = t;
    if (place === undefined) return t;
    const before = gone.filter((g) => (g.place ?? Infinity) < place).length;
    return before ? { ...t, place: place - before } : t;
  });
}

/**
 * S-481: what is still in Trash; the same list when that is all of it. An entry past its 30 days waits there until the Log
 * tab is opened, and holds no backup or list back meanwhile.
 */
export const stillInTrash = (trash: Trashed[], now: Date) =>
  trash.every((t) => daysLeft(t, now) > 0) ? trash : trash.filter((t) => daysLeft(t, now) > 0);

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
        !Number.isNaN(Date.parse(t.deletedAt)) &&
        (t.loggedAt === undefined || typeof t.loggedAt === "string") &&
        (t.pageMark === undefined || typeof t.pageMark === "string") &&
        (t.pageId === undefined || typeof t.pageId === "string") &&
        (t.place === undefined || Number.isInteger(t.place)) &&
        (t.pageFields === undefined ||
          (!!t.pageFields &&
            typeof t.pageFields === "object" &&
            Object.values(t.pageFields).every((v) => typeof v === "string"))),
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
