/** Phase V (V-drug induction and sedation agents): checks against M&M 7e ch 9 and Barash 9e ch 19. */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { allDrugs } from "../content/appstore/drugs.v1";
import {
  checkedDrug,
  checkedDrugs,
  drugCheckFor,
  drugChecks,
} from "../content/drugChecks";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { sources } from "../content/sources";
import { catalog } from "../content/catalog";

test("every check names a v1 monograph, cites registered textbook sources and says what it did not verify", () => {
  assert.deepEqual(
    drugChecks.map((c) => c.name),
    [
      "Propofol",
      "Etomidate",
      "Ketamine",
      "Midazolam",
      "Dexmedetomidine",
      "Lorazepam",
      "Fentanyl",
      "Sufentanil",
      "Remifentanil",
      "Morphine",
      "Hydromorphone",
      "Alfentanil",
      "Methadone",
      "Meperidine (Demerol)",
      "Succinylcholine",
      "Rocuronium",
      "Cisatracurium",
      "Vecuronium",
      "Pancuronium",
      "Neostigmine",
      "Sugammadex",
      "Epinephrine",
      "Phenylephrine",
      "Ephedrine",
      "Vasopressin",
      "Norepinephrine",
      "Dobutamine",
      "Milrinone",
      "Labetalol",
      "Esmolol",
      "Hydralazine",
      "Nicardipine",
      "Clevidipine",
      "Nitroglycerin",
      "Sodium Nitroprusside",
      "Amiodarone",
      "Lidocaine (IV)",
      "Adenosine",
      "Atropine",
      "Metoprolol (IV)",
      "Sevoflurane",
      "Desflurane",
      "Isoflurane",
      "Nitrous Oxide",
      "Ondansetron",
      "Dexamethasone",
      "Metoclopramide",
      "Droperidol",
      "Scopolamine (Patch)",
      "Promethazine",
      "Flumazenil",
      "Naloxone",
      "Idarucizumab (Praxbind)",
      "Tranexamic Acid (TXA)",
      "Protamine",
      "Desmopressin (DDAVP)",
      "Calcium Chloride",
      "Sodium Bicarbonate",
      "Magnesium Sulfate",
      "Dantrolene",
      "Intralipid 20%",
      "Ketorolac",
      "Acetaminophen IV (Ofirmev)",
      "Gabapentin",
      "Ketamine (analgesic)",
      "Albuterol (Salbutamol)",
      "Ipratropium",
    ],
  );
  for (const c of drugChecks) {
    assert.ok(
      allDrugs.some((d) => d.name === c.name),
      c.name,
    );
    for (const s of c.sources) assert.ok(sources[s], `${c.name}: ${s}`);
    assert.ok(c.textbook.length >= 1, c.name);
    for (const t of c.textbook)
      assert.match(
        t.body,
        /\b(M&M|Barash|Stoelting)\b/,
        `${c.name}: ${t.title} names its book`,
      );
  }
});

test("only the contradicted v1 values change; the v1 file stays verbatim as history", () => {
  const changed = drugChecks
    .filter((c) => Object.keys(c.corrections).length)
    .map((c) => c.name);
  // D-86 (owner, 16 Dec 2026): sourced values replace the v1 text on the drug screens; each is a Corrections row.
  assert.deepEqual(changed, [
    "Propofol",
    "Etomidate",
    "Midazolam",
    "Dexmedetomidine",
    "Lorazepam",
    "Morphine",
    "Methadone",
    "Meperidine (Demerol)",
    "Succinylcholine",
    "Neostigmine",
    "Sugammadex",
    "Epinephrine",
    "Ephedrine",
    "Vasopressin",
    "Dobutamine",
    "Milrinone",
    "Esmolol",
    "Hydralazine",
    "Clevidipine",
    "Nitroglycerin",
    "Amiodarone",
    "Adenosine",
    "Atropine",
    "Metoprolol (IV)",
    "Sevoflurane",
    "Desflurane",
    "Isoflurane",
    "Dexamethasone",
    "Droperidol",
    "Scopolamine (Patch)",
    "Flumazenil",
    "Naloxone",
    "Idarucizumab (Praxbind)",
    "Tranexamic Acid (TXA)",
    "Protamine",
    "Desmopressin (DDAVP)",
    "Dantrolene",
    "Intralipid 20%",
    "Ketorolac",
    "Acetaminophen IV (Ofirmev)",
    "Gabapentin",
    "Albuterol (Salbutamol)",
    "Ipratropium",
  ]);
  // V-D52a (D-52): CRASH-2 regimen and the ASRA lipid bolus rate; v1 text stays verbatim beside them.
  const txa = checkedDrugs.find((d) => d.name === "Tranexamic Acid (TXA)")!;
  assert.match(
    txa.dose,
    /1 g IV over 10 min \(within 3hr\), then 1 g over 8 hr/,
  );
  const lipid = checkedDrugs.find((d) => d.name === "Intralipid 20%")!;
  assert.match(lipid.dose, /bolus over 2–3 min/);
  assert.match(lipid.dose, /max 12 mL\/kg/);
  assert.match(
    allDrugs.find((d) => d.name === "Intralipid 20%")!.dose,
    /over 1 min/,
    "v1 text kept verbatim",
  );
  const v1Propofol = allDrugs.find((d) => d.name === "Propofol")!;
  assert.match(
    v1Propofol.dose,
    /25–75 mcg\/kg\/min \(TIVA\)/,
    "v1 text kept verbatim",
  );
  const propofol = checkedDrug(v1Propofol);
  assert.match(
    propofol.dose,
    /100–200 mcg\/kg\/min \(maintenance of general anesthesia, TIVA\)/,
  );
  assert.match(propofol.dose, /25–75 mcg\/kg\/min \(sedation\)/);
  assert.equal(propofol.pediatricDose, v1Propofol.pediatricDose);
  const etomidate = checkedDrugs.find((d) => d.name === "Etomidate")!;
  assert.doesNotMatch(etomidate.interactions!, /does not inhibit CYP/);
  assert.match(etomidate.interactions!, /CYP11B1/);
  // Every v1 drug is now checked; a drug with no check still passes through unchanged.
  const synthetic = { ...allDrugs[0], name: "Synthetic unchecked drug" };
  assert.equal(checkedDrug(synthetic), synthetic);
  assert.equal(
    allDrugs.filter((d) => !drugCheckFor(d.name)).length,
    0,
    "every v1 monograph has a check",
  );
});

test("library entries carry the corrected text, the textbook sections and the citations", () => {
  const entries = catalog.filter((e) => e.kind === "drug");
  const withCheck = entries.filter((e) =>
    e.learn.some((l) => l.title.startsWith("Textbook:")),
  );
  assert.ok(withCheck.length >= 1);
  for (const e of withCheck) {
    const check = drugCheckFor(e.title)!;
    for (const id of check.sources)
      assert.ok(e.sources.includes(id), `${e.id}: ${id}`);
  }
  const all = JSON.stringify(catalog);
  assert.doesNotMatch(all, /25–75 mcg\/kg\/min \(TIVA\)/);
  assert.doesNotMatch(all, /does not inhibit CYP enzymes/);
  assert.ok(drugCheckFor("Lorazepam"));
  const atropine = checkedDrugs.find((d) => d.name === "Atropine")!;
  assert.match(atropine.dose, /0\.4 mg per 1 mg neostigmine/);
  assert.doesNotMatch(atropine.dose, /Reversal: 0\.2 mg per 1 mg neostigmine/);
  const gaba = checkedDrugs.find((d) => d.name === "Gabapentin")!;
  assert.doesNotMatch(gaba.dose, /600–1200 mg/);
  assert.match(gaba.dose, /no more than 300 mg PO/);
  const neo = checkedDrugs.find((d) => d.name === "Neostigmine")!;
  assert.doesNotMatch(
    neo.notes,
    /Requires TOF ≥2 twitches \(T2\) for adequate reversal/,
  );
  assert.match(neo.notes, /ratio ≥ 0\.4/);
  assert.match(
    allDrugs.find((d) => d.name === "Neostigmine")!.notes,
    /Requires TOF ≥2 twitches/,
    "v1 kept verbatim",
  );
});

test("V-D52f2 (D-52): sugammadex dose follows the depth of block; v1 text kept verbatim", () => {
  const v1 = allDrugs.find((d) => d.name === "Sugammadex")!;
  assert.match(
    v1.dose,
    /Routine reversal \(TOF ≥2\): 2–4 mg\/kg IV/,
    "v1 text kept verbatim",
  );
  const checked = checkedDrug(v1);
  assert.match(checked.dose, /TOF count ≥ 2\): 2 mg\/kg IV/);
  assert.match(checked.dose, /post-tetanic count ≥ 1\): 4 mg\/kg IV/);
  assert.match(checked.dose, /immediate reversal: 16 mg\/kg IV/);
  const check = drugChecks.find((c) => c.name === "Sugammadex")!;
  for (const id of ["barash9-ch21", "lit-abrishami2009", "lit-hristovska2017"])
    assert.ok(check.sources.includes(id), id);
});

test("V-D52f7 (D-52): metoclopramide, flumazenil and naloxone show a cited adopted view; v1 values unchanged", () => {
  const follows = (name: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows"));
  assert.match(follows("Metoclopramide")!.body, /at least 1–2 min for 10 mg/);
  assert.match(follows("Metoclopramide")!.body, /M&M 7e ch 17 advises 5 min/);
  assert.match(follows("Flumazenil")!.body, /Up to 1 mg holds consciousness/);
  assert.match(follows("Flumazenil")!.body, /was the overdose ceiling/);
  assert.match(follows("Naloxone")!.body, /60–120 min/);
  for (const [name, ids] of [
    ["Flumazenil", ["lit-brogden1988", "lit-sage1988", "label-flumazenil"]],
    ["Naloxone", ["lit-saari2024", "lit-isoardi2024"]],
  ] as const) {
    const check = drugChecks.find((c) => c.name === name)!;
    for (const id of ids)
      assert.ok(check.sources.includes(id), `${name}: ${id}`);
  }
  // V-D52t (run 144) corrected the pediatric line from the label; the adult doses and notes are still v1's.
  assert.deepEqual(
    Object.keys(drugChecks.find((c) => c.name === "Naloxone")!.corrections),
    ["pediatricDose"],
    "Naloxone: only the pediatric line changed",
  );
  // D-86 (item 341): reversal stops at 1 mg per course; 3–5 mg is the label's overdose ceiling.
  const flu = drugChecks.find((c) => c.name === "Flumazenil")!.corrections.dose!;
  assert.match(flu, /max 1 mg per course/);
  assert.match(flu, /≤ 3 mg per hour/);
  assert.match(flu, /Benzodiazepine overdose: usually 1–3 mg, rarely up to 5 mg/);
  assert.deepEqual(
    drugChecks.find((c) => c.name === "Metoclopramide")!.corrections,
    {},
  );
});

test("V-D52f8 (D-52): analgesic ketamine shows the ASRA 2018 ceilings as Gas's adopted view; v1 dose unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Ketamine (analgesic)")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /0\.35 mg\/kg/);
  assert.match(follows.title, /1 mg\/kg\/h/);
  assert.match(follows.body, /Barash 9e ch 55/);
  assert.ok(check.sources.includes("lit-schwenk2018"));
  assert.deepEqual(check.corrections, {});
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const v1 = allDrugs.find((d) => d.name === "Ketamine (analgesic)")!;
  assert.equal(v1.dose, "Sub-dissociative: 0.1–0.5 mg/kg IV; Infusion: 0.1–0.2 mg/kg/hr");
});

test("V-D52f8 (D-52): gabapentin shows the Verret 2020 meta-analysis as Gas's adopted view", () => {
  const check = drugChecks.find((c) => c.name === "Gabapentin")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /not routinely for postoperative pain/);
  assert.match(follows.body, /Barash 9e ch 55/);
  assert.match(follows.body, /no effect at 72 h or on chronic postsurgical pain/);
  assert.ok(check.sources.includes("lit-verret2020"));
});

test("V-D52f1 (D-52): meperidine, ketamine IM and midazolam premedication show a cited adopted view; v1 doses unchanged", async () => {
  const follows = (name: string) =>
    drugChecks.find((c) => c.name === name)!.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows("Meperidine (Demerol)").title, /12\.5–25 mg IV for shivering/);
  assert.match(follows("Meperidine (Demerol)").body, /number needed to treat of 1\.3/);
  assert.match(follows("Ketamine").title, /4–6 mg\/kg IM/);
  assert.match(follows("Ketamine").body, /under 3 mg\/kg/);
  assert.match(follows("Midazolam").title, /0\.02–0\.04 mg\/kg IV/);
  for (const [name, id] of [
    ["Meperidine (Demerol)", "lit-kranke2002"],
    ["Ketamine", "lit-green2009"],
  ] as const)
    assert.ok(drugChecks.find((c) => c.name === name)!.sources.includes(id), `${name}: ${id}`);
  // Ketamine's doses still stand; V-D52u (run 144) corrected four midazolam fields from the label.
  assert.deepEqual(drugChecks.find((c) => c.name === "Ketamine")!.corrections, {});
  assert.deepEqual(
    Object.keys(drugChecks.find((c) => c.name === "Midazolam")!.corrections).sort(),
    ["contraindications", "dose", "notes", "pediatricDose"],
  );
  // D-86 (item 344): the shivering dose follows M&M ch 10 and Kranke 2002.
  assert.equal(
    drugChecks.find((c) => c.name === "Meperidine (Demerol)")!.corrections.dose,
    "Shivering: 12.5–25 mg IV (25 mg is the studied dose); Analgesic: 0.5–1 mg/kg IM/IV",
  );
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const dose = (n: string) => allDrugs.find((d) => d.name === n)!.dose;
  assert.equal(dose("Meperidine (Demerol)"), "25–50 mg IV for shivering; Analgesic: 0.5–1 mg/kg IM/IV");
  assert.equal(dose("Ketamine"), "1–2 mg/kg IV; 4–6 mg/kg IM (induction); 0.1–0.5 mg/kg IV (analgesia)");
  assert.equal(dose("Midazolam"), "0.01–0.05 mg/kg IV (premedication); 0.02–0.1 mg/kg IV (sedation)");
});

test("V-D52f3 (D-52): epinephrine, norepinephrine and vasopressin show a cited adopted view; the v1 file stays verbatim", async () => {
  const follows = (name: string) =>
    drugChecks.find((c) => c.name === name)!.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows("Epinephrine").title, /IM 0\.01 mg\/kg, up to 0\.5 mg/);
  assert.match(follows("Epinephrine").body, /0\.15 mg at 1–5 years, 0\.3 mg at 6–12 years/);
  assert.match(follows("Norepinephrine").title, /about 6 mcg/);
  assert.match(follows("Vasopressin").body, /4,475 adults/);
  for (const [name, ids] of [
    ["Epinephrine", ["lit-cardona2020", "lit-holden2018"]],
    ["Norepinephrine", ["lit-onwochei2017", "lit-holden2018"]],
    ["Vasopressin", ["lit-mentzelopoulos2012", "lit-holmberg2022"]],
  ] as const) {
    const check = drugChecks.find((c) => c.name === name)!;
    for (const id of ids) assert.ok(check.sources.includes(id), `${name}: ${id}`);
    if (name === "Norepinephrine") assert.deepEqual(check.corrections, {}, name);
  }
  // D-86 (V-D52f3): this row changed only vasopressin's ACLS note. V-D52u (run 144) then added the label's infusion
  // ranges and pediatric line to vasopressin and the label's pediatric IM cap to epinephrine.
  const vaso = drugChecks.find((c) => c.name === "Vasopressin")!;
  assert.deepEqual(Object.keys(vaso.corrections).sort(), ["dose", "notes", "pediatricDose"]);
  assert.match(vaso.corrections.notes!, /not on the AHA 2025 algorithm/);
  assert.doesNotMatch(vaso.corrections.notes!, /replaces first\/second dose/);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const dose = (n: string) => allDrugs.find((d) => d.name === n)!.dose;
  assert.equal(dose("Epinephrine"), "Bolus: 10–20 mcg IV; Anaphylaxis: 0.3–0.5 mg IM; ACLS: 1 mg IV q3–5min; Infusion: 0.01–0.3 mcg/kg/min");
  assert.equal(dose("Norepinephrine"), "Bolus: 4–12 mcg IV; Infusion: 0.02–0.3 mcg/kg/min");
  assert.equal(dose("Vasopressin"), "Bolus: 1–4 units IV; Infusion: 0.01–0.04 units/min");
});

test("V-D52f6 (D-52): sevoflurane shows Barash 9e ch 18 on compound A and low flow; v1 text unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Sevoflurane")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /low flows are safe for the kidneys/);
  assert.match(follows.body, /Barash 9e ch 18/);
  assert.match(follows.body, /0\.5–1 L\/min/);
  assert.ok(check.sources.includes("barash9-ch18"));
  // V-D52u (run 144) corrected the pediatric MAC line and the compound A flow rule from the FDA label.
  assert.deepEqual(Object.keys(check.corrections).sort(), ["notes", "pediatricDose"]);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  assert.match(allDrugs.find((d) => d.name === "Sevoflurane")!.notes, /Compound A with soda lime at very low flows \(<1 L\/min\)/);
});

test("V-D52q: no user-facing textbook note says 'v1'", () => {
  for (const check of drugChecks)
    for (const t of check.textbook) {
      assert.doesNotMatch(t.title, /\bv1\b/, `${check.name}: ${t.title}`);
      assert.doesNotMatch(t.body, /\bv1\b/, `${check.name}: ${t.title}`);
    }
});

test("V-D52p: v1 library textbook titles keep units, acronyms and the app's name", async () => {
  const { textbookSectionTitle } = await import("../content/appstore/library");
  assert.equal(textbookSectionTitle("Doses"), "Textbook: doses");
  assert.equal(
    textbookSectionTitle(
      "Gas follows: bolus over 2–3 min, up to about 12 mL/kg",
    ),
    "Textbook: Gas follows: bolus over 2–3 min, up to about 12 mL/kg",
  );
  assert.equal(
    textbookSectionTitle("Malignant hyperthermia"),
    "Textbook: malignant hyperthermia",
  );
  const { catalog } = await import("../content/catalog");
  const titles = catalog
    .flatMap((e) => (e.learn ?? []).map((l) => l.title))
    .filter((t) => t.startsWith("Textbook: "));
  assert.ok(titles.length > 0);
  assert.ok(
    !titles.some((t) => /ml\/kg|\bmh\b|gas follows/.test(t)),
    "no lowercased units, acronyms or app name",
  );
});

test("V-D52p: drug-check titles name no internal row or decision ids", () => {
  for (const c of drugChecks)
    for (const t of c.textbook)
      assert.doesNotMatch(
        t.title,
        /\b[A-Z]-D?\d{2}[a-z]?\d*\b/,
        `${c.name}: ${t.title}`,
      );
});

test("V-D52f5 (D-52): amiodarone half-life shows a cited adopted view; v1 duration unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Amiodarone")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /half-life of weeks, longest after long-term use/);
  assert.match(follows.body, /9–36 days \(Nexterone\)/);
  assert.match(follows.body, /about 53 days/);
  assert.match(follows.body, /3\.2–79\.7 h/);
  for (const id of ["lit-latini1984", "lit-gillis1984", "lit-somani1989"]) assert.ok(check.sources.includes(id), id);
  assert.ok(!check.notVerified.some((n) => /Half-life/.test(n)), "half-life no longer listed as unverified");
  // D-86 (item 349): the duration names single-dose and long-term half-lives from the two labels.
  assert.equal(
    check.corrections.duration,
    "Days–weeks: t½ 9–36 days after one IV dose; about 53 days (most 40–55 days) after long-term oral use",
  );
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  assert.equal(allDrugs.find((d) => d.name === "Amiodarone")!.duration, "Days–weeks (t½ 40–55 days)");
});

test("V-D52f2 (D-52): neostigmine ceiling and vecuronium duration show a cited adopted view; v1 doses unchanged", async () => {
  const follows = (name: string) =>
    drugChecks.find((c) => c.name === name)!.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows("Neostigmine").title, /no more than 50 mcg\/kg/);
  assert.match(follows("Neostigmine").body, /34 mcg\/kg/);
  assert.match(follows("Neostigmine").body, /above a ratio of 0\.2/);
  assert.match(follows("Vecuronium").title, /about 25–50 min after 0\.1 mg\/kg/);
  assert.match(follows("Vecuronium").body, /Barash 9e Table 21-1/);
  const neo = drugChecks.find((c) => c.name === "Neostigmine")!;
  for (const id of ["lit-schaller2010", "lit-fuchsbuder2023"]) assert.ok(neo.sources.includes(id), id);
  assert.deepEqual(drugChecks.find((c) => c.name === "Vecuronium")!.corrections, {});
  assert.ok(!drugChecks.find((c) => c.name === "Vecuronium")!.notVerified.some((n) => /Duration/.test(n)));
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const drug = (n: string) => allDrugs.find((d) => d.name === n)!;
  assert.equal(drug("Neostigmine").dose, "0.03–0.07 mg/kg IV (always with anticholinergic)");
  assert.equal(drug("Vecuronium").duration, "25–40 min");
});

test("V-D52f1 (D-52): etomidate adrenal suppression shows a cited adopted view; v1 note unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Etomidate")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /12 h or more/);
  assert.match(follows.body, /4–6 h/);
  assert.match(follows.body, /up to 72 h/);
  for (const id of ["lit-bruder2015", "lit-cherfan2012"]) assert.ok(check.sources.includes(id), id);
  assert.ok(!check.notVerified.some((n) => /Adrenal/.test(n)));
  // D-86 (item 351): the note names the label's 6–8 h and the 12 h or more seen in the critically ill.
  // V-D52f1 (run 144) then corrected the pediatric line from the label (not recommended under 10 years).
  assert.deepEqual(Object.keys(check.corrections).sort(), ["interactions", "notes", "pediatricDose"]);
  assert.match(check.corrections.pediatricDose!, /^Not recommended under 10 years \(label: too few data\)/);
  assert.deepEqual(check.notVerified, [], "the label settles the pediatric dose and the onset and duration");
  assert.match(check.corrections.notes!, /about 6–8 h by the label, 12 h or more \(up to 72 h\) in critically ill patients/);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  assert.match(allDrugs.find((d) => d.name === "Etomidate")!.notes!, /transient adrenal suppression \(~8h\)/);
});

test("V-D52f1 (D-52): pediatric propofol shows a cited adopted view; v1 pediatric dose unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Propofol")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  // D-86 (item 352): the Diprivan label gives 2.5–3.5 mg/kg at 3–16 years, so the v1 dose stays and the trials sit inside it.
  assert.match(follows.title, /children 2\.5–3\.5 mg\/kg, as the label/);
  assert.match(follows.body, /most healthy children 3–16 years need 2\.5–3\.5 mg\/kg/);
  assert.match(follows.body, /2\.88 mg\/kg under 2 years/);
  // drug-1's Pediatric context shows the label text (DrugDetail uses v1 only where no label fact exists): never "this page".
  assert.doesNotMatch(follows.body, /[Tt]his page/);
  assert.ok(check.sources.includes("label-diprivan"));
  assert.equal(check.corrections.pediatricDose, undefined);
  for (const id of ["lit-hannallah1991", "lit-aun1992"]) assert.ok(check.sources.includes(id), id);
  assert.ok(!check.notVerified.some((n) => /Pediatric dose/.test(n)));
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  assert.equal(allDrugs.find((d) => d.name === "Propofol")!.pediatricDose, "2.5–3.5 mg/kg IV");
});

test("V-D52f1 (D-52): hydromorphone potency and methadone half-life show cited adopted views; v1 text unchanged", async () => {
  const follows = (name: string) =>
    drugChecks.find((c) => c.name === name)!.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows("Hydromorphone").title, /about 6 times morphine IV/);
  assert.match(follows("Hydromorphone").body, /52 randomized trials/);
  assert.match(follows("Methadone").title, /ranging 5–130 h/);
  assert.match(follows("Methadone").body, /about 22 h/);
  for (const [name, ids] of [
    ["Hydromorphone", ["lit-dinges2022", "lit-quigley2002"]],
    ["Methadone", ["lit-eap2002"]],
  ] as const) {
    const check = drugChecks.find((c) => c.name === name)!;
    for (const id of ids) assert.ok(check.sources.includes(id), `${name}: ${id}`);
  }
  assert.deepEqual(drugChecks.find((c) => c.name === "Hydromorphone")!.corrections, {});
  // D-86 (item 353): the methadone note shows the label's 8–59 h and the review's 5–130 h.
  assert.match(drugChecks.find((c) => c.name === "Methadone")!.corrections.notes!, /8–59 h after one IV dose by the label; 5–130 h/);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const drug = (n: string) => allDrugs.find((d) => d.name === n)!;
  assert.match(drug("Hydromorphone").mechanism!, /5–7× potency of morphine/);
  assert.match(drug("Methadone").notes!, /Long half-life \(24–60 hr\)/);
});

test("D-86: every drug dose shows a short source line; corrected doses name their own sources", async () => {
  const { shortCite, doseCiteLine, citeList } = await import("../content/citeLabel");
  assert.equal(shortCite("barash9-ch21"), "Barash 9e ch 21");
  assert.equal(shortCite("mm7-ch9"), "M&M 7e ch 9");
  assert.equal(shortCite("lit-hristovska2017"), "Hristovska 2017");
  assert.equal(shortCite("label-brevibloc"), "FDA label (Brevibloc)");
  assert.equal(shortCite("aha2025-acls"), "AHA 2025 ACLS");
  assert.equal(citeList(["mm7-ch9", "mm7-ch9", "barash9-ch19"]), "M&M 7e ch 9 · Barash 9e ch 19");
  assert.equal(citeList(["mm7-ch9", "barash9-ch19", "lit-aun1992", "lit-hannallah1991"]), "M&M 7e ch 9 · Barash 9e ch 19 · Aun 1992 +1");
  for (const c of drugChecks) {
    const line = doseCiteLine(c);
    assert.ok(line, `${c.name}: a source line`);
    assert.ok(line!.length <= 90, `${c.name}: short (${line!.length} characters)`);
    for (const id of c.doseSources ?? []) {
      assert.ok(sources[id], `${c.name}: ${id} registered`);
      assert.ok(c.sources.includes(id), `${c.name}: ${id} is also in the page's Sources list`);
    }
    const dosed = ["dose", "pediatricDose", "maxDose"].some((k) => k in c.corrections);
    if (dosed) assert.match(line!, /^Source: /, `${c.name}: a corrected dose names its source`);
    else if (!c.doseSources) assert.match(line!, /^Checked against: /, c.name);
  }
  assert.equal(doseCiteLine(drugCheckFor("Sugammadex")), "Source: Barash 9e ch 21 · Hristovska 2017 · Abrishami 2009");
});

test("D-86: label and guideline values replace the v1 doses the owner asked to correct", () => {
  const d = (n: string) => checkedDrugs.find((x) => x.name === n)!;
  assert.match(d("Succinylcholine").dose, /3–4 mg\/kg, max 150 mg total/);
  assert.match(d("Esmolol").dose, /50–200 mcg\/kg\/min for heart rate, up to 250–300 mcg\/kg\/min for hypertension/);
  assert.match(d("Clevidipine").dose, /most need ≤ 16 mg\/h; up to 32 mg\/h short term/);
  assert.match(d("Acetaminophen IV (Ofirmev)").dose, /< 50 kg: 15 mg\/kg q6h \(or 12\.5 mg\/kg q4h\), max 75 mg\/kg\/day/);
  assert.match(d("Acetaminophen IV (Ofirmev)").pediatricDose!, /29 days–2 y: 15 mg\/kg q6h \(max 60 mg\/kg\/day\)/);
  assert.match(d("Ketorolac").maxDose!, /^120 mg\/day \(60 mg\/day if ≥ 65 y, < 50 kg or renal impairment\)/);
  assert.match(d("Protamine").dose, /no more than 50 mg over 10 min/);
  assert.match(d("Atropine").dose, /^Bradycardia: 1 mg IV, repeat every 3–5 min, max 3 mg/);
  assert.equal(d("Adenosine").dose, "6 mg rapid IV push into a large vein with a saline flush; 12 mg once if needed");
  assert.match(d("Albuterol (Salbutamol)").dose, /4–6 puffs \(100 mcg each\), one at a time, q20–30min ×3 \(severe: 6–10 puffs\)/);
  assert.match(d("Albuterol (Salbutamol)").pediatricDose!, /≤ 5 y: 4 or more puffs/);
  assert.match(d("Ipratropium").pediatricDose!, /4 puffs \(20 mcg each\) by spacer, or 0\.25 mg nebulized/);
  assert.match(d("Neostigmine").dose, /0\.015–0\.03 mg\/kg IV; shallow block .* 0\.04–0\.05 mg\/kg IV/);
  assert.match(d("Neostigmine").dose, /label maximum 0\.07 mg\/kg or 5 mg/);
  assert.match(d("Gabapentin").notes, /no effect on chronic postsurgical pain/);
  assert.doesNotMatch(d("Gabapentin").notes, /30–40%/);
  // Unchanged where the label agrees with v1: nitroprusside 10 mcg/kg/min, propofol 2.5–3.5 mg/kg in children.
  assert.match(d("Sodium Nitroprusside").dose, /0\.3–10 mcg\/kg\/min/);
  assert.equal(d("Propofol").pediatricDose, "2.5–3.5 mg/kg IV");
});

test("V-D52j (run 144): bicarbonate, push-dose epinephrine and vasopressin follow the sources read", () => {
  const follows = (name: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows"))!;
  // The arrest dose comes from the US label; 1 mEq/kg (about 70 mEq) sits inside its 44.6–100 mEq.
  const bicarb = drugChecks.find((c) => c.name === "Sodium Bicarbonate")!;
  assert.match(follows("Sodium Bicarbonate").body, /44\.6–100 mEq/);
  assert.match(follows("Sodium Bicarbonate").body, /8 mEq\/kg\/day/);
  assert.ok(bicarb.sources.includes("label-sodium-bicarbonate"));
  assert.ok(bicarb.sources.includes("aha2025-acls"));
  assert.deepEqual(bicarb.corrections, {}, "no v1 bicarbonate value changed");
  // Honest about what the readable copy of Part 9 could not settle.
  assert.ok(
    bicarb.notVerified.some((n) => /numbered recommendations are not in the copy read/.test(n)),
  );
  // Push-dose epinephrine: the guideline names the use and gives no dose, so v1's bolus stays.
  const epi = drugChecks.find((c) => c.name === "Epinephrine")!;
  assert.match(follows("Epinephrine").body, /push-dose epinephrine is used for peri-arrest hypotension and gives no dose/);
  assert.ok(epi.sources.includes("aha2025-acls"));
  // V-D52u (run 144) later changed the pediatric IM cap from the FDA label; the adult line still reads as v1 wrote it.
  assert.deepEqual(Object.keys(epi.corrections), ["pediatricDose"]);
  assert.equal(
    checkedDrugs.find((d) => d.name === "Epinephrine")!.dose,
    allDrugs.find((d) => d.name === "Epinephrine")!.dose,
  );
  // Vasopressin: the Part 9 text backs run 143's corrected note.
  assert.match(follows("Vasopressin").body, /no vasopressin regimen, alone or with epinephrine, improved survival/);
});

test("V-D52t (run 144): naloxone's pediatric line follows the label, the adult titration stays", () => {
  const nal = drugChecks.find((c) => c.name === "Naloxone")!;
  // The label's first neonatal dose is 0.01 mg/kg; v1 printed 0.1 mg/kg, which is its second dose in a child.
  assert.match(nal.corrections.pediatricDose!, /Neonates: 0\.01 mg\/kg IV\/IM\/SC$/);
  assert.match(nal.corrections.pediatricDose!, /0\.01 mg\/kg IV, then 0\.1 mg\/kg if no improvement/);
  assert.ok(nal.sources.includes("label-naloxone"));
  // The v1 file itself stays verbatim (D-12); only the rendered drug changes.
  const v1 = allDrugs.find((d) => d.name === "Naloxone")!;
  assert.equal(v1.pediatricDose, "0.01 mg/kg IV; neonates: 0.1 mg/kg");
  const rendered = checkedDrugs.find((d) => d.name === "Naloxone")!;
  assert.match(rendered.pediatricDose!, /Neonates: 0\.01 mg\/kg/);
  // The adult partial-reversal dose is unchanged: M&M's 40–80 mcg steps sit below the label's 0.1–0.2 mg.
  assert.equal(
    rendered.dose,
    "Partial reversal: 0.04–0.08 mg IV q2–3min; Full reversal (OD): 0.4–2 mg IV/IM",
  );
  const follows = nal.textbook.find((t) => t.title.includes("neonate starts at 0.01 mg/kg"))!;
  assert.match(follows.body, /only the first 2 h of neonatal life/);
  // The pediatric line is no longer listed as unverified, because the label settles it.
  assert.ok(!nal.notVerified.some((n) => /neonatal 0\.1 mg\/kg/.test(n)));
});

test("V-D52u (run 144): the opioid labels sit beside the v1 doses, no v1 value changed", () => {
  const follows = (name: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows: ") && /label/.test(t.body))!;
  // Hydromorphone: the gap the M&M chapter leaves — a lower starting dose in the old and in organ failure.
  const hm = drugChecks.find((c) => c.name === "Hydromorphone")!;
  assert.match(follows("Hydromorphone").body, /quarter to a half of that dose in hepatic or renal impairment/);
  assert.ok(hm.sources.includes("label-dilaudid-inj"));
  assert.deepEqual(hm.corrections, {}, "no v1 hydromorphone value changed");
  // Alfentanil: adult doses match the label exactly; it has no pediatric dose at all.
  const alf = drugChecks.find((c) => c.name === "Alfentanil")!;
  assert.match(follows("Alfentanil").body, /under 12 years of age are not available/);
  assert.ok(alf.notVerified.some((n) => /the label gives no dose under 12 years/.test(n)));
  assert.deepEqual(alf.corrections, {}, "no v1 alfentanil value changed");
  // Remifentanil: 0.5–1 mcg/kg/min is the label's induction rate, not a bolus.
  const remi = drugChecks.find((c) => c.name === "Remifentanil")!;
  assert.match(follows("Remifentanil").body, /induction infusion rate, not a bolus/);
  assert.match(follows("Remifentanil").body, /0\.4 mcg\/kg\/min \(range 0\.4–1\.0\) from birth to 2 months/);
  assert.deepEqual(remi.corrections, {}, "no v1 remifentanil value changed");
  for (const id of ["label-dilaudid-inj", "label-alfenta", "label-ultiva", "label-naloxone"])
    assert.ok(sources[id], `${id} registered`);
});

test("V-D52u (run 144, NMBs): the relaxant labels sit beside the v1 doses, no v1 value changed", () => {
  const follows = (name: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows: "))!;
  // Rocuronium: the page has no infusion rate; the label does.
  assert.match(follows("Rocuronium").body, /4–16 mcg\/kg\/min/);
  assert.match(follows("Rocuronium").body, /8 mcg\/kg\/min held relaxation for 6–12 h/);
  // Cisatracurium: the 0.02 mg/kg ceiling in neuromuscular disease is on neither the page nor the M&M table.
  assert.match(follows("Cisatracurium").body, /maximum initial bolus is 0\.02 mg\/kg/);
  assert.match(follows("Cisatracurium").body, /wait at least a minute longer before intubating/);
  // Vecuronium: label and page agree, including the duration. (This page has two "Gas follows" sections.)
  const vecLabel = drugChecks
    .find((c) => c.name === "Vecuronium")!
    .textbook.find((t) => t.title === "Gas follows: the label matches this page")!;
  assert.match(vecLabel.body, /the same numbers as this page/);
  // Pancuronium: no US label exists to check it against.
  assert.match(follows("Pancuronium").body, /returned no label at all/);
  for (const [name, id] of [
    ["Rocuronium", "label-rocuronium"],
    ["Cisatracurium", "label-cisatracurium"],
    ["Vecuronium", "label-vecuronium"],
  ] as const) {
    const c = drugChecks.find((x) => x.name === name)!;
    assert.ok(c.sources.includes(id), `${name}: ${id}`);
    assert.deepEqual(c.corrections, {}, `${name}: no v1 value changed`);
    assert.ok(c.doseSources!.includes(id), `${name}: ${id} is the dose's own source`);
  }
  // Pancuronium keeps its textbook-only dose line: there is no label to name.
  assert.deepEqual(drugChecks.find((c) => c.name === "Pancuronium")!.corrections, {});
});

test("V-D52u (run 144, vasoactives): the pressor and antihypertensive labels sit beside the v1 doses", () => {
  const section = (name: string, part: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;
  // Phenylephrine: the label's infusion range barely overlaps the v1 one, and v1 prints no ceiling.
  assert.match(section("Phenylephrine", "infusion starts where").body, /0\.5–1\.4 mcg\/kg\/min and not above 200 mcg\/min/);
  assert.match(section("Phenylephrine", "infusion starts where").body, /meet only at 0\.5/);
  // Ephedrine: the 50 mg total is on neither the page nor the chapter.
  assert.match(section("Ephedrine", "50 mg in all").body, /not above a total of 50 mg/);
  // Norepinephrine: the label has no bolus and counts mcg/min.
  assert.match(section("Norepinephrine", "mcg per minute").body, /8–12 mcg\/min to start, 2–4 mcg\/min to maintain/);
  assert.match(section("Norepinephrine", "mcg per minute").body, /gives no bolus at all/);
  // Nicardipine and labetalol: how to move inside a range the page already has right.
  assert.match(section("Nicardipine", "2.5 mg\/hr steps").body, /raise by 2\.5 mg\/hr every 15 min/);
  assert.match(section("Labetalol", "20, 40, 80 mg").body, /cumulative 300 mg/);
  for (const [name, id] of [
    ["Phenylephrine", "label-phenylephrine-inj"],
    ["Ephedrine", "label-ephedrine-inj"],
    ["Norepinephrine", "label-norepinephrine"],
    ["Nicardipine", "label-nicardipine"],
    ["Labetalol", "label-labetalol-inj"],
  ] as const) {
    const c = drugChecks.find((x) => x.name === name)!;
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id), `${name}: ${id} in the Sources list`);
    assert.ok(c.doseSources!.includes(id), `${name}: ${id} is the dose's own source`);
  }
  // Two v1 values the labels settled stop being listed as unverified.
  assert.ok(!drugChecks.find((c) => c.name === "Phenylephrine")!.notVerified.some((n) => /^Infusion /.test(n)));
  assert.ok(!drugChecks.find((c) => c.name === "Labetalol")!.notVerified.some((n) => /Maximum 300 mg/.test(n)));
  // Only the notes of ephedrine were ever corrected; no dose changed in this unit.
  for (const n of ["Phenylephrine", "Norepinephrine", "Nicardipine", "Labetalol"])
    assert.deepEqual(drugChecks.find((c) => c.name === n)!.corrections, {}, `${n}: no v1 value changed`);
});

test("V-D52u (run 144, antiemetics): the labels are stricter than the chapters, and say so", () => {
  const section = (name: string, part: string) =>
    drugChecks
      .find((c) => c.name === name)!
      .textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;
  // Droperidol: the only correction in this unit. The label asks for an ECG before any dose, not only large ones.
  const dro = drugChecks.find((c) => c.name === "Droperidol")!;
  assert.match(dro.corrections.notes!, /12-lead ECG in every patient before the dose/);
  assert.match(dro.corrections.notes!, /not to give droperidol if the QTc is over 440 ms in a man or 450 ms in a woman/);
  assert.doesNotMatch(dro.corrections.notes!, /at higher doses/);
  assert.match(section("Droperidol", "ECG before every dose").body, /reserved for patients who fail other treatments/);
  // The rendered v1 drug carries the corrected note; the v1 file keeps the old one (D-12).
  assert.match(checkedDrugs.find((d) => d.name === "Droperidol")!.notes, /12-lead ECG in every patient/);
  assert.match(allDrugs.find((d) => d.name === "Droperidol")!.notes, /requires baseline\/post-dose ECG at higher doses/);
  // Ondansetron: the label's own facts about a second dose and about timing.
  assert.match(section("Ondansetron", "second one does not help").body, /brings no further control/);
  assert.match(section("Ondansetron", "second one does not help").body, /immediately before induction/);
  // Promethazine: gangrene by any parenteral route, and the under-2 contraindication the page's warning implied.
  assert.match(section("Promethazine", "gangrene whatever the route").body, /regardless of the route of parenteral administration/);
  assert.match(section("Promethazine", "gangrene whatever the route").body, /contraindicated under 2 years of age/);
  assert.ok(
    !drugChecks.find((c) => c.name === "Promethazine")!.notVerified.some((n) => /Under-2-years/.test(n)),
  );
  for (const [name, id] of [
    ["Droperidol", "label-droperidol"],
    ["Ondansetron", "label-ondansetron-inj"],
    ["Promethazine", "label-promethazine-inj"],
  ] as const) {
    const c = drugChecks.find((x) => x.name === name)!;
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id) && c.doseSources!.includes(id), `${name}: ${id}`);
  }
});

test("V-D52u (run 144, volatiles): MAC is a table by age, and the labels change four v1 values", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const section = (name: string, part: string) =>
    check(name).textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;

  // Sevoflurane: the label's age bands replace v1's single neonatal figure, and the compound A rule moves to 2 L/min.
  const sevo = check("Sevoflurane");
  assert.match(sevo.corrections.pediatricDose!, /3\.3% at 0–1 month/);
  assert.match(sevo.corrections.pediatricDose!, /2\.5% at 3–12 years/);
  assert.doesNotMatch(sevo.corrections.pediatricDose!, /3\.2%/);
  assert.match(sevo.corrections.notes!, /not exceed 2 MAC-hours at fresh gas flows of 1 to <2 L\/min/);
  assert.doesNotMatch(sevo.corrections.notes!, /very low flows \(<1 L\/min\)/);
  assert.match(section("Sevoflurane", "MAC is a table").body, /2\.1% at 40/);
  assert.match(section("Sevoflurane", "2 L\/min, not 1").body, /flows under 1 L\/min are not recommended/);
  // The two v1 statements the label settled stop being listed as unverified.
  assert.deepEqual(sevo.notVerified, ["Emergence 8–15 min"]);

  // Desflurane: the pediatric induction contraindication, and the adult and pediatric maintenance ranges.
  const des = check("Desflurane");
  assert.match(des.corrections.contraindications!, /^Induction of anesthesia in pediatric patients/);
  assert.match(des.corrections.dose!, /2\.5–8\.5% \(adult\), 5\.2–10% \(child\)/);
  assert.doesNotMatch(des.corrections.dose!, /4–9%/);
  assert.match(des.corrections.pediatricDose!, /a label contraindication/);
  assert.match(section("Desflurane", "forbids desflurane for induction in a child").body, /0\.8 MAC or less/);
  assert.deepEqual(des.notVerified, ["Emergence 5–10 min"]);

  // Isoflurane: infant MAC peaks at 1.87% in the label's table, where v1 gave 1.6% for all infants.
  const iso = check("Isoflurane");
  assert.match(iso.corrections.pediatricDose!, /1\.87% at 1–6 months/);
  assert.match(iso.corrections.dose!, /1–2\.5% with nitrous oxide, 1\.5–3\.5% on oxygen alone/);
  assert.doesNotMatch(iso.corrections.contraindications!, /coronary steal/i);
  assert.match(section("Isoflurane", "1.87%").body, /1\.28% in a preterm neonate under 32 weeks/);
  assert.deepEqual(iso.notVerified, ["Emergence 10–20 min"]);

  // Nitrous oxide has no clinical US label, so nothing on its page changed.
  const n2o = check("Nitrous Oxide");
  assert.deepEqual(n2o.corrections, {});
  assert.match(section("Nitrous Oxide", "no clinical US label").body, /compressed-gas container labels/);
  assert.ok(!n2o.sources.some((s) => s.startsWith("label-")), "nitrous oxide cites no label");

  for (const [name, id] of [
    ["Sevoflurane", "label-sevoflurane"],
    ["Desflurane", "label-desflurane"],
    ["Isoflurane", "label-isoflurane"],
  ] as const) {
    const c = check(name);
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id) && c.doseSources!.includes(id), `${name}: ${id}`);
    // The v1 file keeps its own text (D-12); only the rendered drug carries the correction.
    assert.notDeepEqual(
      checkedDrugs.find((d) => d.name === name)!.pediatricDose,
      allDrugs.find((d) => d.name === name)!.pediatricDose,
      `${name}: the rendered page differs from the v1 file`,
    );
  }
});

test("V-D52u (run 144, sedatives): the labels change eleven v1 fields across three of the four", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const section = (name: string, part: string) =>
    check(name).textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;

  // Midazolam: the label caps sedation in milligrams, and the boxed warning is about the setting.
  const mid = check("Midazolam");
  assert.match(mid.corrections.dose!, /no more than 2\.5 mg over ≥ 2 min \(1\.5 mg at 60\+/);
  assert.match(mid.corrections.dose!, /Induction: 0\.3–0\.35 mg\/kg IV/);
  assert.doesNotMatch(mid.corrections.dose!, /0\.02–0\.1 mg\/kg/);
  assert.match(mid.corrections.pediatricDose!, /6 months–5 years: 0\.05–0\.1 mg\/kg IV, total usually < 6 mg/);
  assert.match(mid.corrections.pediatricDose!, /6–12 years: 0\.025–0\.05 mg\/kg IV/);
  assert.match(mid.corrections.contraindications!, /open-angle only under treatment/);
  assert.match(mid.corrections.notes!, /^Anxiolysis, amnesia, anticonvulsant\. Boxed warning:/);
  assert.match(section("Midazolam", "milligrams, not per kilogram").body, /7 mg in a 70 kg adult/);
  assert.match(section("Midazolam", "where you give it").body, /dedicated person/);
  // The narrow-angle glaucoma line the chapters could not settle is now in the label.
  assert.deepEqual(mid.notVerified, ["Duration 15–80 min"]);

  // Dexmedetomidine: a child needs more than this page gave, and the label lists no contraindication.
  const dex = check("Dexmedetomidine");
  assert.match(dex.corrections.pediatricDose!, /1 month to <2 years: 1\.5 mcg\/kg over 10 min/);
  assert.match(dex.corrections.pediatricDose!, /2 to <18 years: 2 mcg\/kg over 10 min/);
  assert.match(dex.corrections.pediatricDose!, /Not established under 1 month, or for ICU sedation at any age/);
  assert.match(dex.corrections.dose!, /start 0\.6, range 0\.2–1 mcg\/kg\/hr/);
  assert.match(dex.corrections.contraindications!, /^None in the label\. Cautions:/);
  assert.match(section("Dexmedetomidine", "a child needs more").body, /did not meet their primary endpoint/);
  assert.deepEqual(dex.notVerified, ["Potentiation of neuromuscular blockers"]);

  // Lorazepam: the smaller-of-the-two rule, no pediatric dose, and hepatic disease is not a bar.
  const lor = check("Lorazepam");
  assert.match(lor.corrections.dose!, /2 mg total or 0\.044 mg\/kg, whichever is smaller/);
  assert.match(lor.corrections.pediatricDose!, /^Not recommended under 18 years by either route/);
  assert.doesNotMatch(lor.corrections.contraindications!, /hepatic/i);
  assert.match(lor.corrections.contraindications!, /severe respiratory insufficiency/i);
  assert.match(lor.corrections.contraindications!, /premature infants/);
  assert.match(lor.corrections.notes!, /Dilute 1:1 before IV use and give no faster than 2 mg\/min/);
  assert.match(section("Lorazepam", "whichever is smaller").body, /polyethylene glycol 400 in propylene glycol/);
  // The label confirms the duration this page shows, so only the onset is left unverified.
  assert.deepEqual(lor.notVerified, ["Onset 1–5 min IV"]);

  // Ketamine: the label's intramuscular range is for a general anesthetic, so the page's figure stands.
  const ket = check("Ketamine");
  assert.deepEqual(ket.corrections, {});
  assert.match(section("Ketamine", "reads the IM dose as a general anesthetic").body, /antisialagogue before induction/);
  assert.match(section("Ketamine", "reads the IM dose as a general anesthetic").body, /below 16 years of age are not established/);

  for (const [name, id] of [
    ["Ketamine", "label-ketalar"],
    ["Midazolam", "label-midazolam-inj"],
    ["Dexmedetomidine", "label-dexmedetomidine"],
    ["Lorazepam", "label-lorazepam-inj"],
  ] as const) {
    const c = check(name);
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id) && c.doseSources!.includes(id), `${name}: ${id}`);
  }
  // The v1 file keeps its own text (D-12): only the rendered drug carries the corrections.
  for (const name of ["Midazolam", "Dexmedetomidine", "Lorazepam"])
    assert.notEqual(
      checkedDrugs.find((d) => d.name === name)!.dose,
      allDrugs.find((d) => d.name === name)!.dose,
      `${name}: the rendered dose differs from the v1 file`,
    );
});

test("V-D52v and V-D52w (run 144, opioids): the labels' bands are case totals; only morphine's neuraxial dose and contraindications change", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const section = (name: string, part: string) =>
    check(name).textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;

  // Fentanyl: the label's 2 / 2-20 / 20-50 mcg/kg bands are totals for the case, so the page's increment stands.
  const fen = check("Fentanyl");
  assert.deepEqual(fen.corrections, {}, "no v1 fentanyl value changed");
  assert.match(section("Fentanyl", "totals for the case").body, /20–50 mcg\/kg for open heart/);
  assert.match(section("Fentanyl", "totals for the case").body, /up to 150 mcg\/kg/);
  assert.match(section("Fentanyl", "totals for the case").body, /nothing below 2 years/);
  assert.ok(fen.notVerified.some((n) => /the label gives no infusion rate/.test(n)));

  // Sufentanil: the real ceiling is a total of 1 mcg/kg an hour, which the page's infusion already respects.
  const suf = check("Sufentanil");
  assert.deepEqual(suf.corrections, {}, "no v1 sufentanil value changed");
  assert.match(section("Sufentanil", "1 mcg/kg for each hour").body, /8–30 mcg\/kg as the primary anesthetic/);
  assert.match(section("Sufentanil", "1 mcg/kg for each hour").body, /10–15 mcg with 10 mL of bupivacaine 0\.125%/);
  assert.match(section("Sufentanil", "1 mcg/kg for each hour").body, /10–25 mcg\/kg with 100% oxygen/);

  // Morphine: DURAMORPH's intrathecal range and the label's contraindications replace the v1 text.
  const mor = check("Morphine");
  assert.deepEqual(Object.keys(mor.corrections).sort(), ["contraindications", "notes"]);
  assert.match(mor.corrections.notes!, /a single 0\.2–1 mg injection \(M&M gives 0\.1–0\.5 mg\), not repeated/);
  assert.match(mor.corrections.notes!, /epidural 5 mg lumbar, then 1–2 mg, up to 10 mg a day\.$/);
  assert.match(mor.corrections.contraindications!, /gastrointestinal obstruction or paralytic ileus/);
  assert.match(mor.corrections.contraindications!, /Cautions: renal failure \(M6G accumulates\)$/);
  assert.match(section("Morphine", "intrathecal morphine is 0.2–1 mg").body, /about a tenth of the epidural dose/);
  assert.match(section("Morphine", "bars morphine in ileus").body, /not on asthma itself/);
  assert.ok(mor.notVerified.some((n) => /no label read has a PCA regimen/.test(n)));

  for (const [name, id] of [
    ["Fentanyl", "label-fentanyl-inj"],
    ["Sufentanil", "label-sufentanil"],
    ["Morphine", "label-duramorph"],
    ["Morphine", "label-morphine-inj"],
  ] as const) {
    const c = check(name);
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id) && c.doseSources!.includes(id), `${name}: ${id}`);
  }
  // D-12: the v1 file still says what it said, and the two drugs with no contradicted value render it unchanged.
  for (const name of ["Fentanyl", "Sufentanil"])
    assert.equal(
      checkedDrugs.find((d) => d.name === name)!.dose,
      allDrugs.find((d) => d.name === name)!.dose,
      `${name}: the rendered dose is still the v1 text`,
    );
  assert.match(allDrugs.find((d) => d.name === "Morphine")!.notes, /Intrathecal: 0\.1–0\.3 mg for postop analgesia/);
  assert.notEqual(
    checkedDrugs.find((d) => d.name === "Morphine")!.notes,
    allDrugs.find((d) => d.name === "Morphine")!.notes,
  );
});

test("V-D52u (run 144, hemostatics and methadone): six v1 fields change across three drugs; dantrolene's limit changed later (S-366)", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const follows = (name: string) => check(name).textbook.find((t) => t.title.startsWith("Gas follows: ") && /label/.test(t.body))!;

  const met = check("Methadone");
  assert.match(met.corrections.duration!, /^Analgesia 4–8 h after a single dose \(label\)/);
  assert.match(met.corrections.contraindications!, /Cautions \(boxed warning\): QTc above 500 ms/);
  assert.equal(met.corrections.pediatricDose, "Not established under 18 years (label)");
  assert.ok(met.corrections.notes, "the run-143 half-life note stays");
  assert.ok(check("Methadone").textbook.some((t) => /2\.5–10 mg IV every 8–12 hours/.test(t.body)));

  const ida = check("Idarucizumab (Praxbind)");
  assert.match(ida.corrections.contraindications!, /^None in the label\. Caution: hereditary fructose intolerance/);
  assert.match(follows("Idarucizumab (Praxbind)").body, /restarted 24 hours later/);
  assert.deepEqual(ida.notVerified, ["Onset and 24 h duration"]);

  const ddavp = check("Desmopressin (DDAVP)");
  assert.match(ddavp.corrections.dose!, /max 20 mcg/);
  assert.doesNotMatch(ddavp.corrections.dose!, /24/);
  assert.match(ddavp.corrections.contraindications!, /systemic or inhaled glucocorticoids/);
  assert.match(ddavp.corrections.contraindications!, /Cautions: type 2B von Willebrand disease/);
  assert.match(follows("Desmopressin (DDAVP)").body, /dexamethasone for nausea is routine/);

  const dan = check("Dantrolene");
  // The labels' 1 mg/kg floor does not contradict 2.5 mg/kg; S-366 changed only the limit in the dose line.
  assert.deepEqual(Object.keys(dan.corrections), ["dose"]);
  assert.match(follows("Dantrolene").body, /at least 1 mg\/kg/);
  assert.match(follows("Dantrolene").body, /250 mg Ryanodex vial takes 5 mL/);

  for (const [name, id] of [
    ["Methadone", "label-methadone-inj"],
    ["Idarucizumab (Praxbind)", "label-praxbind"],
    ["Desmopressin (DDAVP)", "label-desmopressin-inj"],
  ] as const) {
    assert.ok(sources[id], `${id} registered`);
    assert.ok(check(name).doseSources!.includes(id), `${name}: ${id}`);
  }
  // V-D52z: the dantrolene labels give another dose (from 1 mg/kg, at most 10 mg/kg), so the page lists them and its
  // note reads them, but they are not named as the source of "10 mg/kg is not a hard limit".
  for (const id of ["label-dantrium-iv", "label-ryanodex"]) {
    assert.ok(sources[id] && dan.sources.includes(id), id);
    assert.ok(!dan.doseSources!.includes(id), id);
  }
  assert.match(allDrugs.find((d) => d.name === "Desmopressin (DDAVP)")!.dose, /max 20–24 mcg/, "v1 text kept");
});

test("V-D52u (run 144, last unit): scopolamine and dexamethasone follow their labels; calcium and magnesium stay as written", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const follows = (name: string) => check(name).textbook.find((t) => t.title.startsWith("Gas follows: ") && /label/.test(t.body))!;

  const scop = check("Scopolamine (Patch)");
  assert.match(scop.corrections.dose!, /^Patch delivers 1 mg over 3 days: apply behind one ear the evening before surgery/);
  assert.match(scop.corrections.dose!, /not for cesarean delivery$/);
  assert.match(scop.corrections.contraindications!, /^Angle-closure glaucoma; hypersensitivity to belladonna alkaloids/);
  assert.match(scop.corrections.pediatricDose!, /^Not established in children/);

  const dex = check("Dexamethasone");
  assert.match(dex.corrections.contraindications!, /^Systemic fungal infection; hypersensitivity \(label\)/);
  assert.match(dex.corrections.contraindications!, /desmopressin is contraindicated with it$/);
  assert.ok(dex.doseSources!.includes("ponv5"), "PONV is not a labelled use; the consensus is the dose source");

  // Calcium chloride: label and AHA 2025 both run against the v1 arrest line, which stays for the attending (V-D52y).
  const ca = check("Calcium Chloride");
  assert.deepEqual(ca.corrections, {});
  assert.match(follows("Calcium Chloride").body, /contraindicates calcium in ventricular fibrillation, asystole and electromechanical dissociation/);
  assert.match(follows("Calcium Chloride").body, /no faster than 1 mL \(100 mg\) a minute/);
  assert.ok(ca.notVerified.some((n) => /V-D52y/.test(n)));
  assert.doesNotMatch(follows("Calcium Chloride").body, /attending|review/i, "no review wording in the product");

  const mg = check("Magnesium Sulfate");
  assert.deepEqual(mg.corrections, {});
  assert.match(follows("Magnesium Sulfate").body, /never more than 30–40 g in 24 hours/);

  for (const [name, id] of [
    ["Scopolamine (Patch)", "label-transderm-scop"],
    ["Calcium Chloride", "label-calcium-chloride"],
    ["Magnesium Sulfate", "label-magnesium-sulfate"],
    ["Sodium Bicarbonate", "label-sodium-bicarbonate"],
  ] as const) {
    assert.ok(sources[id], `${id} registered`);
    assert.ok(check(name).doseSources!.includes(id), `${name}: ${id}`);
  }
  assert.ok(sources["label-dexamethasone-inj"] && dex.sources.includes("label-dexamethasone-inj"));
  // Every drug the sweep set out to source now names one under its dose, apart from the two with no US label.
  const unsourced = drugChecks.filter((c) => !c.doseSources).map((c) => c.name);
  assert.deepEqual(unsourced.filter((n) => !["Pancuronium", "Nitrous Oxide"].includes(n)), ["Ketamine (analgesic)"]);
});

test("V-D52u (run 144, vasoactives): the labels change eleven v1 fields across seven drugs", () => {
  const check = (name: string) => drugChecks.find((c) => c.name === name)!;
  const section = (name: string, part: string) =>
    check(name).textbook.find((t) => t.title.startsWith("Gas follows") && t.title.includes(part))!;

  // Epinephrine: the weight-based IM dose stops at 0.3 mg, not at the adult 0.5 mg.
  const epi = check("Epinephrine");
  assert.match(epi.corrections.pediatricDose!, /0\.01 mg\/kg IM up to 0\.3 mg under 30 kg/);
  assert.match(epi.corrections.pediatricDose!, /no more than 0\.5 mg per injection$/);
  assert.match(section("Epinephrine", "under 30 kg").body, /the deltoid is not recommended/);
  assert.match(section("Epinephrine", "under 30 kg").body, /0\.05–2 mcg\/kg\/min/);
  assert.match(section("Epinephrine", "under 30 kg").body, /saline alone not be the diluent/);
  assert.deepEqual(epi.notVerified, ["Vasopressor bolus 10–20 mcg"]);

  // Vasopressin: the label's ranges run above the ceiling this page carried, and it has no pediatric dose.
  const vas = check("Vasopressin");
  assert.match(vas.corrections.dose!, /0\.01–0\.07 units\/min \(septic shock\)/);
  assert.match(vas.corrections.dose!, /0\.03–0\.1 units\/min \(after cardiotomy\)/);
  assert.match(vas.corrections.dose!, /the 1–4 unit bolus is not in the label$/);
  assert.match(vas.corrections.pediatricDose!, /^Not established in children with vasodilatory shock/);
  assert.match(section("Vasopressin", "0.07 units/min").body, /0\.005 units\/min every 10–15 min/);
  assert.deepEqual(vas.notVerified, ["Bolus 1–4 units (no source read gives one)"]);

  // Dobutamine: atrial fibrillation and hypovolemia drop from contraindications to cautions.
  const dob = check("Dobutamine");
  assert.match(dob.corrections.contraindications!, /^Idiopathic hypertrophic subaortic stenosis \(HOCM\)/);
  assert.match(dob.corrections.contraindications!, /give digitalis before it \(dobutamine speeds AV conduction\)$/);
  assert.match(section("Dobutamine", "rapid atrial fibrillation").body, /plasma half-life is 2 minutes/);
  assert.match(section("Dobutamine", "rapid atrial fibrillation").body, /sodium metabisulfite/);
  assert.deepEqual(dob.notVerified, ["Pediatric range (the label gives none)"]);

  // Milrinone: hypersensitivity is the only contraindication; the 2.3 h half-life confirms what the page says.
  const mil = check("Milrinone");
  assert.match(mil.corrections.contraindications!, /^Hypersensitivity \(the label's only one\)\. Cautions:/);
  assert.match(mil.corrections.contraindications!, /must not replace surgery/);
  assert.match(mil.corrections.pediatricDose!, /^Not established in children \(label\)/);
  assert.match(section("Milrinone", "allergy is the only contraindication").body, /2\.3 hours/);
  assert.match(section("Milrinone", "allergy is the only contraindication").body, /0\.20 mcg\/kg\/min at a creatinine clearance of 5 mL\/min/);
  assert.deepEqual(mil.notVerified, []);

  // Hydralazine: 40 mg is the top of the label's usual dose, not an acute ceiling.
  const hyd = check("Hydralazine");
  assert.match(hyd.corrections.dose!, /20–40 mg repeated as necessary, so 40 mg is not an acute ceiling$/);
  assert.match(hyd.corrections.dose!, /^5–20 mg IV every 20 min \(M&M 7e ch 15\)/);
  assert.match(hyd.corrections.pediatricDose!, /1\.7–3\.5 mg\/kg daily in four to six divided doses/);
  assert.match(section("Hydralazine", "usual dose starts where").body, /aortic dissection is not among them/);
  assert.deepEqual(hyd.notVerified, [
    "Aortic dissection as a contraindication (not in the label)",
    "Digoxin interaction",
  ]);

  // Nitroglycerin: the label adds four contraindications and does not list severe aortic stenosis.
  const ntg = check("Nitroglycerin");
  assert.match(ntg.corrections.contraindications!, /riociguat/);
  assert.match(ntg.corrections.contraindications!, /pericardial tamponade, restrictive cardiomyopathy or constrictive pericarditis/);
  assert.match(ntg.corrections.contraindications!, /Cautions: hypovolemia, severe aortic stenosis$/);
  assert.match(section("Nitroglycerin", "tolerance is in the label").body, /drug-free intervals of 10–12 hours/);
  assert.match(section("Nitroglycerin", "tolerance is in the label").body, /literature doses of 0\.5–5 mcg\/kg\/min/);
  assert.deepEqual(ntg.notVerified, []);

  // Metoprolol: the label puts numbers on the contraindications and gives no pediatric dose.
  const met = check("Metoprolol (IV)");
  assert.match(met.corrections.contraindications!, /P-R interval 0\.24 sec or more/);
  assert.match(met.corrections.contraindications!, /hypersensitivity to any beta blocker$/);
  assert.match(met.corrections.pediatricDose!, /^Not established in children \(label\)/);
  assert.match(section("Metoprolol (IV)", "5 mg three times over").body, /three 5 mg boluses about 2 minutes apart/);
  assert.match(section("Metoprolol (IV)", "5 mg three times over").body, /plasma half-life of 3–7 hours/);
  assert.deepEqual(met.notVerified, []);

  for (const [name, id] of [
    ["Epinephrine", "label-epinephrine"],
    ["Vasopressin", "label-vasopressin"],
    ["Dobutamine", "label-dobutamine"],
    ["Milrinone", "label-milrinone"],
    ["Hydralazine", "label-hydralazine-inj"],
    ["Nitroglycerin", "label-nitroglycerin"],
    ["Metoprolol (IV)", "label-metoprolol-inj"],
  ] as const) {
    const c = check(name);
    assert.ok(sources[id], `${id} registered`);
    assert.ok(c.sources.includes(id) && c.doseSources!.includes(id), `${name}: ${id}`);
  }
  // The v1 file keeps its own text (D-12): the rendered drug differs only where a label contradicted it.
  for (const [name, field] of [
    ["Epinephrine", "pediatricDose"],
    ["Vasopressin", "dose"],
    ["Dobutamine", "contraindications"],
    ["Milrinone", "contraindications"],
    ["Hydralazine", "dose"],
    ["Nitroglycerin", "contraindications"],
    ["Metoprolol (IV)", "contraindications"],
  ] as const)
    assert.notEqual(
      checkedDrugs.find((d) => d.name === name)![field],
      allDrugs.find((d) => d.name === name)![field],
      `${name}: the rendered ${field} differs from the v1 file`,
    );
});

// Run 144: features/DrugDetail.tsx shows a refurbished page's own label fact in place of the v1 text for the same
// section, so a correction to that field would be silently replaced. None is today; this keeps it so.
test("a corrected v1 field is never hidden by a refurbished drug page's own fact", async () => {
  const { drugReferences } = await import("../content/drugs");
  const { drugDetails } = await import("../content/drugDetails");
  const { agentKey } = await import("../content/appstore/library");
  const section: Record<string, string> = {
    mechanism: "mechanism",
    onset: "onset",
    duration: "duration",
    contraindications: "contraindications",
    interactions: "interactions",
    pediatricDose: "pediatrics",
    notes: "pearls",
  };
  const hidden: string[] = [];
  let checked = 0;
  for (const drug of drugReferences) {
    // The same match DrugDetail uses to find the v1 monograph.
    const v1 = checkedDrugs.find(
      (d) => agentKey(d.name) === agentKey(drug.name) && d.category !== "Analgesic" && !d.name.includes("(IV)"),
    );
    const check = v1 && drugChecks.find((c) => c.name === v1.name);
    if (!check) continue;
    const facts = (drugDetails as Record<string, Record<string, unknown>>)[drug.id] ?? {};
    for (const field of Object.keys(check.corrections)) {
      if (!section[field]) continue;
      checked++;
      if (facts[section[field]]) hidden.push(`drug-${drug.id} ${v1!.name} ${field}`);
    }
  }
  assert.ok(checked >= 18, `corrected fields on refurbished pages: ${checked}`);
  assert.deepEqual(hidden, []);
});

test("V-D52f1 (run 144): meperidine's pediatric line follows the Demerol label; the SSRI warning is the label's", () => {
  const mep = drugChecks.find((c) => c.name === "Meperidine (Demerol)")!;
  assert.match(mep.corrections.pediatricDose!, /^Label: 0\.5–0\.8 mg\/lb \(about 1\.1–1\.8 mg\/kg\) IM or SC every 3–4 h/);
  assert.match(mep.corrections.pediatricDose!, /normeperidine seizures/);
  assert.match(mep.corrections.dose!, /^Shivering: 12\.5–25 mg IV/, "run 143's shivering correction stays");
  assert.ok(!mep.notVerified.some((n) => /SSRI/.test(n)), "the label names SSRIs");
  assert.ok(sources["label-demerol"] && mep.doseSources!.includes("label-demerol"));
  assert.equal(allDrugs.find((d) => d.name === "Meperidine (Demerol)")!.pediatricDose, "Not recommended", "v1 text kept");
});

test("S-366: the dantrolene drug page gives the crisis page's limit sentence, with its sources; the rest of the line is v1's", () => {
  const v1 = allDrugs.find((d) => d.name === "Dantrolene")!.dose;
  const now = checkedDrugs.find((d) => d.name === "Dantrolene")!.dose;
  const mh = crisisProtocols.find((c) => c.id === "malignant-hyperthermia")!.steps.find((s) => s.id === "mh4")!.detail!;
  const sentence = mh.match(/A total of 10 mg\/kg is not a hard limit: [^.]+\./)![0];
  assert.equal(
    now,
    v1.replace("repeat q5–10min; max 10 mg/kg; Maintenance", `repeat q5–10min until signs resolve. ${sentence} Maintenance`),
  );
  assert.doesNotMatch(now, /max 10 mg\/kg/);
  const check = drugChecks.find((c) => c.name === "Dantrolene")!;
  for (const id of ["mh", "lit-rosenberg2015", "lit-jsa-mh2025"]) {
    assert.ok(sources[id], `${id} registered`);
    assert.ok(check.sources.includes(id) && check.doseSources!.includes(id), id);
  }
  // The labels' own limit is still stated, beside the sources that set none.
  const note = check.textbook.find((x) => x.title.startsWith("Gas follows: "))!.body;
  assert.match(note, /the labels' 10 mg\/kg is the cumulative maximum for one run/);
  assert.match(note, /MHAUS says 10 mg\/kg is not a hard maximum/);
});
