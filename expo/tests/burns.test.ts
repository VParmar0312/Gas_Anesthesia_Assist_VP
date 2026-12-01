/** G-24: Parkland and modified Brooke (M&M 7e ch 39), hand-checked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { burnFluids, urineTarget } from "../utils/burns";

test("Parkland, 70 kg, 40% TBSA: 11,200 mL in 24 h; 5,600 in the first 8 h (700 mL/h), 5,600 over 16 h (350 mL/h)", () => {
  assert.deepEqual(burnFluids(70, 40, "Parkland (4 mL/kg/% TBSA)"), {
    first24: 11200,
    first8h: 5600,
    rateFirst8h: 700,
    next16h: 5600,
    rateNext16h: 350,
    second24: 5600,
  });
});

test("modified Brooke is half of Parkland", () => {
  assert.equal(
    burnFluids(70, 40, "Modified Brooke (2 mL/kg/% TBSA)").first24,
    5600,
  );
  assert.throws(() => burnFluids(70, 0, "Parkland (4 mL/kg/% TBSA)"));
});

test("urine output targets by age and weight", () => {
  assert.match(urineTarget(70, 40), /^0\.5 to 1\.0/);
  assert.match(urineTarget(20, 6), /^1\.0/);
  assert.match(urineTarget(8, 0.5), /^1 to 2/);
});
