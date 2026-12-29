import React from "react";
import { Platform, StyleSheet, Switch, Text, View, useWindowDimensions } from "react-native";
import { metrics, radius, rowFill, textRoles, typeScale } from "../../constants/theme";
import { PressableScale } from "./PressableScale";
import { ACCESSIBILITY_SCALE } from "./Row";
import { useGlove, useTheme } from "./theme";

/**
 * C2.2 (T-C2.2): a setting that is on or off, as a row of a grouped list. Moved here from the log entry's
 * Emergency row (U3.3), which draws it. The whole row is the switch (one 48 pt target, 64 in glove mode, read as
 * "Emergency, switch, on"); on iOS the knob is the system switch, elsewhere a drawn track and knob. Teal is the "on" colour
 * (D-60: teal is the action; red is kept for crisis and destructive); off, the track takes a control's line colour (3:1).
 * A question that can also be unanswered is not a switch: Choice with `answers`.
 */
export function SwitchRow({
  label,
  caption,
  on,
  onChange,
  separator = false,
  bleed,
}: {
  label: string;
  /** One quiet line under the label: what being on does. Read after the label. */
  caption?: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** The hairline above the row, in a list whose rows each draw their own (the log entry). */
  separator?: boolean;
  /** How far the row stands in from the sides of its surface: a held row's ground reaches them. Left out, it dims. */
  bleed?: number;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <PressableScale
      accessibilityRole="switch"
      accessibilityLabel={caption ? `${label}. ${caption}` : label}
      accessibilityState={{ checked: on }}
      aria-checked={on}
      onPress={() => onChange(!on)}
      highlight={bleed}
      style={[
        {
          flexDirection: large ? "column" : "row",
          alignItems: large ? "flex-start" : "center",
          gap: 12,
          minHeight: 48,
          paddingVertical: 8,
        },
        glove && { minHeight: metrics.gloveTarget },
        separator && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.separator },
      ]}
    >
      <View style={large ? null : rowFill}>
        <Text
          style={{
            color: t.text,
            fontSize: typeScale.callout.size,
            lineHeight: typeScale.callout.line,
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
        {caption ? <Text style={{ ...textRoles.secondary, color: t.muted }}>{caption}</Text> : null}
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {Platform.OS === "ios" ? (
          <Switch value={on} trackColor={{ true: t.accentFill, false: t.controlLine }} />
        ) : (
          <View
            style={{
              width: 44,
              height: 26,
              borderRadius: radius.pill,
              padding: 2,
              justifyContent: "center",
              alignItems: on ? "flex-end" : "flex-start",
              backgroundColor: on ? t.accentFill : t.controlLine,
            }}
          >
            <View style={{ width: 22, height: 22, borderRadius: radius.pill, backgroundColor: on ? t.onAccentFill : t.surface }} />
          </View>
        )}
      </View>
    </PressableScale>
  );
}
