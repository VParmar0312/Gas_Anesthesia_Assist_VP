/**
 * B-14, L-20: the app lock (rules in content/appLock.ts). Gas asks for Face ID, or the phone's passcode, before it shows
 * the resident's own record when it starts and when it returns after the timeout; the ACGME tab's sign-in stays on the
 * phone (D-50), so the lock is its guard. Reference, calculators and crisis checklists stay open while locked. While
 * Gas is not in front, private screens are covered so the app switcher's snapshot shows nothing personal.
 * iOS and Android only: the web preview has no lock.
 */
import React from "react";
import { AppState, Platform, StyleSheet, View } from "react-native";
import { useRouter, useSegments } from "expo-router";
import * as LocalAuthentication from "expo-local-authentication";
import { Button, Card, Choice, Heading, Txt, useTheme } from "../components/ui";
import { appLockStore, useStore } from "../services/data";
import {
  coverScreen,
  lockedOnReturn,
  needsCheck,
  TIMEOUTS,
  type LockSetting,
} from "../content/appLock";

const native = Platform.OS === "ios" || Platform.OS === "android";

type LockState = { locked: boolean; hidden: boolean; canLock: boolean };
let state: LockState = { locked: native, hidden: false, canLock: native };
const listeners = new Set<() => void>();
const set = (s: Partial<LockState>) => {
  state = { ...state, ...s };
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};
const snapshot = () => state;

export const useLock = () =>
  React.useSyncExternalStore(subscribe, snapshot, snapshot);

/** Face ID, Touch ID or the passcode. True when it passed. */
export async function checkOwner(reason: string): Promise<boolean> {
  if (!native) return true;
  const r = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: "Cancel",
    disableDeviceFallback: false,
  }).catch(() => null);
  return !!r?.success;
}

let asking = false;
export async function unlock() {
  if (asking) return;
  asking = true;
  try {
    if (await checkOwner("Unlock your cases in Gas")) set({ locked: false });
  } finally {
    asking = false;
  }
}

/** Change the lock; turning it off or lengthening the timeout asks for Face ID or the passcode first. */
export async function changeLock(from: LockSetting, to: LockSetting) {
  if (needsCheck(from, to) && !(await checkOwner("Change the app lock")))
    return false;
  await appLockStore.update(() => to);
  return true;
}

/** Root layout: track the lock and the background cover. */
export function useAppLock() {
  const { data: setting, loaded } = useStore(appLockStore);
  // Read by the AppState listener below; kept current after each render (layout effects run before that effect).
  const settingRef = React.useRef(setting);
  React.useLayoutEffect(() => {
    settingRef.current = setting;
  });
  React.useEffect(() => {
    if (!native || !loaded) return;
    let leftAt: number | null = null;
    let cancelled = false;
    void LocalAuthentication.getEnrolledLevelAsync()
      .then((level) => level > LocalAuthentication.SecurityLevel.NONE)
      .catch(() => false)
      .then((canLock) => {
        if (cancelled) return;
        // A cold start always locks (leftAt null) when the lock is on and the phone can check the owner.
        const locked = lockedOnReturn(
          settingRef.current,
          canLock,
          null,
          Date.now(),
        );
        set({ canLock, locked });
      });
    const sub = AppState.addEventListener("change", (s) => {
      const on = settingRef.current.enabled && state.canLock;
      if (s === "active") {
        const locked =
          state.locked ||
          lockedOnReturn(settingRef.current, state.canLock, leftAt, Date.now());
        set({ hidden: false, locked });
      } else {
        if (s === "background" && leftAt === null) leftAt = Date.now();
        set({ hidden: on });
      }
      if (s === "active") leftAt = null;
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [loaded]);
  // Turning the lock off in Preferences unlocks at once.
  React.useEffect(() => {
    if (loaded && !setting.enabled) set({ locked: false });
  }, [loaded, setting.enabled]);
}

/** The unlock card shown in place of anything personal. */
export function UnlockCard() {
  return (
    <Card tone="slate">
      <Heading>Your cases are locked</Heading>
      <Txt muted>Crisis checklists, calculators and the library stay open.</Txt>
      <Button title="Unlock" onPress={() => void unlock()} />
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
export function AppLockCover() {
  const t = useTheme();
  const router = useRouter();
  const { locked, hidden } = useLock();
  const show = useScreenCover();
  // Ask at once when a locked private screen comes into view (not while Gas is in the background).
  React.useEffect(() => {
    if (show && locked && !hidden) void unlock();
  }, [show, locked, hidden]);
  if (!show) return null;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: t.bg, justifyContent: "center", padding: 20 },
      ]}
    >
      {hidden ? null : (
        <>
          <UnlockCard />
          <Button
            danger
            title="Crisis protocols and tools"
            onPress={() => router.navigate("/(tabs)/or")}
          />
        </>
      )}
    </View>
  );
}

/** Preferences: the lock on or off and its timeout; weakening it asks for Face ID or the passcode. */
export function AppLockSettings() {
  const { data: setting } = useStore(appLockStore);
  const { canLock } = useLock();
  const [note, setNote] = React.useState<string>();
  if (!native)
    return (
      <Txt muted size={13}>
        App lock: on the phone, Gas asks for Face ID or the passcode before it
        shows your cases.
      </Txt>
    );
  const change = async (to: LockSetting) => {
    const ok = await changeLock(setting, to);
    setNote(
      ok ? undefined : "Not changed: Face ID or the passcode did not pass.",
    );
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
      <Txt muted size={13}>
        {canLock
          ? "Gas asks before it shows your case log, case pages and the ACGME tab, where your ACGME sign-in stays. Crisis protocols, calculators and the library stay open."
          : "This phone has no Face ID, Touch ID or passcode, so Gas cannot lock. Set a passcode in Settings → Face ID & Passcode."}
      </Txt>
      {note ? (
        <Txt muted size={13}>
          {note}
        </Txt>
      ) : null}
    </>
  );
}
