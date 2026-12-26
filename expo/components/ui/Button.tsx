import React, { useContext, useState } from "react";
import { Platform, Text, type TextProps, View } from "react-native";
import { Pressable } from "../../features/Pressable";
import { metrics, radius, typeScale } from "../../constants/theme";
import { BAR_TEXT_MAX_SCALE, s } from "./styles";
import { FilledButtons, useGlove, useTheme } from "./theme";
import { BAR_CAP_MARK } from "./Txt";
import { tapGuard } from "../../utils/tapGuard";
import { useLeaveGuard } from "../../features/useLeaveGuard";

/** S-236: how far inside its 44 pt target a bar button's face is drawn on iOS (the bar shows the middle 36 pt). */
const BAR_FACE_INSET = 3;

/**
 * S-156: the largest text scale of the buttons in a native sheet's pinned footer. At the largest text two full-size
 * buttons above the keyboard left half a line of the note being typed; at twice the size each stays one large line.
 */
export const FooterTextScale = React.createContext<number | undefined>(undefined);
export const FOOTER_TEXT_MAX_SCALE = 2;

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
  once = false,
  capText = false,
  plain = false,
  focal = false,
  wrap = false,
  textMaxScale: ownMaxScale,
  largeTitle,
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
  /** S-319: a second tap within BOUNCE_MS does nothing (Crisis in the bar, which would open its list twice). */
  once?: boolean;
  /**
   * S-138 (7): cap the text at the bar's scale (BAR_TEXT_MAX_SCALE) and offer the large content viewer, without the
   * bar's 44 pt layout: the button keeps its 48 pt target and still grows to the glove target in glove mode (the
   * native capture sheet's Crisis and Discard, which sit in a row that must not wrap).
   */
  capText?: boolean;
  /**
   * U3.3 fix: a borderless text button in the action colour (an iOS text button), for a second action under the one
   * filled primary in a footer ("Log and file now" under "Log case"). Keeps the 48 pt target; not used with danger.
   */
  plain?: boolean;
  /**
   * U4.2 fix pass 7 (hierarchy, S-108): an unfilled button that is still the screen's one focal action (the OR tab's
   * "Case done · log it", where no button is filled): the action colour's label and hairline on the surface ground.
   * Applies only while the button draws subtle; not with danger, plain or selected.
   */
  focal?: boolean;
  /**
   * U4.6 fix (accessibility): a choice chip (Choice) is never wider than its row, so its title (no line cap) wraps onto
   * more lines and at the largest text sizes a long option ("Chloroprocaine with epinephrine") shows whole instead of
   * running off the screen's edge. The title takes the chip's width as it is; the button itself still never shrinks
   * (S-138), it is only capped.
   */
  wrap?: boolean;
  /**
   * U4.6 fix 7 (typography): a Dynamic Type cap for the title (maxFontSizeMultiplier on iOS, the same cap as data-fscap
   * on the web, as BAR_CAP_MARK writes it), set by a choice whose labels must wrap only between words.
   */
  textMaxScale?: number;
  /**
   * C2.R review: what the Large Content Viewer shows for a button whose `textMaxScale` is a fixed cap, not a word fit (a
   * word fit is already as large as its room). A word even where the title is a mark: "More" for "⋯".
   */
  largeTitle?: string;
}) {
  const t = useTheme();
  const glove = useGlove() && !bar;
  const footerMaxScale = useContext(FooterTextScale);
  const textMaxScale = ownMaxScale ?? footerMaxScale;
  // U4.2 fix (S-108): under FilledButtons false (the OR tab's case) a would-be filled primary draws as subtle; plain and
  // danger buttons keep their own look. Every nested component of the case (board questions, inline edits, folds) is
  // covered by the one provider, so none can bring a filled teal button back onto the OR tab.
  const filled = useContext(FilledButtons);
  if (!filled && !plain && !danger) subtle = true;
  const [mayTap] = useState(tapGuard);
  const pressIn = useLeaveGuard();
  const ring = focal && subtle && !danger && !plain && !selected;
  // The button's line: the action colour when selected or focal (D-60: teal is the action, a control), none on a plain
  // or filled button, the rose line on a subtle danger one. The focal label takes the same colour as its hairline.
  const line = selected || ring
    ? t.accent
    : plain
      ? "transparent"
      : subtle
      ? danger
        ? t.tones.rose.line
        : t.line
      : "transparent";
  const ground = plain
    ? "transparent"
    : subtle
      ? selected
        ? t.tones.teal.fill
        : danger
          ? t.tones.rose.fill
          : t.surface
      : danger
        ? t.danger
        : t.accentFill;
  // S-236: the iOS bar draws only the middle 36 pt of its 44 pt items, which cut off this button's outline at the top
  // and bottom. The button keeps its 44 pt target; its face is drawn inside it, whole, with the bar capsule's round ends.
  const inset = bar && !plain && Platform.OS === "ios";
  // S-138 (7): capText caps the text as the bar does, laid over the bar's own cap below, and touches nothing else.
  const textCap: Pick<TextProps, "maxFontSizeMultiplier"> = capText
    ? { maxFontSizeMultiplier: BAR_TEXT_MAX_SCALE }
    : {};
  const wordCap =
    textMaxScale && !bar && !capText
      ? {
          maxFontSizeMultiplier: textMaxScale,
          ...(Platform.OS === "web" ? { dataSet: { fscap: String(textMaxScale) } } : null),
        }
      : null;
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
      onPressIn={pressIn}
      onPress={once ? () => mayTap() && onPress() : onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? 600 : undefined}
      // U1.8 fix (Y-11): the bar text is capped, so iOS shows it large on a long press with Larger Text on.
      {...(bar && Platform.OS === "ios"
        ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title }
        : {})}
      {...(capText && Platform.OS === "ios"
        ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: title }
        : {})}
      {...(largeTitle && Platform.OS === "ios"
        ? { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: largeTitle }
        : {})}
      style={({ pressed }) => [
        s.button,
        fill && { flexGrow: 1 },
        wrap && { maxWidth: "100%" },
        bar && { minHeight: 44, minWidth: 44, paddingVertical: 8, paddingHorizontal: 12 },
        glove && { minHeight: metrics.gloveTarget, paddingVertical: 16 },
        // U3.3 fix (native feel): on the web the browser's own focus ring (a blue the palette does not have, drawn round
        // the first button of a sheet as it opens) is drawn in the theme's focus colour, the accent the focused field's
        // ring uses (Field.tsx). Only the colour changes: the ring still shows wherever the browser shows focus.
        Platform.OS === "web" && { outlineColor: t.accent },
        {
          opacity: disabled ? 0.5 : pressed ? 0.75 : 1,
          // Y-15: a subtle danger button (the OR tab's crisis chips) keeps the crisis tone instead of looking like
          // every other chip.
          backgroundColor: inset ? "transparent" : ground,
          borderColor: inset ? "transparent" : line,
          borderWidth: selected ? 2 : 1,
        },
      ]}
    >
      {inset && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: BAR_FACE_INSET,
            bottom: BAR_FACE_INSET,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: line,
            backgroundColor: ground,
          }}
        />
      )}
      <Text
        maxFontSizeMultiplier={bar ? BAR_TEXT_MAX_SCALE : undefined}
        {...textCap}
        {...(bar || capText ? BAR_CAP_MARK : null)}
        {...wordCap}
        style={{
          // U3.3 fix: the plain button's text is the action colour (D-60: teal is the action).
          color: plain
            ? t.accent
            : ring
            ? line
            : subtle
            ? danger && !selected
              ? t.tones.rose.ink
              : t.text
            : danger
              ? t.bg
              : t.onAccentFill,
          fontSize: glove ? typeScale.body.size : typeScale.callout.size,
          fontWeight: "600",
          // U4.6 fix 7 (typography): a chip's label of several words is left-aligned, so when it wraps its lines break
          // between words and start at one edge. One word (an ASA class) stays centred in its 48 pt chip.
          textAlign: wrap && /\s/.test(title) ? "left" : "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
