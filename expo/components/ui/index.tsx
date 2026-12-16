import React, {
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  Animated,
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  useColorScheme,
  StyleSheet,
  Linking,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { useStore, preferencesStore } from "../../services/data";
import { feel } from "../../services/haptics";
import { useReducedMotion } from "./useReducedMotion";
import { MessageSquare, Settings } from "./icons";
import Constants from "expo-constants";
import { feedbackInHeader } from "../../content/feedback";
import { headerCrisisOnRoot } from "../../content/routes";
import { sources, contentVersion } from "../../content/sources";
import {
  palettes,
  metrics,
  Tone,
  increasedContrast,
  lineFor,
  TypeSize,
} from "../../constants/theme";
export function useTheme() {
  const { data } = useStore(preferencesStore);
  const system = useColorScheme();
  const palette =
    palettes[
      data.theme === "system"
        ? system === "dark"
          ? "dark"
          : "light"
        : data.theme
    ];
  // Y-06a: every ink reaches 7:1 on every surface with increased contrast (constants/theme.ts increasedContrast).
  return data.contrast === "increased" ? increasedContrast(palette) : palette;
}
/** B-28: true when the resident has turned on glove mode (Preferences & data). */
export function useGlove(): boolean {
  return useStore(preferencesStore).data.glove === "on";
}
export function Txt({
  children,
  muted = false,
  size = 16,
  bold = false,
}: {
  children: React.ReactNode;
  muted?: boolean;
  /** Y-09: an iOS text-style size from typeScale (16 = callout, the running-text size). */
  size?: TypeSize;
  bold?: boolean;
}) {
  const t = useTheme();
  return (
    <Text
      style={{
        color: muted ? t.muted : t.text,
        fontSize: size,
        lineHeight: lineFor(size),
        fontWeight: bold ? "700" : "400",
      }}
    >
      {children}
    </Text>
  );
}
/**
 * W-09a: a footer pinned below the screen's scroll view. A child anywhere on the screen renders <ScreenFooter> with
 * the content; Screen draws it outside the ScrollView so it stays in view. Only one footer is shown (the last set).
 */
const FooterContext = React.createContext<
  ((node: React.ReactNode) => void) | null
>(null);
export function ScreenFooter({ children }: PropsWithChildren) {
  const set = useContext(FooterContext);
  // Runs after every render of the owner so the pinned copy shows its current state; Screen's own re-render does not
  // re-render the owner (same children element), so this cannot loop.
  useEffect(() => {
    set?.(children);
  });
  useEffect(() => () => set?.(null), [set]);
  return set ? null : <>{children}</>;
}
export function Screen({
  title,
  subtitle,
  children,
  back = false,
  crisis = true,
  onBack,
  actions,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  back?: boolean;
  /** Y-03: false on a crisis protocol itself, where a Crisis button would only lead away from it. */
  crisis?: boolean;
  /** S-049: where Back goes when the screen was opened from another tab (Preferences returns to that tab). */
  onBack?: () => void;
  /** S-008 (packet 008): page actions as icons in the top row (favourite), instead of full-width buttons. */
  actions?: React.ReactNode;
  /** K-34: pull to refresh, for a screen whose content is read from elsewhere (a calendar feed). */
  onRefresh?: () => Promise<unknown>;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const t = useTheme(),
    router = useRouter(),
    pathname = usePathname();
  const [footer, setFooter] = useState<React.ReactNode>(null);
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: t.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <FooterContext.Provider value={setFooter}>
          <ScrollView
            keyboardDismissMode={Platform.OS === "web" ? "none" : "on-drag"}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.screen}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  tintColor={t.muted}
                  onRefresh={() => {
                    setRefreshing(true);
                    void onRefresh()
                      .catch(() => undefined)
                      .finally(() => setRefreshing(false));
                  }}
                />
              ) : undefined
            }
          >
            {/* Y-03: a stack screen's top row is Back on the left and Crisis on the right (Apple HIG: back at the top
                leading edge); the brand label stays on the tab roots. The title starts 64 px higher than with a
                full-width Back button under the brand row. */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              {back ? (
                <Button
                  title="‹ Back"
                  onPress={() =>
                    onBack
                      ? onBack()
                      : router.canGoBack()
                        ? router.back()
                        : router.replace("/")
                  }
                  subtle
                />
              ) : (
                <Text
                  style={{
                    color: t.accent,
                    fontSize: 13,
                    fontWeight: "800",
                    letterSpacing: 3,
                  }}
                >
                  GAS / COMPANION
                </Text>
              )}
              {!back && (
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  {/* S-010 (packet 010): on tester builds, feedback one tap from every tab root, beside Preferences (the
                    right-hand group keeps it on the right). It opens the Preferences feedback row already unfolded, with
                    this tab as the screen. */}
                  {!back &&
                    feedbackInHeader({
                      platform: Platform.OS,
                      profile: Constants.expoConfig?.extra?.buildProfile,
                    }) && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Feedback"
                        hitSlop={4}
                        onPress={() =>
                          router.push({
                            pathname: "/(tabs)/today/about",
                            params: { from: pathname, feedback: "1" },
                          })
                        }
                        style={({ pressed }) => ({
                          minWidth: 44,
                          minHeight: 44,
                          alignItems: "center",
                          justifyContent: "center",
                          opacity: pressed ? 0.6 : 1,
                        })}
                      >
                        <MessageSquare color={t.muted} size={22} />
                      </Pressable>
                    )}
                  {/* S-049 (owner, run 136): one way into Preferences from every tab root, top right. */}
                  {!back && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Preferences"
                      hitSlop={4}
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/today/about",
                          params: { from: pathname },
                        })
                      }
                      style={({ pressed }) => ({
                        minWidth: 44,
                        minHeight: 44,
                        alignItems: "center",
                        justifyContent: "center",
                        opacity: pressed ? 0.6 : 1,
                      })}
                    >
                      <Settings color={t.muted} size={22} />
                    </Pressable>
                  )}
                  {/* S-041 (D-74): Plan, Log and the gear-header screens inside a tab carry the Crisis button too, so a
                      protocol stays two taps away now that the OR tab has one Crisis chip. Subtle, so it is not a
                      second filled action on the screen. */}
                  {crisis && headerCrisisOnRoot(pathname) && (
                    <Button
                      title="Crisis"
                      subtle
                      danger
                      onPress={() => router.push("/(tabs)/or/crisis")}
                    />
                  )}
                </View>
              )}
              {back && (
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  {actions}
                  {back && crisis && (
                    <Button
                      title="Crisis"
                      danger
                      // S-041, D-74: straight to the list of crisis scenarios (the OR tab no longer lists each one).
                      onPress={() => router.push("/(tabs)/or/crisis")}
                    />
                  )}
                </View>
              )}
            </View>
            <Text
              accessibilityRole="header"
              style={{
                fontSize: 28,
                lineHeight: 34,
                color: t.text,
                fontWeight: "700",
                letterSpacing: -0.7,
              }}
            >
              {title}
            </Text>
            {subtitle && <Txt muted>{subtitle}</Txt>}
            {children}
            <View style={{ height: 24 }} />
          </ScrollView>
        </FooterContext.Provider>
        {footer ? (
          <View
            style={{
              borderTopWidth: 1,
              borderColor: t.line,
              backgroundColor: t.surface,
              paddingHorizontal: 20,
              paddingVertical: 8,
              gap: 8,
            }}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Card({ children, tone }: PropsWithChildren<{ tone?: Tone }>) {
  const t = useTheme();
  return (
    <View
      style={[
        s.card,
        {
          backgroundColor: t.surface,
          borderColor: tone ? t.tones[tone].line : t.line,
          borderLeftWidth: tone ? 4 : 1,
        },
      ]}
    >
      {children}
    </View>
  );
}
export function Heading({ children }: PropsWithChildren) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="header"
      style={{
        fontSize: 20,
        lineHeight: 26,
        fontWeight: "700",
        color: t.text,
        marginTop: 12,
      }}
    >
      {children}
    </Text>
  );
}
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
}) {
  const t = useTheme();
  const glove = useGlove();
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
      style={({ pressed }) => [
        s.button,
        fill && { flexGrow: 1 },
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
        style={{
          color: subtle
            ? danger && !selected
              ? t.tones.rose.ink
              : t.text
            : danger
              ? t.bg
              : t.onAccent,
          fontSize: glove ? 17 : 16,
          fontWeight: "600",
          textAlign: "center",
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  onChange,
  unit,
  keyboard = "default",
  multiline = false,
  autoFocus = false,
  onBlur,
  onSubmit,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  keyboard?: "default" | "decimal-pad";
  multiline?: boolean;
  autoFocus?: boolean;
  /** Z-02b: for a field that saves itself when focus leaves or Return is pressed. */
  onBlur?: () => void;
  onSubmit?: () => void;
}) {
  const t = useTheme();
  const glove = useGlove();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>
        {label}
        {unit ? ` (${unit})` : ""}
      </Txt>
      <TextInput
        accessibilityLabel={`${label}${unit ? ` in ${unit}` : ""}`}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onSubmitEditing={onSubmit}
        returnKeyType={onSubmit ? "done" : undefined}
        onChangeText={onChange}
        keyboardType={keyboard}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        multiline={multiline}
        style={[
          s.input,
          {
            color: t.text,
            borderColor: focused ? t.accent : t.line,
            borderWidth: focused ? 2 : 1,
            backgroundColor: t.surface,
            minHeight: multiline ? 110 : glove ? metrics.gloveTarget : 50,
          },
        ]}
        placeholderTextColor={t.muted}
      />
    </View>
  );
}
/** Y-08: "system" shows as "System"; for stored option values that are lower-case words, never for units. */
export const sentence = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

export function Choice({
  label,
  options,
  value,
  onChange,
  display = (option: string) => option,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  /** Y-08: how an option reads on screen; the stored value stays as it is. */
  display?: (option: string) => string;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{label}</Txt>
      <View style={s.wrap}>
        {options.map((option) => (
          <Button
            key={option}
            title={display(option)}
            label={`${label}: ${display(option)}`}
            subtle
            selected={value === option}
            onPress={() => onChange(option)}
          />
        ))}
      </View>
    </View>
  );
}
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
export function Result({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  const t = useTheme();
  return (
    <Card tone="teal">
      <Txt muted>{label}</Txt>
      <Text
        selectable
        style={{
          color: t.accent,
          fontSize: 28,
          lineHeight: 34,
          fontWeight: "700",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      {detail && <Txt>{detail}</Txt>}
    </Card>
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
        style={[
          s.button,
          {
            borderWidth: 1,
            borderColor: t.tones[tone].line,
            backgroundColor: t.tones[tone].fill,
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
export function CitationPanel({ ids }: { ids: string[] }) {
  return (
    <Accordion title="Sources">
      <Txt muted>Content {contentVersion}.</Txt>
      {ids.length === 0 && (
        <Txt>Arithmetic or editorial content; no external source is cited.</Txt>
      )}
      {ids.map((id) => {
        const source = sources[id];
        return source ? (
          <Card key={id}>
            <Txt bold>{source.title}</Txt>
            <Txt>{source.version}</Txt>
            <Txt muted>
              {source.scope}. Source checked {source.checked}.
            </Txt>
            {source.url ? (
              <Button
                title="Open authoritative source ↗"
                subtle
                onPress={() => void Linking.openURL(source.url)}
              />
            ) : null}
          </Card>
        ) : null;
      })}
    </Accordion>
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
const s = StyleSheet.create({
  screen: {
    padding: 20,
    gap: 16,
    maxWidth: metrics.contentWidth,
    width: "100%",
    alignSelf: "center",
  },
  card: {
    padding: 16,
    gap: 12,
    borderRadius: metrics.radius.card,
    borderWidth: 1,
  },
  button: {
    minHeight: 48,
    // B-25: one-character chips (ASA 1-6) were 41-44 px wide; every button is now at least a 48 pt square (B-11).
    minWidth: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: "center",
  },
  input: { borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 17 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  check: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    padding: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  checkFlat: {
    borderWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 8,
  },
});
