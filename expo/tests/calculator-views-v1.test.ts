import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  bloodViewV1,
  fluidsView,
  dripViews,
  localAdoptedV1,
  macViews,
} from "../content/calculatorViewsV1";
import { localAnesthetics } from "../content/appstore/drugs.v1";
import { VASOACTIVE_DRUGS } from "../content/appstore/calculators.v1";
import { sources } from "../content/sources";
import { bloodV1, fluidsV1 } from "../utils/calculatorsV1";

// V-D52d (D-52, TESTFLIGHT-REVIEW 120): textbook views beside the v1 Calculators tabs; v1 numbers unchanged (D-12).

test("V-D52d local: lower of the M&M mg/kg limit and the Barash cap", () => {
  const lido70 = localAdoptedV1("Lidocaine", true, 70);
  assert.ok(lido70);
  assert.match(
    lido70.body,
    /At 70 kg: 490 mg \(7 mg\/kg, cap 500 mg; set by the mg\/kg limit\)/,
  );
  const lido100 = localAdoptedV1("Lidocaine", true, 100);
  assert.match(
    lido100!.body,
    /At 100 kg: 500 mg \(7 mg\/kg, cap 500 mg; set by the mg cap\)/,
  );
  const bupi = localAdoptedV1("Bupivacaine", false, 70);
  assert.match(
    bupi!.body,
    /175 mg \(3 mg\/kg, cap 175 mg; set by the mg cap\)/,
  );
  const ropi = localAdoptedV1("Ropivacaine", true, 70);
  assert.match(ropi!.body, /200 mg for infiltration or epidural/);
  assert.match(
    ropi!.body,
    /210 mg for a peripheral nerve block \(3 mg\/kg, cap 250 mg; set by the mg\/kg limit\)/,
  );
  const chloro = localAdoptedV1("Chloroprocaine", true, 90);
  assert.match(
    chloro!.body,
    /1000 mg \(12 mg\/kg, cap 1000 mg; set by the mg cap\)/,
  );
});

test("V-D52d local: no adopted view for agents the textbook tables here do not cover", () => {
  assert.equal(localAdoptedV1("Tetracaine", false, 70), null);
  assert.equal(localAdoptedV1("Prilocaine", true, 70), null);
  assert.equal(localAdoptedV1("Lidocaine", false, 0), null);
  const covered = localAnesthetics
    .map((la) => la.name)
    .filter((n) => localAdoptedV1(n, false, 70) !== null);
  assert.deepEqual(covered, [
    "Lidocaine",
    "Bupivacaine",
    "Ropivacaine",
    "Mepivacaine",
    "Chloroprocaine",
  ]);
});

test("V-D52d: the v1 values the views sit beside are unchanged", () => {
  const ropi = localAnesthetics.find((l) => l.name === "Ropivacaine")!;
  assert.deepEqual([ropi.maxDoseWithout, ropi.maxDoseWith], [3, 3.5]);
  const ne = VASOACTIVE_DRUGS.find((d) => d.name === "Norepinephrine")!;
  assert.deepEqual([ne.minDose, ne.maxDose], [0.01, 0.5]);
  const ntg = VASOACTIVE_DRUGS.find((d) => d.name === "Nitroglycerin")!;
  // V-D52d (Corrections, run 144): the printed typical range now matches M&M 7e ch 15; the slider was already 0.1–5.
  assert.equal(ntg.range, "0.5–5");
  assert.deepEqual([ntg.minDose, ntg.maxDose], [0.1, 5]);
});

test("V-D52d: drip views key real v1 presets; every view cites registered sources", () => {
  for (const name of Object.keys(dripViews)) {
    assert.ok(
      VASOACTIVE_DRUGS.some((d) => d.name === name),
      name,
    );
  }
  const views = [
    ...macViews,
    ...Object.values(dripViews),
    localAdoptedV1("Mepivacaine", true, 70)!,
  ];
  for (const v of views) {
    assert.ok(v.sources.length > 0, v.title);
    for (const id of v.sources) assert.ok(sources[id], `${v.title}: ${id}`);
  }
});

test("V-D52d: user-facing text names no internal rows, decisions or review questions", () => {
  const views = [
    ...macViews,
    ...Object.values(dripViews),
    localAdoptedV1("Lidocaine", false, 70)!,
  ];
  for (const v of views) {
    const text = `${v.title} ${v.body}`;
    assert.doesNotMatch(
      text,
      /\b[A-Z]-D?\d{2}[a-z]?\b|D-52|TESTFLIGHT|needs review|under review|attending/i,
      v.title,
    );
  }
});

test("V-D52d: the v1 calculators screen renders the views with a Sources panel", () => {
  const src = readFileSync(
    join(__dirname, "..", "app", "appstore", "calculators.tsx"),
    "utf8",
  );
  assert.match(src, /<CitationPanel ids=\{ids\} \/>/);
  assert.match(src, /<TextbookViews views=\{macViews\} \/>/);
  assert.match(src, /localAdoptedV1\(laCalcs\.name, useEpi, weight\)/);
  assert.match(src, /dripViews\[drug\.name\]/);
});

// V-D52e (D-52, TESTFLIGHT-REVIEW 119): fasting deficit and allowable blood loss views; v1 arithmetic unchanged.

test("V-D52e blood: M&M's worked example (85 kg woman, Hct 35 to 30) by all three methods", () => {
  const v1 = bloodV1(85, 40, "female", 35, 30);
  assert.equal(v1.ebv, 5525);
  assert.equal(v1.abl, 789); // v1: EBV x (35 - 30) / 35
  const view = bloodViewV1(v1.ebv, 35, 30);
  assert.ok(view);
  assert.match(view.body, /: 829 mL here/); // M&M: 3 x red cell volume lost (the book rounds to 828)
  assert.match(view.body, /hematocrits: 850 mL/); // Barash: divide by the average hematocrit 32.5
  assert.deepEqual(view.sources, ["mm7-ch51", "barash9-ch17"]);
});

test("V-D52e blood: no view when the lowest hematocrit is not below the start", () => {
  assert.equal(bloodViewV1(5000, 30, 30), null);
  assert.equal(bloodViewV1(5000, 25, 30), null);
  assert.equal(bloodViewV1(0, 40, 30), null);
});

test("V-D52e fluids: v1 arithmetic unchanged; the view cites M&M, two studies and the pediatric guideline", () => {
  assert.deepEqual(fluidsV1(70, 8), {
    hourlyRate: 110,
    npoDeficit: 880,
    firstHour: 550,
    secondHour: 330,
  });
  // Run 144 (owner's ruling on review item 339): the half-then-quarter rows stay (D-12 parity) and the card carries
  // the newer evidence that a calculated deficit need not be replaced.
  assert.deepEqual(fluidsView.sources, [
    "mm7-ch51",
    "lit-jacob2008",
    "lit-luo2026",
    "lit-vetter2024",
    "lit-suempelmann2017",
  ]);
  for (const id of fluidsView.sources) assert.ok(sources[id], id);
  assert.doesNotMatch(
    fluidsView.body,
    /\b[A-Z]-D?\d{2}[a-z]?\b|D-52|TESTFLIGHT|attending/i,
  );
});

test("V-D52e: the Fluids and Blood tabs render their views", () => {
  const src = readFileSync(
    join(__dirname, "..", "app", "appstore", "calculators.tsx"),
    "utf8",
  );
  assert.match(src, /<TextbookViews views=\{\[fluidsView\]\} \/>/);
  assert.match(src, /bloodViewV1\(bloodCalcs\.ebv, hctInitial, hctMinimum\)/);
});

test("V-D52h (D-52, GAS2-C2): pediatric succinylcholine view is cited and shown; the v1 weight rule stays (D-30)", async () => {
  const { pediatricSuxView } = await import("../content/calculatorViewsV1");
  const { pediatricV1 } = await import("../utils/pediatricV1");
  assert.match(pediatricSuxView.body, /3 mg\/kg IV for neonates and infants and 2 mg\/kg for children/);
  assert.match(pediatricSuxView.body, /M&M 7e ch 42/);
  for (const id of pediatricSuxView.sources) assert.ok(sources[id], id);
  assert.ok(pediatricSuxView.sources.includes("lit-meakin1989"));
  // D-30: 1.5 mg/kg, or 2 mg/kg under 2 kg, unchanged.
  assert.equal(Number(pediatricV1(5, 20).succinylcholine), 30);
  assert.equal(Number(pediatricV1(0, 1.5).succinylcholine), 3);
  const screen = readFileSync(join(__dirname, "..", "app", "appstore", "pediatric.tsx"), "utf8");
  assert.match(screen, /pediatricSuxView\.body/);
  assert.match(screen, /<CitationPanel ids=\{pediatricSuxView\.sources\} \/>/);
});
