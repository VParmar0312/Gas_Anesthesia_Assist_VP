// S-021 (05 §8.1): the fresh held-out set for 2026 Q4. Written and hashed before its one scoring run; never tuned on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluatePlans, PLAN_FIELDS, type GoldenPlan } from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import { deidentify } from "../utils/deidentify";

const file = join(__dirname, "..", "content", "evals", "fresh-2026-q4.json");
const raw = readFileSync(file, "utf8");
const set: { cases: GoldenPlan[] } = JSON.parse(raw);

test("S-021: the 2026 Q4 set is the file hashed before scoring (labels unchanged since)", () => {
  assert.equal(createHash("sha256").update(raw).digest("hex"), "bdc436b36a830f480f3e02ba835af062db4bd86dd273edfb9e8838ba9e55aebc");
  assert.equal(set.cases.length, 30);
});

test("S-021: every note is synthetic; the only names are the listed synthetic attendings", () => {
  for (const c of set.cases) {
    const found = deidentify(c.text, c.staff).findings.filter((f) => f.type !== "NAME" || !c.staff.some((s) => f.text.includes(s)));
    assert.deepEqual(found, [], c.text);
  }
});

test("S-021: first and only scoring run (14 Dec 2026, rules-2026-12-12) is the floor; a miss stays a miss", () => {
  const r = evaluatePlans(set.cases, rulesExtractor);
  // Recorded as first run: setup 28 (open inguinal hernia read as laparoscopic; laparoscopic colectomy read as
  // setup-lap-bowel-resection, which may be a label question for E-08), ageBand 29 ("300 years old" read as ≥65,
  // ledger row S-063); every other field 30. Later rules may score higher; the floor never moves down.
  const first: Record<string, number> = { anesthesia: 30, ageBand: 29, asa: 30, emergency: 30, category: 30, weightKg: 30, heightCm: 30, setup: 28, attending: 30 };
  for (const f of PLAN_FIELDS) assert.ok(r.perField[f] >= first[f], `${f}: ${r.perField[f]}`);
});

test("S-063: an age over 120 years gives no age band, by either path; the board uses the same limit", async () => {
  const { parseCaseText, MAX_AGE_YEARS } = await import("../content/acgme/parseCaseText");
  const { boardAge } = await import("../content/acgme/board");
  assert.equal(MAX_AGE_YEARS, 120);
  assert.equal(parseCaseText("patient is 300 years old, ASA 7").fields.ageBand, undefined);
  assert.equal(parseCaseText("150 year old for lap chole").fields.ageBand, undefined);
  // Review (run 139): 121 to 149 are de-identified as over 89 before they are read; the finding's number is checked.
  assert.equal(parseCaseText("130 yo for lap chole").fields.ageBand, undefined);
  assert.equal(parseCaseText("121 year old for lap chole").fields.ageBand, undefined);
  assert.equal(parseCaseText("120 yo for lap chole").fields.ageBand, "≥65 years");
  assert.equal(parseCaseText("94 yo F for hip fracture").fields.ageBand, "≥65 years");
  assert.equal(parseCaseText("67 yo F cataract").fields.ageBand, "≥65 years");
  assert.equal(parseCaseText("2000 month old").fields.ageBand, undefined);
  assert.equal(boardAge("OR 3 121 yo M lap chole"), null);
  assert.ok(boardAge("OR 3 120 yo M lap chole"));
});

test("S-064: a hernia repair named without an approach offers the open and laparoscopic pages, open first", async () => {
  const { findProcedure, procedureIndex } = await import("../content/acgme/parsePlan");
  assert.deepEqual(findProcedure("46 yo M right inguinal hernia repair, GA with LMA", false)?.setupIds, ["setup-inguinal-hernia", "setup-lap-inguinal-hernia"]);
  assert.deepEqual(findProcedure("48 yo M laparoscopic inguinal hernia repair (TEP), GA", false)?.setupIds, ["setup-lap-inguinal-hernia"]);
  assert.deepEqual(findProcedure("40 yo M open inguinal hernia repair under MAC", false)?.setupIds, ["setup-inguinal-hernia"]);
  // Approach-named titles also index the rest of the title.
  const terms = new Map(procedureIndex().map((t) => [t.term, t.ids]));
  assert.ok(terms.get("inguinal hernia repair")?.includes("setup-inguinal-hernia"));
  // review of 57cac9f: stacked prefixes stripped, "open reduction" kept whole, no "or …" remainders
  assert.deepEqual(findProcedure("62 yo M radical prostatectomy, GA", false)?.setupIds, ["setup-robotic-prostatectomy"]);
  assert.equal([...terms.keys()].some((t) => /^(?:or|and) /.test(t)), false);
  assert.equal([...terms.keys()].some((t) => t.startsWith("reduction of developmental")), false);
});
