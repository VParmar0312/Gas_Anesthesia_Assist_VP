import React from "react";
import { Text, View } from "react-native";
import { metrics, textRoles } from "../../constants/theme";
import { PressableScale } from "./PressableScale";
import { useGlove, useTheme } from "./theme";

/**
 * U1.7 (B-15): a segmented control that switches between views of one screen. A tab list of tabs, each reporting
 * whether it is selected (VoiceOver: "tab, 2 of 3, selected"; the web: role="tab" with aria-selected). The selected
 * segment is lifted onto the surface and set in bold, so the state does not rest on colour. Choosing a value in a form
 * stays with Choice. Each segment starts at its label's width and the row wraps, so at the largest text sizes a label
 * moves to a new line instead of running under its neighbour.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  display = (v) => v,
}: {
  /** The spoken name of the set ("Show"). */
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  display?: (value: T) => string;
}) {
  const t = useTheme();
  const glove = useGlove();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 4,
        padding: 4,
        borderRadius: metrics.radius.control,
        backgroundColor: t.raised,
      }}
    >
      {options.map((o) => {
        const on = o === value;
        return (
          <PressableScale
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => onChange(o)}
            style={{
              flexGrow: 1,
              flexBasis: "auto",
              minHeight: glove ? metrics.gloveTarget : metrics.target,
              minWidth: metrics.target,
              paddingHorizontal: 8,
              borderRadius: metrics.radius.badge,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: on ? t.surface : "transparent",
            }}
          >
            <Text
              style={{
                ...textRoles.body,
                color: on ? t.text : t.muted,
                fontWeight: on ? "700" : "400",
                textAlign: "center",
              }}
            >
              {display(o)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
