import { Platform, type TextInputProps, type TextStyle, useWindowDimensions, type ViewStyle } from "react-native";
import { AX1, metrics, radius, typeScale } from "../../constants/theme";
import { TITLE_EM, TITLE_ROOM_SHARE } from "../../content/toolLive";
import { capAt, largeContent } from "./Txt";
import { useGlove, useTheme } from "./theme";

type Palette = ReturnType<typeof useTheme>;

/**
 * C2.2 (T-C2.2): one caret for every field Gas 2.0 draws, in the action colour, as the focused edge is. On
 * iOS `selectionColor` colours the caret, the handles and the selection; `cursorColor` is Android's.
 */
export const caret = (t: Palette): Pick<TextInputProps, "selectionColor" | "cursorColor"> => ({
  selectionColor: t.accent,
  cursorColor: t.accent,
});
/** The same caret on the web, where it is a style; the browser's own focus ring, where a field keeps it, takes the colour too. */
export const webCaret = (t: Palette): TextStyle =>
  (Platform.OS === "web" ? { caretColor: t.accent, outlineColor: t.accent } : {}) as TextStyle;

/** For a field that draws its own focused edge: not the browser's ring as well (S-855 item 6). React Native's types do not list "none". */
export const noWebRing = (Platform.OS === "web" ? { outlineStyle: "none", outlineWidth: 0 } : {}) as unknown as TextStyle;

/** The well's inner side and the gap after its glass, in points. */
const WELL_SIDE = 16;
const WELL_GAP = 12;
/** The search well's height: 56, and the glove target in glove mode. */
const wellHeight = (glove: boolean) => (glove ? metrics.gloveTarget : 56);

/**
 * C2.2 (craft program §3.2): the search well, the one look of the two search fields and of Today's search button: a step
 * up from the page (`raised`), a capsule, with a control's line at rest (3:1, WCAG 1.4.11) and the 2-pt action line on
 * focus. The second point of line comes out of the padding and the input's height, so focus moves nothing.
 */
export function useSearchWell(focused = false) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  const edge = focused ? 2 : 1;
  return {
    box: {
      flexDirection: "row",
      alignItems: "center",
      gap: WELL_GAP,
      backgroundColor: t.raised,
      borderColor: focused ? t.accent : t.controlLine,
      borderWidth: edge,
      borderRadius: radius.pill,
      paddingHorizontal: WELL_SIDE + 1 - edge,
    } satisfies ViewStyle,
    input: {
      flex: 1,
      minWidth: 0,
      // As tall as one typed line, which has no cap, so the first letter does not push the page down at the largest text.
      minHeight: Math.max(wellHeight(glove), Math.ceil(typeScale.body.line * fontScale) + 2) - 2 * edge,
      fontSize: typeScale.body.size,
      color: t.text,
      paddingVertical: 0,
      ...webCaret(t),
      ...noWebRing,
    } satisfies TextStyle,
    height: wellHeight(glove),
  };
}

/**
 * C2.2: an empty search field's words on one line, whole: the largest text scale at which `words` fit `room` points, by the
 * measured glyph table a screen title takes (its weight is wider than the placeholder's, so it errs small). Never under 1.
 * Undefined until the field is laid out, and once there is typed text, which grows with no cap.
 */
export function placeholderCap(words: string, room: number, size: number = typeScale.body.size): number | undefined {
  if (room <= 0) return undefined;
  const em = [...words].reduce((sum, ch) => sum + (TITLE_EM[ch] ?? (ch === " " ? 0.28 : 1)), 0);
  return em ? Math.max(1, Math.floor(((room * TITLE_ROOM_SHARE) / (em * size)) * 100) / 100) : undefined;
}
/** The input's own cap props for its placeholder; the Large Content Viewer shows the words on a long press. */
export const placeholderProps = (words: string, value: string, room: number, fontScale: number) => {
  const cap = value ? undefined : placeholderCap(words, room);
  return cap === undefined || cap >= fontScale
    ? {}
    : { ...capAt(cap), ...(fontScale >= AX1 ? largeContent(words) : {}) };
};
