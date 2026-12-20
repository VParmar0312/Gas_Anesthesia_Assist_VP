import React, { useState } from "react";
import { TextInput, View } from "react-native";
import { metrics } from "../../constants/theme";
import { s } from "./styles";
import { useGlove, useTheme } from "./theme";
import { Txt } from "./Txt";
export function Field({
  label,
  value,
  onChange,
  unit,
  keyboard = "default",
  multiline = false,
  autoFocus = false,
  onBlur,
  onSubmit,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  keyboard?: "default" | "decimal-pad";
  multiline?: boolean;
  autoFocus?: boolean;
  /** Z-02b: for a field that saves itself when focus leaves or Return is pressed. */
  onBlur?: () => void;
  onSubmit?: () => void;
  /** U3.2 fix (S-082): an example shown in the empty box (muted), in place of a hint line under it. Never the label. */
  placeholder?: string;
}) {
  const t = useTheme();
  const glove = useGlove();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>
        {label}
        {unit ? ` (${unit})` : ""}
      </Txt>
      <TextInput
        accessibilityLabel={`${label}${unit ? ` in ${unit}` : ""}`}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onSubmitEditing={onSubmit}
        returnKeyType={onSubmit ? "done" : undefined}
        onChangeText={onChange}
        keyboardType={keyboard}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        multiline={multiline}
        placeholder={placeholder}
        style={[
          s.input,
          {
            color: t.text,
            borderColor: focused ? t.accent : t.line,
            borderWidth: focused ? 2 : 1,
            backgroundColor: t.surface,
            minHeight: multiline ? 110 : glove ? metrics.gloveTarget : 50,
          },
        ]}
        placeholderTextColor={t.muted}
      />
    </View>
  );
}
