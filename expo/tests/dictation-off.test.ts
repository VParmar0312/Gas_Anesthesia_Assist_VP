/**
 * D-82 (owner decision): dictated pre-charting moves to 3.0-1. In 2.0 a plan comes in by pasting text only: no screen
 * offers "Dictate", every older dictation link lands on the paste path, and the "dictation" AI feature is not live.
 * The dictation code stays in the repository behind one flag (content/dictation.ts DICTATION_ENABLED).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { DICTATION_ENABLED } from "../content/dictation";
import { AI_FEATURES, askableFeatures, canSend } from "../content/aiConsent";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
function files(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((n) => {
    const rel = join(dir, n);
    if (statSync(join(root, rel)).isDirectory()) return files(rel);
    return /\.tsx?$/.test(n) ? [rel] : [];
  });
}

test("D-82: the dictation flag is off in 2.0 and the dictation AI feature follows it", () => {
  assert.equal(DICTATION_ENABLED, false);
  const f = AI_FEATURES.find((x) => x.id === "dictation")!;
  assert.equal(f.live, false);
  assert.ok(!askableFeatures().some((x) => x.id === "dictation"));
  const all = AI_FEATURES.map((x) => ({
    feature: x.id,
    version: x.version,
    grantedAt: "2026-12-15T00:00:00Z",
  }));
  assert.equal(canSend("dictation", all), false);
  assert.equal(canSend("plan", all), true, "the paste path still builds cases");
});

test("D-82: every screen that names a dictation entry point or dictation copy checks the flag", () => {
  // Any user-facing "Dictate" button, link to /pre-chart, or "dictate"/"dictated" copy in a screen must sit in a file
  // that reads DICTATION_ENABLED, so that the one flag hides it.
  const screens = [...files("app"), ...files("features")].filter(
    (p) => !p.startsWith(join("app", "appstore")),
  );
  const offenders: string[] = [];
  for (const p of screens) {
    const src = read(p);
    const offers =
      /title="Dictate|"\/pre-chart"|mode: "dictation"|or dictate|pasted or dictated plan"|paste or dictate/.test(
        src,
      );
    if (offers && !src.includes("DICTATION_ENABLED")) offenders.push(p);
  }
  assert.deepEqual(offenders, []);
});

test("D-82: Plan, the case page and Capture show no Dictate button while the flag is off", () => {
  const gated: [string, RegExp][] = [
    [
      "app/(tabs)/plan.tsx",
      /\{DICTATION_ENABLED \? \(\s*<Button\s+title="Dictate a pre-chart"/,
    ],
    [
      "features/case/CasePage.tsx",
      /\{DICTATION_ENABLED \? \(\s*<Button\s+subtle\s+title="Dictate into this case"/,
    ],
    [
      "features/capture/CaptureSheet.tsx",
      /const dictate = DICTATION_ENABLED \? \(\s*<Button\s+title="Dictate"/,
    ],
  ];
  for (const [p, re] of gated) assert.match(read(p), re, p);
  // Capture never starts in dictation mode from a link while the flag is off.
  assert.match(
    read("features/capture/CaptureSheet.tsx"),
    /useState\(\s*DICTATION_ENABLED && mode === "dictation",?\s*\)/,
  );
});

test("D-82: older dictation links (/pre-chart, paste-plan?from=dictation) land on the paste path", () => {
  assert.match(
    read("app/pre-chart.tsx"),
    /mode: DICTATION_ENABLED \? "dictation" : "plan"/,
  );
  const paste = read("app/paste-plan.tsx");
  assert.match(
    paste,
    /mode:\s*DICTATION_ENABLED && from === "dictation" \? "dictation" : "plan"/,
  );
  assert.match(
    paste,
    /input =\s*DICTATION_ENABLED && from === "dictation" \? "dictation" : "plan"/,
  );
});

test("D-82: the copy no longer asks the resident to dictate", () => {
  assert.match(
    read("app/(tabs)/today/index.tsx"),
    /: "Opens Capture: paste a note or board, or type a few words\."/,
  );
  assert.match(read("app/case-plan.tsx"), /: "Fill from your pasted plan"/);
  const consent = read("features/AiConsent.tsx");
  assert.match(consent, /Nothing you type or paste is sent/);
  assert.doesNotMatch(consent, /paste or dictate/);
});

test("D-82: the paste path still exists from Plan, the case page and Capture", () => {
  assert.match(
    read("app/(tabs)/plan.tsx"),
    /title="Paste a plan"[\s\S]*?router\.push\("\/paste-plan"\)/,
  );
  assert.match(
    read("features/case/CasePage.tsx"),
    /title="Add a pasted plan"[\s\S]*?pathname: "\/paste-plan"/,
  );
  const capture = read("features/capture/CaptureSheet.tsx");
  assert.match(capture, /title="Paste"/);
  assert.match(capture, /Clipboard\.getStringAsync\(\)/);
  assert.match(read("app/paste-plan.tsx"), /pathname: "\/capture"/);
});
