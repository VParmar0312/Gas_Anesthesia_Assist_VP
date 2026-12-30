import React, { useContext } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Heading, useRoleProps, useRoleStyle, useTheme } from "../../components/ui";
import { Assemble, FlowBar, Fraction } from "../../components/flow";
import { AX1, space } from "../../constants/theme";
import { isJustCaptured } from "../caseMotion";
import type { CaseView } from "./caseView";
import { ShownCase } from "./usePageState";

/**
 * C2.7 (T-C2.7): the head of a case's checklist: its word, how much is done, over the sections' own counts (12 in), and the
 * whole checklist as one FlowBar. One element for VoiceOver, "Checklist, 5 of 17 done"; the bar repeats it, so it is hidden.
 * From AX1 the count stands under the word and there is no bar, as a card there has no rail.
 * C3.3: the bar of a case Capture just built comes with its first section. CaseSections, drawn after it, clears the mark.
 */
export function ChecklistHeading({ progress: { done, total }, segments, filed }: Pick<CaseView, "progress" | "segments" | "filed">) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const title = useRoleStyle("sectionTitle");
  const titleProps = useRoleProps("sectionTitle");
  const shown = useContext(ShownCase);
  if (!total) return <Heading>Checklist</Heading>;
  const large = fontScale >= AX1;
  return (
    // With the bar the head is 56 pt to the first section, where the word alone took 54: 4 above, 8 to the bar, 12 under it
    // (the page's 16, less 4, and less the 1 pt that the count's line hangs under the word's).
    <View style={large ? { marginTop: space.md } : { marginTop: space.xs, marginBottom: -(space.xs + 1), gap: space.sm }}>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`Checklist, ${done} of ${total} done`}
        style={large ? { gap: space.xs } : { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingRight: space.md }}
      >
        <Text {...titleProps} style={{ ...title, color: t.text }}>
          Checklist
        </Text>
        <Fraction done={done} total={total} quiet />
      </View>
      {large ? null : (
        <Assemble when={() => !!shown && isJustCaptured(shown)} index={0}>
          <FlowBar segments={segments} filed={filed} />
        </Assemble>
      )}
    </View>
  );
}
