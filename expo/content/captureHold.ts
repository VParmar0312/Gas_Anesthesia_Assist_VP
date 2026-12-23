/**
 * U2.2 fix (Y-11b, B-15b): the Start a case draft kept while the native sheet steps aside.
 *
 * On iOS with NATIVE_SHEET, /capture is a presented form sheet, and a page pushed from it opens under it
 * (react-native-screens). So Crisis, the locked sheet's buttons, Manage board, Detailed plan review and Account leave
 * the sheet on the way (router.dismissTo), and the page, with its draft, unmounts. The draft is held here first, in
 * memory only (never written to storage, gone when the app quits), and the next /capture for the same case takes it
 * back: Crisis, then the capture bar again, shows the note as it was. The drawn sheet (web, Android, switch off) never
 * leaves its route this way and never holds.
 *
 * S-346: when Gas goes to the background, services/captureNote.ts reads the open pages and the held drafts from here and
 * keeps a cleaned copy of the note for the rest of the day. The text as typed still stays in memory only.
 */
export type HeldCapture = {
  /** The case the draft adds to ("" for a new case): a draft is only given back to the same kind of page. */
  into: string;
  text: string;
  /** The day the draft was for, once chosen or kept (useServiceDay's pinned day). */
  date?: string;
  /**
   * U2.2b (Y-11b): the page's `sample` flag ("1" when Today's welcome card opened it). The route that takes the
   * draft back has no such parameter, so the flag travels with the draft: the sample note, held and given back, is
   * still read on the phone only and never sent to the case builder (S-010, isSampleBuild).
   */
  sample?: string;
};

/** What the page knows when it is about to step aside (CaptureSheet holdDraft). */
export type DraftState = HeldCapture & {
  /** A save has started (the page's start() guard is set): the draft is being kept as a case. */
  saving: boolean;
};

/**
 * U2.2b (Y-11b): the draft to hold. While a save runs (Build case, then Crisis before the case page opens) the draft is
 * already becoming a case, so nothing is held (no date, no sample): holdCapture then forgets the slot, and the next
 * Start a case opens empty instead of offering the same case again.
 */
export function draftToHold({ saving, ...draft }: DraftState): HeldCapture {
  return saving ? { into: draft.into, text: "" } : draft;
}

/**
 * S-138 (1): one held draft per page (`into`), so holding a second case's draft never wipes the first one's. A Map in
 * memory only, as before (GAS2-S2-8): never storage, gone when the app quits.
 * S-159: each page's draft also keeps the time it was held (heldAt, same key), so a draft left behind by a crisis
 * detour does not come back hours later or on another day (the S-136 pattern, features/caseMotion.ts
 * JUST_CAPTURED_TTL_MS). The draft itself is kept and given back in its own shape, without the time.
 */
const held = new Map<string, HeldCapture>();
const heldAt = new Map<string, number>();

/** S-159: how long a held draft lasts. A crisis detour and back sits well inside it; a later Start a case opens empty, or with
 * the cleaned note services/captureNote.ts kept that day (S-346). */
export const CAPTURE_HOLD_TTL_MS = 30 * 60_000;

/** The local calendar day of a moment, for the same-day check (kept here: this file imports nothing). */
const dayOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** Keep the draft, or forget this page's held one when there is nothing worth keeping. Other pages' drafts stay. */
export function holdCapture(draft: HeldCapture, now: number = Date.now()): void {
  if (draft.text.trim() || draft.date) {
    held.set(draft.into, { ...draft });
    heldAt.set(draft.into, now);
  } else releaseCapture(draft.into);
}

/**
 * The held draft for this page, if any. Reading does not use it up (render can run twice). S-159: a draft held more
 * than CAPTURE_HOLD_TTL_MS ago, or on another local day, has lapsed: the read drops it and finds nothing.
 */
export function heldCapture(into: string, now: number = Date.now()): HeldCapture | undefined {
  const draft = held.get(into);
  const at = heldAt.get(into);
  if (!draft || at === undefined) return undefined;
  if (now - at > CAPTURE_HOLD_TTL_MS || dayOf(at) !== dayOf(now)) {
    releaseCapture(into);
    return undefined;
  }
  return { ...draft };
}

/** The page has taken its draft back: forget it. A draft for another page stays held. */
export function releaseCapture(into: string): void {
  held.delete(into);
  heldAt.delete(into);
}

/** S-346: what an open Start a case page holds now, for the note kept when Gas goes to the background. */
export type OpenCapture = DraftState & {
  /** The resident reads it as a board: a board is never kept. */
  board?: boolean;
};
const pages = new Set<() => OpenCapture>();
/** The pages whose draft was left as a board; a held draft does not say so itself. */
const boards = new Set<string>();

/** An open page gives its draft while it is mounted. */
export function registerCapture(page: () => OpenCapture): () => void {
  pages.add(page);
  return () => {
    const { into, board } = page();
    if (board && pages.has(page)) boards.add(into);
    else boards.delete(into);
    pages.delete(page);
  };
}

/** Every draft in memory: the held ones that have not lapsed, then the open pages', which are newer. */
export function heldCaptures(now: number = Date.now()): OpenCapture[] {
  const drafts = [...held.keys()].flatMap((into) => heldCapture(into, now) ?? []);
  return [
    ...drafts.map((d) => ({ ...d, saving: false, board: boards.has(d.into) })),
    ...[...pages].map((page) => page()),
  ];
}

/** Erase: no draft in memory is given back or kept again, an open page's included. */
export function releaseAllCaptures(): void {
  held.clear();
  heldAt.clear();
  boards.clear();
  pages.clear();
}
