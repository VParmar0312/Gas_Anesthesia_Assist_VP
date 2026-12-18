/**
 * S-113: the build profile each eas.json profile reports through app.config.ts (extra.buildProfile). With an EAS
 * profile set (an EAS build machine) it is that profile's name. Without one (a local `npx expo run:ios` or
 * `expo start`), S-111 made the development variant report "development"; store profiles never set APP_VARIANT, so
 * they report "" and are never taken for a tester build there.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { flagSwitchesShown } from "../content/flags";

type Profile = { extends?: string; env?: Record<string, string> };

const eas = JSON.parse(readFileSync(join(__dirname, "..", "eas.json"), "utf8")).build as Record<string, Profile>;
const envOf = (name: string): Record<string, string> => {
  const p = eas[name];
  return { ...(p.extends ? envOf(p.extends) : {}), ...(p.env ?? {}) };
};
const appJson = JSON.parse(readFileSync(join(__dirname, "..", "app.json"), "utf8")).expo;

const PROFILES = ["production", "testflight", "preview", "simulator", "development"] as const;
/** Without an EAS profile: what each profile's own env makes the build report. */
const LOCAL: Record<(typeof PROFILES)[number], string> = {
  production: "",
  testflight: "",
  preview: "",
  simulator: "development",
  development: "development",
};

test("S-113: each eas.json profile reports its own name on EAS, and only the development variant reports development without one", async () => {
  const make = (await import("../app.config")).default as unknown as (c: { config: unknown }) => {
    extra: Record<string, unknown>;
  };
  // Every variable any profile sets, plus the two EAS sets on its machines; restored in finally.
  const keys = new Set<string>(["EAS_BUILD_PROFILE", "EAS_BUILD_GIT_COMMIT_HASH", "APP_VARIANT"]);
  for (const name of Object.keys(eas)) for (const k of Object.keys(envOf(name))) keys.add(k);
  const saved = new Map([...keys].map((k) => [k, process.env[k]]));
  try {
    for (const name of PROFILES) {
      assert.ok(eas[name], `eas.json has the ${name} profile`);
      for (const k of keys) delete process.env[k];
      Object.assign(process.env, envOf(name));
      // A recorded commit skips the `git rev-parse` fallback.
      process.env.EAS_BUILD_GIT_COMMIT_HASH = "0000000000000000000000000000000000000000";

      process.env.EAS_BUILD_PROFILE = name;
      const onEas = make({ config: appJson }).extra.buildProfile;
      assert.equal(onEas, name, `${name} on EAS`);

      delete process.env.EAS_BUILD_PROFILE;
      const local = make({ config: appJson }).extra.buildProfile;
      assert.equal(local, LOCAL[name], `${name} without an EAS profile`);

      if (name === "production" || name === "testflight") {
        assert.notEqual(onEas, "development", `${name} on EAS`);
        assert.notEqual(local, "development", `${name} without an EAS profile`);
      }
      if (name === "production") {
        // The flag switches never show in a production build, from either path.
        for (const profile of [onEas, local] as string[])
          assert.equal(flagSwitchesShown({ platform: "ios", profile }), false, `production as "${profile}"`);
      }
    }
  } finally {
    for (const [k, v] of saved) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
