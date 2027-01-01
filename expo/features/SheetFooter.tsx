import React, { type ComponentRef, createContext, type PropsWithChildren, type RefObject, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type ScrollView, StyleSheet, Text, View } from "react-native";
import { metrics, radius, space, typeScale } from "../constants/theme";
import { PressableScale, useGlove, useTheme } from "../components/ui";
import { Icon } from "../components/ui/Icon";
import { BAR_TEXT_MAX_SCALE } from "../components/ui/styles";
import { capAt, largeContent } from "../components/ui/Txt";
import { spot } from "../utils/tapGuard";
import { useSettled } from "./useSettled";

/** How long iOS takes to slide a drawn sheet up, about half a second, and a moment in which what it holds can be seen. */
const RISE_MS = 800;
const Risen = createContext(true);

/**
 * S-887: in the drawn sheet's modal, so it is new each time that slides up. "Case done" and "Log case" stand at one place: where nothing
 * is asked, a second tap as the sheet arrived logged a case that nobody had read. `slides`: false with Reduce Motion.
 */
export function Rising({ slides, children }: PropsWithChildren<{ slides: boolean }>) {
  const [risen, setRisen] = useState(!slides);
  useEffect(() => {
    if (risen) return;
    const timer = setTimeout(() => setRisen(true), RISE_MS);
    return () => clearTimeout(timer);
  }, [risen]);
  return <Risen.Provider value={risen}>{children}</Risen.Provider>;
}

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
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: theme.separator,
        backgroundColor: theme.bg,
      }}
    >
      <View pointerEvents={useContext(Risen) ? "auto" : "none"} style={{ gap: space.sm }}>
        {children}
      </View>
    </View>
  );
}

/**
 * S-887: at the sheet's end while its footer stands further down, out of sight. An entry can end just over the end of the screen,
 * and then nothing else says that the button is under it. It lies over the page, so that nothing moves as it goes. The button
 * comes up where it stood, so a second tap there does nothing. For BOUNCE_MS as it appears it
 * does nothing either, but it takes the touch: what lies under it, unseen, may be the Emergency switch.
 */
export function MoreBelow({ words, color, onPress }: { words: string; color: string; onPress: () => void }) {
  const theme = useTheme();
  const glove = useGlove();
  const settled = useSettled();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => {
        if (!settled) return;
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

/**
 * K1 (S-834): what covers a drawn sheet (the app switcher, the lock, Crisis over it) takes away all it draws, and it came back at its
 * top with the number typed out of view. It comes back where it was (`at`), unless it `asks`. It stands after the scroll view, never
 * in it: what is inside one is told of first, before the view itself is there to be scrolled.
 */
export function SamePlace({ scroll, at, asks }: { scroll: RefObject<ComponentRef<typeof ScrollView> | null>; at: RefObject<number>; asks: boolean }) {
  const [stays] = useState(asks);
  useLayoutEffect(() => {
    if (!stays && at.current > 0) scroll.current?.scrollTo({ y: at.current, animated: false });
  }, [scroll, at, stays]);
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

/** S-951: the bar at the top of a sheet that a finger pulls down, where and as large as iOS draws its own: 36 by 5, 5 pt from the top. */
export function SheetGrabber() {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      style={{
        position: "absolute",
        top: 5,
        alignSelf: "center",
        width: 36,
        height: 5,
        borderRadius: radius.pill,
        backgroundColor: theme.controlLine,
      }}
    />
  );
}
