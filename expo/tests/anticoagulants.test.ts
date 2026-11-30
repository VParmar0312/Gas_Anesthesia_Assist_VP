/**
 * V-calc Anticoagulant table (D-29): the table Gas shows is the v1.0.0 table corrected against the ASRA 5th edition.
 * Same agents and order as v1 (D-12: nothing withheld); every field marked `changed` really differs from v1 and every
 * other field is v1 word for word, so the Corrections table can be checked against the code.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { anticoagulants as v1 } from "../content/appstore/drugs.v1";
import { anticoagulantTable } from "../content/anticoagulants";

const fields = ["holdTime", "restartTime", "notes", "labCheck"] as const;

test("same 15 agents, same names, same order as the v1 table", () => {
  assert.deepEqual(anticoagulantTable.map((r) => r.name), v1.map((r) => r.name));
  assert.equal(anticoagulantTable.length, 15);
});

test("`changed` lists exactly the fields that differ from v1; all rows checked against ASRA 5th edition", () => {
  anticoagulantTable.forEach((row, i) => {
    assert.equal(row.source, "asra5");
    const differs = fields.filter((f) => row[f] !== v1[i][f]);
    assert.deepEqual([...row.changed].sort(), [...differs].sort(), row.name);
  });
});

const row = (prefix: string) => anticoagulantTable.find((r) => r.name.startsWith(prefix))!;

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
  assert.match(row("Apixaban").holdTime, /High .*72 hours.*Low .*36 hours/);
  assert.match(row("Rivaroxaban").holdTime, /72 hours.*24 hours \(30 hours if CrCl < 30/);
  assert.match(row("Dabigatran").holdTime, /72 hours if CrCl ≥ 50.*120 hours if CrCl 30–49.*48 hours/);
  assert.match(row("Fondaparinux").holdTime, /36 hours \(young\) to 42 hours \(elderly\).*58 hours.*70 hours.*105 hours/);
  assert.equal(row("Enoxaparin — Therapeutic").holdTime, "24 hours");
  assert.match(row("Warfarin").holdTime, /5 days, and INR normal/);
  assert.match(row("Warfarin").restartTime, /INR is < 1\.5/);
  assert.match(row("Heparin SQ").notes, /at least 12 hours.*at least 24 hours/);
});
