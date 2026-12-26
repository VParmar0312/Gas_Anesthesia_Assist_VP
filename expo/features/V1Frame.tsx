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

/**
 * S-335: the v1 screens' Text. A comparison sign holds to its number ("< 50 kg"), so no line ends in the sign alone.
 * Only the drawn space after the sign changes; the stored v1 words do not (D-12).
 */
export function V1Text({ children, ...props }: TextProps) {
  return <Text {...props}>{React.Children.map(children, (c) => (typeof c === "string" ? keepSigns(c) : c))}</Text>;
}

/**
 * Scrolled past this many points, the in-page title is gone under the bar (16 pt top padding + 34 pt line). U1.6c: a
 * title that wraps at a large text size is taller, so its later lines can still be on screen when the bar title appears;
 * the bar title is never late, only early, and it still appears once the whole title has scrolled away.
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
  return (
    <Text accessibilityRole="header" {...capProps} style={{ ...style, color: t.text, marginBottom: 12 }} {...fit}>
      {title}
    </Text>
  );
}

/** onScroll for the screen's ScrollView: puts the title into the bar once the in-page title has scrolled away. */
export function useTitleOnScroll(title: string) {
  const navigation = useNavigation();
  const shown = useRef(false);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const show = e.nativeEvent.contentOffset.y > TITLE_SCROLL_Y;
      // Only on crossing the line, so scrolling does not re-render the header on every frame.
      if (show === shown.current) return;
      shown.current = show;
      navigation.setOptions({ headerTitle: show ? title : "" });
    },
    [navigation, title],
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
