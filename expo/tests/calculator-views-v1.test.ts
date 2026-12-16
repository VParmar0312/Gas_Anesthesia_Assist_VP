import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  dripViews,
  localAdoptedV1,
  macViews,
} from "../content/calculatorViewsV1";
import { localAnesthetics } from "../content/appstore/drugs.v1";
import { VASOACTIVE_DRUGS } from "../content/appstore/calculators.v1";
import { sources } from "../content/sources";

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
  assert.equal(ntg.range, "0.1–3");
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
