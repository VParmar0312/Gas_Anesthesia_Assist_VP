/**
 * B-14, L-20 (THREAT-MODEL T6): the app lock. The ACGME tab keeps its sign-in on the phone (D-50; the web view shares
 * cookies with the system store), so the lock is on by default: Gas asks for Face ID, or the phone's passcode, when it
 * starts and when it returns after the timeout. Turning the lock off, or lengthening the timeout, needs the same check.
 * On a phone with no Face ID, Touch ID or passcode, Gas cannot lock and says so in Preferences.
 *
 * Pure rules; features/AppLock.tsx holds the screen and the calls to iOS.
 */

export const TIMEOUTS = [1, 5, 15] as const;
export type TimeoutMinutes = (typeof TIMEOUTS)[number];

export type LockSetting = { enabled: boolean; timeoutMinutes: TimeoutMinutes };

/** Capnolog parity: on, five minutes. */
export const DEFAULT_LOCK: LockSetting = { enabled: true, timeoutMinutes: 5 };

export const isLockSetting = (v: unknown): v is LockSetting =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  typeof (v as LockSetting).enabled === "boolean" &&
  (TIMEOUTS as readonly number[]).includes((v as LockSetting).timeoutMinutes);

/**
 * Locked on return? `leftAt` is when Gas last went to the background (ms), null on a cold start, which always locks.
 * A clock that went backwards (time zone or manual change) locks too, rather than trusting it.
 */
export function lockedOnReturn(
  setting: LockSetting,
  canLock: boolean,
  leftAt: number | null,
  now: number,
): boolean {
  if (!setting.enabled || !canLock) return false;
  if (leftAt === null) return true;
  const away = now - leftAt;
  return away < 0 || away >= setting.timeoutMinutes * 60_000;
}

/** A change that weakens the lock (off, or a longer timeout) needs Face ID or the passcode first. */
export function needsCheck(from: LockSetting, to: LockSetting): boolean {
  // Turning the lock on, with any timeout, only makes it stronger.
  if (!from.enabled) return false;
  if (!to.enabled) return true;
  return to.timeoutMinutes > from.timeoutMinutes;
}

/**
 * Screens that are the resident's own record (case log, case pages, filing, weekly review, tonight's board, pre-chart,
 * pasted plans, account): covered whole while locked. Reference, calculators and crisis checklists never are (D-12; a
 * crisis must not wait on Face ID through a mask). Today, Plan and the OR tab hide only their personal cards
 * (features/AppLock.tsx `Private`).
 */
const PRIVATE = new Set([
  "log",
  "case",
  "case-plan",
  "file",
  "weekly-review",
  "capture",
  "board",
  "pre-chart",
  "paste-plan",
  "new-case",
  "account",
  // T-C3.6b: the sheet with the resident's totals, a page of its own on the iPhone.
  "starting-totals",
  // T-C3.6c: Wrap up's cases, and the main site and usual attending typed on the first run.
  "wrap-up",
  "first-run",
  // F-09 (U7.3): what each attending asks for, under their name.
  "attending",
  // U1.2 (S-072): the development scene loader writes the case log; covered like the log itself.
  "dev",
]);

/** `segments` as expo-router's useSegments gives them; route groups such as "(tabs)" are ignored. */
export function isPrivateRoute(segments: readonly string[]): boolean {
  const top = segments.find((s) => !/^\(.*\)$/.test(s));
  return top !== undefined && PRIVATE.has(top);
}

/** Public pages can contain personal cards too. Hide the whole snapshot while away. */
export function coverScreen(
  segments: readonly string[],
  locked: boolean,
  hidden: boolean,
) {
  return hidden || (locked && isPrivateRoute(segments));
}

/**
 * U2.2 (Y-11b, B-14b): what a native form sheet draws. A native sheet sits above AppLockCover, so it carries its own
 * cover: "blank" in the background (the app switcher's snapshot shows nothing), "cover" while locked (the unlock card
 * with the crisis protocols and room tools), "content" otherwise. `covered` is `locked || hidden` on the phone, not
 * useScreenCover(): that reads the focused route, and once a public route is focused the sheet, still on screen, would
 * show its draft. The sheet's own page is always private.
 */
export function sheetCover(
  covered: boolean,
  hidden: boolean,
): "content" | "blank" | "cover" {
  if (!covered) return "content";
  return hidden ? "blank" : "cover";
}
