import React, { useEffect, useState, type PropsWithChildren } from "react";
import { Animated, Platform, View, type ViewStyle } from "react-native";
import { Icon } from "../ui/Icon";
import { MotionLevel } from "../ui/Motion";
import { easing } from "../ui/easing";
import { useMotionEngine } from "../ui/StaticScope";
import { useReducedMotion } from "../ui/useReducedMotion";
import { metrics, tube } from "../../constants/theme";

/**
 * U2.4 (S-078, ops/design/MOTION-HAPTICS.md): the case sections' motion: the chevron on React Native's own Animated, the tube's
 * level and float by the kit's Level (C3.7), on whichever engine the build has. Each piece explains a change and runs once; nothing loops. With Reduce Motion every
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

/** Half the float: the fill's level is the float's middle, so the float stands whole inside the tube at 0 and at 1. */
export const INSET = tube.float / 2;

/**
 * The level of a tube, `f` of the way up, or `across` of the way from the left. It is as long as the tube at every level and
 * slides out of it, cut to the tube's round ends; `style` is its ink and the corners of its leading edge. Nothing here has a
 * size that follows the level, so there is no percentage height either (S-050). With nothing done there is no ink at all.
 */
export function RailFill({ f, across = false, style }: { f: number; across?: boolean; style: ViewStyle }) {
  return (
    <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden", borderRadius: tube.radius }}>
      <MotionLevel f={f} inset={INSET} across={across}>
        {/* Its foot goes on under the inset that the float needs at the tube's end. */}
        {f > 0 ? <View style={{ position: "absolute", top: 0, right: 0, bottom: across ? 0 : -INSET, left: across ? -INSET : 0, ...style }} /> : null}
      </MotionLevel>
    </View>
  );
}

/**
 * C2.7 (T-C2.7): the float rides on the level: the same move, in a box that cuts nothing. Its child is drawn about the middle
 * of the level's edge, `size` points wide and high.
 */
export function FloatTravel({ f, across, size, style, children }: PropsWithChildren<{ f: number; across: boolean; size: number; style: ViewStyle }>) {
  const middle = (tube.track - size) / 2;
  return (
    <MotionLevel f={f} inset={INSET} across={across}>
      <View style={{ position: "absolute", width: size, height: size, ...(across ? { right: -size / 2, top: middle } : { top: -size / 2, left: middle }), ...style }}>{children}</View>
    </MotionLevel>
  );
}
