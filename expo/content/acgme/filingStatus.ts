/**
 * D-25: filing status that is always true (ADR-001 §6). A case is `filed` only when a read of the resident's ACGME
 * case list finds it; nothing else sets `filed`. Submitting moves a case to `submitted` (not confirmed). Editing a
 * filed case in Gas marks it `changed` (Gas never edits an ACGME entry; the resident does it on ACGME).
 *
 * Pure transitions; the store and screens use them (D-26, D-39). An event that does not apply leaves the state as it
 * was, so a stray message from the page can never promote a case.
 */
import { listDate, validCaseDate } from "./caseDate";
import { FieldMap, Intended } from "./fieldmap";
import { ListRow } from "./fillScript";

export type FilingState =
  | { status: "draft" }
  | { status: "ready" }
  | {
      status: "submitted";
      submittedAt: string;
      /** The resident tapped Submit. We have no page reply yet. Older
       * versions also keep this receipt out of the ready queue. */
      awaitingReply?: true;
      /** Older receipts have no date. New ones retain the reviewed operative day until confirmation. */
      caseDate?: string;
      mapVersion: number;
      fingerprint: string;
    }
  | {
      status: "filed" | "changed";
      acgmeCaseNumber: string;
      filedAt: string;
      mapVersion: number;
      /** The form values as filed; a different fingerprint later means the Gas case changed since filing. */
      fingerprint: string;
    };

export type FilingEvent =
  /** The case was saved in Gas; `complete` is `caseProblems(c).length === 0`. */
  | { type: "saved"; complete: boolean; fingerprint: string }
  /** Gas pressed Submit in the ACGME tab after the resident's tap in Gas (D-39). */
  | {
      type: "submitted";
      at: string;
      caseDate?: string;
      mapVersion: number;
      fingerprint: string;
    }
  /** A read of the resident's case list: the ACGME case number if this case is on it. */
  | { type: "listRead"; at: string; found: string | null; mapVersion: number };

/** Submitted, filed or changed since filing: the case has, or may have, an entry on ACGME that Gas never touches. */
export const isSent = (s: { status?: FilingState["status"] } | undefined): boolean =>
  s?.status === "submitted" || s?.status === "filed" || s?.status === "changed";

export const initialFiling = (complete: boolean): FilingState => ({
  status: complete ? "ready" : "draft",
});

export function nextFiling(s: FilingState, e: FilingEvent): FilingState {
  switch (e.type) {
    case "saved":
      if (s.status === "draft" || s.status === "ready")
        return { status: e.complete ? "ready" : "draft" };
      // A case imported from the ACGME list (D-28) records its values at the first complete save.
      if (s.status === "filed" && s.fingerprint === "imported")
        return e.complete ? { ...s, fingerprint: e.fingerprint } : s;
      if (s.status === "filed" || s.status === "changed")
        return {
          ...s,
          status: e.fingerprint === s.fingerprint ? "filed" : "changed",
        };
      // Editing while a submission waits for confirmation keeps it waiting; the list read decides.
      return s;
    case "submitted":
      return s.status === "ready"
        ? {
            status: "submitted",
            submittedAt: e.at,
            ...(e.caseDate ? { caseDate: e.caseDate } : {}),
            mapVersion: e.mapVersion,
            fingerprint: e.fingerprint,
          }
        : s;
    case "listRead":
      if (s.status === "submitted" && e.found)
        return {
          status: "filed",
          acgmeCaseNumber: e.found,
          filedAt: e.at,
          mapVersion: s.mapVersion,
          fingerprint: s.fingerprint,
        };
      return s;
  }
}

/** A stable short fingerprint of the form values (FNV-1a over the sorted values); not a security hash. */
export function fingerprint(intended: Intended[]): string {
  const text = JSON.stringify(
    intended
      .map((v) => [
        v.id,
        Array.isArray(v.value) ? [...v.value].sort() : v.value,
      ])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  );
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Only distinct, valid dates can separate duplicate labels. A missing
 * date is acceptable on a single match. A number must identify one row
 * across the entire visible list, including entries with other labels. */
export function findOnList(
  caseId: string,
  date: string,
  rows: ListRow[],
  map: FieldMap,
): string | null {
  const { caseIdColumn, dateColumn, caseNumberColumn } = map.list;
  const candidates = rows.filter((row) => row.cells[caseIdColumn] === caseId);
  let number: string | undefined;
  for (const row of candidates) {
    const shown = dateColumn ? row.cells[dateColumn]?.trim() : undefined;
    if (shown) {
      const day = listDate(shown);
      if (!day) return null;
      if (day !== date) continue;
    } else if (candidates.length !== 1) return null;
    if (number || !row.caseNumber.trim()) return null;
    number = row.caseNumber.trim();
  }
  if (!number) return null;
  let matches = 0;
  for (const row of rows) {
    const key = row.caseNumber.trim();
    const printed = row.cells[caseNumberColumn]?.trim();
    if (printed !== undefined && printed !== key) return null;
    if (key === number) matches++;
  }
  return matches === 1 ? number : null;
}

export function isFilingStates(
  value: unknown,
): value is Record<string, FilingState> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every((raw) => {
    const s = raw as Record<string, unknown>;
    if (!s || typeof s !== "object") return false;
    if (s.status === "draft" || s.status === "ready") return true;
    const common =
      typeof s.mapVersion === "number" && typeof s.fingerprint === "string";
    if (s.status === "submitted")
      return (
        common &&
        typeof s.submittedAt === "string" &&
        (s.awaitingReply === undefined ||
          (s.awaitingReply === true && typeof s.caseDate === "string")) &&
        (s.caseDate === undefined ||
          (typeof s.caseDate === "string" && validCaseDate(s.caseDate)))
      );
    if (s.status === "filed" || s.status === "changed")
      return (
        common &&
        typeof s.acgmeCaseNumber === "string" &&
        typeof s.filedAt === "string"
      );
    return false;
  });
}

/** Apply the acknowledged events together. A failed local write may be
 * retried after the list reply arrives. Never replay the web action. */
export function applyFilingEvents(
  state: FilingState,
  events: FilingEvent[],
): FilingState {
  return events.reduce((s, e) => {
    // A ready match card can include missing values completed on the page.
    if (s.status === "draft" && e.type === "submitted")
      return nextFiling({ status: "ready" }, e);
    return nextFiling(s, e);
  }, state);
}
