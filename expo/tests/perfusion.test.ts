/** G-17, G-18: hand-checked fixtures for the hemodynamic and perfusion tools. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { cerebralPerfusion, coronaryPerfusion } from "../utils/perfusion";
import { toolDefinitions, calculateTool } from "../content/tools";

test("CPP uses ICP, or CVP when it is higher (M&M 7e ch 26)", () => {
  assert.deepEqual(cerebralPerfusion(90, 10, 5), { cpp: 80, uses: "ICP" });
  assert.deepEqual(cerebralPerfusion(90, 8, 15), { cpp: 75, uses: "CVP" });
  assert.throws(() => cerebralPerfusion(90, -1, 5));
});

test("left coronary perfusion pressure = diastolic − LVEDP (M&M 7e ch 20)", () => {
  assert.equal(coronaryPerfusion(70, 12), 58);
});

test("hemodynamic tool: SBP 120, DBP 80, CVP 5, CO 5, BSA 2, mPAP 15, PAWP 8 (hand-calculated)", () => {
  const tool = toolDefinitions.find((t) => t.id === "hemodynamics")!;
  const out = Object.fromEntries(
    calculateTool(
      tool,
      {
        sbp: "120",
        dbp: "80",
        cvp: "5",
        co: "5",
        bsa: "2",
        mpap: "15",
        pawp: "8",
      },
      false,
    ).map((r) => [r.label, r.value]),
  );
  // MAP (120 + 160)/3 = 93.33; CI 5/2 = 2.5; SVR 80 × 88.33/5 = 1413.3; PVR 80 × 7/5 = 112.
  assert.match(out["Estimated MAP"], /^93\.333/);
  assert.equal(out["Cardiac index"], "2.5 L/min/m²");
  assert.match(out.SVR, /^1413\.33/);
  assert.equal(out.PVR, "112 dyn·s/cm⁵");
});
