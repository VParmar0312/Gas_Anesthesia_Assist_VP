/**
 * G-33: the v1 pediatric outputs (kept unchanged, D-12, D-30) checked against Morgan & Mikhail 7e ch 42: the tube
 * formula in the text, Table 42–6 (airway equipment) and Table 42–3 (drug dosages). Differences are documented, not
 * changed; they are on the TestFlight review list for a pediatric anesthesiologist.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pediatricV1 } from "../utils/pediatricV1";

const num = (s: string) => Number.parseFloat(s);
const within = (v: number, lo: number, hi: number, what: string) =>
  assert.ok(
    v >= lo - 1e-9 && v <= hi + 1e-9,
    `${what}: ${v} not in ${lo}–${hi}`,
  );

test("uncuffed tube = 4 + age/4 (M&M 7e ch 42 text); a 4-year-old gets 5 mm", () => {
  assert.equal(num(pediatricV1(4, 16).ettUncuffed), 5);
});

test("tube depth at the lips falls in the Table 42–6 band for each age group", () => {
  within(num(pediatricV1(2, 12).ettDepth), 12, 14, "toddler 1–3 y");
  within(num(pediatricV1(5, 18).ettDepth), 14, 16, "small child 3–8 y");
  within(num(pediatricV1(10, 32).ettDepth), 16, 18, "large child 8–12 y");
  within(num(pediatricV1(10, 32).ettCuffed), 5.5, 6, "large child cuffed tube");
});

test("per-kg doses fall within the Table 42–3 ranges", () => {
  const w = 20;
  const r = pediatricV1(6, w);
  within(num(r.propofol) / w, 2, 3, "propofol induction mg/kg");
  within(num(r.ketamine) / w, 1, 2, "ketamine IV induction mg/kg");
  within(
    num(r.fentanyl) / w,
    1,
    5,
    "fentanyl mcg/kg (pain relief 1–2; adjunct 1–5)",
  );
  within(num(r.rocuronium) / w, 0.6, 1.2, "rocuronium intubation mg/kg");
  within(num(r.morphine) / w, 0.025, 0.1, "morphine IV mg/kg");
  within(num(r.atropine) / w, 0.01, 0.02, "atropine IV mg/kg");
  within(num(r.epiACLS) / w, 0.01, 0.01, "epinephrine IV bolus 10 mcg/kg");
  within(num(r.succinylcholine) / w, 1, 2, "succinylcholine IV mg/kg");
  // Table 42–3: atropine minimum dose 0.1 mg.
  assert.ok(num(pediatricV1(0.5, 3).atropine) >= 0.1);
});

test("documented differences from Table 42–6 (v1 unchanged; on the TestFlight review list)", () => {
  // Infant (4–10 kg): Table 42–6 lists LMA 1; v1 gives 1.5 for 5–9 kg.
  assert.equal(pediatricV1(0.5, 7).lmaSize, "1.5");
  // Toddler (1–3 y): Table 42–6 lists blade 1.5; v1 gives Miller 1.
  assert.equal(pediatricV1(2, 12).bladeRec, "Miller 1");
});
