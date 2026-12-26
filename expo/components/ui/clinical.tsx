import React, { PropsWithChildren, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  useWindowDimensions,
  Platform,
} from "react-native";
import { Pressable } from "../../features/Pressable";
import {
  Activity,
  AlertCircle,
  Baby,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Droplets,
  Eye,
  FlaskConical,
  HeartPulse,
  Layers,
  NotebookPen,
  Pill,
  Search,
  ShieldAlert,
  Stethoscope,
  Syringe,
  TextQuote,
  TrendingUp,
  User,
  Zap,
  LucideIcon,
} from "./icons";
import { useTheme, Txt, Appear } from ".";
import { capAt, largeContent, roleProps, useRoleProps, useRoleStyle } from "./Txt";
import { usePageWidth } from "./usePageWidth";
import { titleFitCap } from "../../content/toolLive";
import { AX1, lineFor, textRoles, Tone, typeScale } from "../../constants/theme";
import { tileTitleSize } from "../../utils/textFit";
import { Icon } from "./Icon";
import { OnSurface } from "./Card";
export const symbols = {
  activity: Activity,
  baby: Baby,
  book: BookOpen,
  calculator: Calculator,
  check: ClipboardCheck,
  clock: Clock,
  drop: Droplets,
  lab: FlaskConical,
  heart: HeartPulse,
  layers: Layers,
  pill: Pill,
  crisis: ShieldAlert,
  caution: AlertCircle,
  airway: Stethoscope,
  progress: TrendingUp,
  mechanism: Zap,
  done: CheckCircle2,
  // U2.3: checklist sections are told apart by icon, not colour; "Your plan" and "Attending asks" need their own.
  list: ClipboardList,
  person: User,
  // U2.3b: "What the textbooks say" on a drug page; its own glyph so no two folds share one.
  textbook: BookMarked,
  // U2.3c: the library page's Key points, At a glance and Blocks panels, slate now, each with its own glyph.
  quote: TextQuote,
  eye: Eye,
  syringe: Syringe,
  // U4.4 (S-088): the resident's own case in Library's results, the Log tab's glyph (not a case setup's clipboard).
  notebook: NotebookPen,
};
export type SymbolName = keyof typeof symbols;
// U2.3c (S-077, D-60): Badge, Panel and Progress default to slate. Teal is the action, blue and green are status (info,
// success) and amber is a caution with its icon, so a label, section or bar with no meaning of its own is slate.
export function Badge({
  label,
  tone = "slate",
  icon,
}: {
  label: string;
  tone?: Tone;
  /** U2.3c (D-60): a glyph before the label, hidden from screen readers; an amber badge is a caution and passes "caution". */
  icon?: SymbolName;
}) {
  const c = useTheme().tones[tone];
  const Icon: LucideIcon | undefined = icon ? symbols[icon] : undefined;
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
        backgroundColor: c.fill,
      }}
    >
      {Icon ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
          <Icon size={14} color={c.ink} strokeWidth={2} />
        </View>
      ) : null}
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
  bare = false,
}: {
  icon: SymbolName;
  tone: Tone;
  small?: boolean;
  /** C1.2: no square behind the icon; it keeps its slot and its tone's ink (a Panel's head, which sits on raised). */
  bare?: boolean;
}) {
  const c = useTheme().tones[tone],
    Icon: LucideIcon = symbols[icon];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: small ? 36 : 46,
        height: small ? 36 : 46,
        borderRadius: small ? 8 : 12,
        ...(bare ? null : { backgroundColor: c.fill }),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={small ? 19 : 23} color={c.ink} strokeWidth={1.8} />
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
    { fontScale } = useWindowDimensions(),
    Icon: LucideIcon = symbols[icon],
    size = Math.round(20 * Math.min(2, Math.max(1, fontScale)));
  return <Icon size={size} color={c.ink} strokeWidth={1.8} />;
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
  const Chevron = open ? ChevronUp : ChevronDown;
  // U1.6 (S-013): the cardTitle role (17/25, 600); no cap at AX1 and up (GAS2-U16-1 (a)).
  const titleStyle = useRoleStyle("cardTitle");
  const titleProps = useRoleProps("cardTitle");
  // S-257: from AX1 the icon stands above the title, as Row's does, so "Breathing" keeps the panel's width.
  // A word still too long for it draws the title a little smaller; the page's sides and the panel's take 72.
  const stacked = useWindowDimensions().fontScale >= AX1;
  const room = usePageWidth() - 72 - (collapsible ? 32 : 0);
  const titleCap = stacked ? capAt(titleFitCap(title, room, textRoles.cardTitle.fontSize)) : null;
  const head = (
    <>
      {stacked ? null : <IconBox icon={icon} tone={tone} small bare />}
      <View style={{ flex: 1, gap: 4 }}>
        {stacked ? <IconBox icon={icon} tone={tone} small bare /> : null}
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
      {collapsible && <Chevron size={20} color={t.muted} />}
    </>
  );
  // C1.2: what the panel holds sits on its surface, so a fill nested there (a fold's header) takes `raised`.
  const body = <OnSurface.Provider value>{children}</OnSurface.Provider>;
  const headStyle = {
    flexDirection: "row" as const,
    gap: 12,
    alignItems: "center" as const,
    // C1.2 (S-829 point 3): the head stands on `raised`, which reads on the page and on the body in every scheme; a
    // light tone fill is within 1.1:1 of the page. The tone stays on the icon.
    backgroundColor: t.raised,
    padding: 16,
  };
  return (
    // U1.6b (rule 2, 04 §2.5): a panel is a fill (the surface, its header on raised) and no border, never both. C1.2:
    // the line returns with the palette's edge (increased contrast, OR-dim), as on Card.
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
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [
            headStyle,
            { minHeight: 44, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          {head}
        </Pressable>
      ) : (
        <View style={headStyle}>{head}</View>
      )}
      {open &&
        (collapsible ? (
          <Appear>
            <View style={{ padding: 16, gap: 12 }}>{body}</View>
          </Appear>
        ) : (
          <View style={{ padding: 16, gap: 12 }}>{body}</View>
        ))}
    </View>
  );
}
/**
 * Rows inside a Panel (rule 2, no card inside a card): the panel is the one surface, so its rows draw no box of their
 * own; a hairline in the line colour sits between them, from the panel's text edge. C2.R (S-863 item 3): `inset` starts it
 * at the row's text (past its icon) and `bleed` runs it over the panel's side padding to the panel's edge, as the kit's
 * RowGroup draws its own.
 */
export function PanelRows({ children, inset = 0, bleed = 0 }: PropsWithChildren<{ inset?: number; bleed?: number }>) {
  const t = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? (
            <View
              accessible={false}
              style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.line, marginLeft: inset, marginRight: -bleed }}
            />
          ) : null}
          {row}
        </React.Fragment>
      ))}
    </View>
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
   * more than one, the subtitle stands right under its title: the gap between them pays for the added line.
   */
  subtitleLines?: number;
}) {
  const t = useTheme(),
    c = t.tones[tone];
  // U4.4 fix 4 (large text): in a Grid that has gone to one column (gridStacked) a basis of 145 would set the tile's
  // height, not its width, and the larger text would run out of the tile; there the tile is as tall as its content.
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      // B-25: no separate label: the name is the visible title and subtitle, so Voice Control matches what is shown.
      onPress={onPress}
      style={({ pressed }) => ({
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
        backgroundColor: pressed ? c.fill : t.surface,
        minHeight: plain ? 44 : 153,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <IconBox icon={icon} tone={tone} />
        <ChevronRight size={17} color={c.ink} />
      </View>
      <Txt bold size={tileTitleSize(title)}>
        {title}
      </Txt>
      <View style={{ minHeight: subtitleLines * textRoles.secondary.lineHeight * fontScale, marginTop: subtitleLines > 1 ? -8 : 0 }}>
        <Txt muted role="secondary">
          {subtitle}
        </Txt>
      </View>
    </Pressable>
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
        flexWrap: "wrap",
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
  // U4.7 fix 4: keyboard focus shows on the box (a 2 pt accent border), not as the browser's ring round the bare input.
  // The padding and the input's height give back the extra point on each side, so focus moves nothing.
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput> | null>(null);
  return (
    <View
      style={{
        backgroundColor: t.surface,
        borderWidth: focused ? 2 : 1,
        borderColor: focused ? t.accent : t.line,
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: focused ? 15 : 16,
      }}
    >
      <Search color={t.muted} size={22} />
      <TextInput
        accessibilityLabel={accessibilityLabel}
        ref={inputRef}
        returnKeyType="search"
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        value={value}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        autoCapitalize="none"
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: focused ? 54 : 56,
          fontSize: typeScale.body.size,
          color: t.text,
          paddingVertical: focused ? 15 : 16,
          // Web only: React Native's types list only solid, dotted and dashed; react-native-web passes "none" to CSS.
          ...(Platform.OS === "web" ? ({ outlineStyle: "none", outlineWidth: 0 } as unknown as object) : {}),
        }}
      />
      {/* U4.7 critic (native feel): clears the text and keeps the field focused, shown only while there is text, on iOS
          and the web alike (clearButtonMode is iOS-only); a 44 pt target, as Library's field (U4.4). */}
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={4}
          onPress={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            marginRight: -12,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <Icon name="close" />
        </Pressable>
      ) : null}
    </View>
  );
}
// U1.7 (B-15): EmptyState lives in its own file and draws its box with Icon; re-exported so callers are unchanged.
export { EmptyState } from "./EmptyState";
