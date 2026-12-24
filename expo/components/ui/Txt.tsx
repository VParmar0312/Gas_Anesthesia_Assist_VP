import React from "react";
import { Platform, Text, type TextProps, type TextStyle, useWindowDimensions } from "react-native";
import { lineFor, roleCap, roleStyle, type TextRole, TypeSize } from "../../constants/theme";
import { usePageWidth } from "./usePageWidth";
import { useTheme } from "./theme";
import { BAR_TEXT_MAX_SCALE } from "./styles";
import { hasPair, keepSigns, openDoses, openSpaces, spokenIfOpened, wholeUnit, type DoseRoom } from "../../utils/highlight";

/**
 * U1.6 (S-013): a text role's Dynamic Type cap at the phone's font scale as Text props, for <Txt role> and for a raw
 * <Text> that takes a role's style. iOS reads maxFontSizeMultiplier; no cap (roleCap undefined: a role with none, or a
 * title at AX1 and up, GAS2-U16-1 (a)) means no prop, so the text grows without limit. React Native web drops the prop
 * and reports font scale 1, so on the web the role is always written as data-fsrole, and the cap as data-fscap when
 * there is one (dataSet); scripts/dynamic-type-check.js reads them to emulate an iOS text size, the AX1 title drop and
 * lifted cap included.
 */
export function roleProps(role: TextRole, fontScale = 1): TextProps {
  const cap = roleCap(role, fontScale);
  const native: TextProps = cap === undefined ? {} : { maxFontSizeMultiplier: cap };
  if (Platform.OS !== "web") return native;
  // dataSet is a react-native-web prop that the React Native types do not list.
  const dataSet = cap === undefined ? { fsrole: role } : { fsrole: role, fscap: String(cap) };
  return { ...native, dataSet } as TextProps;
}

/**
 * S-182 fix: the bar's capped controls (Back, a bar button: maxFontSizeMultiplier BAR_TEXT_MAX_SCALE) carry the same
 * cap as data-fscap on the web, as roleProps does for a role, so the text-size emulation keeps them at the bar's scale
 * instead of growing them out of the bar; a text inside the marked element takes its cap. Nothing on iOS.
 */
export const BAR_CAP_MARK: { dataSet?: { fscap: string } } =
  Platform.OS === "web" ? { dataSet: { fscap: String(BAR_TEXT_MAX_SCALE) } } : {};

/** S-521: a text's own Dynamic Type cap: maxFontSizeMultiplier for iOS, data-fscap for the web's text-size emulation. */
export const capAt = (scale: number | undefined): TextProps =>
  scale === undefined
    ? {}
    : ({ maxFontSizeMultiplier: scale, ...(Platform.OS === "web" ? { dataSet: { fscap: String(scale) } } : null) } as TextProps);

/** U1.6: a role's style at the phone's current text size (roleStyle: titles drop to the cardTitle size at AX1 and up). */
export function useRoleStyle(role: TextRole): TextStyle {
  const { fontScale } = useWindowDimensions();
  return roleStyle(role, fontScale) as TextStyle;
}

/** U1.6: a role's cap props at the phone's current text size (roleProps: titles take no cap at AX1 and up). */
export function useRoleProps(role: TextRole): TextProps {
  const { fontScale } = useWindowDimensions();
  return roleProps(role, fontScale);
}

/**
 * s5-a (U5.1): the room a dose token has on this phone at this text size (utils/highlight.ts openTooLong). The narrowest
 * column that draws doses is a checklist row inside a panel: the page (usePageWidth) less 140 pt (screen and panel sides 72, the
 * check mark and its gap 68). `unitSize` is the unit's drawn size, the running text's 16 unless given.
 */
export function useDoseRoom(numberSize: number, unitSize = 16): DoseRoom {
  const { fontScale } = useWindowDimensions();
  return { line: usePageWidth() - 140, numberSize, unitSize, scale: fontScale };
}

/** S-503: a dose's unit as drawn. The web never breaks after a slash, and its scripts read the text as written. */
export const drawnUnit = (unit: string, value?: string, room?: DoseRoom) =>
  openSpaces(Platform.OS === "web" ? unit : wholeUnit(unit, value, room));

/** <Txt role>: the role's style and cap props at the current text size. The role never becomes the ARIA role. */
function RoleTxt({
  children,
  role,
  color,
  bold = false,
}: {
  children: React.ReactNode;
  role: TextRole;
  color: string;
  bold?: boolean;
}) {
  const style = useRoleStyle(role);
  const capProps = useRoleProps(role);
  return (
    <Text {...capProps} style={[style, { color }, bold ? { fontWeight: "700" } : null]}>
      {children}
    </Text>
  );
}

/**
 * S-340: a plain line with a ratio or a range ("2026;51:1233–1261" in a source line), which at the largest text sizes
 * opens only at its colon or dash (openDoses). On the phone it is spoken as written. Only such a line reads the font scale.
 */
function PairTxt({ text, size, style, ...more }: { text: string; size: number; style: TextStyle } & Omit<TextProps, "style">) {
  const room = useDoseRoom(size, size);
  return (
    <Text
      {...more}
      style={style}
      accessibilityLabel={Platform.OS === "web" ? undefined : spokenIfOpened(text, room)}
    >
      {openDoses(text, room)}
    </Text>
  );
}

export function Txt({
  children: given,
  muted = false,
  size = 16,
  bold = false,
  role,
  numberOfLines,
  maxScale,
}: {
  children: React.ReactNode;
  muted?: boolean;
  /** Y-09: an iOS text-style size from typeScale (16 = callout, the running-text size). Ignored when `role` is set. */
  size?: TypeSize;
  bold?: boolean;
  /**
   * U1.6 (S-013): a text role from constants/theme.ts textRoles: its size, leading, weight and Dynamic Type cap
   * (maxFontSizeMultiplier). It is never passed on as the Text's accessibility role.
   */
  role?: TextRole;
  /**
   * U4.4 (S-088): a Library list row's title, a case row's detail or a shortcut's one-line detail cut to this many lines
   * below AX1; the row's spoken name and its page keep the whole text. A reference's summary is never cut.
   */
  numberOfLines?: number;
  /** S-517: a Dynamic Type cap, so that a line breaks only between words (content/toolLive.ts wordFitCap). Not with `role`. */
  maxScale?: number;
}) {
  const t = useTheme();
  const color = muted ? t.muted : t.text;
  // S-335: a line never ends in "≥" with its number on the next one; the words are unchanged.
  const children = typeof given === "string" ? keepSigns(given) : given;
  // Only a role reads the font scale, so the many plain <Txt> nodes take no window subscription.
  if (role)
    return (
      <RoleTxt role={role} color={color} bold={bold}>
        {children}
      </RoleTxt>
    );
  const style: TextStyle = { color, fontSize: size, lineHeight: lineFor(size), fontWeight: bold ? "700" : "400" };
  const cap: Pick<TextProps, "maxFontSizeMultiplier"> | null = maxScale
    ? { maxFontSizeMultiplier: maxScale, ...(Platform.OS === "web" ? { dataSet: { fscap: String(maxScale) } } : null) }
    : null;
  if (typeof given === "string" && hasPair(given))
    return <PairTxt text={given} size={size} style={style} numberOfLines={numberOfLines} {...cap} />;
  return (
    <Text numberOfLines={numberOfLines} {...cap} style={style}>
      {children}
    </Text>
  );
}
