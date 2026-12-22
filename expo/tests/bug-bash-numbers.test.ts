/**
 * S-093, bug bash round 1 (B23 to B40): calculators that showed a wrong, missing or misleading number, and searches that
 * missed. One test per report. All inputs are synthetic.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as prophylaxis from "../content/antibioticProphylaxis";
import * as pediatricAirway from "../content/pediatricAirway";
import * as v1 from "../utils/calculatorsV1";
import { localAnesthetics } from "../content/appstore/drugs.v1";
import { ANTIBIOTIC_PROCEDURES, VASOACTIVE_DRUGS } from "../content/appstore/calculators.v1";
import { anticoagulantTable } from "../content/anticoagulants";
import { catalog } from "../content/catalog";
import { searchAliases } from "../content/searchAliases";
import { shortCite } from "../content/citeLabel";
import { calculateTool, toolDefinitions } from "../content/tools";
import { searchEntries } from "../services/search";
import { analyzeAcidBase } from "../utils/acidBase";
import { urineTarget } from "../utils/burns";
import { numberInput } from "../utils/calculations";
import { formatRange } from "../utils/opioids";
import { pediatricV1 } from "../utils/pediatricV1";
import { ratioLabel } from "../utils/transfusion";
import { fileText } from "./helpers/source";

const run = (id: string, values: Record<string, string>) =>
  calculateTool(toolDefinitions.find((t) => t.id === id)!, values, true);
const rows = (id: string, values: Record<string, string>) =>
  Object.fromEntries(run(id, values).map((r) => [r.label, r.value]));
const first = (q: string) => searchEntries(catalog, q)[0]?.id;
const flat = (file: string) => fileText(file).replace(/\s+/g, " ");
/** A shown dose is within 5% of what its formula gives, and never 0 for a dose that is not. */
const close = (shown: string | number, exact: number, what: string) =>
  assert.ok(Number(shown) > 0 && Math.abs(Number(shown) - exact) <= 0.05 * exact + 1e-9, `${what}: ${shown} for ${exact}`);

test("B23: only an agent whose own row has a weight step (cefazolin) shows the larger dose from 120 kg", () => {
  const screen = flat("app/appstore/calculators.tsx");
  assert.doesNotMatch(screen, /weight >= 120 \? ' → use 3g dose'/);
  assert.match(screen, /const step = weightStepDose\(proc\.firstLine, weight\);/);
  for (const p of ANTIBIOTIC_PROCEDURES)
    assert.equal(prophylaxis.weightStepDose(p.firstLine, 130), p.firstLine === "Cefazolin" ? "3g" : null, p.label);
  assert.equal(prophylaxis.weightStepDose("Cefazolin", 119), null);
  assert.equal(prophylaxis.weightStepDose("Cefazolin", 120), "3g");
});

test("B24: a baby under 1 year gets Table 42-6's row by weight first; the age formula stays, named", () => {
  const at = (age: number, kg: number) => {
    const b = pediatricAirway.infantAirwayBand(age, kg)!;
    return [b.title, b.rows[0].value, b.rows[1].value, b.outside];
  };
  assert.deepEqual(at(0, 1), ["Premature, 0.5–3 kg (M&M 7e Table 42-6)", "2.5–3 mm ID", "6–9 cm", false]);
  assert.deepEqual(at(0, 3.5), ["Neonate, 3–5 kg (M&M 7e Table 42-6)", "3–3.5 mm ID", "9–10 cm", false]);
  assert.deepEqual(at(0.5, 7), ["Infant, 4–10 kg (M&M 7e Table 42-6)", "3.5–4 mm ID", "10–12 cm", false]);
  // Weights shared by two rows go by age; a weight off the table says so.
  assert.match(at(0, 4.5)[0] as string, /^Neonate/);
  assert.match(at(0.5, 4.5)[0] as string, /^Infant/);
  assert.equal(at(0, 0.4)[3], true);
  assert.equal(at(0, 12)[3], true);
  assert.equal(pediatricAirway.infantAirwayBand(1, 10), null);
  // D-12: v1's numbers are still given.
  assert.deepEqual([pediatricV1(0, 1).ettUncuffed, pediatricV1(0, 1).ettDepth], ["4.0", "12.0"]);
  for (const file of ["app/appstore/pediatric.tsx", "app/(tabs)/today/pediatric-setup.tsx"]) {
    const s = flat(file);
    assert.ok(s.indexOf("band.rows.map") > 0, file);
    for (const key of ["ettUncuffed", "ettCuffed", "ettDepth", "lmaSize", "bladeRec"])
      assert.match(
        s,
        file.includes("appstore") ? new RegExp(`airwayRowLabel\\('[^']+', '${key}', band\\)`) : /\{airwayRowLabel\(row\.label, row\.key, band\)\}:/,
        `${file} ${key}`,
      );
    assert.match(s, /<CitationPanel ids=\{\[['"]mm7-ch42['"]\]\} \/>/, file);
  }
});

test("B24: where the table and the app's own LMA or blade differ, the second row names its rule", () => {
  const { airwayRowLabel, infantAirwayBand } = pediatricAirway;
  const shown = (age: number, kg: number) => {
    const band = infantAirwayBand(age, kg);
    const own = pediatricV1(age, kg);
    return [
      ...(band?.rows.slice(2) ?? []).map((r) => `${r.label}: ${r.value}`),
      `${airwayRowLabel("LMA size", "lmaSize", band)}: ${own.lmaSize}`,
      `${airwayRowLabel("Laryngoscope blade", "bladeRec", band)}: ${own.bladeRec}`,
    ];
  };
  assert.deepEqual(shown(0, 1), [
    "Laryngoscope blade: 00",
    "LMA size: none listed",
    "LMA size (the app's weight rule, not the table): 1",
    "Laryngoscope blade (the app's age rule, not the table): Miller 0 or 1",
  ]);
  assert.deepEqual(shown(0.5, 7), [
    "Laryngoscope blade: 1",
    "LMA size: 1",
    "LMA size (the app's weight rule, not the table): 1.5",
    "Laryngoscope blade (the app's age rule, not the table): Miller 0 or 1",
  ]);
  // Without the table there is one number, so one plain label; rows the table does not list stay plain.
  assert.deepEqual(shown(5, 20), ["LMA size: 2.5", "Laryngoscope blade: Miller 2 or Macintosh 2"]);
  assert.equal(airwayRowLabel("ETT depth", "ettDepth", infantAirwayBand(0, 1)), "ETT depth (age formula, not for newborns)");
  assert.equal(airwayRowLabel("Breathing circuit", "circuitType", infantAirwayBand(0, 1)), "Breathing circuit");
});

test("Review of B23 to B40: maintenance fluid shows no float noise at any weight to 0.01 kg", () => {
  assert.equal(String(pediatricV1(0.5, 10.12).maintenanceFluid), "40.24");
  assert.equal(String(pediatricV1(0.5, 10.01).maintenanceFluid), "40.02");
  for (let i = 10; i <= 20000; i++) {
    // The 4-2-1 rule in whole hundredths of a mL/h, so the expected value carries no float error.
    const hundredths = i <= 1000 ? 4 * i : i <= 2000 ? 4000 + 2 * (i - 1000) : 6000 + (i - 2000);
    assert.equal(String(pediatricV1(5, i / 100).maintenanceFluid), String(hundredths / 100), `${i / 100} kg`);
  }
});

test("B25: no pediatric dose is over 5% off its formula or 0.00, at every weight both screens take", () => {
  const at = (kg: number) => [pediatricV1(0, kg).epiACLS, pediatricV1(0, kg).morphine];
  assert.deepEqual(at(1.5), ["0.015", "0.15"]);
  assert.deepEqual(at(2.5), ["0.025", "0.25"]);
  assert.deepEqual(at(0.4), ["0.004", "0.04"]);
  for (let i = 1; i <= 2000; i++) {
    const kg = i / 10;
    const r = pediatricV1(0, kg);
    close(r.epiACLS, 0.01 * kg, `epinephrine ${kg}`);
    close(r.morphine, 0.1 * kg, `morphine ${kg}`);
    close(r.rocuronium, 0.6 * kg, `rocuronium ${kg}`);
    close(r.succinylcholine, (kg < 2 ? 2 : 1.5) * kg, `succinylcholine ${kg}`);
    close(r.propofol, 2.5 * kg, `propofol ${kg}`);
    close(r.ketamine, 2 * kg, `ketamine ${kg}`);
    close(r.fentanyl, 2 * kg, `fentanyl ${kg}`);
    close(r.atropine, Math.max(0.02 * kg, 0.1), `atropine ${kg}`);
    close(r.fluidBolus10, 10 * kg, `bolus ${kg}`);
    close(r.fluidBolus20, 20 * kg, `bolus ${kg}`);
    close(r.defibInitial, 2 * kg, `first shock ${kg}`);
  }
  assert.match(flat("app/appstore/pediatric.tsx"), /doseText\(weight \* 0\.5, 1\)/);
});

test("B26: opioid doses, local anesthetic maxima and drip rates are never over 5% off, nor 0", () => {
  assert.equal(formatRange([0.05, 0.05], "mg"), "0.05 mg");
  assert.equal(formatRange([0.075, 0.075], "mg"), "0.075 mg");
  assert.equal(formatRange([1 / 12, 1 / 12], "mg"), "0.083 mg");
  assert.equal(formatRange([0.1, 0.5], "mg"), "0.1–0.5 mg");
  for (let i = 1; i < 3000; i++) close(formatRange([i / 100, i / 100], "mg").split(" ")[0], i / 100, "range");
  const after = rows("opioid-convert", { from: "Morphine IV", to: "Oxymorphone IV", dose: "1", reduction: "50" });
  assert.ok(Object.values(after).some((v) => v.startsWith("0.05 mg")), JSON.stringify(after));
  for (const la of localAnesthetics)
    for (const epi of [false, true])
      for (let kg = 5; kg <= 200; kg++) {
        const { totalMax, maxPerKg } = v1.localAnestheticV1(la, epi, kg);
        close(totalMax, maxPerKg * kg, `${la.name} ${kg} kg`);
        for (const c of la.concentration) {
          const { mgPerMl, maxVol } = v1.localVolumeV1(totalMax, c);
          close(maxVol, totalMax / mgPerMl, `${la.name} ${c} ${kg} kg`);
        }
      }
  for (const d of VASOACTIVE_DRUGS)
    for (const kg of [20, 45, 70, 200])
      for (let dose = d.minDose; dose <= d.maxDose; dose += d.step) {
        const conc = d.stdConc / d.stdVolume;
        const exact = d.unit === "units/min" ? (dose * 60) / conc : d.fixedDose ? dose / conc : (dose * kg * 60) / (conc * 1000);
        close(v1.dripV1(d, dose, kg).rateMLPerHr, exact, `${d.name} ${dose} ${kg} kg`);
      }
});

test("B27: a lean mass the James equation cannot give is said in words", () => {
  assert.equal(v1.bodyWeightV1(200, 150, "male").lbm, v1.LBM_NOT_GIVEN);
  for (const sex of ["male", "female"] as const)
    for (let h = 100; h <= 220; h++)
      for (let kg = 20; kg <= 200; kg++) {
        // Every setting the 1 kg and 1 cm sliders reach: a mass above 0 as shown, or the words.
        const { lbm } = v1.bodyWeightV1(kg, h, sex);
        assert.ok(lbm === v1.LBM_NOT_GIVEN || Number(lbm) > 0, `${sex} ${kg} kg ${h} cm: ${lbm}`);
      }
  // 1.1 × 130 − 128 × (130 ÷ 123)² = 0.02 kg, which read "0.0".
  assert.equal(v1.bodyWeightV1(130, 123, "male").lbm, v1.LBM_NOT_GIVEN);
  assert.equal(v1.bodyWeightV1(152, 145, "female").lbm, v1.LBM_NOT_GIVEN);
  // Past its peak the equation falls as weight rises, and the page says from which weight.
  const lbm = (kg: number) => Number(v1.bodyWeightV1(kg, 140, "male").lbm);
  const peak = v1.jamesPeakKg(140, "male");
  assert.ok(lbm(peak) >= lbm(peak - 10) && lbm(peak) >= lbm(peak + 10));
  assert.match(flat("app/appstore/calculators.tsx"), /weight > jamesPeakKg\(height, gender\) &&/);
});

test("B28: under 60 in the page says what the ideal weight shown is", () => {
  assert.equal(v1.bodyWeightV1(45, 140, "male").ibw, "50.0");
  assert.equal(v1.bodyWeightV1(45, 140, "female").ibw, "45.5");
  assert.match(v1.IBW_UNDER_60_IN, /Under 60 in .*50 kg ♂, 45\.5 kg ♀/);
  assert.match(flat("app/appstore/calculators.tsx"), /\{IBW_UNDER_60_IN\}/);
});

test("B29: the printed rate formula and its check give the rate shown, for every drug", () => {
  for (const d of VASOACTIVE_DRUGS) {
    const [rate, check] = v1.dripFormulaV1(d);
    const conc = d.stdConc / d.stdVolume;
    const dose = d.defaultDose;
    const work = (line: string, vars: Record<string, number>) =>
      line
        .split(" = ")[1]
        .replace(/ \((units|mg)\/(min|hr|mL)\)| mg\/mL/g, "")
        .replace(/[()]/g, "")
        .split(" / ")
        .map((side) => side.split(" × ").reduce((x, w) => x * (vars[w] ?? Number(w)), 1))
        .reduce((a, b) => a / b);
    const got = work(rate, { Dose: dose, Weight: 70, Conc: conc });
    close(v1.dripV1(d, dose, 70).rateMLPerHr, got, d.name);
    assert.ok(Math.abs(work(check, { Rate: got, Weight: 70, Conc: conc }) - dose) < 1e-9, d.name);
    assert.equal(/Weight/.test(rate), d.unit === "mcg/kg/min", d.name);
  }
  assert.match(flat("app/appstore/calculators.tsx"), /dripFormulaV1\(drug\)\.map/);
});

test("B30: infusion conversion asks for a weight only when the unit is per kg", () => {
  const tool = toolDefinitions.find((t) => t.id === "infusion")!;
  const base = Object.fromEntries((tool.choices ?? []).map((c) => [c.id, c.values[0]]));
  const at = (unit: string, weight: string) => {
    const v: Record<string, string> = { ...base, unit, weight };
    for (const c of tool.choices ?? []) if (c.values.includes("mcg/mL")) v[c.id] = "mcg/mL";
    for (const f of tool.fields) if (f.id !== "weight") v[f.id] = f.id === "concentration" ? "16" : "10";
    return calculateTool(tool, v, true);
  };
  assert.ok(at("mcg/min", "").some((r) => r.value === "37.5 mL/h"));
  assert.throws(() => at("mcg/kg/min", ""), /Enter the weight: mcg\/kg\/min is a per-kg unit\./);
  assert.ok(at("mcg/kg/min", "70").length > 0);
});

test("B31: 0 is an answer in every field whose range starts at 0", () => {
  for (const t of toolDefinitions)
    for (const f of t.fields) if (f.min === 0) assert.equal(f.zero, true, `${t.id} ${f.id}`);
  const tool = toolDefinitions.find((t) => t.id === "fire-risk")!;
  const yes = Object.fromEntries((tool.choices ?? []).map((c) => [c.id, c.values.find((v) => /^yes/i.test(v)) ?? c.values[0]]));
  assert.equal(rows("fire-risk", { ...yes, o2: "0", air: "10" })["Delivered oxygen"], "21.0%");
  // Exactly 30% reads as 30% and is not above it; just above still says so.
  for (const [o2, air] of [["1.35", "10.5"], ["0.27", "2.1"], ["0.54", "4.2"], ["0.99", "7.7"], ["1.62", "12.6"]])
    assert.equal(rows("fire-risk", { ...yes, o2, air })["Delivered oxygen"], "30.0%", `${o2} and ${air}`);
  assert.equal(rows("fire-risk", { ...yes, o2: "1.3", air: "10.1" })["Delivered oxygen"], "30.01%: above 30%");
  // No flow at all keeps the score and asks for a flow.
  const none = rows("fire-risk", { ...yes, o2: "0", air: "0" });
  assert.match(none["Delivered oxygen"], /above 0 L\/min/);
  assert.ok(Object.keys(none).length > 1);
});

test("B32: every drug and brand named on the anticoagulation page finds that page", () => {
  const names = anticoagulantTable.flatMap((a) =>
    a.name
      .replace(/—.*$|\b(IV|SQ|and others|unfractionated)\b|\(\d.*?\)/g, "")
      .split(/[(),/]/)
      .map((s) => s.trim())
      .filter((s) => /^[A-Za-z]{6,}$/.test(s)),
  );
  assert.ok(names.includes("Dabigatran") && names.includes("Pradaxa") && names.length > 25, names.join());
  for (const n of names) assert.equal(first(n), "gas-anticoag-table", n);
});

test("B33: one letter off an exact title comes before a longer title that contains it", () => {
  assert.equal(first("fentanil"), "drug-5");
  assert.equal(first("fentanyl"), "drug-5");
  assert.equal(first("alfentanil"), "rx-alfentanil");
  assert.equal(first("sufentanil"), "drug-6");
});

test("B34: one to three letters match only the start of a word; ideal body weight finds the body-size tool", () => {
  const words = (id: string) => {
    const e = catalog.find((x) => x.id === id)!;
    const extra = searchAliases.filter((r) => r.ids.includes(id)).map((r) => r.alias);
    return ` ${[e.title, e.summary, ...e.aliases, ...extra].join(" ")}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  };
  for (const q of ["rsi", "ace", "pe"])
    for (const e of searchEntries(catalog, q)) assert.match(words(e.id), new RegExp(`[^a-z0-9]${q}`), `${q}: ${e.id}`);
  assert.equal(first("ideal body weight"), "body");
  assert.ok(searchEntries(catalog, "IBW").some((e) => e.id === "body"));
});

test("B35: .05 and 70. are read; a comma is refused with what to type instead", () => {
  assert.equal(numberInput(".05", "Dose", 0, 1), 0.05);
  assert.equal(numberInput("70.", "Weight", 1, 300), 70);
  for (const bad of [".", "", "1.2.3", "1e2", "-1"]) assert.throws(() => numberInput(bad, "Weight", 0, 300), bad);
  assert.throws(() => numberInput("70,5", "Weight", 1, 300), /Weight: leave out commas\. Decimals take a point\./);
  // Pediatric preparation shows that message instead of asking again for both values.
  assert.match(flat("app/(tabs)/today/pediatric-setup.tsx"), /if \(age\.trim\(\) && weight\.trim\(\)\) return <Txt>\{\(error as Error\)\.message\}<\/Txt>;/);
});

test("B36: an ABG message names the field as the page labels it", () => {
  assert.throws(() => analyzeAcidBase({}, "No model selected"), /^\w*Error: Arterial pH: /);
  const page = fileText("features/AcidBase.tsx");
  const labels = [...page.matchAll(/\["(\w+)",\s*"([^"]+)",\s*"[^"]*",?\s*\]/g)].map((m) => [m[1], m[2]]);
  assert.ok(labels.length >= 10);
  const source = fileText("utils/acidBase.ts");
  for (const [id, label] of labels) assert.ok(source.includes(`${id}: "${label}"`), `${id}: ${label}`);
});

test("B37: a result that cannot be is said, not shown", () => {
  const gas = { pb: "760", fio2: "21", paco2: "40", rq: "0.8", pao2: "90" };
  assert.ok(run("alveolar-gas", gas).length > 0);
  assert.throws(() => run("alveolar-gas", { ...gas, pao2: "400" }), /above the alveolar O₂/);
  assert.throws(() => run("alveolar-gas", { ...gas, paco2: "130", pao2: "60" }), /alveolar O₂ of 0 or less/);
  const blood = { hb: "8", hct: "60", amount: "20", basis: "Adult units" };
  assert.throws(() => run("transfusion", blood), /hematocrit is above 100%/);
  assert.ok(run("transfusion", { ...blood, hct: "24", amount: "2" }).length > 0);
  const tank = { psig: "3000", full: "1900", capacity: "660", flow: "2" };
  assert.throws(() => run("cylinder", tank), /above the full pressure/);
  assert.ok(run("cylinder", { ...tank, psig: "1900" }).length > 0);
  assert.throws(() => run("corrected-calcium", { ca: "1", albumin: "7", ref: "4" }), /calcium of 0 or less/);
  assert.match(rows("qtc", { qt: "300", hr: "20", sex: "Male" }).Framingham, /^Not given/);
  // 103 + 154 × (1 − 60 ÷ 36) = 0.3 ms and 156 − 185 × (60 ÷ 32 − 1) + 6 = 0.1 ms, which read "0 ms".
  assert.match(rows("qtc", { qt: "103", hr: "36", sex: "Male" }).Framingham, /^Not given/);
  assert.match(rows("qtc", { qt: "156", hr: "32", sex: "Male" }).Rautaharju, /^Not given/);
  for (const sex of ["Male", "Female"])
    for (let hr = 20; hr <= 60; hr++)
      for (let qt = 100; qt <= 500; qt++)
        for (const [name, value] of Object.entries(rows("qtc", { qt: `${qt}`, hr: `${hr}`, sex })))
          assert.doesNotMatch(value, /^[-−]?0 ms|^[-−]/, `${name} QT ${qt} HR ${hr} ${sex}`);
  // A pressure the brain or heart is really left without is an answer: ICP above MAP, LVEDP above diastolic.
  assert.match(run("cerebral-perfusion", { map: "40", icp: "50", cvp: "5" })[0].value, /^[-−]10 /);
  assert.match(run("coronary-perfusion", { dbp: "20", lvedp: "30" })[0].value, /^[-−]10 /);
});

test("B38: the under-30 kg burn target is for children; an adult that light gets the adult target", () => {
  assert.equal(urineTarget(29, 80), urineTarget(70, 80));
  assert.match(urineTarget(29, 17), /child under 30 kg/);
  assert.match(urineTarget(8, 0.5), /infant/);
});

test("B39: a plasma ratio just below 1 : 2 does not read as 1 : 2", () => {
  assert.equal(ratioLabel(21 / 43), "1 : 2.05");
  assert.equal(ratioLabel(0.5), "1 : 2");
  assert.equal(ratioLabel(1 / 1.5), "1 : 1.5");
});

test("B40: a Jaffe section is a word apart from the edition", () => {
  assert.match(shortCite("jaffe6-7.12"), /^Jaffe 6e 7\.12/);
});
