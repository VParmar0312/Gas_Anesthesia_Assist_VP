import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, cheatSheets } from "../content/catalog";
import {
  pediatricAirwayEntry as e,
  pediatricAirwayBands,
} from "../content/pediatricAirway";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { findIdentifiers } from "../utils/deidentify";

test("M-03a: the pediatric airway page is cited, linked and findable", () => {
  for (const id of e.sources) assert.ok(sources[id], id);
  for (const id of e.related)
    assert.ok(
      catalog.some((x) => x.id === id),
      id,
    );
  for (const q of [
    "pediatric tube size",
    "pediatric LMA size",
    "tube leak test",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((x) => x.id === "pediatric-airway"),
      q,
    );
  for (const s of [...e.quick, ...e.learn]) {
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
    assert.deepEqual(findIdentifiers(s.body), [], s.title);
  }
});

test("M-03a: Morgan & Mikhail 7e Table 42-6 bands and the ch 42 formulas", () => {
  assert.deepEqual(
    pediatricAirwayBands.map((b) => [
      b.group,
      b.tubeMm,
      b.depthCm,
      b.blade,
      b.lma,
    ]),
    [
      ["Premature", "2.5–3", "6–9", "00", "none listed"],
      ["Neonate", "3–3.5", "9–10", "0", "1"],
      ["Infant", "3.5–4", "10–12", "1", "1"],
      ["Toddler", "4–4.5", "12–14", "1.5", "2"],
      ["Small child", "4.5–5.5", "14–16", "2", "2.5"],
      ["Large child", "5.5–6 cuffed", "16–18", "3", "3"],
    ],
  );
  const text = e.quick.map((s) => s.body).join("\n");
  for (const must of [
    /4 \+ age\/4/,
    /12 \+ age\/2/,
    /15–25 cm H₂O/,
    /0\.5 mm smaller and larger/,
  ])
    assert.match(text, must);
  const sheet = cheatSheets.find((c) => c.id === "cheat-pediatric-airway");
  assert.ok(sheet);
  assert.equal(sheet.rows.length, pediatricAirwayBands.length);
  assert.equal(
    sheet.rows[3].value,
    "Tube 4–4.5 mm, 12–14 cm at the lips. Blade 1.5. Mask 1. Oral airway 1 (50 mm). LMA 2. Suction 8 F.",
  );
});
