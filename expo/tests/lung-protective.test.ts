/**
 * G-16: tidal volume by predicted body weight and driving pressure (/tool/lung-protective). PBW is the ARDS Network
 * formula (NEJM 2000); ΔP = plateau − PEEP = VT / Crs (Amato et al., NEJM 2015). Expected values are hand-computed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  drivingPressure,
  staticCompliance,
  tidalVolumeForPbw,
} from "../utils/respiratory";
import { calculateTool, toolDefinitions } from "../content/tools";

const tool = toolDefinitions.find((t) => t.id === "lung-protective")!;
const run = (v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(tool, v, false).map((r) => [r.label, r.value]),
  );

test("pure functions: VT = PBW × mL/kg; ΔP = plateau − PEEP; Crs = VT / ΔP", () => {
  assert.equal(tidalVolumeForPbw(70, 6), 420);
  assert.equal(drivingPressure(25, 10), 15);
  assert.equal(staticCompliance(450, 15), 30);
  assert.throws(() => drivingPressure(10, 10), /above PEEP/);
  assert.throws(() => drivingPressure(20, -1), /negative/);
  assert.throws(() => tidalVolumeForPbw(70, 0), /mL\/kg/);
});

test("tool: man 175 cm at 6 mL/kg PBW", () => {
  // PBW 50 + 0.91 × (175 − 152.4) = 70.566 kg; 6 × 70.566 = 423.4 → 423 mL; 8 × = 564.5 → 565 mL.
  const r = run({ sex: "male", height: "175", mlkg: "6" });
  assert.equal(r["Predicted body weight"], "70.6 kg");
  assert.equal(r["Tidal volume at 6 mL/kg PBW"], "423 mL");
  assert.equal(r["For reference: 6 and 8 mL/kg PBW"], "423 mL and 565 mL");
  assert.equal(r["Driving pressure (plateau − PEEP)"], undefined); // no pressures entered
});

test("tool: woman 160 cm, driving pressure and compliance", () => {
  // PBW 45.5 + 0.91 × 7.6 = 52.416 kg; 6 × = 314.5 → 314 mL. ΔP 25 − 10 = 15; Crs 314.496 / 15 = 20.97 → 21.0.
  const r = run({
    sex: "female",
    height: "160",
    mlkg: "6",
    plateau: "25",
    peep: "10",
  });
  assert.equal(r["Predicted body weight"], "52.4 kg");
  assert.equal(r["Tidal volume at 6 mL/kg PBW"], "314 mL");
  assert.equal(r["Driving pressure (plateau − PEEP)"], "15 cm H₂O");
  assert.equal(r["Static compliance (computed VT ÷ ΔP)"], "21 mL/cm H₂O");
  // With the delivered VT entered, compliance uses it: 450 / 15 = 30.
  const d = run({
    sex: "female",
    height: "160",
    mlkg: "6",
    plateau: "25",
    peep: "10",
    vt: "450",
  });
  assert.equal(d["Static compliance (delivered VT ÷ ΔP)"], "30 mL/cm H₂O");
});

test("tool: PEEP 0 is accepted; one pressure alone or a short height is refused", () => {
  assert.equal(
    run({ sex: "male", height: "175", mlkg: "6", plateau: "20", peep: "0" })[
      "Driving pressure (plateau − PEEP)"
    ],
    "20 cm H₂O",
  );
  assert.throws(
    () => run({ sex: "male", height: "175", mlkg: "6", plateau: "25" }),
    /both plateau pressure and PEEP/,
  );
  assert.throws(() => run({ sex: "male", height: "150", mlkg: "6" }), /152\.4/);
});
