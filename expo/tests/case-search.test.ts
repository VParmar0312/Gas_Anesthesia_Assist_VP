/** B-30: the resident's own cases are found by the same typo-tolerant search as the references. Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase, PainCase, ProcedureCase } from "../content/acgme/caseModel";
import { caseWords, searchCases } from "../services/search";

const base: ProcedureCase = {
  kind: "procedure",
  caseId: "G-7K3Q9",
  date: "2027-08-14",
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
};
const cases: AcgmeCase[] = [
  { ...base, caseId: "G-AAAA1", date: "2027-08-01", procedure: "Laparoscopic cholecystectomy" },
  { ...base, caseId: "G-AAAA2", date: "2027-08-20", procedure: "Open cholecystectomy", note: "converted" },
  {
    ...base,
    caseId: "G-AAAA3",
    date: "2027-08-10",
    procedure: "CABG x3",
    category: "Cardiac with CPB",
    vascularAccess: ["Arterial line", "Central line"],
    difficultAirway: "Unanticipated",
    tags: ["Teaching"],
  },
  { kind: "pain", caseId: "G-AAAA4", date: "2027-08-05", yearInProgram: 2, ageBand: "12 to <65 years", site: "Clinic", attending: "Attending B", pain: "New patient evaluation" } as PainCase,
];
const find = (q: string) => searchCases(cases, q, (c) => ({ c, title: c.procedure ?? "" })).map((c) => c.caseId);

test("B-30: an empty query lists no cases (the search shows cases only when something is typed)", () => {
  assert.deepEqual(find(""), []);
  assert.deepEqual(find("   "), []);
});

test("B-30: a title match ranks first; equal matches list the newest case first", () => {
  assert.deepEqual(find("cholecystectomy"), ["G-AAAA2", "G-AAAA1"]);
  assert.deepEqual(find("lap chole"), ["G-AAAA1"]);
});

test("B-30: a one-letter typo still finds the case", () => {
  assert.deepEqual(find("cholecystetomy"), ["G-AAAA2", "G-AAAA1"]);
});

test("B-30: cases are found by category, line, airway, tag, label, site, attending and pain entry", () => {
  assert.deepEqual(find("cardiac"), ["G-AAAA3"]);
  assert.deepEqual(find("arterial line"), ["G-AAAA3"]);
  assert.deepEqual(find("difficult airway"), ["G-AAAA3"]);
  assert.deepEqual(find("teaching"), ["G-AAAA3"]);
  // Labels are random; the typed label ranks first even when another label is one letter away (as in these fixtures).
  assert.equal(find("G-AAAA3")[0], "G-AAAA3");
  assert.deepEqual(find("clinic"), ["G-AAAA4"]);
  assert.deepEqual(find("attending b"), ["G-AAAA4"]);
  assert.deepEqual(find("new patient"), ["G-AAAA4"]);
});

test("B-30: a case's private note and extra text (a prepared case's plan) are searched", () => {
  assert.deepEqual(find("converted"), ["G-AAAA2"]);
  const withPlan = searchCases(cases, "sugammadex", (c) => ({
    c,
    title: c.procedure ?? "",
    more: c.caseId === "G-AAAA1" ? "Plan: rocuronium, reverse with sugammadex" : undefined,
  }));
  assert.deepEqual(withPlan.map((c) => c.caseId), ["G-AAAA1"]);
});

test("B-30: a 'None' difficult airway does not make every case match 'difficult airway'", () => {
  assert.ok(!caseWords(base).toLowerCase().includes("difficult"));
});
