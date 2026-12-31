import React, { type PropsWithChildren } from "react";
import { View, type ViewStyle } from "react-native";
import { metrics, type Palette } from "../../constants/theme";
import { useTheme } from "./theme";

/** 04 §2.5: the one shadow in the app, for floating things; dark schemes have none. */
export const FLOATING_SHADOW = "0px 8px 24px rgba(12, 18, 32, 0.12)";

/**
 * C1.2: the top layer. In dark, lighter means nearer (floating), so it needs no line; the line returns with the palette's
 * edge (OR-dim, and increased contrast in light as in dark: S-928).
 */
const ground = (t: Palette): ViewStyle => ({
  borderRadius: metrics.radius.control,
  borderCurve: "continuous",
  backgroundColor: t.floating,
  borderWidth: t.containerEdge,
  borderColor: t.line,
  ...(t.dark ? null : { boxShadow: FLOATING_SHADOW }),
});

/**
 * C3.7 (T-C3.7): what floats over a page: a message and the receipt of a logged case (Toast). One opaque ground in every
 * scheme, on every phone and with no engine: no message is drawn on glass (GAS2-C0B-3 a, S-878), and the contrast of its words
 * is that of `floating` (scripts/contrast-audit.js). It never moves of itself: whoever draws it holds the motion and the words
 * VoiceOver hears.
 */
export function FloatingSurface({ style, children }: PropsWithChildren<{ style?: ViewStyle }>) {
  return <View style={{ ...style, ...ground(useTheme()) }}>{children}</View>;
}
