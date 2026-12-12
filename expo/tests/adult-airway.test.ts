import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, cheatSheets } from "../content/catalog";
import {
  adultAirwayEntry as e,
  adultAirwayItems,
  laryngealMaskSizes,
} from "../content/adultAirway";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { findIdentifiers } from "../utils/deidentify";

test("M-03a: the adult airway page is cited, linked and findable", () => {
  for (const id of e.sources) assert.ok(sources[id], id);
  for (const id of e.related)
    assert.ok(
      catalog.some((x) => x.id === id),
      id,
    );
  for (const q of ["adult airway equipment", "adult LMA size", "Guedel size"])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((x) => x.id === "adult-airway"),
      q,
    );
  for (const s of [...e.quick, ...e.learn]) {
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
    assert.deepEqual(findIdentifiers(s.body), [], s.title);
  }
});

test("M-03a: Morgan & Mikhail 7e Tables 19-3 and 19-5 and the sheet built from them", () => {
  assert.deepEqual(
    laryngealMaskSizes.map((m) => [m.size, m.weightKg, m.cuffMl]),
    [
      ["1", "< 6.5", "2–4"],
      ["2", "6.5–20", "up to 10"],
      ["2½", "20–30", "up to 15"],
      ["3", "> 30", "up to 20"],
      ["4", "< 70", "up to 30"],
      ["5", "> 70", "up to 30"],
    ],
  );
  const text = [...e.quick, ...e.learn].map((s) => s.body).join("\n");
  for (const must of [
    /7\.0–7\.5 mm ID/,
    /7\.5–9\.0 mm ID/,
    /cut length 24 cm/,
    /21 cm \(women\) or 23 cm \(men\)/,
    /80 mm \(Guedel 3\)/,
    /100 mm \(Guedel 5\)/,
    /over 30 cm H₂O/,
  ])
    assert.match(text, must);
  const sheet = cheatSheets.find((c) => c.id === "cheat-adult-airway");
  assert.ok(sheet);
  assert.equal(sheet.rows.length, adultAirwayItems.length);
  assert.ok(
    sheet.rows.some(
      (r) =>
        r.value === "Size 4. < 70 kg; cuff up to 30 mL." &&
        r.label === "Laryngeal mask, normal adult",
    ),
  );
  for (const i of adultAirwayItems) assert.ok(sources[i.source], i.device);
});
