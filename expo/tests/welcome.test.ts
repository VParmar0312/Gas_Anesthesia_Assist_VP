// S-010 (packet 010; 03 §6 rule 1): a clean phone offers a synthetic sample note that builds a case on the phone only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SAMPLE_NOTE, isSampleBuild, showWelcomeDemo } from "../content/welcomeDemo";
import { deidentify } from "../utils/deidentify";

const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8").replace(/\s+/g, " ");

test("S-010: the sample note is synthetic: the de-identifier finds nothing in it", () => {
  const { clean, findings } = deidentify(SAMPLE_NOTE);
  assert.equal(findings.length, 0);
  assert.equal(clean, SAMPLE_NOTE);
});

test("S-010: the card shows only on a phone with no cases, no logs and the sample not yet seen", () => {
  assert.equal(showWelcomeDemo({}, { cases: 0, logged: 0 }), true);
  assert.equal(showWelcomeDemo({ demoSeen: true }, { cases: 0, logged: 0 }), false);
  assert.equal(showWelcomeDemo({}, { cases: 1, logged: 0 }), false);
  assert.equal(showWelcomeDemo({}, { cases: 0, logged: 3 }), false);
});

test("S-010: only the untouched sample, opened from the card, counts as the sample build", () => {
  assert.equal(isSampleBuild("1", SAMPLE_NOTE), true);
  assert.equal(isSampleBuild("1", `  ${SAMPLE_NOTE}\n`), true);
  assert.equal(isSampleBuild(undefined, SAMPLE_NOTE), false);
  assert.equal(isSampleBuild("1", `${SAMPLE_NOTE}, difficult airway`), false);
});

test("S-010: no case-builder call is made for the sample (every buildInBackground is behind !demo)", () => {
  const src = read("features", "capture", "CaptureSheet.tsx");
  const calls = src.match(/[^\n;{}]{0,40}buildInBackground\(/g) ?? [];
  const sites = calls.filter((c) => !/function buildInBackground|import/.test(c));
  assert.ok(sites.length >= 3, `found ${sites.length} call sites`);
  for (const c of sites) assert.match(c, /!demo/, c);
});

test("S-010: demoSeen is guarded in the preferences store, and Today shows the card above the use question", () => {
  assert.match(read("services", "data.ts"), /p\.demoSeen === undefined \|\| typeof p\.demoSeen === "boolean"/);
  const today = read("app", "(tabs)", "today", "index.tsx");
  assert.ok(today.indexOf("<WelcomeDemo />") < today.indexOf("<UseQuestion />"));
  const card = read("features", "welcome", "WelcomeDemo.tsx");
  assert.match(card, /demoSeen: true/);
  assert.match(card, /sample: "1"/);
});

test("S-010 review: a phone with v1.0.0 cases logged is not a clean phone (the v1 log counts)", () => {
  const card = read("features", "welcome", "WelcomeDemo.tsx");
  assert.match(card, /useStore\(caseStore\)/);
  assert.match(card, /logged: logged\.data\.length \+ v1\.data\.length/);
});
