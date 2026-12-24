/**
 * S-098 (flag doseForWeight, off): a page's own dose per kg times the weight typed, only for the rows whose source also
 * states the weight to use (features/doseFor.ts). The products below were worked by hand; a second computation reads
 * the page's row itself and multiplies whole tenths, sharing no code with doseFor.ts. Synthetic values only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { catalog } from "../content/catalog";
import { shortCite } from "../content/citeLabel";
import { checkedDrugs } from "../content/drugChecks";
import { drugReferences } from "../content/drugs";
import { activeFlags, flagDefaults } from "../content/flags";
import { clearShared, kindOf, share } from "../content/sharedValues";
import { sources } from "../content/sources";
import { toolDefinitions } from "../content/tools";
import { doseLinesFor, sharedWeightIsAdult, weightError, WEIGHT_BASIS, WEIGHT_TOOL } from "../features/doseFor";
import { drugPage, type DrugPage } from "../features/drugPage";
import { doseLineRuns } from "../utils/highlight";
import { ROOT, textOf } from "./helpers/source";

const pages: DrugPage[] = [
  ...drugReferences.map((d) => drugPage({ drug: d })),
  ...catalog
    .filter((e) => e.id.startsWith("rx-"))
    .map((e) => drugPage({ entry: e, v1: checkedDrugs.find((d) => d.name === e.title)! })),
];
const page = (id: string) => pages.find((p) => p.id === id)!;
const rowText = (id: string, row: number) => (page(id).rows ?? [page(id).v1!.dose])[row];

const BASIS = "(actual weight, as entered)";
const lines = (w: string, sug: string[], ddavp: string): Record<string, string[]> => ({
  "drug-17": [
    `Moderate block (TOF count ≥ 2): 2 mg/kg × ${w} kg ${BASIS} = ${sug[0]} mg IV`,
    `deep block (count 0–1, post-tetanic count ≥ 1): 4 mg/kg × ${w} kg ${BASIS} = ${sug[1]} mg IV`,
    `immediate reversal: 16 mg/kg × ${w} kg ${BASIS} = ${sug[2]} mg IV`,
  ],
  "rx-desmopressin-ddavp": [`0.3 mcg/kg × ${w} kg ${BASIS}${ddavp} mcg IV`],
});
/** Worked by hand. 0.3 × 66.6 = 19.98 is under the 20 mcg maximum; 0.3 × 66.7 = 20.01, × 70 = 21 and × 73.4 = 22.02 are over. */
const BY_HAND: Record<string, Record<string, string[]>> = {
  "70": lines("70", ["140", "280", "1120"], ", max 20 mcg = 20"),
  "73.4": lines("73.4", ["146.8", "293.6", "1174.4"], ", max 20 mcg = 20"),
  "66.6": lines("66.6", ["133.2", "266.4", "1065.6"], " = 19.98"),
  "66.7": lines("66.7", ["133.4", "266.8", "1067.2"], ", max 20 mcg = 20"),
};

test("S-098: the map is these two pages and four doses, and no other page gets a product", () => {
  // Succinylcholine is not here: Barash gives actual weight in obesity only and the label states no basis.
  assert.deepEqual(
    Object.entries(WEIGHT_BASIS).map(([id, rows]) => [id, rows.map((r) => r.row)]),
    [["drug-17", [0, 1, 2]], ["rx-desmopressin-ddavp", [0]]],
  );
  assert.equal(pages.length, 69);
  assert.deepEqual(
    pages.filter((p) => doseLinesFor(p, "70").length).map((p) => p.id).sort(),
    Object.keys(WEIGHT_BASIS).sort(),
  );
});

test("S-098: every product is the one worked by hand, with its basis and the weight as typed", () => {
  for (const [w, want] of Object.entries(BY_HAND))
    for (const [id, text] of Object.entries(want)) assert.deepEqual(doseLinesFor(page(id), w), text, `${id} at ${w} kg`);
  assert.match(doseLinesFor(page("drug-17"), " 70. ")[0], /× 70 kg \(actual weight, as entered\) = 140 mg IV$/);
});

/** Whole tenths, so nothing is rounded: "73.4" is 734n; a product of two is in hundredths. */
const tenths = (s: string) => {
  const [whole, part = "0"] = s.split(".");
  assert.equal(part.length, 1, s);
  return BigInt(whole) * 10n + BigInt(part);
};
const hundredths = (n: bigint) => `${n / 100n}.${String(n % 100n).padStart(2, "0")}`.replace(/\.?0+$/, "");

test("S-098: a second computation from the page's row, in whole tenths, agrees from 30 to 250 kg", () => {
  let n = 0;
  for (const [id, rows] of Object.entries(WEIGHT_BASIS)) {
    for (let t = 300n; t <= 2500n; t += 1n) {
      const w = hundredths(t * 10n);
      const got = doseLinesFor(page(id), w);
      assert.equal(got.length, rows.length);
      rows.forEach(({ row }, i) => {
        const text = rowText(id, row);
        const [, dose, amount] = /([\d.]+) (mg|mcg)\/kg/.exec(text)!;
        const max = / max (\d+) mcg/.exec(text)?.[1];
        const p = tenths(dose) * t;
        const want = hundredths(max && p > BigInt(max) * 100n ? BigInt(max) * 100n : p);
        const said = got[i].slice(got[i].lastIndexOf(" = ") + 3);
        assert.ok(said.startsWith(`${want} ${amount} IV`), `${id} at ${w} kg: ${got[i]}, not ${want}`);
        assert.ok(got[i].includes(` × ${w} kg ${BASIS}`), got[i]);
        n++;
      });
    }
  }
  assert.equal(n, 4 * 2201);
});

test("S-098: a weight the field does not take gives no line and says why", () => {
  for (const w of ["", " ", "29", "29.9", "250.1", "251", "0", "-70", "1e2", "7O", "70 kg", "70,5"])
    for (const id of Object.keys(WEIGHT_BASIS)) assert.deepEqual(doseLinesFor(page(id), w), [], `${id}: "${w}"`);
  assert.equal(weightError("29"), "Adult's actual weight: enter 30–250 kg.");
  assert.equal(weightError("30") + weightError("250"), "");
});

test("S-098: each row's source is one the page lists and names, and a stated maximum is the row's own", () => {
  for (const [id, rows] of Object.entries(WEIGHT_BASIS)) {
    const p = page(id);
    for (const r of rows) {
      assert.ok(sources[r.source] && p.sources.includes(r.source), `${id}: ${r.source}`);
      assert.ok(`${p.labelCite} ${p.v1Cite}`.includes(shortCite(r.source)), `${id}: ${shortCite(r.source)} is named under the dose`);
      assert.ok(r.section);
      assert.equal(/ max (\d+) /.exec(rowText(id, r.row))?.[1], r.max?.toString(), id);
    }
  }
  // The words Gas has recorded from those sources.
  const recorded = textOf("content/drugChecks.ts");
  assert.match(recorded, /name: "Sugammadex",[\s\S]{0,700}?Dose by actual body weight in obesity/);
  assert.match(rowText("rx-desmopressin-ddavp", 0), /0\.3 mcg\/kg IV \(actual body weight\)/);
});

test("S-098: a calculator's weight is offered only from the adults-only tool, and never beside a child's age", () => {
  const type = (id: string, field: string, v: string) => share(toolDefinitions.find((t) => t.id === id)!, field, v);
  const givers = toolDefinitions.filter((t) => kindOf(t, "weight"));
  assert.ok(givers.length > 5);
  for (const t of givers) {
    clearShared();
    type(t.id, "weight", "35");
    assert.equal(sharedWeightIsAdult(), t.id === "body", t.id);
  }
  assert.match(toolDefinitions.find((t) => t.id === "body")!.scope, /^Adults only\./);
  // Age 8 and 35 kg in the burns tool; then the same child's age beside a weight from the adult tool.
  clearShared();
  type("burns", "age", "8");
  type("burns", "weight", "35");
  assert.equal(sharedWeightIsAdult(), false);
  type("body", "weight", "35");
  assert.equal(sharedWeightIsAdult(), false, "age 8 is still kept");
  type("burns", "age", "17");
  assert.equal(sharedWeightIsAdult(), false);
  type("burns", "age", "18");
  assert.equal(sharedWeightIsAdult(), true);
  clearShared();
  assert.equal(sharedWeightIsAdult(), false, "nothing kept");
  assert.match(textOf("features/DoseForWeight.tsx"), /<SharedValueChip on=\{shareOn && sharedWeightIsAdult\(\)\} /);
});

test("S-098: the lines are the page's own dose rows, and only the product is bold", () => {
  const block = textOf("features/DoseForWeight.tsx").replace(/\s+/g, " ");
  assert.match(block, /<ProductLines\.Provider value> <DoseRows rows=\{doseLinesFor\(page, weight\)\} noHero chipRow=\{-1\} \/> <\/ProductLines\.Provider>/);
  assert.match(
    textOf("features/DoseLine.tsx").replace(/\s+/g, " "),
    /products && !runs\.slice\(0, i\)\.some\(\(r\) => r\.text\.includes\("="\)\) \? \{ fontVariant: \["tabular-nums"\] \} : \{ \.\.\.numeral, color: t\.text \}/,
  );
  // One number follows the "=", and one "=" is in the line.
  for (const id of Object.keys(WEIGHT_BASIS))
    for (const line of doseLinesFor(page(id), "70")) {
      const runs = doseLineRuns(line);
      const at = runs.findIndex((r) => r.text.includes("="));
      assert.equal(line.split("=").length, 2, line);
      assert.equal(runs.slice(at + 1).filter((r) => r.kind === "hero" || r.kind === "numeral").length, 1, line);
    }
});

test("S-098: off by default, and no stored value turns it on in the web export or a store build", () => {
  assert.equal(flagDefaults.doseForWeight, false);
  assert.equal(activeFlags({ doseForWeight: true }, { platform: "web", profile: "development" }).doseForWeight, false);
  assert.equal(activeFlags({ doseForWeight: true }, { platform: "ios", profile: "production" }).doseForWeight, false);
  const src = textOf("features/DoseForWeight.tsx").replace(/\s+/g, " ");
  assert.match(
    src,
    /export function DoseForWeight\(\{ page \}: \{ page: DrugPage \}\) \{ const on = useDoseForWeight\(\); if \(!on \|\| !WEIGHT_BASIS\[page\.id\]\) return null; return <WeightDoses page=\{page\} \/>; \}/,
  );
  assert.equal(src.match(/doseLinesFor\(/g)?.length, 1);
});

test("S-098: only the drug page draws it: nothing on a crisis page or a v1.0.0 screen", () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
    });
  const naming = ["app", "components", "content", "features", "services", "utils"]
    .flatMap((d) => walk(join(ROOT, d)))
    .filter((f) => /["'][^"']*\/(?:doseFor|DoseForWeight|doseForWeight)["']/.test(readFileSync(f, "utf8")))
    .map((f) => relative(ROOT, f));
  assert.deepEqual(naming, ["features/DoseForWeight.tsx", "features/DrugDetail.tsx"]);
});

test("S-098: the weight is never filled unasked, stored or sent on; its line sits before the page's source line", () => {
  const src = textOf("features/DoseForWeight.tsx");
  const flat = src.replace(/\s+/g, " ");
  assert.equal(kindOf(WEIGHT_TOOL, "weight"), "weight", "the shared-value chip takes this field");
  assert.match(flat, /useState\(""\)/);
  assert.equal(flat.match(/setWeight/g)?.length, 3, "declared, typed, and one tap on the calculator's chip");
  // A case's text may hold another person's weight, an old one or a tube size: none of it is read here.
  for (const f of ["features/DoseForWeight.tsx", "features/doseFor.ts"]) assert.doesNotMatch(textOf(f), /from "[^"]*(?:services\/data|content\/case)/, f);
  assert.doesNotMatch(src, /useEffect|\.update\(|setItem|Clipboard|\bshare\(|shareLeft|purple/);
  assert.match(
    textOf("drug").replace(/\s+/g, " "),
    /<DoseForWeight page=\{page\} \/> \{v1\.maxDose \? \([\s\S]*?\) : null\} \{\/\* D-86[^*]*\*\/\} <Cite line=\{page\.v1Cite\} \/>/,
  );
});
