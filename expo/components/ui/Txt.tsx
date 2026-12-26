import React, { useContext } from "react";
import { Platform, Text, type TextProps, type TextStyle, useWindowDimensions } from "react-native";
import { NavigationRouteContext } from "expo-router/react-navigation";
import { AX1, boldWeight, lineFor, roleCap, roleStyle, textRoles, type TextRole, TypeSize } from "../../constants/theme";
import { isCrisisScreen } from "../../content/routes";
import { screenTitleFitCap } from "../../content/toolLive";
import { usePageWidth } from "./usePageWidth";
import { useTheme } from "./theme";
import { useNumeralFace } from "./NumeralFace";
import { BAR_TEXT_MAX_SCALE } from "./styles";
import { hasDose, hasPair, keepSigns, openDoses, openSpaces, spokenIfOpened, wholeUnit, type DigitWeight, type DoseRoom } from "../../utils/highlight";
import { useBoldText } from "./useBoldText";
import { useMeasuredRoom } from "./useMeasuredRoom";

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
export const capAt = (scale: number | undefined): Pick<TextProps, "maxFontSizeMultiplier"> =>
  scale === undefined
    ? {}
    : ({ maxFontSizeMultiplier: scale, ...(Platform.OS === "web" ? { dataSet: { fscap: String(scale) } } : null) } as object);

/**
 * C1.3 (craft program §7, C1.3 "Large Content Viewer on every capped text"): a text with a fixed Dynamic Type cap is
 * shown large on a long press when Larger Text is at an accessibility size, as the bar's buttons are (Button.tsx):
 * the two iOS props, with the text as the viewer's title. Spread on the capped Text, or on its control when the text
 * is a control's label. Nothing on the web or Android. A title drawn at its word-fit size (titleFitCap, never under
 * the first accessibility size) and a selectable value (its long press is Copy) take none: tests/type-rhythm.test.ts
 * lists every capped site without one, with the reason.
 */
export const largeContent = (
  title: string,
): Pick<TextProps, "accessibilityShowsLargeContentViewer" | "accessibilityLargeContentTitle"> =>
  Platform.OS === "ios" ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title } : {};

/**
 * C1.3 (S-131): a screen title's cap at accessibility sizes, where a title is 17 pt with no cap (GAS2-U16-1 (a)): the
 * scale at which its longest word still fits the page less its 20 pt sides, never under the first accessibility size
 * (screenTitleFitCap: the measured glyph widths of the title's face, so a title is under body size only when its
 * longest word does not fit at body size; with Bold Text on, the wide estimate a case card's title takes).
 * "Components" at the largest size on an iPhone SE drew "Component / s". Below AX1 nothing: the role's own cap holds.
 * Spread after the role's props, as Heading does. `tracking`: the title's own letter spacing, when it has one.
 */
export function useTitleFit(title: string, tracking = 0): TextProps {
  const { fontScale } = useWindowDimensions();
  const width = usePageWidth();
  const boldText = useBoldText();
  return capAt(fontScale >= AX1 ? screenTitleFitCap(title, width - 40, textRoles.cardTitle.fontSize, boldText, tracking) : undefined);
}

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
 * check mark and its gap 68). `unitSize` is the unit's drawn size, the running text's 16 unless given. S-830:
 * `numberWeight` is the weight the number is drawn in (the numeral role's 600 unless given), and the room carries the
 * phone's Bold Text setting, so the estimate takes the digit width measured for them (utils/highlight.ts DIGIT_EM).
 * Every dose is drawn in the system face, so the room names no face. On a crisis screen (useOnCrisisScreen, the
 * screen's own route) the room is `earlier`: its widths are the estimate before S-830 and it reads no width back, so a
 * crisis dose leaves its unit where it did before this unit at every text size (utils/highlight.ts EARLIER_EM). Both
 * crisis stacks build every room here: the v1.0.0 page calls it itself, the 2.0 steps through Highlighted.
 */
export function useDoseRoom(numberSize: number, unitSize = 16, numberWeight: DigitWeight = "600"): DoseRoom {
  const { fontScale } = useWindowDimensions();
  const boldText = useBoldText();
  const earlier = useOnCrisisScreen();
  const room: DoseRoom = { line: usePageWidth() - 140, numberSize, unitSize, scale: fontScale, numberWeight, boldText };
  return earlier ? { ...room, earlier } : room;
}

/** S-503: a dose's unit as drawn. The web never breaks after a slash, and its scripts read the text as written. */
export const drawnUnit = (unit: string, value?: string, room?: DoseRoom) =>
  openSpaces(Platform.OS === "web" ? unit : wholeUnit(unit, value, room));

/**
 * C1.3: the weight `bold` draws on this screen: 600, and the 700 it was on a crisis screen (constants/theme.ts
 * boldWeight). Read from the screen's own route, a context: no subscription, and undefined outside a screen.
 */
export function useBoldWeight(): "600" | "700" {
  return boldWeight(isCrisisScreen(useContext(NavigationRouteContext)?.name));
}

/**
 * C1.3: whether this text is on a crisis screen (content/routes.ts isCrisisScreen, from the screen's own route). There
 * a plain line is drawn as before this unit: only a ratio or a range is held, and no width is read back.
 */
export function useOnCrisisScreen(): boolean {
  return isCrisisScreen(useContext(NavigationRouteContext)?.name);
}

/**
 * <Txt role>: the role's style and cap props at the current text size. The role never becomes the ARIA role.
 * C1.4: a role takes what a plain size takes. `numberOfLines` cuts the line. `maxScale` is the line's own cap and wins
 * over the role's (capAt, spread after the role's props), with the Large Content Viewer; on the web the line is then
 * marked with its cap alone, as a plain size's capped line is, so the text-size emulation takes the line's cap. A
 * string with a ratio, a range or a number and its unit is drawn by PairTxt in the role's size and weight, so the two
 * stay together at the largest text sizes; when it is capped (by the role or the line) it keeps the Large Content Viewer. On a crisis screen (`crisis`) it is as a plain size is there: only a ratio
 * or a range takes that path, and no width is read back.
 */
function RoleTxt({
  children,
  text,
  role,
  color,
  bold = false,
  numberOfLines,
  maxScale,
  crisis,
}: {
  children: React.ReactNode;
  /** The children as given, before keepSigns, when they are one string. */
  text: string | undefined;
  role: TextRole;
  color: string;
  bold?: boolean;
  numberOfLines?: number;
  maxScale?: number;
  crisis: boolean;
}) {
  const style = useRoleStyle(role);
  const capProps = useRoleProps(role);
  // C1.3: a numeral role takes the screen's numeral face (NumeralFace: rounded on five screens, iOS only).
  const face = useNumeralFace();
  const heavy = useBoldWeight();
  // C1.3: a role with a cap at this text size (a label, the hero numeral) is read through the Large Content Viewer.
  const viewer = capProps.maxFontSizeMultiplier !== undefined && typeof children === "string" ? largeContent(children) : null;
  const own = maxScale ? capAt(maxScale) : null;
  const ownViewer = maxScale && text !== undefined ? largeContent(text) : null;
  // A capped line with a number and its unit is read large too (the role's cap or the line's own), titled as written.
  const pairViewer = text !== undefined && (capProps.maxFontSizeMultiplier !== undefined || maxScale) ? largeContent(text) : null;
  const numeral = role.startsWith("numeral");
  if (text !== undefined && (hasPair(text) || (!crisis && hasDose(text))))
    return (
      <PairTxt
        {...capProps}
        {...own}
        {...pairViewer}
        text={text}
        size={style.fontSize ?? textRoles[role].fontSize}
        style={{ ...style, color, ...(bold ? { fontWeight: heavy } : null), ...(numeral ? face : null) }}
        weight={bold ? heavy : textRoles[role].fontWeight}
        still={crisis}
        numberOfLines={numberOfLines}
      />
    );
  return (
    <Text {...capProps} style={[style, { color }, bold ? { fontWeight: heavy } : null, role.startsWith("numeral") ? face : null]} {...viewer} numberOfLines={numberOfLines} {...own} {...ownViewer}>
      {children}
    </Text>
  );
}

/**
 * S-340: a plain line with a ratio or a range ("2026;51:1233–1261" in a source line), which at the largest text sizes
 * opens only at its colon or dash (openDoses). On the phone it is spoken as written. C1.3: a line with a number and its
 * unit ("Cefazolin 2 g IV") is drawn here too, off a crisis screen. Of the plain lines only these read the font scale.
 * Their width is read back at those sizes, so a number leaves its unit only when the two are too long for its own
 * column. S-830: the line is measured in the weight it is drawn in (numbers, ratios, ranges and units alike).
 * `still` (a crisis screen): the room is the page's, in the weights it had before this unit, and no width is read.
 */
function PairTxt({
  text,
  size,
  style,
  weight,
  still,
  ...more
}: { text: string; size: number; style: TextStyle; weight: DigitWeight; still: boolean } & Omit<TextProps, "style">) {
  const page = useDoseRoom(size, size, still ? undefined : weight);
  const [room, onLayout] = useMeasuredRoom(still ? page : { ...page, textWeight: weight }, still);
  return (
    <Text
      {...more}
      onLayout={onLayout}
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
  /**
   * S-517: a Dynamic Type cap, so that a line breaks only between words (content/toolLive.ts wordFitCap). C1.4: with a
   * `role` it wins over the role's own cap.
   */
  maxScale?: number;
}) {
  const t = useTheme();
  const heavy = useBoldWeight();
  const crisis = useOnCrisisScreen();
  const color = muted ? t.muted : t.text;
  // S-335: a line never ends in "≥" with its number on the next one; the words are unchanged.
  const children = typeof given === "string" ? keepSigns(given) : given;
  // A role reads the font scale, and so does a line with a ratio, a range or a dose (PairTxt, below); every other plain
  // <Txt> takes no window subscription.
  if (role)
    return (
      <RoleTxt
        role={role}
        color={color}
        bold={bold}
        text={typeof given === "string" ? given : undefined}
        numberOfLines={numberOfLines}
        maxScale={maxScale}
        crisis={crisis}
      >
        {children}
      </RoleTxt>
    );
  const weight = bold ? heavy : "400";
  const style: TextStyle = { color, fontSize: size, lineHeight: lineFor(size), fontWeight: weight };
  const cap: Pick<TextProps, "maxFontSizeMultiplier"> | null = maxScale
    ? { maxFontSizeMultiplier: maxScale, ...(Platform.OS === "web" ? { dataSet: { fscap: String(maxScale) } } : null) }
    : null;
  // C1.3: a line with its own cap is read through the Large Content Viewer, titled as written. S-861: so is one with a
  // ratio, a range or a dose, which PairTxt draws (on the phone it keeps its own spoken label beside the viewer's title).
  const viewer = maxScale && typeof given === "string" ? largeContent(given) : null;
  // C1.3: so does a line with a number and its unit ("Cefazolin 2 g IV"), held together at the largest text sizes.
  // Not on a crisis screen: there only a line with a ratio or a range takes this path, as before this unit.
  if (typeof given === "string" && (hasPair(given) || (!crisis && hasDose(given))))
    return <PairTxt text={given} size={size} style={style} weight={weight} still={crisis} numberOfLines={numberOfLines} {...cap} {...viewer} />;
  return (
    <Text numberOfLines={numberOfLines} {...cap} {...viewer} style={style}>
      {children}
    </Text>
  );
}
