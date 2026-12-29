/**
 * G-02: outside glove mode the resident can type the value instead of dragging ("Type a value" / "Use slider"); the
 * choice is a preference (sliderEntry), so it holds on every slider until changed. A typed value outside the slider's
 * range is refused with a message, never clamped; with `whole`, so is one that is not a whole number (S-401).
 *
 * B-28: a slider that becomes a large −/+ stepper in glove mode. Same props as the community Slider the v1 screens
 * use, so a screen swaps the component name and nothing else. The stepper reaches exactly the values the slider can
 * (utils/stepper.ts), is an "adjustable" control for VoiceOver, and repeats while held.
 */
import React, { type ComponentRef, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  Platform,
  View,
  Text,
  StyleProp,
  TextInput,
  useWindowDimensions,
  ViewStyle,
} from "react-native";
import { useAtOnce } from "../../features/useAtOnce";
import { KeyboardDone } from "../../features/KeyboardDone";
import { showTogether } from "../../features/useFieldInView";
import Slider from "@react-native-community/slider";
import { useGlove, useTheme } from ".";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";
import { useStaticScope } from "./StaticScope";
import { caret, webCaret } from "./useSearchWell";
import { metrics, textRoles, typeScale } from "../../constants/theme";
import { parseEntry, stepValue } from "../../utils/stepper";
import { preferencesStore, useStore } from "../../services/data";
import { feel } from "../../services/haptics";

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
  /** S-401: the screen works in whole numbers only, so a typed 0.5 is refused rather than rounded. */
  whole?: boolean;
};

const HOLD_DELAY_MS = 400;
const REPEAT_MS = 110;
const FAST_AFTER_REPEATS = 10; // after about a second of holding, move ten steps at a time

export default function AdaptiveSlider(props: Props) {
  const glove = useGlove();
  const t = useTheme();
  // The stepper sign was part of the Text "+1" and grew with the text size; the Icon grows with it too (1x to 2x).
  const { fontScale } = useWindowDimensions();
  // The hold-to-repeat timer reads the latest value; kept current after each render, not during it.
  const current = useRef(props.value);
  useLayoutEffect(() => {
    current.current = props.value;
  });
  const still = useStaticScope();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const [entry, showEntry] = useAtOnce(useStore(preferencesStore).data.sliderEntry ?? "slider");

  if (!glove) {
    const switchEntry = () => {
      const sliderEntry = entry === "keypad" ? "slider" : "keypad";
      showEntry(sliderEntry, preferencesStore.update((p) => ({ ...p, sliderEntry })));
    };
    return (
      <View>
        {entry === "keypad" ? (
          // S-405: a new range (another drug) starts the field again, without the last range's text or error.
          <KeypadEntry key={`${props.minimumValue}-${props.maximumValue}`} {...props} />
        ) : (
          // B-25: VoiceOver and the web read the number, not a percentage; the touch band is at least 48 pt (B-11).
          <Slider
            {...props}
            aria-valuemin={props.minimumValue}
            aria-valuemax={props.maximumValue}
            aria-valuenow={props.value}
            style={[props.style, { minHeight: metrics.target }]}
          />
        )}
        <PressableScale
          accessibilityRole="button"
          accessibilityHint="Applies to every slider until you change it"
          onPress={switchEntry}
          style={{
            minHeight: metrics.target,
            justifyContent: "center",
            alignSelf: "flex-start",
          }}
        >
          <Text style={{ ...textRoles.body, color: t.accent }}>
            {entry === "keypad" ? "Use slider" : "Type a value"}
          </Text>
        </PressableScale>
      </View>
    );
  }

  const { minimumValue: min, maximumValue: max, step, onValueChange } = props;
  const move = (direction: 1 | -1, multiplier = 1) => {
    const next = stepValue(
      current.current,
      step,
      min,
      max,
      direction,
      multiplier,
    );
    // C3.2: each step is felt, so a gloved hand need not look; never on a crisis page, nor at the end of the range.
    if (next !== current.current && !still) feel("stepChanged");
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
  const button = (direction: 1 | -1) => {
    const atEnd = direction > 0 ? props.value >= max : props.value <= min;
    return (
      <PressableScale
        accessible={false}
        disabled={atEnd}
        onPress={() => move(direction)}
        onLongPress={() => hold(direction)}
        delayLongPress={HOLD_DELAY_MS}
        onPressOut={stop}
        highlight
        restOpacity={atEnd ? 0.4 : 1}
        style={{
          flex: 1,
          minHeight: metrics.gloveTarget,
          borderRadius: 12,
          borderWidth: 2,
          borderColor: accent,
          backgroundColor: t.surface,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* U1.7: the sign is an Icon (was the "+" / "−" characters); the step size stays as text, set tight against
            the sign (no gap; the icon's own side bearing is the space) so "−1" reads as one signed step. */}
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Icon name={direction > 0 ? "plus" : "minus"} size={28} color={t.text} scale={fontScale} />
          <Text style={{ color: t.text, fontSize: typeScale.title1.size, fontWeight: "700" }}>
            {step}
          </Text>
        </View>
      </PressableScale>
    );
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={props.accessibilityLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={props.value}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        move(e.nativeEvent.actionName === "increment" ? 1 : -1)
      }
      style={{ flexDirection: "row", gap: 12, marginTop: 8 }}
    >
      {button(-1)}
      {button(1)}
    </View>
  );
}

function KeypadEntry(props: Props) {
  const t = useTheme();
  const { minimumValue: min, maximumValue: max, value, onValueChange } = props;
  const id = useId();
  const doneId = Platform.OS === "ios" ? `done-${id}` : undefined;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const box = useRef<ComponentRef<typeof View>>(null);
  // S-880: what was typed is one state with the value it belongs to: the one it gave, or, refused, the one still in use. Once the
  // value is another one (a preset, a patient forgotten) the field starts again from it, with no refusal (S-405). What
  // React plays again from before that has its old value with it, so it is never shown over the new one.
  const [typed, setTyped] = useState({ text: String(value), error: "", value });
  if (typed.value !== value) setTyped({ text: String(value), error: "", value });
  const { text, error } = typed;
  return (
    <View ref={box} style={{ gap: 4, marginTop: 8 }}>
      <TextInput
        {...caret(t)}
        ref={input}
        accessibilityLabel={
          props.accessibilityLabel ?? `Value from ${min} to ${max}`
        }
        value={text}
        keyboardType="decimal-pad"
        inputAccessoryViewID={doneId}
        inputMode="decimal"
        onFocus={() => {
          showTogether(input.current, box.current);
          // The label is the screen's, in the box it draws around the slider.
          showTogether(box.current, box.current?.parentElement?.parentElement ?? null);
        }}
        onChangeText={(next) => {
          const parsed = parseEntry(next, min, max, props.whole);
          if ("value" in parsed) {
            setTyped({ text: next, error: "", value: parsed.value });
            onValueChange(parsed.value);
          } else setTyped({ text: next, error: parsed.error, value });
        }}
        style={{
          minHeight: metrics.target,
          borderRadius: 12,
          borderWidth: error ? 2 : 1,
          borderColor: error ? t.danger : t.controlLine,
          backgroundColor: t.surface,
          color: t.text,
          fontSize: typeScale.body.size,
          paddingHorizontal: 16,
          ...webCaret(t),
        }}
      />
      {doneId ? <KeyboardDone id={doneId} input={input} box={box} /> : null}
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: t.danger, fontSize: typeScale.footnote.size }}
        >
          {error} The result still uses {value}.
        </Text>
      ) : null}
    </View>
  );
}
