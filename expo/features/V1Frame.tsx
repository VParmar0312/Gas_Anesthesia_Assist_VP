/**
 * S-009 (packet 009, 04-DESIGN-SYSTEM §3): the layout frame for the App Store v1 tool screens. The screen title sits in
 * the page in the screenTitle role, as on every Gas 2.0 page, and the 44 pt bar above shows it only once the title has
 * scrolled away ("title on scroll"). Chrome only: nothing on the v1 screens' content changes (D-12).
 */
import React, { useCallback, useEffect, useRef } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, Text, type TextProps } from "react-native";
import { useNavigation } from "expo-router";
import { useTheme } from "../components/ui/theme";
import { useRoleProps, useRoleStyle, useTitleFit } from "../components/ui/Txt";
import { keepSigns } from "../utils/highlight";
import { useTitleBottom, useTitleLayout, useTitleMoved, useTitleOver } from "./titleBottom";
import { fromRest } from "../utils/barOffset";

/**
 * S-335: the v1 screens' Text. A comparison sign holds to its number ("< 50 kg"), so no line ends in the sign alone.
 * Only the drawn space after the sign changes; the stored v1 words do not (D-12).
 */
export function V1Text({ children, ...props }: TextProps) {
  return <Text {...props}>{React.Children.map(children, (c) => (typeof c === "string" ? keepSigns(c) : c))}</Text>;
}

/**
 * The bar takes the title past this many points only until the title's own place is known. C2.5 (S-122): from its first
 * layout on, the title reports where its last line ends (features/titleBottom.ts) and the bar waits for that: with 40
 * alone, a title on four lines stood in the bar while its later lines were still on the page.
 */
export const TITLE_SCROLL_Y = 40;

export function V1Title({ title }: { title: string }) {
  const t = useTheme();
  // U1.6 (S-013): the screenTitle role at the phone's text size; at AX1 and up the cardTitle size with no cap
  // (GAS2-U16-1 (a)). U1.6c: no line cap, so a long title wraps at large text sizes instead of ending in an ellipsis.
  const style = useRoleStyle("screenTitle");
  const capProps = useRoleProps("screenTitle");
  // C1.3 (S-131): from AX1 a title whose longest word is wider than the page is drawn a little smaller, never split.
  const fit = useTitleFit(title);
  const onLayout = useTitleLayout();
  return (
    <Text onLayout={onLayout} accessibilityRole="header" {...capProps} style={{ ...style, color: t.text, marginBottom: 12 }} {...fit}>
      {title}
    </Text>
  );
}

/**
 * onScroll for the screen's ScrollView: puts the title into the bar once the in-page title has scrolled away, and takes
 * it out again if the title grows back into view while the page stands still (a larger text size).
 */
export function useTitleOnScroll(title: string) {
  const navigation = useNavigation();
  const shown = useRef(false);
  // C2.5: from the page's rest, as each scroll event found it: 0 until the first. iOS need not send one for a page at rest,
  // whose offset under a clear bar is minus the bar's height; the title stood in the bar over the one on the page.
  const scrolled = useRef(0);
  const bottom = useTitleBottom();
  const over = useTitleOver();
  const settle = useCallback(() => {
    const show = scrolled.current > (bottom() ?? TITLE_SCROLL_Y);
    // Only on crossing the line, so scrolling does not re-render the header on every frame.
    if (show === shown.current) return;
    shown.current = show;
    navigation.setOptions({ headerTitle: show ? title : "" });
  }, [bottom, navigation, title]);
  useTitleMoved(settle);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrolled.current = fromRest(e.nativeEvent.contentOffset.y, over());
      settle();
    },
    [over, settle],
  );
  // S-418: a page put in this one's place in the same tab starts at its top, so this title must not stay in the bar.
  useEffect(
    () => () => {
      if (!shown.current) return;
      shown.current = false;
      navigation.setOptions({ headerTitle: "" });
    },
    [navigation, title],
  );
  return { onScroll, scrollEventThrottle: 32 };
}
