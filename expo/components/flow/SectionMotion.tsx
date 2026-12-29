import React, { useEffect, useRef, useState, type PropsWithChildren, type RefObject } from "react";
import { Animated, Platform, type ViewStyle } from "react-native";
import { Icon } from "../ui/Icon";
import { easing } from "../ui/easing";
import { useMotionEngine } from "../ui/StaticScope";
import { useReducedMotion } from "../ui/useReducedMotion";
import { metrics } from "../../constants/theme";
import { assembleDelay } from "../../features/caseMotion";

/**
 * U2.4 (S-078, ops/design/MOTION-HAPTICS.md): the case sections' motion, on React Native's own Animated (B-06i keeps
 * Reanimated out of the bundle). Each piece explains a change and runs once; nothing loops. With Reduce Motion every
 * value is set at once, so the screen is in its final state on the first frame; the same with no engine (C3.1).
 */
const native = Platform.OS !== "web";

/** One chevron that turns 0 → 180 degrees as its section opens, instead of swapping an up and a down glyph. */
export function TurnChevron({ open, color }: { open: boolean; color: string }) {
  const still = useMotionEngine() === null;
  const reduced = useReducedMotion() || still;
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      turn.setValue(open ? 1 : 0);
      return;
    }
    Animated.timing(turn, {
      toValue: open ? 1 : 0,
      duration: metrics.motion.expandMs,
      easing: easing("move"),
      useNativeDriver: native,
    }).start();
  }, [open, reduced, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  return (
    <Animated.View accessible={false} style={{ transform: [{ rotate }] }}>
      <Icon name="chevron-down" color={color} />
    </Animated.View>
  );
}

/**
 * The rail's fill grows from where it was to `f`. The fill keeps its flex weight (S-050: never a percentage height);
 * only a vertical scale from the bottom edge moves, from the old fraction over the new one to 1, over fillMs. The
 * first show is drawn full, with no motion. `across` (C2.7): a level that fills from the left grows from its left edge.
 */
export function RailFill({ f, across = false, style }: { f: number; across?: boolean; style: ViewStyle }) {
  const still = useMotionEngine() === null;
  const reduced = useReducedMotion() || still;
  const [scale] = useState(() => new Animated.Value(1));
  const prev = useRef(f);
  useEffect(() => {
    const from = prev.current;
    prev.current = f;
    if (from === f) return;
    if (reduced || f <= 0) {
      scale.setValue(1);
      return;
    }
    scale.setValue(from / f);
    Animated.timing(scale, {
      toValue: 1,
      duration: metrics.motion.fillMs,
      easing: easing("enter"),
      useNativeDriver: native,
    }).start();
  }, [f, reduced, scale]);
  return (
    <Animated.View
      style={[style, across ? { transformOrigin: "left", transform: [{ scaleX: scale }] } : { transformOrigin: "bottom", transform: [{ scaleY: scale }] }]}
    />
  );
}

/**
 * C2.7 (T-C2.7): the float rides from its old place to the new one, with the level under it (RailFill's own time). The
 * layout puts it at `f` at once; only a translation moves, by the difference of the two over `room`, the points the level
 * can travel, which the tube reads from its own layout. The first show is drawn in place, with no motion.
 */
export function FloatTravel({ f, room, across, style, children }: PropsWithChildren<{ f: number; room: RefObject<number>; across: boolean; style: ViewStyle }>) {
  const still = useMotionEngine() === null;
  const reduced = useReducedMotion() || still;
  const [away] = useState(() => new Animated.Value(0));
  const prev = useRef(f);
  useEffect(() => {
    const moved = (f - prev.current) * room.current;
    prev.current = f;
    if (reduced || !moved) {
      away.setValue(0);
      return;
    }
    // Up the tube is a smaller y; along the bar is a larger x.
    away.setValue(across ? -moved : moved);
    Animated.timing(away, {
      toValue: 0,
      duration: metrics.motion.fillMs,
      easing: easing("enter"),
      useNativeDriver: native,
    }).start();
  }, [f, room, across, reduced, away]);
  return <Animated.View style={[style, { transform: [across ? { translateX: away } : { translateY: away }] }]}>{children}</Animated.View>;
}

/**
 * A case built from Capture assembles once: each section fades in after index × staggerMs. Off, the children are
 * drawn as they are, with no wrapper, so the page's layout is the same as before. On with Reduce Motion the wrapper
 * stays and is fully opaque at once: nothing fades.
 */
export function Assemble({ on, index, children }: PropsWithChildren<{ on: boolean; index: number }>) {
  const still = useMotionEngine() === null;
  const reduced = useReducedMotion() || still;
  const animate = on && !reduced;
  const [opacity] = useState(() => new Animated.Value(animate ? 0 : 1));
  useEffect(() => {
    if (!animate) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      delay: assembleDelay(index, metrics.motion.staggerMs),
      duration: metrics.motion.settleMs,
      easing: easing("enter"),
      useNativeDriver: native,
    }).start();
    // `on` is fixed for a mount (the case page reads it once), so this runs on the first show only.
  }, [animate, index, opacity]);
  if (!on) return <>{children}</>;
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
