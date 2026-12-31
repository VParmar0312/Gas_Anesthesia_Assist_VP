import React from "react";
import { View } from "react-native";
import { useTheme } from "../ui";
import { roles, tube } from "../../constants/theme";
import { tubeState } from "./model";
import { FloatTravel, INSET, RailFill } from "./SectionMotion";

/** The float with its ring. */
const FLOAT = tube.float + 2 * tube.ring;

/**
 * C2.7 (T-C2.7, craft program §3.1 item 1; was the 4-pt rail of 04 §1): the flow tube. A level rises in it from the bottom
 * with progress, and the float rides on the level; components/flow/model.ts tubeState says when there is one. Decorative:
 * the number it shows is always also in the text and in the parent's spoken label.
 */
export function Rail({
  done,
  total,
  owed = false,
  full = false,
  length,
  across = false,
  float = true,
}: {
  done: number;
  total: number;
  /** Something is still owed, so a whole count is not finished: the level stays slate. */
  owed?: boolean;
  /** S-325: a filed case is whole, with nothing left to count: the tube is full in the success ink, with no float. */
  full?: boolean;
  /** Its length in points. Without one it is as long as the row it stands in is tall. */
  length?: number;
  /** One piece of a FlowBar: it lies on the page and fills from the left. */
  across?: boolean;
  /** False in the FlowBar pieces that do not hold the bar's one float, and on a filed case's page. */
  float?: boolean;
}) {
  const t = useTheme();
  const { f, bead, whole } = tubeState(done, total, { filed: full, owed });
  const ink = whole ? roles(t).success.ink : roles(t).neutral.ink;
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        ...(across
          ? { flexGrow: 1, height: tube.track }
          : { width: tube.track, minHeight: 2 * INSET, ...(length ? { height: length } : { alignSelf: "stretch" }) }),
        borderRadius: tube.radius,
        backgroundColor: full ? ink : across ? t.flowTrack : t.raised,
      }}
    >
      {full ? null : (
        <>
          {/* S-050: what holds the level is laid over the tube and never changes with it. A percentage height inside a box sized
              only by stretching made iOS grow a collapsed section to a tall block once one item was ticked (owner, run 137). */}
          <RailFill
            f={f}
            across={across}
            style={{
              backgroundColor: ink,
              // Where no float stands on it, the end of the level is round as the tube's own ends are.
              ...(bead && float
                ? null
                : across
                  ? { borderTopRightRadius: tube.radius, borderBottomRightRadius: tube.radius }
                  : { borderTopLeftRadius: tube.radius, borderTopRightRadius: tube.radius }),
            }}
          />
          {bead && float ? (
            <FloatTravel f={f} across={across} size={FLOAT} style={{ borderRadius: FLOAT / 2, alignItems: "center", justifyContent: "center", backgroundColor: across ? t.bg : t.surface }}>
              <View style={{ width: tube.float, height: tube.float, borderRadius: INSET, backgroundColor: t.accent }} />
            </FloatTravel>
          ) : null}
        </>
      )}
    </View>
  );
}
