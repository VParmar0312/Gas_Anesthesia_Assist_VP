import React from "react";
import { View, type DimensionValue } from "react-native";
import { metrics } from "../../constants/theme";
import { RowGroup } from "./Row";
import { bar } from "./Skeleton";
import { useTheme } from "./theme";
import { SKELETON_AFTER_MS, useAfter } from "./useLoadingHold";

/** Each row's own length, so that a list does not read as a table. */
const WIDTHS: readonly DimensionValue[] = ["70%", "55%", "80%", "60%"];

/**
 * C2.4 (B-15): a whole screen that is still loading, in the shape of what is coming, under the screen's own title:
 * `rows`, a grouped list; `card`, one object; `form`, labels over their fields. Nothing moves. It is drawn 150 ms after
 * the screen opens (`now` draws it at once, for the catalogue), and the screen keeps it for at least 400 ms with
 * useLoadingHold. Spoken once, as `label`.
 */
export function ScreenSkeleton({
  shape,
  label,
  rows = 4,
  now = false,
}: {
  shape: "rows" | "card" | "form";
  /** What VoiceOver says: "Loading your preferences". */
  label: string;
  rows?: number;
  now?: boolean;
}) {
  const t = useTheme();
  const shown = useAfter(now ? 0 : SKELETON_AFTER_MS);
  if (!shown) return null;
  const at = Array.from({ length: rows }, (_, i) => WIDTHS[i % WIDTHS.length]);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label}>
      {shape === "rows" ? (
        <RowGroup>
          {at.map((width, i) => (
            <View key={i} style={{ height: metrics.target, justifyContent: "center", paddingHorizontal: 16 }}>
              <View style={bar(t, width)} />
            </View>
          ))}
        </RowGroup>
      ) : shape === "card" ? (
        <View style={{ backgroundColor: t.surface, borderRadius: metrics.radius.card, padding: 16, gap: 12 }}>
          <View style={bar(t, "50%")} />
          <View style={bar(t, "100%")} />
          <View style={bar(t, "80%")} />
        </View>
      ) : (
        <View style={{ gap: 20 }}>
          {at.slice(0, 3).map((_, i) => (
            <View key={i} style={{ gap: 8 }}>
              <View style={bar(t, i % 2 ? "30%" : "40%")} />
              <View style={bar(t, "100%", metrics.target)} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
