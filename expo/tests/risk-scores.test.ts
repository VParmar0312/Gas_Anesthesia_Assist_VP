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

test("G-28: ARISCAT points and bands as printed in Gupta et al. 2020 Table 1 and Chikkala et al. 2025 Table 1", async () => {
  const { ariscat, ARISCAT_POINTS } = await import("../utils/riskScores");
  const none = { age: "≤50 years", spo2: "≥96%", infection: "No", anemia: "No", incision: "Peripheral", duration: "<2 h", emergency: "No" };
  assert.deepEqual(ariscat(none), { points: 0, level: "Low" });
  // Every level of every factor, one at a time, against the published points.
  const published: Record<string, Record<string, number>> = {
    age: { "51–80 years": 3, ">80 years": 16 },
    spo2: { "91–95%": 8, "≤90%": 24 },
    infection: { Yes: 17 },
    anemia: { Yes: 11 },
    incision: { "Upper abdominal": 15, Intrathoracic: 24 },
    duration: { "2–3 h": 16, ">3 h": 23 },
    emergency: { Yes: 8 },
  };
  for (const [k, levels] of Object.entries(published))
    for (const [level, pts] of Object.entries(levels))
      assert.equal(ariscat({ ...none, [k]: level })!.points, pts, `${k} ${level}`);
  // The maximum is 16 + 24 + 17 + 11 + 24 + 23 + 8 = 123.
  const max = Object.fromEntries(Object.entries(ARISCAT_POINTS).map(([k, t]) => [k, Object.entries(t).sort((a, b) => b[1] - a[1])[0][0]]));
  assert.equal(ariscat(max as never)!.points, 123);
  // Band edges: 24 low, 26 intermediate, 44 intermediate, 45 high.
  assert.deepEqual(ariscat({ ...none, spo2: "91–95%", duration: "2–3 h" }), { points: 24, level: "Low" });
  assert.deepEqual(ariscat({ ...none, incision: "Upper abdominal", anemia: "Yes" }), { points: 26, level: "Intermediate" });
  assert.deepEqual(ariscat({ ...none, spo2: "≤90%", infection: "Yes", age: "51–80 years" }), { points: 44, level: "Intermediate" });
  assert.deepEqual(ariscat({ ...none, age: "51–80 years", anemia: "Yes", duration: ">3 h", emergency: "Yes" }), { points: 45, level: "High" });
});

test("G-28: ARISCAT refuses to score with any factor unanswered or unknown", async () => {
  const { ariscat } = await import("../utils/riskScores");
  const none = { age: "≤50 years", spo2: "≥96%", infection: "No", anemia: "No", incision: "Peripheral", duration: "<2 h", emergency: "No" };
  assert.equal(ariscat({ ...none, emergency: undefined }), null);
  assert.equal(ariscat({ ...none, incision: "Laparoscopic" }), null);
});
