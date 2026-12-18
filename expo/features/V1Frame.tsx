/**
 * S-009 (packet 009, 04-DESIGN-SYSTEM §3): the layout frame for the App Store v1 tool screens. The screen title sits in
 * the page in the screenTitle role, as on every Gas 2.0 page, and the 44 pt bar above shows it only once the title has
 * scrolled away ("title on scroll"). Chrome only: nothing on the v1 screens' content changes (D-12).
 */
import React, { useCallback, useRef } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, Text } from "react-native";
import { useNavigation } from "expo-router";
import { useTheme } from "../components/ui/theme";
import { textRoles } from "../constants/theme";

/** Scrolled past this many points, the in-page title is gone under the bar (16 pt top padding + 34 pt line). */
export const TITLE_SCROLL_Y = 40;

export function V1Title({ title }: { title: string }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      style={{ ...textRoles.screenTitle, color: t.text, marginBottom: 12 }}
    >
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
  return { onScroll, scrollEventThrottle: 32 };
}
