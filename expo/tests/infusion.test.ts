/** G-09 to G-11: arithmetic, hand-checked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dilution,
  doseFromRate,
  doseToVolume,
  percentToMgMl,
  rateFromDose,
} from "../utils/calculations";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test("G-10: every dose unit round-trips, and matches hand calculation", () => {
  // 0.1 mcg/kg/min × 70 kg = 7 mcg/min = 420 mcg/h; at 16 mcg/mL → 26.25 mL/h.
  close(rateFromDose(0.1, "mcg/kg/min", 70, 16), 26.25);
  // 1 mg/kg/h × 80 kg = 80 mg/h; at 10 mg/mL (10,000 mcg/mL) → 8 mL/h.
  close(rateFromDose(1, "mg/kg/h", 80, 10000), 8);
  // 5 mcg/min, weight ignored; at 20 mcg/mL → 15 mL/h.
  close(rateFromDose(5, "mcg/min", 0, 20), 15);
  // 2 mg/h at 1 mg/mL → 2 mL/h.
  close(rateFromDose(2, "mg/h", 0, 1000), 2);
  for (const u of [
    "mcg/kg/min",
    "mcg/kg/h",
    "mg/kg/h",
    "mcg/min",
    "mg/h",
  ] as const)
    close(doseFromRate(rateFromDose(3.7, u, 62, 50), u, 62, 50), 3.7);
  assert.throws(() => rateFromDose(1, "mg/kg/h", 0, 10));
});

test("G-11: dose to volume and percent to mg/mL", () => {
  close(doseToVolume(50, 10), 5);
  close(doseToVolume(percentToMgMl(1) * 2, percentToMgMl(1)), 2); // 1% = 10 mg/mL; 20 mg is 2 mL
  assert.throws(() => doseToVolume(5, 0));
});

test("G-09: dilution builder (C1V1 = C2V2)", () => {
  // 10 mg/mL stock to 1 mg/mL in 50 mL: 5 mL stock + 45 mL diluent; 50 mg total.
  assert.deepEqual(dilution(10, 1, 50), {
    stockMl: 5,
    diluentMl: 45,
    totalMg: 50,
  });
});
