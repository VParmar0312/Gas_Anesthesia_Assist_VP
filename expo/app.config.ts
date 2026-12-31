/**
 * B-03e: stamps each build with the commit it was built from, so the owner can tell which version a TestFlight build
 * is. Everything else stays in app.json (this file only adds to it). EAS sets EAS_BUILD_GIT_COMMIT_HASH and
 * EAS_BUILD_PROFILE on its build machines; a local build falls back to `git rev-parse`.
 *
 * B-03h: APP_VARIANT=development (set by the development and simulator profiles in eas.json, or by hand for
 * `npx expo run:ios`) gives the build its own bundle ID and name, so it installs beside the TestFlight and App Store
 * app instead of replacing it. Production builds never set it and keep the App Store bundle ID.
 */
import { execSync } from "node:child_process";
import type { ConfigContext, ExpoConfig } from "expo/config";
import { withEntitlementsPlist, withInfoPlist } from "expo/config-plugins";

/**
 * L-07a: what the release build's Info.plist and entitlements should not carry. A local prebuild (run 141, again in run
 * 144) showed two things Gas does not use in a store build:
 * - NSLocalNetworkUsageDescription and NSBonjourServices, added by expo-dev-client so the development launcher can find
 *   a dev server. A TestFlight or App Store build has no dev server, so the prompt would ask for access Gas never uses.
 * - aps-environment, added by expo-notifications. Gas schedules local notifications only (features/FilingReminder.tsx);
 *   it never asks for a push token, and the 2.0 privacy policy says no push. Local notifications need no entitlement.
 * Development builds (APP_VARIANT=development, the development and simulator profiles) keep the local-network keys.
 */
export const DEV_ONLY_INFO_KEYS = [
  "NSLocalNetworkUsageDescription",
  "NSBonjourServices",
] as const;

export function trimInfoPlist<T extends Record<string, unknown>>(
  plist: T,
  variant: string | undefined,
): T {
  if (variant === "development") return plist;
  const out: Record<string, unknown> = { ...plist };
  for (const key of DEV_ONLY_INFO_KEYS) delete out[key];
  return out as T;
}

export function trimEntitlements<T extends Record<string, unknown>>(
  entitlements: T,
): T {
  const out: Record<string, unknown> = { ...entitlements };
  delete out["aps-environment"];
  return out as T;
}

/** L-07a: drop the dev launcher's local-network keys from store builds and the unused push entitlement from all. */
// Kept in this file: the Expo config loader compiles app.config.ts but cannot load a separate .ts module from it.
const withReleaseTrim = (config: ExpoConfig): ExpoConfig =>
  withEntitlementsPlist(
    withInfoPlist(config, (c) => {
      c.modResults = trimInfoPlist(c.modResults, process.env.APP_VARIANT);
      return c;
    }),
    (c) => {
      c.modResults = trimEntitlements(c.modResults);
      return c;
    },
  );

function commit(): string {
  if (process.env.EAS_BUILD_GIT_COMMIT_HASH)
    return process.env.EAS_BUILD_GIT_COMMIT_HASH;
  try {
    return execSync("git rev-parse HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

/**
 * UltraCode (D-105): in the development variant only, the dev client opens the last bundle without its launcher
 * screen, skips the first-run sheet, and hides the floating tools button and the menu at launch, so none of them sit
 * in simulator screenshots. The dev menu still opens with the shake gesture or Ctrl-Cmd-Z. Store builds never carry
 * expo-dev-client's launcher, so nothing changes there.
 */
export const DEV_CLIENT_PLUGIN: [string, Record<string, unknown>] = [
  "expo-dev-client",
  {
    launchMode: "most-recent",
    toolsButton: false,
    showMenuAtLaunch: false,
    skipOnboarding: true,
  },
];

/**
 * Craft program C0a step 3 (D-123: the owner's "Keep it, made safe"): over-the-air updates exist on tester builds only.
 * app.json holds the update address once; this function keeps it, switched on, for a build EAS makes with the
 * testflight or development profile, and for everything else (production, preview, simulator, a build or export made
 * on a laptop with no EAS profile, the local development variant included) switches updates off and takes the address
 * out, so that binary has no update server to ask (Expo.plist: EXUpdatesEnabled false, no EXUpdatesURL) and starts from
 * the bundle built into it. A launch does not wait for an update check (fallbackToCacheTimeout 0 in app.json), and a
 * downloaded update is used at a cold start: services/updateHold.ts decides which one may (D-150: never with a case In
 * room, a filing or a crisis under way), and Gas's own code never reloads. The rule for publishing is in
 * ops/guides/TESTFLIGHT-LOOP.md ("Updates: the rule"); tests/updates-config.test.ts pins all of this, down to what
 * prebuild writes into Expo.plist.
 */
export const UPDATE_PROFILES: readonly string[] = ["testflight", "development"];

export function updatesFor(
  profile: string,
  updates: ExpoConfig["updates"],
): NonNullable<ExpoConfig["updates"]> {
  if (UPDATE_PROFILES.includes(profile)) return { ...updates, enabled: true };
  const rest = { ...updates };
  delete rest.url;
  return { ...rest, enabled: false };
}

/** The profile a build reports (S-111, S-113): the EAS profile, or "development" for a local development variant. */
export function buildProfile(): string {
  return (
    process.env.EAS_BUILD_PROFILE ??
    (process.env.APP_VARIANT === "development" ? "development" : "")
  );
}

export default ({ config }: ConfigContext): ExpoConfig =>
  withReleaseTrim({
    ...config,
    // The EAS profile alone decides: a local build has none (its "development" below is a label for About this build).
    updates: updatesFor(process.env.EAS_BUILD_PROFILE ?? "", config.updates),
    ...(process.env.APP_VARIANT === "development"
      ? {
          name: "Gas (dev)",
          plugins: [DEV_CLIENT_PLUGIN, ...(config.plugins ?? [])],
          ios: {
            ...config.ios,
            bundleIdentifier: `${config.ios?.bundleIdentifier}.dev`,
          },
          android: config.android?.package
            ? { ...config.android, package: `${config.android.package}.dev` }
            : config.android,
        }
      : {}),
    extra: {
      ...config.extra,
      buildCommit: commit(),
      // S-111: a local development-variant dev client (npx expo run:ios or expo start with APP_VARIANT=development)
      // has no EAS profile; it is a tester build, so it reports "development". Store builds never set APP_VARIANT.
      buildProfile: buildProfile(),
    },
  } as ExpoConfig);
