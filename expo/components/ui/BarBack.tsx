import React from "react";
import { Text } from "react-native";
import { Pressable } from "../../features/Pressable";
import { typeScale } from "../../constants/theme";
import { Icon } from "./Icon";
import { BAR_EDGE_INSET, BAR_TEXT_MAX_SCALE } from "./styles";
import { StaticScope } from "./StaticScope";
import { useTheme } from "./theme";
import { BAR_CAP_MARK, largeContent } from "./Txt";

/**
 * The bar's Back where a stack draws none of its own: on the first screen of a stack, and on the web (Screen, index.tsx).
 * C3.1: static, so the way off a crisis page never depends on the motion engine.
 */
export function BarBack({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <StaticScope>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        {...BAR_CAP_MARK}
        // C1.3: the capped word is shown large on a long press with Larger Text on, as a bar button's is.
        {...largeContent("Back")}
        hitSlop={4}
        onPress={onPress}
        style={({ pressed }) => ({
          minWidth: 44,
          minHeight: 44,
          flexDirection: "row",
          alignItems: "center",
          paddingLeft: BAR_EDGE_INSET,
          // C2.R (S-855 item 8): the web bar draws the page's title right after Back; without it they read "Back Components".
          paddingRight: BAR_EDGE_INSET,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Icon name="chevron-left" size={24} color={t.accent} />
        <Text maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE} style={{ color: t.accent, fontSize: typeScale.body.size }}>
          Back
        </Text>
      </Pressable>
    </StaticScope>
  );
}
