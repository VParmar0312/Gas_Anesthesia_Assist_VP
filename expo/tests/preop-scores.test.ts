/**
 * G-29 DASI and G-28b PERISCOPE (utils/riskScores.ts; /tool/dasi, /tool/periscope). Weights and points from Miller's
 * Basics 8e Tables 13.4 and 13.10; METs bands from Barash 9e Table 23-8. Expected values are hand-added.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dasi, DASI_ITEMS, periscope } from "../utils/riskScores";
import { calculateTool, toolDefinitions } from "../content/tools";

const run = (id: string, v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === id)!,
      v,
      false,
    ).map((r) => [r.label, r.value]),
  );
const all = (yes: boolean) => DASI_ITEMS.map(() => yes);

test("DASI: weights sum to 58.2; none is 0; unanswered is refused", () => {
  assert.equal(dasi(all(true))!.score, 58.2);
  assert.equal(dasi(all(false))!.score, 0);
  assert.equal(dasi([...all(true).slice(0, 11), null]), null);
});

test("DASI: self-care, walking indoors and a block, light housework = 9.95, below 4 METs", () => {
  // 2.75 + 1.75 + 2.75 + 2.70 = 9.95
  const a = all(false);
  [0, 1, 2, 5].forEach((i) => (a[i] = true));
  const r = dasi(a)!;
  assert.equal(r.score, 9.95);
  assert.equal(r.mets, "below 4 METs");
  assert.equal(r.above34, false);
});

test("DASI: everything but running and strenuous sports = 42.7, at least 4 METs, above 34", () => {
  // 58.2 − 8.0 − 7.5 = 42.7
  const a = all(true);
  a[4] = false;
  a[11] = false;
  const r = dasi(a)!;
  assert.equal(r.score, 42.7);
  assert.equal(r.mets, "at least 4 METs");
  assert.equal(r.above34, true);
});

test("DASI: nine moderate items = 34.7 (above 34); strenuous sports alone give more than 10 METs", () => {
  // 2.75 + 1.75 + 2.75 + 5.5 + 2.7 + 3.5 + 4.5 + 5.25 + 6.0 = 34.7
  const a = all(false);
  [0, 1, 2, 3, 5, 6, 8, 9, 10].forEach((i) => (a[i] = true));
  assert.equal(dasi(a)!.score, 34.7);
  const s = all(false);
  s[11] = true;
  assert.equal(dasi(s)!.mets, "more than 10 METs");
});

test("DASI tool: every question must be answered", () => {
  const v = Object.fromEntries(DASI_ITEMS.map((_, i) => [`q${i + 1}`, "Yes"]));
  assert.equal(run("dasi", v)["DASI score"], "58.2 of 58.2");
  delete v.q7;
  assert.throws(() => run("dasi", v));
});

const base = {
  spo2: "≥96%",
  symptoms: "No",
  chf: "None",
  liver: "No",
  emergency: "No",
  incision: "Peripheral",
  duration: "≤2 h",
};

test("PERISCOPE: 0 points low; band edges at 12 and 23", () => {
  assert.deepEqual(periscope(base), {
    points: 0,
    level: "Low",
    incidence: "1.1% (95% CI 0.7–1.5)",
  });
  // 7 (SpO2 91–95) + 5 (>2–3 h) = 12 → intermediate
  assert.equal(
    periscope({ ...base, spo2: "91–95%", duration: ">2–3 h" })!.level,
    "Intermediate",
  );
  // 7 (SpO2 91–95%) + 3 (closed intrathoracic or upper abdominal) = 10 → still low
  assert.equal(
    periscope({
      ...base,
      spo2: "91–95%",
      incision: "Closed intrathoracic or upper abdominal",
    })!.points,
    10,
  );
  // 12 (emergency) + 10 (>3 h) = 22 → intermediate; + 3 (NYHA I) = 25 → high
  assert.equal(
    periscope({ ...base, emergency: "Yes", duration: ">3 h" })!.level,
    "Intermediate",
  );
  assert.equal(
    periscope({ ...base, emergency: "Yes", duration: ">3 h", chf: "NYHA I" })!
      .level,
    "High",
  );
});

test("PERISCOPE: maximum is 10+10+8+7+12+12+10 = 69; unanswered refused", () => {
  assert.equal(
    periscope({
      spo2: "≤90%",
      symptoms: "Yes",
      chf: "NYHA ≥II",
      liver: "Yes",
      emergency: "Yes",
      incision: "Open intrathoracic",
      duration: ">3 h",
    })!.points,
    69,
  );
  assert.equal(periscope({ ...base, chf: undefined }), null);
  assert.throws(() => run("periscope", { ...base, liver: "" }));
  assert.equal(run("periscope", base)["Points"], "0");
});
