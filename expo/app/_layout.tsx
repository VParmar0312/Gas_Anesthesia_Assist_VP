import React, { useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { navTheme } from "../components/ui/navTheme";
import { useTheme } from "../components/ui";
import { PaletteContext, usePreferredPalette } from "../components/ui/theme";
import MotionStack from "../components/ui/MotionStack";
import { useSiriImport } from "../features/SiriInbox";
import { useFilingReminder } from "../features/FilingReminder";
import { View } from "react-native";
import { AppLockCover, useAppLock, useScreenCover } from "../features/AppLock";
import { usePendingBuilds } from "../features/PendingBuilds";
import { useFeedRefresh } from "../features/schedule/useFeedRefresh";
/**
 * U1.4 (S-074): the palette is worked out once here and handed down by context; kit components read it instead of each
 * subscribing to the preferences store. Layout itself calls useTheme, so it renders inside the provider.
 */
export default function RootLayout() {
  const palette = usePreferredPalette();
  return (
    <PaletteContext.Provider value={palette}>
      <Layout />
    </PaletteContext.Provider>
  );
}
function Layout() {
  const t = useTheme();
  // One theme object per palette, so the navigators do not re-render on every root render.
  const theme = useMemo(
    () => navTheme(t, t.dark ? DarkTheme : DefaultTheme),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the colours, not the object, decide the theme
    [t.dark, t.bg, t.chrome, t.text, t.line, t.accent],
  );
  // B-29k: waiting Siri cases are imported (de-identified, parsed) when Gas opens or returns to the foreground.
  useSiriImport();
  // W-10 (D-49): one Sunday reminder when cases wait to be filed; tapping it opens File all ready.
  useFilingReminder();
  // B-14, L-20: Face ID before the resident's own record; reference and crisis stay open.
  useAppLock();
  const covered = useScreenCover();
  // E-25: case-builder requests that found no connection are tried again when Gas opens or comes back.
  usePendingBuilds();
  // K-34 (D-63): connected calendars are read again on open and every 6 hours while open, when due.
  useFeedRefresh();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <ThemeProvider value={theme}>
        <StatusBar style={t.dark ? "light" : "dark"} />
        <View
          style={{ flex: 1 }}
          accessibilityElementsHidden={covered}
          importantForAccessibility={covered ? "no-hide-descendants" : "auto"}
        >
          <MotionStack />
        </View>
        <AppLockCover />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
