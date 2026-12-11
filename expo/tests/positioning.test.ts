import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { positioningEntry } from "../content/positioning";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";

test("J-K31: a checklist for each position, cited", () => {
  assert.deepEqual(
    positioningEntry.quick.map((s) => s.title),
    [
      "Every position",
      "Supine",
      "Lithotomy",
      "Lateral decubitus",
      "Prone",
      "Sitting or beach chair",
      "Robotic, steep head-down",
    ],
  );
  for (const id of positioningEntry.sources) assert.ok(sources[id], id);
  assert.ok(catalog.some((e) => e.id === "positioning"));
});

test("J-K31: the advisory's key numbers and checks are on the page", () => {
  const text = [...positioningEntry.quick, ...positioningEntry.learn]
    .map((s) => s.body)
    .join("\n");
  for (const must of [
    /abduction under 90°/,
    /caudal to the axilla, never in it/,
    /fibular head/,
    /two fingerbreadths/,
    /external auditory meatus/,
    /table hinge/,
    /0\.04–0\.5%/,
    /0\.09%/,
  ])
    assert.match(text, must);
});

test("J-K31: every line is a short bullet and the page is findable", () => {
  for (const s of [...positioningEntry.quick, ...positioningEntry.learn])
    for (const ln of bodyLines(s.body)) {
      assert.ok(ln.startsWith("• "), `${s.title}: ${ln}`);
      assert.ok(words(ln) <= WORD_LIMIT, `${s.title}: ${ln}`);
    }
  for (const q of ["ulnar neuropathy", "axillary roll", "beach chair", "lithotomy"])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 5)
        .some((e) => e.id === "positioning"),
      q,
    );
});
