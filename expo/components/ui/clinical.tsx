import React, { createContext, PropsWithChildren, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { PressableScale } from "./PressableScale";
import { useTheme, Txt, Appear } from ".";
import { caret, placeholderProps, useSearchWell } from "./useSearchWell";
import { capAt, largeContent, roleProps, useRoleProps, useRoleStyle } from "./Txt";
import { usePageWidth } from "./usePageWidth";
import { titleFitCap } from "../../content/toolLive";
import { AX1, lineFor, textRoles, Tone, typeScale } from "../../constants/theme";
import { tileTitleSize } from "../../utils/textFit";
import { Icon, scaledIconSize, type IconName } from "./Icon";
import { OnSurface } from "./Card";
/** C2.1 (S-130): the kit has one icon map (Icon.tsx); a clinical part names its glyph from it. */
export type SymbolName = IconName;
// U2.3c (S-077, D-60): Badge, Panel and Progress default to slate. Teal is the action, blue and green are status (info,
// success) and amber is a caution with its icon, so a label, section or bar with no meaning of its own is slate.
export function Badge({
  label,
  tone = "slate",
  icon,
  ground = "tone",
}: {
  label: string;
  tone?: Tone;
  /** C2.2: on the bare page ("page") the tone's own fill is 1.0:1 in light, so the token takes the surface instead. */
  ground?: "tone" | "page";
  /** U2.3c (D-60): a glyph before the label, hidden from screen readers; an amber badge is a caution and passes "caution". */
  icon?: SymbolName;
}) {
  const t = useTheme();
  const c = t.tones[tone];
  const { fontScale } = useWindowDimensions();
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        // S-888 (13): in dark the tone's fill is the clearer of the two on the page (1.37:1; the surface is 1.17:1).
        backgroundColor: ground === "page" && !t.dark ? t.surface : c.fill,
      }}
    >
      {icon ? <Icon name={icon} size={16} color={c.ink} scale={fontScale} /> : null}
      {/* C1.3: the label's cap (x2): the word is shown large on a long press with Larger Text on. */}
      <Text {...roleProps("label")} {...largeContent(label)} style={{ ...textRoles.label, color: c.ink, flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}
export function IconBox({
  icon,
  tone,
  small = false,
  scale = 1,
}: {
  icon: SymbolName;
  tone: Tone;
  small?: boolean;
  /**
   * C2.1: the font scale, for a box beside text that grows: the icon grows with it, 1x to 2x. A Tile's box grows in step; the
   * small one keeps its 8 pt margin, so on an iPhone SE the row under Library's Crisis still shows at the largest text.
   */
  scale?: number;
}) {
  const c = useTheme().tones[tone],
    side = small ? 16 + scaledIconSize(20, scale) : scaledIconSize(46, scale);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: side,
        height: side,
        borderRadius: small ? 8 : 12,
        backgroundColor: c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={small ? 20 : 24} color={c.ink} scale={scale} />
    </View>
  );
}
/**
 * U2.3 (S-077, D-60): a section's symbol on its own, in its tone's ink, for a fold or notice that draws no IconBox
 * (Accordion, Notice). The same glyphs as the panels, so a caution looks the same in a panel, a fold and a notice.
 * It grows with the text size between 1x and 2x, as Icon does; the caller hides it from screen readers.
 */
export function SymbolGlyph({ icon, tone }: { icon: SymbolName; tone: Tone }) {
  const c = useTheme().tones[tone],
    { fontScale } = useWindowDimensions();
  return <Icon name={icon} color={c.ink} scale={fontScale} />;
}
export function Panel({
  title,
  subtitle,
  tone = "slate",
  icon = "book",
  collapsible = false,
  glance,
  open: openProp,
  onToggle,
  children,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  tone?: Tone;
  icon?: SymbolName;
  /**
   * S-008 (03 §5 rule 2): the header toggles the body. Starts closed; while closed the header shows `glance`, the
   * section's first line cut to one line (no rewording), so the reader sees what is inside.
   */
  collapsible?: boolean;
  glance?: string;
  /** S-008 rule 2: a collapsible panel whose state the page keeps (per page type); without it the panel keeps its own. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
}>) {
  const t = useTheme();
  // A panel that stops being collapsible (Quick → In-depth) is always open, whatever it was before.
  const [ownOpen, setOwnOpen] = useState(false);
  const opened = openProp ?? ownOpen;
  const setOpen = (o: boolean) => (onToggle ? onToggle(o) : setOwnOpen(o));
  const open = !collapsible || opened;
  // C2.3: the sectionTitle role (20/26, 600), which drops to 17/25 with no cap from AX1 (GAS2-U16-1 (a)).
  const titleStyle = useRoleStyle("sectionTitle");
  const titleProps = useRoleProps("sectionTitle");
  // S-257: from AX1 the icon stands above the title, as Row's does, so "Breathing" keeps the panel's width.
  // A word still too long for it draws the title a little smaller; the page's sides and the panel's take 72.
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= AX1;
  const room = usePageWidth() - 72 - (collapsible ? 32 : 0);
  const titleCap = stacked ? capAt(titleFitCap(title, room, textRoles.cardTitle.fontSize)) : null;
  // C2.3: the marks beside the title stand on its first line, whatever else the head holds.
  const cap = titleCap?.maxFontSizeMultiplier ?? titleProps.maxFontSizeMultiplier ?? fontScale;
  const firstLine = {
    height: (titleStyle.lineHeight ?? 0) * Math.min(fontScale, cap),
    justifyContent: "center" as const,
  };
  // C2.3: the section's icon is inline, with no box: the text's ink for slate, which says nothing, else its tone's (D-60).
  const mark = <Icon name={icon} color={tone === "slate" ? t.text : t.tones[tone].ink} scale={fontScale} />;
  const head = (
    <>
      {stacked ? null : <View style={firstLine}>{mark}</View>}
      <View style={{ flex: 1, gap: 4 }}>
        {/* C2.1 (papercuts-c2r 10): stacked, the glyph grows with the title and shares its leading edge. */}
        {stacked ? mark : null}
        <Text
          accessibilityRole={collapsible ? undefined : "header"}
          {...titleProps}
          {...titleCap}
          style={{
            ...titleStyle,
            color: t.text,
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Txt role="secondary" muted>
            {subtitle}
          </Txt>
        )}
        {collapsible && !open && glance ? (
          <Text
            numberOfLines={1}
            style={{ ...textRoles.secondary, color: t.muted }}
          >
            {glance}
          </Text>
        ) : null}
      </View>
      {collapsible && (
        <View style={stacked ? { height: scaledIconSize(20, fontScale), justifyContent: "center" } : firstLine}>
          <Icon name={open ? "chevron-up" : "chevron-down"} color={t.muted} />
        </View>
      )}
    </>
  );
  // C1.2: what the panel holds sits on its surface, so a fill nested there (a fold's header) takes `raised`.
  const body = <OnSurface.Provider value>{children}</OnSurface.Provider>;
  // C2.3 (papercuts-c2r 16): a row in PanelRows brings its own space above and below, so the panel adds none over a first
  // row and only the rest of its 16 under a last one.
  const parts = React.Children.toArray(children);
  const isRows = (part: React.ReactNode): part is React.ReactElement<PanelRowsProps> =>
    React.isValidElement(part) && part.type === PanelRows;
  // From AX1 the title is drawn at a row title's size, so a line, as between two rows, tells it from the first one.
  const firstRows = stacked && isRows(parts[0]) ? parts[0] : null;
  const headStyle = {
    flexDirection: "row" as const,
    gap: 8,
    alignItems: "flex-start" as const,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: !open || !parts.length ? 16 : isRows(parts[0]) && !firstRows ? 0 : 12,
  };
  const bodyStyle = { paddingHorizontal: 16, paddingBottom: isRows(parts[parts.length - 1]) ? 4 : 16, gap: 12 };
  return (
    // U1.6b (rule 2, 04 §2.5): a panel is a fill and no border, never both. C2.3: one surface, its title on it with no band.
    // C1.2: the line returns with the palette's edge (increased contrast, OR-dim), as on Card.
    <View
      style={{
        borderRadius: 22,
        borderCurve: "continuous",
        backgroundColor: t.surface,
        overflow: "hidden",
        borderWidth: t.containerEdge,
        borderColor: t.line,
      }}
    >
      {collapsible ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={[
            headStyle,
            { minHeight: 44 },
          ]}
        >
          {head}
        </PressableScale>
      ) : (
        <View style={headStyle}>{head}</View>
      )}
      {open && firstRows ? <Hairline inset={16} bleed={(firstRows.props.bleed ?? 0) - 16} /> : null}
      {open &&
        (collapsible ? (
          <Appear>
            <View style={bodyStyle}>{body}</View>
          </Appear>
        ) : (
          <View style={bodyStyle}>{body}</View>
        ))}
    </View>
  );
}
/**
 * C3.2: how far the rows of a PanelRows stand in from the sides of their surface, so a pressed one's ground reaches them
 * (PressableScale `highlight`); undefined where the rows do not say, and a pressed row dims there.
 */
export const RowBleed = createContext<number | undefined>(undefined);
type PanelRowsProps = PropsWithChildren<{ inset?: number; bleed?: number }>;
/**
 * Rows inside a Panel (rule 2, no card inside a card): the panel is the one surface, so its rows draw no box of their
 * own; a hairline in the line colour sits between them, from the panel's text edge. C2.R (S-863 item 3): `inset` starts it
 * at the row's text (past its icon) and `bleed` runs it over the panel's side padding to the panel's edge, as the kit's
 * RowGroup draws its own.
 */
export function PanelRows({ children, inset = 0, bleed = 0 }: PanelRowsProps) {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <RowBleed.Provider value={bleed || undefined}>
    <View>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <Hairline inset={inset} bleed={bleed} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
    </RowBleed.Provider>
  );
}
/** The line between two rows, and between a panel's title and its rows at large text; from `inset`, `bleed` past the end. */
function Hairline({ inset, bleed }: { inset: number; bleed: number }) {
  const t = useTheme();
  return (
    <View
      accessible={false}
      style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.separator, marginLeft: inset, marginRight: -bleed }}
    />
  );
}
export function Tile({
  title,
  subtitle,
  icon,
  tone,
  onPress,
  plain = false,
  subtitleLines = 1,
}: {
  title: string;
  subtitle: string;
  icon: SymbolName;
  tone: Tone;
  onPress: () => void;
  /**
   * U4.4 (S-088, rule 2): as tall as its content (the Library root's grids). Crisis stays apart by its rose icon box
   * and chevron. Since C1.3 every tile is a fill with the palette's edge, so `plain` governs only the height.
   */
  plain?: boolean;
  /**
   * C2.R (S-863 item 9): the lines the subtitle keeps room for, so tiles whose subtitles wrap unevenly are one height. With
   * more than one, the subtitle stands right under its title: the gap between them pays for the added line. With one it stands
   * 4 pt under it (C2.3), a third of the gap over the title, so the two read as a pair.
   */
  subtitleLines?: number;
}) {
  const t = useTheme(),
    c = t.tones[tone];
  // U4.4 fix 4 (large text): in a Grid that has gone to one column (gridStacked) a basis of 145 would set the tile's
  // height, not its width, and the larger text would run out of the tile; there the tile is as tall as its content.
  const { fontScale } = useWindowDimensions();
  // C2.4 (S-112): in one column the title's longest word fits the tile (the page less its two 20 pt sides and the tile's 12s).
  const word = titleFitCap(title, usePageWidth() - 64, tileTitleSize(title));
  const fit = gridStacked(fontScale) && word && word < fontScale ? word : undefined;
  return (
    <PressableScale
      accessibilityRole="button"
      // B-25: no separate label: the name is the visible title and subtitle, so Voice Control matches what is shown.
      onPress={onPress}
      scale
      style={{
        flexGrow: 1,
        // C2.R: a width, not a basis, for the reason rowFill gives (constants/theme.ts).
        width: gridStacked(fontScale) ? undefined : 145,
        minWidth: 140,
        // B-22: 14 (was 17) gave the title 6 pt more on an iPhone SE; Y-09 puts it on the 4 pt grid at 12.
        padding: 12,
        borderRadius: 22,
        borderCurve: "continuous",
        gap: 8,
        // C1.2: a fill and no line in light and dark; the line returns with the palette's edge (increased contrast,
        // OR-dim), on a plain tile too (C1.3: `plain` governs only the height), and it is the palette's line, not the tone's.
        borderWidth: t.containerEdge,
        borderColor: t.line,
        backgroundColor: t.surface,
        minHeight: plain ? 44 : 153,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          // C2.3: the 4 pt the title and a one-line subtitle gave up, so the tile's height is unchanged.
          marginBottom: subtitleLines > 1 ? 0 : 4,
        }}
      >
        <IconBox icon={icon} tone={tone} scale={fontScale} />
        {/* C2.1 (papercuts-c2r 5): the one chevron, muted; the crisis tile keeps its rose. */}
        <Icon name="chevron-right" color={tone === "slate" ? t.muted : c.ink} />
      </View>
      <Txt bold size={tileTitleSize(title)} maxScale={fit}>
        {title}
      </Txt>
      <View style={{ minHeight: subtitleLines * textRoles.secondary.lineHeight * fontScale, marginTop: subtitleLines > 1 ? -8 : -4 }}>
        <Txt muted role="secondary">
          {subtitle}
        </Txt>
      </View>
    </PressableScale>
  );
}
/** A Grid shows its tiles in one column above this text size (U4.4 fix 4: Tile reads it too). */
export function gridStacked(fontScale: number): boolean {
  return fontScale > 1.4;
}
export function Grid({ children }: PropsWithChildren) {
  const { fontScale } = useWindowDimensions();
  return (
    <View
      style={{
        flexDirection: gridStacked(fontScale) ? "column" : "row",
        // C2.4 (S-112): a column that wraps is as wide as its longest word, so a tile ran past the edge of a small phone.
        flexWrap: gridStacked(fontScale) ? "nowrap" : "wrap",
        gap: 12,
      }}
    >
      {children}
    </View>
  );
}
/**
 * A count against its total. S-096: `start` is the part of `value` that ACGME gave; it is drawn as an outline and the rest
 * solid, so the two read apart without colour. The track's end is `total`; a count above it fills the track, but for one that
 * is not enough yet (S-545): `owed` is how many more cases it takes, and the track goes on to there. `known` is false when it
 * may be enough already.
 */
export function Progress({
  label,
  value,
  total,
  tone = "slate",
  start,
  owed = 0,
  known = true,
  labelMaxScale,
}: {
  label: string;
  value: number;
  total: number;
  tone?: Tone;
  start?: number;
  owed?: number;
  known?: boolean;
  /** The label's Dynamic Type cap, so that a long word stays whole (wordFitCap). */
  labelMaxScale?: number;
}) {
  const t = useTheme();
  const end = Math.max(total, owed && value + owed);
  const share = (n: number) => `${Math.max(0, Math.min(n / Math.max(end, value, 1), 1)) * 100}%` as const;
  const ink = t.tones[tone].ink;
  const spoken = `${value} of ${total}${start === undefined ? "" : `, ${start} from ACGME`}${owed ? (known ? ", not met" : ", not known") : ""}`;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={end}
      aria-valuenow={Math.min(value, end)}
      aria-valuetext={spoken}
      accessibilityValue={{
        min: 0,
        max: end,
        now: Math.min(value, end),
        text: spoken,
      }}
      style={{ gap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Text
            {...capAt(labelMaxScale)}
            {...(labelMaxScale === undefined ? null : largeContent(label))}
            style={{ color: t.text, fontSize: typeScale.subhead.size, lineHeight: lineFor(typeScale.subhead.size), fontWeight: "600" }}
          >
            {label}
          </Text>
        </View>
        <Text style={{ ...textRoles.numeral, color: ink }}>
          {value} / {total}
        </Text>
      </View>
      <View
        style={{
          flexDirection: "row",
          height: 8,
          backgroundColor: t.raised,
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        {start ? <View style={{ width: share(start), borderWidth: 2, borderColor: ink, borderRadius: 8 }} /> : null}
        <View style={{ width: share(value - (start ?? 0)), backgroundColor: ink, borderRadius: 8 }} />
      </View>
    </View>
  );
}
export function SearchField({
  placeholder = "Search drugs, tools, labs…",
  value,
  onChange,
  accessibilityLabel = "Search names, aliases or topics",
}: {
  value: string;
  placeholder?: string;
  onChange: (s: string) => void;
  /** The field's spoken name; a screen with its own placeholder passes a name that matches it (WCAG 2.5.3). */
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // U4.7 fix 4: keyboard focus shows on the box (a 2 pt accent border), not as the browser's ring round the bare input.
  // The padding and the input's height give back the extra point on each side, so focus moves nothing. C2.2: the look is
  // the shared search well (useSearchWell), and the empty field's words are drawn as large as its room takes on one line.
  const [focused, setFocused] = useState(false);
  const [room, setRoom] = useState(0);
  const well = useSearchWell(focused);
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  return (
    <View style={well.box}>
      <Icon name="search" scale={fontScale} />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        {...caret(t)}
        {...placeholderProps(placeholder, value, room, fontScale)}
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
        ref={inputRef}
        returnKeyType="search"
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        spellCheck={false}
        autoCapitalize="none"
        style={well.input}
      />
      {/* U4.7 critic (native feel): clears the text and keeps the field focused, shown only while there is text, on iOS
          and the web alike (clearButtonMode is iOS-only); a 44 pt target, as Library's field (U4.4). */}
      {value ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={4}
          onPress={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          style={{
            width: 44,
            height: 44,
            marginRight: -12,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="close" />
        </PressableScale>
      ) : null}
    </View>
  );
}
// U1.7 (B-15): EmptyState lives in its own file and draws its box with Icon; re-exported so callers are unchanged.
export { EmptyState } from "./EmptyState";
