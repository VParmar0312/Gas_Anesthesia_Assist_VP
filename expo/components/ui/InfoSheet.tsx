import { GuardedModal } from "../../features/AppLock";
import React, { type PropsWithChildren, useState } from "react";
import { Platform, View } from "react-native";
import { ScrollView } from "./ScrollView";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Heading, useTheme } from "./index";
import { useReducedMotion } from "./useReducedMotion";
import { metrics, space } from "../../constants/theme";

/** Read-only details in one tap. Keep Done reachable even when large text fills the sheet. */
export function InfoSheet({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const theme = useTheme();
  const close = () => setOpen(false);
  return (
    <>
      <Button subtle title={title} onPress={() => setOpen(true)} />
      {open ? (
        <GuardedModal
          accessibilityLabel={title}
          visible
          presentationStyle="pageSheet"
          animationType={reduced ? "none" : "slide"}
          onRequestClose={close}
          allowSwipeDismissal
        >
          <SafeAreaView
            style={{ flex: 1, backgroundColor: theme.bg }}
            accessibilityViewIsModal
            onAccessibilityEscape={close}
          >
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: metrics.contentWidth,
                alignSelf: "center",
              }}
            >
              <ScrollView
                tabIndex={Platform.OS === "web" ? 0 : undefined}
                contentContainerStyle={{ padding: space.xl, gap: space.lg }}
              >
                <Heading>{title}</Heading>
                {children}
              </ScrollView>
              <View
                style={{ padding: space.lg, backgroundColor: theme.surface }}
              >
                <Button title="Done" onPress={close} />
              </View>
            </View>
          </SafeAreaView>
        </GuardedModal>
      ) : null}
    </>
  );
}
