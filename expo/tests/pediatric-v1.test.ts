/**
 * G-33 / B-35: the v1.0.0 pediatric formulas as a pure function. These fixtures are hand-computed from the v1
 * formulas (regression: 2.0 must show exactly what v1 showed, D-12). Textbook verification is Phase V.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pediatricV1, pediatricV1Formulas } from "../utils/pediatricV1";

test("v1 default case, 5 years and 20 kg, matches the App Store screen", () => {
  assert.deepEqual(pediatricV1(5, 20), {
    ettUncuffed: "5.3", // 5/4 + 4 = 5.25
    ettCuffed: "4.8", // 5/4 + 3.5 = 4.75
    ettDepth: "14.5", // 5/2 + 12
    bladeRec: "Miller 2 or Macintosh 2",
    circuitType: "Adult Circle System", // 20 kg is not < 20
    lmaSize: "2.5",
    maintenanceFluid: 60, // 40 + 10 × 2
    aplsWeight: "22", // 3 × 5 + 7
    atropine: "0.40",
    atropineMax: "0.40",
    succinylcholine: "30",
    propofol: "50",
    ketamine: "40",
    fentanyl: "40",
    rocuronium: "12.0",
    morphine: "2.0",
    defibInitial: "40",
    defibSubsequent: "80",
    fluidBolus10: "200",
    fluidBolus20: "400",
    epiACLS: "0.20",
  });
});

test("infant: 6 months (0.5 y) and 7 kg", () => {
  const r = pediatricV1(0.5, 7);
  assert.equal(r.ettUncuffed, "4.1"); // 4.125
  assert.equal(r.ettDepth, "12.3"); // 12.25
  assert.equal(r.bladeRec, "Miller 0 or 1");
  assert.equal(r.circuitType, "Mapleson D / Jackson-Rees");
  assert.equal(r.lmaSize, "1.5");
  assert.equal(r.maintenanceFluid, 28);
  assert.equal(r.aplsWeight, "7"); // 6 months × 0.5 + 4
  assert.equal(r.atropine, "0.14");
});

test("floors and caps behave as v1: atropine minimum 0.1 mg, displayed cap 0.5 mg", () => {
  assert.equal(pediatricV1(0, 3).atropine, "0.10");
  assert.equal(pediatricV1(12, 40).atropine, "0.80");
  assert.equal(pediatricV1(12, 40).atropineMax, "0.50");
});

test("band edges: LMA and circuit switch at the v1 thresholds", () => {
  assert.deepEqual([4.9, 5, 9.9, 10, 19.9, 20, 29.9, 30, 49.9, 50].map((w) => pediatricV1(5, w).lmaSize),
    ["1", "1.5", "1.5", "2", "2", "2.5", "2.5", "3", "3", "4"]);
  assert.equal(pediatricV1(5, 19.9).circuitType, "Mapleson D or Circle");
  assert.equal(pediatricV1(8, 30).bladeRec, "Macintosh 3");
  assert.equal(pediatricV1(2.9, 14).bladeRec, "Miller 1");
});

test("maintenance 4-2-1 across the three bands", () => {
  assert.deepEqual([8, 10, 15, 20, 35].map((w) => pediatricV1(5, w).maintenanceFluid), [32, 40, 50, 60, 75]);
});

test("D-30: the v1 succinylcholine rule is kept (2 mg/kg only when weight < 2 kg) until reviewed", () => {
  assert.equal(pediatricV1(0.5, 7).succinylcholine, "11"); // 7 kg × 1.5 = 10.5
  assert.equal(pediatricV1(0, 1.8).succinylcholine, "3.6"); // 1.8 kg × 2; "4" was 11% over (B25)
  assert.equal(pediatricV1(5, 20).succinylcholine, "30");
});

test("every output has its formula written out (D-14)", () => {
  assert.deepEqual(Object.keys(pediatricV1Formulas).sort(), Object.keys(pediatricV1(5, 20)).sort());
});

test("V-calc: pediatric shocks and epinephrine match the 2025 PALS algorithm; limits are shown, not applied (D-14)", () => {
  const r = pediatricV1(5, 20);
  assert.equal(r.defibInitial, "40"); // 2 J/kg
  assert.equal(r.defibSubsequent, "80"); // 4 J/kg
  assert.equal(r.epiACLS, "0.20"); // 0.01 mg/kg
  assert.match(pediatricV1Formulas.epiACLS, /max 1 mg/);
  assert.match(pediatricV1Formulas.defibSubsequent, /max 10 J\/kg or the adult dose/);
  // No cap in the arithmetic: a 120 kg teenager still shows 1.20 mg, and the label carries the 1 mg limit.
  assert.equal(pediatricV1(16, 120).epiACLS, "1.20");
});
