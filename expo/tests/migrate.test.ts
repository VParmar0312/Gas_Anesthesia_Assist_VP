/** D-03: older CaseRecords become ACGME-shaped cases without losing data, inventing facts or double counting. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fromCaseRecord,
  unmigrated,
  ageBandFromMonths,
} from "../content/acgme/migrate";
import {
  caseProblems,
  minimumsCountedBy,
  needsConfirming,
} from "../content/acgme/caseModel";
import { draftFromCase, isAcgmeCases } from "../content/acgme/quickLog";
import { deriveRequirements, CaseRecord } from "../content/cases";

const record = (over: Partial<CaseRecord>): CaseRecord => ({
  id: "r1",
  month: "2027-03",
  ageMonths: 480,
  asa: 3,
  emergency: true,
  procedure: "Synthetic procedure label",
  techniques: ["general"],
  credits: [],
  note: "Synthetic private note",
  ...over,
});

test("age in months maps to the ACGME bands at their edges", () => {
  assert.deepEqual(
    [0, 2, 3, 35, 36, 143, 144, 779, 780].map(ageBandFromMonths),
    [
      "<3 months",
      "<3 months",
      "3 months to <3 years",
      "3 months to <3 years",
      "3 to <12 years",
      "3 to <12 years",
      "12 to <65 years",
      "12 to <65 years",
      "≥65 years",
    ],
  );
});

test("a migrated case keeps every fact and asks for what the old log never had", () => {
  const c = fromCaseRecord(record({}));
  assert.equal(c.legacyId, "r1");
  assert.equal(c.date, "2027-03-01");
  assert.equal(c.procedure, "Synthetic procedure label");
  assert.equal(c.note, "Synthetic private note");
  assert.ok(c.kind === "procedure" && c.asa === 3 && c.emergency);
  assert.deepEqual(needsConfirming(c).slice(0, 4), [
    "Case date (the older log kept only the month)",
    "Site",
    "Attending",
    "Year in program",
  ]);
  assert.deepEqual(caseProblems(c), ["Site", "Attending"]); // cannot be filed until confirmed
  assert.ok(isAcgmeCases([c]));
});

test("credits map to the same minimums, with one category per case and the rest flagged", () => {
  const c = fromCaseRecord(
    record({
      ageMonths: 24,
      techniques: ["general", "epidural"],
      credits: ["bypass", "cardiac", "critical"],
    }),
  );
  assert.deepEqual(minimumsCountedBy(c), [
    "peds-under-12y",
    "peds-under-3y",
    "cardiac",
    "cardiac-cpb",
    "epidural",
    "life-threatening",
  ]);
  assert.ok(
    needsConfirming(c).some((x) => x.startsWith("Life-threatening pathology")),
  );
  const two = fromCaseRecord(record({ credits: ["cesarean", "vascular"] }));
  assert.ok(two.kind === "procedure" && two.category === "Cesarean section");
  assert.ok(
    needsConfirming(two).some((x) => x.includes("More than one category")),
  );
});

test("old aggregate counters become a note, never extra cases", () => {
  const c = fromCaseRecord(
    record({ techniques: ["block"], procedureCounts: { block: 3 } }),
  );
  assert.deepEqual(minimumsCountedBy(c), ["peripheral-nerve-block"]);
  assert.ok(
    needsConfirming(c).some((x) => x.includes("counted 3 block procedures")),
  );
});

test("a pain-only record becomes a pain entry", () => {
  const c = fromCaseRecord(record({ techniques: [], credits: ["pain"] }));
  assert.equal(c.kind, "pain");
  assert.deepEqual(minimumsCountedBy(c), ["pain-initial-evaluation"]);
});

test("progress counts each record once: the old record stops counting when its copy exists", () => {
  const r = record({ techniques: ["spinal"], credits: ["cesarean"] });
  const before = Object.fromEntries(
    deriveRequirements([r], []).map((x) => [x.id, x.completed]),
  );
  const after = Object.fromEntries(
    deriveRequirements([r], [fromCaseRecord(r)]).map((x) => [
      x.id,
      x.completed,
    ]),
  );
  assert.equal(before.cesarean, 1);
  assert.equal(after.cesarean, 1);
  assert.equal(after.spinal, 1);
  assert.deepEqual(
    unmigrated([r, record({ id: "r2" })], [fromCaseRecord(r)]).map((x) => x.id),
    ["r2"],
  );
});

test("same as last case never copies the private note or the migration flags (D-08)", () => {
  const copy = draftFromCase(fromCaseRecord(record({})), "2027-04-02");
  assert.equal(copy.note, undefined);
  assert.equal(copy.legacyId, undefined);
  assert.equal(copy.reconcile, undefined);
  assert.equal(copy.procedure, "Synthetic procedure label");
});

test("D-12: identifiers in an older label or note are replaced on migration, and the resident is told", () => {
  const c = fromCaseRecord(record({ procedure: "Mrs. Eleanor Vance lap chole", note: "MRN 00482913, call 555-201-3344" }));
  assert.equal(c.procedure, "[NAME] lap chole");
  assert.equal(c.note, "[ID], call [CONTACT]");
  assert.ok(needsConfirming(c).some((x) => x === "Removed from the label or note: 1 name, 1 record or ID number, 1 contact detail"));
});
