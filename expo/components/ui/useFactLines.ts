import { useWindowDimensions } from "react-native";
import { textWidthEstimate, TITLE_EM } from "../../content/toolLive";
import { AX1, textRoles } from "../../constants/theme";
import { factLines, keepCount } from "../../utils/factLines";
import { ACCESSIBILITY_SCALE } from "./Row";
import { useBoldText } from "./useBoldText";
import { usePageWidth } from "./usePageWidth";

/** What the page's own sides take of its width (styles.ts screen). */
export const PAGE_SIDES = 40;

/** The middle dot and a space, in ems: neither is in TITLE_EM, and the wide estimate of a dot is three times its width. */
const NARROW_EM = 0.3;
/** The drawn width (pt) of a short line at `size` pt: that of the 700 weight, so one drawn at 400 has a few points to spare. */
export const textWidth = (text: string, size: number): number =>
  [...text].reduce(
    (w, ch) => w + (/[·\s]/.test(ch) ? NARROW_EM * size : ch in TITLE_EM ? TITLE_EM[ch] * size : textWidthEstimate(ch, size)),
    0,
  );

/**
 * What a line of three or more facts at weight 400 fills of textWidth's 700, at 15 to 57 px (Chromium on macOS, canvas
 * measureText, 1,080 lines): 1,057 fill no more than this at 15 px and the rest 0.3% more; all fill less at 16 px and up.
 * Without it "General · ASA 2 · 12 to <65 years · Attending B" (317 pt) took two lines in the 322 pt of an iPhone 17 Pro.
 */
const LINE_SHARE = 0.95;

/**
 * C2.R: breaks a line of facts between two facts (utils/factLines.ts) for text of `size` pt drawn `inset` pt narrower than
 * the page: a body line on the page itself unless told.
 */
export function useFactLines(inset: number = PAGE_SIDES, size: number = textRoles.body.fontSize): (line: string) => string {
  const { fontScale } = useWindowDimensions();
  const room = usePageWidth() - inset;
  const share = useBoldText() ? 1 : LINE_SHARE;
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
