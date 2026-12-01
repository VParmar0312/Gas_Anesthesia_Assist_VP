/**
 * G-36: the vasoactive drip builder (utils/drip.ts, /tool/drip). Expected values are hand-computed from the formula
 * written beside each one: mL/h = per minute × 60 / concentration.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { VASOACTIVE_DRUGS } from "../content/appstore/calculators.v1";
import {
  dripDoseFromRate,
  dripPerMinute,
  dripRate,
  mixConcentration,
} from "../utils/drip";
import { calculateTool, toolDefinitions } from "../content/tools";

const preset = (name: string) => VASOACTIVE_DRUGS.find((d) => d.name === name)!;
const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
const tool = toolDefinitions.find((t) => t.id === "drip")!;
const run = (v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(tool, v, false).map((r) => [r.label, r.value]),
  );

test("per-kg preset: norepinephrine 0.1 mcg/kg/min at 70 kg, 4 mg in 250 mL", () => {
  const ne = preset("Norepinephrine");
  const conc = mixConcentration(ne, 4, 250); // 4000 mcg / 250 mL = 16 mcg/mL
  assert.equal(conc, 16);
  assert.equal(dripPerMinute(ne, 0.1, 70), 7); // 0.1 × 70
  assert.equal(dripRate(ne, 0.1, 70, conc), 26.25); // 7 × 60 / 16
  assert.equal(dripDoseFromRate(ne, 26.25, 70, conc), 0.1);
  // A double-strength bag (8 mg in 250 mL = 32 mcg/mL) halves the rate.
  assert.equal(dripRate(ne, 0.1, 70, mixConcentration(ne, 8, 250)), 13.125);
});

test("vasopressin in units: 0.04 units/min of 20 units in 100 mL is 12 mL/h", () => {
  const vp = preset("Vasopressin");
  const conc = mixConcentration(vp, 20, 100); // 0.2 units/mL
  assert.equal(conc, 0.2);
  close(dripRate(vp, 0.04, 0, conc), 12); // 0.04 × 60 / 0.2; no weight needed
  assert.ok(Math.abs(dripDoseFromRate(vp, 12, 0, conc) - 0.04) < 1e-12);
});

test("mg/hr preset: nicardipine 5 mg/h of 20 mg in 200 mL is 50 mL/h and 83.3 mcg/min", () => {
  const nic = preset("Nicardipine");
  const conc = mixConcentration(nic, 20, 200); // 100 mcg/mL
  close(dripRate(nic, 5, 0, conc), 50); // (5000 / 60) × 60 / 100
  assert.equal(dripPerMinute(nic, 5, 0).toFixed(1), "83.3");
  close(dripDoseFromRate(nic, 25, 0, conc), 2.5);
});

test("every v1 preset round-trips dose → mL/h → dose on its standard mix", () => {
  assert.equal(VASOACTIVE_DRUGS.length, 8);
  for (const p of VASOACTIVE_DRUGS) {
    const conc = mixConcentration(p, p.stdConc, p.stdVolume);
    const rate = dripRate(p, p.defaultDose, 80, conc);
    const back = dripDoseFromRate(p, rate, 80, conc);
    assert.ok(Math.abs(back - p.defaultDose) < 1e-9, p.name);
  }
});

test("a per-kg dose without weight is refused; doses are not limited (D-14)", () => {
  assert.throws(() => dripRate(preset("Dobutamine"), 5, 0, 1000), /Weight/);
  // Far above the v1 typical range still calculates: 40 mcg/kg/min × 70 kg × 60 / 1000 = 168 mL/h.
  assert.equal(dripRate(preset("Dobutamine"), 40, 70, 1000), 168);
});

test("tool: standard mix forward, own mix reverse, units follow the drug", () => {
  const forward = run({
    drug: "Norepinephrine",
    mix: "v1 standard mix",
    direction: "Dose → mL/h",
    weight: "70",
    amount: "0.1",
  });
  assert.equal(forward["Pump rate"], "26.25 mL/h");
  assert.equal(forward["Mix"], "4 mg in 250 mL = 16 mcg/mL");
  assert.equal(forward["Total per minute"], "7 mcg/min");
  assert.equal(forward["Typical range (v1)"], "0.01–0.5 mcg/kg/min");

  const reverse = run({
    drug: "Vasopressin",
    mix: "My mix",
    direction: "mL/h → dose",
    amount: "12",
    mixAmount: "20",
    mixVolume: "100",
  });
  assert.equal(reverse["Dose delivered"], "0.04 units/min");
  assert.equal(reverse["Mix"], "20 units in 100 mL = 0.2 units/mL");

  const nic = run({
    drug: "Nicardipine",
    mix: "v1 standard mix",
    direction: "Dose → mL/h",
    amount: "5",
  });
  assert.equal(nic["Pump rate"], "50 mL/h");
  assert.equal(nic["Total per minute"], "83.3333 mcg/min (5 mg/h)");

  const amountField = tool.fields.find((f) => f.id === "amount")!;
  assert.equal(
    amountField.unitFrom!({ drug: "Vasopressin", direction: "Dose → mL/h" }),
    "units/min",
  );
  assert.equal(
    amountField.unitFrom!({ drug: "Vasopressin", direction: "mL/h → dose" }),
    "mL/h",
  );
});

test("tool: own mix needs both numbers; per-kg drug needs weight; choices required", () => {
  const base = {
    drug: "Epinephrine",
    direction: "Dose → mL/h",
    amount: "0.05",
    weight: "70",
  };
  assert.throws(
    () => run({ ...base, mix: "My mix", mixAmount: "4" }),
    /amount and the bag volume/,
  );
  assert.throws(
    () => run({ ...base, mix: "v1 standard mix", weight: "" }),
    /Weight/,
  );
  assert.throws(() => run({ ...base }), /Select mix/);
});
