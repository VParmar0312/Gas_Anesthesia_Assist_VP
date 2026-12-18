import React, { PropsWithChildren, useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { MessageSquare, Settings } from "./icons";
import Constants from "expo-constants";
import { feedbackInHeader } from "../../content/feedback";
import { headerCrisisOnRoot } from "../../content/routes";
import { Button } from "./Button";
import { s } from "./styles";
import { useTheme } from "./theme";
import { Txt } from "./Txt";

// U1.4 (S-074): one file per component; this file keeps the screen frame and re-exports the kit, so every
// `from "components/ui"` import is unchanged.
export { useTheme, useGlove } from "./theme";
export { Txt } from "./Txt";
export { Card } from "./Card";
export { Heading } from "./Heading";
export { Button } from "./Button";
export { Field } from "./Field";
export { Choice, sentence } from "./Choice";
export { Check } from "./Check";
export { Appear, Notice, Accordion, AsyncButton } from "./Appear";
export { Result } from "./Result";
export { CitationPanel } from "./CitationPanel";
// U1.7 (B-15): the primitives.
export { Icon, iconMap, iconNames, type IconName, type IconSize } from "./Icon";
export { PressableScale, PRESSED_OPACITY, type PressableScaleProps } from "./PressableScale";
export { Row, RowGroup } from "./Row";
export { Chip } from "./Chip";
export { Segmented } from "./Segmented";
export { Toast, FLOATING_SHADOW } from "./Toast";
export { Skeleton } from "./Skeleton";
export { EmptyState } from "./EmptyState";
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
