/**
 * B-14, L-20: the Face ID app lock over the whole app (rule in content/appLock.ts).
 *
 * Gas opens locked and locks again after the chosen time in the background. While Gas is in the app switcher a plain
 * cover hides the screen, so the last case or ACGME's page never shows in the snapshot. The screens underneath stay
 * mounted (the ACGME tab keeps its page), hidden from VoiceOver while locked. A phone without a passcode, the web
 * preview, and a binary built before the lock existed run unlocked.
 */
import React, { PropsWithChildren, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { Button, Txt, useTheme } from "../components/ui";
import { preferencesStore, useStore } from "../services/data";
import { authenticate, deviceCanLock } from "../services/deviceAuth";
import { lockSetting, shouldLock } from "../content/appLock";

export default function AppLock({ children }: PropsWithChildren) {
  const t = useTheme();
  const { data: p, loaded } = useStore(preferencesStore);
  const setting = lockSetting(p);
  const [canLock, setCanLock] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(false);
  const [cover, setCover] = useState(false);
  const hiddenAt = useRef<number | undefined>(undefined);
  const started = useRef(false);
  const asking = useRef(false);
  const live = useRef({ setting, canLock });
  live.current = { setting, canLock };

  const unlock = async () => {
    if (asking.current) return;
    asking.current = true;
    const ok = await authenticate("Unlock Gas");
    asking.current = false;
    if (ok) setLocked(false);
  };

  useEffect(() => {
    void deviceCanLock().then(setCanLock);
  }, []);

  // Cold start: once the preference and the device are known, lock if the lock is on.
  useEffect(() => {
    if (!loaded || canLock === null || started.current) return;
    started.current = true;
    if (
      shouldLock({ setting, deviceCanLock: canLock, coldStart: true, now: Date.now() })
    ) {
      setLocked(true);
      void unlock();
    }
    // Runs once, when both answers are in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, canLock]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      const { setting: s, canLock: c } = live.current;
      if (state === "background") hiddenAt.current = Date.now();
      // iOS takes the app-switcher snapshot as Gas leaves, so cover on "inactive" too. The Face ID sheet also makes
      // Gas "inactive": that covers for a moment but never relocks, because only "background" sets hiddenAt.
      if (state !== "active") {
        if (s.on && c) setCover(true);
        return;
      }
      setCover(false);
      if (
        shouldLock({
          setting: s,
          deviceCanLock: !!c,
          coldStart: false,
          hiddenAt: hiddenAt.current,
          now: Date.now(),
        })
      ) {
        setLocked(true);
        void unlock();
      }
      hiddenAt.current = undefined;
    });
    return () => sub.remove();
  }, []);

  const hide = locked || cover;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{ flex: 1 }}
        accessibilityElementsHidden={hide}
        importantForAccessibility={hide ? "no-hide-descendants" : "auto"}
      >
        {children}
      </View>
      {hide && (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: t.bg,
              alignItems: "center",
              justifyContent: "center",
              padding: 32,
              gap: 16,
            },
          ]}
          accessibilityViewIsModal
        >
          <Txt bold size={22}>
            Gas is locked
          </Txt>
          {locked && (
            <>
              <Txt muted>
                Your case log and ACGME sign-in stay on this phone. Unlock with
                Face ID or your passcode.
              </Txt>
              <Button title="Unlock" onPress={() => void unlock()} />
            </>
          )}
        </View>
      )}
    </View>
  );
}
