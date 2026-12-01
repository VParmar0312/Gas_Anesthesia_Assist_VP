/**
 * G-40: neuraxial dose contents and labor epidural pump totals (utils/neuraxial.ts; /tool/neuraxial-dose,
 * /tool/labor-epidural; library topic ob-neuraxial). Expected values are hand-computed from the formula beside each.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  doseContents,
  epinephrineMcgPerMl,
  laborPumpHourly,
} from "../utils/neuraxial";
import { calculateTool, toolDefinitions } from "../content/tools";
import { catalog } from "../content/catalog";

const run = (id: string, v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === id)!,
      v,
      false,
    ).map((r) => [r.label, r.value]),
  );

test("epinephrine ratio to mcg/mL: 1:200,000 = 5, 1:400,000 = 2.5", () => {
  assert.equal(epinephrineMcgPerMl("1:200,000"), 5);
  assert.equal(epinephrineMcgPerMl("1:400,000"), 2.5);
  assert.equal(epinephrineMcgPerMl("none"), 0);
});

test("test dose: lidocaine 1.5% with epinephrine 1:200,000, 3 mL = 45 mg and 15 mcg", () => {
  assert.deepEqual(doseContents(1.5, 3, "1:200,000"), {
    localMg: 45,
    epinephrineMcg: 15,
    opioidMcg: 0,
  });
  // Labor loading: bupivacaine 0.125% 10 mL with fentanyl 5 mcg/mL = 12.5 mg and 50 mcg.
  assert.deepEqual(doseContents(0.125, 10, "none", 5), {
    localMg: 12.5,
    epinephrineMcg: 0,
    opioidMcg: 50,
  });
  assert.throws(() => doseContents(1, 0), /Volume/);
});

test("labor pump: basal, PIEB and PCEA add up per hour", () => {
  // 0.0625% bupivacaine + fentanyl 2 mcg/mL; basal 0; PIEB 10 mL every 60 min; 2 PCEA boluses of 5 mL.
  // 10 + 10 = 20 mL/h; 0.625 mg/mL × 20 = 12.5 mg/h; 2 × 20 = 40 mcg/h.
  const r = laborPumpHourly({
    percent: 0.0625,
    opioidMcgPerMl: 2,
    basalMlH: 0,
    piebMl: 10,
    piebIntervalMin: 60,
    pceaMl: 5,
    pceaPerHour: 2,
  });
  assert.equal(r.volumeMlH, 20);
  assert.equal(r.localMgH, 12.5);
  assert.equal(r.opioidMcgH, 40);
  // Continuous 10 mL/h of 0.1% bupivacaine: 10 mg/h.
  assert.equal(
    laborPumpHourly({ percent: 0.1, opioidMcgPerMl: 0, basalMlH: 10 }).localMgH,
    10,
  );
  // PIEB 5 mL every 30 min = 10 mL/h.
  assert.equal(
    laborPumpHourly({
      percent: 0.1,
      opioidMcgPerMl: 0,
      basalMlH: 0,
      piebMl: 5,
      piebIntervalMin: 30,
    }).piebMlH,
    10,
  );
  assert.throws(
    () =>
      laborPumpHourly({
        percent: 0.1,
        opioidMcgPerMl: 0,
        basalMlH: 0,
        piebMl: 5,
      }),
    /PIEB/,
  );
  assert.throws(
    () => laborPumpHourly({ percent: 0.1, opioidMcgPerMl: 0, basalMlH: 0 }),
    /basal rate/,
  );
});

test("tools: results, references and optional fields", () => {
  const dose = run("neuraxial-dose", {
    percent: "1.5",
    volume: "3",
    epi: "1:200,000",
  });
  assert.equal(dose["Local anesthetic"], "45 mg");
  assert.equal(dose["Epinephrine"], "15 mcg");
  assert.equal(dose["Opioid"], undefined);
  const pump = run("labor-epidural", {
    agent: "bupivacaine",
    percent: "0.1",
    opioid: "2",
    basal: "10",
    piebMl: "5",
    piebMin: "60",
  });
  assert.equal(pump["Volume per hour"], "15 mL/h");
  assert.equal(pump["bupivacaine per hour"], "15 mg/h");
  assert.equal(pump["Opioid per hour"], "30 mcg/h");
  assert.match(
    pump["Examples (Chestnut 6e Tables 23.5–23.7)"],
    /0\.05–0\.125%/,
  );
});

test("library topic ob-neuraxial cites Chestnut and M&M and links the tools", () => {
  const topic = catalog.find((e) => e.id === "ob-neuraxial")!;
  assert.deepEqual(topic.sources, [
    "chestnut6-ch23",
    "chestnut6-ch26",
    "mm7-ch45",
  ]);
  assert.ok(
    topic.related.includes("labor-epidural") &&
      topic.related.includes("neuraxial-dose"),
  );
  // The height finding that replaced a "spinal dose by height" calculator (ledger G-40).
  assert.match(topic.learn[0].body, /did not change the block's spread/);
});
