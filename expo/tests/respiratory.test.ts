/** G-13 to G-15: fixtures hand-checked against the textbooks' own worked figures. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  alveolarO2,
  deadSpaceFraction,
  o2Content,
  o2Delivery,
  shuntFraction,
} from "../utils/respiratory";

const close = (a: number, b: number, tol = 0.01) =>
  assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);
const MM = "Morgan & Mikhail 7e (1.31; 0.003)" as const;

test("alveolar gas: M&M 7e ch 23 worked example and the room-air figure", () => {
  // M&M: PAO2 = ([760 − 47] × 0.4) − 42 = 243 mm Hg (the example divides by an RQ of 1).
  close(alveolarO2(760, 0.4, 42, 1), 243.2);
  // M&M: humidified inspired O2 at sea level = (760 − 47) × 0.21 ≈ 150 mm Hg; with PaCO2 40 and RQ 0.8: 149.73 − 50.
  close(alveolarO2(760, 0.21, 40, 0.8), 99.73);
  assert.throws(() => alveolarO2(760, 0.1, 40, 0.8));
});

test("O2 content and shunt: M&M 7e ch 23 venous admixture example (Hb 15, FiO2 0.4)", () => {
  const cc = o2Content(15, 1, 243, MM);
  const ca = o2Content(15, 0.93, 69, MM);
  const cv = o2Content(15, 0.75, 40, MM);
  close(cc, 20.4, 0.05); // book: 20.4 mL/dL
  close(ca, 18.5, 0.05); // book: 18.5 mL/dL
  close(cv, 14.8, 0.1); // book: 14.8 mL/dL
  close(shuntFraction(cc, ca, cv), 0.34, 0.005); // book: 34%
});

test("Barash 9e constants and delivery: CaO2 20 mL/dL × 5 L/min = 1,000 mL/min (Appendix 1 normal value)", () => {
  close(
    o2Content(15, 0.98, 100, "Barash 9e (1.34; 0.0031)"),
    15 * 1.34 * 0.98 + 0.31,
  );
  assert.equal(o2Delivery(20, 5), 1000);
});

test("Bohr dead space: normally about a third (M&M 7e ch 23; Barash 9e Appendix 1: 0.33)", () => {
  close(deadSpaceFraction(40, 27), 0.325);
  assert.throws(() => deadSpaceFraction(40, 45));
  assert.throws(() => shuntFraction(18, 20, 14));
});
