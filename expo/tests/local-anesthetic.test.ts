/** G-12: both limits shown, the lower one used (M&M 7e Table 16–3; Barash 9e Table 22–9). Hand-checked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { localMaximum } from "../utils/localAnesthetic";

test("70 kg, bupivacaine 0.25% plain: 210 mg by weight, 175 mg cap, 70 mL", () => {
  assert.deepEqual(localMaximum(70, "Bupivacaine, plain", 0.25), {
    byWeightMg: 210,
    capMg: 175,
    lowerMg: 175,
    limitedBy: "absolute cap",
    volumeMl: 70,
  });
});

test("50 kg, lidocaine 1% with epinephrine: 350 mg by weight under the 500 mg cap, 35 mL", () => {
  const r = localMaximum(50, "Lidocaine with epinephrine", 1);
  assert.equal(r.lowerMg, 350);
  assert.equal(r.limitedBy, "mg/kg");
  assert.equal(r.volumeMl, 35);
});

test("the cap applies at high weights (the limit missing from a published reference review)", () => {
  assert.equal(
    localMaximum(120, "Ropivacaine, peripheral nerve block", 0.5).lowerMg,
    250,
  );
  assert.equal(localMaximum(120, "Chloroprocaine, plain", 3).lowerMg, 800);
  assert.throws(() => localMaximum(0, "Lidocaine, plain", 1));
});
