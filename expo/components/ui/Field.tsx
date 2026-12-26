import React, { useId, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from "react";
import { Platform, Text, TextInput, View, useWindowDimensions } from "react-native";
import { lineFor, metrics } from "../../constants/theme";
import { KeyboardDone } from "../../features/KeyboardDone";
import { showTogether } from "../../features/useFieldInView";
import { caret, noWebRing, webCaret } from "./useSearchWell";
import { s } from "./styles";
import { useGlove, useTheme } from "./theme";
import { largeContent, Txt } from "./Txt";
export function Field({
  label,
  value,
  onChange,
  unit,
  keyboard = "default",
  multiline = false,
  snug = false,
  autoFocus = false,
  onBlur,
  onFocus,
  onSubmit,
  placeholder,
  title,
  labelCap,
  inputRef,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  keyboard?: "default" | "decimal-pad" | "number-pad";
  multiline?: boolean;
  /** S-723: a multiline box as tall as its text, without its empty lines. */
  snug?: boolean;
  autoFocus?: boolean;
  /** Z-02b: for a field that saves itself when focus leaves or Return is pressed. */
  onBlur?: () => void;
  /** U4.6 fix: told when the field takes focus (the calculator shrinks its pinned tray at accessibility sizes). */
  onFocus?: () => void;
  onSubmit?: () => void;
  /** U3.2 fix (S-082): an example shown in the empty box (muted), in place of a hint line under it. Never the label. */
  placeholder?: string;
  /**
   * U4.6 fix 8 (copy): the label as drawn, when the caller words the label and its unit itself (the calculator's
   * fieldTitle: one parenthetical). The spoken name stays "<label> in <unit>".
   */
  title?: string;
  /**
   * U4.6 fix 8 (typography): the largest text scale for the drawn label, given the field's width (pt) and the label's
   * font size (pt), so it wraps only between words (the calculator's wordFitCap). Unset: no cap.
   */
  labelCap?: (width: number, fontSize: number) => number | undefined;
  /** U4.6 fix 8 (accessibility): the input, so the calculator can keep the field being typed in on screen. */
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const t = useTheme();
  const glove = useGlove();
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const box = useRef<ComponentRef<typeof View>>(null);
  useImperativeHandle(inputRef, () => input.current!);
  // S-526: a number pad has no Return key. iOS ties a bar to one field only, so each number field draws its own Done.
  const id = useId();
  const doneId = Platform.OS === "ios" && keyboard !== "default" ? `done-${id}` : undefined;
  const { width: windowWidth } = useWindowDimensions();
  // The field's measured width; until it is laid out, the window less the screen's 20 pt sides.
  const [width, setWidth] = useState(0);
  const cap = labelCap?.(width || Math.max(0, windowWidth - 40), LABEL_SIZE);
  return (
    <View
      ref={box}
      style={{ gap: 8 }}
      onLayout={labelCap ? (e) => setWidth(e.nativeEvent.layout.width) : undefined}
    >
      {title !== undefined || labelCap ? (
        <Text
          {...(cap ? labelCapProps(cap) : null)}
          // C1.3: a capped label is shown large on a long press with Larger Text on (iOS Large Content Viewer).
          {...(cap ? largeContent(title ?? `${label}${unit ? ` (${unit})` : ""}`) : null)}
          style={{
            color: t.text,
            fontSize: LABEL_SIZE,
            lineHeight: lineFor(LABEL_SIZE),
            fontWeight: "600",
          }}
        >
          {title ?? `${label}${unit ? ` (${unit})` : ""}`}
        </Text>
      ) : (
        <Txt bold>
          {label}
          {unit ? ` (${unit})` : ""}
        </Txt>
      )}
      <TextInput
        {...caret(t)}
        ref={input}
        accessibilityLabel={`${label}${unit ? ` in ${unit}` : ""}`}
        value={value}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
          showTogether(input.current, box.current);
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onSubmitEditing={onSubmit}
        returnKeyType={onSubmit ? "done" : undefined}
        onChangeText={onChange}
        keyboardType={keyboard}
        inputAccessoryViewID={doneId}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        multiline={multiline}
        placeholder={placeholder}
        // The box grows with its text, so on iOS it has nothing to scroll itself. When it could, a long paste stayed blank
        // until the next key.
        scrollEnabled={Platform.OS === "ios" && multiline ? false : undefined}
        style={[
          s.input,
          {
            color: t.text,
            ...webCaret(t),
            ...noWebRing,
            // C2.2: a control's line at rest (3:1 on its ground in every scheme). The focused edge's second point comes out
            // of the padding, so focus moves nothing.
            borderColor: focused ? t.accent : t.controlLine,
            borderWidth: focused ? 2 : 1,
            padding: focused ? FIELD_PAD - 1 : FIELD_PAD,
            backgroundColor: t.surface,
            minHeight: multiline && !snug ? 110 : glove ? metrics.gloveTarget : 50,
          },
        ]}
        placeholderTextColor={t.muted}
      />
      {doneId ? <KeyboardDone id={doneId} input={input} box={box} /> : null}
    </View>
  );
}

/** The box's inner side, as styles.ts writes it for the unfocused box. */
const FIELD_PAD = 16;

/** The label's size: Txt bold's default (16 pt, callout). */
const LABEL_SIZE = 16;

/** U4.6 fix 8: a label's Dynamic Type cap: iOS reads maxFontSizeMultiplier, the web's text-size emulation data-fscap. */
const labelCapProps = (cap: number) =>
  Platform.OS === "web"
    ? ({ maxFontSizeMultiplier: cap, dataSet: { fscap: String(cap) } } as object)
    : { maxFontSizeMultiplier: cap };
