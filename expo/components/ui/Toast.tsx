import React, { useEffect } from "react";
import { AccessibilityInfo, Platform, Text, useWindowDimensions, View, type ViewStyle } from "react-native";
import { AX1, metrics, rowFill, textRoles } from "../../constants/theme";
import { spot } from "../../utils/tapGuard";
import { MESSAGE_SHARE, toastFit } from "../../utils/toastFit";
import { Icon, scaledIconSize } from "./Icon";
import { MotionAppear, MotionPop, MotionReceipt } from "./Motion";
import { PressableScale } from "./PressableScale";
import { useGlove, useTheme } from "./theme";
import { usePageWidth } from "./usePageWidth";
import { useMotionEngine } from "./StaticScope";
import { capAt, largeContent } from "./Txt";

/** 04 §2.5: the one shadow in the app, for floating things; dark schemes use a lighter 1-pt border instead. */
export const FLOATING_SHADOW = "0px 8px 24px rgba(12, 18, 32, 0.12)";

/** The cross that puts a message away (S-437). */
export function CloseMessage({ onPress }: { onPress: () => void }) {
  const glove = useGlove();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Close this message"
      // The second tap of a bounce would land on what was under the message.
      onPress={() => (spot.changed(), onPress())}
      style={{
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        minWidth: metrics.target,
        paddingHorizontal: 12,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name="close" />
    </PressableScale>
  );
}

/**
 * U1.7 (B-15): a short message after an action, with Undo and at most one other action. One floating surface with
 * nothing boxed inside it: the actions are borderless teal text buttons (each at least 48 pt, 64 in glove mode) on the
 * trailing side of the message, and they move under it, still at the trailing edge, when the line is too narrow. It is
 * spoken when it appears (VoiceOver announcement; a polite live region on the web) and fades in over
 * metrics.motion.settleMs, at once with Reduce Motion. C3.2: whoever draws it lets it leave (MotionLeave, MessageFooter):
 * 120 ms, with nothing in it to press or hear; a case logged (`receipt`) rises 8 pt instead and its check pops. It is a plain view, not a native Modal, so the app lock's cover
 * (B-14b) is never needed for it; the screen places it (above a footer, or at the end of the content).
 */
export function Toast({
  message,
  spoken = message,
  onUndo,
  action,
  onClose,
  maxScale: given,
  inPage = false,
  receipt = false,
}: {
  message: string;
  /** S-244: what VoiceOver says when `message` is a shorter line drawn for the largest text. */
  spoken?: string;
  onUndo?: () => void;
  action?: { title: string; onPress: () => void };
  /** S-437: a message pinned over a list can be put away. */
  onClose?: () => void;
  /** C2.4: the cap of its words, where at the phone's own size they would cover the Crisis row (utils/toastFit.ts).
   * Without one, a message with a cross fits itself: it stays, and at the largest text a long one put its cross off screen. */
  maxScale?: number;
  /** Drawn in the page, not pinned over it: it scrolls, so its words keep the phone's size. */
  inPage?: boolean;
  /** C3.2: a case was logged: a check before the words, and the receipt's own motion. */
  receipt?: boolean;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { height, fontScale } = useWindowDimensions();
  const width = usePageWidth();
  // The check stands beside the words, and above them from AX1, where they need the width.
  const above = fontScale >= AX1;
  const check = receipt && !above ? scaledIconSize(20, fontScale) + 8 : 0;
  const maxScale =
    given ??
    (onClose && !inPage
      ? toastFit({ message, back: [onUndo && "Undo", action?.title].filter(Boolean).join("    "), under: true, cross: true, width: width - check, fontScale, height: height * MESSAGE_SHARE, target: glove ? metrics.gloveTarget : metrics.target })
      : undefined);
  // C1.1 (design rule 12), C3.1: with no engine, as in a StaticScope, the message is a plain view, there at once.
  const still = useMotionEngine() === null;
  useEffect(() => {
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);
  const textButton = (title: string, onPress: () => void, label?: string) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      {...(maxScale ? largeContent(title) : null)}
      onPress={onPress}
      style={{
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        minWidth: metrics.target,
        maxWidth: "100%",
        paddingHorizontal: 12,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text {...capAt(maxScale)} style={{ ...textRoles.body, fontWeight: "600", color: t.accent }}>{title}</Text>
    </PressableScale>
  );
  const look: ViewStyle = {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 4,
    paddingVertical: 4,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: metrics.radius.control,
    // C1.2: the top layer. In dark, lighter means nearer (floating), so the toast needs no line; the line returns
    // with the palette's edge (OR-dim, increased contrast).
    backgroundColor: t.floating,
    ...(t.dark ? { borderWidth: t.containerEdge, borderColor: t.line } : { boxShadow: FLOATING_SHADOW }),
  };
  const words = (
    <Text
      {...capAt(maxScale)}
      {...(maxScale ? largeContent(spoken) : null)}
      accessibilityLabel={Platform.OS === "web" || spoken === message ? undefined : spoken}
      style={{ ...textRoles.body, color: t.text }}
    >
      {message}
    </Text>
  );
  const line = textRoles.body.lineHeight * Math.min(fontScale, maxScale ?? fontScale);
  const body = (
    <>
      {/* The message keeps 60% of the width or the actions go under it. From a basis of "auto" the phone gave it what
          two actions left over, 82 pt on a 402 pt screen, while the web wrapped. With a cross, half: on a
          320 pt phone Undo and the cross then stay beside the words, not in a row of their own under them. */}
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: "60%", ...(onClose ? { minWidth: "50%" } : null), paddingVertical: 8 }}>
        {receipt ? (
          <View style={above ? { gap: 4 } : { flexDirection: "row", gap: 8 }}>
            <MotionPop style={above ? null : { marginTop: (line - scaledIconSize(20, fontScale)) / 2 }}>
              <Icon name="done" color={t.text} scale={fontScale} />
            </MotionPop>
            <View style={above ? null : rowFill}>{words}</View>
          </View>
        ) : (
          words
        )}
      </View>
      {/* S-453: at the largest text two actions are wider than the screen, so they go one under the other. */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", flexShrink: 1, maxWidth: "100%", marginLeft: "auto" }}>
        {onUndo ? textButton("Undo", onUndo, `Undo: ${message}`) : null}
        {action ? textButton(action.title, action.onPress) : null}
        {onClose ? <CloseMessage onPress={onClose} /> : null}
      </View>
    </>
  );
  if (still)
    return (
      <View accessibilityLiveRegion="polite" aria-live="polite" style={{ opacity: 1, ...look }}>
        {body}
      </View>
    );
  if (receipt) return <MotionReceipt style={look}>{body}</MotionReceipt>;
  return (
    <MotionAppear live style={look}>
      {body}
    </MotionAppear>
  );
}
