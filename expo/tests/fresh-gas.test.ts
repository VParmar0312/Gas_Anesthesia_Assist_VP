/**
 * G-30: fresh gas flow and carbon footprint (utils/freshGas.ts; /tool/fresh-gas). Expected values are the printed
 * cells of Miller's Basics 8e Table 49.2 or hand-computed from them as written beside each case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AGENT_TABLE,
  Agent,
  flowBand,
  footprint,
  maintenanceO2,
  milesPerHour,
} from "../utils/freshGas";
import { calculateTool, toolDefinitions } from "../content/tools";

const run = (v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === "fresh-gas")!,
      v,
      false,
    ).map((r) => [r.label, r.value]),
  );

test("every printed cell of Table 49.2 is returned exactly", () => {
  const flows = [0.5, 1, 2, 5];
  for (const agent of Object.keys(AGENT_TABLE) as Agent[])
    AGENT_TABLE[agent].miles.forEach((m, i) => {
      if (m !== null)
        assert.equal(milesPerHour(agent, flows[i]), m, `${agent} ${flows[i]}`);
    });
});

test("footnote example: desflurane 1 L/min for 1 h = 190 miles = 76 kg CO2e", () => {
  const r = footprint("Desflurane", 1, 1);
  assert.equal(r.miles, 190);
  assert.equal(Math.round(r.kgCo2e * 10) / 10, 76);
});

test("between printed flows: desflurane 1.5 L/min = (190 + 378) / 2 = 284 miles/h", () => {
  assert.equal(milesPerHour("Desflurane", 1.5), 284);
});

test("outside printed flows: in proportion to flow from the nearest cell", () => {
  // isoflurane 0.25 L/min = 4 × 0.25 / 0.5 = 2; nitrous oxide 10 L/min = 282 × 10 / 5 = 564
  assert.equal(milesPerHour("Isoflurane", 0.25), 2);
  assert.equal(milesPerHour("Nitrous oxide", 10), 564);
  // sevoflurane has no 0.5 L/min cell: 0.5 L/min = 4 × 0.5 / 1 = 2
  assert.equal(milesPerHour("Sevoflurane", 0.5), 2);
});

test("flow bands and maintenance O2 (Box 49.1)", () => {
  assert.equal(flowBand(0.3), "minimal flow (< 0.5 L/min)");
  assert.equal(flowBand(0.7), "low flow (< 1 L/min)");
  assert.equal(flowBand(1), "1 L/min or more");
  // 70 kg: 350 + 100 = 450; + 200 = 650
  assert.deepEqual(maintenanceO2(70), { returned: 450, notReturned: 650 });
});

test("tool: desflurane 2 L/min for 3 h = 1134 miles, 454 kg; sevoflurane comparison 12 miles", () => {
  // 378 × 3 = 1134 miles; × 0.4 = 453.6 → 454 kg; sevoflurane 1 L/min × 3 h = 12 miles, 4.8 kg
  const r = run({ agent: "Desflurane", fgf: "2", hours: "3", weight: "" });
  assert.equal(r["Driving equivalent"], "1134 miles");
  assert.equal(r["CO₂ equivalent"], "454 kg");
  assert.equal(
    r["Same time, sevoflurane at 1 L/min"],
    "12 miles (4.8 kg CO₂e)",
  );
  assert.equal(r["Starting maintenance O₂ flow"], undefined);
  const w = run({ agent: "Sevoflurane", fgf: "1", hours: "1", weight: "70" });
  assert.match(w["Starting maintenance O₂ flow"], /^450 mL\/min \(650/);
});
