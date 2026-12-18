/**
 * S-073: the flags in force on this build, and the catalogue's switch. Overrides live in Preferences.flags and pass
 * content/flags.ts activeFlags, so they apply only on development, preview and testflight builds on a phone.
 */
import { useMemo } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import { activeFlags, type Flag, type Flags } from "../content/flags";
import { preferencesStore, usePreference } from "./data";

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** The flags in force. Reads only Preferences.flags, whose reference a write to another preference keeps. */
export function useFlags(): Flags {
  const stored = usePreference("flags");
  return useMemo(
    () =>
      activeFlags(stored, {
        platform: Platform.OS,
        profile: Constants.expoConfig?.extra?.buildProfile,
      }),
    [stored],
  );
}

/** Store one override; other overrides are kept, and a stored value that is not an object starts afresh. */
export function setFlag(name: Flag, value: boolean) {
  return preferencesStore.update((p) => ({
    ...p,
    flags: { ...(isPlainObject(p.flags) ? p.flags : {}), [name]: value },
  }));
}
