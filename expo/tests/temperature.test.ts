import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { temperatureEntry } from "../content/temperature";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { findIdentifiers } from "../utils/deidentify";

test("J-K52: the temperature card is cited, linked to the MH crisis and findable", () => {
  for (const id of temperatureEntry.sources) assert.ok(sources[id], id);
  for (const id of temperatureEntry.related)
    assert.ok(
      catalog.some((e) => e.id === id),
      id,
    );
  for (const q of [
    "hypothermia",
    "forced air warming",
    "temperature probe",
    "prewarming",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((e) => e.id === "temperature"),
      q,
    );
});

test("J-K52: key numbers from Ehrenwerth ch 14 and MGH ch 19, within the word limit, no identifier flags", () => {
  const sections = [...temperatureEntry.quick, ...temperatureEntry.learn];
  for (const s of sections) {
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
    assert.deepEqual(findIdentifiers(s.body), [], s.title);
  }
  const text = sections.map((s) => s.body).join("\n");
  for (const must of [
    /0\.5–1\.5 °C in the first 30 minutes/,
    /about 45 cm from the nose/,
    /general anesthetics over 30 minutes/,
    /36 °C or above in the 30 minutes before or 15 minutes after/,
    /15–30 minutes before induction/,
    /exceeds 48 °C/,
    /aortic cross-clamp/,
    /average 42 °C or less, maximum 43 °C/,
  ])
    assert.match(text, must);
});
