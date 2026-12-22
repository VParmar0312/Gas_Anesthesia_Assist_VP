/**
 * U4.8 (S-092, D-108): the chip a calculator's weight, height, age or sex field shows when another calculator's value
 * is kept (content/sharedValues.ts): the value, its unit and the time it was typed ("70 kg · entered 2:14 PM"; its day
 * too when not today, "entered yesterday 2:14 PM": fix b), with "Check against the chart" beside it. A tap fills that one field; nothing is filled unasked. Drawn only while the
 * preference "Offer these values in other tools" (D-108) is on. Outlined and neutral (kit Chip): purple means Suggested
 * only (D-60).
 *
 * U4.8 fix (typography, rule 3): the number is the hero, so the chip sets it in the numeral role (tabular, 600), its
 * unit at the body weight (400) and "· entered 2:14 PM" in the secondary text colour. A worded value (sex) is not a
 * number, so it takes the body role at 600 (numeral roles are for numbers, 04 §2.4).
 *
 * U4.8 fix (hierarchy): "Clear shared values" is a small secondary link at the end of the first chip row, after "Check
 * against the chart", so the tool's own "Reset inputs" stays its one tertiary action.
 */
import React, { useEffect, useSyncExternalStore } from "react";
import { Text, View } from "react-native";
import { Chip, PressableScale, Txt, useGlove, useTheme } from "../components/ui";
import { metrics, textRoles } from "../constants/theme";
import { usePreference } from "../services/data";
import {
  NBSP,
  clearShared,
  offerFor,
  snapshot,
  subscribe,
  type Offer,
  type ToolLike,
} from "../content/sharedValues";

/**
 * The preference, read once per panel; re-renders when a kept value changes (another tool, Clear shared values). With
 * the preference off nothing is kept: a value left from before it was turned off elsewhere (a restore) is forgotten.
 */
export function useSharedValues(): boolean {
  const on = usePreference("shareToolValues") === "on";
  useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (!on) clearShared();
  }, [on]);
  return on;
}

/** The chip's words in their roles: value (numeral, or body 600 for a word), unit (body 400), time (muted). */
function ChipRuns({ offer }: { offer: Offer }) {
  const t = useTheme();
  const numeric = /^\d/.test(offer.value);
  return (
    <>
      <Text style={numeric ? { ...textRoles.numeral, color: t.text } : { ...textRoles.body, fontWeight: "600", color: t.text }}>
        {offer.value}
      </Text>
      {offer.unit ? (
        <Text style={{ ...textRoles.body, fontWeight: "400", color: t.text }}>{`${NBSP}${offer.unit}`}</Text>
      ) : null}
      {/* Fix (AX5): the dot is held to the unit (or the worded value) by a no-break space, so a wrapped chip never
          starts a line with an orphan "·"; the line breaks after it, before "entered". */}
      <Text style={{ ...textRoles.body, color: t.muted }}>{`${NBSP}· ${offer.when}`}</Text>
    </>
  );
}

/**
 * The small "Clear shared values" link: secondary size, action colour, the full target height of the row, and a hit
 * slop so the touch target is at least 44 pt on every side of the words (fix: target).
 */
function ClearLink() {
  const t = useTheme();
  const glove = useGlove();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={clearShared}
      hitSlop={8}
      style={{ minHeight: glove ? metrics.gloveTarget : metrics.target, justifyContent: "center" }}
    >
      <Text style={{ ...textRoles.secondary, color: t.accent }}>Clear shared values</Text>
    </PressableScale>
  );
}

/** The chip for one field or choice, or nothing. `fill` is the panel's own change for that field. */
export function SharedValueChip({
  on,
  tool,
  id,
  current,
  fill,
  clear = false,
}: {
  on: boolean;
  tool: ToolLike;
  id: string;
  current: string;
  fill: (value: string) => void;
  /** The first chip row of the panel ends with the "Clear shared values" link (firstOffered). */
  clear?: boolean;
}) {
  const offer = on ? offerFor(tool, id, current) : null;
  if (!offer) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12 }}>
      <Chip label={offer.label} runs={<ChipRuns offer={offer} />} onPress={() => fill(offer.fill)} />
      <Txt muted size={13}>
        Check against the chart
      </Txt>
      {clear ? <ClearLink /> : null}
    </View>
  );
}
