/**
 * V-calc Anticoagulant table (D-29): the table Gas shows is the v1.0.0 table corrected against the ASRA 5th edition.
 * Same agents and order as v1 (D-12: nothing withheld); every field marked `changed` really differs from v1 and every
 * other field is v1 word for word, so the Corrections table can be checked against the code.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { anticoagulants as v1 } from "../content/appstore/drugs.v1";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anticoagulantTable, asra5Citation } from "../content/anticoagulants";

const fields = ["holdTime", "restartTime", "notes", "labCheck"] as const;
const row = (prefix: string) => anticoagulantTable.find((r) => r.name.startsWith(prefix))!;

const v1Rows = anticoagulantTable.filter((r) => !r.added);
const addedRows = anticoagulantTable.filter((r) => r.added);

test("the 15 v1 agents come first, same names and order; additions follow (D-31)", () => {
  assert.deepEqual(v1Rows.map((r) => r.name), v1.map((r) => r.name));
  assert.deepEqual(anticoagulantTable.slice(0, 15), v1Rows);
  assert.equal(addedRows.length, 7);
  for (const r of addedRows) assert.deepEqual(r.changed, [], r.name);
});

test("D-31 completeness: every agent class the 5th edition addresses has a row", () => {
  const names = anticoagulantTable.map((r) => r.name.toLowerCase()).join(" | ");
  for (const agent of ["warfarin", "clopidogrel", "prasugrel", "ticagrelor", "cangrelor", "cilostazol", "abciximab", "eptifibatide", "tirofiban", "apixaban", "rivaroxaban", "edoxaban", "dabigatran", "enoxaparin — prophylactic (40", "twice daily (30", "therapeutic", "fondaparinux", "heparin iv", "heparin sq", "argatroban", "bivalirudin", "desirudin", "alteplase", "aspirin", "nsaids", "garlic", "ginkgo", "ginseng"])
    assert.ok(names.includes(agent), agent);
});

test("DOAC rows define high and low dose by indication (Table 1)", () => {
  assert.match(row("Apixaban").notes, /High dose = .*2\.5 mg twice daily when dose-reduced.*Low dose = 2\.5 mg twice daily for DVT prophylaxis/);
  assert.match(row("Rivaroxaban").notes, /Low dose = 10 mg daily.*2\.5 mg twice daily with aspirin/);
  assert.match(row("Edoxaban").notes, /no low-dose regimen/);
  assert.match(row("Dabigatran").notes, /Low dose = 110 mg then 220 mg daily/);
});

test("`changed` lists exactly the fields that differ from v1; all rows checked against ASRA 5th edition", () => {
  v1Rows.forEach((row, i) => {
    assert.equal(row.source, "asra5");
    const differs = fields.filter((f) => row[f] !== v1[i][f]);
    assert.deepEqual([...row.changed].sort(), [...differs].sort(), row.name);
  });
});


test("GAS2-C3: prophylactic enoxaparin restarts at least 12 h after placement, 4 h after catheter removal", () => {
  const r = row("Enoxaparin — Prophylactic");
  assert.equal(r.holdTime, "12 hours");
  assert.match(r.restartTime, /at least 12 hours after needle or catheter placement/);
  assert.match(r.restartTime, /remove it 12 hours after the last dose/);
  assert.match(r.restartTime, /at least 4 hours after removal/);
});

test("intervals that the 5th edition sets", () => {
  assert.equal(row("Ticagrelor").holdTime, "5 days");
  assert.equal(row("Clopidogrel").holdTime, "5–7 days");
  assert.equal(row("Prasugrel").holdTime, "7–10 days");
  assert.equal(row("Apixaban").holdTime, "High dose: at least 72 hours. Low dose: at least 36 hours");
  assert.match(row("Enoxaparin — Prophylactic twice").restartTime, /Remove neuraxial catheters before twice-daily LMWH starts; first dose at least 4 hours after removal/);
  assert.match(row("Thrombolytics").holdTime, /at least 48 hours/);
  assert.equal(row("Cangrelor").holdTime, "3 hours");
  assert.equal(row("Cilostazol").holdTime, "2 days");
  assert.match(row("Rivaroxaban").holdTime, /72 hours.*24 hours \(30 hours if CrCl < 30/);
  assert.match(row("Dabigatran").holdTime, /72 hours if CrCl ≥ 50.*120 hours if CrCl 30–49.*48 hours/);
  assert.match(row("Fondaparinux").holdTime, /36 hours \(young\) to 42 hours \(elderly\).*58 hours.*70 hours.*105 hours/);
  assert.equal(row("Enoxaparin — Therapeutic").holdTime, "24 hours");
  assert.match(row("Warfarin").holdTime, /5 days, and INR normal/);
  assert.match(row("Warfarin").restartTime, /INR is < 1\.5/);
  assert.match(row("Heparin SQ").notes, /at least 12 hours.*at least 24 hours/);
});

test("V-D52h (D-52, GAS2-C4): both anticoagulation screens show the ASRA 5th-edition citation the table follows", () => {
  const v1Screen = readFileSync(join(__dirname, "..", "app", "appstore", "references.tsx"), "utf8");
  const v2 = readFileSync(join(__dirname, "..", "features", "Anticoagulation.tsx"), "utf8");
  assert.match(v1Screen, /Source: \$\{asra5Citation\}/);
  assert.match(v2, /\{asra5Citation\}/);
  assert.match(asra5Citation, /Kopp et al\., Reg Anesth Pain Med 2026/);
});
