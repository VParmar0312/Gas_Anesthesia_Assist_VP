import React, { createContext, PropsWithChildren, ReactNode } from "react";
import { View, useWindowDimensions } from "react-native";
import { AX1, Tone } from "../../constants/theme";
import { AlertCircle } from "./icons";
import { ACCESSIBILITY_SCALE } from "./Row";
import { s } from "./styles";
import { useTheme } from "./theme";
/**
 * C1.2 (T-C1.2): true for whatever is drawn inside a surface container (a Card, a Panel's body). A fill nested there
 * takes `raised` and the nested radius, so it still reads against the surface under it (the Accordion header).
 */
export const OnSurface = createContext(false);
/**
 * C1.2 (T-C1.2, FLOWLINE-2 §1): a container is a fill. The card draws no line in light and dark; the palette's
 * containerEdge puts the 1 pt line back in increased contrast and OR-dim. The tone's 4 pt leading bar stays until unit
 * C2.3 decides it with Notice.
 *
 * A surface card; `tone` draws a 4 pt bar in the tone's line colour on the leading edge. U2.3c (S-077, D-60): `icon`
 * draws that icon (a SymbolGlyph) before the content, hidden from screen readers (the text carries the meaning). An
 * amber card is a caution and always shows the caution icon, so colour is never the only signal: with no icon given it
 * draws CautionGlyph, and callers name it anyway (<SymbolGlyph icon="caution" tone="amber" />) so the source says so.
 */
export function Card({
  children,
  tone,
  icon,
}: PropsWithChildren<{ tone?: Tone; icon?: ReactNode }>) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const glyph = icon ?? (tone === "amber" ? <CautionGlyph /> : undefined);
  // From the largest standard text size the icon sits above the content, as Notice's does.
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <View
      style={[
        s.card,
        // S-729: as Notice.
        fontScale >= AX1 && { paddingHorizontal: 8 },
        {
          backgroundColor: t.surface,
          // C1.3 (C1.2's open point): the returned edge is always the palette's line (a tone's line is 1.5:1 in increased
          // contrast); only the 4 pt leading bar keeps the tone's line.
          borderColor: t.line,
          borderLeftColor: tone ? t.tones[tone].line : t.line,
          borderWidth: t.containerEdge,
          borderLeftWidth: tone ? 4 : t.containerEdge,
        },
      ]}
    >
     <OnSurface.Provider value>
      {glyph ? (
        <View
          style={{
            flexDirection: stacked ? "column" : "row",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            {glyph}
          </View>
          <View style={stacked ? { gap: 12 } : { flex: 1, gap: 12 }}>{children}</View>
        </View>
      ) : (
        children
      )}
     </OnSurface.Provider>
    </View>
  );
}
/**
 * U2.3c (S-077, D-60): the caution icon (symbols.caution, AlertCircle) in amber ink, for a Notice, an amber fold or an
 * amber card that is given no icon. It lives here, not in clinical.tsx, so Card and Appear need not import clinical.tsx
 * (which imports the ui index, and so them). It grows with the text size between 1x and 2x, as SymbolGlyph does; the
 * caller hides it from screen readers.
 */
export function CautionGlyph() {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const size = Math.round(20 * Math.min(2, Math.max(1, fontScale)));
  return <AlertCircle size={size} color={t.tones.amber.ink} strokeWidth={1.8} />;
}
