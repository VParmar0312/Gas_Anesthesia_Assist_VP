import React, { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Text, View, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  createAnimatedComponent,
  cubicBezier,
  Easing,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { metrics, motionCurves, motionSprings, type MotionCurve, typeScale } from "../../constants/theme";
import { Pressable } from "../../features/Pressable";
import { SWIPE_THRESHOLD } from "../flow/model";
import { swipeTone } from "../flow/SwipeRow";
import { useTheme } from "../ui/theme";
import type { FoldProps, InkProps, MotionBy, MotionDraw, MotionEngine, MoverProps, SwipeProps } from "../ui/Motion";
import { useReducedMotion } from "../ui/useReducedMotion";

/**
 * C3.1 (T-C3.1): the motion engine on Reanimated 4 and the UI thread. Only a build made with GAS_MOTION_ENGINE=reanimated
 * holds this file: Metro then answers "./engine", asked for from this folder, with it (metro.config.js). It is the one
 * place in Gas that loads Reanimated or Worklets, and it is never loaded late: a native part that is missing throws while
 * index.tsx reads this file, which then installs no engine.
 *
 * Reduce Motion is answered here by Gas's own hook, so Reanimated is told not to answer it a second time.
 */
const AnimatedPressable = createAnimatedComponent(Pressable);
const curve = (name: MotionCurve) => {
  const [x1, y1, x2, y2] = motionCurves[name];
  return name === "linear" ? Easing.linear : Easing.bezier(x1, y1, x2, y2);
};
const NEVER = ReduceMotion.Never;

/** The style at a progress: components/ui/Motion.tsx drawnAt, on the UI thread. */
function lookAt(draw: MotionDraw, v: number): ViewStyle {
  "worklet";
  const at = (pair: readonly [number, number]) => {
    "worklet";
    return pair[0] + (pair[1] - pair[0]) * v;
  };
  const transform: object[] = [];
  if (draw.x) transform.push({ translateX: at(draw.x) });
  if (draw.y) transform.push({ translateY: at(draw.y) });
  if (draw.xPct) transform.push({ translateX: `${at(draw.xPct)}%` });
  if (draw.yPct) transform.push({ translateY: `${at(draw.yPct)}%` });
  if (draw.scale) transform.push({ scale: at(draw.scale) });
  return { ...(draw.opacity ? { opacity: at(draw.opacity) } : null), ...(transform.length ? { transform: transform as ViewStyle["transform"] } : null) };
}

function moved(to: number, by: MotionBy, arrived: () => void) {
  const done = (finished?: boolean) => {
    "worklet";
    if (finished) scheduleOnRN(arrived);
  };
  const move =
    "spring" in by
      ? withSpring(to, { ...motionSprings[by.spring], reduceMotion: NEVER }, done)
      : withTiming(to, { duration: by.ms, easing: curve(by.curve), reduceMotion: NEVER }, done);
  return by.delayMs ? withDelay(by.delayMs, move, NEVER) : move;
}

function Mover({ to, from = to, by, draw, onEnd, press, style, children, ...rest }: MoverProps) {
  const reduced = useReducedMotion();
  const value = useSharedValue(reduced ? to : from);
  const at = useRef<number | null>(null);
  const latest = useRef({ by, onEnd });
  useLayoutEffect(() => {
    latest.current = { by, onEnd };
  });
  useLayoutEffect(() => {
    const first = at.current === null;
    const was = at.current ?? from;
    at.current = to;
    if (was === to && !reduced) return;
    const end = () => {
      if (at.current === to) latest.current.onEnd?.();
    };
    if (reduced) {
      value.set(to);
      if (!first && was !== to) end();
      return;
    }
    value.set(moved(to, latest.current.by, end));
    // `from` is where it starts when mounted, and only then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, reduced, value]);
  const look = useAnimatedStyle(() => lookAt(draw, value.get()));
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

/** Reanimated's CSS transition: the colour eases, and at once with Reduce Motion. */
function Ink({ color, style, ...rest }: InkProps) {
  const reduced = useReducedMotion();
  return (
    <Animated.Text
      {...(rest as ComponentProps<typeof Animated.Text>)}
      style={[
        style,
        {
          color,
          transitionProperty: "color",
          transitionDuration: reduced ? 0 : metrics.motion.settleMs,
          transitionTimingFunction: cubicBezier(...motionCurves.enter),
        },
      ]}
    />
  );
}

/** From its old place and size to its new one: whatever opened, folded or left beside it. */
const FOLDED = LinearTransition.duration(metrics.motion.expandMs).easing(curve("move")).reduceMotion(NEVER);
function Fold(props: FoldProps) {
  const reduced = useReducedMotion();
  return <Animated.View {...props} layout={reduced ? undefined : FOLDED} />;
}

/** Points sideways before the row is taken from the scroll, and up or down before it is left to it (wantsSwipe). */
const TAKE = 12;
const LEAVE_TO_SCROLL = 10;
/** Points a second: a row let go faster than this springs back with the finger's speed (toss). */
const TOSS = 300;
function Swipe({ left, right, enabled = true, radius, children }: SwipeProps) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const can = { left: !!left, right: !!right };
  const act = (side: "left" | "right") => (side === "right" ? right : left)?.onAction();
  const pan = usePanGesture({
    enabled: enabled && (can.left || can.right),
    activeOffsetX: [can.left ? -TAKE : -10_000, can.right ? TAKE : 10_000],
    failOffsetY: [-LEAVE_TO_SCROLL, LEAVE_TO_SCROLL],
    onUpdate: (e) => {
      "worklet";
      const dx = e.translationX;
      x.set(dx > 0 ? (can.right ? dx : 0) : can.left ? dx : 0);
    },
    onDeactivate: (e) => {
      "worklet";
      const spring = Math.abs(e.velocityX) > TOSS ? motionSprings.toss : motionSprings.move;
      x.set(reduced ? 0 : withSpring(0, { ...spring, velocity: e.velocityX, reduceMotion: NEVER }));
      if (e.canceled) return;
      const side = e.translationX >= SWIPE_THRESHOLD && can.right ? "right" : e.translationX <= -SWIPE_THRESHOLD && can.left ? "left" : null;
      if (side) scheduleOnRN(act, side);
    },
  });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const fromLeft = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, x.get()) / SWIPE_THRESHOLD) }));
  const fromRight = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, -x.get()) / SWIPE_THRESHOLD) }));
  if (!enabled || (!left && !right)) return <>{children}</>;
  const panel = (side: "left" | "right") => {
    const action = side === "right" ? right : left;
    if (!action) return null;
    const tone = t.tones[swipeTone(action, side)];
    return (
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center", paddingHorizontal: 16 },
          { alignItems: side === "right" ? "flex-start" : "flex-end", backgroundColor: tone.fill, borderRadius: radius ?? 12 },
          side === "right" ? fromLeft : fromRight,
        ]}
      >
        <Text style={{ color: tone.ink, fontWeight: "600", fontSize: typeScale.callout.size }}>{action.label}</Text>
      </Animated.View>
    );
  };
  return (
    <View>
      {panel("right")}
      {panel("left")}
      {/* On the web the browser keeps the up and down scroll. */}
      <GestureDetector gesture={pan} touchAction="pan-y">
        <Animated.View style={[{ backgroundColor: t.surface, borderRadius: radius }, row]}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

/** Which engine a bundle holds (scripts/engine-check.js): each engine file has its own words, and a bundle holds one of them. */
export const ENGINE_MARK = "gas motion engine: reanimated";
export const engine: MotionEngine = { name: "reanimated", Mover, Ink, Fold, Swipe };
