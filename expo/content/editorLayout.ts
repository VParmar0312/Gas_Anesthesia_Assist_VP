/** The measured space excludes the safe area and any keyboard inset.
 * Reflow the footer into the scroll area before it crowds out the form.
 * Never change the user's chosen size just because a keyboard appeared. */
export function editorLayout(
  width: number,
  height: number,
  fontScale: number,
  glove: boolean,
  expanded: boolean,
) {
  const target = glove ? 64 : 48;
  const largeType = fontScale > 1.3;
  const compact = height < 520 || largeType;
  const resizable = !compact && width >= 360 && (!glove || width >= 390);
  const inset =
    resizable && !expanded ? Math.min(96, Math.round(height * 0.12)) : 0;
  return {
    inset,
    resizable,
    pinActions: !largeType && height - inset >= 2 * target + 320,
    scrollHeader: height < 240 || (largeType && height < 420),
  };
}

/**
 * U2.2 (Y-11b): a native sheet can be swiped down. Block that, and ask first, only on the native sheet, while the
 * draft is worth keeping and no save is running (a save replaces the route itself, which must not be blocked).
 */
export function blockSheetDismiss({
  nativeSheet,
  guard,
  busy,
}: {
  nativeSheet: boolean;
  guard: boolean;
  busy: boolean;
}): boolean {
  return nativeSheet && guard && !busy;
}

/**
 * S-138 (5): whether the native sheet may be swiped down. Not while a save runs: blockSheetDismiss lets a running save
 * replace the route, so the swipe itself is switched off instead (features/useSheetGesture.ts) and the save finishes.
 * The drawn sheet never sets it.
 */
export function sheetGestureEnabled({
  nativeSheet,
  busy,
}: {
  nativeSheet: boolean;
  busy: boolean;
}): boolean {
  return !(nativeSheet && busy);
}

/** S-138 (6): what VoiceOver, TalkBack or the web's live region says while a save runs; nothing otherwise. */
export function savingAnnouncement(busy: boolean): "Saving…" | undefined {
  return busy ? "Saving…" : undefined;
}

/**
 * S-138 (7, native check): the visible height of the native sheet's scroll area while the keyboard is up. `top` is the
 * scroll area's top and `keyboardTop` the keyboard's top, both in window points; `height` is the scroll area's own
 * height (KeyboardAvoidingView has already taken the keyboard off it when its offset is right). No keyboard: the
 * whole height.
 */
export function keyboardViewport({
  top,
  height,
  keyboardTop,
}: {
  top: number;
  height: number;
  keyboardTop: number | null;
}): number {
  if (keyboardTop === null) return Math.max(0, height);
  return Math.max(0, Math.min(height, keyboardTop - top));
}

/**
 * S-138 (7, native check): where the native sheet's scroll area scrolls so the focused field shows above the keyboard,
 * or null to leave it where it is. All values in points, in the scroll content's own coordinates (`fieldY` from the
 * top of the content, `scrollY` the current offset). A field wholly in view stays put. A field that fits is brought
 * just into view, top and bottom, `margin` clear of the edge it came from, so a field that grows as text is typed keeps
 * its new last line above the keyboard. A field taller than the view keeps its BOTTOM in view, `margin` above the
 * keyboard: that is where the caret sits while typing (an autofocused field, a held draft given back, puts the caret
 * at the end). `grownBy` is how much the field's height changed since it was last measured (0 when the keyboard showed
 * or moved): a tall field that changed while its old bottom was out of view (the user scrolled up to read or edit the
 * middle) is left where it is, so typing there never jumps the page to the end. The result stays within 0 and
 * `maxScrollY` (the content's height less the area's).
 *
 * @example focusScrollY({ fieldY: 490, fieldHeight: 120, scrollY: 0, viewportHeight: 330, maxScrollY: 900, margin: 12 })
 * // 292: the field's bottom sits 12 pt above the keyboard
 */
export function focusScrollY({
  fieldY,
  fieldHeight,
  scrollY,
  viewportHeight,
  maxScrollY,
  margin,
  grownBy = 0,
}: {
  fieldY: number;
  fieldHeight: number;
  scrollY: number;
  viewportHeight: number;
  maxScrollY: number;
  margin: number;
  grownBy?: number;
}): number | null {
  if (viewportHeight <= 0) return null;
  const top = scrollY;
  const bottom = scrollY + viewportHeight;
  const fieldBottom = fieldY + fieldHeight;
  if (fieldY >= top && fieldBottom <= bottom) return null;
  const inView = (y: number) => y >= top && y <= bottom;
  // The scroll that puts the field's bottom `margin` above the view's lower edge (the keyboard's top).
  const showBottom = fieldBottom + margin - viewportHeight;
  const fits = fieldHeight + 2 * margin <= viewportHeight;
  let target: number;
  if (fits) target = fieldY < top ? fieldY - margin : showBottom;
  else if (inView(fieldBottom)) return null;
  else if (
    grownBy !== 0 &&
    fieldY < bottom &&
    fieldBottom > top &&
    !inView(fieldBottom - grownBy)
  )
    return null;
  else target = showBottom;
  const clamped = Math.round(
    Math.min(Math.max(0, maxScrollY), Math.max(0, target)),
  );
  return clamped === Math.round(scrollY) ? null : clamped;
}

/**
 * S-138 (7) review, last pass: the native sheet's scroll offset as the keyboard reveal sees it. With a scroll event
 * every 16 ms, iOS reports the offset all through an animated scrollTo (about 0.3 s), so the last reported offset is
 * partway between where the area was and where the reveal sent it. focusScrollY must judge a growing tall field
 * against where the area is going: from a partway offset the field's old bottom looks out of view, focusScrollY
 * leaves the area where it is, and every later growth does the same (the typed line stays under the keyboard).
 * `target` is the reveal's own last scrollTo while it is under way: scroll events are not taken until one reaches it
 * (within `SCROLL_SETTLED` points); a drag or fling by the user drops it and takes the user's offset.
 */
export type ScrollTrack = { offset: number; target: number | null };
export type ScrollTrackEvent =
  | { kind: "scrollTo"; y: number } // the reveal's own scrollTo
  | { kind: "scroll"; y: number } // onScroll
  | { kind: "user"; y: number }; // onScrollBeginDrag, onMomentumScrollBegin

export const SCROLL_SETTLED = 1;

export function trackScroll(track: ScrollTrack, event: ScrollTrackEvent): ScrollTrack {
  if (event.kind === "scrollTo") return { offset: track.offset, target: event.y };
  if (event.kind === "user") return { offset: event.y, target: null };
  if (track.target !== null && Math.abs(event.y - track.target) >= SCROLL_SETTLED) return track;
  return { offset: event.y, target: null };
}

/** The offset the reveal works from: where its own scroll is going while one is under way, else the last reported. */
export function trackedScrollY(track: ScrollTrack): number {
  return track.target ?? track.offset;
}
