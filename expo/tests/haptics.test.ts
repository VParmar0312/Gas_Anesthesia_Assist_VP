/** B-12: haptics on log and save; one service decides, and the resident can turn them off. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { hapticKind } from "../utils/hapticRules";

const root = join(__dirname, "..");
const src = (p: string) => readFileSync(join(root, p), "utf8");

test("success is kept for changes to the case log; undo warns; the rest is a light tap", () => {
  for (const e of ["caseSaved", "caseImported", "caseFiled"] as const) assert.equal(hapticKind(e), "success", e);
  assert.equal(hapticKind("caseUndone"), "warning");
  assert.equal(hapticKind("templateSaved"), "light");
  assert.equal(hapticKind("draftSaved"), "light");
  assert.equal(hapticKind("answerChosen"), "light");
  assert.equal(hapticKind("saveFailed"), "error");
});

test("Y-07a: a failed save is felt (error pattern) and shown where it happened", () => {
  assert.match(src("services/haptics.ts"), /k === "error"\s*\?\s*Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Error\)/);
  // AsyncButton carries most saves (board, Siri inbox, import, case page): its catch plays the error haptic.
  const ui = src("components/ui/index.tsx");
  const asyncButton = ui.slice(ui.indexOf("export function AsyncButton"));
  assert.match(asyncButton, /\.catch\(\(e\) => \{\s*\/\/[^\n]*\n\s*feel\("saveFailed"\);/);
  // Today's press-and-hold and its Undo, and the quick log's Save and Undo, catch and report.
  const today = src("app/(tabs)/today/index.tsx");
  assert.doesNotMatch(today, /void acgmeCaseStore\.update/, "no unawaited save on Today");
  assert.equal((today.match(/feel\("saveFailed"\)/g) ?? []).length, 2);
  assert.match(today, /<StoreHealth \/>/, "Today's storage notice says what was not saved (Y-07b)");
  assert.equal((src("features/QuickLog.tsx").match(/feel\("saveFailed"\)/g) ?? []).length, 2);
});

test("the service is silent on the web and when the Haptics preference is off, and never surfaces a failure", () => {
  const s = src("services/haptics.ts");
  assert.match(s, /Platform\.OS === "web"\) return/);
  assert.match(s, /haptics === "off"\) return/);
  assert.match(s, /\.catch\(\(\) => undefined\)/);
});

test("every place that adds or changes a logged case confirms it with a haptic", () => {
  const sites: [string, RegExp][] = [
    ["features/QuickLog.tsx", /feel\("caseSaved"\)[\s\S]*feel\("caseSaved"\)/],
    ["features/QuickLog.tsx", /feel\("caseUndone"\)/],
    ["features/CaseImport.tsx", /feel\("caseImported"\)/],
    ["features/SiriInbox.tsx", /feel\("caseSaved"\)/],
    ["app/board.tsx", /feel\("caseSaved"\)/],
    ["features/LogFlow.tsx", /feel\("answerChosen"\)[\s\S]*feel\("caseSaved"\)/],
    // S-007: the day wrap-up answers and logs, and a failed Log all is felt.
    ["features/log/WrapUp.tsx", /feel\("caseSaved"\)[\s\S]*feel\("saveFailed"\)[\s\S]*feel\("answerChosen"\)/],
  ];
  for (const [f, re] of sites) assert.match(src(f), re, f);
});

test("Preferences has a Haptics switch and the stored value is validated", () => {
  assert.match(src("app/(tabs)/today/about.tsx"), /label="Haptics"/);
  assert.match(src("services/data.ts"), /p\.haptics === undefined \|\| \["on", "off"\]\.includes\(p\.haptics\)/);
});

test("Gas 2.0 screens call haptics only through the service (v1 screens keep their own calls, D-12)", () => {
  let out = "";
  try {
    out = execFileSync("git", ["grep", "-l", "from \"expo-haptics\"", "--", "app", "features", "components"], {
      cwd: root,
      encoding: "utf8",
    });
  } catch {
    out = ""; // git grep exits 1 when nothing matches
  }
  const hits = out
    .split("\n")
    .filter((f) => f && !f.startsWith("app/appstore/"));
  assert.deepEqual(hits, []);
});

test("S-005: the log sheet taps lightly on an answer; crisis screens play no haptic", () => {
  assert.match(src("features/LogFlow.tsx"), /feel\("answerChosen"\)/);
  let out = "";
  try {
    out = execFileSync("git", ["grep", "-l", "-E", "feel\\(|expo-haptics", "--", "app/(tabs)/or/crisis"], { cwd: root, encoding: "utf8" });
  } catch {
    out = "";
  }
  assert.equal(out.trim(), "");
});
