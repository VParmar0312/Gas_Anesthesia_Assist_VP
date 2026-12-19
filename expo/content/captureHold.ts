/**
 * U2.2 fix (Y-11b, B-15b): the Start a case draft kept while the native sheet steps aside.
 *
 * On iOS with NATIVE_SHEET, /capture is a presented form sheet, and a page pushed from it opens under it
 * (react-native-screens). So Crisis, the locked sheet's buttons, Manage board, Detailed plan review and Account leave
 * the sheet on the way (router.dismissTo), and the page, with its draft, unmounts. The draft is held here first, in
 * memory only (never written to storage, gone when the app quits), and the next /capture for the same case takes it
 * back: Crisis, then the capture bar again, shows the note as it was. The drawn sheet (web, Android, switch off) never
 * leaves its route this way and never holds.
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
 */
const held = new Map<string, HeldCapture>();

/** Keep the draft, or forget this page's held one when there is nothing worth keeping. Other pages' drafts stay. */
export function holdCapture(draft: HeldCapture): void {
  if (draft.text.trim() || draft.date) held.set(draft.into, { ...draft });
  else held.delete(draft.into);
}

/** The held draft for this page, if any. Reading does not use it up (render can run twice). */
export function heldCapture(into: string): HeldCapture | undefined {
  const draft = held.get(into);
  return draft ? { ...draft } : undefined;
}

/** The page has taken its draft back: forget it. A draft for another page stays held. */
export function releaseCapture(into: string): void {
  held.delete(into);
}
