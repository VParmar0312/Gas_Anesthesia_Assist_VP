/** B-12: haptics on log and save; one service decides, and the resident can turn them off. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf, whereIs } from "./helpers/source";
import { execFileSync } from "node:child_process";
import { HAPTIC_CALL, hapticKind, readBackMismatch, type HapticKind } from "../utils/hapticRules";
import { onTabMessage, startFlow, type FlowContext } from "../content/acgme/filingFlow";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { cleanPrivateFields, draftFromTemplate, } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const root = join(__dirname, "..");
const src = (p: string) => textOf(p);

test("success is kept for changes to the case log; undo warns; the rest is a light tap", () => {
  for (const e of ["caseSaved", "caseImported", "caseFiled"] as const) assert.equal(hapticKind(e), "success", e);
  assert.equal(hapticKind("caseUndone"), "warning");
  assert.equal(hapticKind("templateSaved"), "light");
  assert.equal(hapticKind("draftSaved"), "light");
  // U2.4 (S-078, §4.4 table): an answer is a selection tick, never a success or a warning.
  assert.equal(hapticKind("answerChosen"), "selection");
  assert.equal(hapticKind("saveFailed"), "error");
});

test("Y-07a: a failed save is felt (error pattern) and shown where it happened", () => {
  assert.match(src("services/haptics.ts"), /k === "error"\s*\?\s*Haptics\.notificationAsync\(Haptics\.NotificationFeedbackType\.Error\)/);
  // AsyncButton carries most saves (board, Siri inbox, import, case page): its catch plays the error haptic.
  const ui = src(whereIs("export function AsyncButton", "kit")[0]);
  const asyncButton = ui.slice(ui.indexOf("export function AsyncButton"));
  assert.match(asyncButton, /\.catch\(\(e\) => \{\s*\/\/[^\n]*\n\s*feel\("saveFailed"\);/);
  // Today's press-and-hold and its Undo, and the quick log's Save and Undo, catch and report.
  const today = src("today");
  assert.doesNotMatch(today, /void acgmeCaseStore\.update/, "no unawaited save on Today");
  assert.equal((today.match(/feel\("saveFailed"\)/g) ?? []).length, 2);
  assert.match(today, /<StoreHealth \/>/, "Today's storage notice says what was not saved (Y-07b)");
  assert.equal((src("quicklog").match(/feel\("saveFailed"\)/g) ?? []).length, 2);
});

test("the service is silent on the web and when the Haptics preference is off, and never surfaces a failure", () => {
  const s = src("services/haptics.ts");
  assert.match(s, /Platform\.OS === "web"\) return/);
  assert.match(s, /haptics === "off"\) return/);
  assert.match(s, /\.catch\(\(\) => undefined\)/);
});

test("every place that adds or changes a logged case confirms it with a haptic", () => {
  const sites: [string, RegExp][] = [
    ["quicklog", /feel\("caseSaved"\)[\s\S]*feel\("caseSaved"\)/],
    ["quicklog", /feel\("caseUndone"\)/],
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


test("U2.4: a finished section and a built case tap lightly, a read-back mismatch warns", () => {
  assert.equal(hapticKind("sectionComplete"), "light");
  // A case built from Capture goes to Plan, not the case log: success stays with the case log (lead's answer (a)).
  assert.equal(hapticKind("caseBuilt"), "light");
  assert.equal(hapticKind("filingMismatch"), "warning");
  for (const e of ["answerChosen", "sectionComplete", "caseBuilt"] as const) {
    assert.notEqual(hapticKind(e), "success", e);
    assert.notEqual(hapticKind(e), "warning", e);
  }
});

test("U2.4: every kind maps to exactly one expo-haptics call, and the service makes each call once", () => {
  const kinds: HapticKind[] = ["success", "warning", "error", "light", "selection"];
  assert.deepEqual(Object.keys(HAPTIC_CALL).sort(), [...kinds].sort());
  const calls = Object.values(HAPTIC_CALL);
  assert.equal(new Set(calls).size, calls.length, "no two kinds share a call");
  const s = src("services/haptics.ts");
  for (const k of kinds) {
    const call = HAPTIC_CALL[k];
    assert.match(call, /^Haptics\.\w+Async\(/, k);
    assert.equal(s.split(call).length - 1, 1, `${k}: ${call}`);
  }
  // Each branch of the service names its kind next to its call (the last branch, light, is the default).
  for (const k of ["success", "warning", "error", "selection"] as const) {
    const esc = HAPTIC_CALL[k].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.match(s, new RegExp(`k === "${k}"\\s*\\?\\s*${esc}`), k);
  }
  assert.match(s, /:\s*Haptics\.impactAsync\(Haptics\.ImpactFeedbackStyle\.Light\);/);
  // Only these calls: no other expo-haptics function is played.
  assert.equal((s.match(/Haptics\.\w+Async\(/g) ?? []).length, calls.length);
});

test("U2.4: the new events are played where they happen (crisis screens stay silent: the S-005 test)", () => {
  assert.match(src("features/CaseSections.tsx"), /feel\("sectionComplete"\)/);
  assert.match(src("features/capture/CaptureSheet.tsx"), /return \[\.\.\.items, \.\.\.current\];\s*\}\);[\s\S]{0,200}feel\("caseBuilt"\)/);
  assert.match(
    src("filing"),
    /next\.step === "submitted" && next\.note\) \{[\s\S]*?readBackMismatch\(next\.note\)\) feel\("filingMismatch"\);\s*setReadBackFailed\(next\.note\);/,
  );
});

test("U2.4: filingMismatch buzzes only on a real read-back mismatch, never on a note that only asks to look", () => {
  const NOW = new Date("2027-03-04T21:00:00Z");
  const t = starterTemplates.find((x) => x.id === "labor-epidural")!;
  const c = cleanPrivateFields(
    draftFromTemplate(t, { today: "2027-03-04", yearInProgram: 2, site: "Main OR", attending: "Attending A" }, () => 0.3),
    ["Attending A"],
  ).case;
  const ctx: FlowContext = { map: fieldMap, c, intended: intendedValues(c), learned: { entryPath: "/e", listPath: "/l" }, now: NOW };
  const submitted = startFlow({ status: "submitted", submittedAt: NOW.toISOString(), mapVersion: fieldMap.version, fingerprint: "test" });
  const v = fieldMap.version;
  const id = fieldMap.list.caseIdColumn;
  const noteFor = (m: object, flow = submitted) => {
    const r = onTabMessage(ctx, flow, JSON.stringify(m));
    assert.equal(r.flow.step, "submitted", JSON.stringify(m));
    return r.flow.note ?? "";
  };
  // Each read-back note the flow writes for a submitted case, and whether it buzzes.
  const cases: [string, string, boolean][] = [
    ["a refused page: only asks to open the list", noteFor({ type: "refused", reason: "path" }), false],
    ["incomplete table", noteFor({ type: "list", mapVersion: v, tableFound: true, rows: [], incomplete: true }), true],
    // No case table: the resident is on the wrong page and nothing was read back, so it only asks them to look.
    ["no table", noteFor({ type: "list", mapVersion: v, tableFound: false, rows: [] }), false],
    [
      "no table while the list page is learned",
      noteFor(
        { type: "list", mapVersion: v, tableFound: false, rows: [] },
        { ...submitted, learning: { kind: "list", path: "/l" } },
      ),
      false,
    ],
    ["not on the list yet", noteFor({ type: "list", mapVersion: v, tableFound: true, rows: [{ caseNumber: "1", cells: { [id]: "G-7K3Q8" } }] }), true],
    // S-493: a table with no rows yet read nothing back.
    ["no rows yet", noteFor({ type: "list", mapVersion: v, tableFound: true, rows: [] }), false],
    [
      "could not verify a single entry",
      noteFor({
        type: "list",
        mapVersion: v,
        tableFound: true,
        rows: [
          { caseNumber: "1", cells: { [id]: c.caseId } },
          { caseNumber: "2", cells: { [id]: c.caseId } },
        ],
      }),
      true,
    ],
  ];
  assert.equal(cases[0][1], "Open your ACGME case list to confirm this submission.");
  for (const [what, note, buzz] of cases) {
    assert.ok(note, what);
    assert.equal(readBackMismatch(note), buzz, `${what}: ${note}`);
  }
  // Notes that only ask the resident to look, and a note Gas does not know, never buzz.
  for (const note of [
    "Open your ACGME case list to confirm this submission.",
    "Submitted. Open your ACGME case list so Gas can confirm the case is there.",
    "No case table found. Open your ACGME case list and try again.",
    "Gas found no case table on this page. Open the page that lists your cases.",
    "This page is not on the ACGME site, so Gas does nothing on it. Open the case entry form on ACGME.",
    "This page has a password field, so Gas does nothing on it. Sign in, then open the case entry form.",
    "Filed: ACGME case 123.",
    "",
  ])
    assert.equal(readBackMismatch(note), false, note);
});
