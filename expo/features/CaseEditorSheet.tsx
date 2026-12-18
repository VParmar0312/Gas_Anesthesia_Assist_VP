import React, { type PropsWithChildren, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button, Txt, useGlove, useTheme } from "../components/ui";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { metrics, radius, space, typeScale } from "../constants/theme";
import { editorLayout } from "../content/editorLayout";
import { GuardedModal } from "./AppLock";

/** B-15b. A form with two explicit heights. Never dismiss a draft on a
 * backdrop tap. Keep the actual draft with its owner across lock and return. */
export function CaseEditorSheet({
  title,
  children,
  actions,
  banner,
  onCancel,
  dirty,
  busy = false,
  closeLabel = "Cancel",
}: PropsWithChildren<{
  title: string;
  actions?: React.ReactNode;
  banner?: React.ReactNode;
  onCancel: () => void;
  dirty: boolean;
  busy?: boolean;
  /** S-004: a sheet that holds no draft (a calculator opened from a case) closes with "Close". */
  closeLabel?: string;
}>) {
  const theme = useTheme();
  const glove = useGlove();
  const reduced = useReducedMotion();
  const router = useRouter();
  const { fontScale, width, height } = useWindowDimensions();
  const [size, setSize] = useState({ width, height });
  const [expanded, setExpanded] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { inset, resizable, pinActions, scrollHeader } = editorLayout(
    size.width,
    size.height,
    fontScale,
    glove,
    expanded,
  );
  const cancel = () => {
    if (busy) return;
    Keyboard.dismiss();
    if (dirty) setConfirm(!confirm);
    else onCancel();
  };
  const bar = (
    <View
      style={{
        gap: space.sm,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        backgroundColor: theme.surface,
      }}
    >
      {confirm && (
        <View accessibilityLiveRegion="polite">
          <Txt bold>Discard your changes?</Txt>
          <Txt muted size={15}>
            Only the edits in this window will be lost. Saved cases stay
            unchanged.
          </Txt>
        </View>
      )}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: space.xs,
        }}
      >
        <Button
          title={confirm ? "Keep editing" : closeLabel}
          subtle
          disabled={busy}
          onPress={cancel}
        />
        {confirm ? (
          <Button
            title="Discard"
            danger
            subtle
            disabled={busy}
            onPress={onCancel}
          />
        ) : resizable ? (
          <Button
            title={expanded ? "Shrink" : "Expand"}
            hint="Changes the height of the editor"
            subtle
            expanded={expanded}
            onPress={() => setExpanded(!expanded)}
          />
        ) : null}
        <Button
          title="Crisis"
          danger
          onPress={() => {
            Keyboard.dismiss();
            setConfirm(false);
            // S-041, D-74: the crisis list itself, as the stack header's Crisis button.
            router.push("/(tabs)/or/crisis");
          }}
        />
      </View>
    </View>
  );
  const footer =
    actions && !confirm ? (
      <View
        style={{
          gap: space.sm,
          paddingHorizontal: space.lg,
          paddingVertical: space.md,
          borderTopWidth: 1,
          borderColor: theme.line,
          backgroundColor: theme.surface,
        }}
      >
        {actions}
      </View>
    ) : null;
  return (
    <GuardedModal
      transparent
      visible
      accessibilityLabel={title}
      animationType={reduced ? "none" : "slide"}
      onRequestClose={cancel}
      supportedOrientations={["portrait", "landscape"]}
    >
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: banner ? theme.hero : "rgba(12,18,32,0.55)",
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View
            style={{ flex: 1, justifyContent: "flex-end" }}
            onLayout={({ nativeEvent: { layout } }) => {
              const w = Math.round(layout.width),
                h = Math.round(layout.height);
              setSize((prev) =>
                prev.width === w && prev.height === h
                  ? prev
                  : { width: w, height: h },
              );
            }}
          >
            {!confirm && banner && inset > 0 ? (
              <View
                style={{
                  height: inset,
                  maxWidth: metrics.contentWidth,
                  width: "100%",
                  alignSelf: "center",
                }}
              >
                {banner}
              </View>
            ) : null}
            <View
              accessibilityViewIsModal
              onAccessibilityEscape={cancel}
              style={{
                flex: confirm ? undefined : 1,
                maxHeight: "100%",
                width: "100%",
                maxWidth: metrics.contentWidth,
                alignSelf: "center",
                marginTop: banner || confirm ? 0 : inset,
                overflow: "hidden",
                backgroundColor: theme.bg,
                borderTopLeftRadius: inset || confirm ? radius.card : 0,
                borderTopRightRadius: inset || confirm ? radius.card : 0,
              }}
            >
              {!scrollHeader && !confirm && bar}
              <ScrollView
                style={confirm ? { flexShrink: 1 } : { flex: 1 }}
                tabIndex={Platform.OS === "web" ? 0 : undefined}
                keyboardDismissMode={
                  Platform.OS === "web"
                    ? "none"
                    : Platform.OS === "ios"
                      ? "interactive"
                      : "on-drag"
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: space.md }}
              >
                {(scrollHeader || confirm) && bar}
                <View
                  pointerEvents={busy || confirm ? "none" : "auto"}
                  accessibilityElementsHidden={confirm}
                  importantForAccessibility={
                    confirm ? "no-hide-descendants" : "auto"
                  }
                  style={{
                    padding: space.lg,
                    gap: space.md,
                    display: confirm ? "none" : "flex",
                  }}
                >
                  <Text
                    accessibilityRole="header"
                    style={{
                      fontSize: typeScale.title2.size,
                      lineHeight: typeScale.title2.line,
                      fontWeight: "700",
                      color: theme.text,
                    }}
                  >
                    {title}
                  </Text>
                  {children}
                </View>
                {!pinActions && footer}
              </ScrollView>
              {pinActions && footer}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GuardedModal>
  );
}
