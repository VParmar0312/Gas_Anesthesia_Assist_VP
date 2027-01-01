/**
 * Craft program C0a step 3 (D-123): the runtime string.
 *
 * A build only loads an over-the-air update whose runtime string equals its own (app.json `runtimeVersion`, written
 * into the binary as EXUpdatesRuntimeVersion). The string is set by hand, "2.0.0-n<number>". The `appVersion` policy
 * would give every 2.0.0 build one runtime whatever native modules it holds; the `fingerprint` policy was not taken
 * because out of the box it also hashes `extra`, which app.config.ts fills with the commit.
 *
 * The rule (lead only): raise the number in the same commit as any change to what a build is made of: the installed
 * packages, the native modules a build links, the native part of app.json, app.config.ts, the build profiles in
 * eas.json, or a local module. Then an update made after the change cannot reach a build made before it, which may
 * lack a native module the new JavaScript calls. `npm audit fix` moves installed packages too: it needs a new
 * runtime string and so a new build before the next update.
 *
 * This test makes the rule hard to forget. It fingerprints those inputs and compares with the fingerprint recorded for
 * the current runtime string. When it fails, do NOT paste the new fingerprint over the old one: append a new entry to
 * RUNTIMES with the next number, and set the same string in app.json. Entries are never edited or removed; the last
 * test reads this file's own history and fails when one was. (If a change is taken back out exactly, the entry after it
 * simply repeats an older fingerprint under a new number.)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const sha = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");

/** Every runtime string Gas has had, oldest first, with the fingerprint of the native inputs it stands for. */
export const RUNTIMES: { runtime: string; inputs: string; since: string }[] = [
  {
    runtime: "2.0.0-n0",
    inputs: "cae5eba5b051ae7cd8fa22c5d5bdc0d896b65ef5fe90327e222c0294ea97c73c",
    since: "craft C0a step 3, 24 Dec 2026: expo-updates added; the first build with it is Build 0",
  },
  {
    runtime: "2.0.0-n1",
    inputs: "262d9e5246f6e450c8a076bb1fb294fee48a3073a160f05bd7d298d9c8bae7e2",
    since:
      "craft C1.0, 25 Dec 2026: Build A's native set (Expo 58.1.5 pins, @expo/ui, expo-image, expo-glass-effect, expo-keep-awake, expo-sharing, expo-store-review, Reanimated 4.7.1 and Worklets 0.13.3 as direct dependencies, the local module gas-system, splash colours, GAS_MOTION_ENGINE in eas.json)",
  },
  {
    runtime: "2.0.0-n2",
    inputs: "66f314bf9274ba15a9843b06194b0724395f6508623c2f7a03fa889fc407071f",
    since:
      "craft C3.1, 29 Dec 2026: the native set of n1, with GAS_MOTION_ENGINE no longer counted: it chooses JavaScript at every export, so a later change of engine reaches Build A as an update",
  },
  {
    runtime: "2.0.0-n3",
    inputs: "015fed05d3250e560b44ab8a3212c6761025ada5bee1f7f430c86eaffb3e1e4d",
    since:
      "craft K1, 31 Dec 2026: Build A's native set. The local module gas-system gains the app switcher cover and the marks for what stays out of phone backups (S-891, S-834, S-962); in app.json, cases are in the phone's own backup and automatic update checks are off (D-150, D-152)",
  },
  {
    runtime: "2.0.0-n4",
    inputs: "9e55bf5d053dfdd7e95c8170d35172685c27d6572ca5b6e4e74475c7890a4040",
    since:
      "craft K1, 31 Dec 2026: the local module gas-system keeps the window of its app switcher cover ready ahead of time, so that iOS draws the cover in its next frame (S-891, S-834)",
  },
];

/** app.json keys that never reach the native project or the update protocol. Everything else is fingerprinted. */
const NOT_NATIVE = new Set(["runtimeVersion", "extra", "name", "slug", "owner", "web"]);

function filesUnder(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) filesUnder(p, out);
    else out.push(p);
  }
  return out;
}

/** Sorted keys at every level, so the fingerprint does not depend on the order a tool wrote them in. */
function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.keys(value as object)
        .sort()
        .map((k) => [k, stable((value as Record<string, unknown>)[k])]),
    );
  return value;
}

function json(command: string, args: string[]): Record<string, unknown> {
  const r = spawnSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, `${command} ${args.join(" ")} failed: ${(r.stderr || "").slice(-300)}`);
  return JSON.parse(r.stdout) as Record<string, unknown>;
}

/**
 * The native modules a build links, as the Podfile and the Gradle settings ask for them: Expo modules and React Native
 * libraries, each with its version. It also sees a library that is only a devDependency, and one switched off in
 * react-native.config.js or in package.json's expo.autolinking, which the lockfile list below cannot.
 */
export function linkedModules(): string[] {
  const out: string[] = [];
  for (const platform of ["apple", "android"]) {
    const found = json("npx", ["expo-modules-autolinking", "resolve", "--platform", platform, "--json"]);
    for (const m of (found.modules ?? []) as { packageName: string; packageVersion: string }[])
      out.push(`expo ${platform} ${m.packageName}@${m.packageVersion}`);
  }
  for (const platform of ["ios", "android"]) {
    const found = json("node", ["--eval", "require('expo/bin/autolinking')", "expo-modules-autolinking", "react-native-config", "--json", "--platform", platform]);
    for (const [name, dep] of Object.entries((found.dependencies ?? {}) as Record<string, { root: string }>)) {
      const version = (JSON.parse(readFileSync(join(dep.root, "package.json"), "utf8")) as { version: string }).version;
      out.push(`react-native ${platform} ${name}@${version}`);
    }
  }
  return out.sort();
}

export function nativeInputs(): { fingerprint: string; parts: Record<string, string> } {
  const pkg = JSON.parse(read("package.json"));
  const lock = JSON.parse(read("package-lock.json"));
  const app = JSON.parse(read("app.json")).expo as Record<string, unknown>;
  const eas = JSON.parse(read("eas.json")) as { build: Record<string, { env?: Record<string, string> }> };
  // Every installed package a build can hold: the lockfile's entries that are not development-only, with versions.
  const installed = Object.entries(lock.packages as Record<string, { version?: string; dev?: boolean }>)
    .filter(([path, p]) => path.startsWith("node_modules/") && !p.dev)
    .map(([path, p]) => `${path}@${p.version}`)
    .sort();
  // The build profiles, without the EXPO_PUBLIC_ values and the motion engine's name: those choose JavaScript,
  // set again at every export, and both engines are in no native file (C3.1).
  const profiles = Object.fromEntries(
    Object.entries(eas.build).map(([name, p]) => [
      name,
      { ...p, env: Object.fromEntries(Object.entries(p.env ?? {}).filter(([k]) => !k.startsWith("EXPO_PUBLIC_") && k !== "GAS_MOTION_ENGINE")) },
    ]),
  );
  const local = ["modules", "plugins", "patches"].flatMap((d) => filesUnder(join(root, d)));
  for (const f of ["react-native.config.js", "react-native.config.ts", ".easignore"]) if (existsSync(join(root, f))) local.push(join(root, f));
  const parts: Record<string, string> = {
    dependencies: sha(JSON.stringify(stable({ dependencies: pkg.dependencies, overrides: pkg.overrides ?? {}, expo: pkg.expo ?? null }))),
    installed: sha(installed.join("\n")),
    linked: sha(linkedModules().join("\n")),
    appJson: sha(JSON.stringify(stable(Object.fromEntries(Object.entries(app).filter(([k]) => !NOT_NATIVE.has(k)))))),
    appConfig: sha(read("app.config.ts")),
    easBuild: sha(JSON.stringify(stable(profiles))),
    localFiles: sha(local.map((f) => `${f.slice(root.length + 1)}:${sha(readFileSync(f))}`).join("\n")),
  };
  return { fingerprint: sha(JSON.stringify(stable(parts))), parts };
}

const app = JSON.parse(read("app.json")).expo;
const current = RUNTIMES[RUNTIMES.length - 1];

test("the runtime string is set by hand and is the newest recorded one", () => {
  assert.equal(typeof app.runtimeVersion, "string", "a policy object is not allowed (see the note at the top)");
  assert.match(app.runtimeVersion, /^\d+\.\d+\.\d+-n\d+$/);
  assert.equal(app.runtimeVersion, current.runtime);
  assert.ok(app.runtimeVersion.startsWith(`${app.version}-n`), "the string starts with the app version");
  // Neither platform overrides it (tests/updates-config.test.ts checks that app.config.ts does not either).
  assert.equal(app.ios?.runtimeVersion, undefined);
  assert.equal(app.android?.runtimeVersion, undefined);
});

test("the native inputs are the ones recorded for this runtime string (raise the number when they change)", () => {
  const now = nativeInputs();
  assert.equal(
    now.fingerprint,
    current.inputs,
    `What a build is made of changed since "${current.runtime}" was recorded (installed packages, linked native modules, the ` +
      `native part of app.json, app.config.ts, eas.json build profiles or a local module). Lead only: APPEND ` +
      `{ runtime: "${current.runtime.replace(/\d+$/, (n) => String(Number(n) + 1))}", inputs: "${now.fingerprint}" } to RUNTIMES in ` +
      `this file and set the same runtimeVersion in app.json, in the same commit as the change. Never edit an existing ` +
      `entry: the history test below fails if you do. Parts now: ${JSON.stringify(now.parts)}`,
  );
});

test("runtime strings only ever go up, one at a time", () => {
  const numbers = RUNTIMES.map((r) => Number(/-n(\d+)$/.exec(r.runtime)?.[1]));
  numbers.forEach((n, i) => assert.equal(n, i, `entry ${i} is n${i}`));
  assert.equal(new Set(RUNTIMES.map((r) => r.runtime)).size, RUNTIMES.length, "no runtime string twice");
  for (const r of RUNTIMES) {
    assert.match(r.inputs, /^[0-9a-f]{64}$/);
    assert.ok(r.since.length > 10, "each entry says when and why");
  }
  // So a bundle exported today carries a string no older build has, and an older build refuses it.
  for (const r of RUNTIMES.slice(0, -1)) assert.notEqual(r.runtime, current.runtime);
});

/** The fingerprint an entry had in the first commit that held its runtime string in this file; null with no history. */
function firstRecorded(runtime: string): string | null {
  const file = "expo/tests/runtime-version.test.ts";
  const repo = join(root, "..");
  const log = spawnSync("git", ["log", "--reverse", "--format=%H", `-S"${runtime}"`, "--", file], { cwd: repo, encoding: "utf8" });
  const first = log.status === 0 ? log.stdout.trim().split("\n")[0] : "";
  if (!first) return null;
  const show = spawnSync("git", ["show", `${first}:${file}`], { cwd: repo, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (show.status !== 0) return null;
  const at = new RegExp(`runtime: "${runtime.replace(/[.]/g, "\\.")}",\\s*inputs: "([0-9a-f]{64})"`).exec(show.stdout);
  return at ? at[1] : null;
}

test("no recorded entry was edited after it was first committed", () => {
  // Pasting a new fingerprint over an entry would let an update reach builds made before a native change. Each entry
  // must still hold the fingerprint it was first committed with. Skipped for an entry git has no history of (the commit
  // that adds it, or a checkout without history).
  for (const r of RUNTIMES) {
    const first = firstRecorded(r.runtime);
    if (first !== null)
      assert.equal(r.inputs, first, `the entry for ${r.runtime} was changed after it was recorded: append a new entry instead`);
  }
});
