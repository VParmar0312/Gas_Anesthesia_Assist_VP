/** G-37, G-38, G-41: hand-checked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cockcroftGault } from "../utils/electrolytes";
import { fastingDeficit, maintenanceAnyWeight } from "../utils/blood";
import { blockPlan } from "../utils/localAnesthetic";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test("Cockcroft-Gault (M&M 7e ch 31): 80 y, 60 kg lean, Cr 1.2 -> 41.67 mL/min; woman × 0.85", () => {
  close(cockcroftGault(80, 60, 1.2, false), (60 * 60) / 86.4);
  close(cockcroftGault(80, 60, 1.2, true), ((60 * 60) / 86.4) * 0.85);
});

test("4-2-1 at any weight and the fasting deficit (M&M 7e ch 51)", () => {
  close(maintenanceAnyWeight(4), 16);
  close(maintenanceAnyWeight(15), 50);
  close(maintenanceAnyWeight(70), 110);
  // M&M: 70 kg fasting 8 h -> (40 + 20 + 50) × 8 = 880 mL.
  close(fastingDeficit(70, 8), 880);
});

test("block plan: fractions of each agent's maximum add up", () => {
  // 70 kg: lidocaine 1% 20 mL = 200 mg of 300 (plain; 4.5 × 70 = 315 > 300 cap) = 0.667;
  // bupivacaine 0.25% 30 mL = 75 mg of 175 = 0.4286. Total 1.095.
  const r = blockPlan(
    70,
    { product: "Lidocaine, plain", percent: 1, ml: 20 },
    { product: "Bupivacaine, plain", percent: 0.25, ml: 30 },
  );
  close(r.parts[0].fraction, 200 / 300);
  close(r.parts[1].fraction, 75 / 175);
  close(r.total, 200 / 300 + 75 / 175);
  assert.equal(
    blockPlan(
      70,
      { product: "Lidocaine, plain", percent: 1, ml: 10 },
      { product: "Bupivacaine, plain", percent: 0.25, ml: 0 },
    ).parts.length,
    1,
  );
});
