/**
 * S-671 to S-675, S-679, S-196, S-153 (24 Dec 2026): what the drug pages say, name as their source and draw. The two dose
 * rows of S-672 and S-673 are read beside the crisis page and the source records they name.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import { catalog } from "../content/catalog";
import { crisisV1Sources } from "../content/crisisV1Sources";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { checkedDrugs, drugChecks, drugCheckFor } from "../content/drugChecks";
import { fieldCiteLine } from "../content/citeLabel";
import { drugDetails } from "../content/drugDetails";
import { drugReferences } from "../content/drugs";
import { fillFromPlanText } from "../content/planFormFill";
import { sources } from "../content/sources";
import { drugPage } from "../features/drugPage";
import { facetSearch } from "../services/librarySearch";
import { doseChip, doseLineRuns, highlightParts, keepPlain, keepTogether, unbreakable, type DoseRoom } from "../utils/highlight";

const pages = [
  ...drugReferences.map((drug) => drugPage({ drug })),
  ...catalog
    .filter((e) => e.id.startsWith("rx-"))
    .map((entry) => drugPage({ entry, v1: checkedDrugs.find((d) => d.name === entry.title)! })),
];
const page = (id: string) => pages.find((p) => p.id === id)!;
const note = (id: string, title: RegExp) => page(id).textbooks.find((b) => title.test(b.title))?.body ?? "";

test("S-671: the albuterol chip is a dose, not the strength of one puff", () => {
  // C1.3 (S-123), table procedure: the chip was the nebulizer's { value: "2.5", unit: "mg" } and
  // doseChip("4–6 puffs (100 mcg each)") was null. A count of puffs whose strength follows in brackets is the dose, so
  // the inhaler's chip is its puffs; the strength of one puff is still never the chip (below).
  assert.deepEqual(page("rx-albuterol-salbutamol").chip, { value: "4–6", unit: "puffs", route: "" });
  assert.deepEqual(doseChip("4–6 puffs (100 mcg each)"), { value: "4–6", unit: "puffs", route: "" });
  assert.equal(doseChip("(100 mcg each)"), null);
  assert.equal(doseChip("4–6 puffs"), null, "a count with no strength named is not known to be a dose");
  assert.deepEqual(doseChip("50 mcg every 5 min"), { value: "50", unit: "mcg", route: "" });
  // No page's chip is an amount per puff.
  for (const p of pages)
    if (p.chip) {
      const line = p.chipOn === "v1" ? p.v1!.dose : p.labelDose!;
      const after = line.slice(line.indexOf(`${p.chip.value} ${p.chip.unit}`) + `${p.chip.value} ${p.chip.unit}`.length);
      assert.doesNotMatch(after, /^ (?:each|per puff|\/puff)/, p.id);
    }
});

test("S-672: the bronchospasm page and the drug pages each name their own source and setting", () => {
  const steps = JSON.stringify(crisisProtocols.find((c) => c.id === "bronchospasm-severe"));
  assert.match(steps, /Albuterol MDI 4–8 puffs/);
  assert.match(steps, /[Ii]pratropium 0\.5 mg/);
  assert.match(sources.gaba3e.scope, /albuterol 4–8 puffs \(90 mcg each\) or 2\.5 mg nebulized/);
  assert.match(sources["mm7-ch13"].scope, /ipratropium 0\.5 mg/);
  for (const id of ["gaba3e", "mm7-ch13"]) assert.ok(crisisV1Sources["bronchospasm-severe"].includes(id), id);
  // The drug page's own dose stays GINA's, and its note gives the crisis page's with its source.
  assert.match(page("rx-albuterol-salbutamol").v1!.dose, /4–6 puffs/);
  assert.match(note("rx-albuterol-salbutamol", /^Under anesthesia: 4–8 puffs/), /GINA's, for an asthma attack outside anesthesia.*Gaba 3e Event 29: 4–8 puffs/);
  // M&M's 0.5 mg is for COPD, so no title or sentence gives it as a dose under anesthesia; Gaba's inhaler is that one.
  assert.match(sources["mm7-ch13"].scope, /ipratropium 0\.5 mg in 2\.5 mL nebulized for acute bronchospasm in COPD/);
  assert.match(
    note("rx-ipratropium", /^The bronchospasm crisis page: 0\.5 mg/),
    /GINA's doses are for an asthma attack outside anesthesia.*0\.5 mg nebulized, M&M 7e ch 13's dose for acute bronchospasm in COPD, not for bronchospasm under anesthesia\. For that, Gaba 3e Event 29 gives ipratropium combined with albuterol by inhaler, 8 puffs/,
  );
  for (const b of page("rx-ipratropium").textbooks) {
    assert.doesNotMatch(b.title, /^Under anesthesia/);
    for (const s of b.body.split(/(?<=[.;]) /)) if (/M&M.*0\.5 mg/.test(s)) assert.match(s, /COPD/, s);
  }
  for (const id of ["rx-albuterol-salbutamol", "rx-ipratropium"]) assert.ok(page(id).sources.includes("gaba3e"), id);
});

test("S-673: the calcium gluconate dose names the sources that give that salt", () => {
  const c = drugCheckFor("Magnesium Sulfate")!;
  assert.equal(fieldCiteLine(c, "notes"), "Checked against: Gaba 3e · Chestnut 6e ch 35");
  assert.ok(!c.notVerified.some((n) => /gluconate/.test(n)));
  assert.match(note("rx-magnesium-sulfate", /^Calcium for magnesium toxicity/), /1 g IV over 3 min.*1 g over 10 min.*names no salt/);
});

test("S-675: no intrathecal opioid dose is credited to M&M's Table 10–3, which has no intrathecal row", () => {
  let doses = 0;
  for (const c of drugChecks)
    for (const { body } of c.textbook) {
      if (!/Table 10–3/.test(body)) continue;
      const sentence = body.split(/\. (?=[A-Z])/).find((s) => /Table 10–3/.test(s))!;
      assert.doesNotMatch(sentence, /intrathecal/, c.name);
      if (/The chapter text \(Pharmacokinetics, Absorption\) gives [^.]*(?:\.\d+[^.]*)*intrathecal/.test(body)) doses++;
    }
  assert.equal(doses, 3, "fentanyl, morphine and hydromorphone");
});

test("S-679: glycopyrrolate, glyco and Robinul lead to a page whose every number is in the source it names", () => {
  for (const typed of ["glycopyrrolate", "Glyco", "Robinul", "robinal"]) assert.equal(facetSearch(catalog, typed, "all")[0]?.id, "drug-28", typed);
  const p = page("drug-28");
  const drug = drugReferences.find((d) => d.id === "28")!;
  const label = sources["label-glycopyrrolate"];
  assert.match(label.url, /^https:\/\/dailymed\.nlm\.nih\.gov\//);
  assert.equal(p.labelCite, "Source: FDA label (glycopyrrolate)");
  assert.deepEqual(p.chip, { value: "0.2", unit: "mg", route: "IV" });
  for (const use of ["Reversal:", "Bradycardia", "secretions"]) assert.ok(drug.dose.includes(use), use);
  // The label's own numbers, as its record keeps them: nothing is worked out here.
  const amounts = (t: string) => t.match(/\d[\d.]*(?:–[\d.]+)? (?:mg\/kg|mg\/mL|mg|min|h)\b/g) ?? [];
  const facts = drugDetails["28"];
  for (const t of [drug.dose, facts.pediatrics!.text, facts.onset!.text, facts.duration!.text])
    for (const n of amounts(t)) assert.ok(label.scope.includes(n), `${n} in the label's record`);
  // A child's dose, the onset, the duration, the cautions and the contraindications are open sections; a dose has its line.
  const keys = p.sections.map((s) => s.key);
  for (const k of ["pediatrics", "onset", "duration", "contraindications", "interactions"]) assert.ok(keys.includes(k), k);
  assert.equal(p.sections.find((s) => s.key === "pediatrics")!.cite, "Source: FDA label (glycopyrrolate)");
  assert.match(facts.contraindications!.text, /intestinal atony in an older or debilitated patient/);
  // What the books give, each in its own record, where it differs from the label.
  const books = p.textbooks.map((b) => b.body).join(" ");
  for (const [shown, id, record] of [
    [/0\.005–0\.01 mg\/kg, up to 0\.2–0\.3 mg/, "mm7-ch13", /0\.005–0\.01 mg\/kg as premedication, up to 0\.2–0\.3 mg/],
    [/M&M 7e ch 12 and Barash 9e ch 21 give the label's 0\.2 mg per 1 mg/, "mm7-ch12", /glycopyrrolate 0\.2 mg.*glycopyrrolate 0\.05 mg per 1 mg of pyridostigmine/],
    [/M&M gives 0\.05 mg per 1 mg/, "barash9-ch21", /glycopyrrolate 0\.2 mg per 1 mg of neostigmine/],
    [/0\.2 mg IV, repeated as needed/, "gaba3e", /glycopyrrolate 0\.2 mg IV, repeated as needed/],
    [/10–20 mcg\/kg IV, up to 0\.4 mg/, "gaba3e", /10–20 mcg\/kg IV, at most 0\.4 mg/],
  ] as const) {
    assert.match(books, shown);
    assert.match(sources[id].scope, record);
    assert.ok(p.sources.includes(id), id);
  }
  assert.ok(p.related.includes("reversal") && page("drug-16").related.includes("drug-28"));
});

// The event numbers and titles are the headings of the book, read 24 Dec 2026 (Drive file 83_, chapters 4 to 13).
test("S-679: every Gaba event the drug pages and the source record name has the number the book gives it", () => {
  const headings: Record<string, string> = {
    1: "acute hemorrhage", 2: "cardiac arrest", 3: "difficult tracheal intubation", 10: "hypoxemia",
    11: "operating room fire", 16: "anaphylaxis", 21: "pulmonary embolism", 22: "sinus bradycardia",
    24: "venous gas embolism", 29: "bronchospasm", 35: "pneumothorax", 46: "malignant hyperthermia",
    54: "local anesthetic systemic toxicity", 88: "magnesium toxicity", 91: "total spinal anesthesia", 95: "bradycardia",
  };
  const [listed, read] = sources.gaba3e.version.split("; Events ");
  const named = [...listed.matchAll(/(?:Events: |, )(\d+) ([a-z ]+)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(Object.fromEntries(named), headings);
  assert.equal(read, "22, 29, 88 and 95 read 24 Dec 2026");
  const events = pages.flatMap((p) => p.textbooks.flatMap((b) => [...b.body.matchAll(/Event (\d+)/g)].map((m) => `${p.id} ${m[1]}`)));
  assert.deepEqual([...new Set(events)].sort(), [
    "drug-28 22", "drug-28 95", "rx-albuterol-salbutamol 29", "rx-ipratropium 29", "rx-magnesium-sulfate 88",
  ]);
});

test("S-679: a plan's glycopyrrolate goes with its neighbour, not always to emergence", () => {
  const chips = (t: string) => fillFromPlanText(t).chips;
  assert.deepEqual(chips("Emergence: reverse with neostigmine and glycopyrrolate.").emergence, ["Neostigmine", "Glycopyrrolate"]);
  const given = chips("Glycopyrrolate and propofol for induction, sugammadex at the end.");
  assert.ok(given.induction?.includes("Glycopyrrolate"), JSON.stringify(given));
  assert.ok(!given.emergence?.includes("Glycopyrrolate"), JSON.stringify(given));
});

test("S-674: on a drug page a number stays with y, wk and puffs, and a range with its dash; the words are unchanged", () => {
  const marks = (t: string) => t.replace(/\u00A0/g, "_").replace(/\u2060/g, "=");
  assert.equal(marks(keepPlain("≥ 6 y: 4–6 puffs, q20–30min ×3")), "≥ 6_y: 4=–=6_puffs, q20=–=30min ×3");
  assert.equal(marks(keepPlain("neonates ≥ 32 wk: 29 days")), "neonates ≥ 32_wk: 29_days");
  // As every page draws its running text, at the standard sizes: no short unit and no dash is left free to break.
  const drawn = (t: string, dose: boolean) =>
    keepTogether(highlightParts(t, dose)).map((p) => (p.amount ? p.text : keepPlain(p.text))).join("");
  let joined = 0;
  for (const p of pages) {
    const texts: [string, boolean][] = [
      ...[...p.sections, ...(p.contraindications ? [p.contraindications] : [])].map((s): [string, boolean] => [s.text, /^Pediatric/.test(s.title)]),
      ...p.textbooks.map((b): [string, boolean] => [b.body, false]),
    ];
    const lines = [...texts.map(([t, d]) => [t, drawn(t, d)]), ...(p.v1 ? [[p.v1.dose, doseLineRuns(p.v1.dose).map((r) => (r.kind === "hero" || r.kind === "numeral" ? unbreakable(r.text) : r.text)).join("")]] : [])];
    for (const [was, now] of lines) {
      assert.equal(now.replace(/\u2060/g, "").replace(/\u00A0/g, " "), was.replace(/\u00A0/g, " "), p.id);
      assert.doesNotMatch(now, /\d (?:y|yr|wk|mo|puffs?)\b|\d[–-]\d/, `${p.id}: ${now}`);
      joined += (now.match(/\u00A0(?:y|wk|puffs?)\b/g) ?? []).length;
    }
  }
  assert.ok(joined > 10, `${joined} short units kept`);
  // Not at the largest text sizes, and not on the crisis pages, which draw the marked parts alone.
  const largest: DoseRoom = { line: 235, numberSize: 17, unitSize: 16, scale: 3.571 };
  assert.equal(keepPlain("≥ 6 y", largest), "≥ 6 y");
  assert.match(textOf("features/CaseChecklist.tsx"), /typeof numeral === "string" \? keepPlain\(p\.text, room\) : p\.text/);
});

test("S-196: a tool's summary in the search has no version name and no arrow", () => {
  assert.equal(catalog.find((e) => e.id === "drip")!.summary, "Standard mixes or your own; converts a dose to mL/hour");
  assert.equal(catalog.find((e) => e.id === "infusion")!.summary, "Converts mcg/kg/min to mL/hour and back");
  assert.deepEqual(catalog.filter((e) => /\bv1\b|↔/.test(e.summary)).map((e) => e.id), []);
});

test("S-153: a page with no context line draws no empty band, and the dose stays open", () => {
  const src = textOf("features/DrugDetail.tsx").replace(/\s+/g, " ");
  assert.match(src, /\{page\.scope \? \( <Panel title="Dosing context" subtitle=\{page\.scope\}[^>]*> \{doses\} <\/Panel> \) : \( <Sections> <SectionRow title="Dose"[^>]*> \{doses\} <\/SectionRow> <\/Sections> \)\}/);
  assert.equal(pages.filter((p) => !p.scope).length, 41, "the rx pages");
});
