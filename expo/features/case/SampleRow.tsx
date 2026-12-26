import React, { useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Pressable } from "../Pressable";
import { useRouter } from "expo-router";
import { useGlove, useTheme } from "../../components/ui";
import { Icon } from "../../components/ui/Icon";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { metrics, rowFill, space, textRoles } from "../../constants/theme";
import type { GasCase } from "../../content/caseWorkspace";
import { isSample, SAMPLE_ROW } from "../../content/sample";
import { removeSamples } from "../../services/data";

/**
 * U3.7 (S-083): the one place a sample case says what it is, under its title: one grouped slate row (slate icon; no
 * purple, which means Suggested, and no red, which means crisis or destructive: D-60) with Dismiss as its trailing
 * text action. Dismiss takes the sample out of the log and the cases (services/data.ts removeSamples), as the first
 * real case logged does. From the largest standard text size Dismiss moves under the words, as Row's value does.
 */
export function SampleRow({ c }: { c: GasCase }) {
  const t = useTheme();
  const glove = useGlove();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  if (!isSample(c.draft)) return null;
  const slate = t.tones.slate;
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <View
      style={{
        flexDirection: stacked ? "column" : "row",
        alignItems: stacked ? "flex-start" : "center",
        gap: stacked ? space.xs : 12,
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        paddingLeft: 16,
        paddingRight: stacked ? 16 : space.xs,
        paddingVertical: 4,
        backgroundColor: slate.fill,
        borderRadius: metrics.radius.control,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, ...(stacked ? null : rowFill) }}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
          <Icon name="info" color={slate.ink} scale={fontScale} />
        </View>
        <Text style={{ ...textRoles.body, color: slate.ink, flexShrink: 1 }}>{SAMPLE_ROW}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss sample"
        accessibilityHint="Removes the sample case"
        accessibilityState={{ disabled: busy }}
        aria-disabled={busy}
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await removeSamples();
            router.replace("/");
          } finally {
            setBusy(false);
          }
        }}
        style={({ pressed }) => ({
          minHeight: glove ? metrics.gloveTarget : 44,
          minWidth: 44,
          justifyContent: "center",
          paddingHorizontal: space.sm,
          opacity: busy ? 0.5 : pressed ? 0.6 : 1,
        })}
      >
        <Text style={{ ...textRoles.body, fontWeight: "600", color: t.accent }}>Dismiss</Text>
      </Pressable>
    </View>
  );
}
