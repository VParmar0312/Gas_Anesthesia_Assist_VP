/**
 * G-20: corrected sodium and calcium (Morgan & Mikhail 7e). The book gives the rate of change but not a reference
 * value, so the reference glucose and albumin are entered by the user (their laboratory's normal), never assumed.
 */
import { InputError } from "./calculations";

const check = (v: number, name: string, min: number, max: number) => {
  if (!Number.isFinite(v) || v < min || v > max)
    throw new InputError(`${name}: enter ${min}–${max}.`);
};

/** M&M 7e ch 35: each 100 mg/dL rise in glucose lowers plasma sodium by about 1.6 mEq/L. */
export function correctedSodium(
  naMeq: number,
  glucose: number,
  referenceGlucose: number,
) {
  check(naMeq, "Sodium", 80, 200);
  check(glucose, "Glucose", 10, 3000);
  check(referenceGlucose, "Reference glucose", 50, 200);
  return naMeq + (1.6 * (glucose - referenceGlucose)) / 100;
}

/**
 * M&M 7e ch 49: total calcium rises or falls about 0.8–1.0 mg/dL for each 1 g/dL rise or fall in albumin. Returns the
 * corrected total calcium at both ends of that range.
 */
export function correctedCalcium(
  caMgDl: number,
  albumin: number,
  referenceAlbumin: number,
) {
  check(caMgDl, "Total calcium", 1, 20);
  check(albumin, "Albumin", 0.5, 7);
  check(referenceAlbumin, "Reference albumin", 2, 6);
  const gap = referenceAlbumin - albumin;
  return { low: caMgDl + 0.8 * gap, high: caMgDl + 1.0 * gap };
}

/** G-37: M&M 7e ch 31: CrCl (mL/min) = (140 − age) × lean body weight (kg) / (72 × plasma creatinine mg/dL), × 0.85 for women. */
export function cockcroftGault(
  age: number,
  leanKg: number,
  creatinine: number,
  female: boolean,
) {
  check(age, "Age", 18, 110);
  check(leanKg, "Lean body weight", 20, 200);
  check(creatinine, "Plasma creatinine", 0.1, 20);
  return (((140 - age) * leanKg) / (72 * creatinine)) * (female ? 0.85 : 1);
}
