import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "../components/ui";
import MotionStack from "../components/ui/MotionStack";
import { useSiriImport } from "../features/SiriInbox";
import { useFilingReminder } from "../features/FilingReminder";
import AppLock from "../features/AppLock";
export default function Layout() {
  const t = useTheme();
  // B-29k: waiting Siri cases are imported (de-identified, parsed) when Gas opens or returns to the foreground.
  useSiriImport();
  // W-10 (D-49): one Sunday reminder when cases wait to be filed; tapping it opens File all ready.
  useFilingReminder();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      {/* B-14: Face ID lock over every screen; the screens stay mounted underneath. */}
      <AppLock>
        <MotionStack />
      </AppLock>
    </GestureHandlerRootView>
  );
}
