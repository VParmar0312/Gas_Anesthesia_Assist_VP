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
