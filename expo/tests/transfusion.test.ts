/**
 * G-39: massive transfusion tally (utils/transfusion.ts; /tool/mtp-tally; library topic massive-transfusion).
 * Thresholds: plasma:RBC 1:2 (Barash 9e ch 17, ABC guideline); 10 red cell units (Barash 9e); 1 unit per 5 min
 * (M&M 7e ch 51). Expected values hand-computed beside each case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ratioLabel, transfusionTally } from "../utils/transfusion";
import { calculateTool, toolDefinitions } from "../content/tools";
import { catalog } from "../content/catalog";

const run = (v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === "mtp-tally")!,
      v,
      false,
    ).map((r) => [r.label, r.value]),
  );

test("ratio: 6 RBC and 4 plasma = 1 : 1.5, at or above 1:2", () => {
  const r = transfusionTally({ rbc: 6, plasma: 4 });
  assert.equal(ratioLabel(r.plasmaPerRbc!), "1 : 1.5");
  assert.equal(r.ratioMet, true);
});

test("ratio: 10 RBC and 4 plasma = 1 : 2.5, below 1:2; 10 units reached", () => {
  const r = transfusionTally({ rbc: 10, plasma: 4 });
  assert.equal(ratioLabel(r.plasmaPerRbc!), "1 : 2.5");
  assert.equal(r.ratioMet, false);
  assert.equal(r.tenUnits, true);
});

test("ratio: exactly 1:2 counts as met; no red cells gives no ratio", () => {
  assert.equal(transfusionTally({ rbc: 8, plasma: 4 }).ratioMet, true);
  assert.equal(transfusionTally({ rbc: 0, plasma: 2 }).plasmaPerRbc, undefined);
  assert.equal(ratioLabel(0), "no plasma");
});

test("rate: 20 units in 1 h = 1.67 per 5 min, above 1; 10 units in 1 h = 0.83", () => {
  // (12 + 8) ÷ 12 = 1.666…; (6 + 4) ÷ 12 = 0.833…
  const fast = transfusionTally({ rbc: 12, plasma: 8, hours: 1 });
  assert.equal(Math.round(fast.per5min! * 100) / 100, 1.67);
  assert.equal(fast.fastCitrate, true);
  assert.equal(
    transfusionTally({ rbc: 6, plasma: 4, hours: 1 }).fastCitrate,
    false,
  );
});

test("tool: rate line only when hours are entered", () => {
  const a = run({ rbc: "10", plasma: "4", hours: "" });
  assert.equal(a["Plasma : RBC"], "1 : 2.5 (below 1 : 2)");
  assert.equal(a.Rate, undefined);
  const b = run({ rbc: "12", plasma: "8", hours: "1" });
  assert.equal(b.Rate, "1.67 units per 5 min (above 1 per 5 min)");
});

test("catalog: tool and topic listed; topic says ranges are device-specific", () => {
  assert.ok(catalog.some((e) => e.id === "mtp-tally"));
  const topic = catalog.find((e) => e.id === "massive-transfusion")!;
  assert.match(JSON.stringify(topic), /depend on the device and activator/);
});
