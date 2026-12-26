import React, { useState } from "react";
import { Text, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import { metrics, roles, textRoles } from "../../constants/theme";
import { Icon, type IconName } from "./Icon";
import { PressableScale } from "./PressableScale";
import { useGlove, useTheme } from "./theme";
import { useLeading } from "./useLeading";

/**
 * U1.7 (B-15): a pill. Pressable, it is a 48-pt target (64 in glove mode) that reports whether it is selected; a
 * selected chip takes the action role and a check mark, so the state is not carried by colour alone (04 §8 rule 3).
 * Never purple (purple means Suggested only, D-60). A border or a fill, never both (04 §2.5): a pressable chip is
 * outlined, a selected chip is filled (its border stays transparent so the size does not change), and a static chip is
 * a slate fill with no border, no press state and no button role, so it does not look tappable.
 *
 * In a row of pressable chips a static chip keeps their height: its fill sits centred in an invisible box as tall as
 * a chip's target (48 pt, 64 in glove mode), so its label lines up with theirs. The box, not the fill, starts at the
 * row's leading edge: a chip's own alignSelf overrides the parent's alignItems, so a parent could not centre it.
 *
 * Large text: once the chip grows past its one-line height (the label wraps, or Dynamic Type makes one line taller),
 * the corners drop from the pill radius to the control radius (12), equal to the side padding, so the outline never
 * crosses the text. The leading mark grows with the font scale (Icon `scale`, 1x to 2x) so it stays legible.
 */
export function Chip({
  label,
  icon,
  selected,
  onPress,
  runs,
}: {
  label: string;
  icon?: IconName;
  /** A toggle chip; leave out for a chip that only acts. */
  selected?: boolean;
  onPress?: () => void;
  /**
   * U4.8 fix (typography): the label drawn as runs of text with their own roles (a value in the numeral role, its unit
   * lighter, a time muted: content/sharedValues.ts), inside the chip's one body-role line. `label` stays the spoken
   * name. Leave out to draw `label` as it is.
   */
  runs?: React.ReactNode;
}) {
  const t = useTheme();
  const glove = useGlove();
  const c = roles(t);
  const { fontScale } = useWindowDimensions();
  const on = selected === true;
  const padV = 4;
  // C1.3: the label takes the iOS leading below AX1 (16/21); from AX1 up it keeps the reading leading.
  const labelLine = useLeading(textRoles.body.fontSize);
  // The height of one line at the default text size; taller than that, a full pill radius would cut into the text.
  const target = onPress ? (glove ? metrics.gloveTarget : metrics.target) : 0;
  const oneLine = Math.max(target, labelLine + 2 * padV);
  const [tall, setTall] = useState(false);
  const onLayout = (e: LayoutChangeEvent) => setTall(e.nativeEvent.layout.height > oneLine + 1);
  const style = {
    alignSelf: "flex-start" as const,
    maxWidth: "100%" as const,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: padV,
    borderRadius: tall ? metrics.radius.control : metrics.radius.pill,
  };
  const ink = on ? c.action.ink : onPress ? t.text : c.neutral.ink;
  const body = (
    <>
      {on ? (
        <Icon name="tick" color={ink} scale={fontScale} />
      ) : icon ? (
        <Icon name={icon} color={t.muted} scale={fontScale} />
      ) : null}
      <Text style={{ ...textRoles.body, lineHeight: labelLine, flexShrink: 1, color: ink, fontWeight: on ? "600" : "400" }}>{runs ?? label}</Text>
    </>
  );
  if (!onPress)
    return (
      <View
        style={{
          alignSelf: "flex-start",
          maxWidth: "100%",
          minHeight: glove ? metrics.gloveTarget : metrics.target,
          justifyContent: "center",
        }}
      >
        <View onLayout={onLayout} style={[style, { backgroundColor: c.neutral.fill }]}>
          {body}
        </View>
      </View>
    );
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={runs ? label : undefined}
      accessibilityState={selected === undefined ? undefined : { selected: on }}
      aria-pressed={selected}
      onPress={onPress}
      onLayout={onLayout}
      style={[
        style,
        {
          minHeight: target,
          minWidth: metrics.target,
          borderWidth: 1,
          borderColor: on ? "transparent" : t.line,
          backgroundColor: on ? c.action.fill : "transparent",
        },
      ]}
    >
      {body}
    </PressableScale>
  );
}
