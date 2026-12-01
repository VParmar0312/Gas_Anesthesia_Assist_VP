/** G-05 to G-08: fixtures from Morgan & Mikhail 7e ch 51 (Tables 51–3 and 51–5 and the worked examples). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  estimatedBloodVolume,
  expectedRiseAdultUnits,
  expectedRiseByVolume,
} from "../utils/blood";
import { bloodLoss, maintenance421 } from "../utils/calculations";

test("G-05: EBV from the chosen Table 51–5 line; M&M's example 85 kg woman = 5525 mL", () => {
  assert.equal(estimatedBloodVolume(85, "Adult woman · 65 mL/kg"), 5525);
  assert.equal(estimatedBloodVolume(70, "Adult man · 75 mL/kg"), 5250);
  assert.equal(
    estimatedBloodVolume(3.5, "Full-term neonate · 85 mL/kg"),
    297.5,
  );
  assert.throws(() => estimatedBloodVolume(0, "Infant · 80 mL/kg"));
});

test("G-06: allowable blood loss for M&M's example (5525 mL, 35% to 30%) agrees with the book's 828 mL within 3%", () => {
  const abl = bloodLoss(5525, 35, 30);
  assert.ok(Math.abs(abl - 828) / 828 < 0.03, String(abl));
});

test("G-07: 4–2–1 matches Table 51–3's worked answers (25 kg: 65 mL/h; 70 kg: 110 mL/h)", () => {
  assert.equal(maintenance421(25), 65);
  assert.equal(maintenance421(70), 110);
});

test("G-08: expected rise per the M&M rules of thumb", () => {
  assert.deepEqual(expectedRiseAdultUnits(2), { hb: 2, hctLow: 4, hctHigh: 6 });
  assert.deepEqual(expectedRiseByVolume(10), { hb: 3, hct: 10 });
  assert.deepEqual(expectedRiseByVolume(15), { hb: 4.5, hct: 15 });
});
