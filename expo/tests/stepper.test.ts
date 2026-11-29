import { test } from "node:test";
import assert from "node:assert/strict";
import { decimalsOf, stepValue } from "../utils/stepper";

test("whole-number steps move by one and stop at the ends", () => {
  assert.equal(stepValue(70, 1, 20, 200, 1), 71);
  assert.equal(stepValue(70, 1, 20, 200, -1), 69);
  assert.equal(stepValue(200, 1, 20, 200, 1), 200);
  assert.equal(stepValue(20, 1, 20, 200, -1), 20);
});

test("half-kilogram steps stay on the 0.5 grid (pediatric weight 1–80 kg)", () => {
  assert.equal(stepValue(1, 0.5, 1, 80, 1), 1.5);
  assert.equal(stepValue(22.5, 0.5, 1, 80, -1), 22);
  assert.equal(stepValue(79.5, 0.5, 1, 80, 1, 10), 80);
});

test("tenth steps do not accumulate floating-point error", () => {
  let v = 0;
  for (let i = 0; i < 30; i++) v = stepValue(v, 0.1, 0, 10, 1);
  assert.equal(v, 3);
});

test("an off-grid value snaps to the next grid point in the direction pressed", () => {
  assert.equal(stepValue(70.3, 1, 20, 200, 1), 71);
  assert.equal(stepValue(70.3, 1, 20, 200, -1), 70);
  assert.equal(stepValue(0, 5, 0, 70, 1), 5);
});

test("press-and-hold multiplier moves several steps at once, still clamped", () => {
  assert.equal(stepValue(70, 1, 20, 200, 1, 10), 80);
  assert.equal(stepValue(25, 1, 20, 200, -1, 10), 20);
});

test("decimal places come from the step", () => {
  assert.deepEqual([decimalsOf(1), decimalsOf(0.5), decimalsOf(0.1), decimalsOf(0.25)], [0, 1, 1, 2]);
});
