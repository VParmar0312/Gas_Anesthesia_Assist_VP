/**
 * U1.8 (Y-11, Y-11a): which tab shell Gas draws. The native shell (a UITabBarController with SF Symbols, from
 * expo-router/native-tabs) is iOS only and stays off in builds until NATIVE_SHELL is turned on; glove mode keeps the
 * larger JavaScript tab bar, and the tester switch classicShell (S-073) brings the JavaScript shell back for comparison.
 * app/(tabs)/_layout.tsx chooses once per launch, so toggling glove mode never swaps the tab bar under an open screen.
 */

/** The build switch for the native shell. Off: every platform draws the JavaScript tabs, as before U1.8. */
export const NATIVE_SHELL: boolean = true; // set true in the commit whose simulator check passed (Y-11, UltraCode)

/**
 * U2.2 (Y-11b): the build switch for the native sheet. On iOS with it on, /capture (Start a case) opens as a native
 * form sheet with a grabber instead of a card with its own drawn sheet; the web and Android keep the drawn sheet.
 * Unlike the shell, classicShell does not reach it: the root stack fixes the presentation when it mounts, and the
 * tester flags load later. On since 18 Dec 2026: the simulator close test passed on iPhone 17 Pro and Gas SE
 * (iOS 26.2; ledger Y-11b).
 */
export const NATIVE_SHEET: boolean = true;

/** The native form sheet is used: iOS and the build switch on. */
export function nativeSheetOn(os: string, nativeSheet: boolean): boolean {
  return os === "ios" && nativeSheet;
}

export type Shell = "native" | "javascript";

export type ShellInputs = {
  /** Platform.OS */
  os: string;
  /** Glove mode is on (Preferences). */
  glove: boolean;
  /** The build switch, NATIVE_SHELL. */
  nativeShell: boolean;
  /** The tester flag from services/flags.ts useFlags(). */
  classicShell: boolean;
};

/** The native shell can be drawn on this build: iOS, the build switch on and the classic shell not asked for. */
export function nativeShellPossible({ os, nativeShell, classicShell }: Omit<ShellInputs, "glove">): boolean {
  return os === "ios" && nativeShell && !classicShell;
}

/** "native" only on iOS, with glove mode off, the build switch on and the classic shell off; otherwise "javascript". */
export function chooseShell(inputs: ShellInputs): Shell {
  return nativeShellPossible(inputs) && !inputs.glove ? "native" : "javascript";
}

/** Shown beside the glove switch when the native shell is possible: the native bar's size is fixed until Gas reopens. */
export const GLOVE_TAB_BAR_NOTICE = "The larger tab bar applies the next time Gas opens.";
