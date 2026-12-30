import React, { type PropsWithChildren, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { radius, space } from "../constants/theme";
import { useTheme } from "../components/ui";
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
