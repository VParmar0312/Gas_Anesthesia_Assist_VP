/**
 * U2.5 (S-079): a check-only switch that makes one screen throw while it draws, so scripts/safety-net-check.js can
 * drive a real render error through the safety net (features/SafetyNet.tsx) on the web export.
 *
 * Two locks, both needed:
 * - the build: a development build (`__DEV__`), or an export made with EXPO_PUBLIC_GAS_CRASH_PROBE=1, which Expo
 *   inlines at build time. Release builds set neither, so the condition folds to false and the minifier drops the
 *   throw (tests/safety-net.test.ts pins that no env file or eas.json sets the variable). A `--dev` web export is not
 *   used because its route chunks share one file name and do not load (Expo SDK 58, measured 18 Dec 2026).
 * - the run: `globalThis.__GAS_CRASH__` names the site. Only the check script sets it, before the app loads; nothing
 *   in the app ever does.
 */
export const CRASH_SITES = [
  "today-home",
  "today-about",
  "or-home",
  "or-crisis",
  "tool",
  "tabs-layout",
] as const;
export type CrashSite = (typeof CRASH_SITES)[number];

/** Throws a synthetic error when a check build was asked to crash this site. */
export function crashProbe(site: CrashSite): void {
  if (!(__DEV__ || process.env.EXPO_PUBLIC_GAS_CRASH_PROBE === "1")) return;
  if ((globalThis as { __GAS_CRASH__?: unknown }).__GAS_CRASH__ === site)
    throw new Error(`Synthetic crash for the safety-net check (${site})`);
}
