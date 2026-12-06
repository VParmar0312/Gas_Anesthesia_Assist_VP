/** E-06a1: dictated pre-chart sorted into sections (synthetic text only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { planTextFrom, splitPreChart } from "../content/acgme/preChart";
import { parsePlanText } from "../content/acgme/parsePlan";

const section = (t: string, k: string) =>
  splitPreChart(t).sections.find((s) => s.key === k)?.text;

test("dictation without colons: spoken headings split the note in order", () => {
  const t =
    "67 year old male for lap chole. Past medical history hypertension, diabetes on metformin, OSA on CPAP. " +
    "Surgical history appendectomy. Meds lisinopril and metformin. Allergies penicillin causes hives. " +
    "Social former smoker, no alcohol. Prior anesthetics uneventful, no PONV. Airway Mallampati 3, full dentures. " +
    "Labs A1c 7.2, creatinine 1.1. Plan GETA, ASA 3, RSI not needed, ondansetron and dexamethasone.";
  const c = splitPreChart(t);
  assert.equal(c.opening, "67 year old male for lap chole");
  assert.deepEqual(
    c.sections.map((s) => s.key),
    [
      "pmh",
      "psh",
      "meds",
      "allergies",
      "social",
      "anesthesia",
      "airway",
      "labs",
      "plan",
    ],
  );
  assert.equal(
    section(t, "pmh"),
    "hypertension, diabetes on metformin, OSA on CPAP.",
  );
  assert.equal(section(t, "allergies"), "penicillin causes hives.");
  assert.match(section(t, "plan")!, /^GETA, ASA 3/);
});

test("typed abbreviations with colons, NKDA kept as its own answer, anesthetic plan not split twice", () => {
  const t =
    "PMH: asthma. PSH: none. Meds: albuterol PRN. NKDA. Anesthetic plan: LMA, propofol";
  const c = splitPreChart(t);
  assert.equal(section(t, "pmh"), "asthma.");
  assert.equal(section(t, "allergies"), "NKDA.");
  assert.equal(section(t, "plan"), "LMA, propofol");
  assert.equal(c.sections.filter((s) => s.key === "plan").length, 1);
});

test("a heading word inside a sentence is not a heading", () => {
  const t = "Past medical history includes a social worker visit. Plan spinal";
  assert.equal(section(t, "pmh"), "a social worker visit.");
  assert.equal(section(t, "social"), undefined);
});

test("the plan parser reads the opening line and the plan section", () => {
  const t =
    "54 yo F for TKA. PMH hypertension. Allergies none. Plan spinal with adductor canal block, ASA 2";
  const p = parsePlanText(planTextFrom(splitPreChart(t)), []);
  assert.deepEqual(p.fields.anesthesia, [
    "Spinal",
    "Peripheral nerve block, single shot",
  ]);
  assert.equal(p.fields.asa, 2);
  assert.equal(p.fields.ageBand, "12 to <65 years");
  assert.deepEqual(p.plan.procedure?.setupIds, [
    "setup-total-knee-arthroplasty",
  ]);
});

test("no headings: everything is the opening line", () => {
  const c = splitPreChart("70M for TURP under spinal");
  assert.equal(c.opening, "70M for TURP under spinal");
  assert.deepEqual(c.sections, []);
});
