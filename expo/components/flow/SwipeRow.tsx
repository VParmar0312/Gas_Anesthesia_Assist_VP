import { useState, type PropsWithChildren } from "react";
import { Animated, PanResponder, Text, View } from "react-native";
import { useTheme } from "../ui";
import { easing } from "../ui/easing";
import { useMotionEngine } from "../ui/StaticScope";
import { useReducedMotion } from "../ui/useReducedMotion";
import { SWIPE_THRESHOLD, swipeResult, wantsSwipe } from "./model";
import { typeScale } from "../../constants/theme";

type Action = { label: string; onAction: () => void; tone?: "teal" | "rose" };
/** The tone of a side's panel, for both engines (components/motion/engine.reanimated.tsx draws the same row). */
export const swipeTone = (a: Action, side: "left" | "right") => a.tone ?? (side === "left" ? "rose" : "teal");

/**
 * Y-11c / S-052: a row that runs one action when swiped far enough. Swiping right runs `right` (for example Edit);
 * swiping left runs `left` (for example Delete). Swipe is a shortcut only: every action must also be reachable by a
 * tap on the same screen (B-10), so the panels are hidden from VoiceOver and carry no buttons of their own.
 *
 * Built on React Native's own PanResponder and Animated, not Reanimated: B-06i keeps Reanimated and Worklets out of
 * the start-up bundle (about 1 MB of iOS bytecode), and importing ReanimatedSwipeable breaks every route that uses it.
 */
export function SwipeRow({
  left,
  right,
  enabled = true,
  radius,
  children,
}: PropsWithChildren<{
  left?: Action;
  right?: Action;
  enabled?: boolean;
  /** U4.1: the corner radius of the row inside (a case card's 22), so the row's backing follows its corners. */
  radius?: number;
}>) {
  const t = useTheme();
  const reduced = useReducedMotion();
  // C3.1: with no engine the row is the row alone.
  const engine = useMotionEngine();
  const [x] = useState(() => new Animated.Value(0));
  const has = { left: !!left, right: !!right };
  const settle = () =>
    Animated.timing(x, {
      toValue: 0,
      duration: reduced ? 0 : 160,
      easing: easing("move"),
      useNativeDriver: false,
    }).start();
  // Made on each render, so it always holds the current actions (rows re-render rarely, never during a drag).
  const pan = PanResponder.create({
    // Capture: take a clearly sideways drag from the checkbox inside; a vertical one stays a scroll.
    onMoveShouldSetPanResponderCapture: (_e, g) =>
      enabled && wantsSwipe(g.dx, g.dy, has),
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_e, g) =>
      x.setValue(g.dx > 0 ? (has.right ? g.dx : 0) : has.left ? g.dx : 0),
    onPanResponderRelease: (_e, g) => {
      const side = swipeResult(g.dx, has);
      settle();
      if (side === "right") right?.onAction();
      if (side === "left") left?.onAction();
    },
    onPanResponderTerminate: settle,
  });
  if (!engine || !enabled || (!left && !right)) return <>{children}</>;
  const panel = (a: Action, side: "left" | "right") => {
    const tone = t.tones[swipeTone(a, side)];
    // The right action's panel sits on the row's left edge and shows while the row moves right, and the reverse.
    const opacity = x.interpolate({
      inputRange:
        side === "right" ? [0, 1, SWIPE_THRESHOLD] : [-SWIPE_THRESHOLD, -1, 0],
      outputRange: side === "right" ? [0, 0.6, 1] : [1, 0.6, 0],
      extrapolate: "clamp",
    });
    return (
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          opacity,
          justifyContent: "center",
          alignItems: side === "right" ? "flex-start" : "flex-end",
          paddingHorizontal: 16,
          backgroundColor: tone.fill,
          borderRadius: radius ?? 12,
        }}
      >
        <Text style={{ color: tone.ink, fontWeight: "600", fontSize: typeScale.callout.size }}>
          {a.label}
        </Text>
      </Animated.View>
    );
  };
  return (
    <View>
      {right ? panel(right, "right") : null}
      {left ? panel(left, "left") : null}
      <Animated.View
        {...pan.panHandlers}
        style={{ transform: [{ translateX: x }], backgroundColor: t.surface, borderRadius: radius }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
