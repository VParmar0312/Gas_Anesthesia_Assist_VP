import React, { useContext, useState } from "react";
import { Platform, Text, type TextProps, useWindowDimensions, View } from "react-native";
import { AX1, metrics, radius, typeScale } from "../../constants/theme";
import { textWidthEstimate, titleFitCap } from "../../content/toolLive";
import { PressableScale } from "./PressableScale";
import { BAR_TEXT_MAX_SCALE, s } from "./styles";
import { FilledButtons, useGlove, useTheme } from "./theme";
import { BAR_CAP_MARK, largeContent, useOnCrisisScreen } from "./Txt";
import { useCapsule } from "./useCapsule";
import { usePageWidth } from "./usePageWidth";
import { tapGuard } from "../../utils/tapGuard";

/** S-236: how far inside its 44 pt target a bar button's face is drawn on iOS (the bar shows the middle 36 pt). */
const BAR_FACE_INSET = 3;

/**
 * S-156: the largest text scale of the buttons in a native sheet's pinned footer. At the largest text two full-size
 * buttons above the keyboard left half a line of the note being typed; at twice the size each stays one large line.
 */
export const FooterTextScale = React.createContext<number | undefined>(undefined);
export const FOOTER_TEXT_MAX_SCALE = 2;

/**
 * C2.2 (T-C2.2, craft program §3.2): the largest text scale of the buttons in a screen's pinned footer, set by Screen
 * (components/ui/index.tsx) round what ScreenFooter hands it. The docked button is always one line: "Case done · log it"
 * took two at the largest text, and the footer with the tab bar stood over a third of an iPhone SE.
 */
export const DockedTextScale = React.createContext<number | undefined>(undefined);
export const DOCKED_TEXT_MAX_SCALE = 1.35;

/** The sides of a full-width button in a card: the page's 20 pt, the card's 16 pt, then its own padding and border. */
const PAGE_AND_CARD = 2 * 20 + 2 * 16;
const BUTTON_INSET = 2 * 16 + 2 * 1;
/** One line of a label with no line height of its own, in ems (SF about 1.19). */
const LINE_EM = 1.2;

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
   * filled primary in a footer ("Log and file now" under "Log case"). Keeps the 48 pt target. S-888 (78): with danger it is the
   * same in the danger colour: Discard, which stands beside Crisis, and only Crisis is to look like Crisis.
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
  const dockedMaxScale = useContext(DockedTextScale);
  const onCrisis = useOnCrisisScreen();
  const { fontScale } = useWindowDimensions();
  const page = usePageWidth();
  const [width, setWidth] = useState(0);
  const size = glove ? typeScale.body.size : typeScale.callout.size;
  // C2.2: a pinned footer's cap: 1.35x on a screen (it wins there), 2x in the native sheet.
  const pinnedMaxScale = dockedMaxScale ?? footerMaxScale;
  // C2.2: from AX1 a label's longest word stays whole ("everywhere", "Disconnect"), as a choice's does. The room is a
  // card's on this page; a `fill` button is as wide as its share of a row, whatever its words, so there it is measured.
  // A Crisis or destructive button, and every button on a crisis screen, keeps the size it had (C9 owns those pages).
  const wordFit =
    fontScale >= AX1 && !danger && !onCrisis
      ? titleFitCap(title, (fill && width ? width : page - PAGE_AND_CARD) - BUTTON_INSET, size)
      : undefined;
  const caps = [ownMaxScale ?? wordFit, ownMaxScale === undefined ? pinnedMaxScale : dockedMaxScale].filter((n) => n !== undefined);
  const textMaxScale = caps.length ? Math.min(...caps) : undefined;
  // U4.2 fix (S-108): under FilledButtons false (the OR tab's case) a would-be filled primary draws as subtle; plain and
  // danger buttons keep their own look. Every nested component of the case (board questions, inline edits, folds) is
  // covered by the one provider, so none can bring a filled teal button back onto the OR tab.
  const filled = useContext(FilledButtons);
  if (!filled && !plain && !danger) subtle = true;
  const [mayTap] = useState(tapGuard);
  const ring = focal && subtle && !danger && !plain && !selected;
  // C2.2: an option of a set (it says whether it is chosen) stays an outline until it is, so it never looks like the tinted
  // secondary button, which acts.
  const option = selected !== undefined;
  // S-108: where no button is filled, a second action is not tinted either, or it would outweigh the focal one, which is an
  // outline there: it takes the surface, a control's line and the text colour. A text button takes the text colour too, so
  // Cancel in teal does not lead over Save beside it.
  const outlined = option || !filled;
  // C2.2: the filled primary, 4 pt taller than every other button. Not a red one (the native sheet's Crisis keeps its size),
  // not in a bar, and not on a crisis screen, where no control changes size.
  const primary = !subtle && !plain && !danger && !bar && !onCrisis;
  // The button's line: the action colour when selected or focal (D-60: teal is the action, a control), none on a plain
  // or filled button, the rose line on a subtle danger one. The focal label takes the same colour as its hairline. C2.2: an
  // option's line is a control's (3:1); a secondary button is its tint alone, and takes the line where the edges return.
  const line = selected || ring
    ? t.accent
    : plain
      ? "transparent"
      : subtle
      ? danger
        ? t.tones.rose.line
        : outlined || t.containerEdge
          ? t.controlLine
          : "transparent"
      : "transparent";
  const ground = plain
    ? "transparent"
    : subtle
      ? selected
        ? t.tones.teal.fill
        : danger
          ? t.tones.rose.fill
          : outlined || ring
            ? t.surface
            : t.secondaryFill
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
  // C2.2: a capsule while the label is one line, a 12 pt corner once it wraps.
  const scale = Math.min(fontScale, bar || capText ? BAR_TEXT_MAX_SCALE : (textMaxScale ?? fontScale));
  const edge = selected ? 2 : 1;
  const padV = glove ? 16 : bar ? 8 : 12;
  const capsule = useCapsule({
    line: LINE_EM * size * scale,
    floor: glove ? metrics.gloveTarget : metrics.primaryTarget,
    padding: 2 * (padV + 1),
    guess: textWidthEstimate(title, size * scale) > page - PAGE_AND_CARD + 2 * 16 - BUTTON_INSET,
  });
  // C2.2 (lead's decision): the native sheet's filled Crisis, the one filled red button with capText, keeps its look: the
  // control's 12 pt corner at its 48 pt, not a capsule.
  const corner = capText && danger && !subtle ? radius.control : capsule.corner;
  const wordCap =
    textMaxScale && !bar && !capText
      ? {
          maxFontSizeMultiplier: textMaxScale,
          ...(Platform.OS === "web" ? { dataSet: { fscap: String(textMaxScale) } } : null),
        }
      : null;
  return (
    <PressableScale
      // C3.2: the filled primary also shrinks; no other button does.
      scale={primary}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected, expanded }}
      aria-expanded={expanded}
      accessibilityLabel={label}
      accessibilityHint={hint}
      aria-pressed={selected}
      aria-disabled={disabled}
      disabled={disabled}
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
      // C2.2: so is a label held down by its pinned footer (a screen's, or the native sheet's).
      {...(pinnedMaxScale !== undefined && pinnedMaxScale < fontScale ? largeContent(largeTitle ?? title) : {})}
      onLayout={(e) => {
        capsule.onBox(e);
        if (fill) setWidth(e.nativeEvent.layout.width);
      }}
      style={[
        s.button,
        primary && { minHeight: metrics.primaryTarget },
        fill && { flexGrow: 1 },
        wrap && { maxWidth: "100%" },
        bar && { minHeight: 44, minWidth: 44, paddingVertical: 8, paddingHorizontal: 12 },
        glove && { minHeight: metrics.gloveTarget, paddingVertical: 16 },
        // C2.2: a capsule taller than it is wide is an egg (Log's "⋯", 50 by 64), so a button that acts is at least as wide
        // as it is tall. Not an option (ASA 1 to 6 share a row), nor a red button or one on a crisis screen.
        glove && !option && !danger && !onCrisis && { minWidth: metrics.gloveTarget },
        // U3.3 fix (native feel): on the web the browser's own focus ring (a blue the palette does not have, drawn round
        // the first button of a sheet as it opens) is drawn in the theme's focus colour, the accent the focused field's
        // ring uses (Field.tsx). Only the colour changes: the ring still shows wherever the browser shows focus.
        Platform.OS === "web" && { outlineColor: t.accent },
        {
          // Y-15: a subtle danger button (the OR tab's crisis chips) keeps the crisis tone instead of looking like
          // every other chip.
          backgroundColor: inset ? "transparent" : ground,
          borderColor: inset ? "transparent" : line,
          borderWidth: edge,
          borderRadius: corner,
        },
        // C2.2: the chosen option's second point of line comes out of its padding, so choosing moves nothing.
        selected && { paddingVertical: padV - 1, paddingHorizontal: 16 - 1 },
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
        onLayout={capsule.onText}
        maxFontSizeMultiplier={bar ? BAR_TEXT_MAX_SCALE : undefined}
        {...textCap}
        {...(bar || capText ? BAR_CAP_MARK : null)}
        {...wordCap}
        style={{
          // U3.3 fix: the plain button's text is the action colour (D-60: teal is the action), but not on OR (above).
          color: plain
            ? filled
              ? t.accent
              : t.text
            : ring
            ? line
            : subtle
            ? danger && !selected
              ? t.tones.rose.ink
              : outlined
                ? t.text
                : t.tones.teal.ink
            : danger
              ? t.bg
              : t.onAccentFill,
          fontSize: size,
          fontWeight: "600",
          // U4.6 fix 7 (typography): a chip's label of several words is left-aligned, so when it wraps its lines break
          // between words and start at one edge. One word (an ASA class) stays centred in its 48 pt chip.
          textAlign: wrap && /\s/.test(title) ? "left" : "center",
          ...(plain && danger ? { color: t.danger } : null),
        }}
      >
        {title}
      </Text>
    </PressableScale>
  );
}
