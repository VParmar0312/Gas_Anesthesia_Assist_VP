import React from "react";
import { Platform, Pressable, Text } from "react-native";
import { metrics, typeScale } from "../../constants/theme";
import { BAR_TEXT_MAX_SCALE, s } from "./styles";
import { useGlove, useTheme } from "./theme";
export function Button({
  title,
  onPress,
  onLongPress,
  label,
  hint,
  subtle = false,
  danger = false,
  disabled = false,
  selected,
  expanded,
  fill = false,
  bar = false,
}: {
  title: string;
  onPress: () => void;
  /** W-09: a deliberate hold (for example "Repeat last" logs at once); the tap keeps its own action. */
  onLongPress?: () => void;
  /** B-43: the spoken name when the visible title alone is ambiguous ("ASA: 3" for a chip showing "3"). */
  label?: string;
  hint?: string;
  subtle?: boolean;
  danger?: boolean;
  disabled?: boolean;
  selected?: boolean;
  /** B-10: for a Show/Hide button, whether what it shows is open (VoiceOver says "expanded" or "collapsed"). */
  expanded?: boolean;
  /** Y-09 (Y-03 finding 12): grow to the parent's height, so buttons side by side are the same height. */
  fill?: boolean;
  /**
   * U1.8 (Y-11): a button in the stack's bar (the Crisis button). The bar is 44 pt high, so the button keeps the 44 pt
   * minimum target (Apple HIG) with less padding, and glove mode does not grow it past the bar.
   */
  bar?: boolean;
}) {
  const t = useTheme();
  const glove = useGlove() && !bar;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected, expanded }}
      aria-expanded={expanded}
      accessibilityLabel={label}
      accessibilityHint={hint}
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? 600 : undefined}
      // U1.8 fix (Y-11): the bar text is capped, so iOS shows it large on a long press with Larger Text on.
      {...(bar && Platform.OS === "ios"
        ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title }
        : {})}
      style={({ pressed }) => [
        s.button,
        fill && { flexGrow: 1 },
        bar && { minHeight: 44, minWidth: 44, paddingVertical: 8, paddingHorizontal: 12 },
        glove && { minHeight: metrics.gloveTarget, paddingVertical: 16 },
        {
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
          // Y-15: a subtle danger button (the OR tab's crisis chips) keeps the crisis tone instead of looking like
          // every other chip.
          backgroundColor: subtle
            ? selected
              ? t.tones.teal.fill
              : danger
                ? t.tones.rose.fill
                : t.surface
            : danger
              ? t.danger
              : t.accent,
          borderColor: selected
            ? t.accent
            : subtle
              ? danger
                ? t.tones.rose.line
                : t.line
              : "transparent",
          borderWidth: selected ? 2 : 1,
        },
      ]}
    >
      <Text
        maxFontSizeMultiplier={bar ? BAR_TEXT_MAX_SCALE : undefined}
        style={{
          color: subtle
            ? danger && !selected
              ? t.tones.rose.ink
              : t.text
            : danger
              ? t.bg
              : t.onAccent,
          fontSize: glove ? typeScale.body.size : typeScale.callout.size,
          fontWeight: "600",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
