import React from "react";
import { View, type DimensionValue } from "react-native";
import { metrics, type Palette } from "../../constants/theme";
import { useTheme } from "./theme";

const DEFAULT_WIDTHS: readonly DimensionValue[] = ["100%", "80%", "60%"];

/** One bar: a line of text, or (taller) a control. ScreenSkeleton draws its shapes with it. */
export const bar = (t: Palette, width: DimensionValue, height = 16) => ({
  width,
  height,
  borderRadius: height > 16 ? metrics.radius.control : metrics.radius.badge,
  backgroundColor: t.raised,
});

/**
 * U1.7 (B-15, 04 §5.11): the shape of content that is still loading, as plain bars on the raised colour. Nothing
 * moves (04 §2.7: nothing loops), so there is no Reduce Motion path. Spoken once as "Loading".
 */
export function Skeleton({
  widths = DEFAULT_WIDTHS,
  label = "Loading",
  height = 16,
}: {
  /** One bar per entry, each a width; the default is three lines of a paragraph. */
  widths?: readonly DimensionValue[];
  label?: string;
  /**
   * U3.8 fix (S-084, rule 9): each bar's height. A line of text is 16 (the default); the slot of a button that loads
   * with the content is metrics.target (48), drawn with a control's corner, so the loading block has the loaded shape.
   */
  height?: number;
}) {
  const t = useTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={{ gap: 8 }}>
      {widths.map((width, i) => (
        <View key={i} style={bar(t, width, height)} />
      ))}
    </View>
  );
}
