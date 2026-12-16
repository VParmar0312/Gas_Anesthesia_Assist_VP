/** D-02: the ACGME-shaped case model and the minimums each case counts toward. Synthetic cases only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { caseProblems, minimumsCountedBy, newCaseId, ProcedureCase, PainCase } from "../content/acgme/caseModel";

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

test("an adult general anesthetic with no category counts toward nothing", () => {
  assert.deepEqual(minimumsCountedBy(base), []);
  assert.deepEqual(caseProblems(base), []);
});

test("pediatric bands nest: <3 months counts toward <12 y, <3 y and <3 mo", () => {
  assert.deepEqual(minimumsCountedBy({ ...base, ageBand: "<3 months" }), ["peds-under-12y", "peds-under-3y", "peds-under-3mo"]);
  assert.deepEqual(minimumsCountedBy({ ...base, ageBand: "3 months to <3 years" }), ["peds-under-12y", "peds-under-3y"]);
  assert.deepEqual(minimumsCountedBy({ ...base, ageBand: "3 to <12 years" }), ["peds-under-12y"]);
});

test("cardiac on bypass counts toward cardiac and its nested bypass minimum", () => {
  assert.deepEqual(minimumsCountedBy({ ...base, category: "Cardiac with CPB" }), ["cardiac", "cardiac-cpb"]);
  assert.deepEqual(minimumsCountedBy({ ...base, category: "Cardiac without CPB" }), ["cardiac"]);
});

test("two techniques count twice: cesarean under CSE counts cesarean, epidural and spinal", () => {
  assert.deepEqual(
    minimumsCountedBy({ ...base, category: "High-risk cesarean section", anesthesia: ["Combined spinal-epidural"] }),
    ["cesarean", "epidural", "spinal"],
  );
  assert.deepEqual(minimumsCountedBy({ ...base, anesthesia: ["General", "Peripheral nerve block, continuous"] }), ["peripheral-nerve-block"]);
});

test("life-threatening pathology and intracerebral categories", () => {
  assert.deepEqual(minimumsCountedBy({ ...base, category: "Intracerebral, endovascular", lifeThreatening: "Trauma" }), ["intracerebral", "life-threatening"]);
  assert.deepEqual(minimumsCountedBy({ ...base, category: "Major vessel, endovascular" }), ["major-vessel"]);
});

test("pain entries: only a new patient evaluation counts toward the pain minimum", () => {
  const pain: PainCase = { kind: "pain", caseId: "G-2H8MZ", date: "2027-09-01", yearInProgram: 3, ageBand: "≥65 years", site: "Pain clinic", attending: "Attending B", pain: "New patient evaluation" };
  assert.deepEqual(minimumsCountedBy(pain), ["pain-initial-evaluation"]);
  assert.deepEqual(minimumsCountedBy({ ...pain, pain: "Post-operative evaluation" }), []);
});

test("problems list names every missing field", () => {
  const bad = { ...base, caseId: "MRN123456", date: "14/08/2027", site: " ", attending: "", anesthesia: [] } as ProcedureCase;
  assert.deepEqual(caseProblems(bad), [
    "Case ID must be a Gas label (G- and five characters)",
    "Case date",
    "Site",
    "Attending",
    "Anesthesia type",
  ]);
});

test("case IDs are random Gas labels with no ambiguous characters", () => {
  const ids = new Set(Array.from({ length: 200 }, () => newCaseId()));
  assert.ok(ids.size > 190);
  for (const id of ids) assert.match(id, /^G-[2-9A-HJ-NP-Z]{5}$/);
  assert.equal(newCaseId(() => 0), "G-22222");
});

test("uniqueCaseId never loops on a fixed random source", async () => {
  const { uniqueCaseId, newCaseId } = await import("../content/acgme/caseModel");
  const fixed = () => 0.42;
  const taken = new Set([newCaseId(fixed)]);
  const id = uniqueCaseId(taken, fixed);
  assert.ok(!taken.has(id));
  assert.match(id, /^G-[2-9A-HJ-NP-Z]{5}$/);
});

test("D-32i: reject calendar rollovers without refusing a real leap day", () => {
  for (const date of ["2026-02-29", "2028-02-30", "2027-04-31", "2027-13-01", "2027-00-00"])
    assert.deepEqual(caseProblems({ ...base, date }), ["Case date"], date);
  assert.deepEqual(caseProblems({ ...base, date: "2028-02-29" }), []);
});

test("E-12: every minimum id the case counter can add is defined in rules.v1.json (none dropped silently)", () => {
  // minimumsCountedBy keeps only ids the rule set defines, so a misspelt or retired id would vanish without a failure.
  // Read every id literal the function can add and check each against the rule set.
  const src = readFileSync(join(__dirname, "..", "content", "acgme", "caseModel.ts"), "utf8");
  const start = src.indexOf("export function minimumsCountedBy");
  const body = src.slice(start, src.indexOf("\n}\n", start));
  const literals = new Set(
    [...body.matchAll(/"([a-z0-9]+(?:-[a-z0-9]+)+|cardiac|cesarean|epidural|spinal|intracerebral)"/g)].map((m) => m[1]),
  );
  const rules = JSON.parse(readFileSync(join(__dirname, "..", "content", "acgme", "rules.v1.json"), "utf8")) as {
    minimums: { id: string }[];
  };
  const defined = new Set(rules.minimums.map((m) => m.id));
  assert.ok(literals.size >= 12, `found ${literals.size} ids`);
  for (const id of literals) assert.ok(defined.has(id), `${id} is not a minimum in rules.v1.json`);
});
