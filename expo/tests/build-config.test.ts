/**
 * B-03 / ADR-004: release builds go through EAS with continuous native generation.
 * These checks keep the App Store identity and the build set-up from drifting in a merge.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const appJson = JSON.parse(readFileSync(join(root, "app.json"), "utf8")).expo;
const easJson = JSON.parse(readFileSync(join(root, "eas.json"), "utf8"));

test("the iOS bundle ID is the App Store record and never changes", () => {
  assert.equal(appJson.ios.bundleIdentifier, "app.rork.anesthassist-medical-suite");
});

test("store builds take their build number from EAS and increment it", () => {
  assert.equal(easJson.cli.appVersionSource, "remote");
  assert.equal(easJson.build.production.distribution, "store");
  assert.equal(easJson.build.production.autoIncrement, true);
});

test("preview builds are internal and never use the production update channel", () => {
  assert.equal(easJson.build.preview.distribution, "internal");
  assert.notEqual(easJson.build.preview.channel, easJson.build.production.channel);
});

test("development builds use the dev client, stay internal and have their own update channel (B-03c)", () => {
  const dev = easJson.build.development;
  assert.equal(dev.developmentClient, true);
  assert.equal(dev.distribution, "internal");
  assert.notEqual(dev.channel, easJson.build.production.channel);
  assert.notEqual(dev.channel, easJson.build.preview.channel);
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.ok(pkg.dependencies["expo-dev-client"], "expo-dev-client must be a dependency for the development profile");
});

test("no native project folder is committed (continuous native generation)", () => {
  // git ls-files lists tracked paths only; a generated ios/ on a developer's Mac does not count.
  const tracked = execFileSync("git", ["ls-files", "ios", "android"], { cwd: root, encoding: "utf8" });
  assert.equal(tracked.trim(), "");
});

test("submission targets the App Store record (App Store ID 6759681611) without asking (B-03f)", () => {
  assert.equal(easJson.submit.production.ios.ascAppId, "6759681611");
});

test("D-68: production builds point at gas-prod; every other profile stays on gas-dev", () => {
  const prodUrl = "https://jglsmskaeioeqpwlpmmf.supabase.co";
  const devUrl = "https://ahcrfvhhxblbvpfqkjov.supabase.co";
  const envOf = (name: string): Record<string, string> => {
    const p = easJson.build[name];
    const parent = p.extends ? envOf(p.extends) : {};
    return { ...parent, ...(p.env ?? {}) };
  };
  assert.equal(envOf("production").EXPO_PUBLIC_SUPABASE_URL, prodUrl);
  assert.match(envOf("production").EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, /^sb_publishable_/);
  for (const name of ["development", "simulator", "preview", "testflight"]) {
    assert.equal(envOf(name).EXPO_PUBLIC_SUPABASE_URL, devUrl, `${name} must use gas-dev`);
    assert.notEqual(
      envOf(name).EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      envOf("production").EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
  }
  // Only publishable keys belong in eas.json: never a secret or service-role key.
  assert.doesNotMatch(readFileSync(join(root, "eas.json"), "utf8"), /sb_secret_|service_role/);
});

test("D-80: the testflight profile is a store build on its own update channel, submitted to the same App Store record", () => {
  const tf = easJson.build.testflight;
  assert.equal(tf.distribution, "store");
  assert.equal(tf.autoIncrement, true);
  for (const other of ["production", "preview", "development"]) {
    assert.notEqual(tf.channel, easJson.build[other].channel);
  }
  assert.equal(easJson.submit.testflight.ios.ascAppId, "6759681611");
});
