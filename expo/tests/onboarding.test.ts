/** B-18: onboarding is two skippable cards on Today (content/onboarding.ts, features/TrainingSetup.tsx). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { residencyAnswer, showTrainingQuestion, validResidencyStart } from "../content/onboarding";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");

test("the training card follows the first question once, and not after it is answered or skipped", () => {
  assert.equal(showTrainingQuestion({}), false, "not before How will you use Gas?");
  assert.equal(showTrainingQuestion({ use: "logger" }), true);
  assert.equal(showTrainingQuestion({ use: "power", trainingAsked: true }), false);
  assert.equal(showTrainingQuestion({ use: "planner", residencyStart: "2026-07-01" }), false, "already set on the Log tab");
});

test("residency start must be a real, past date", () => {
  const today = new Date(2026, 11, 12);
  assert.equal(validResidencyStart("2026-07-01", today), true);
  assert.equal(validResidencyStart(" 2025-07-01 ", today), true);
  assert.equal(validResidencyStart("2026-13-01", today), false, "month 13");
  assert.equal(validResidencyStart("2026-02-30", today), false, "30 February");
  assert.equal(validResidencyStart("2027-07-01", today), false, "future");
  assert.equal(validResidencyStart("1989-07-01", today), false, "typo guard");
  assert.equal(validResidencyStart("07/01/2026", today), false);
  assert.equal(validResidencyStart("2026-12-12", today), true, "today");
});

test("the saved answer writes start and length only", () => {
  assert.deepEqual(residencyAnswer(" 2026-07-01 ", "4 years"), { residencyStart: "2026-07-01", residencyYears: "4" });
  assert.deepEqual(residencyAnswer("2026-07-01", "3 years"), { residencyStart: "2026-07-01", residencyYears: "3" });
});

test("every onboarding step can be skipped, and the Log tab shares the same form", () => {
  const card = read("features/TrainingSetup.tsx");
  assert.match(card, /title=\{p\.role === "resident" \? "Skip" : "Done"\}/);
  assert.match(read("app/(tabs)/today/index.tsx"), /title="Skip"/, "the first question");
  assert.match(read("app/(tabs)/log/index.tsx"), /<ResidencyForm \/>/);
});
