import React, { createContext, PropsWithChildren, ReactNode, useContext } from "react";
import { View, useWindowDimensions } from "react-native";
import { AX1, radius, rowFill, Tone } from "../../constants/theme";
import { Icon } from "./Icon";
import { ACCESSIBILITY_SCALE } from "./Row";
import { s } from "./styles";
import { useTheme } from "./theme";
/**
 * C1.2 (T-C1.2): true for whatever is drawn inside a surface container (a Card, a Panel's body). A fill nested there
 * takes `raised` and the nested radius, so it still reads against the surface under it (the Accordion header).
 */
export const OnSurface = createContext(false);
/**
 * C2.3 (T-C2.3): true on a crisis route (the list, a protocol, a v1.0.0 protocol). There a Notice and a slate Card keep the
 * look they had before C2.3, their leading bar included, until the crisis screens' own unit (C9).
 */
export const CrisisLook = createContext(false);
/**
 * C1.2 (T-C1.2, FLOWLINE-2 §1): a container is a fill. The card draws no line in light and dark; the palette's
 * containerEdge puts the 1 pt line back in increased contrast and OR-dim.
 *
 * A surface card; `tone` draws a 4 pt bar in the tone's line colour on the leading edge. C2.3: a slate card draws none,
 * since slate says nothing (D-60); green, blue, amber and rose keep it. C1.4: the bar is a straight
 * strip (ToneBar) clipped to the card's corner, not a left border: a 4 pt border on a radius-22 corner tapered to a
 * crescent. The content starts 20 pt from the card's leading edge, as it did (12 pt at accessibility sizes). Where the
 * palette draws the edge (increased contrast, OR-dim) the strip sits inside that 1 pt line and is 3 pt wide. U2.3c (S-077, D-60): `icon`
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
  const crisis = useContext(CrisisLook);
  const bar = tone && (tone !== "slate" || crisis) ? tone : undefined;
  return (
    <View
      style={[
        s.card,
        // S-729: as Notice.
        fontScale >= AX1 && { paddingHorizontal: 8 },
        {
          backgroundColor: t.surface,
          // C1.3 (C1.2's open point): the returned edge is always the palette's line (a tone's line is 1.5:1 in increased
          // contrast); only the leading strip (ToneBar) takes the tone's line.
          borderColor: t.line,
          borderWidth: t.containerEdge,
        },
        // C1.4: the room the leading bar takes, so the content's inset is the one the 4 pt border gave.
        bar ? { paddingLeft: (fontScale >= AX1 ? 8 : 16) + TONE_BAR - t.containerEdge } : null,
      ]}
    >
     {bar ? <ToneBar color={t.tones[bar].line} edge={t.containerEdge} /> : null}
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
          <View style={stacked ? { gap: 12 } : { ...rowFill, gap: 12 }}>{children}</View>
        </View>
      ) : (
        children
      )}
     </OnSurface.Provider>
    </View>
  );
}
/** C1.4: the width of a toned card's leading bar, measured from the card's outer edge. */
const TONE_BAR = 4;
/**
 * C1.4: a toned card's leading bar. A box the size of the card's inside, with the card's inner corner, clips a straight
 * strip on the leading edge; only the strip is clipped, never the card's content. It takes no touches and no room in
 * the card's column (absolutely placed), and it is not an accessibility element.
 */
function ToneBar({ color, edge }: { color: string; edge: number }) {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        borderRadius: radius.card - edge,
        borderCurve: "continuous",
        overflow: "hidden",
      }}
    >
      <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: TONE_BAR - edge, backgroundColor: color }} />
    </View>
  );
}
/**
 * U2.3c (S-077, D-60): the caution icon (Icon's `caution`, S-130) in amber ink, for a Notice, an amber fold or an
 * amber card that is given no icon. It lives here, not in clinical.tsx, so Card and Appear need not import clinical.tsx
 * (which imports the ui index, and so them). It grows with the text size between 1x and 2x, as SymbolGlyph does; the
 * caller hides it from screen readers.
 */
export function CautionGlyph() {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  return <Icon name="caution" color={t.tones.amber.ink} scale={fontScale} />;
}
