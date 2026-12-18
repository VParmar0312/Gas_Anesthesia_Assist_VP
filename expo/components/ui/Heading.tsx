import React, { PropsWithChildren } from "react";
import { Text } from "react-native";
import { useTheme } from "./theme";
export function Heading({ children }: PropsWithChildren) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        fontSize: 20,
        lineHeight: 26,
        fontWeight: "700",
        color: t.text,
        marginTop: 12,
      }}
    >
      {children}
    </Text>
  );
}
