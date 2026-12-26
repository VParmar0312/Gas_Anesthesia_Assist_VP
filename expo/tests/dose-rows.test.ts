/**
 * S-361: on a drug page the v1.0.0 dose line is one row per use, cut only at its own semicolons, by the table in
 * features/doseRows.ts. The rows are written out here in full, so a change to a dose line or to the table fails and the
 * page is sorted again by hand.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import { clauses } from "../content/bodyLines";
import { catalog } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { checkedDrugs } from "../content/drugChecks";
import { chipLineIn, drugPage, type DrugPage } from "../features/drugPage";
import { ROW_STARTS, splitUse } from "../features/doseRows";
import { doseChipSpan, doseLineRuns } from "../utils/highlight";

const pages: DrugPage[] = [
  ...drugReferences.map((d) => drugPage({ drug: d })),
  ...catalog
    .filter((e) => e.id.startsWith("rx-"))
    .map((e) => drugPage({ entry: e, v1: checkedDrugs.find((d) => d.name === e.title)! })),
];
const cut = pages.filter((p) => p.rows);
const parts = (row: string) => {
  const { use, amount } = splitUse(row);
  return use ? [use, amount] : [amount];
};

const ROWS: Record<string, string[]> = {
  "drug-1": [
    "1.5–2.5 mg/kg IV (induction)",
    "100–200 mcg/kg/min (maintenance of general anesthesia, TIVA)",
    "25–75 mcg/kg/min (sedation)",
  ],
  "drug-3": [
    "1–2 mg/kg IV; 4–6 mg/kg IM (induction)",
    "0.1–0.5 mg/kg IV (analgesia)",
  ],
  "drug-4": [
    "Sedation: 1 mg increments titrated, no more than 2.5 mg over ≥ 2 min (1.5 mg at 60+, debilitated or chronically ill); total above 5 mg (3.5 mg at 60+) usually unnecessary",
    "Induction: 0.3–0.35 mg/kg IV, or 0.15–0.35 mg/kg if premedicated",
  ],
  "drug-5": [
    "Intraop: 1–3 mcg/kg IV",
    "Infusion: 0.5–5 mcg/kg/hr",
  ],
  "drug-6": [
    "0.1–0.5 mcg/kg IV bolus",
    "Infusion: 0.5–1 mcg/kg/hr",
  ],
  "drug-7": [
    "Bolus: 0.5–1 mcg/kg",
    "Infusion: 0.05–0.3 mcg/kg/min",
  ],
  "drug-8": [
    "1–1.5 mg/kg IV (RSI)",
    "IM when no vein: 3–4 mg/kg, max 150 mg total (onset 2–3 min)",
  ],
  "drug-9": [
    "Intubation: 0.6–1.2 mg/kg IV",
    "RSI: 1.2 mg/kg",
    "Maintenance: 0.1–0.15 mg/kg",
  ],
  "drug-10": [
    "0.15–0.2 mg/kg IV",
    "Maintenance: 1–2 mcg/kg/min infusion",
  ],
  "drug-12": [
    "Bolus: 50–200 mcg IV",
    "Infusion: 0.1–0.5 mcg/kg/min",
  ],
  "drug-15": [
    "Bolus: 4–12 mcg IV",
    "Infusion: 0.02–0.3 mcg/kg/min",
  ],
  "drug-17": [
    "Moderate block (TOF count ≥ 2): 2 mg/kg IV",
    "deep block (count 0–1, post-tetanic count ≥ 1): 4 mg/kg IV",
    "immediate reversal: 16 mg/kg IV",
  ],
  "drug-19": [
    "Partial reversal: 0.04–0.08 mg IV q2–3min",
    "Full reversal (OD): 0.4–2 mg IV/IM",
  ],
  "drug-20": [
    "MAC: 2.0% (adult)",
    "Induction: 6–8%",
    "Maintenance: 1–3%",
  ],
  "drug-21": [
    "MAC: 6.0% (45 years; label Table 1 gives 7.3% at 25 and 5.2% at 70)",
    "Maintenance: 2.5–8.5% (adult), 5.2–10% (child)",
  ],
  "drug-22": [
    "MAC: 1.15% (31–55 years; label Table 1 gives 1.28% at 19–30 and 1.05% at 55–83)",
    "Maintenance: 1–2.5% with nitrous oxide, 1.5–3.5% on oxygen alone",
  ],
  "drug-23": [
    "MAC: 104% (cannot be used alone)",
    "Adjunct: 50–70% inspired",
  ],
  "rx-lorazepam": [
    "IV: 2 mg total or 0.044 mg/kg, whichever is smaller (up to 0.05 mg/kg, max 4 mg, for more amnesia), 15–20 min before",
    "IM: 0.05 mg/kg up to 4 mg, at least 2 h before",
  ],
  "rx-morphine": [
    "0.05–0.1 mg/kg IV (titrated)",
    "PCA: 1–2 mg q8–10min",
  ],
  "rx-hydromorphone": [
    "0.2–1 mg IV q3–4hr",
    "PCA: 0.2–0.4 mg q6–8min",
  ],
  "rx-alfentanil": [
    "Induction adjunct: 8–40 mcg/kg IV",
    "Infusion: 0.5–3 mcg/kg/min",
  ],
  "rx-methadone": [
    "0.1–0.2 mg/kg IV slow bolus (intraop)",
    "Oral: complex conversion (see converter)",
  ],
  "rx-meperidine-demerol": [
    "Shivering: 12.5–25 mg IV (25 mg is the studied dose)",
    "Analgesic: 0.5–1 mg/kg IM/IV",
  ],
  "rx-vecuronium": [
    "0.08–0.1 mg/kg IV",
    "Maintenance: 0.01–0.015 mg/kg",
  ],
  "rx-pancuronium": [
    "0.08–0.1 mg/kg IV",
    "Maintenance: 0.01–0.02 mg/kg",
  ],
  "rx-milrinone": [
    "Loading: 50 mcg/kg IV over 10 min",
    "Infusion: 0.375–0.75 mcg/kg/min",
  ],
  "rx-labetalol": [
    "Bolus: 5–20 mg IV q10min (max 300 mg)",
    "Infusion: 1–2 mg/min",
  ],
  "rx-esmolol": [
    "Load 500 mcg/kg IV over 1 min (or 1 mg/kg over 30 s for immediate control)",
    "infusion 50–200 mcg/kg/min for heart rate, up to 250–300 mcg/kg/min for hypertension",
  ],
  "rx-nitroglycerin": [
    "Infusion: 5–400 mcg/min IV",
    "Sublingual: 0.3–0.4 mg",
  ],
  "rx-amiodarone": [
    "VF/pVT: 300 mg IV bolus",
    "Stable VT: 150 mg IV over 10 min",
    "Infusion: 1 mg/min x6h then 0.5 mg/min",
  ],
  "rx-lidocaine-iv": [
    "VF/pVT: 1–1.5 mg/kg IV; Repeat: 0.5–0.75 mg/kg q5–10min",
    "Infusion: 1–4 mg/min",
  ],
  "rx-atropine": [
    "Bradycardia: 1 mg IV, repeat every 3–5 min, max 3 mg (if it fails: epinephrine 2–10 mcg/min or dopamine 5–20 mcg/kg/min)",
    "Reversal: 0.4 mg per 1 mg neostigmine (glycopyrrolate 0.2 mg per 1 mg is usually preferred)",
  ],
  "rx-tranexamic-acid-txa": [
    "Trauma/MTP: 1 g IV over 10 min (within 3hr), then 1 g over 8 hr",
    "Cardiac surgery: 10–100 mg/kg",
    "Orthopedic: 1–2 g IV",
  ],
  "rx-calcium-chloride": [
    "Hyperkalemia/hypocalcemia: 500–1000 mg (5–10 mL of 10%) IV over 5–10 min",
    "Cardiac arrest: 1 g IV",
  ],
  "rx-magnesium-sulfate": [
    "Torsades/VT: 1–2 g IV over 5–20 min",
    "Eclampsia: 4–6 g load then 2 g/hr; Pre-eclampsia: same",
    "Bronchospasm: 2 g IV",
  ],
  "rx-ketamine-analgesic": [
    "Sub-dissociative: 0.1–0.5 mg/kg IV",
    "Infusion: 0.1–0.2 mg/kg/hr",
  ],
  "rx-albuterol-salbutamol": [
    "MDI with spacer: 4–6 puffs (100 mcg each), one at a time, q20–30min ×3 (severe: 6–10 puffs)",
    "Neb: 2.5 mg q20–30min ×3 (severe: 5 mg)",
    "IV not routinely recommended (0.25–0.5 mg over 15 min is not in GINA or Stoelting)",
  ],
  "rx-ipratropium": [
    "MDI with spacer: 4 puffs every 20–30 min up to 3 times (2–4 puffs is not in GINA)",
    "Neb: 0.5 mg (GINA: 0.25 mg) every 20–30 min up to 3 times, with albuterol",
  ],
};

test("S-361: over all 69 pages the rows joined with '; ' are the dose string; 38 pages, 84 rows", () => {
  assert.equal(pages.length, 69);
  for (const p of cut) assert.equal(p.rows!.join("; "), p.v1!.dose, p.id);
  assert.deepEqual(Object.fromEntries(cut.map((p) => [p.id, p.rows])), ROWS);
  assert.deepEqual(cut.map((p) => p.id).sort(), Object.keys(ROW_STARTS).sort(), "every table key is a page");
  assert.equal(cut.length, 38);
  const rows = cut.flatMap((p) => p.rows!);
  assert.equal(rows.length, 84);
  assert.equal(rows.filter((r) => splitUse(r).use).length, 68, "rows that open with their use");
  assert.equal(ROWS["drug-17"].length, 3);
  for (const r of rows) assert.equal(parts(r).join(" "), r);
  // A colon inside brackets is not a use.
  assert.deepEqual(splitUse("IV not routinely recommended (where available: 1 mg)").use, null);
});

test("S-361: a page whose cut would part a dose from its limit, warning or condition keeps its sentence", () => {
  const whole = pages.filter((p) => p.v1 && !p.rows);
  assert.deepEqual(
    whole.filter((p) => clauses(p.v1!.dose).length > 1).map((p) => p.id),
    [
      "drug-11", // epinephrine, until S-152 is answered
      "drug-13",
      "drug-14",
      "drug-16",
      "drug-18",
      "drug-24",
      "drug-26",
      "rx-dexmedetomidine",
      "rx-hydralazine",
      "rx-nicardipine",
      "rx-clevidipine",
      "rx-adenosine",
      "rx-metoprolol-iv",
      "rx-scopolamine-patch",
      "rx-promethazine",
      "rx-protamine",
      "rx-desmopressin-ddavp",
      "rx-sodium-bicarbonate",
      "rx-dantrolene",
      "rx-intralipid-20",
      "rx-ketorolac",
      "rx-acetaminophen-iv-ofirmev",
      "rx-gabapentin",
    ],
  );
  assert.deepEqual(
    whole.filter((p) => clauses(p.v1!.dose).length === 1).map((p) => p.id),
    ["drug-2", "drug-25", "rx-dobutamine", "rx-sodium-nitroprusside", "rx-idarucizumab-praxbind", "rx-metoclopramide"],
  );
  assert.deepEqual(pages.filter((p) => !p.v1).map((p) => p.id), ["drug-27", "drug-28"]);
});

test("S-361: every bold number is the one the whole line draws, and a line has one chip at most", () => {
  const numbers = (s: string) => doseLineRuns(s).filter((r) => r.kind === "hero" || r.kind === "numeral").map((r) => r.text);
  for (const p of cut) {
    // As drawn at the standard text sizes (the whole row) and at the largest (its use above its amount).
    assert.deepEqual(p.rows!.flatMap(numbers), numbers(p.v1!.dose), p.id);
    assert.deepEqual(p.rows!.flatMap(parts).flatMap(numbers), numbers(p.v1!.dose), p.id);
    if (!p.chip) continue;
    const at = chipLineIn(p.rows!, p.chip);
    // The bronchodilators' first dose with a unit is the nebulizer row; a puff's strength is not a dose (S-671).
    // C1.3 (S-123), table procedure: albuterol was in this list. Its inhaler row gives the strength of a puff in
    // brackets ("4–6 puffs (100 mcg each)"), so its count of puffs is the dose and the chip is on the first row.
    assert.equal(at, p.id === "rx-ipratropium" ? 1 : 0, p.id);
    if (p.id === "rx-albuterol-salbutamol") assert.deepEqual(p.chip, { value: "4–6", unit: "puffs", route: "" });
    // The chip is drawn from the row, or from its amount when stacked, so the span must be in both.
    assert.deepEqual(doseChipSpan(p.rows![at])?.chip, p.chip, p.id);
    assert.deepEqual(doseChipSpan(splitUse(p.rows![at]).amount)?.chip, p.chip, p.id);
  }
  // The label rows are propofol's chips; a MAC percentage is not a dose.
  assert.deepEqual(cut.filter((p) => !p.chip).map((p) => p.id), ["drug-1", "drug-20", "drug-21", "drug-22", "drug-23"]);
});

test("S-361: the page draws the rows in place of the line, all open, the chip in its own row only", () => {
  const flat = (f: string) => textOf(f).replace(/\s+/g, " ");
  assert.match(
    flat("drug"),
    /\{page\.rows \? \( <DoseRows rows=\{page\.rows\} noHero=\{page\.labelRows\.length > 0 \|\| page\.chipOn !== null\} chip=\{chipView\} chipRow=\{page\.chipOn === "v1" && chip \? chipLineIn\(page\.rows, chip\) : -1\} \/> \) : \( <DoseLine /,
  );
  const rows = flat("features/DoseLine.tsx").split("export function DoseRows(")[1];
  // Below the largest standard text size a row is one flowing line: in a box of its own a use was left alone ("Neb:").
  assert.match(rows, /const \{ use, amount \} = stacked \? splitUse\(row\) : \{ use: null, amount: row \};/);
  assert.doesNotMatch(rows, /flexWrap|flexDirection|columnGap|maxWidth/);
  // Stacked, the space between rows grows with the text, and none sits between a use and its dose.
  assert.match(rows, /<View style=\{\{ gap: stacked \? 8 \* fontScale : 8 \}\}>/);
  assert.equal(rows.match(/gap:/gi)?.length, 1);
  assert.match(rows, /<DoseLine text=\{use\} noHero \/>/);
  assert.match(rows, /<DoseLine text=\{amount\} noHero=\{noHero\} chip=\{i === chipRow \? chip : undefined\} \/>/);
  // One element per row on the phone, spoken as written.
  assert.match(rows, /Platform\.OS === "web" \? null : \{ accessible: true, accessibilityLabel: row \}/);
  assert.match(rows, /const stacked = fontScale >= ACCESSIBILITY_SCALE;/);
  assert.doesNotMatch(rows, /numberOfLines|onPress|Accordion|slice\(/);
});
