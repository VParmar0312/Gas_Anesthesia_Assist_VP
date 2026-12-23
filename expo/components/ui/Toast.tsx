import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Text, View } from "react-native";
import { metrics, textRoles } from "../../constants/theme";
import { PressableScale } from "./PressableScale";
import { useGlove, useTheme } from "./theme";
import { useReducedMotion } from "./useReducedMotion";

/** 04 §2.5: the one shadow in the app, for floating things; dark schemes use a lighter 1-pt border instead. */
export const FLOATING_SHADOW = "0px 8px 24px rgba(12, 18, 32, 0.12)";

/**
 * U1.7 (B-15): a short message after an action, with Undo and at most one other action. One floating surface with
 * nothing boxed inside it: the actions are borderless teal text buttons (each at least 48 pt, 64 in glove mode) on the
 * trailing side of the message, and they move under it, still at the trailing edge, when the line is too narrow. It is
 * spoken when it appears (VoiceOver announcement; a polite live region on the web) and fades in over
 * metrics.motion.settleMs, at once with Reduce Motion. It is a plain view, not a native Modal, so the app lock's cover
 * (B-14b) is never needed for it; the screen places it (above a footer, or at the end of the content).
 */
export function Toast({
  message,
  spoken = message,
  onUndo,
  action,
}: {
  message: string;
  /** S-244: what VoiceOver says when `message` is a shorter line drawn for the largest text. */
  spoken?: string;
  onUndo?: () => void;
  action?: { title: string; onPress: () => void };
}) {
  const t = useTheme();
  const glove = useGlove();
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
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [opacity, reduced]);
  useEffect(() => {
    if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);
  const textButton = (title: string, onPress: () => void, label?: string) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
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
      <Text style={{ ...textRoles.body, fontWeight: "600", color: t.accent }}>{title}</Text>
    </PressableScale>
  );
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      aria-live="polite"
      style={{
        opacity,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 4,
        paddingVertical: 4,
        paddingLeft: 16,
        paddingRight: 4,
        borderRadius: metrics.radius.control,
        backgroundColor: t.surface,
        ...(t.dark ? { borderWidth: 1, borderColor: t.line } : { boxShadow: FLOATING_SHADOW }),
      }}
    >
      {/* The message keeps 60% of the width or the actions go under it. From a basis of "auto" the phone gave it what
          two actions left over, 82 pt on a 402 pt screen, while the web wrapped. */}
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: "60%", paddingVertical: 8 }}>
        <Text
          accessibilityLabel={Platform.OS === "web" || spoken === message ? undefined : spoken}
          style={{ ...textRoles.body, color: t.text }}
        >
          {message}
        </Text>
      </View>
      {/* S-453: at the largest text two actions are wider than the screen, so they go one under the other. */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", flexShrink: 1, maxWidth: "100%", marginLeft: "auto" }}>
        {onUndo ? textButton("Undo", onUndo, `Undo: ${message}`) : null}
        {action ? textButton(action.title, action.onPress) : null}
      </View>
    </Animated.View>
  );
}
