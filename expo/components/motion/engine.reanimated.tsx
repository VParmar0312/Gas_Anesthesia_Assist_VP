import React, { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from "react";
import { View, type ViewStyle } from "react-native";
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
import { metrics, motionCurves, motionSprings, type MotionCurve } from "../../constants/theme";
import { SWIPE_THRESHOLD } from "../flow/model";
import { SwipePanel, useSwipeRow } from "../flow/SwipeRow";
import { RETURN_MS, type SwipeSide } from "../flow/swipeTurn";
import { Dragged, Pressable } from "../ui/Pressable";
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
/** The same after a wait that is `still` of the whole time: one timing, so no frame is lost between the two (S-888, 44). */
const curveAfter = (name: MotionCurve, still: number) => {
  const [x1, y1, x2, y2] = motionCurves[name];
  const then = name === "linear" ? Easing.linear : Easing.bezierFn(x1, y1, x2, y2);
  return (u: number) => {
    "worklet";
    return u <= still ? 0 : then((u - still) / (1 - still));
  };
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
  const wait = by.delayMs ?? 0;
  if ("spring" in by) {
    const move = withSpring(to, { ...motionSprings[by.spring], reduceMotion: NEVER }, done);
    return wait ? withDelay(wait, move, NEVER) : move;
  }
  return withTiming(to, { duration: wait + by.ms, easing: wait ? curveAfter(by.curve, wait / (wait + by.ms)) : curve(by.curve), reduceMotion: NEVER }, done);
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

/**
 * Points sideways before the row is taken from the scroll, and up or down before it is left to it. By wantsSwipe's two to one it
 * would be 6, but this is asked once, and first, of a flick whose first step is 25 pt: 6 lost one that dips by a quarter.
 */
const TAKE = 12;
const LEAVE_TO_SCROLL = 7;
/** Points a second: a row let go faster than this springs back with the finger's speed (toss). */
const TOSS = 300;
/** Made here, as the UI thread cannot make it. */
const OUT = curve("exit");
const { exitMs } = metrics.motion;
/** components/flow/model.ts swipeResult on the UI thread, which cannot call it; tests/swipe-c35.test.ts compares the two. */
export function sideAt(dx: number, can: { left: boolean; right: boolean }): SwipeSide | null {
  "worklet";
  if (dx >= SWIPE_THRESHOLD && can.right) return "right";
  if (dx <= -SWIPE_THRESHOLD && can.left) return "left";
  return null;
}
/**
 * The row on gesture-handler's pan (components/flow/SwipeRow.tsx holds the panel and useSwipeRow the rules). It moves on the UI
 * thread; whether an action runs is asked of `turn` on React's, which may have stopped the drag since. One tree whether the row
 * can be swiped or not (S-115), and the gesture is never turned off while a finger is on it: `open` and `live` refuse instead,
 * and its own `enabled` follows once the finger is gone.
 */
function Swipe({ children, ...props }: SwipeProps) {
  const { left, right, radius } = props;
  const t = useTheme();
  const reduced = useReducedMotion();
  const { turn, on, letGo } = useSwipeRow(props);
  const x = useSharedValue(0);
  /** A drag may begin on the UI thread; the one there still counts; what the panel was last told; the row's own width. */
  const open = useSharedValue(on);
  const live = useSharedValue(false);
  const told = useSharedValue("");
  const width = useSharedValue(0);
  const out = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [held, setHeld] = useState(false);
  const taken = useRef(0);
  const drag = useMemo(() => ({ held, taken }), [held]);
  const canLeft = !!left;
  const canRight = !!right;
  const listens = on || held;

  const pan = useMemo(() => {
    const can = { left: canLeft, right: canRight };
    const atRest = () => turn.rest();
    /** At once, with no motion. From React's thread. */
    const rest = () => {
      clearTimeout(out.current);
      live.set(false);
      x.set(0);
      turn.rest();
    };
    const back = (velocity: number) => {
      "worklet";
      if (reduced) {
        x.set(0);
        scheduleOnRN(atRest);
        return;
      }
      const spring = Math.abs(velocity) > TOSS ? motionSprings.toss : motionSprings.move;
      x.set(
        withSpring(0, { ...spring, velocity, reduceMotion: NEVER }, (finished) => {
          "worklet";
          if (finished) scheduleOnRN(atRest);
        }),
      );
    };
    const begun = () => {
      taken.current++; // First, and not by a draw: the press under the finger is over.
      clearTimeout(out.current);
      setHeld(true);
      turn.begin(rest);
    };
    const show = (side: SwipeSide | null, armed: boolean) => turn.show(side, armed);
    const cancel = () => turn.cancel();
    const act = (side: SwipeSide, atX: number, atY: number) => {
      letGo(side, atX, atY);
      if (!turn.act(side)) return rest();
      // Its line is about to go, so the row went on out. Its line still there: it comes back.
      if (side === "left" && !reduced) out.current = setTimeout(() => back(0), RETURN_MS);
    };
    const drop = (velocity: number) => {
      "worklet";
      live.set(false);
      scheduleOnRN(cancel);
      back(velocity);
    };
    const over = () => setHeld(false);
    return {
      rest,
      gesture: {
        enabled: listens,
        // The web: the browser keeps the up and down scroll. Said here, as the detector's own is lost with each new config.
        touchAction: "pan-y" as const,
        activeOffsetX: [canLeft ? -TAKE : -10_000, canRight ? TAKE : 10_000] as [number, number],
        failOffsetY: [-LEAVE_TO_SCROLL, LEAVE_TO_SCROLL] as [number, number],
        onActivate: (e: { numberOfPointers: number }) => {
          "worklet";
          if (!open.get() || e.numberOfPointers > 1) return;
          live.set(true);
          told.set("");
          scheduleOnRN(begun);
        },
        // A second finger: this drag is over, wherever the first one goes.
        onTouchesDown: (e: { numberOfTouches: number }) => {
          "worklet";
          if (live.get() && e.numberOfTouches > 1) drop(0);
        },
        onUpdate: (e: { translationX: number; numberOfPointers: number }) => {
          "worklet";
          if (!live.get()) return;
          if (e.numberOfPointers > 1) return drop(0);
          const side = e.translationX > 0 ? "right" : "left";
          const dx = can[side] ? e.translationX : 0;
          x.set(dx);
          const armed = sideAt(dx, can) !== null;
          const say = dx ? `${side} ${armed}` : "";
          if (say === told.get()) return;
          told.set(say);
          scheduleOnRN(show, dx ? side : null, armed);
        },
        onDeactivate: (e: { translationX: number; velocityX: number; absoluteX: number; absoluteY: number; canceled: boolean }) => {
          "worklet";
          if (!live.get()) return;
          const side = e.canceled ? null : sideAt(e.translationX, can);
          if (!side) return drop(e.velocityX);
          live.set(false);
          if (side === "left" && !reduced) x.set(withTiming(-width.get(), { duration: exitMs, easing: OUT, reduceMotion: NEVER }));
          else back(e.velocityX);
          scheduleOnRN(act, side, e.absoluteX, e.absoluteY);
        },
        onFinalize: () => {
          "worklet";
          scheduleOnRN(over);
        },
      },
    };
  }, [canLeft, canRight, listens, reduced, turn, letGo, x, open, live, told, width]);

  useLayoutEffect(() => {
    open.set(on);
    if (!on) pan.rest();
    // `rest` is the same for every config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, open]);
  useLayoutEffect(() => () => clearTimeout(out.current), []);
  const gesture = usePanGesture(pan.gesture);
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View onLayout={(e) => width.set(e.nativeEvent.layout.width)}>
      <SwipePanel turn={turn} left={left} right={right} radius={radius} />
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ backgroundColor: on ? t.surface : undefined, borderRadius: radius }, row]}>
          <Dragged.Provider value={drag}>{children}</Dragged.Provider>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

/** Which engine a bundle holds (scripts/engine-check.js): each engine file has its own words, and a bundle holds one of them. */
export const ENGINE_MARK = "gas motion engine: reanimated";
export const engine: MotionEngine = { name: "reanimated", Mover, Ink, Fold, Swipe };
