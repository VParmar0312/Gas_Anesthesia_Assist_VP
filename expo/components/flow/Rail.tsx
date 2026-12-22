import React from "react";
import { View } from "react-native";
import { useTheme } from "../ui";
import { roles, type Role } from "../../constants/theme";
import { fraction } from "./model";
import { RailFill } from "./SectionMotion";

/**
 * The Flowline rail (04 §1): a 4-pt bar on the leading edge that fills from the bottom with progress. Decorative:
 * the number it shows is always also in the text and in the parent's spoken label.
 */
export function Rail({
  done,
  total,
  role = "action",
  full = false,
}: {
  done: number;
  total: number;
  role?: Role;
  /** S-325: a filed case is whole, with nothing left to count: the rail is full in its colour. */
  full?: boolean;
}) {
  const t = useTheme();
  const f = full ? 1 : fraction(done, total);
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
      }}
    >
      {/* S-050: flex weights, not a percentage height. A percentage height inside a box sized only by stretching made
          iOS grow a collapsed section to a tall block once one item was ticked (owner, run 137); with nothing ticked
          the fill was 0% and the section collapsed normally. */}
      <View style={{ flexGrow: 1 - f, flexBasis: 0 }} />
      {/* U2.4: the fill keeps its flex weight and grows from its old fraction to the new one (SectionMotion). */}
      <RailFill
        f={f}
        style={{
          flexGrow: f,
          flexBasis: 0,
          backgroundColor: roles(t)[role].ink,
          borderRadius: 999,
        }}
      />
    </View>
  );
}
