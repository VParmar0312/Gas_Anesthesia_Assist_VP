import React from "react";
import { useWindowDimensions, View } from "react-native";
import { Pressable } from "../../features/Pressable";
import { AX1, metrics, rowFill } from "../../constants/theme";
import { Icon, scaledIconSize } from "./Icon";
import { s } from "./styles";
import { useGlove, useTheme } from "./theme";
import { Txt } from "./Txt";
/** The width the mark and its gap take beside the words: none from AX1, where the mark stands above them (S-424). */
export const checkSide = (fontScale: number) => (fontScale >= AX1 ? 0 : scaledIconSize(24, fontScale) + s.check.gap);
export function Check({
  label,
  spoken,
  labelNode,
  checked,
  onPress,
  disabled = false,
  flat = false,
  round = false,
}: {
  label: string;
  /** The spoken name when the visible label alone does not tell this tick from the others; it contains the label. */
  spoken?: string;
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
  /**
   * U3.6 fix pass (native feel): the list-selection idiom instead of a check box: an empty circle, then the filled
   * circle with a checkmark (SF checkmark.circle.fill on the iPhone, Icon's Lucide fallback on the web), as iOS marks
   * a chosen row in an editing list. The Wrap up sheet's include control.
   */
  round?: boolean;
}) {
  const t = useTheme();
  const glove = useGlove();
  // The mark was a Text glyph that grew with the text size; the Icon grows with it too (1x to 2x), as in Row and Chip.
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= AX1;
  const ink = checked ? t.accent : t.muted;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      aria-disabled={disabled}
      accessibilityLabel={spoken ?? label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.check,
        flat && s.checkFlat,
        glove && { minHeight: metrics.gloveTarget },
        // S-424: from AX1 the mark, as large as it is by then, stands above the words, which take the whole width.
        stacked && { flexDirection: "column", alignItems: "flex-start" },
        !flat && {
          borderColor: checked ? t.accent : t.controlLine,
          backgroundColor: t.surface,
        },
        // U1.7: press state only. A disabled row keeps its full-contrast look (Room preparation disables every item in
        // a previous-day session; dimming the labels there drops them to about 1.9:1).
        pressed && !disabled && { opacity: 0.75 },
      ]}
    >
      {round ? (
        <Icon name={checked ? "done" : "circle"} size={24} color={ink} scale={fontScale} />
      ) : (
        <Icon name={checked ? "square-check" : "square"} size={24} color={ink} scale={fontScale} />
      )}
      <View style={stacked ? { alignSelf: "stretch" } : rowFill}>{labelNode ?? <Txt>{label}</Txt>}</View>
    </Pressable>
  );
}
