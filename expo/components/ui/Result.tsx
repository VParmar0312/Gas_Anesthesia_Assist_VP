import React from "react";
import { Text } from "react-native";
import { Card } from "./Card";
import { useTheme } from "./theme";
import { Txt } from "./Txt";
export function Result({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  const t = useTheme();
  return (
    <Card tone="teal">
      <Txt muted>{label}</Txt>
      <Text
        selectable
        style={{
          color: t.accent,
          fontSize: 28,
          lineHeight: 34,
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      {detail && <Txt>{detail}</Txt>}
    </Card>
  );
}
