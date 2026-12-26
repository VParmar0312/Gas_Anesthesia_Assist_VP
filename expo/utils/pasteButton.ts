/**
 * U3.2 fix (S-082): the box iOS's system paste button (expo-clipboard's ClipboardPasteButton, UIPasteControl) is
 * drawn in. The control has no size of its own (without a width and height it does not appear) and the app cannot
 * set its font, so a fixed box could cut its "Paste" off once the resident's text size grows. The box starts at
 * 104 pt wide and `minHeight` tall (44 pt, or the glove target) at the default text size and grows with the font
 * scale; if the grown box is wider than the sheet gives it, the button shows its icon only, in a square of the grown
 * height, so neither the icon nor the word is ever cut. Never smaller than at the default size.
 *
 * @example
 * pasteButtonBox(1, 44, 343); // { width: 104, height: 44, displayMode: "iconAndLabel" }
 * pasteButtonBox(3.2, 44, 288); // { width: 141, height: 141, displayMode: "iconOnly" }
 */
export function pasteButtonBox(fontScale: number, minHeight: number, available: number) {
  const scale = Number.isFinite(fontScale) ? Math.max(1, fontScale) : 1;
  const height = Math.ceil(Math.max(minHeight, 44 * scale));
  const width = Math.ceil(MEASURED_WIDTH * scale);
  return width <= available
    ? { width, height, displayMode: "iconAndLabel" as const }
    : { width: height, height, displayMode: "iconOnly" as const };
}

/** The box at the default text size, and the share of it the icon and word take there (measured, below). */
const MEASURED_WIDTH = 104;
const DRAWN_SHARE = 60.3 / MEASURED_WIDTH;

/**
 * C2.R (S-863 item 6): how far the system paste button's box moves out to the left, so its icon stands on, or nearer to, the
 * column's edge. The control centres its icon and word in the box and gives no way to align them. They take 60.3 pt of the
 * 104 pt box at the default text size (measured on the iPhone Pro and Pro Max simulators); no other size was measured, so
 * the share is only a guess there. The whole box is the control, for a finger and for VoiceOver, so it never moves further
 * than `side`, the space between the column and the window's edge. That cap decides at every text size today: 16 of the
 * 21.8 pt. The icon alone was not measured, so its square stays where it is.
 *
 * @example
 * pasteBoxInset({ width: 104, displayMode: "iconAndLabel" }, 16); // 16
 */
export function pasteBoxInset(
  { width, displayMode }: Pick<ReturnType<typeof pasteButtonBox>, "width" | "displayMode">,
  side: number,
): number {
  return displayMode === "iconAndLabel" ? Math.min((width * (1 - DRAWN_SHARE)) / 2, side) : 0;
}

/**
 * C2.P (S-866 item 12): how far in from the column the system button's icon stands once its box has moved out by
 * pasteBoxInset. Gas's own Paste, drawn in its place once there is a note, starts there too, so the icon does not jump to the
 * left. Only at the text size that was measured, the default: at any other, smaller ones too (their box is the same 104 pt),
 * the place is not known, and Gas's own starts at the column.
 *
 * @example
 * pasteIconStart(1, { width: 104, displayMode: "iconAndLabel" }, 16); // 5.85
 * pasteIconStart(0.823, { width: 104, displayMode: "iconAndLabel" }, 16); // 0
 */
export function pasteIconStart(
  fontScale: number,
  box: Pick<ReturnType<typeof pasteButtonBox>, "width" | "displayMode">,
  side: number,
): number {
  if (box.displayMode !== "iconAndLabel" || fontScale !== 1) return 0;
  return (box.width * (1 - DRAWN_SHARE)) / 2 - pasteBoxInset(box, side);
}
