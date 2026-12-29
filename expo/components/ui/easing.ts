import { Easing } from "react-native";
import { motionCurves, type MotionCurve } from "../../constants/theme";

/** C3.2: a named curve (constants/theme.ts) as React Native's Animated takes it. Every timing of the kit names one. */
export function easing(name: MotionCurve): (t: number) => number {
  const [x1, y1, x2, y2] = motionCurves[name];
  return name === "linear" ? Easing.linear : Easing.bezier(x1, y1, x2, y2);
}
