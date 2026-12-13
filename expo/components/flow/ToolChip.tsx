import React from "react";
import { Pressable, Text } from "react-native";
import { useGlove, useTheme } from "../ui";
import { Calculator, ChevronRight } from "../ui/icons";
import { metrics, roles } from "../../constants/theme";

/**
 * A calculator that serves this item or this case (04 §5.4). `detail` is the input Gas already has ("70 kg");
 * `needs` names the one it lacks. The chip opens the tool; it never shows a result it did not get from the tool.
 */
export function ToolChip({
  name,
  detail,
  needs,
  label,
  onPress,
}: {
  name: string;
  /** The tool's full title for a screen reader when `name` is a short form. */
  label?: string;
  detail?: string;
  needs?: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const glove = useGlove();
  const c = roles(t)[needs ? "caution" : "action"];
  const tail = needs ? `add ${needs}` : detail;
  const visible = tail ? `${name} · ${tail}` : name;
  const expanded =
    label && !tail && label.toLowerCase().startsWith(name.toLowerCase())
      ? label
      : visible;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        expanded,
        label !== expanded && label !== name ? label : undefined,
        "opens calculator",
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      style={{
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
      }}
    >
      <Calculator size={15} color={c.ink} strokeWidth={2} />
      <Text
        style={{
          color: t.text,
          fontSize: 15,
          lineHeight: 22,
          fontWeight: "600",
        }}
      >
        {name}
      </Text>
      {tail ? (
        <Text style={{ color: c.ink, fontSize: 13, lineHeight: 19 }}>
          · {tail}
        </Text>
      ) : null}
      <ChevronRight size={15} color={t.muted} strokeWidth={2} />
    </Pressable>
  );
}
