import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { catalog, cheatSheets } from "../content/catalog";
import {
  antibioticProphylaxisEntry as e,
  prophylaxisAgents,
} from "../content/antibioticProphylaxis";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { findIdentifiers } from "../utils/deidentify";
import { ANTIBIOTIC_PROCEDURES } from "../content/appstore/calculators.v1";

test("J-K51: the antibiotic prophylaxis page is cited, linked and findable", () => {
  for (const id of e.sources) assert.ok(sources[id], id);
  for (const id of e.related)
    assert.ok(
      catalog.some((x) => x.id === id),
      id,
    );
  for (const q of [
    "antibiotic prophylaxis",
    "cefazolin dose",
    "penicillin allergy",
    "redosing antibiotics",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((x) => x.id === "antibiotic-prophylaxis"),
      q,
    );
});

test("J-K51: ASHP 2013 doses (Stoelting 6e Tables 41.1–41.2), within the word limit, no identifier flags", () => {
  const sections = [...e.quick, ...e.learn];
  for (const s of sections) {
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
    assert.deepEqual(findIdentifiers(s.body), [], s.title);
  }
  const text = sections.map((s) => s.body).join("\n");
  for (const must of [
    /within 60 minutes before incision; vancomycin and fluoroquinolones within 120 minutes/,
    /Cefazolin 2 g, 3 g at 120 kg or more; redose every 4 hours/,
    /Cefoxitin 2 g, every 2 hours/,
    /Clindamycin 900 mg, every 6 hours/,
    /Gentamicin 5 mg\/kg once/,
    /ideal \+ 0\.4 × \(actual − ideal\)/,
    /Cefazolin 30 mg\/kg/,
    /over 1,500 mL/,
    /Stop within 24 hours/,
    /about 1%/,
    /at least 5 minutes before inflation/,
    /HerniaSurge 2018/,
  ])
    assert.match(text, must);
});

// J-K51 reconciliation: every cefazolin dose the case setups and checklists state, counted. Adult doses agree
// with ASHP 2013 (2 g, 3 g at 120 kg or more). The rest are Jaffe's own numbers, kept as written and listed in
// row J-K51a for a D-52 ruling; a new dose form, or a change in a count, fails here so it is looked at.
test("J-K51: cefazolin doses in the case setups and checklists are inventoried", () => {
  const files = ["content/caseSetupBodies.ts", "content/caseChecklists.ts"];
  const text = files
    .map((f) => readFileSync(join(__dirname, "..", f), "utf8"))
    .join("\n");
  const counts: Record<string, number> = {};
  const re = /cefazolin\)?,?\s*\(?(\d[\d.,–-]*\s*(?:g|mg\/kg|mg))\b/gi;
  for (const m of text.matchAll(re)) counts[m[1]] = (counts[m[1]] ?? 0) + 1;
  const asGuideline = ["2 g", "3 g", "2–3 g"];
  const adultAgree = asGuideline.reduce((n, k) => n + (counts[k] ?? 0), 0);
  assert.ok(adultAgree >= 241, `adult doses that match ASHP: ${adultAgree}`);
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(counts).filter(([k]) => !asGuideline.includes(k)),
    ),
    {
      "30 mg/kg": 55, // ASHP 2013; Jaffe's 25 and 25-30 mg/kg moved to 30 (J-K51a, Corrections)
      "20–40 mg/kg": 1, // Jaffe pediatric hand surgery, up to 2 g
      "1 g": 1, // Jaffe: open globe, IV gentamicin 80 mg with cefazolin 1 g: treatment of a contaminated wound, outside ASHP prophylaxis (J-K51a)
      "50–100 mg": 3, // subconjunctival (eye), not IV
    },
  );
});

// V-calc (run 126): the v1 antibiotic calculator's allergy alternatives use the ASHP 2013 prophylaxis doses
// (Stoelting 6e Table 41.1): clindamycin 900 mg (was 600 mg) and gentamicin 5 mg/kg once (was 1.5 mg/kg in three
// rows). Logged in the ledger's Corrections table.
test("V-calc: v1 antibiotic alternatives carry ASHP 2013 clindamycin and gentamicin doses", () => {
  const alts = ANTIBIOTIC_PROCEDURES.map((p) => p.altPCN).join("\n");
  assert.doesNotMatch(alts, /Clindamycin 600 mg/);
  assert.doesNotMatch(alts, /Gentamicin 1\.5 mg\/kg/);
  assert.equal(alts.match(/Clindamycin 900 mg IV/g)?.length, 5);
  assert.equal(alts.match(/Gentamicin 5 mg\/kg/g)?.length, 5);
  for (const p of ANTIBIOTIC_PROCEDURES.filter(
    (x) => x.firstLine === "Cefazolin",
  ))
    assert.match(p.dose, /2 g IV \(<120 kg\); 3 g IV \(≥120 kg\)/, p.label);
});

test("M-03a: the antibiotic cheat sheet is built from the Table 41.1 data, and the page states the same numbers", () => {
  const sheet = cheatSheets.find((c) => c.id === "cheat-antibiotics");
  assert.ok(sheet);
  assert.equal(sheet.rows.length, prophylaxisAgents.length);
  assert.equal(
    sheet.rows.find((r) => r.label === "Cefazolin")?.value,
    "Adult 2 g; 3 g at 120 kg or more. Child 30 mg/kg. Redose: every 4 h.",
  );
  // The page's prose names the same dose and interval for the agents it lists.
  const page = [...e.quick, ...e.learn].map((s) => s.body).join("\n");
  for (const phrase of [
    "Cefazolin 2 g, 3 g at 120 kg or more; redose every 4 hours",
    "Cefoxitin 2 g, every 2 hours",
    "Cefotetan 2 g, every 6 hours",
    "Cefuroxime 1.5 g, every 4 hours",
    "Ampicillin-sulbactam 3 g, every 2 hours",
    "Clindamycin 900 mg, every 6 hours",
    "Vancomycin 15 mg/kg and metronidazole 500 mg: no redose",
    "Gentamicin 5 mg/kg once",
  ]) {
    assert.ok(page.includes(phrase), phrase);
    const agent = prophylaxisAgents.find((a) =>
      phrase.toLowerCase().startsWith(a.agent.toLowerCase() + " "),
    )!;
    assert.ok(phrase.includes(agent.adult.split(/[;,]/)[0]), agent.agent);
    if (agent.redoseHours)
      assert.ok(
        phrase.includes(`every ${agent.redoseHours} hours`),
        agent.agent,
      );
  }
  const ids = new Set(catalog.map((x) => x.id));
  assert.ok(ids.has("cheat-antibiotics"));
});
