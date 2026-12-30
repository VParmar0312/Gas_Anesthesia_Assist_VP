import React, { type PropsWithChildren, useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { metrics, radius, space, typeScale } from "../constants/theme";
import { PressableScale, useGlove, useTheme } from "../components/ui";
import { Icon } from "../components/ui/Icon";
import { BAR_TEXT_MAX_SCALE } from "../components/ui/styles";
import { capAt, largeContent } from "../components/ui/Txt";
import { spot } from "../utils/tapGuard";
import { useSettled } from "./useSettled";

/**
 * T-C3.6a (S-887): the sheet's footer (features/CaseEditorSheet.tsx). Its own component, so it is new each time it appears: with
 * the entry after the last question, or in its other place. For BOUNCE_MS then it takes no press, as what it logs cannot be
 * seen yet (the entry rises for 240 ms), and the tap that brought it may have a second one. `height`: told how tall it is.
 */
export function SheetFooter({ atOnce, height, children }: PropsWithChildren<{ atOnce: boolean; height: (h: number) => void }>) {
  const theme = useTheme();
  const settled = useSettled(atOnce);
  return (
    <View
      pointerEvents={settled ? "auto" : "none"}
      onLayout={({ nativeEvent: { layout } }) => height(layout.height)}
      style={{
        gap: space.sm,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: theme.separator,
        backgroundColor: theme.bg,
      }}
    >
      {children}
    </View>
  );
}

/**
 * S-887: at the sheet's end while its footer stands further down, out of sight. An entry can end just over the end of the screen,
 * and then nothing else says that the button is under it. It lies over the page, so that nothing moves as it goes. The button
 * comes up where it stood, so a second tap there does nothing. Like the footer it takes no press for BOUNCE_MS as it appears.
 */
export function MoreBelow({ words, color, onPress }: { words: string; color: string; onPress: () => void }) {
  const theme = useTheme();
  const glove = useGlove();
  const settled = useSettled();
  return (
    <PressableScale
      accessibilityRole="button"
      pointerEvents={settled ? "auto" : "none"}
      onPress={() => {
        spot.changed();
        onPress();
      }}
      {...largeContent(words)}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        minHeight: glove ? metrics.gloveTarget : 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: space.xs,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: theme.separator,
        backgroundColor: theme.bg,
      }}
    >
      <Text {...capAt(BAR_TEXT_MAX_SCALE)} style={{ fontSize: typeScale.body.size, lineHeight: typeScale.body.line, color }}>
        {words}
      </Text>
      <Icon name="chevron-down" color={color} />
    </PressableScale>
  );
}

/** T-C3.6a: tells the owner that a native sheet is on the screen, again after the lock, which takes all of it away. */
export function SheetShown({ tell }: { tell?: () => void }) {
  const first = useRef(tell);
  useEffect(() => first.current?.(), []);
  return null;
}

/** T-C3.6a: the edge of the drawn sheet in the dark, over it, so that nothing in the sheet stands elsewhere than in the light. */
export function SheetEdge() {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      style={{
        ...StyleSheet.absoluteFill,
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: theme.separator,
        borderTopLeftRadius: radius.card,
        borderTopRightRadius: radius.card,
      }}
    />
  );
}
