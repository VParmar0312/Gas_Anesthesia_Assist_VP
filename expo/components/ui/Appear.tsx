import React, {
  PropsWithChildren,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  Animated,
  Platform,
  View,
  useWindowDimensions,
} from "react-native";
import { feel } from "../../services/haptics";
import { AX1, metrics, nestedRadius, radius, rowFill, space, textRoles, Tone } from "../../constants/theme";
import { titleFitCap } from "../../content/toolLive";
import { Button } from "./Button";
import { CautionGlyph, CrisisLook, OnSurface } from "./Card";
import { easing } from "./easing";
import { Icon, scaledIconSize } from "./Icon";
import { MotionFold } from "./Motion";
import { PressableScale } from "./PressableScale";
import { ACCESSIBILITY_SCALE } from "./Row";
import { s } from "./styles";
import { useMotionEngine } from "./StaticScope";
import { useGlove, useTheme } from "./theme";
import { Txt } from "./Txt";
import { PAGE_SIDES } from "./useFactLines";
import { usePageWidth } from "./usePageWidth";
import { useReducedMotion } from "./useReducedMotion";
/**
 * Y-12 (ops/design/MOTION-HAPTICS.md): content that appears after a tap (a saved or failed notice, an opened accordion)
 * fades in over metrics.motion.settleMs (160 ms, under the spec's 200 ms); with Reduce Motion it is simply there.
 * Opacity only: nothing moves, and the text can be read from the first frame by VoiceOver.
 */
export function Appear({ children, gap }: PropsWithChildren<{ gap?: number }>) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    Animated.timing(opacity, {
      toValue: 1,
      duration: metrics.motion.settleMs,
      easing: easing("enter"),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [opacity, reduced]);
  // C3.1: with no engine, as in a StaticScope, it is a plain view, there at once.
  if (useMotionEngine() === null) return <View style={{ gap }}>{children}</View>;
  return <Animated.View style={{ opacity, gap }}>{children}</Animated.View>;
}
/** How far a changed line rises into place, in points. */
export const RISE_PT = 6;
/**
 * U3.3 (S-005): a line whose words change after a tap (the confirmation card's "Counts toward" line, once a reopened
 * answer changes what the case counts toward) fades in and rises RISE_PT into place over metrics.motion.settleMs. The
 * caller keys it by its text, so it plays once per new line. With Reduce Motion it is simply there. RN Animated only.
 */
export function Rise({ children }: PropsWithChildren) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration: metrics.motion.settleMs,
      easing: easing("enter"),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [progress, reduced]);
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [RISE_PT, 0],
  });
  if (useMotionEngine() === null) return <View>{children}</View>;
  return (
    <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}
/**
 * A short message in the page. C2.3 (T-C2.3): three tones, told apart by fill and mark, with no leading bar: a note (scope,
 * context, a confirmation) on `raised` with a muted info mark; a caution on amber with the caution mark; an error on rose
 * with the octagon. The palette's edge returns in increased contrast and OR-dim, where the three fills are one. Under
 * CrisisLook it is drawn as it was before C2.3.
 */
export function Notice({
  children,
  error = false,
  appear = false,
  caution = false,
  icon,
  glyph = true,
}: PropsWithChildren<{
  error?: boolean;
  /** Y-12: the notice answers a tap (saved, undone, failed); it fades in. Notices present when a screen opens do not. */
  appear?: boolean;
  /**
   * U2.3c (S-077, D-60): amber with the caution icon, only when the caller says the text is a caution (a limit of the
   * tool, identifiers removed before saving, a detail still needed, a step that clears saved work). Every other notice
   * (a confirmation such as "Saved." or "Signed in.", or information) is a note. The caller decides;
   * tests/colour-meaning.test.ts lists every notice with its kind, ops/design/FLOWLINE-2.md section 13 the rule for its tone.
   */
  caution?: boolean;
  /** U2.3 (S-077, D-60): an icon before the text, hidden from screen readers; a standing caution passes the caution icon. */
  icon?: ReactNode;
  /**
   * C2.3: false leaves out a note's or an error's mark in a pinned footer, where the notice holds a control, repeats one on
   * the page or has a capped height, and the mark's own line at large text would cost it room. A caution always has its mark.
   */
  glyph?: boolean;
}>) {
  const body = (
    <NoticeBody error={error} caution={caution} icon={icon} glyph={glyph}>
      {children}
    </NoticeBody>
  );
  return appear ? <Appear>{body}</Appear> : body;
}
function NoticeBody({
  children,
  error,
  caution,
  icon: iconProp,
  glyph,
}: PropsWithChildren<{ error: boolean; caution: boolean; icon?: ReactNode; glyph: boolean }>) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const crisis = useContext(CrisisLook);
  // U2.3c (S-077, D-60): an amber notice is a caution, so it always shows the caution icon (colour is never the only
  // signal). A confirmation (caution false) is a note: amber would call a saved or logged case a caution. C2.3: a note
  // and an error have marks of their own, since OR-dim gives the three tones one fill.
  const amber = !error && caution;
  const own =
    crisis || !glyph ? undefined : (
      <Icon name={error ? "error" : "info"} color={error ? t.tones.rose.ink : t.muted} scale={fontScale} />
    );
  const icon = iconProp ?? (amber ? <CautionGlyph /> : own);
  // From the largest standard text size the icon sits above the text, as Row's does, so the text keeps the full width.
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const text =
    typeof children === "string" || typeof children === "number" ? (
      <Txt>{children}</Txt>
    ) : (
      children
    );
  return (
    <View
      accessibilityRole={error ? "alert" : undefined}
      style={{
        ...(crisis
          ? { borderLeftWidth: 3, borderLeftColor: error ? t.danger : amber ? t.warning : t.tones.slate.ink }
          : { borderWidth: t.containerEdge, borderColor: t.line }),
        padding: 16,
        // S-729: at the largest sizes the words need the width more than the sides do.
        paddingHorizontal: fontScale >= AX1 ? 8 : 16,
        borderRadius: 12,
        gap: 8,
        backgroundColor: error
          ? t.tones.rose.fill
          : amber
            ? t.tones.amber.fill
            : crisis
              ? t.tones.slate.fill
              : t.raised,
      }}
    >
      {icon ? (
        <View
          style={{
            flexDirection: stacked ? "column" : "row",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            {icon}
          </View>
          {/* U4.6 fix 8 (accessibility): stacked, the words take the notice's width (the row's flex-start would size
              them to their longest word, which at AX5 runs past the fill). */}
          <View style={stacked ? { gap: 8, alignSelf: "stretch" } : { ...rowFill, gap: 8 }}>{text}</View>
        </View>
      ) : (
        text
      )}
    </View>
  );
}
/**
 * C1.2 (T-C1.2): the fold's one chevron, which turns 0 to 180 degrees as the fold opens (the technique of the case
 * sections' TurnChevron: RN Animated, expandMs). With Reduce Motion it is drawn already turned; so it is with no engine,
 * as in a StaticScope (design rule 12: no animated component is mounted there).
 */
function FoldChevron({ open, color, scale }: { open: boolean; color: string; scale: number }) {
  const reduced = useReducedMotion();
  const still = useMotionEngine() === null;
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    if (reduced || still) {
      turn.setValue(open ? 1 : 0);
      return;
    }
    Animated.timing(turn, {
      toValue: open ? 1 : 0,
      duration: metrics.motion.expandMs,
      easing: easing("move"),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [open, reduced, still, turn]);
  const chevron = <Icon name="chevron-down" color={color} scale={scale} />;
  if (still)
    return (
      <View accessible={false} style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
        {chevron}
      </View>
    );
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  return (
    <Animated.View accessible={false} style={{ transform: [{ rotate }] }}>
      {chevron}
    </Animated.View>
  );
}
/**
 * A fold. C1.2 (T-C1.2, FLOWLINE-2 §1): the header is a container, so it is a fill with no line in light and dark (the
 * surface colour; `raised` and the nested radius inside a Card or a Panel), and the palette's containerEdge puts the
 * 1 pt line back in increased contrast and OR-dim. It draws the title and one trailing chevron that turns, in the
 * tone's ink; no "+" or minus sign. The spoken name is the title; the expanded state says open or closed.
 */
export function Accordion({
  title,
  children,
  tone = "slate",
  icon: iconProp,
  defaultOpen = false,
  disclosure = false,
  peers,
}: PropsWithChildren<{
  title: string;
  tone?: Tone;
  /**
   * U2.3 (S-077, D-60): the section's icon, drawn before the title and hidden from screen readers (the title carries
   * the meaning). An amber fold is a caution and passes the caution icon, so colour is never the only signal.
   */
  icon?: ReactNode;
  defaultOpen?: boolean;
  /**
   * S-215 fix (native feel): a quiet disclosure row in place of the boxed "+ title" control: no border and no fill, the
   * title in the text colour, then a trailing chevron in the tone's ink (down closed, up open), as the OR tab's room
   * control draws its own. The spoken name is the title alone; the expanded state says open or closed. 44 pt target,
   * 64 in glove mode. Opt-in: every other fold keeps the boxed control.
   */
  disclosure?: boolean;
  /**
   * C2.R: the titles of the folds listed with this one, itself included. At the accessibility sizes they share one text
   * size, the one the longest word of all of them needs, so no title in the list reads as a lower heading.
   */
  peers?: readonly string[];
}>) {
  const [open, setOpen] = useState(defaultOpen);
  const glove = useGlove();
  const t = useTheme();
  // U2.3c (D-60): a fold with no tone is slate (a category, not a meaning); an amber fold is a caution and draws the
  // caution icon when the caller passes none.
  const icon = iconProp ?? (tone === "amber" ? <CautionGlyph /> : undefined);
  // From the largest standard text size the icon sits above the title, as Row's does. Below it the title stays beside
  // the icon and drops under it (flexWrap) only when it would not fit on the line, so no word is split to make room.
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const nested = useContext(OnSurface);
  // C2.R (S-863 item 17): the chevron stays in the title's row at every text size, level with its first line. At the
  // accessibility sizes, where it dropped to a line of its own, a title whose longest word is wider than the room beside
  // it is drawn a little smaller, so "preferences," is not split.
  const large = fontScale >= AX1;
  const room = usePageWidth() - PAGE_SIDES - 2 * 16 - (nested ? 2 * 16 : 0) - scaledIconSize(20, fontScale) - 8;
  const cap = large ? titleFitCap((peers ?? [title]).join(" "), room, textRoles.body.fontSize) : undefined;
  const label = <Txt bold maxScale={cap}>{title}</Txt>;
  const firstLine = textRoles.body.lineHeight * Math.min(fontScale, cap ?? fontScale);
  // C3.3: a Fold. What is under it takes its new place at once; the body fades in and the chevron turns.
  if (disclosure)
    return (
      <MotionFold gap={8}>
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={{
            minHeight: glove ? metrics.gloveTarget : 44,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <View style={{ flex: 1 }}>
            <Txt bold>{title}</Txt>
          </View>
          <Icon name={open ? "chevron-up" : "chevron-down"} color={t.tones[tone].ink} scale={fontScale} />
        </PressableScale>
        {open && <Appear gap={space.md}>{children}</Appear>}
      </MotionFold>
    );
  return (
    <MotionFold gap={8}>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={[
          s.button,
          {
            flexDirection: "row",
            alignItems: large ? "flex-start" : "center",
            gap: 8,
            // Concentric corners: 22 on the page; inside a Card or Panel (inset 16) 22 minus the inset, snapped to 8.
            borderRadius: nested ? nestedRadius(16) : radius.card,
            borderCurve: "continuous",
            borderWidth: t.containerEdge,
            borderColor: t.line,
            backgroundColor: nested ? t.raised : t.surface,
          },
        ]}
      >
       <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}>
        {icon ? (
          <View
            style={{
              flexDirection: stacked ? "column" : "row",
              flexWrap: stacked ? "nowrap" : "wrap",
              alignItems: stacked ? "flex-start" : "center",
              gap: 8,
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              aria-hidden
            >
              {icon}
            </View>
            <View style={{ flexGrow: 1, flexShrink: 1 }}>{label}</View>
          </View>
        ) : (
          label
        )}
       </View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={large && !icon ? { marginTop: Math.max(0, (firstLine - scaledIconSize(20, fontScale)) / 2) } : null}
        >
          <FoldChevron open={open} color={t.tones[tone].ink} scale={fontScale} />
        </View>
      </PressableScale>
      {open && <Appear gap={space.md}>{children}</Appear>}
    </MotionFold>
  );
}
export function AsyncButton({
  title,
  label,
  action,
  danger = false,
  subtle = false,
  plain = false,
  disabled = false,
  busyTitle = "Saving…",
  onError,
}: {
  title: string;
  /** D-83: the spoken name when several buttons share a title ("Add item to Before"); it starts with the title. */
  label?: string;
  action: () => Promise<void>;
  danger?: boolean;
  subtle?: boolean;
  /** C2.2: a dismissal beside the action it dismisses. */
  plain?: boolean;
  disabled?: boolean;
  /** C-08a: what the button says while the action runs; "Saving…" unless the action is not a save. */
  busyTitle?: string;
  /**
   * s5-a: given by a button in a pinned footer, whose screen draws the reason in its scrolling content: called with the
   * reason when the action fails and with "" when a new try starts. The button then draws no notice of its own, which at
   * the largest text sizes grew the footer over the whole form.
   */
  onError?: (reason: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const fail = onError ?? setError;
  return (
    <>
      {error && (
        <Notice error appear>
          {error}
        </Notice>
      )}
      <Button
        title={busy ? busyTitle : title}
        label={busy ? undefined : label}
        danger={danger}
        subtle={subtle}
        plain={plain}
        disabled={busy || disabled}
        onPress={() => {
          setBusy(true);
          fail("");
          action()
            .catch((e) => {
              // Y-07a: a failed action is felt as well as read (the error haptic; silent on the web or when off).
              feel("saveFailed");
              fail(e instanceof Error ? e.message : "Action failed");
            })
            .finally(() => setBusy(false));
        }}
      />
    </>
  );
}
