// S-010 (03 §3, 05 §4.4): the case checklist depth follows the training answer; a depth picked by hand is kept.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { textOf } from "./helpers/source";
import { trainingDepth, withTrainingDepth } from "../content/onboarding";
import type { Preferences } from "../services/data";

const read = (...p: string[]) => textOf(join(...p));
const base = { theme: "system", role: "resident", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "" } as Preferences;
const today = "2027-01-10";

test("S-010: Full for CA-1 and students, Focused for CA-2, Minimal for CA-3 and attendings", () => {
  assert.equal(trainingDepth({ role: "student" }, today), "full");
  assert.equal(trainingDepth({ role: "attending" }, today), "minimal");
  // Three-year programme: year in programme is the CA year.
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2026-07-01", residencyYears: "3" }, today), "full");
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2025-07-01", residencyYears: "3" }, today), "focused");
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2024-07-01", residencyYears: "3" }, today), "minimal");
  // Four-year programme: the intern year counts with CA-1.
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2026-07-01", residencyYears: "4" }, today), "full");
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2025-07-01", residencyYears: "4" }, today), "full");
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2024-07-01", residencyYears: "4" }, today), "focused");
  assert.equal(trainingDepth({ role: "resident", residencyStart: "2023-07-01", residencyYears: "4" }, today), "minimal");
  // No start date, no depth: nothing is guessed.
  assert.equal(trainingDepth({ role: "resident" }, today), undefined);
});

test("S-010: the answer sets the depth, a new answer changes it, and a depth picked by hand is kept", () => {
  let p = withTrainingDepth({ ...base, residencyStart: "2025-07-01", residencyYears: "3" }, today);
  assert.equal(p.caseDepth, "focused");
  assert.equal(p.caseDepthFrom, "training");
  p = withTrainingDepth({ ...p, role: "attending" }, today);
  assert.equal(p.caseDepth, "minimal", "a new answer moves it");
  const mine = { ...p, caseDepth: "full" as const, caseDepthFrom: undefined };
  assert.equal(withTrainingDepth({ ...mine, role: "attending" }, today).caseDepth, "full", "picked by hand: kept");
  // A resident with no start date leaves whatever was there.
  assert.equal(withTrainingDepth({ ...base }, today).caseDepth, undefined);
});

test("S-010: the training card and the case page's depth choice write it that way", () => {
  const card = read("features", "TrainingSetup.tsx").replace(/\s+/g, " ");
  assert.match(card, /withTrainingDepth\( ?\{ \.\.\.v, \.\.\.residencyAnswer\(start, length\) \}, today,? ?\)/);
  assert.match(card, /withTrainingDepth\( ?\{ \.\.\.v, role: role as typeof v\.role \}, today,? ?\)/);
  assert.match(read("features", "CaseSections.tsx"), /caseDepth: d as Depth,\s*\/\/[^\n]*\n\s*caseDepthFrom: undefined,/);
  // Review finding: the role in Preferences moves it too.
  assert.match(read("preferences").replace(/\s+/g, " "), /withTrainingDepth\(\{ \.\.\.x, role: v as typeof x\.role \}, today\)/);
  assert.match(read("services", "data.ts"), /p\.caseDepthFrom === undefined \|\| p\.caseDepthFrom === "training"/);
});

// S-010 (W-12 rescoped): the main site typed at onboarding is the first log's site until a case has one.
test("S-010: the onboarding site fills the first log's site, then the last case's site wins", async () => {
  const { defaultsFrom } = await import("../content/acgme/quickLog");
  assert.equal(defaultsFrom([], today, "Synthetic General").site, "Synthetic General");
  assert.equal(defaultsFrom([], today).site, "");
  const card = read("features", "TrainingSetup.tsx").replace(/\s+/g, " ");
  assert.match(card, /<Field label="Main site \(optional\)" value=\{site\} onChange=\{setSite\} onBlur=\{saveSite\} onSubmit=\{saveSite\} \/>/);
  // S-169 (table procedure): the site is trimmed and capped at 80 through homeName, which also refuses one that looks
  // like patient information (tests/first-run-sheet.test.ts); the old inline trim and cap is gone.
  assert.match(card, /const kept = homeName\(site\); if \(kept\.problem\) return setProblem\(kept\.problem\);/);
  assert.match(card, /homeSite: kept\.value/);
  assert.doesNotMatch(card, /homeSite: site\.trim\(\)\.slice\(0, 80\) \|\| undefined/);
  // Every place that starts a log draft passes it.
  for (const f of [["app", "paste-plan.tsx"], ["app", "board.tsx"], ["capture"], ["features", "SiriInbox.tsx"], ["quicklog"], ["features", "log", "useQuickLogArrival.ts"]]) {
    const src = read(...f);
    assert.doesNotMatch(src, /defaultsFrom\(cases, [^,()]+(\(\))?\)/, `${f.join("/")}: a draft without the onboarding site`);
    // K-35 adds the calendar's site as a fourth argument; the onboarding site stays the third (tests/schedule-lines.test.ts).
    assert.match(src, /defaultsFrom\(cases, [^,]+, homeSite\(\)[,)]/, f.join("/"));
  }
});
