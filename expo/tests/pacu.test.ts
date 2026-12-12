import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { pacuEntry } from "../content/pacu";
import { sources } from "../content/sources";
import { toolDefinitions } from "../content/tools";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";
import { ALDRETE_ITEMS, PADS_ITEMS, scoreItems } from "../utils/pacuScores";

const best = (items: typeof ALDRETE_ITEMS) =>
  Object.fromEntries(items.map((i) => [i.id, i.options[0].text]));
const worst = (items: typeof ALDRETE_ITEMS) =>
  Object.fromEntries(
    items.map((i) => [i.id, i.options[i.options.length - 1].text]),
  );

test("J-K26: Aldrete and PADS points follow Miller's Basics Tables 39.1 and 39.2", () => {
  assert.deepEqual(
    ALDRETE_ITEMS.map((i) => i.options.map((o) => o.points)),
    [
      [2, 1, 0],
      [2, 1, 0],
      [2, 1, 0],
      [2, 1, 0],
      [2, 1, 0],
    ],
  );
  // PADS pain is yes 2 / no 1 (no 0 option), so the lowest PADS total is 1.
  assert.deepEqual(
    PADS_ITEMS.map((i) => i.options.map((o) => o.points)),
    [
      [2, 1, 0],
      [2, 1, 0],
      [2, 1, 0],
      [2, 1],
      [2, 1, 0],
    ],
  );
  assert.equal(scoreItems(ALDRETE_ITEMS, best(ALDRETE_ITEMS))?.score, 10);
  assert.equal(scoreItems(ALDRETE_ITEMS, worst(ALDRETE_ITEMS))?.score, 0);
  assert.equal(scoreItems(PADS_ITEMS, worst(PADS_ITEMS))?.score, 1);
  assert.equal(
    scoreItems(ALDRETE_ITEMS, {
      activity: "Moves four extremities on command",
    }),
    null,
  );
  assert.equal(
    scoreItems(ALDRETE_ITEMS, {
      ...best(ALDRETE_ITEMS),
      circulation: "Not a real option",
    }),
    null,
  );
});

test("J-K26: the tools show the total, the 9-point threshold and the items under 2", () => {
  const aldrete = toolDefinitions.find((t) => t.id === "aldrete")!;
  const pads = toolDefinitions.find((t) => t.id === "pads")!;
  const get = (rows: { label: string; value: string }[], l: string) =>
    rows.find((r) => r.label === l)?.value;
  let rows = aldrete.calculate(best(ALDRETE_ITEMS));
  assert.equal(get(rows, "Score"), "10 of 10");
  assert.equal(get(rows, "Discharge score"), "Met (9 or more)");
  assert.equal(get(rows, "Under 2 points"), undefined);
  // 9: one item at 1 point still meets the threshold, and the item is named.
  rows = aldrete.calculate({
    ...best(ALDRETE_ITEMS),
    oxygen: "Needs oxygen to stay over 90%",
  });
  assert.equal(get(rows, "Score"), "9 of 10");
  assert.equal(get(rows, "Discharge score"), "Met (9 or more)");
  assert.equal(get(rows, "Under 2 points"), "Oxygen saturation");
  // 8: two items at 1 point.
  rows = pads.calculate({
    ...best(PADS_ITEMS),
    pain: "No",
    walking: "Needs help",
  });
  assert.equal(get(rows, "Score"), "8 of 10");
  assert.equal(get(rows, "Discharge score"), "Not met (under 9)");
  assert.equal(
    get(rows, "Under 2 points"),
    "Activity, Pain controlled with oral analgesics and acceptable to the patient",
  );
  assert.throws(() => pads.calculate({ vitals: "Within 20%" }), /all five/);
  assert.match(aldrete.formula, /±20, ±20–50 and ±50 mm Hg/);
});

test("J-K26: the PACU page is cited, findable, within the word limit and carries the key numbers", () => {
  for (const id of pacuEntry.sources) assert.ok(sources[id], id);
  for (const id of ["aldrete", "pads", "pacu"])
    assert.ok(
      catalog.some((e) => e.id === id),
      id,
    );
  for (const q of [
    "PACU",
    "recovery room",
    "delayed emergence",
    "Aldrete",
    "PADS",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((e) => ["pacu", "aldrete", "pads"].includes(e.id)),
      q,
    );
  const sections = [...pacuEntry.quick, ...pacuEntry.learn];
  for (const s of sections)
    for (const line of bodyLines(s.body))
      assert.ok(words(line) <= WORD_LIMIT, `${s.title}: ${line}`);
  const text = sections.map((s) => s.body).join("\n");
  for (const must of [
    /every 5 minutes for the first 15 minutes/,
    /over 0\.9/,
    /60–90 minutes/,
    /36 °C/,
    /at least 15 minutes \(Barash\), 20–30 minutes \(Morgan & Mikhail\)/,
    /9 or more/,
    /6 hours after the last dose/,
    /how to reach the anesthesiologist/,
  ])
    assert.match(text, must);
});
