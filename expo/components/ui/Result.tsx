import React from "react";
import { Text } from "react-native";
import { Card } from "./Card";
import { useTheme } from "./theme";
import { Txt } from "./Txt";
import { typeScale } from "../../constants/theme";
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
          // U1.6: title1 28/34 for now; numeralHero (34/41, 04 §2.4) would add a size the screens do not render yet.
          fontSize: typeScale.title1.size,
          lineHeight: typeScale.title1.line,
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
