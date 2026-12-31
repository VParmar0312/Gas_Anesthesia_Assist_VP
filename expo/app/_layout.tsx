import React, { useEffect, useEffectEvent, useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, useRootNavigationState } from "expo-router";
import { navTheme } from "../components/ui/navTheme";
import { useTheme } from "../components/ui";
import { PaletteContext, usePreferredPalette } from "../components/ui/theme";
import MotionStack from "../components/ui/MotionStack";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { MotionProvider } from "../components/motion";
import { useOrChrome } from "../components/shell/orChrome";
import { SystemBar } from "../components/shell/SystemBar";
import { RowMenu } from "../components/shell/RowMenu";
import { useSiriImport } from "../features/SiriInbox";
import { useCaptureNote } from "../features/useCaptureNote";
import { useFilingReminder } from "../features/FilingReminder";
import { Platform, View } from "react-native";
import { AppLockCover, useAppLock, useScreenCover } from "../features/AppLock";
import { usePendingBuilds } from "../features/PendingBuilds";
import { useFeedRefresh } from "../features/schedule/useFeedRefresh";
import { useAppearance } from "../features/useAppearance";
import { useBounceGuard } from "../features/useBounceGuard";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { SafetyNet } from "../features/SafetyNet";
import {
  caseRecords,
  gasStorage,
  preferencesStore,
  useStoreSelect,
} from "../services/data";
import { finishErase } from "../services/account";
import { keychain } from "../services/supabase";
import { chunkedStore } from "../services/supabaseCore";
import { finishLoggedOnce } from "../services/workspaceLog";
import { keepOutOfPhoneBackup } from "../services/gasSystem";
import { openedOn } from "../services/launchReadout";
import { holdUpdates, updatePath } from "../services/updateHold";
import { afterFrames, holdSplash, splashOptions, splashReady } from "../services/splash";
import { NATIVE_SHEET, nativeSheetOn } from "../content/shell";

// U2.5 (S-079), C2.6: the native splash (dark in dark mode, app.json) stays up until preferences have loaded and the first
// real screen is drawn, in the resident's own appearance; the timer hides it if that never comes (services/splash.ts).
SplashScreen.preventAutoHideAsync().catch(() => {});
// ADR-007 §7.2: before any store gets a text, an erase that was cut short is finished. Started before the first render.
gasStorage.finishErase = async () => {
  const links = keychain();
  const phone = Platform.OS === "ios" || Platform.OS === "android";
  await finishErase(
    gasStorage,
    links && chunkedStore(links),
    phone ? { cancelAll: Notifications.cancelAllScheduledNotificationsAsync } : null,
  );
};
// S-962: how a phone set up from its own backup is known (services/caseRecords.ts).
gasStorage.leaveOut = keepOutOfPhoneBackup;
void gasStorage.ready().catch(() => {});
const hideSplash = holdSplash(() => SplashScreen.hide());
/**
 * U2.2 (Y-11b): on iOS with NATIVE_SHEET, Start a case (/capture) is a native form sheet with a grabber, at full height
 * so the keyboard leaves room for the form. Fixed at launch: one element, so MotionStack's memo holds. The page covers
 * itself while locked or in the background (GuardedSheet, B-14b), since a native sheet sits above AppLockCover.
 */
const SHEET_SCREENS = nativeSheetOn(Platform.OS, NATIVE_SHEET) ? (
  <Stack.Screen
    name="capture"
    options={{
      presentation: "formSheet",
      sheetGrabberVisible: true,
      sheetAllowedDetents: [1],
    }}
  />
) : null;
/**
 * T-C3.6b (Y-11b): every other sheet that is a page of its own, each written out, so that the guard's test sees it
 * (tests/app-lock.test.ts). At full height, so Close and Crisis never move and the keyboard leaves room. Its page draws itself on
 * CaseEditorSheet with `nativeSheet`, and holds what is typed in content/sheetHold.ts.
 */
const OWN_PAGE_SHEETS = nativeSheetOn(Platform.OS, NATIVE_SHEET)
  ? [
      <Stack.Screen
        name="starting-totals"
        key="starting-totals"
        options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] }}
      />,
      <Stack.Screen
        name="wrap-up"
        key="wrap-up"
        options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] }}
      />,
      <Stack.Screen
        name="first-run"
        key="first-run"
        options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] }}
      />,
    ]
  : null;
/**
 * C2.6: the tabs come without a push while the root stack holds one page: they take the place of "/" as the splash fades,
 * and Today slid in under it. Over an open page they come as any page does. Both lists are made once, for MotionStack's
 * memo, and name the same screens in the same order: the router reads another order as a change of routes.
 */
const rootScreens = (tabs?: { animation: "none" }) =>
  React.Children.toArray([SHEET_SCREENS, OWN_PAGE_SHEETS, <Stack.Screen key="tabs" name="(tabs)" options={tabs} />]);
const FIRST_PAGE = rootScreens({ animation: "none" });
const OVER_A_PAGE = rootScreens();
/** The state is read here, not with navigation.getState() in a screen's options, which gives the one before the change. */
function RootStack() {
  const stack = useRootNavigationState().routes[0]?.state;
  return <MotionStack>{stack?.index ? OVER_A_PAGE : FIRST_PAGE}</MotionStack>;
}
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
  // S-346: a cleaned copy of a typed Start a case note is kept for the day when Gas goes to the background.
  useCaptureNote();
  // W-10 (D-49): one Sunday reminder when cases wait to be filed; tapping it opens File all ready.
  useFilingReminder();
  // B-14, L-20: Face ID before the resident's own record; reference and crisis stay open.
  useAppLock();
  const covered = useScreenCover();
  // E-25: case-builder requests that found no connection are tried again when Gas opens or comes back.
  usePendingBuilds();
  // K-34 (D-63): connected calendars are read again on open and every 6 hours while open, when due.
  useFeedRefresh();
  // S-252: a case saved to the log just before Gas was closed gets its case page's logged mark.
  useEffect(() => finishLoggedOnce(caseRecords), []);
  // U2.5 (S-079): a failed read publishes loaded too (services/store.ts), so the splash never waits on an error.
  const preferencesLoaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  // U4.2 fix (S-086): while a screen of the OR tab is in front with OR-dim on, the status bar follows OR-dim, so its
  // text stays light over the dim ground even when Gas itself is drawn light (components/shell/orChrome.ts).
  const { chrome } = useOrChrome();
  // C2.5: what iOS draws itself follows Gas's own light or dark.
  useAppearance();
  // S-409 to S-416: a second tap on what the first one moved, replaced or opened does nothing.
  const bounceGuard = useBounceGuard();
  // C2.6: the splash goes once a real screen is under it. After useAppearance: iOS is told Gas's appearance first.
  const path = usePathname();
  // C3.1: the launch readout counts only a launch that opened on Today.
  useEffect(() => openedOn(path), [path]);
  // S-823 (D-150): an update is taken only when no case is In room, nothing is being filed and no crisis event runs.
  useEffect(() => updatePath(path), [path]);
  useEffect(holdUpdates, []);
  const reduced = useReducedMotion();
  const revealApp = useEffectEvent(() => {
    SplashScreen.setOptions(splashOptions(reduced, path));
    hideSplash();
  });
  const ready = splashReady(preferencesLoaded, path);
  useEffect(() => (ready ? afterFrames(() => revealApp()) : undefined), [ready]);
  return (
    // C2.5: the system's own bar items (components/ui/BarSystem.tsx), off for now: NATIVE_BAR_ITEMS, content/native.ts.
    <SystemBar>
    {/* C3.5: the iPhone's own menu on the Library's results (features/library/useRowMenu.ts). */}
    <RowMenu>
    {/* C3.1: the engine this build was made with. It draws no view of its own; every crisis page turns it off. */}
    <MotionProvider>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }} {...bounceGuard}>
      <ThemeProvider value={theme}>
        <StatusBar style={chrome.dark ? "light" : "dark"} />
        <View
          style={{ flex: 1 }}
          accessibilityElementsHidden={covered}
          importantForAccessibility={covered ? "no-hide-descendants" : "auto"}
        >
          {/* U2.5 (S-079): a screen that throws shows the fallback (Crisis, recovery); the lock cover stays outside. */}
          <SafetyNet root>
            <RootStack />
          </SafetyNet>
        </View>
        <AppLockCover />
      </ThemeProvider>
    </GestureHandlerRootView>
    </MotionProvider>
    </RowMenu>
    </SystemBar>
  );
}
