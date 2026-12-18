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
