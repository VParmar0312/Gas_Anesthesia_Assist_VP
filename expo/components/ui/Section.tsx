import React, { type PropsWithChildren } from "react";
import { Text, View } from "react-native";
import { stack } from "../../constants/theme";
import { useTheme } from "./theme";
import { useRoleProps, useRoleStyle } from "./Txt";

/**
 * C1.3 (T-C1.3, craft program §3.2 "Rhythm"): the one component that draws the vertical tiers. A section sits 24 pt
 * under what is above it (20 with `tight`, for a screen where 24 would push a budgeted control off the first screen),
 * its optional label is a muted `groupLabel` heading 8 pt above the content, and its children are siblings 12 pt apart.
 * `first` is for the section that opens a page, which takes no space above.
 *
 * A screen's own gap (the kit's 16, components/ui/styles.ts) still applies between a Section and its neighbours; the
 * tier is the space the Section adds to it, so a page built from Sections alone reads 16 + 8 = 24. The screens move to
 * it in their own units; this unit shows it on /catalogue.
 */
export function Section({
  label,
  tight = false,
  first = false,
  children,
}: PropsWithChildren<{ label?: string; tight?: boolean; first?: boolean }>) {
  const t = useTheme();
  const style = useRoleStyle("groupLabel");
  const capProps = useRoleProps("groupLabel");
  // The screen's gap is 16: the section adds what is missing to its tier.
  const above = first ? 0 : (tight ? stack.sectionTight : stack.section) - SCREEN_GAP;
  return (
    <View style={{ marginTop: above, gap: stack.tight }}>
      {label ? (
        <Text accessibilityRole="header" {...capProps} style={{ ...style, color: t.muted }}>
          {label}
        </Text>
      ) : null}
      <View style={{ gap: stack.related }}>{children}</View>
    </View>
  );
}
/** The kit screen's own gap (styles.ts s.screen.gap), which a Section's tier is measured from. */
const SCREEN_GAP = 16;
