import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "../components/ui";
import MotionStack from "../components/ui/MotionStack";
import { useSiriImport } from "../features/SiriInbox";
import { useFilingReminder } from "../features/FilingReminder";
import { AppLockCover, useAppLock } from "../features/AppLock";
import { usePendingBuilds } from "../features/PendingBuilds";
export default function Layout() {
  const t = useTheme();
  // B-29k: waiting Siri cases are imported (de-identified, parsed) when Gas opens or returns to the foreground.
  useSiriImport();
  // W-10 (D-49): one Sunday reminder when cases wait to be filed; tapping it opens File all ready.
  useFilingReminder();
  // B-14, L-20: Face ID before the resident's own record; reference and crisis stay open.
  useAppLock();
  // E-25: case-builder requests that found no connection are tried again when Gas opens or comes back.
  usePendingBuilds();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <MotionStack />
      <AppLockCover />
    </GestureHandlerRootView>
  );
}
