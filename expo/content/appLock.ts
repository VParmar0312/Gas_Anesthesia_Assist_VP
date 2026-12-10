/**
 * B-14 and L-20 (P-07, THREAT-MODEL T6): when Gas asks for Face ID (or the device passcode).
 *
 * D-50 keeps the ACGME session on the phone, inside the in-app web view, so a phone left unlocked on a desk would
 * otherwise open straight onto the resident's case log and ACGME account. The lock is on by default (parity with
 * Capnolog, ops/PARITY.md row "Face ID app lock") and locks after 5 minutes in the background. Anything that weakens
 * it (turning it off, waiting longer) needs the same authentication, so someone holding an unlocked phone cannot
 * switch it off. With the lock off, filing still asks before ACGME's page is shown or Submit is pressed.
 *
 * Pure: the screens pass the clock and the device's answers in.
 */

export const LOCK_AFTER = ["immediately", "1 min", "5 min", "15 min"] as const;
export type LockAfter = (typeof LOCK_AFTER)[number];
export type LockSetting = { on: boolean; after: LockAfter };

export const DEFAULT_LOCK: LockSetting = { on: true, after: "5 min" };

const MINUTES: Record<LockAfter, number> = {
  immediately: 0,
  "1 min": 1,
  "5 min": 5,
  "15 min": 15,
};

export const isLockAfter = (v: unknown): v is LockAfter =>
  typeof v === "string" && (LOCK_AFTER as readonly string[]).includes(v);

/** The setting from saved preferences; absent fields mean the default (on, 5 minutes). */
export function lockSetting(p: {
  appLock?: "on" | "off";
  lockAfter?: string;
}): LockSetting {
  return {
    on: p.appLock !== "off",
    after: isLockAfter(p.lockAfter) ? p.lockAfter : DEFAULT_LOCK.after,
  };
}

/**
 * Should Gas be locked now?
 * - `deviceCanLock`: the phone has a passcode or Face ID set up (without one there is nothing to ask for).
 * - `coldStart`: Gas has just opened; a locked phone's Gas opens locked.
 * - `hiddenAt`: when Gas last went to the background (ms), if it has.
 */
export function shouldLock(a: {
  setting: LockSetting;
  deviceCanLock: boolean;
  coldStart: boolean;
  hiddenAt?: number;
  now: number;
}): boolean {
  if (!a.setting.on || !a.deviceCanLock) return false;
  if (a.coldStart) return true;
  if (a.hiddenAt === undefined) return false;
  return a.now - a.hiddenAt >= MINUTES[a.setting.after] * 60_000;
}

/** Does this change make the lock weaker (off, or a longer wait)? Those need authentication first. */
export function weakens(from: LockSetting, to: LockSetting): boolean {
  if (!from.on) return false; // from off, any change is at least as strong
  if (!to.on) return true;
  return MINUTES[to.after] > MINUTES[from.after];
}

/** How long one authentication covers filing when the app lock is off. */
export const FILING_AUTH_MINUTES = 5;

/**
 * L-20: before ACGME's page is shown or Submit is pressed. With the app lock on, the lock itself covers this (Gas is
 * never open past the timeout without Face ID). With it off, ask unless the resident authenticated in the last
 * 5 minutes. A phone with no passcode cannot be asked.
 */
export function filingNeedsAuth(a: {
  setting: LockSetting;
  deviceCanLock: boolean;
  lastAuthAt?: number;
  now: number;
}): boolean {
  if (a.setting.on || !a.deviceCanLock) return false;
  return (
    a.lastAuthAt === undefined ||
    a.now - a.lastAuthAt >= FILING_AUTH_MINUTES * 60_000
  );
}
