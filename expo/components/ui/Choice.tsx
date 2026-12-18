import React from "react";
import { View } from "react-native";
import { Button } from "./Button";
import { s } from "./styles";
import { Txt } from "./Txt";
/** Y-08: "system" shows as "System"; for stored option values that are lower-case words, never for units. */
export const sentence = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export function Choice({
  label,
  options,
  value,
  onChange,
  display = (option: string) => option,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  /** Y-08: how an option reads on screen; the stored value stays as it is. */
  display?: (option: string) => string;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{label}</Txt>
      <View style={s.wrap}>
        {options.map((option) => (
          <Button
            key={option}
            title={display(option)}
            label={`${label}: ${display(option)}`}
            subtle
            selected={value === option}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}
