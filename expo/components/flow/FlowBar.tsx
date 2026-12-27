import React from "react";
import { View } from "react-native";
import { tube } from "../../constants/theme";
import { floatSection } from "./model";
import { Rail } from "./Rail";

/**
 * C2.7 (T-C2.7, craft program §3.1): one case's checklist as a tube lying on the page, a piece for each section, as wide as
 * its share of the lines. A finished section is success ink, one in hand is slate to its own level, and the one float
 * stands in the first that is not finished. The count beside its heading says the same, so it is hidden from VoiceOver, and
 * it is a picture: nothing in it is pressed. `filed`: a filed case is past counting, so no piece has the float; its levels
 * stay where they were left.
 */
export function FlowBar({
  segments,
  filed = false,
}: {
  segments: readonly { section: string; done: number; total: number }[];
  filed?: boolean;
}) {
  const at = filed ? -1 : floatSection(segments);
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      pointerEvents="none"
      style={{ flexDirection: "row", gap: 2 }}
    >
      {segments.map((g, i) => (
        // The float moves only inside one section. When it goes on to another, or a section gains or loses lines, the bar
        // is a different one: drawn at once, with no motion.
        <View
          key={`${g.section} ${segments.map((s) => s.total).join(" ")} ${at}`}
          style={{ width: 0, flexGrow: g.total, minWidth: tube.float + 2 * tube.ring, flexDirection: "row", zIndex: i === at ? 1 : 0 }}
        >
          <Rail across done={g.done} total={g.total} float={i === at} full={i !== at && g.done >= g.total} />
        </View>
      ))}
    </View>
  );
}
