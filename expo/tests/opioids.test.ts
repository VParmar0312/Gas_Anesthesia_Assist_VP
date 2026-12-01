/**
 * G-34: opioid conversion (utils/opioids.ts; /tool/opioid-convert). Expected values are hand-computed from Barash 9e
 * Table 55-12 (10 mg IV morphine = 30 mg oral) and the CDC 2022 MME table, as written beside each case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  convertOpioid,
  formatRange,
  opioidByName,
  OPIOIDS,
} from "../utils/opioids";
import { calculateTool, toolDefinitions } from "../content/tools";
import { catalog } from "../content/catalog";

const o = (name: string) => {
  const e = opioidByName(name);
  assert.ok(e, name);
  return e;
};
const run = (v: Record<string, string>) =>
  Object.fromEntries(
    calculateTool(
      toolDefinitions.find((t) => t.id === "opioid-convert")!,
      v,
      false,
    ).map((r) => [r.label, r.value]),
  );

test("Barash Table 55-12 factors: 30 mg oral morphine ÷ the table dose", () => {
  assert.deepEqual(o("Morphine IV").ome, [3, 3]);
  assert.deepEqual(o("Morphine oral").ome, [1, 1]);
  assert.deepEqual(o("Hydromorphone IV").ome, [15, 20]); // 1.5–2 mg
  assert.deepEqual(o("Hydromorphone oral").ome, [3.75, 5]); // 6–8 mg
  assert.deepEqual(o("Fentanyl IV").ome, [0.3, 0.3]); // 100 mcg
  assert.deepEqual(o("Oxycodone oral").ome, [1.5, 1.5]); // 20 mg
  assert.deepEqual(o("Codeine oral").ome, [0.15, 0.15]); // 200 mg
  assert.deepEqual(o("Meperidine oral").ome, [0.1, 0.1]); // 300 mg
});

test("Barash oral factors agree with the CDC 2022 MME table", () => {
  // CDC: codeine 0.15, hydrocodone 1, hydromorphone 5, oxycodone 1.5, oxymorphone 3.
  const cdc: [string, number][] = [
    ["Codeine oral", 0.15],
    ["Hydrocodone oral", 1],
    ["Hydromorphone oral", 5],
    ["Oxycodone oral", 1.5],
    ["Oxymorphone oral", 3],
  ];
  for (const [name, f] of cdc) {
    const [lo, hi] = o(name).ome;
    assert.ok(
      lo - 1e-9 <= f && f <= hi + 1e-9,
      `${name}: ${f} not in ${lo}–${hi}`,
    );
  }
});

test("methadone and buprenorphine are not converted; the patch is a starting drug only", () => {
  assert.equal(opioidByName("Methadone oral"), undefined);
  assert.ok(!OPIOIDS.some((x) => /methadone|buprenorphine/i.test(x.name)));
  assert.throws(() =>
    convertOpioid(o("Morphine oral"), o("Fentanyl patch"), 60, 0),
  );
  const tool = toolDefinitions.find((t) => t.id === "opioid-convert")!;
  assert.ok(!tool.choices![1].values.includes("Fentanyl patch"));
  assert.ok(tool.choices![0].values.includes("Fentanyl patch"));
});

test("morphine 10 mg IV → oxycodone oral 20 mg; 10 mg after 50% reduction", () => {
  const r = convertOpioid(o("Morphine IV"), o("Oxycodone oral"), 10, 50);
  assert.deepEqual(r.ome, [30, 30]);
  assert.deepEqual(r.equianalgesic, [20, 20]);
  assert.deepEqual(r.reduced, [10, 10]);
});

test("ranges carry through: hydromorphone oral 8 mg = 30–40 mg oral morphine", () => {
  const r = convertOpioid(o("Hydromorphone oral"), o("Morphine oral"), 8, 0);
  assert.deepEqual(r.equianalgesic, [30, 40]);
  assert.equal(formatRange(r.equianalgesic, "mg"), "30–40 mg");
});

test("fentanyl patch 25 mcg/h = 60 MME/day → hydromorphone oral 12–16 mg/day, 6–8 after 50%", () => {
  // 25 × 2.4 = 60; 60 ÷ 5 = 12, 60 ÷ 3.75 = 16.
  const r = convertOpioid(o("Fentanyl patch"), o("Hydromorphone oral"), 25, 50);
  assert.deepEqual(r.ome, [60, 60]);
  assert.deepEqual(r.equianalgesic, [12, 16]);
  assert.deepEqual(r.reduced, [6, 8]);
});

test("hydromorphone IV 1 mg → morphine IV 5–6.7 mg (15–20 mg oral ÷ 3)", () => {
  const r = convertOpioid(o("Hydromorphone IV"), o("Morphine IV"), 1, 0);
  assert.equal(formatRange(r.equianalgesic, "mg"), "5–6.7 mg");
});

test("tramadol 300 mg/day = 60 MME (CDC 0.2)", () => {
  const r = convertOpioid(o("Tramadol oral"), o("Morphine oral"), 300, 0);
  assert.deepEqual(r.equianalgesic, [60, 60]);
});

test("reduction must be 0 to below 100%; dose above 0", () => {
  assert.throws(() =>
    convertOpioid(o("Morphine IV"), o("Morphine oral"), 10, 100),
  );
  assert.throws(() =>
    convertOpioid(o("Morphine IV"), o("Morphine oral"), 0, 25),
  );
});

test("tool: labels, units and the per-day suffix for the patch", () => {
  const a = run({
    from: "Morphine IV",
    to: "Oxycodone oral",
    dose: "10",
    reduction: "50",
  });
  assert.equal(a["Oral morphine equivalent"], "30 mg");
  assert.equal(a["Oxycodone oral, calculated equianalgesic"], "20 mg");
  assert.equal(a["Oxycodone oral after 50% reduction"], "10 mg");
  const b = run({
    from: "Fentanyl patch",
    to: "Fentanyl IV",
    dose: "25",
    reduction: "0",
  });
  assert.equal(b["Oral morphine equivalent"], "60 mg per day");
  assert.equal(b["Fentanyl IV, calculated equianalgesic"], "200 mcg per day");
  assert.throws(() =>
    run({
      from: "Morphine IV",
      to: "Oxycodone oral",
      dose: "10",
      reduction: "",
    }),
  );
});

test("catalog: the tool is listed and the opioid topic points to it", () => {
  assert.ok(catalog.some((e) => e.id === "opioid-convert"));
  const topic = catalog.find((e) => e.id === "opioid-equivalence")!;
  assert.ok(topic.related.includes("opioid-convert"));
  assert.doesNotMatch(JSON.stringify(topic), /planned/);
});
