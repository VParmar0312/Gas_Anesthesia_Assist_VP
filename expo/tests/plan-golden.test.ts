/**
 * E-07, E-09 (D-09): the E-06 rules scored on the plan golden set (fixtures/plan-golden.json: 52 synthetic plans,
 * expected answers written before the first run). Floors are the first measurement on 2026-12-05 (rules-2026-12-05):
 * anesthesia 49, age band 51, setup 48, every other field 52 of 52. A change that lowers any field fails here.
 * Known misses at that measurement: "caudal block" and "with caudal" are not read as an epidural (2), ECT names no
 * technique (1), "90+ year old" gives no age band (1), and four setups (VATS lobectomy read as lung resection, AVR as
 * CPB, pediatric hernia as laparoscopic hernia, orchiopexy shared with another page). Fixes are row E-06e.
 *
 * E-06e (rules-2026-12-05b): "90+ year old" read as an age, and the age picks between adult and pediatric setups;
 * age band 51 → 52, setup 48 → 49, floors raised. Those two rules were written after seeing this set, so for them the
 * set is no longer a held-out measure.
 *
 * E-06e (rules-2026-12-06): every setup term in the plan is a candidate; age, then an approach word (VATS,
 * laparoscopic, robotic), then the longest term, then the first mention decide; "inguinal hernia" added as a pediatric
 * hernia alias. Setup 49 → 52. Also written after seeing this set, so setup needs fresh plans (row E-06f) to be
 * measured again.
 *
 * E-06g (rules-2026-12-15f): a caudal is read as Epidural (ops/ACGME-RULES.md §4 convention, D-52); anesthesia 49 → 51,
 * floor raised. The remaining miss is ECT, which names no technique (by design). The two caudal plans were known
 * before the rule, so anesthesia is tuned on this set too.
 */
import { measuredRules } from "../content/ai/resultDetails";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  evaluatePlans,
  fieldCorrect,
  GoldenPlan,
  PLAN_FIELDS,
} from "../content/acgme/planEval";
import { rulesExtractor, RULES_VERSION } from "../content/acgme/planExtractors";
import { caseSetups } from "../content/caseSetups";
import {
  anesthesiaTypes,
  ageBands,
  procedureCategories,
} from "../content/acgme/caseModel";

const golden: { cases: GoldenPlan[] } = JSON.parse(
  fs.readFileSync(path.join(__dirname, "fixtures", "plan-golden.json"), "utf8"),
);

test("E-07 golden set: at least 50 plans of every kind, with valid expected values", () => {
  const c = golden.cases;
  assert.ok(c.length >= 50, String(c.length));
  const kinds = (k: string) => c.filter((x) => x.kind === k).length;
  assert.deepEqual(
    [
      kinds("normal"),
      kinds("boundary"),
      kinds("invalid"),
      kinds("out-of-scope"),
    ],
    [32, 10, 5, 5],
  );
  for (const g of c) {
    for (const a of g.anesthesia ?? [])
      assert.ok((anesthesiaTypes as readonly string[]).includes(a), a);
    if (g.ageBand)
      assert.ok((ageBands as readonly string[]).includes(g.ageBand), g.ageBand);
    if (g.category)
      assert.ok(
        (procedureCategories as readonly string[]).includes(g.category),
        g.category,
      );
    if (g.setupId)
      assert.ok(
        caseSetups.some((s) => s.id === g.setupId),
        g.setupId,
      );
    if (g.attending) assert.ok(g.staff.includes(g.attending), g.attending);
  }
});

test("E-09 harness: scoring rules", () => {
  const g = golden.cases[0];
  assert.ok(
    fieldCorrect(
      "anesthesia",
      { ...g, anesthesia: ["Spinal", "General"] },
      { anesthesia: ["General", "Spinal"] },
    ),
  );
  assert.ok(
    fieldCorrect("weightKg", { ...g, weightKg: 81.6 }, { weightKg: 81.65 }),
  );
  assert.ok(
    !fieldCorrect("setup", { ...g, setupId: "a" }, { setupIds: ["a", "b"] }),
  );
  assert.ok(fieldCorrect("setup", { ...g, setupId: null }, {}));
  assert.ok(
    !fieldCorrect("attending", { ...g, attending: null }, { attending: "Lee" }),
  );
});

test("E-09 rules baseline does not fall below the measured floors, and the report names its version", () => {
  const r = evaluatePlans(golden.cases, rulesExtractor);
  assert.equal(r.version, RULES_VERSION);
  const floors: Record<(typeof PLAN_FIELDS)[number], number> = {
    anesthesia: 51,
    ageBand: 52,
    asa: 52,
    emergency: 52,
    category: 52,
    weightKg: 52,
    heightCm: 52,
    setup: 52,
    attending: 52,
  };
  for (const f of PLAN_FIELDS)
    assert.ok(
      r.perField[f] >= floors[f],
      `${f}: ${r.perField[f]}/${r.total} (floor ${floors[f]})`,
    );
  // Invalid and out-of-scope text must produce nothing wrong.
  assert.equal(r.perKind["invalid"].allFieldsRight, 5);
  assert.equal(r.perKind["out-of-scope"].allFieldsRight, 5);
});

test("E-06f held-out set: measured once on rules-2026-12-06 with answers written first; floors are that measurement", () => {
  const heldout: { cases: GoldenPlan[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "plan-heldout.json"),
      "utf8",
    ),
  );
  assert.equal(heldout.cases.length, 24);
  for (const g of heldout.cases)
    assert.ok(
      caseSetups.some((s) => s.id === g.setupId),
      g.setupId ?? "no setup",
    );
  const r = evaluatePlans(heldout.cases, rulesExtractor);
  // First run (6 Dec 2026, rules-2026-12-06): setup 22 (robotic gyn-oncology hysterectomy read as laparoscopic
  // hysterectomy; sleeve gastrectomy read as gastrectomy), category 23 (Ivor Lewis esophagectomy gave none), every other
  // field 24. E-06h (rules-2026-12-07) fixed those three after seeing them: 24 of 24 on every field, so this set is no
  // longer held out either; plan-heldout2.json (E-06i) measures the current rules.
  const floors: Record<string, number> = {
    anesthesia: 24,
    ageBand: 24,
    asa: 24,
    emergency: 24,
    category: 24,
    weightKg: 24,
    heightCm: 24,
    setup: 24,
    attending: 24,
  };
  for (const f of PLAN_FIELDS)
    assert.ok(r.perField[f] >= floors[f], `${f}: ${r.perField[f]}`);
});

test("E-06i second held-out set: measured once on rules-2026-12-07 with answers written first", () => {
  const set2: { cases: GoldenPlan[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "plan-heldout2.json"),
      "utf8",
    ),
  );
  assert.equal(set2.cases.length, 24);
  const r = evaluatePlans(set2.cases, rulesExtractor);
  // First run (6 Dec 2026): setup 21 (awake craniotomy read as tumor craniotomy; open Nissen via laparotomy read as
  // laparoscopic; "below knee amputation" without a hyphen not read), category 23 (postpartum hemorrhage "after vaginal
  // delivery" tagged as a vaginal delivery), every other field 24. E-06j (rules-2026-12-08) fixed them after seeing them:
  // 24 of 24, so this set is no longer held out (E-06k writes the next one).
  const floors: Record<string, number> = {
    anesthesia: 24,
    ageBand: 24,
    asa: 24,
    emergency: 24,
    category: 24,
    weightKg: 24,
    heightCm: 24,
    setup: 24,
    attending: 24,
  };
  for (const f of PLAN_FIELDS)
    assert.ok(r.perField[f] >= floors[f], `${f}: ${r.perField[f]}`);
});

test("E-06k third held-out set: measured once on rules-2026-12-08 with answers written first", () => {
  const set3: { cases: GoldenPlan[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "plan-heldout3.json"),
      "utf8",
    ),
  );
  assert.equal(set3.cases.length, 24);
  const r = evaluatePlans(set3.cases, rulesExtractor);
  // First run (6 Dec 2026): setup 19 (cerclage and "trans-metatarsal" not read; lap hemicolectomy and robotic
  // myomectomy left between two pages; PPH return to the OR read as laparotomy), category 23 ("labor epidural already
  // in place" for a retained placenta tagged as a vaginal delivery), anesthesia 23 ("femoral neck fracture" read as a
  // femoral nerve block), every other field 24. E-06l (rules-2026-12-09) fixed them after seeing them: 24 of 24, so this
  // set is no longer held out (E-06m writes the next one).
  const floors: Record<string, number> = {
    anesthesia: 24,
    ageBand: 24,
    asa: 24,
    emergency: 24,
    category: 24,
    weightKg: 24,
    heightCm: 24,
    setup: 24,
    attending: 24,
  };
  for (const f of PLAN_FIELDS)
    assert.ok(r.perField[f] >= floors[f], `${f}: ${r.perField[f]}`);
});

test("E-06m fourth held-out set: measured once on rules-2026-12-09 with answers written first", () => {
  const set4: { cases: GoldenPlan[] } = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "plan-heldout4.json"),
      "utf8",
    ),
  );
  assert.equal(set4.cases.length, 24);
  const r = evaluatePlans(set4.cases, rulesExtractor);
  // First run (6 Dec 2026): setup 23 ("bilateral cochlear implants", a plural, not read), every other field 24. The
  // anatomy-or-block traps (fem-pop bypass, axillary node dissection, saphenous vein harvest) and the obstetric-history
  // case all passed. E-06n (rules-2026-12-10) fixed the plural after seeing it: 24 of 24, so this set is tuned too.
  const floors: Record<string, number> = {
    anesthesia: 24,
    ageBand: 24,
    asa: 24,
    emergency: 24,
    category: 24,
    weightKg: 24,
    heightCm: 24,
    setup: 24,
    attending: 24,
  };
  for (const f of PLAN_FIELDS)
    assert.ok(r.perField[f] >= floors[f], `${f}: ${r.perField[f]}`);
});

test("E-23: the on-device results shown for this version match every field on the frozen synthetic set", () => {
  const r = evaluatePlans(golden.cases, rulesExtractor);
  assert.equal(r.version, measuredRules.version);
  assert.equal(r.total, measuredRules.total);
  assert.deepEqual(r.perField, measuredRules.perField);
  for (const field of PLAN_FIELDS) {
    if (field !== "anesthesia")
      assert.equal(r.perField[field], measuredRules.perField.ageBand);
  }
});

test("W-03e: a carotid endarterectomy is a major-vessel case on the board, in the plan rules and in the case builder (ACGME PR 4.4.c.4)", async () => {
  const { rulesExtractor } = await import("../content/acgme/planExtractors");
  for (const text of ["72 yo M left carotid endarterectomy under GA, ASA 3", "CEA right, a-line, GA"]) {
    const got = (rulesExtractor.run(text, []) as { category?: string }).category;
    assert.equal(got, "Major vessel, open", `${text} -> ${got}`);
  }
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const board = readFileSync(join(__dirname, "..", "content", "acgme", "board.ts"), "utf8");
  assert.match(board, /carotid endarterectomy\|cea\)\\b\/i,\s*"Major vessel, open"/);
  const prompt = readFileSync(join(__dirname, "..", "content", "ai", "caseBuild.ts"), "utf8");
  assert.match(prompt, /a carotid endarterectomy is "Major vessel, open"/);
  // The server copy of the prompt (npm run gen:case-build) says the same.
  const server = readFileSync(join(__dirname, "..", "..", "supabase", "functions", "_shared", "caseBuild.json"), "utf8");
  assert.match(server, /a carotid endarterectomy is \\"Major vessel, open\\"/);
});
