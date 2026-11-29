/**
 * B-28: a slider that becomes a large −/+ stepper in glove mode. Same props as the community Slider the v1 screens
 * use, so a screen swaps the component name and nothing else. The stepper reaches exactly the values the slider can
 * (utils/stepper.ts), is an "adjustable" control for VoiceOver, and repeats while held.
 */
import React, { useEffect, useRef } from "react";
import { View, Text, Pressable, StyleProp, ViewStyle } from "react-native";
import Slider from "@react-native-community/slider";
import { useGlove, useTheme } from ".";
import { metrics } from "../../constants/theme";
import { stepValue } from "../../utils/stepper";

type Props = {
  minimumValue: number;
  maximumValue: number;
  step: number;
  value: number;
  onValueChange: (value: number) => void;
  minimumTrackTintColor?: string;
  maximumTrackTintColor?: string;
  thumbTintColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const HOLD_DELAY_MS = 400;
const REPEAT_MS = 110;
const FAST_AFTER_REPEATS = 10; // after about a second of holding, move ten steps at a time

export default function AdaptiveSlider(props: Props) {
  const glove = useGlove();
  const t = useTheme();
  const current = useRef(props.value);
  current.current = props.value;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  if (!glove) return <Slider {...props} />;

  const { minimumValue: min, maximumValue: max, step, onValueChange } = props;
  const move = (direction: 1 | -1, multiplier = 1) => {
    const next = stepValue(current.current, step, min, max, direction, multiplier);
    current.current = next;
    onValueChange(next);
  };
  // A long press starts repeating; because onLongPress is set, React Native does not also fire onPress on release.
  const hold = (direction: 1 | -1) => {
    let repeats = 0;
    const tick = () => {
      repeats += 1;
      move(direction, repeats > FAST_AFTER_REPEATS ? 10 : 1);
      timer.current = setTimeout(tick, REPEAT_MS);
    };
    stop();
    tick();
  };
  const accent = props.thumbTintColor ?? t.accent;
  const label = (direction: 1 | -1) => `${direction > 0 ? "+" : "−"}${step}`;
  const button = (direction: 1 | -1) => {
    const atEnd = direction > 0 ? props.value >= max : props.value <= min;
    return (
      <Pressable
        accessible={false}
        disabled={atEnd}
        onPress={() => move(direction)}
        onLongPress={() => hold(direction)}
        delayLongPress={HOLD_DELAY_MS}
        onPressOut={stop}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: metrics.gloveTarget,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: accent,
          backgroundColor: pressed ? t.raised : t.surface,
          alignItems: "center",
          justifyContent: "center",
          opacity: atEnd ? 0.4 : 1,
        })}
      >
        <Text style={{ color: t.text, fontSize: 26, fontWeight: "700" }}>{label(direction)}</Text>
      </Pressable>
    );
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={props.accessibilityLabel}
      accessibilityValue={{ min, max, now: props.value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === "increment" ? 1 : -1)}
      style={{ flexDirection: "row", gap: 12, marginTop: 8 }}
    >
      {button(-1)}
      {button(1)}
    </View>
  );
}
