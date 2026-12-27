import React, { useRef } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { useTheme } from "../ui";
import { roles, tube } from "../../constants/theme";
import { tubeState } from "./model";
import { FloatTravel, RailFill } from "./SectionMotion";

/** Half the float: the fill's level is the float's middle, so the float stands whole inside the tube at 0 and at 1. */
const INSET = tube.float / 2;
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
  const room = useRef(0);
  // Only a float that is drawn has a way to go: the Log's tubes, 30 to a page with nothing to count, are not measured.
  const measure = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    room.current = (across ? width : height) - 2 * INSET;
  };
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={bead && float ? measure : undefined}
      style={{
        ...(across
          ? { flexGrow: 1, height: tube.track, flexDirection: "row-reverse", paddingHorizontal: INSET }
          : { width: tube.track, paddingVertical: INSET, ...(length ? { height: length } : { alignSelf: "stretch" }) }),
        borderRadius: tube.radius,
        backgroundColor: full ? ink : across ? t.flowTrack : t.raised,
      }}
    >
      {full ? null : (
        <>
          {/* S-050: flex weights, not a percentage height. A percentage height inside a box sized only by stretching made
              iOS grow a collapsed section to a tall block once one item was ticked (owner, run 137); with nothing ticked
              the fill was 0% and the section collapsed normally. */}
          <View style={{ flexGrow: 1 - f, flexBasis: 0 }} />
          {bead && float ? (
            // It takes no room of its own, so it never moves the level it stands on.
            <View style={{ zIndex: 1, ...(across ? { width: 0 } : { height: 0 }) }}>
              <FloatTravel
                f={f}
                room={room}
                across={across}
                style={{
                  position: "absolute",
                  top: across ? (tube.track - FLOAT) / 2 : -FLOAT / 2,
                  left: across ? -FLOAT / 2 : (tube.track - FLOAT) / 2,
                  width: FLOAT,
                  height: FLOAT,
                  borderRadius: FLOAT / 2,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: across ? t.bg : t.surface,
                }}
              >
                <View style={{ width: tube.float, height: tube.float, borderRadius: INSET, backgroundColor: t.accent }} />
              </FloatTravel>
            </View>
          ) : null}
          {/* U2.4: the fill keeps its flex weight and grows from its old fraction to the new one (SectionMotion). */}
          <RailFill
            f={f}
            across={across}
            style={{
              flexGrow: f,
              flexBasis: 0,
              backgroundColor: ink,
              // Where no float stands on it, the end of the level is round as the tube's own ends are.
              ...(bead && float
                ? null
                : across
                  ? { borderTopRightRadius: tube.radius, borderBottomRightRadius: tube.radius }
                  : { borderTopLeftRadius: tube.radius, borderTopRightRadius: tube.radius }),
            }}
          />
          {/* The level's foot, under the inset the float needs at the end of the tube. */}
          {f > 0 ? (
            <View
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                ...(across
                  ? { top: 0, width: INSET, borderTopLeftRadius: tube.radius }
                  : { right: 0, height: INSET, borderBottomRightRadius: tube.radius }),
                borderBottomLeftRadius: tube.radius,
                backgroundColor: ink,
              }}
            />
          ) : null}
        </>
      )}
    </View>
  );
}
