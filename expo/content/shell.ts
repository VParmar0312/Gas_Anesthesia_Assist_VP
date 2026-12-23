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

/**
 * U4.2 fix (S-086): a screen of the OR tab's stack (its root, tools or a crisis page) is in front. The OR stack draws
 * OR-dim (app/(tabs)/or/_layout.tsx), so the JavaScript tab bar takes OR-dim's ground and tints with it
 * (app/(tabs)/_layout.tsx) and the whole tab keeps one scheme. Read from the router's pathname, which the tab layout
 * re-renders on: the tab route's nested state in its options lagged a push to /or/tools on the web.
 */
export function orTabShown(pathname: string): boolean {
  return /^\/or(\/|$)/.test(pathname);
}

/**
 * S-527: the "In room" bar above the native tab bar. Not on the OR tab, where it leads, nor on Today, whose first card is
 * that case: on the smallest iPhone it covered Today's Crisis chip and the first step of a crisis page.
 */
export function roomBarShown(pathname: string): boolean {
  return !orTabShown(pathname) && !/^\/(today\/?)?$/.test(pathname);
}

/**
 * U4.2 fix pass 4 (copy), fix pass 8: the OR tab's room control, closed. With glove mode off and OR-dim on auto (both
 * defaults) it is one plain word, "Display"; otherwise it names only the setting that differs from its default, in
 * full: "Glove mode on", "OR-dim on", "OR-dim off", or both ("Glove mode on · OR-dim on"). It never shows a bare
 * "Glove off" (read as an instruction) or "Dim auto" (jargon), and the default costs one word on the first screen
 * (surface budget, D-61). Its spoken name is the same words (WCAG 2.5.3).
 */
export function roomWords(glove: boolean, dim: "auto" | "on" | "off"): string {
  const changed = [glove ? "Glove mode on" : "", dim === "auto" ? "" : `OR-dim ${dim}`].filter(Boolean);
  return changed.length ? changed.join(" · ") : "Display";
}
