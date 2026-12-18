import React from "react";
import { Pressable, Text, View } from "react-native";
import { metrics } from "../../constants/theme";
import { s } from "./styles";
import { useGlove, useTheme } from "./theme";
import { Txt } from "./Txt";
export function Check({
  label,
  labelNode,
  checked,
  onPress,
  disabled = false,
  flat = false,
}: {
  label: string;
  /** M-10: a richer rendering of the same text (for example highlighted doses); `label` stays the spoken label. */
  labelNode?: React.ReactNode;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
  /**
   * Y-05a: a row inside a panel that already draws a box. No box of its own and no side padding, so the text gets the
   * 34 px the inner box took (about one word more per line at 393 px). Same minimum height, same tap behaviour; the
   * ☐ / ☑ mark carries the state, as the box colour did.
   */
  flat?: boolean;
}) {
  const t = useTheme();
  const glove = useGlove();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[
        s.check,
        flat && s.checkFlat,
        glove && { minHeight: metrics.gloveTarget },
        !flat && {
          borderColor: checked ? t.accent : t.line,
          backgroundColor: t.surface,
        },
      ]}
    >
      <Text style={{ color: checked ? t.accent : t.muted, fontSize: 22 }}>
        {checked ? "☑" : "☐"}
      </Text>
      <View style={{ flex: 1 }}>{labelNode ?? <Txt>{label}</Txt>}</View>
    </Pressable>
  );
}
