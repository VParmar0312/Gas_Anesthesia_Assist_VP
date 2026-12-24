/**
 * V-D52z, S-148 to S-151, S-155: on the drug pages every dose's source line names sources that give it, each source is
 * named and listed once, and only amounts of drug are drawn as amounts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import { catalog } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { checkedDrugs, drugChecks, drugCheckFor } from "../content/drugChecks";
import { shortCite } from "../content/citeLabel";
import { sources } from "../content/sources";
import { drugPage } from "../features/drugPage";
import { doseLineParts, doseLineRuns, highlightParts, keepTogether } from "../utils/highlight";

const pages = [
  ...drugReferences.map((d) => drugPage({ drug: d })),
  ...catalog
    .filter((e) => e.id.startsWith("rx-"))
    .map((e) => drugPage({ entry: e, v1: checkedDrugs.find((d) => d.name === e.title)! })),
];
const page = (id: string) => pages.find((p) => p.id === id)!;
const boxes = (p: (typeof pages)[number]) => [...p.sections, ...(p.contraindications ? [p.contraindications] : [])];
const citeLines = (p: (typeof pages)[number]) => [p.labelCite, p.v1Cite, ...boxes(p).map((s) => s.cite)].filter((c) => c !== null);
const drug = (name: string) => checkedDrugs.find((d) => d.name === name)!;

test("S-155: on all 69 pages a section that holds a dose has a source line, and Sources lists each id once", () => {
  assert.equal(pages.length, 69);
  // An amount of a drug by mass, volume or units: an inhaled concentration (%, MAC) in a note is out of this test's scope.
  const dose = /\d\s?(?:mcg|mg|g|mL|units?|mEq)(?![A-Za-z])(?!\/L)/;
  // Read by hand: a creatinine clearance and a count of red cell units are not doses.
  const notADose = ["rx-desmopressin-ddavp Contraindications", "rx-calcium-chloride Clinical notes"];
  const bare = pages.flatMap((p) =>
    boxes(p)
      .filter((s) => !s.fact && !s.cite && dose.test(s.text))
      .map((s) => `${p.id} ${s.title}`),
  );
  assert.deepEqual(bare.sort(), notADose.sort());
  for (const p of pages) assert.equal(new Set(p.sources).size, p.sources.length, `${p.id}: ${p.sources.join(", ")}`);
  for (const c of drugChecks)
    for (const id of Object.values(c.fieldSources ?? {}).flat()) {
      assert.ok(sources[id], `${c.name}: ${id} registered`);
      assert.ok(c.sources.includes(id), `${c.name}: ${id} is in the page's Sources list`);
    }
  // The one Contraindications box that holds a dose draws its line.
  assert.match(textOf("features/DrugDetail.tsx"), /<Cite line=\{page\.contraindications\.cite\} \/>/);
});

test("V-D52z, S-150, S-155: the source a line names has the number in its record", () => {
  // Page name, the shown amount, the source named for it, and that source's own record of it.
  const rows: [string, "dose" | "pediatricDose" | "notes" | "contraindications", RegExp, string, RegExp][] = [
    ["Meperidine (Demerol)", "dose", /12\.5–25 mg IV/, "ehrenwerth2-ch14", /meperidine 12\.5–25 mg IV for shivering/],
    ["Atropine", "dose", /dopamine 5–20 mcg\/kg\/min/, "aha2025-acls", /dopamine infusion 5–20 mcg\/kg\/min/],
    ["Atropine", "dose", /0\.4 mg per 1 mg neostigmine/, "mm7-ch12", /atropine 0\.4 mg/],
    ["Atropine", "pediatricDose", /minimum 0\.1 mg .*max 0\.5 mg/, "aha2025-pals", /minimum dose 0\.1 mg, maximum single dose 0\.5 mg/],
    ["Atropine", "notes", /Minimum dose 0\.1 mg/, "aha2025-pals", /minimum dose 0\.1 mg/],
    ["Epinephrine", "pediatricDose", /ACLS: 0\.01 mg\/kg IV/, "aha2025-pals", /epinephrine IV\/IO 0\.01 mg\/kg/],
    ["Clevidipine", "dose", /usual 4–6 mg\/h/, "label-cleviprex", /about 4–6 mg\/h/],
    ["Acetaminophen IV (Ofirmev)", "pediatricDose", /neonates ≥ 32 wk/, "label-ofirmev", /32 weeks or more/],
    ["Albuterol (Salbutamol)", "dose", /4–6 puffs .*q20–30min ×3 \(severe: 6–10 puffs\); Neb: 2\.5 mg q20–30min ×3 \(severe: 5 mg\)/, "gina2026", /20–30 min apart, up to 3 times: 4–6 puffs or 2\.5 mg nebulized if moderate, 6–10 puffs or 5 mg/],
    ["Albuterol (Salbutamol)", "pediatricDose", /≥ 6 y: 4–6 puffs, or 2\.5 mg nebulized, q20–30min ×3 \(severe: 6–10 puffs, or 5 mg\)/, "gina2026", /From 6 years up .*6–10 puffs or 5 mg nebulized if severe/],
    ["Ipratropium", "dose", /4 puffs .*\(GINA: 0\.25 mg\)/, "gina2026", /ipratropium 4 puffs of 20 mcg or 0\.25 mg nebulized/],
    ["Epinephrine", "dose", /ACLS: 1 mg IV q3–5min/, "aha2025-acls", /epinephrine 1 mg IV\/IO every 3–5 min/],
    ["Vasopressin", "notes", /40 units/, "lit-wenzel2004", /40 IU/],
    ["Vasopressin", "notes", /no overall benefit in trials/, "lit-mentzelopoulos2012", /did not improve .* overall/],
    ["Lidocaine (IV)", "notes", /1–1\.5 mg\/kg/, "barash9-ch55", /lidocaine 0\.5–1\.5 mg\/kg/],
    ["Metoclopramide", "notes", /diphenhydramine 25–50 mg/, "mm7-ch17", /diphenhydramine 25–50 mg/],
    ["Metoclopramide", "notes", /diphenhydramine 25–50 mg/, "label-metoclopramide", /diphenhydramine 50 mg IM/],
    ["Ketorolac", "notes", /~10 mg morphine/, "lit-spindler1990", /morphine 10 mg/],
    ["Sodium Nitroprusside", "notes", />2 mcg\/kg\/min/, "label-nipride", /above 2 mcg\/kg\/min/],
    ["Idarucizumab (Praxbind)", "contraindications", /4 g of sorbitol/, "label-praxbind", /4 g of sorbitol/],
    ["Dantrolene", "notes", /20 mg vial with 60 mL/, "label-dantrium-iv", /20 mg vial .*60 mL/],
    ["Lorazepam", "notes", /4 mg IV at 2 mg\/min/, "label-lorazepam-inj", /4 mg slowly \(2 mg\/min\)/],
    ["Morphine", "notes", /0\.2–1 mg/, "label-duramorph", /0\.2-1 mg/],
    // S-673: the sources that name the salt; the label gives a volume of "5% solution" and no salt.
    ["Magnesium Sulfate", "notes", /calcium gluconate 1 g/, "gaba3e", /calcium gluconate 1 g IV over 3 min/],
    ["Magnesium Sulfate", "notes", /calcium gluconate 1 g/, "chestnut6-ch35", /calcium gluconate 1 g IV over 10 min/],
  ];
  for (const [name, field, shown, id, record] of rows) {
    const c = drugCheckFor(name)!;
    assert.match(drug(name)[field] ?? "", shown, `${name} ${field}`);
    assert.ok((c.fieldSources?.[field as "notes"] ?? c.doseSources ?? []).includes(id), `${name} ${field}: names ${id}`);
    assert.match(sources[id].scope, record, `${id}: record`);
  }
  // No source read gives an IV albuterol dose: the page says so, and it is on the list of what is not verified.
  assert.match(drug("Albuterol (Salbutamol)").dose, /0\.25–0\.5 mg over 15 min is not in GINA or Stoelting/);
  assert.ok(drugCheckFor("Albuterol (Salbutamol)")!.notVerified.some((n) => /^IV 0\.25–0\.5 mg/.test(n)));
  assert.ok(drugCheckFor("Ipratropium")!.notVerified.some((n) => /^Adult MDI 2–4 puffs \(GINA gives 4/.test(n)));
  // drug-11's label text covers anaphylaxis, adult arrest and LAST, so its line names a source for each.
  assert.equal(page("drug-11").labelCite, "Source: Resuscitation Council UK · AHA 2025 ACLS · ASRA");
});

test("S-150: hydralazine's pediatric dose per injection is the label's daily dose in four to six parts", () => {
  const one = (n: number) => Math.round(n * 10) / 10;
  const text = drug("Hydralazine").pediatricDose!;
  const [, low, high, perLow, perHigh] =
    /^([\d.]+)–([\d.]+) mg\/kg daily in four to six divided doses, about ([\d.]+)–([\d.]+) mg\/kg a dose/.exec(text)!;
  assert.deepEqual([low, high], ["1.7", "3.5"]);
  assert.equal(Number(perLow), one(1.7 / 6));
  assert.equal(Number(perHigh), one(3.5 / 4));
});

test("S-151: no two source ids name the same DailyMed document", () => {
  const byDocument = new Map<string, string[]>();
  for (const s of Object.values(sources)) {
    const setid = /setid=([0-9a-f-]+)/i.exec(s.url)?.[1].toLowerCase();
    if (setid) byDocument.set(setid, [...(byDocument.get(setid) ?? []), s.id]);
  }
  assert.ok(byDocument.size > 60);
  assert.deepEqual([...byDocument.values()].filter((ids) => ids.length > 1), []);
  for (const [key, s] of Object.entries(sources)) assert.equal(s.id, key);
});

test("S-149: a source line hides no name behind a count and names a book once; label names follow one rule", () => {
  for (const p of pages)
    for (const line of citeLines(p)) {
      assert.doesNotMatch(line, /\+\d/, `${p.id}: ${line}`);
      const books = line.replace(/^[^:]+: /, "").split(" · ").map((n) => n.replace(/ ch [\d, ]+$/, ""));
      assert.equal(new Set(books).size, books.length, `${p.id}: ${line}`);
    }
  assert.equal(page("rx-pancuronium").v1Cite, "Checked against: M&M 7e ch 11, 12 · Barash 9e ch 21");
  // A brand (the title gives its generic in brackets after it) is written as a name, a generic in small letters.
  let labels = 0;
  for (const s of Object.values(sources)) {
    const name = /^FDA label \((.+)\)$/.exec(s.short ?? "")?.[1];
    if (!name) continue;
    labels++;
    const first = name.split(" ")[0];
    const title = s.title.replace(" (DailyMed)", "");
    assert.ok(title.toLowerCase().includes(first.toLowerCase()), `${s.id}: "${name}" is in "${s.title}"`);
    const brand = new RegExp(`${first}[\\w ]* \\(`, "i").test(title);
    assert.match(first, brand ? /^[A-Z][a-z]+$/ : /^[a-z]+$/, `${s.id}: ${name}`);
  }
  assert.ok(labels > 60);
  assert.equal(shortCite("label-duramorph"), "FDA label (Duramorph)");
  // The page says what its two line openings mean.
  assert.match(textOf("content/citeLabel.ts"), /“Source” is where a dose comes from\. “Checked against” is what a dose was compared with, or corrected to\./);
  // Both happen under that opening: a corrected dose and one that was only compared.
  const underChecked = checkedDrugs.filter((d) => d.pediatricDose).map((d) => !!drugCheckFor(d.name)!.corrections.pediatricDose);
  assert.ok(underChecked.includes(true) && underChecked.includes(false));
  assert.match(textOf("features/DrugDetail.tsx"), /\{comparesDose \? <Cite line=\{CITE_KEY\} \/> : null\}/);
});

const amounts = (text: string, doseText = false) => highlightParts(text, doseText).filter((p) => p.amount).map((p) => p.text);

test("S-148: only amounts of drug take the numeral role; ages, weights, times and levels are running text", () => {
  assert.deepEqual(amounts("ACLS: 1 mg IV q3–5min"), ["1 mg"]);
  assert.deepEqual(amounts(drug("Acetaminophen IV (Ofirmev)").pediatricDose!), [
    "15 mg/kg", "75 mg/kg", "15 mg/kg", "60 mg/kg", "12.5 mg/kg", "50 mg/kg",
  ]);
  assert.deepEqual(amounts("120 mg/day (60 mg/day if ≥ 65 y, < 50 kg or renal impairment)"), ["120 mg", "60 mg"]);
  assert.deepEqual(amounts("MAC: 6.0% (45 years; label Table 1 gives 7.3% at 25 and 5.2% at 70)", true), ["6.0%", "7.3%", "5.2%"]);
  assert.deepEqual(amounts("at least 3 hours before; repeat after 24–48 hours; 6 and 12 hours"), []);
  assert.deepEqual(amounts("2, 4 and 16 mg/kg"), ["2", "4", "16 mg/kg"]);
  // A level or a threshold is not an amount; a ceiling is.
  assert.deepEqual(amounts("K+ up 0.5 mEq/L; Hb 7 g/dL; clearance < 50 mL/min; cyanide >2 mcg/kg/min"), []);
  assert.deepEqual(amounts("most need ≤ 16 mg/h"), ["16 mg/h"]);
  // In a dose line the same numbers are plain, and still never part from their units.
  assert.deepEqual(
    doseLineParts(drug("Acetaminophen IV (Ofirmev)").dose).filter((p) => p.kind !== "plain").map((p) => p.text),
    ["1000", "650", "4", "15", "12.5", "75"],
  );
  const drawn = doseLineRuns(drug("Acetaminophen IV (Ofirmev)").dose).map((r) => r.text).join("");
  assert.match(drawn, /≥\u00A050\u00A0kg/);
  assert.match(drawn, /15\u2060-\u2060min infusion/);
  assert.match(drawn, /at least 4\u00A0h apart/);
  // A unit with "per day" is one run, which the phone holds whole at its slashes (S-503).
  assert.ok(doseLineRuns(drug("Acetaminophen IV (Ofirmev)").dose).some((r) => r.kind === "unit" && r.text === "\u00A0mg/kg/day"));
  // The words never change.
  const plain = (s: string) => s.replace(/\u2060/g, "").replace(/\u00A0/g, " ");
  for (const d of checkedDrugs) {
    assert.equal(plain(doseLineRuns(d.dose).map((r) => r.text).join("")), d.dose, d.name);
    assert.equal(plain(keepTogether(highlightParts(d.notes)).map((p) => p.text).join("")), d.notes, d.name);
  }
  // Only the drug page asks for this: a checklist or a crisis step still marks its times and pressures.
  assert.match(textOf("features/DrugDetail.tsx"), /numeral=\{dose \? "dose" : "amounts"\}/);
  assert.match(textOf("features/DrugDetail.tsx"), /<Body text=\{s\.text\} dose=\{\/\^Pediatric\/\.test\(s\.title\)\} \/>/);
  assert.match(textOf("features/CaseChecklist.tsx"), /highlightParts\(s, numeral === "dose"\)/);
  assert.match(textOf("features/CaseChecklist.tsx"), /p\.strong && typeof numeral === "string" && !p\.amount \?/);
});

test("S-148: in running text a percent, a MAC, a gas flow, a clearance, red cells and a blood level are no amounts", () => {
  // A rate of infusion and a strength still are (review of 24 Dec 2026).
  for (const text of [
    "Creatinine clearance below 50 mL/min; hyponatremia",
    "a creatinine clearance of 5 mL/min",
    "Per 4 units pRBC in MTP",
    "about 1.3 MAC prevents movement in 95% of patients, down 6% per decade",
    "not exceed 2 MAC-hours at flows of 1 to under 2 L/min",
    "(95% CI 5.0–8.4); death (14.5% vs 16.0%); 37% iodine",
    "plasma levels of 1–5 mcg/mL; above 5 mcg/mL CNS stimulation, seizures at 5–10 mcg/mL",
  ])
    assert.deepEqual(amounts(text), [], text);
  assert.deepEqual(amounts("limits hypertonic solution to 10 mL/min and 8 mEq/kg/day"), ["10 mL/min", "8 mEq"]);
  assert.deepEqual(amounts("dilute the 10 mg/mL ampule to 100 mcg/mL"), ["10 mg/mL", "100 mcg/mL"]);
  assert.deepEqual(amounts("Per 100 units heparin"), ["100 units"]);
});

test("S-148: a dose's ceiling after \"<\" is an amount", () => {
  // A mass after "<" is a dose's ceiling; a weight there, and what follows ">", are thresholds.
  assert.deepEqual(amounts(page("drug-4").sections.find((s) => s.key === "pediatrics")!.text), [
    "0.05–0.1 mg/kg", "6 mg", "0.025–0.05 mg/kg", "10 mg", "0.3–0.5 mg/kg",
  ]);
});

test("S-148, V-D52z: a count of puffs is not drawn as milligrams", () => {
  assert.deepEqual(amounts(drug("Albuterol (Salbutamol)").pediatricDose!), ["100 mcg", "2.5 mg", "2.5 mg", "5 mg"]);
  assert.deepEqual(amounts(drug("Albuterol (Salbutamol)").dose), ["100 mcg", "2.5 mg", "5 mg", "0.25–0.5 mg"]);
});

test("S-148: over every body of the 69 pages only amounts are marked, and no dose is left out", () => {
  const plainDoses: string[] = [];
  for (const p of pages)
    for (const [text, doseText] of [
      ...boxes(p).map((s) => [s.text, /^Pediatric/.test(s.title)] as const),
      ...[...p.textbooks.map((b) => b.body), p.context ?? "", p.labelDose ?? "", p.v1?.maxDose ?? ""].map((t) => [t, false] as const),
    ]) {
      let at = 0;
      for (const part of highlightParts(text, doseText)) {
        const before = text.slice(0, at);
        at += part.text.length;
        const where = `${p.id}: ${before.slice(-30)}[${part.text}]${text.slice(at, at + 20)}`;
        if (part.amount) {
          if (!doseText) assert.doesNotMatch(part.text, /%|MAC/, where);
          assert.doesNotMatch(part.text, /(?<!m)L\/min$|kg$(?<!\/kg)|\b(?:h|min|days?|weeks?|months?|years?)$(?<!\/(?:h|min))/, where);
          assert.doesNotMatch(before.slice(-30) + part.text, /clearance[^.;]*mL\/min$/, where);
          assert.doesNotMatch(text.slice(at), /^ (?:pRBC|red cells)/, where);
        } else if (part.strong && /\d ?(?:mcg|mg|g|units?|mEq)(?:\/(?:kg|min|h))*$/.test(part.text)) plainDoses.push(`${p.id} ${part.text}`);
      }
    }
  assert.deepEqual(plainDoses, ["rx-sodium-nitroprusside 2 mcg/kg/min", "rx-calcium-chloride 4 units"]);
  // An inhaled agent's pediatric doses keep the role its adult line has.
  for (const id of ["drug-20", "drug-21", "drug-22", "drug-23"]) {
    const child = page(id).sections.find((s) => s.key === "pediatrics")!.text;
    assert.ok(amounts(child, true).some((a) => a.endsWith("%")), id);
  }
});
