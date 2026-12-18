import React, { PropsWithChildren, useEffect, useState } from "react";
import { Animated, Platform, Pressable, View } from "react-native";
import { feel } from "../../services/haptics";
import { metrics, Tone } from "../../constants/theme";
import { Button } from "./Button";
import { s } from "./styles";
import { useTheme } from "./theme";
import { Txt } from "./Txt";
import { useReducedMotion } from "./useReducedMotion";
/**
 * Y-12 (ops/design/MOTION-HAPTICS.md): content that appears after a tap (a saved or failed notice, an opened accordion)
 * fades in over metrics.motion.settleMs (160 ms, under the spec's 200 ms); with Reduce Motion it is simply there.
 * Opacity only: nothing moves, and the text can be read from the first frame by VoiceOver.
 */
export function Appear({ children }: PropsWithChildren) {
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
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}
export function Notice({
  children,
  error = false,
  appear = false,
}: PropsWithChildren<{
  error?: boolean;
  /** Y-12: the notice answers a tap (saved, undone, failed); it fades in. Notices present when a screen opens do not. */
  appear?: boolean;
}>) {
  const body = <NoticeBody error={error}>{children}</NoticeBody>;
  return appear ? <Appear>{body}</Appear> : body;
}
function NoticeBody({
  children,
  error,
}: PropsWithChildren<{ error: boolean }>) {
  const t = useTheme();
  return (
    <View
      accessibilityRole={error ? "alert" : undefined}
      style={{
        borderLeftWidth: 3,
        borderLeftColor: error ? t.danger : t.warning,
        padding: 16,
        borderRadius: 12,
        gap: 8,
        backgroundColor: error ? t.tones.rose.fill : t.tones.amber.fill,
      }}
    >
      {typeof children === "string" || typeof children === "number" ? (
        <Txt>{children}</Txt>
      ) : (
        children
      )}
    </View>
  );
}
export function Accordion({
  title,
  children,
  tone = "blue",
  defaultOpen = false,
}: PropsWithChildren<{ title: string; tone?: Tone; defaultOpen?: boolean }>) {
  const [open, setOpen] = useState(defaultOpen);
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => [
          s.button,
          {
            borderWidth: 1,
            borderColor: t.tones[tone].line,
            backgroundColor: t.tones[tone].fill,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Txt bold>
          {open ? "−" : "+"} {title}
        </Txt>
      </Pressable>
      {open && <Appear>{children}</Appear>}
    </View>
  );
}
export function AsyncButton({
  title,
  label,
  action,
  danger = false,
  subtle = false,
  disabled = false,
  busyTitle = "Saving…",
}: {
  title: string;
  /** D-83: the spoken name when several buttons share a title ("Add item to Before"); it starts with the title. */
  label?: string;
  action: () => Promise<void>;
  danger?: boolean;
  subtle?: boolean;
  disabled?: boolean;
  /** C-08a: what the button says while the action runs; "Saving…" unless the action is not a save. */
  busyTitle?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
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
        disabled={busy || disabled}
        onPress={() => {
          setBusy(true);
          setError("");
          action()
            .catch((e) => {
              // Y-07a: a failed action is felt as well as read (the error haptic; silent on the web or when off).
              feel("saveFailed");
              setError(e instanceof Error ? e.message : "Action failed");
            })
            .finally(() => setBusy(false));
        }}
      />
    </>
  );
}
