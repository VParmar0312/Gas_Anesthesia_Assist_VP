import React, { useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { metrics } from "../../constants/theme";
import { useReducedMotion } from "./useReducedMotion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** The 04 §2.7 press token: opacity 1 → 0.75 over metrics.motion.pressMs; with `scale`, the control also shrinks 3%. */
export const PRESSED_OPACITY = 0.75;
const PRESSED_SCALE = 0.97;

export type PressableScaleProps = Omit<PressableProps, "style"> & {
  /** A plain style; the press state is drawn by the animation, not by a style function. */
  style?: StyleProp<ViewStyle>;
  /** Shrink slightly while pressed (cards and rows); off for small controls. */
  scale?: boolean;
};

/**
 * U1.7 (B-15): a Pressable that shows it is pressed. Every role, label, state and aria prop goes to the one pressable
 * element, so VoiceOver and the web read it exactly as a plain Pressable (scripts/swipe-check.js finds a checkbox by
 * role and aria-checked). With Reduce Motion the change is instant.
 */
export function PressableScale({ style, scale = false, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reduced = useReducedMotion();
  const [pressed] = useState(() => new Animated.Value(0));
  const to = (value: 0 | 1) =>
    Animated.timing(pressed, {
      toValue: value,
      duration: reduced ? 0 : metrics.motion.pressMs,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  const opacity = pressed.interpolate({ inputRange: [0, 1], outputRange: [1, PRESSED_OPACITY] });
  const shrink = pressed.interpolate({ inputRange: [0, 1], outputRange: [1, PRESSED_SCALE] });
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        to(1);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        to(0);
        onPressOut?.(e);
      }}
      style={[style, { opacity }, scale ? { transform: [{ scale: shrink }] } : null]}
    />
  );
}
