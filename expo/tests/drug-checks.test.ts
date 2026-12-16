/** Phase V (V-drug induction and sedation agents): checks against M&M 7e ch 9 and Barash 9e ch 19. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { allDrugs } from "../content/appstore/drugs.v1";
import {
  checkedDrug,
  checkedDrugs,
  drugCheckFor,
  drugChecks,
} from "../content/drugChecks";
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
  assert.deepEqual(changed, [
    "Propofol",
    "Etomidate",
    "Neostigmine",
    "Sugammadex",
    "Ephedrine",
    "Atropine",
    "Tranexamic Acid (TXA)",
    "Intralipid 20%",
    "Gabapentin",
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
  assert.match(follows("Metoclopramide")!.body, /over 5 min/);
  assert.match(follows("Flumazenil")!.body, /up to 1 mg/);
  assert.match(follows("Naloxone")!.body, /60–120 min/);
  for (const [name, ids] of [
    ["Flumazenil", ["lit-brogden1988", "lit-sage1988"]],
    ["Naloxone", ["lit-saari2024", "lit-isoardi2024"]],
  ] as const) {
    const check = drugChecks.find((c) => c.name === name)!;
    for (const id of ids)
      assert.ok(check.sources.includes(id), `${name}: ${id}`);
    assert.deepEqual(check.corrections, {}, `${name}: no v1 value changed`);
  }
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
  assert.match(follows("Meperidine (Demerol)").title, /25 mg IV for shivering/);
  assert.match(follows("Meperidine (Demerol)").body, /number needed to treat of 1\.3/);
  assert.match(follows("Ketamine").title, /4–6 mg\/kg IM/);
  assert.match(follows("Ketamine").body, /under 3 mg\/kg/);
  assert.match(follows("Midazolam").title, /0\.02–0\.04 mg\/kg IV/);
  for (const [name, id] of [
    ["Meperidine (Demerol)", "lit-kranke2002"],
    ["Ketamine", "lit-green2009"],
  ] as const)
    assert.ok(drugChecks.find((c) => c.name === name)!.sources.includes(id), `${name}: ${id}`);
  for (const name of ["Meperidine (Demerol)", "Ketamine", "Midazolam"])
    assert.deepEqual(drugChecks.find((c) => c.name === name)!.corrections, {}, name);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const dose = (n: string) => allDrugs.find((d) => d.name === n)!.dose;
  assert.equal(dose("Meperidine (Demerol)"), "25–50 mg IV for shivering; Analgesic: 0.5–1 mg/kg IM/IV");
  assert.equal(dose("Ketamine"), "1–2 mg/kg IV; 4–6 mg/kg IM (induction); 0.1–0.5 mg/kg IV (analgesia)");
  assert.equal(dose("Midazolam"), "0.01–0.05 mg/kg IV (premedication); 0.02–0.1 mg/kg IV (sedation)");
});

test("V-D52f3 (D-52): epinephrine, norepinephrine and vasopressin show a cited adopted view; v1 doses unchanged", async () => {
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
    assert.deepEqual(check.corrections, {}, name);
  }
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
  assert.deepEqual(check.corrections, {});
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
  assert.match(follows.title, /half-life of weeks after long-term use/);
  assert.match(follows.body, /about 53 days/);
  assert.match(follows.body, /3\.2–79\.7 h/);
  for (const id of ["lit-latini1984", "lit-gillis1984", "lit-somani1989"]) assert.ok(check.sources.includes(id), id);
  assert.ok(!check.notVerified.some((n) => /Half-life/.test(n)), "half-life no longer listed as unverified");
  assert.deepEqual(check.corrections, {});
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
  assert.deepEqual(Object.keys(check.corrections), ["interactions"]);
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  assert.match(allDrugs.find((d) => d.name === "Etomidate")!.notes!, /transient adrenal suppression \(~8h\)/);
});

test("V-D52f1 (D-52): pediatric propofol shows a cited adopted view; v1 pediatric dose unchanged", async () => {
  const check = drugChecks.find((c) => c.name === "Propofol")!;
  const follows = check.textbook.find((t) => t.title.startsWith("Gas follows"))!;
  assert.match(follows.title, /children 2\.5–3 mg\/kg/);
  assert.match(follows.body, /2\.88 mg\/kg under 2 years/);
  // drug-1's Pediatric context shows the label text, not the v1 2.5–3.5 mg/kg (DrugDetail uses v1 only where no label
  // fact exists), so the note names the app's earlier dose instead of "this page".
  assert.match(follows.body, /The app's earlier pediatric dose of 2\.5–3\.5 mg\/kg/);
  assert.doesNotMatch(follows.body, /[Tt]his page/);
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
    assert.deepEqual(check.corrections, {}, name);
  }
  const { allDrugs } = await import("../content/appstore/drugs.v1");
  const drug = (n: string) => allDrugs.find((d) => d.name === n)!;
  assert.match(drug("Hydromorphone").mechanism!, /5–7× potency of morphine/);
  assert.match(drug("Methadone").notes!, /Long half-life \(24–60 hr\)/);
});
