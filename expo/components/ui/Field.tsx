import React, { useId, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from "react";
import { Platform, Text, TextInput, type TextStyle, View, useWindowDimensions } from "react-native";
import { leading, lineFor, metrics, typeScale } from "../../constants/theme";
import { KeyboardDone } from "../../features/KeyboardDone";
import { showTogether } from "../../features/useFieldInView";
import { ACCESSIBILITY_SCALE } from "./Row";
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
  inline,
  inputRef,
  wrong,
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
  /**
   * T-C3.6b: one row of a list: `title` over `note` at the left, together the label's words, and a box `width` wide at the right.
   * From ACCESSIBILITY_SCALE it stacks as every other field, with `label` over it.
   */
  inline?: { title: string; note: string; width: number };
  /** U4.6 fix 8 (accessibility): the input, so the calculator can keep the field being typed in on screen. */
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  /** S-888 (74): why what is typed cannot be saved, said by the caller under the box: the box has the error's edge, and VoiceOver
   * says the reason with it. */
  wrong?: string;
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
  const { width: windowWidth, fontScale } = useWindowDimensions();
  // The field's measured width; until it is laid out, the window less the screen's 20 pt sides.
  const [width, setWidth] = useState(0);
  const cap = labelCap?.(width || Math.max(0, windowWidth - 40), LABEL_SIZE);
  const row = inline && fontScale < ACCESSIBILITY_SCALE ? inline : undefined;
  const rowTitle = { fontSize: typeScale.callout.size, lineHeight: leading(typeScale.callout.size, fontScale) };
  const rowNote = { fontSize: typeScale.footnote.size, lineHeight: leading(typeScale.footnote.size, fontScale) };
  const typed = (
    <TextInput
      {...caret(t)}
      ref={input}
      accessibilityLabel={`${label}${unit ? ` in ${unit}` : ""}`}
      accessibilityHint={wrong}
      {...(Platform.OS === "web" && wrong ? { "aria-invalid": true } : null)}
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
      // S-834: the keyboard stays over the privacy cover, and its suggestion bar offers the word just typed unless both of
      // these are off.
      autoCorrect={false}
      spellCheck={false}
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
          borderColor: wrong ? t.tones.rose.ink : focused ? t.accent : t.controlLine,
          borderWidth: focused ? 2 : 1,
          padding: focused ? FIELD_PAD - 1 : FIELD_PAD,
          backgroundColor: t.surface,
          minHeight: multiline && !snug ? 110 : glove ? metrics.gloveTarget : 50,
          ...growsOnWeb(multiline),
        },
        // Four digits at every size drawn in a row; tabular, so the numbers of the rows stand under one another.
        row && {
          width: Math.round(row.width * Math.max(1, fontScale)),
          minHeight: glove ? metrics.gloveTarget : ROW_BOX,
          paddingVertical: 0,
          paddingHorizontal: focused ? ROW_PAD - 1 : ROW_PAD,
          textAlign: "right",
          fontWeight: "600",
          fontVariant: ["tabular-nums"],
        },
      ]}
      placeholderTextColor={t.muted}
    />
  );
  if (row)
    return (
      <View>
        <View
          ref={box}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: (glove ? metrics.gloveTarget : ROW_BOX) + 16, paddingVertical: 8 }}
        >
          {/* The box says the whole label, so a screen reader stops once a row. */}
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ flex: 1 }}>
            {/* The row is as tall as its title at 600 needs, at rest too: one that wraps only then moved the rows under it. */}
            <Text style={{ ...rowTitle, fontWeight: "600", opacity: 0 }}>{row.title}</Text>
            <Text style={{ ...rowNote, opacity: 0 }}>{row.note}</Text>
            <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, justifyContent: "center" }}>
              <Text style={{ ...rowTitle, color: t.text, fontWeight: focused ? "600" : "400" }}>{row.title}</Text>
              <Text style={{ ...rowNote, color: t.muted }}>{row.note}</Text>
            </View>
          </View>
          {typed}
        </View>
        {doneId ? <KeyboardDone id={doneId} input={input} box={box} /> : null}
      </View>
    );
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
      {typed}
      {doneId ? <KeyboardDone id={doneId} input={input} box={box} /> : null}
    </View>
  );
}

/** S-888 (66): a box of several lines is as tall as its words. A phone does that by itself; a browser is told to. */
const growsOnWeb = (multiline: boolean) =>
  (Platform.OS === "web" && multiline ? { fieldSizing: "content" } : null) as unknown as TextStyle;

/** The box's inner side, as styles.ts writes it for the unfocused box. */
const FIELD_PAD = 16;
/** A box in a row (`inline`): its height, and the space round its number. */
const ROW_BOX = 48;
const ROW_PAD = 12;

/** The label's size: Txt bold's default (16 pt, callout). */
const LABEL_SIZE = 16;

/** U4.6 fix 8: a label's Dynamic Type cap: iOS reads maxFontSizeMultiplier, the web's text-size emulation data-fscap. */
const labelCapProps = (cap: number) =>
  Platform.OS === "web"
    ? ({ maxFontSizeMultiplier: cap, dataSet: { fscap: String(cap) } } as object)
    : { maxFontSizeMultiplier: cap };
