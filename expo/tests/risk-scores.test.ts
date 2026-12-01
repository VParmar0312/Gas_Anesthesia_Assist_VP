/** G-25: RCRI against the rates in Lee et al. 1999. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { rcri } from "../utils/riskScores";

test("RCRI counts factors and maps 0, 1, 2 and ≥3 to the published rates", () => {
  assert.deepEqual(rcri([false, false, false, false, false, false]), {
    count: 0,
    derivation: "0.5%",
    validation: "0.4%",
  });
  assert.deepEqual(rcri([true, false, false, false, false, false]), {
    count: 1,
    derivation: "1.3%",
    validation: "0.9%",
  });
  assert.deepEqual(rcri([true, true, false, false, false, false]), {
    count: 2,
    derivation: "4%",
    validation: "7%",
  });
  assert.deepEqual(rcri([true, true, true, true, false, false]), {
    count: 4,
    derivation: "9%",
    validation: "11%",
  });
});

test("RCRI refuses to score with any factor unanswered", () => {
  assert.equal(rcri([true, null, false, false, false, false]), null);
  assert.equal(rcri([true]), null);
});

test("Apfel: 0–4 factors map to about 10–80%, prophylaxis level per Barash 9e ch 23", async () => {
  const { apfel } = await import("../utils/riskScores");
  assert.equal(apfel([false, false, false, false])?.risk, "about 10%");
  assert.equal(apfel([true, true, false, false])?.risk, "about 40%");
  // Fifth PONV consensus (G-27a): low 0, medium 1–2, high 3–4; two interventions at every level.
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((n) => apfel([n > 0, n > 1, n > 2, n > 3])!.category),
    ["Low", "Medium", "Medium", "High", "High"],
  );
  for (let n = 0; n <= 4; n++)
    assert.match(
      apfel([n > 0, n > 1, n > 2, n > 3])!.prophylaxis,
      /^Two interventions/,
    );
  assert.match(
    apfel([true, true, true, false])!.prophylaxis,
    /reduce baseline risk/,
  );
  assert.doesNotMatch(
    apfel([false, false, false, false])!.prophylaxis,
    /no multimodal rule/,
  );
  assert.equal(apfel([true, true, true, true])?.risk, "about 80%");
  assert.equal(apfel([true, null, true, true]), null);
});
