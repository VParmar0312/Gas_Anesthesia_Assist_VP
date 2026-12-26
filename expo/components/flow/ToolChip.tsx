import React, { useState } from "react";
import { Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "../../features/Pressable";
import { useGlove, useTheme } from "../ui";
import { useCapsule } from "../ui/useCapsule";
import { Icon } from "../ui/Icon";
import { metrics, roles, textRoles, typeScale } from "../../constants/theme";
import { provenance } from "./model";

/** Above and under the words, so two lines of them clear the chip's line. */
const CHIP_PAD_V = 4;

/**
 * A calculator that serves this item or this case (04 §5.4). `detail` is the input Gas already has ("70 kg");
 * `needs` names the one it lacks. The chip opens the tool; it never shows a result it did not get from the tool.
 */
export function ToolChip({
  name,
  detail,
  needs,
  label,
  opens = "calculator",
  suggested = false,
  onPress,
}: {
  name: string;
  /** S-054: a chip may open a reading page (an item added from the Library) instead of a calculator. */
  opens?: "calculator" | "page";
  /** The tool's full title for a screen reader when `name` is a short form. */
  label?: string;
  detail?: string;
  needs?: string;
  /** S-004 (spec 05 §5, rank 5): a tool the case builder suggested; marked as a suggestion (D-60 FR4: purple only). */
  suggested?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { width, fontScale } = useWindowDimensions();
  // C2.2: a chip is never wider than its row. The secondary words that do not fit beside the name go on a line of their
  // own, where the dot that parted them has nothing to part. Measured once per window width and text size, as Segmented.
  const layoutKey = `${width}:${fontScale}:${name}:${detail ?? ""}:${needs ?? ""}`;
  const [wrappedAt, setWrappedAt] = useState<string | null>(null);
  const two = wrappedAt === layoutKey;
  const line = typeScale.subhead.line * fontScale;
  const capsule = useCapsule({ line, floor: glove ? metrics.gloveTarget : metrics.target, padding: 2 * CHIP_PAD_V });
  // U2.3c (S-077, D-60): every chip in a tool row opens a tool, so each has the action's glyph and words; an input the
  // tool still needs is not a hazard, so the chip stays the action and its secondary words say what to add ("· add
  // weight"). Amber is a caution only and always shows the caution icon; purple marks a suggested tool only. C2.2: the
  // outline is every outlined control's (controlLine, 3:1; the action's own line was 1.46:1 on the light page).
  const c = roles(t)[suggested ? "suggested" : "action"];
  const tail = [
    needs ? `add ${needs}` : detail,
    suggested ? provenance.suggested.word : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
  // The spoken label says "Suggested, not yet accepted" once, so its first part leaves the visible word out.
  const heard = needs ? `add ${needs}` : detail;
  const expanded =
    label && !heard && label.toLowerCase().startsWith(name.toLowerCase())
      ? label
      : heard
        ? `${name} · ${heard}`
        : name;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        expanded,
        label !== expanded && label !== name ? label : undefined,
        suggested ? provenance.suggested.spoken : undefined,
        opens === "page" ? "opens page" : "opens calculator",
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      onLayout={capsule.onBox}
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        paddingHorizontal: 12,
        paddingVertical: CHIP_PAD_V,
        borderRadius: capsule.corner,
        borderWidth: 1,
        borderColor: t.controlLine,
        backgroundColor: t.surface,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Icon name={opens === "page" ? "book" : "calculator"} size={16} color={c.ink} />
      <View
        onLayout={capsule.onText}
        style={{
          flexShrink: 1,
          flexDirection: two ? "column" : "row",
          flexWrap: two ? "nowrap" : "wrap",
          alignItems: two ? "flex-start" : "center",
          columnGap: 4,
        }}
      >
        <Text
          style={{
            color: t.text,
            fontSize: typeScale.subhead.size,
            lineHeight: typeScale.subhead.line,
            fontWeight: "600",
          }}
        >
          {name}
        </Text>
        {tail ? (
          <Text
            onLayout={(e) => {
              if (!two && e.nativeEvent.layout.y > line / 2) setWrappedAt(layoutKey);
            }}
            style={{ ...textRoles.secondary, color: c.ink }}
          >
            {two ? tail : `· ${tail}`}
          </Text>
        ) : null}
      </View>
      <Icon name="chevron-right" color={t.muted} />
    </Pressable>
  );
}
