/**
 * Craft program C0a step 3 (D-123, "Keep it, made safe"): over-the-air updates.
 *
 * What must stay true:
 * - only a build EAS makes with the testflight or development profile can receive an update; every other build (the
 *   store's, a preview, a simulator build, anything built on a laptop) has updates switched off and holds no update
 *   address, in the config and in the Expo.plist prebuild writes;
 * - a launch never waits for an update check, and an update is used at a cold start only: no code reloads Gas under the
 *   resident, and none is taken during a case in the room, a filing or a crisis event (tests/update-hold.test.ts);
 * - the runtime string is set by hand (tests/runtime-version.test.ts guards when it must be raised);
 * - nothing publishes an update but the owner: the helper script only prints the command (scripts/test_testflight.py).
 * The rule in words: ops/guides/TESTFLIGHT-LOOP.md, "Updates". Threat-model rows T5 and T14.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { UPDATE_PROFILES, updatesFor } from "../app.config";

const root = join(__dirname, "..");
const appJson = JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo;
type Profile = { extends?: string; env?: Record<string, string>; channel?: string; distribution?: string };
const eas = JSON.parse(readFileSync(join(root, "eas.json"), "utf8")).build as Record<string, Profile>;
const envOf = (name: string): Record<string, string> => {
  const p = eas[name];
  return { ...(p.extends ? envOf(p.extends) : {}), ...(p.env ?? {}) };
};

type Made = { updates?: { enabled?: boolean; url?: string; fallbackToCacheTimeout?: number; checkAutomatically?: string }; runtimeVersion?: unknown };

/** The variables a build of `profile` has: on an EAS machine (the profile's name set) or on a laptop (only its own env). */
function envFor(profile: string | null, onEas: boolean): Record<string, string> {
  const env: Record<string, string> = { ...(profile ? envOf(profile) : {}), EAS_BUILD_GIT_COMMIT_HASH: "0".repeat(40) };
  if (profile && onEas) env.EAS_BUILD_PROFILE = profile;
  return env;
}
/** Every variable any profile sets, plus the ones EAS sets: taken out of the surroundings before a config is made. */
const PROFILE_KEYS = (() => {
  const keys = new Set<string>(["EAS_BUILD_PROFILE", "EAS_BUILD_GIT_COMMIT_HASH", "APP_VARIANT"]);
  for (const name of Object.keys(eas)) for (const k of Object.keys(envOf(name))) keys.add(k);
  return keys;
})();

/** The config a build of `profile` gets: on an EAS machine (the profile's name set) or on a laptop (only its own env). */
async function configFor(profile: string | null, onEas: boolean): Promise<Made> {
  const make = (await import("../app.config")).default as unknown as (c: { config: unknown }) => Made;
  const keys = PROFILE_KEYS;
  const saved = new Map([...keys].map((k) => [k, process.env[k]]));
  try {
    for (const k of keys) delete process.env[k];
    Object.assign(process.env, envFor(profile, onEas));
    return make({ config: JSON.parse(JSON.stringify(appJson)) });
  } finally {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("app.json: one update address for this EAS project, no launch wait, no check by itself", () => {
  assert.equal(appJson.updates.url, `https://u.expo.dev/${appJson.extra.eas.projectId}`);
  // 0: the launch uses what is on the phone at once; the check runs after the app has started.
  assert.equal(appJson.updates.fallbackToCacheTimeout, 0);
  // D-150: the module never checks by itself; services/updateHold.ts looks when no case, filing or crisis is under way.
  assert.equal(appJson.updates.checkAutomatically, "NEVER");
  // app.json never switches updates on or off by itself: app.config.ts decides per profile.
  assert.equal("enabled" in appJson.updates, false);
  // No signing certificate until the owner answers at the Build A pause (craft program §9): updates are unsigned.
  assert.equal("codeSigningCertificate" in appJson.updates, false);
});

/** Builds with updates off: the store's, a preview, a simulator build, and everything made with no EAS profile name. */
const OFF = [
  ["production", true],
  ["production", false],
  ["preview", true],
  ["preview", false],
  ["simulator", true],
  ["simulator", false], // the local development variant: its "development" is a label, not an EAS profile
  ["development", false],
  ["testflight", false], // a laptop export without EAS_BUILD_PROFILE is not a tester build
  [null, false],
] as const;
const ON = [
  ["testflight", true],
  ["development", true],
] as const;

test("a store build, and every build but EAS's two tester profiles, has updates off and no update address", async () => {
  for (const [profile, onEas] of OFF) {
    const name = `${profile ?? "no profile"}${onEas ? " on EAS" : " on a laptop"}`;
    const made = await configFor(profile, onEas);
    assert.equal(made.updates?.enabled, false, `${name}: updates off`);
    assert.equal(made.updates && "url" in made.updates, false, `${name}: no address`);
    assert.equal(made.updates?.fallbackToCacheTimeout, 0);
    assert.equal(made.runtimeVersion, appJson.runtimeVersion, `${name}: app.config.ts does not replace the runtime string`);
  }
  assert.equal(eas.production.distribution, "store");
});

test("only a build EAS makes with the testflight or development profile can receive an update", async () => {
  assert.deepEqual([...UPDATE_PROFILES], ["testflight", "development"]);
  for (const [profile, onEas] of ON) {
    const made = await configFor(profile, onEas);
    assert.equal(made.updates?.enabled, true, `${profile}: updates on`);
    assert.equal(made.updates?.url, appJson.updates.url, `${profile}: the address`);
    assert.equal(made.updates?.fallbackToCacheTimeout, 0, `${profile}: no launch wait`);
    assert.equal(made.runtimeVersion, appJson.runtimeVersion, `${profile}: app.config.ts does not replace the runtime string`);
  }
});

/** Expo.plist as prebuild would write it for these variables (no native project is made: `expo config --type introspect`). */
function expoPlist(profile: string | null, onEas: boolean): Record<string, unknown> {
  const env: NodeJS.ProcessEnv = { ...process.env, EXPO_NO_TELEMETRY: "1" };
  for (const k of PROFILE_KEYS) delete env[k];
  Object.assign(env, envFor(profile, onEas));
  const r = spawnSync("npx", ["expo", "config", "--type", "introspect", "--json"], { cwd: root, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, `expo config --type introspect failed: ${(r.stderr || "").slice(-400)}`);
  return JSON.parse(r.stdout)._internal.modResults.ios.expoPlist as Record<string, unknown>;
}

test("what prebuild writes into Expo.plist: off with no address for every build but the two tester profiles on EAS", () => {
  // The two tests above read the config object. This one reads the file the native module reads, so a plugin or a
  // later edit that writes the update keys another way cannot pass unseen.
  for (const [profile, onEas] of [["production", true], ["production", false], ["preview", true], ["simulator", true], ["development", false], [null, false]] as const) {
    const name = `${profile ?? "no profile"}${onEas ? " on EAS" : " on a laptop"}`;
    const plist = expoPlist(profile, onEas);
    assert.equal(plist.EXUpdatesEnabled, false, `${name}: EXUpdatesEnabled`);
    for (const key of ["EXUpdatesURL", "EXUpdatesRequestHeaders", "EXUpdatesCodeSigningCertificate"])
      assert.equal(key in plist, false, `${name}: no ${key}`);
    assert.equal(plist.EXUpdatesRuntimeVersion, appJson.runtimeVersion, `${name}: the runtime string`);
    assert.equal(plist.EXUpdatesLaunchWaitMs, 0, `${name}: no launch wait`);
  }
  for (const [profile, onEas] of ON) {
    const plist = expoPlist(profile, onEas);
    assert.equal(plist.EXUpdatesEnabled, true, `${profile}: EXUpdatesEnabled`);
    assert.equal(plist.EXUpdatesURL, appJson.updates.url, `${profile}: the address`);
    assert.equal(plist.EXUpdatesRuntimeVersion, appJson.runtimeVersion, `${profile}: the runtime string`);
    assert.equal(plist.EXUpdatesLaunchWaitMs, 0, `${profile}: no launch wait`);
    // Unsigned until the owner decides at the Build A pause.
    assert.equal("EXUpdatesCodeSigningCertificate" in plist, false);
  }
});

test("updatesFor: every name but the two tester profiles is off, and the input is never changed", () => {
  const given = { url: "https://u.expo.dev/x", fallbackToCacheTimeout: 0 };
  for (const name of ["", "production", "preview", "simulator", "Testflight", "testflight ", "store", "anything"]) {
    const out = updatesFor(name, given);
    assert.equal(out.enabled, false, JSON.stringify(name));
    assert.equal("url" in out, false, JSON.stringify(name));
  }
  assert.deepEqual(updatesFor("testflight", given), { ...given, enabled: true });
  assert.deepEqual(updatesFor("development", undefined), { enabled: true });
  assert.deepEqual(updatesFor("production", undefined), { enabled: false });
  assert.deepEqual(given, { url: "https://u.expo.dev/x", fallbackToCacheTimeout: 0 });
});

test("updates go to the testflight channel, which no other profile shares", () => {
  assert.equal(eas.testflight.channel, "testflight");
  for (const [name, p] of Object.entries(eas)) {
    if (name !== "testflight") assert.notEqual(p.channel, "testflight", name);
  }
});

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name === "ios" || name === "android" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) out.push(p);
  }
  return out;
}

test("no app code reloads Gas; one file checks for, fetches and holds an update, and calls nothing else of the module", () => {
  // App code that reloads (expo-updates, expo's reloadAppAsync, React Native's DevSettings) would restart Gas under the
  // resident. S-823 (D-150): services/updateHold.ts alone checks, fetches and sets the headers that hold an update back
  // (tests/update-hold.test.ts). The JavaScript package, which can also reload, is still imported nowhere.
  const SKIP = new Set(["node_modules", "tests", "scripts", "dist", "ios", "android", "docs", "assets", "test-results"]);
  const dirs = readdirSync(root).filter((d) => !SKIP.has(d) && !d.startsWith(".") && statSync(join(root, d)).isDirectory());
  for (const must of ["app", "components", "content", "features", "services", "utils"]) assert.ok(dirs.includes(must), must);
  const files = dirs.flatMap((d) => sources(join(root, d)));
  assert.ok(files.length > 200, "the app's sources were read");
  const having = (what: RegExp) => files.filter((f) => what.test(readFileSync(f, "utf8"))).map((f) => f.slice(root.length + 1));
  assert.deepEqual(having(/\b(reloadAsync|reloadAppAsync|setUpdateURLAndRequestHeadersOverride|setExtraParamAsync)\b|["']expo-updates["']|DevSettings\.reload\(/), []);
  const HOLD = "services/updateHold.ts";
  assert.deepEqual(having(/\b(fetchUpdateAsync|checkForUpdateAsync|setUpdateRequestHeadersOverride|getExtraParamsAsync)\b/), [HOLD]);
  const hold = readFileSync(join(root, HOLD), "utf8");
  assert.deepEqual([...new Set([...hold.matchAll(/\bnative!?\??\.(\w+)\(/g)].map((m) => m[1]))].sort(), [
    "checkForUpdateAsync",
    "fetchUpdateAsync",
    "getExtraParamsAsync",
    "setUpdateRequestHeadersOverride",
  ]);
  assert.doesNotMatch(hold, /\breload\b|native!?\??\.?\[/, "the module's own reload is not named");
  // C3.1 (S-824): the running update's id is read from the native module's own constants, in one file, which calls nothing.
  assert.deepEqual(having(/ExpoUpdates/), [HOLD, "services/updateInfo.ts"]);
  assert.equal(hold.split("ExpoUpdates").length - 1, 1);
  const text = readFileSync(join(root, "services/updateInfo.ts"), "utf8");
  assert.equal(text.split("ExpoUpdates").length - 1, 1);
  assert.match(text, /type Native = \{ isEnabled\?: boolean; updateId\?: string \| null; runtimeVersion\?: string \| null; isEmbeddedLaunch\?: boolean \};/);
  assert.doesNotMatch(text, /native\??\.\w+\(/, "nothing of the module is called");
});

test("app.json lists each blocked Android permission once and none that prebuild adds by itself", () => {
  const blocked: string[] = appJson.android.blockedPermissions;
  assert.equal(new Set(blocked).size, blocked.length, "no permission is listed twice");
  assert.deepEqual([...blocked].sort(), [
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.CAMERA",
    "android.permission.RECORD_AUDIO",
  ]);
  // USE_BIOMETRIC and USE_FINGERPRINT come from the expo-local-authentication plugin at prebuild; a copy written into
  // app.json by a tool is noise (24 Dec 2026).
  assert.equal("permissions" in appJson.android, false);
});
