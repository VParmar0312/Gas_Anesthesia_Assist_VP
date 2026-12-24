/** B-18: onboarding is two skippable cards on Today (content/onboarding.ts, features/TrainingSetup.tsx). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf, whereIs } from "./helpers/source";
import { logView, residencyAnswer, roleLabel, showTrainingQuestion, showUseQuestion, validResidencyStart } from "../content/onboarding";
import { USE_MODES } from "../content/useModes";
import { preferencesStore } from "../services/data";

const read = (p: string) => textOf(p);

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
  assert.match(read("today"), /title="Skip"/, "the first question");
  assert.match(read("log"), /<ResidencyForm \/>/);
});

test("B-18a: a student's Log tab is a personal log, without ACGME filing, minimums or pace (IA §6)", () => {
  assert.equal(logView("student").acgme, false);
  assert.equal(logView("resident").acgme, true);
  assert.equal(logView("attending").acgme, true);
  assert.doesNotMatch(logView("student").title + logView("student").subtitle, /ACGME|resident|count toward/i);
  // S-007 (01 R9): no tagline under the resident's Log title; the student's line stays because it says what the log is for.
  assert.equal(logView("resident").subtitle, undefined);
  assert.match(logView("student").subtitle ?? "", /your own learning/);
  assert.deepEqual(["resident", "attending", "student"].map(roleLabel), ["A resident", "An attending", "A student"]);
  const log = read(whereIs("{view.acgme && (", "log")[0]);
  assert.match(log, /<QuickLog acgme=\{view\.acgme\} \/>/);
  assert.match(log, /<CaseList acgme=\{view\.acgme\} \/>/);
  // The ACGME notice, the progress and pace accordion and How cases count sit inside one view.acgme block.
  // U3.5 (S-007): the older log folded behind one row (features/log/OlderHistory.tsx) after the progress block.
  const end = log.indexOf("<OlderHistory />");
  assert.ok(end > log.indexOf("{view.acgme && ("), "the older log follows the ACGME block");
  const block = log.slice(log.indexOf("{view.acgme && ("), end);
  // S-096: they are ProgressView's, which only this block draws.
  assert.match(block, /^\{view\.acgme && \(/);
  assert.match(block, /\{view\.acgme && segment === "progress" && \(\s*<ProgressView\b/);
  assert.equal(log.match(/<ProgressView\b/g)?.length, 1);
  const progress = read("features/log/ProgressView.tsx");
  for (const part of ["US ACGME minimum experiences", "Experience progress & requirements", "<HowCasesCount />"])
    assert.ok(progress.includes(part), part);
  const list = read("features/CaseList.tsx");
  assert.match(list, /acgme && ready\.length > 0/);
  assert.match(list, /if \(!acgme\) return null;/);
  assert.match(read("quicklog"), /\{acgme && \(\s*<>\s*<Txt bold>Counts toward/);
});

test("B-18a: the student role is a valid saved preference and is offered in the card and in Preferences", () => {
  const base = { theme: "system", mode: "quick", favorites: [], recents: [], institution: "", emergencyContact: "", concentrations: "" };
  const valid = (preferencesStore as unknown as { validate: (v: unknown) => boolean }).validate;
  assert.equal(valid({ ...base, role: "student" }), true);
  assert.equal(valid({ ...base, role: "fellow" }), false);
  assert.match(read("features/TrainingSetup.tsx"), /options=\{\["resident", "attending", "student"\]\}/);
  assert.match(read("app/(tabs)/today/about.tsx"), /options=\{\["resident", "attending", "student"\]\}/);
});

test("Z-02e: one first-run card at a time, and the use question fits 375×667", () => {
  assert.equal(showUseQuestion({}, true), false, "waits while the welcome sample is offered");
  assert.equal(showUseQuestion({}, false), true);
  assert.equal(showUseQuestion({ use: "logger" }, false), false, "asked once");
  const today = read(whereIs("function UseQuestion", "today")[0]).replace(/\s+/g, " ");
  assert.match(today, /storesLoaded && !error && showUseQuestion\(p, welcomeShowing\)/);
  assert.match(today, /welcomeShowing = storesLoaded && showWelcomeDemo\(p, \{ cases: workspace\.data\.length, logged: logged\.data\.length \+ cases\.data\.length, \}\)/,
    "the same test WelcomeDemo uses, so exactly one of the two shows");
  // Skip sits in the title row, not as a fifth full-width button under the choices.
  const card = today.slice(today.indexOf("function UseQuestion"), today.indexOf("function SearchBar"));
  assert.ok(card.indexOf('title="Skip"') < card.indexOf("USE_MODES.map"), "Skip above the choices");
  // Measured on the web export at 375×667 (run 139): each "label · firsts" fits two lines at 16 pt in about 36
  // characters a line; longer text wrapped to three and pushed "All of it" under the tab bar.
  for (const m of USE_MODES) assert.ok(`${m.label} · ${m.firsts}`.length <= 64, `${m.id} choice too long`);
});
