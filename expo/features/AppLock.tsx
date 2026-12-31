/**
 * B-14, L-20: the app lock (rules in content/appLock.ts). Gas asks for Face ID, or the phone's passcode, before it shows
 * the resident's own record when it starts and when it returns after the timeout; the ACGME tab's sign-in stays on the
 * phone (D-50), so the lock is its guard. Reference, calculators and crisis checklists stay open while locked. While
 * Gas is not in front, private screens are covered so the app switcher's snapshot shows nothing personal. On an iPhone
 * the native part puts a blank page over all of it first (S-891, services/gasSystem.ts), for this cover is drawn late.
 * iOS and Android only: the web preview has no lock.
 */
import React from "react";
import { AppState, Modal, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { ScrollView } from "../components/ui/ScrollView";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused, useRouter, useSegments } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";
import { Button, Card, Choice, Heading, Txt, useTheme } from "../components/ui";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { AnyFinger } from "../components/ui/Pressable";
import { StaticScope } from "../components/ui/StaticScope";
import { coverDone, wantCover } from "../services/gasSystem";
import { LockSession } from "../services/lockSession";
import { afterFrames } from "../services/splash";
import { typedSheets } from "../services/typedSheets";
import { clearWhenAway, clearWhenLocked, clearWhenOff, NBSP } from "../content/sharedValues";
import { appLockStore, preferencesStore, useStore } from "../services/data";
import {
  coverScreen,
  needsCheck,
  sheetCover,
  TIMEOUTS,
  type LockSetting,
} from "../content/appLock";

const native = Platform.OS === "ios" || Platform.OS === "android";

const session = new LockSession(native);
// U4.8 (S-092, D-108): values kept for other calculators are forgotten when the lock engages.
clearWhenLocked(session);
// U4.8 fix (a): and when Gas comes back after being away for the lock's timeout or longer, on every platform, whether
// or not the lock is on or the phone can lock (the lock's own away rule, its timeout setting or the default).
clearWhenAway(AppState, () => appLockStore.snapshot().data);
// S-226: and whenever "Offer these values in other tools" is not on, with or without a calculator open.
clearWhenOff(preferencesStore);

export const useLock = () =>
  React.useSyncExternalStore(
    session.subscribe,
    session.snapshot,
    session.snapshot,
  );

/**
 * S-111: true while Gas is locked or covered (not in front). Read outside a render, by actions that must not finish
 * while locked, such as a case delete confirmed in a native alert. Always false on the web, which has no lock.
 */
export const lockedNow = () => {
  const s = session.snapshot();
  return s.locked || s.hidden;
};

// With the passcode fallback on, these mean the phone has nothing to check against. Every other failure stays locked.
const NO_LOCK = new Set<string>(["passcode_not_set", "not_enrolled"]);

/** Face ID, Touch ID or the passcode. True when it passed; "no-lock" when the phone has no passcode (L-30). */
export async function checkOwner(reason: string): Promise<boolean | "no-lock"> {
  if (!native) return true;
  const r = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: "Cancel",
    disableDeviceFallback: false,
  }).catch(() => null);
  if (r && !r.success && NO_LOCK.has(r.error)) return "no-lock";
  return !!r?.success;
}

export function unlock(purpose: "automatic" | "unlock" = "unlock") {
  return session.authenticate(purpose, () =>
    checkOwner("Unlock your cases in Gas"),
  );
}

const NOT_CHANGED = "Not changed: Face ID or the passcode did not pass.";

/** Change the lock; turning it off or lengthening the timeout asks for Face ID or the passcode first. */
export async function changeLock(from: LockSetting, to: LockSetting) {
  if (
    needsCheck(from, to) &&
    !(await session.authenticate("settings", () =>
      checkOwner("Change the app lock"),
    ))
  )
    return false;
  await appLockStore.update(() => to);
  return true;
}

/** S-499: a change Recovery makes to the stored lock, which may weaken it: the same check comes first. */
export async function afterCheck(change: () => Promise<void>) {
  if (
    appLockStore.snapshot().data.enabled &&
    !(await session.authenticate("settings", () =>
      checkOwner("Change the app lock"),
    ))
  )
    throw Error(NOT_CHANGED);
  await change();
}

/** Root layout: track the lock and the background cover. */
export function useAppLock() {
  const { data: setting, loaded } = useStore(appLockStore);
  const { bg } = useTheme();
  // Read by the AppState listener below; kept current after each render (layout effects run before that effect).
  const settingRef = React.useRef(setting);
  React.useLayoutEffect(() => {
    settingRef.current = setting;
  });
  React.useEffect(() => {
    if (!native || !loaded) return;
    let cancelled = false;
    let stop = () => {};
    const onChange = (status: string) =>
      session.onAppState(status, settingRef.current, Date.now(), typedSheets.any());
    const sub = AppState.addEventListener("change", (status) => {
      onChange(status);
      stop();
      // S-891: the native cover goes once what belongs in front is drawn: the page, or the lock's cover over it.
      if (status === "active") stop = afterFrames(coverDone);
    });
    if (AppState.currentState) onChange(AppState.currentState);
    void LocalAuthentication.getEnrolledLevelAsync()
      .then((level) => level > LocalAuthentication.SecurityLevel.NONE)
      // If the capability query fails, still require an actual owner check.
      .catch(() => true)
      .then((canLock) => {
        if (!cancelled) session.start(settingRef.current, canLock);
      });
    return () => {
      cancelled = true;
      stop();
      sub.remove();
    };
  }, [loaded]);
  // S-891, S-834: told ahead, for as Gas leaves the front there is no time to ask.
  React.useEffect(() => {
    if (!native || !loaded) return;
    const tell = () => wantCover(session.hides(setting, typedSheets.any()), bg);
    tell();
    const off = [session.subscribe(tell), typedSheets.subscribe(tell)];
    return () => off.forEach((f) => f());
  }, [loaded, setting, bg]);
  // Turning the lock off in Preferences unlocks at once.
  React.useEffect(() => {
    if (loaded && !setting.enabled) session.disable();
  }, [loaded, setting.enabled]);
}

/**
 * The unlock card shown in place of anything personal. S-513: at the accessibility text sizes only its title and button,
 * so Crisis protocols under it on the lock screen is in view on a small iPhone.
 */
export function UnlockCard() {
  const { ready } = useLock();
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  return (
    <Card tone="slate">
      {/* S-886 (1): first in its card, the Heading gives back the 12 pt it keeps above itself (weekly-review's CardHeading). */}
      <View style={{ marginTop: -12 }}>
        <Heading>Your cases are locked</Heading>
      </View>
      {large ? null : <Txt muted>{`Crisis checklists, calculators and the library stay${NBSP}open.`}</Txt>}
      <Button title="Unlock" disabled={!ready} onPress={() => void unlock()} />
    </Card>
  );
}

/** Personal parts of Today, Plan and the OR tab: hidden while locked. */
export function Private({
  children,
  fallback = <UnlockCard />,
}: React.PropsWithChildren<{ fallback?: React.ReactNode }>) {
  const { locked } = useLock();
  return <>{locked ? fallback : children}</>;
}

/**
 * Root layout, over the navigator: covers private screens while locked, and every screen in the background.
 * The cover hides the tab bar too, so it carries its own way to the crisis protocols and tools.
 */
export function useScreenCover() {
  const segments = useSegments();
  const { locked, hidden } = useLock();
  return native && coverScreen(segments, locked, hidden);
}
/** Native modal windows can sit above AppLockCover. Keep their contents
 * unmounted while covered and while the owning route is behind another one.
 * Drafts and the user's place in the workflow belong to the parent screen. */
export function GuardedModal(props: React.ComponentProps<typeof Modal>) {
  const focused = useIsFocused();
  const covered = useScreenCover();
  if (!focused || covered) return null;
  return <Modal {...props} />;
}

/**
 * S-138 (4): the one frame both lock covers draw in: the page's background, centred, 20 pt in. The root cover fills
 * the window over the navigator (`fill`); the sheet's cover fills the sheet. The unlock card and the two buttons stay
 * written out in each cover (accepted, not shared): each cover's way out differs (the root navigates, the sheet lets
 * its route go and dismisses), and the crisis tests read those buttons where they are (app-lock.test.ts,
 * crisis-chip.test.ts), which a shared button component would hide from them.
 * C3.1: all of it is static: "Crisis protocols" stands here, and an engine that failed in the card above would take it away.
 * S-513: it scrolls, because at the largest text sizes the card and the buttons are taller than a small iPhone.
 */
function CoverFrame({
  fill = false,
  children,
}: React.PropsWithChildren<{ fill?: boolean }>) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={[
        fill ? StyleSheet.absoluteFill : { flex: 1 },
        { backgroundColor: t.bg },
      ]}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        gap: 12,
        paddingTop: insets.top + 20,
        paddingBottom: insets.bottom + 20,
        paddingLeft: insets.left + 20,
        paddingRight: insets.right + 20,
      }}
      contentInsetAdjustmentBehavior="never"
    >
      <StaticScope>{children}</StaticScope>
    </ScrollView>
  );
}

/**
 * U2.2 (Y-11b, B-14b): a native form sheet (iOS, NATIVE_SHEET) sits above AppLockCover, so it covers itself. In the
 * background it draws a blank page, so the app switcher shows nothing; while locked it draws the unlock card with the
 * crisis protocols and room tools, as AppLockCover does. It follows the lock itself, not the focused route: the page is
 * always private, and a route focused above it must not uncover it.
 * The buttons dismiss the sheet on the way: react-native-screens shows a pushed screen under a presented sheet, so a
 * push would open the protocols behind it. `onLeave` first holds the draft (content/captureHold.ts) and lets the route
 * go (CaseEditorSheet's usePreventRemove), so a dirty draft never blocks crisis and is there when the sheet reopens. AppLockCover, still mounted at the root, asks for Face ID by itself.
 */
export function GuardedSheet({
  children,
  onLeave,
}: React.PropsWithChildren<{ onLeave?: () => void }>) {
  const t = useTheme();
  const router = useRouter();
  const { locked, hidden } = useLock();
  const show = sheetCover(native && (locked || hidden), hidden);
  const leave = (href: "/(tabs)/or/crisis" | "/(tabs)/or") => {
    onLeave?.();
    router.dismissTo(href);
  };
  if (show === "blank")
    return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (show === "cover")
    return (
      <CoverFrame>
        <UnlockCard />
        {/* S-041 (D-74): a protocol in 2 taps from the locked sheet. */}
        <AnyFinger.Provider value>
          <Button
            danger
            title="Crisis protocols"
            onPress={() => leave("/(tabs)/or/crisis")}
          />
        </AnyFinger.Provider>
        <Button
          subtle
          title="Tools in the room"
          onPress={() => leave("/(tabs)/or")}
        />
      </CoverFrame>
    );
  return <>{children}</>;
}

export function AppLockCover() {
  const router = useRouter();
  const { locked, hidden, ready } = useLock();
  const show = useScreenCover();
  // Ask at once when a locked private screen comes into view (not while Gas is in the background).
  React.useEffect(() => {
    if (ready && show && locked && !hidden) void unlock("automatic");
  }, [ready, show, locked, hidden]);
  if (!show) return null;
  return (
    <CoverFrame fill>
      {hidden ? null : (
        <>
          <UnlockCard />
          {/* S-041 (D-74): crisis straight to the crisis list (a protocol in 2 taps, as before the single chip); the
              room tools keep their own way to the OR tab (2 taps to a tool, as before). */}
          <AnyFinger.Provider value>
            <Button
              danger
              title="Crisis protocols"
              onPress={() => router.navigate("/(tabs)/or/crisis")}
            />
          </AnyFinger.Provider>
          <Button
            subtle
            title="Tools in the room"
            onPress={() => router.navigate("/(tabs)/or")}
          />
        </>
      )}
    </CoverFrame>
  );
}

/** Preferences: the lock on or off and its timeout; weakening it asks for Face ID or the passcode. */
export function AppLockSettings() {
  const { data: setting } = useStore(appLockStore);
  const { canLock } = useLock();
  const [note, setNote] = React.useState<string>();
  if (!native)
    return (
      <Txt muted role="secondary">
        App lock: on the phone, Gas asks for Face ID or the passcode before it
        shows your cases.
      </Txt>
    );
  const change = async (to: LockSetting) => {
    const ok = await changeLock(setting, to);
    setNote(ok ? undefined : NOT_CHANGED);
  };
  return (
    <>
      <Choice
        label="App lock (Face ID or passcode)"
        options={["on", "off"]}
        value={setting.enabled ? "on" : "off"}
        onChange={(v) => void change({ ...setting, enabled: v === "on" })}
      />
      {setting.enabled ? (
        <Choice
          label="Lock after"
          options={TIMEOUTS.map((m) => `${m} min`)}
          value={`${setting.timeoutMinutes} min`}
          onChange={(v) =>
            void change({
              ...setting,
              timeoutMinutes: Number(
                v.split(" ")[0],
              ) as LockSetting["timeoutMinutes"],
            })
          }
        />
      ) : null}
      <Txt muted role="secondary">
        {canLock
          ? "Gas asks before it shows your case log, case pages and the ACGME tab, where your ACGME sign-in stays. Crisis protocols, calculators and the library stay open."
          : "This phone has no Face ID, Touch ID or passcode, so Gas cannot lock. Set a passcode in Settings → Face ID & Passcode."}
      </Txt>
      {note ? (
        <Txt muted role="secondary">
          {note}
        </Txt>
      ) : null}
    </>
  );
}
