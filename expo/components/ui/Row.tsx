import React, { useContext } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { AX1, metrics, nestedRadius, textRoles } from "../../constants/theme";
import { titleFitCap } from "../../content/toolLive";
import { Icon, scaledIconSize, type IconName } from "./Icon";
import { PressableScale } from "./PressableScale";
import { CrisisLook, OnSurface, useGlove, useTheme } from "./theme";
import { capAt } from "./Txt";
import { useNumeralFace } from "./NumeralFace";
import { usePageWidth } from "./usePageWidth";
import { useLeading } from "./useLeading";

/**
 * The font scale from which a row stacks. React Native reports 1.353 for the largest standard size (xxxLarge) and
 * 1.786 to 3.571 for the five accessibility sizes (react-native/React/CoreModules/RCTAccessibilityManager.mm), so
 * the stacked layout covers xxxLarge and every accessibility size.
 */
export const ACCESSIBILITY_SCALE = 1.35;

/** A row's side padding and the gap between its leading icon and its text; RowGroup insets its hairlines by them. */
const ROW_PADDING = 16;
const ROW_GAP = 12;
/** The leading icon's size at the default text size (Icon's row size); it grows with the font scale, 1x to 2x. */
const ROW_ICON = 20;

/**
 * U1.7 (B-15, 04 §2.5): one line of a list. At least 48 pt tall (64 in glove mode); an optional leading icon, a
 * trailing value and a chevron when it opens something. A tappable row is one button whose name is its visible text.
 * Rows draw no surface of their own: RowGroup draws one surface for the set.
 *
 * Large text (rule 10): from xxxLarge up (font scale 1.35 and over, every accessibility size included) the value
 * moves under the title and detail instead of beside them, as iOS lists do, and the leading icon moves above the
 * title, so the title keeps the row's width less the chevron. The icon and the chevron grow with the font scale (Icon
 * `scale`, 1x to 2x), as Chip's mark does.
 */
export function Row({
  title,
  detail,
  value,
  icon,
  chevron,
  onPress,
  label,
  hint,
  disabled = false,
  expanded,
  selected,
  numeral = false,
  titleMaxScale,
}: {
  title: string;
  detail?: string;
  /** A short trailing value ("3 of 5", "On"). */
  value?: string;
  /** The title's Dynamic Type cap, so that a long word stays whole (wordFitCap, S-521). */
  titleMaxScale?: number;
  /**
   * The value is a count: drawn in the numeral role (textRoles.numeral, tabular figures, the text colour), as the
   * weekly review's counts are, not as a muted setting value. U3.6 rebase fix pass: the Log tab's Wrap up row.
   */
  numeral?: boolean;
  icon?: IconName;
  /** Defaults to true for a row that opens something. */
  chevron?: boolean;
  onPress?: () => void;
  /** A spoken name when the visible title alone is not enough ("Copies of the last case: 2"). */
  label?: string;
  /** What the tap does, read after the name. */
  hint?: string;
  disabled?: boolean;
  /**
   * A value cell that opens a choice in place (iOS Settings style): set, the chevron points down when closed and up
   * when open, and the row reports its expanded state.
   */
  expanded?: boolean;
  /** S-205: one option of a set, whether it is the chosen one: a trailing tick on that row, and no chevron on any. */
  selected?: boolean;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  // C1.3: a count takes the screen's numeral face (rounded on Today, Plan, the case page, Log and the weekly review).
  const face = useNumeralFace();
  // C1.3: the title and the value take the iOS leading below AX1 (16/21, a count 17/22); the detail keeps its own.
  const titleLine = useLeading(textRoles.body.fontSize);
  const countLine = useLeading(textRoles.numeral.fontSize);
  const opens = !!onPress && chevron !== false && selected === undefined;
  // S-121: from AX1 no word of the title breaks ("preparatio / n"): what the page's sides, the row's own and the chevron or tick leave.
  const room = usePageWidth() - 40 - 2 * ROW_PADDING - (opens || selected ? scaledIconSize(ROW_ICON, fontScale) + ROW_GAP : 0);
  const titleCap = titleMaxScale ?? (fontScale >= AX1 ? titleFitCap(title, room, textRoles.body.fontSize) : undefined);
  const style = {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: ROW_GAP,
    minHeight: glove ? metrics.gloveTarget : metrics.target,
    paddingHorizontal: ROW_PADDING,
    paddingVertical: 8,
  };
  const iconMark = icon ? <Icon name={icon} color={t.muted} scale={fontScale} /> : null;
  const valueText = value ? (
    <Text
      style={[
        numeral ? { ...textRoles.numeral, color: t.text } : { ...textRoles.body, color: t.muted, fontVariant: ["tabular-nums"] },
        numeral ? face : null,
        { lineHeight: numeral ? countLine : titleLine },
      ]}
    >
      {value}
    </Text>
  ) : null;
  const body = (
    <>
      {icon && !stacked ? iconMark : null}
      <View style={{ flex: 1, gap: 2 }}>
        {icon && stacked ? iconMark : null}
        <Text {...capAt(titleCap)} style={{ ...textRoles.body, lineHeight: titleLine, color: t.text }}>
          {title}
        </Text>
        {detail ? <Text style={{ ...textRoles.secondary, color: t.muted }}>{detail}</Text> : null}
        {value && stacked ? valueText : null}
      </View>
      {value && !stacked ? valueText : null}
      {selected ? <Icon name="tick" color={t.text} scale={fontScale} /> : null}
      {opens ? (
        <Icon
          name={expanded === undefined ? "chevron-right" : expanded ? "chevron-up" : "chevron-down"}
          color={t.muted}
          scale={fontScale}
        />
      ) : null}
    </>
  );
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={
        disabled || expanded !== undefined || selected !== undefined
          ? { disabled, ...(expanded !== undefined ? { expanded } : null), ...(selected !== undefined ? { selected } : null) }
          : undefined
      }
      aria-pressed={selected}
      aria-expanded={expanded}
      disabled={disabled}
      onPress={onPress}
      highlight
      style={style}
    >
      {body}
    </PressableScale>
  );
}

/**
 * Where the hairline under a row starts: at the row's text. As in UIKit, the separator belongs to the row above it, so
 * under a row with a leading icon it starts after the icon and the gap; under any other row, and once rows stack (the
 * icon moves above the title), it starts at the side padding.
 */
function separatorInset(row: React.ReactNode, fontScale: number): number {
  const icon = React.isValidElement<{ icon?: IconName }>(row) && row.type === Row && row.props.icon !== undefined;
  return icon && fontScale < ACCESSIBILITY_SCALE
    ? ROW_PADDING + scaledIconSize(ROW_ICON, fontScale) + ROW_GAP
    : ROW_PADDING;
}

/**
 * One surface for a set of rows: a fill (the card surface) and no border, never both (04 §2.5), with a hairline
 * between rows, inset to the text of the row above it. S-886 (3): its corner is a container's (radius.card), as the cards
 * beside it; a crisis route keeps the 12 pt it had (CrisisLook).
 */
export function RowGroup({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // S-888 (3): 16 pt inside a card the corner is concentric with the card's, which a held row's ground shows.
  const nested = useContext(OnSurface);
  const corner = useContext(CrisisLook)
    ? { borderRadius: metrics.radius.control }
    : { borderRadius: nested ? nestedRadius(16) : metrics.radius.card, borderCurve: "continuous" as const };
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={{ backgroundColor: t.surface, ...corner, overflow: "hidden" }}>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? (
            <View
              accessible={false}
              style={{
                height: StyleSheet.hairlineWidth,
                marginLeft: separatorInset(rows[i - 1], fontScale),
                backgroundColor: t.separator,
              }}
            />
          ) : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}
