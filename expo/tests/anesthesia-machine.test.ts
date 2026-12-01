/** G-22, G-23: hand-checked against M&M 7e. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ageAdjustedMac, cylinderMinutes } from "../utils/anesthesiaMachine";

const close = (a: number, b: number, tol = 1e-6) =>
  assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("M&M 7e ch 2: an E-cylinder at 1000 psig (half of 660 L at 2000 psig) is 330 L, 110 min at 3 L/min", () => {
  const r = cylinderMinutes(1000, 3, 660, 2000);
  close(r.liters, 330);
  close(r.minutes, 110);
});

test("MAC 6% per decade: 2.0 at age 40 becomes 2.0 × 0.94^4 = 1.5614 at 80", () => {
  close(ageAdjustedMac(2, 40, 80), 2 * 0.94 ** 4);
  close(ageAdjustedMac(2, 40, 40), 2);
  assert.ok(ageAdjustedMac(2, 40, 20) > 2);
});
