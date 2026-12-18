import { Platform, StyleSheet } from "react-native";
import { metrics } from "../../constants/theme";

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
    borderWidth: 1,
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
  input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 17 },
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
