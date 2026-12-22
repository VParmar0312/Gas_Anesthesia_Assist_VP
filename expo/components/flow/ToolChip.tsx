import React from "react";
import { Text } from "react-native";
import { Pressable } from "../../features/Pressable";
import { useGlove, useTheme } from "../ui";
import { BookOpen, Calculator, ChevronRight } from "../ui/icons";
import { metrics, roles, textRoles, typeScale } from "../../constants/theme";
import { provenance } from "./model";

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
  // U2.3c (S-077, D-60): every chip in a tool row opens a tool, so each has the action's outline; an input the tool
  // still needs is not a hazard, so the chip stays the action and its secondary words say what to add ("· add
  // weight"). Amber is a caution only and always shows the caution icon; purple marks a suggested tool only.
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
      style={({ pressed }) => ({
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: t.surface,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {opens === "page" ? (
        <BookOpen size={15} color={c.ink} strokeWidth={2} />
      ) : (
        <Calculator size={15} color={c.ink} strokeWidth={2} />
      )}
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
        <Text style={{ ...textRoles.secondary, color: c.ink }}>
          · {tail}
        </Text>
      ) : null}
      <ChevronRight size={15} color={t.muted} strokeWidth={2} />
    </Pressable>
  );
}
