import React from "react";
import { Pressable, Text } from "react-native";
import { useTheme } from "../ui";
import { textRoles, typeScale } from "../../constants/theme";

/**
 * A number that matters, set apart from prose (04 §5.13): value in tabular numerals, unit beside it, and the basis
 * ("per kg") when there is one. It displays what it is given; it never computes or rounds.
 */
export function NumberChip({
  value,
  unit,
  basis,
  onPress,
}: {
  value: string;
  unit?: string;
  basis?: string;
  onPress?: () => void;
}) {
  const t = useTheme();
  const label = [value, unit, basis].filter(Boolean).join(" ");
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        // A tappable chip keeps the 48-pt target (B-11); a static one stays compact.
        ...(onPress ? { minHeight: 48, minWidth: 48 } : null),
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: t.line,
        backgroundColor: t.raised,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          color: t.text,
          fontSize: typeScale.callout.size,
          lineHeight: typeScale.callout.line,
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      {unit ? <Text style={{ ...textRoles.secondary, color: t.text }}>{unit}</Text> : null}
      {basis ? (
        <Text style={{ color: t.muted, fontSize: typeScale.caption.size, lineHeight: typeScale.caption.line }}>{basis}</Text>
      ) : null}
    </Pressable>
  );
}
