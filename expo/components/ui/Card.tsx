import React, { PropsWithChildren } from "react";
import { View } from "react-native";
import { Tone } from "../../constants/theme";
import { s } from "./styles";
import { useTheme } from "./theme";
export function Card({ children, tone }: PropsWithChildren<{ tone?: Tone }>) {
  const t = useTheme();
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: t.surface,
          borderColor: tone ? t.tones[tone].line : t.line,
          borderLeftWidth: tone ? 4 : 1,
        },
      ]}
    >
      {children}
    </View>
  );
}
