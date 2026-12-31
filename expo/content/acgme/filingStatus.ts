/**
 * D-25: filing status that is always true (ADR-001 §6). A case is `filed` only when a read of the resident's ACGME
 * case list finds it; nothing else sets `filed`. Submitting moves a case to `submitted` (not confirmed). Editing a
 * filed case in Gas marks it `changed` (Gas never edits an ACGME entry; the resident does it on ACGME).
 * S-238: a case from a backup, or one whose filing status was reset, is `held`: it may already be on ACGME, so it is
 * offered for filing only after a list read or the resident's own "Not on ACGME".
 * S-491: so is a case whose filled form was left on ACGME's page without Gas pressing Submit.
 *
 * Pure transitions; the store and screens use them (D-26, D-39). An event that does not apply leaves the state as it
 * was, so a stray message from the page can never promote a case.
 */
import { listDate, validCaseDate } from "./caseDate";
import { FieldMap, Intended } from "./fieldmap";
import { ListRow } from "./fillScript";

export type FilingState =
  /** `pressed` (S-494): Gas pressed Submit for it once, and the resident says it never arrived. Submit all stops at it.
   * The mark stays while the case is held or on ACGME by the resident's word, and after. `leftAt` below (S-520): when the
   * filled form was left on ACGME's page, so that the case may be there since. While it is held for that, `heldAt` says it. */
  | { status: "draft" | "ready"; pressed?: true }
  | { status: "held"; heldAt: string; from: "restore" | "reset" | "form" | "older" | "waiting"; pressed?: true }
  /** S-351: the resident says it is on ACGME; Gas has not read it there. Never offered for filing, never `filed`. */
  | { status: "byWord"; saidAt: string; leftAt?: string; pressed?: true }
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
      /** S-354: when the resident tapped Submit. Not known for a case Gas did not send, or sent before S-354. */
      submittedAt?: string;
      leftAt?: string;
      mapVersion: number;
      /** The form values as filed; a different fingerprint later means the Gas case changed since filing. */
      fingerprint: string;
      /**
       * S-495: for a held case found on the list ("imported" above, for Gas did not send it): the case's values then, with
       * what the list itself showed in their place. A later edit, or a value that already differed, reads as changed.
       */
      asFound?: string;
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
  /** S-238: the resident looked at their ACGME list and the case, held or on ACGME by their word, is not on it. */
  | { type: "saidNotOnAcgme"; complete: boolean }
  /** S-494: the resident says a submitted case never reached ACGME: a read of their list did not show it. */
  | { type: "saidNeverArrived"; complete: boolean }
  /** S-351: the resident says the case is on ACGME already. Only saidNotOnAcgme undoes it. */
  | { type: "saidOnAcgme"; at: string }
  /** S-491: ACGME's filled form was left, or sent there, and Gas did not press Submit. */
  | { type: "leftForm"; at: string }
  /** A read of the resident's case list: the ACGME case number if this case is on it. */
  | { type: "listRead"; at: string; found: string | null; mapVersion: number; asFound?: string };

/*
 * S-351: every question about a status is asked here, so a new state is settled in one place. Any other list of
 * statuses fails tests/filing-by-word.test.ts.
 */
type Has = { status?: string } | undefined;

/** Submitted, filed or changed since filing: the case has, or may have, an entry on ACGME that Gas never touches. */
export const isSent = (s: Has): boolean =>
  s?.status === "submitted" || s?.status === "filed" || s?.status === "changed";

/** Read on the resident's ACGME list (D-13): filed, or changed in Gas since. */
export const isRead = <S extends Has>(s: S): s is Extract<S, { status: "filed" | "changed" }> =>
  s?.status === "filed" || s?.status === "changed";

/** S-238: it may be on ACGME and Gas has not seen it there: looked for on the list, never offered for filing. */
export const isHeld = (s: Has): boolean => s?.status === "held";

/** S-491: held because its filled form was left on ACGME's page. */
export const isLeft = (s: FilingState | undefined): boolean => s?.status === "held" && s.from === "form";

/** S-488: an older case brought in again under a new label. Its entry on ACGME, if any, has another one. */
export const isBroughtAgain = (s: FilingState | undefined): boolean => s?.status === "held" && s.from === "older";

/** Held while it waited on the board or from Siri. Such a case never came from the older log. */
export const isHeldWaiting = (s: FilingState | undefined): boolean => s?.status === "held" && s.from === "waiting";

/** S-351: on ACGME by the resident's word. It can still be edited and finished in Gas (D-119), so it is not `isSent`. */
export const isByWord = (s: Has): boolean => s?.status === "byWord";

/** S-354: when the case went to ACGME, as far as Gas knows: the tap on Submit, or when the resident said it is there. */
export const sentAt = (s: FilingState): string | undefined =>
  "submittedAt" in s ? s.submittedAt : "saidAt" in s ? s.saidAt : undefined;

/** S-520: when the case's filled form was left on ACGME's page, until the resident says that the case is not there. */
export const leftAt = (s: FilingState | undefined): string | undefined =>
  s?.status === "held" ? (s.from === "form" ? s.heldAt : undefined) : s && "leftAt" in s ? s.leftAt : undefined;

/** The same, for the state that follows. */
const leftMark = (s: FilingState): { leftAt?: string } => (leftAt(s) ? { leftAt: leftAt(s) } : {});

/** S-494: ready again after a press that never arrived, as far as the resident can see: only their own tap sends it. */
export const wasPressed = (s: FilingState | undefined): boolean => !!s && "pressed" in s && s.pressed === true;

/** The mark `pressed`, for the state that follows. A receipt that says when Gas pressed Submit is a press too. */
export const pressedMark = (s: FilingState | undefined): { pressed?: true } =>
  wasPressed(s) || (s && "submittedAt" in s && s.submittedAt) ? { pressed: true } : {};

/** No state yet, ready or missing a field: the only cases that may be offered for filing, once complete. */
export const mayBeOffered = (s: Has): boolean =>
  !s?.status || s.status === "ready" || s.status === "draft";

export const initialFiling = (complete: boolean): FilingState => ({
  status: complete ? "ready" : "draft",
});

export function nextFiling(s: FilingState, e: FilingEvent): FilingState {
  switch (e.type) {
    case "saved":
      if (s.status === "draft" || s.status === "ready")
        return { ...s, status: e.complete ? "ready" : "draft" };
      // A case imported from the ACGME list (D-28) records its values at the first complete save. S-520: beside the mark, not
      // over it: the mark says that Gas did not send the case.
      if (s.status === "filed" && s.fingerprint === "imported" && !s.asFound)
        return e.complete ? { ...s, asFound: e.fingerprint } : s;
      if (s.status === "filed" || s.status === "changed")
        return {
          ...s,
          status: e.fingerprint === (s.asFound ?? s.fingerprint) ? "filed" : "changed",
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
          submittedAt: s.submittedAt,
          mapVersion: s.mapVersion,
          fingerprint: s.fingerprint,
        };
      // As an imported row (reconcile.ts): Gas cannot know the values on ACGME.
      if (isHeld(s) && e.found)
        return {
          status: "filed",
          acgmeCaseNumber: e.found,
          filedAt: e.at,
          ...leftMark(s),
          mapVersion: e.mapVersion,
          fingerprint: "imported",
          ...(e.asFound ? { asFound: e.asFound } : {}),
        };
      return s;
    case "saidNotOnAcgme":
      return isHeld(s) || isByWord(s) ? { ...initialFiling(e.complete), ...pressedMark(s) } as FilingState : s;
    case "saidNeverArrived":
      return s.status === "submitted" ? { status: e.complete ? "ready" : "draft", pressed: true } : s;
    case "saidOnAcgme":
      return isHeld(s) || mayBeOffered(s) ? { status: "byWord", saidAt: e.at, ...leftMark(s), ...pressedMark(s) } : s;
    case "leftForm":
      return mayBeOffered(s) ? { status: "held", heldAt: e.at, from: "form", ...pressedMark(s) } : s;
  }
}

const RANK: Record<FilingState["status"], number> = {
  draft: 0,
  ready: 0,
  held: 1,
  byWord: 2,
  submitted: 3,
  filed: 4,
  changed: 5,
};

/**
 * S-238: which of two records of one case to keep, the phone's or a backup's: the one that says more about ACGME. A tie
 * returns the phone's own object, because a Submit in progress compares it by identity (services/filingAttempt.ts).
 * S-655: a press that either of them knows of is not forgotten.
 */
export function moreAdvanced(phone: FilingState | undefined, backup: FilingState): FilingState {
  const kept = RANK[backup.status] > (phone ? RANK[phone.status] : -1) ? backup : phone!;
  return isSent(kept) || wasPressed(kept) || !(wasPressed(phone) || wasPressed(backup)) ? kept : ({ ...kept, pressed: true } as FilingState);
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

/**
 * S-495: the fingerprint of a case as Gas finds it on the list: its own values, and the list's wherever a cell holds one of
 * the form's own choices. Words the form does not have say nothing (the list can write a value in another way).
 */
export function foundAs(intended: Intended[], row: ListRow, map: FieldMap): string {
  const choice = (f: Intended) => {
    const cell = row.cells[f.label]?.trim();
    const { options } = map.fields.find((x) => x.id === f.id)!;
    return (f.type === "select" || f.type === "radio") && cell && Array.isArray(options) && options.includes(cell);
  };
  return fingerprint(intended.map((f) => (choice(f) ? { ...f, value: row.cells[f.label].trim() } : f)));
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
    if (s.pressed !== undefined && s.pressed !== true) return false;
    if (s.leftAt !== undefined && typeof s.leftAt !== "string") return false;
    if (s.status === "draft" || s.status === "ready") return true;
    if (s.status === "held")
      return typeof s.heldAt === "string" && ["restore", "reset", "form", "older", "waiting"].includes(s.from as string);
    if (s.status === "byWord") return typeof s.saidAt === "string";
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
        typeof s.filedAt === "string" &&
        (s.asFound === undefined || typeof s.asFound === "string") &&
        (s.submittedAt === undefined || typeof s.submittedAt === "string")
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
