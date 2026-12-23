// S-073 (U1.3b): feature flags wired to the catalogue switches, gated to tester builds on a phone. Synthetic values only.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  activeFlags,
  flagDefaults,
  flagNames,
  flagSwitchesShown,
  resolveFlags,
  type Flags,
} from "../content/flags";
import { preferencesStore } from "../services/data";
import { textOf } from "./helpers/source";

const allOn = Object.fromEntries(flagNames.map((n) => [n, true])) as Flags;
const notTester = [
  { platform: "ios", profile: "production" },
  { platform: "ios", profile: "" },
  { platform: "ios", profile: undefined },
  { platform: "web", profile: "development" },
  { platform: "web", profile: "preview" },
  { platform: "web", profile: "testflight" },
];
const tester = [
  { platform: "ios", profile: "development" },
  { platform: "ios", profile: "testflight" },
];

test("S-073: the flag switches show on development and testflight phone builds, never on production or the web", () => {
  for (const b of notTester) assert.equal(flagSwitchesShown(b), false, JSON.stringify(b));
  for (const b of tester) assert.equal(flagSwitchesShown(b), true, JSON.stringify(b));
});

test("S-111: the simulator build shows the flag switches and applies stored flags; the web never does", () => {
  const sim = { platform: "ios", profile: "simulator" };
  const webSim = { platform: "web", profile: "simulator" };
  assert.equal(flagSwitchesShown(sim), true);
  assert.equal(flagSwitchesShown(webSim), false);
  assert.deepEqual(activeFlags(allOn, sim), allOn);
  assert.deepEqual(activeFlags(allOn, webSim), flagDefaults);
});

test("S-073: stored overrides resolve to the defaults wherever the switches are hidden, and apply where they show", () => {
  for (const b of notTester) assert.deepEqual(activeFlags(allOn, b), flagDefaults, JSON.stringify(b));
  for (const b of tester) assert.deepEqual(activeFlags(allOn, b), allOn, JSON.stringify(b));
  const prod = activeFlags(allOn, { platform: "ios", profile: "production" });
  assert.notEqual(prod, flagDefaults, "a copy, so a caller cannot change the defaults");
});

test("S-073: a stored value that is not a boolean is dropped", () => {
  assert.deepEqual(resolveFlags({ classicShell: "true", orDim: 1, askToFinish: null }), flagDefaults);
  assert.deepEqual(activeFlags({ classicShell: "true", orDim: 1, askToFinish: null }, tester[0]), flagDefaults);
});

test("S-073: any stored flags value leaves Preferences readable (no B-20 notice)", () => {
  const base = { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "" };
  const valid = (preferencesStore as unknown as { validate: (v: unknown) => boolean }).validate;
  assert.equal(valid(base), true);
  for (const flags of [{ orDim: "yes" }, null, [true], "on"])
    assert.equal(valid({ ...base, flags }), true, JSON.stringify(flags));
});

test("S-073: classicShell exists and defaults to off; there are three flags (U2.5 removed askToFinish; S-098 added doseForWeight)", () => {
  assert.equal(flagDefaults.classicShell, false);
  assert.ok(flagNames.includes("classicShell"));
  assert.equal(flagNames.length, 3);
  assert.deepEqual([...flagNames].sort(), ["classicShell", "doseForWeight", "orDim"]);
});

test("S-073: the catalogue draws the Flags section only behind flagSwitchesShown", () => {
  const src = textOf("app/catalogue.tsx");
  assert.match(src, /\{flagSwitchesShown\(\{[\s\S]{0,200}?\}\) && \([\s\S]{0,80}?<Heading>Flags<\/Heading>/);
  assert.equal(src.split("<Heading>Flags</Heading>").length - 1, 1);
});

test("S-073: useFlags passes the build profile to activeFlags", () => {
  const src = textOf("services/flags.ts");
  assert.match(src, /activeFlags\(stored, \{[\s\S]{0,80}?profile: Constants\.expoConfig\?\.extra\?\.buildProfile/);
  assert.match(src, /usePreference\("flags"\)/);
});
