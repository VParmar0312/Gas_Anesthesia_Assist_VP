/**
 * C-06: the one Supabase client (D-15), or null when this build has no backend configured (EXPO_PUBLIC_SUPABASE_URL
 * and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY are set per EAS environment; the publishable key is meant to ship in the
 * app). With no client every on-device feature still works and the account screen says sign-in is not available.
 *
 * The session (access and refresh tokens) is kept in the iOS Keychain through expo-secure-store, readable after the
 * first unlock and never copied to another device or a backup (THIS_DEVICE_ONLY). Values are split into chunks under
 * 1,800 characters, because SecureStore warns above 2,048 bytes and a session is about 2–3 KB. A binary built before
 * expo-secure-store was added falls back to AsyncStorage rather than crashing; the web preview uses AsyncStorage.
 */
import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireOptionalNativeModule } from "expo";
import { AppState, Platform } from "react-native";
import {
  backendConfig,
  chunkedStore,
  KeyValue,
  makeClient,
} from "./supabaseCore";

/** The Keychain through expo-secure-store when this binary has it; otherwise null. */
export function keychain(): KeyValue | null {
  if (Platform.OS === "web") return null;
  if (!requireOptionalNativeModule("ExpoSecureStore")) return null;
  // Loaded only once the native module is known to exist, so an older binary never evaluates it.
  const SecureStore =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("expo-secure-store") as typeof import("expo-secure-store");
  const options = {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  };
  return {
    getItem: (k) => SecureStore.getItemAsync(k, options),
    setItem: (k, v) => SecureStore.setItemAsync(k, v, options),
    removeItem: (k) => SecureStore.deleteItemAsync(k, options),
  };
}

export function sessionStorage(): KeyValue {
  const k = keychain();
  return k ? chunkedStore(k) : AsyncStorage;
}

let client: SupabaseClient | null | undefined;

/** The app's client, made on first use; null when the build has no backend. */
export function supabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const config = backendConfig();
  client = config ? makeClient(config, sessionStorage()) : null;
  if (client && Platform.OS !== "web") {
    const c = client;
    // Supabase's guidance for React Native: refresh tokens only while the app is in the foreground.
    AppState.addEventListener("change", (state) => {
      if (state === "active") void c.auth.startAutoRefresh();
      else void c.auth.stopAutoRefresh();
    });
  }
  return client;
}
