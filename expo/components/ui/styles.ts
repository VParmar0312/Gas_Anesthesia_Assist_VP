import { Platform, StyleSheet } from "react-native";
import { metrics, typeScale } from "../../constants/theme";

/** U1.4 (S-074): the kit's shared styles, moved unchanged from components/ui/index.tsx when the kit was split. */
export const s = StyleSheet.create({
  screen: {
    padding: 20,
    gap: 16,
    maxWidth: metrics.contentWidth,
    width: "100%",
    alignSelf: "center",
  },
  card: {
    padding: 16,
    gap: 12,
    borderRadius: metrics.radius.card,
    // C1.2: a container is a fill. Its line (the palette's containerEdge, 0 in light and dark) is drawn by Card.
    borderCurve: "continuous",
  },
  button: {
    minHeight: 48,
    // B-25: one-character chips (ASA 1-6) were 41-44 px wide; every button is now at least a 48 pt square (B-11).
    minWidth: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: "center",
  },
  input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: typeScale.body.size },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  check: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  checkFlat: {
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
});

/**
 * U1.8 (MF3): the gap between the stack bar's edge and its own controls. The iOS bar sets its own margins; the web bar
 * puts a headerLeft or headerRight at the very edge. One value for the kit's Back, its right-hand group and the v1 bar.
 */
export const BAR_EDGE_INSET = Platform.OS === "web" ? 12 : 0;
/**
 * U1.8 fix (Y-11): the largest text scale for the bar's own text (Crisis, Back), so it fits the 44 pt bar at the
 * largest accessibility size (AX5). Crisis is 16 pt semibold: 16 x 1.3 = 20.8 pt, a line of about 24.8 pt (SF line
 * height about 1.19x), plus paddingVertical 8 x 2 and border 1 x 2 = about 42.8 pt, which is 44 or less. Back is
 * 17 pt: 17 x 1.3 = 22.1 pt, a line of about 26.3 pt in a 44 pt control with no padding. iOS shows the large-content
 * viewer on a long press for a capped bar button.
 */
export const BAR_TEXT_MAX_SCALE = 1.3;
