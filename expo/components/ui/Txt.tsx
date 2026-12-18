import React from "react";
import { Text } from "react-native";
import { lineFor, TypeSize } from "../../constants/theme";
import { useTheme } from "./theme";
export function Txt({
  children,
  muted = false,
  size = 16,
  bold = false,
}: {
  children: React.ReactNode;
  muted?: boolean;
  /** Y-09: an iOS text-style size from typeScale (16 = callout, the running-text size). */
  size?: TypeSize;
  bold?: boolean;
}) {
  const t = useTheme();
  return (
    <Text
      style={{
        color: muted ? t.muted : t.text,
        fontSize: size,
        lineHeight: lineFor(size),
        fontWeight: bold ? "700" : "400",
      }}
    >
      {children}
    </Text>
  );
}
