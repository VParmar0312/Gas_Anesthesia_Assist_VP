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
  const width = Math.ceil(104 * scale);
  return width <= available
    ? { width, height, displayMode: "iconAndLabel" as const }
    : { width: height, height, displayMode: "iconOnly" as const };
}
