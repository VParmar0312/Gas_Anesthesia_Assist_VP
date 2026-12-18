/**
 * U1.8 (Y-11): the one hook module that reads the classicShell flag for the tab shell (content/shell.ts). Screens import
 * this, never services/flags or content/flags (S-073: only the catalogue and the services read a flag).
 */
import { Platform } from "react-native";
import { NATIVE_SHELL, nativeShellPossible } from "../content/shell";
import { useFlags } from "./flags";

/** The native tab shell can be drawn on this build: iOS, NATIVE_SHELL on, classicShell off. */
export function useNativeShellPossible(): boolean {
  const { classicShell } = useFlags();
  return nativeShellPossible({ os: Platform.OS, nativeShell: NATIVE_SHELL, classicShell });
}

/** The classicShell tester flag (S-073), for the tab layout's one choice per launch. */
export function useClassicShell(): boolean {
  return useFlags().classicShell;
}
