import { useWindowDimensions } from "react-native";
import { AX1, textRoles } from "../../constants/theme";
import { factLines, keepCount, lineShare, textWidth } from "../../utils/factLines";
import { ACCESSIBILITY_SCALE } from "./Row";
import { useBoldText } from "./useBoldText";
import { usePageWidth } from "./usePageWidth";

/** What the page's own sides take of its width (styles.ts screen). */
export const PAGE_SIDES = 40;

/**
 * C2.R: breaks a line of facts between two facts (utils/factLines.ts) for text of `size` pt drawn `inset` pt narrower than
 * the page: a body line on the page itself unless told.
 */
export function useFactLines(inset: number = PAGE_SIDES, size: number = textRoles.body.fontSize): (line: string) => string {
  const { fontScale } = useWindowDimensions();
  const room = usePageWidth() - inset;
  const share = useBoldText() ? 1 : lineShare(size * fontScale);
  return (line) => factLines(line, room, (text) => textWidth(text, size * fontScale) * share);
}

/** C2.R (S-863 item 16): at the large text sizes a heading's count keeps the word before it. */
export function useKeepCount(): (title: string) => string {
  const { fontScale } = useWindowDimensions();
  return (title) => (fontScale >= ACCESSIBILITY_SCALE ? keepCount(title) : title);
}

/**
 * The most a date at weight 400 fills of textWidth's 700: 0.907 over "to Mon 1 Jan" to "to Sun 31 Dec", some with a year, at
 * 28.6, 34, 44 and 57 px (Chromium on macOS, canvas measureText). With Bold Text on, the whole width.
 */
const REGULAR_SHARE = 0.91;

/**
 * C2.R (S-863 item 19): from AX1, the scale at which every unbroken piece of a muted body line (its words and what a no-break
 * space joins, "to Sun 27 Dec") fits the page; never under AX1. Undefined below AX1.
 */
export function usePieceFit(line: string): number | undefined {
  const { fontScale } = useWindowDimensions();
  const room = usePageWidth() - PAGE_SIDES;
  const share = useBoldText() ? 1 : REGULAR_SHARE;
  if (fontScale < AX1) return undefined;
  const widest = Math.max(...line.split(" ").map((piece) => textWidth(piece, textRoles.body.fontSize))) * share;
  return Math.max(AX1, Math.floor((room / widest) * 100) / 100);
}
