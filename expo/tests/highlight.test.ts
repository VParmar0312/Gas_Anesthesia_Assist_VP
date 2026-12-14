/** M-10, W-14: doses and numbers with units are found whole, so the screen can show them as chips. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { highlightParts } from "../utils/highlight";

const strong = (t: string) =>
  highlightParts(t)
    .filter((p) => p.strong)
    .map((p) => p.text);

test("highlightParts keeps every character and marks doses with their units", () => {
  const t =
    "Flow 1.2–3 L/min/m², MAP 50–60 mm Hg; CPAP 10–20 cm H₂O; osmolality 300–315 mOsm/L; 5–10 J; epinephrine 25–150 ng/kg/min.";
  assert.equal(
    highlightParts(t)
      .map((p) => p.text)
      .join(""),
    t,
  );
  assert.deepEqual(strong(t), [
    "1.2–3 L/min/m²",
    "50–60 mm Hg",
    "10–20 cm H₂O",
    "300–315 mOsm/L",
    "5–10 J",
    "25–150 ng/kg/min",
  ]);
});

test("highlightParts leaves numbers without units and words that start like units alone", () => {
  assert.deepEqual(
    strong("Leads II and V5; ASA 3; 2 Jaffe sections; 4 Gauss"),
    [],
  );
  assert.deepEqual(strong("propofol 0.5–1.5 mg/kg then 25–100 mcg/kg/min"), [
    "0.5–1.5 mg/kg",
    "25–100 mcg/kg/min",
  ]);
});

test("concentrations keep their per-volume unit", () => {
  assert.deepEqual(
    strong(
      "fentanyl 1.5–3 mcg/mL or sufentanil 0.2–0.4 µg/mL; K 3.5–5 mEq/L; glucose 80–100 mg/dL; HR up 20–30 beats/min",
    ),
    [
      "1.5–3 mcg/mL",
      "0.2–0.4 µg/mL",
      "3.5–5 mEq/L",
      "80–100 mg/dL",
      "20–30 beats/min",
    ],
  );
});

test("S-008 rule 3: durations, angles, French sizes and lengths are marked with their unit", () => {
  assert.deepEqual(
    strong("Restart 6 hours after catheter removal; hold 3 days; head up 30° tilt; 38.5 °F; 14 Fr catheter; 2 years; over 5 minutes; 1 inch"),
    ["6 hours", "3 days", "30°", "38.5 °F", "14 Fr", "2 years", "5 minutes", "1 inch"],
  );
  // Still nothing for bare numbers, ratios, lead names or list numbers.
  assert.deepEqual(strong("MEN 1; Blade 1.5; 1:200,000; T4–T6; Plans A–D; 2. Holding area"), []);
});
