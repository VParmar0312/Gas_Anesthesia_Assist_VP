import React, { useLayoutEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";
import { motionCurves, motionSprings } from "../../constants/theme";
import { Pressable } from "../../features/Pressable";
import { SwipeRow } from "../flow/SwipeRow";
import type { FoldProps, InkProps, MotionBy, MotionDraw, MotionEngine, MoverProps } from "../ui/Motion";
import { useReducedMotion } from "../ui/useReducedMotion";

/**
 * C3.1 (T-C3.1): the motion engine on React Native's own Animated, the default (GAS_MOTION_ENGINE unset or legacy). Metro
 * takes engine.reanimated.tsx in its place when the build asks for it (metro.config.js), so no bundle holds both.
 */
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const run = (value: Animated.Value, to: number, by: MotionBy, native: boolean) => {
  const how = { toValue: to, delay: by.delayMs ?? 0, useNativeDriver: native };
  if ("spring" in by) return Animated.spring(value, { ...how, ...motionSprings[by.spring] });
  const [x1, y1, x2, y2] = motionCurves[by.curve];
  return Animated.timing(value, { ...how, duration: by.ms, easing: by.curve === "linear" ? Easing.linear : Easing.bezier(x1, y1, x2, y2) });
};

/** The draw as styles on the value. An interpolation goes on in a straight line past 0 and 1, as a spring does. */
function drawn(v: Animated.Value, draw: MotionDraw) {
  const at = (pair: readonly [number, number], unit = "") =>
    unit
      ? v.interpolate({ inputRange: [0, 1], outputRange: pair.map((n) => `${n}${unit}`) })
      : v.interpolate({ inputRange: [0, 1], outputRange: [...pair] });
  const transform: object[] = [];
  if (draw.x) transform.push({ translateX: at(draw.x) });
  if (draw.y) transform.push({ translateY: at(draw.y) });
  if (draw.xPct) transform.push({ translateX: at(draw.xPct, "%") });
  if (draw.yPct) transform.push({ translateY: at(draw.yPct, "%") });
  if (draw.scale) transform.push({ scale: at(draw.scale) });
  return { ...(draw.opacity ? { opacity: at(draw.opacity) } : null), ...(transform.length ? { transform: transform as never } : null) };
}

function Mover({ to, from = to, by, draw, onEnd, press, style, children, ...rest }: MoverProps) {
  const reduced = useReducedMotion();
  const [value] = useState(() => new Animated.Value(reduced ? to : from));
  const at = useRef<number | null>(null);
  const latest = useRef({ by, onEnd });
  // One value has one driver for its life. A move in percent is measured by the layout, so it is drawn from JavaScript.
  const [native] = useState(() => Platform.OS !== "web" && !draw.xPct && !draw.yPct);
  useLayoutEffect(() => {
    latest.current = { by, onEnd };
  });
  useLayoutEffect(() => {
    const first = at.current === null;
    const was = at.current ?? from;
    at.current = to;
    if (was === to && !reduced) return;
    const end = () => latest.current.onEnd?.();
    if (reduced) {
      value.stopAnimation();
      value.setValue(to);
      if (!first && was !== to) end();
      return;
    }
    run(value, to, latest.current.by, native).start((r) => {
      // A run that another took over is not the end.
      if (r?.finished !== false && at.current === to) end();
    });
    // `from` is where it starts when mounted, and only then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduced, value, native]);
  useLayoutEffect(() => () => value.stopAnimation(), [value]);
  const look = drawn(value, draw);
  if (press)
    return (
      <AnimatedPressable {...press} style={[style, look]}>
        {children}
      </AnimatedPressable>
    );
  return (
    <Animated.View {...rest} style={[style, look]}>
      {children}
    </Animated.View>
  );
}

/** React Native's Animated cannot turn a colour on the native thread, so the ink changes at once. */
const Ink = ({ color, style, ...rest }: InkProps) => <Text {...rest} style={[style, { color }]} />;
/** Nor can it move a layout: the page is cut to its new places, and the body fades in (MotionFold). */
const Fold = (props: FoldProps) => <View {...props} />;

/** Which engine a bundle holds (scripts/engine-check.js): each engine file has its own words, and a bundle holds one of them. */
export const ENGINE_MARK = "gas motion engine: legacy";
export const engine: MotionEngine = { name: "legacy", Mover, Ink, Fold, Swipe: SwipeRow };
