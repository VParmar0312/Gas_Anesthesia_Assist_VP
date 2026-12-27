import React, { type PropsWithChildren } from "react";
import { View } from "react-native";
import { metrics, panelPalette } from "../../constants/theme";
import { PaletteContext, useTheme } from "./theme";

/**
 * C2.7 (T-C2.7, craft program §3.1): the one dark instrument surface a screen may have, for the thing the screen is about
 * (an empty Plan's one action, the week's count). What it holds is drawn in the panel's own palette: its words, and a kit
 * Button as the panel's teal with a dark label. At most one on a screen, and never inside a card (tests/signatures-c27).
 */
export function InstrumentPanel({ children }: PropsWithChildren) {
  const t = useTheme();
  const panel = panelPalette(t);
  return (
    <PaletteContext.Provider value={panel}>
      <View
        style={{
          backgroundColor: panel.bg,
          borderCurve: "continuous",
          borderRadius: metrics.radius.card,
          borderWidth: t.containerEdge,
          borderColor: t.line,
          padding: metrics.space.lg,
        }}
      >
        {children}
      </View>
    </PaletteContext.Provider>
  );
}
