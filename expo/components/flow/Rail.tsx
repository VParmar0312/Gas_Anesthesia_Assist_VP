import React from "react";
import { View } from "react-native";
import { useTheme } from "../ui";
import { roles, type Role } from "../../constants/theme";
import { fraction } from "./model";

/**
 * The Flowline rail (04 §1): a 4-pt bar on the leading edge that fills from the bottom with progress. Decorative:
 * the number it shows is always also in the text and in the parent's spoken label.
 */
export function Rail({ done, total, role = "action" }: { done: number; total: number; role?: Role }) {
  const t = useTheme();
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 4,
        alignSelf: "stretch",
        borderRadius: 999,
        backgroundColor: t.line,
        overflow: "hidden",
        justifyContent: "flex-end",
      }}
    >
      <View
        style={{
          height: `${fraction(done, total) * 100}%`,
          backgroundColor: roles(t)[role].ink,
          borderRadius: 999,
        }}
      />
    </View>
  );
}
