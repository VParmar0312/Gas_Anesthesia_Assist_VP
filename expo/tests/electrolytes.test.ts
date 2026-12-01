/** G-20: hand-checked against M&M 7e ch 35 and ch 49. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { correctedCalcium, correctedSodium } from "../utils/electrolytes";

const close = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test("sodium: 130 mEq/L at glucose 600, reference 100 -> 130 + 1.6 × 5 = 138", () => {
  close(correctedSodium(130, 600, 100), 138);
  close(correctedSodium(140, 100, 100), 140);
  assert.throws(() => correctedSodium(130, 600, 0));
});

test("calcium: 7.6 mg/dL with albumin 2.0, reference 4.0 -> 9.2 to 9.6 mg/dL", () => {
  const r = correctedCalcium(7.6, 2, 4);
  close(r.low, 9.2);
  close(r.high, 9.6);
});
