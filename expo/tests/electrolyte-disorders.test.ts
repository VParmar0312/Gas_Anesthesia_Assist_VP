import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { electrolyteDisordersEntry as e } from "../content/electrolyteDisorders";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { findIdentifiers } from "../utils/deidentify";

test("J-K24: the electrolyte card is cited, linked and findable", () => {
  for (const id of e.sources) assert.ok(sources[id], id);
  for (const id of e.related)
    assert.ok(
      catalog.some((x) => x.id === id),
      id,
    );
  assert.deepEqual(
    e.quick.map((s) => s.title),
    ["Sodium", "Potassium", "Calcium", "Magnesium"],
  );
  for (const q of [
    "hyperkalemia",
    "hyponatremia",
    "hypocalcemia",
    "hypomagnesemia",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((x) => x.id === "electrolyte-disorders"),
      q,
    );
});

test("J-K24: Morgan & Mikhail ch 49 thresholds and doses, within the word limit, no identifier flags", () => {
  const sections = [...e.quick, ...e.learn];
  for (const s of sections) {
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
    assert.deepEqual(findIdentifiers(s.body), [], s.title);
  }
  const text = sections.map((s) => s.body).join("\n");
  for (const must of [
    /sodium over 130 mEq\/L/,
    /over 150 mEq\/L/,
    /3 mEq\/L or more/,
    /above 4 mEq\/L/,
    /No succinylcholine/,
    /over 6 mEq\/L/,
    /8 mEq\/h peripherally, 10–20 mEq\/h centrally/,
    /272 mg/,
    /1–2 g IV over 10–60 minutes/,
  ])
    assert.match(text, must);
});
