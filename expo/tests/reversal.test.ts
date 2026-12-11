import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { sources } from "../content/sources";
import { bodyLines, words, WORD_LIMIT } from "../content/bodyLines";
import { searchEntries } from "../services/search";

const reversal = () => {
  const e = catalog.find((x) => x.id === "reversal");
  assert.ok(e, "reversal entry present");
  return e!;
};

test("J-K33: depth and reversal sections are added and cited", () => {
  const e = reversal();
  const titles = [...e.quick, ...e.learn].map((s) => s.title);
  for (const t of [
    "Sugammadex label context", // the v1 sections are untouched (D-12)
    "Before selecting a regimen",
    "Recovery assessment",
    "Depth of block by twitch count",
    "Which agent suits which depth",
    "Quantitative monitoring",
    "Where to monitor",
    "Acceleromyography and normalization",
    "Neostigmine dosing (Barash 9e)",
    "Sugammadex dosing (Barash 9e, label)",
    "What the guidelines agree on",
  ])
    assert.ok(titles.includes(t), t);
  for (const id of ["bridion", "barash9-ch21", "asa-nmb-2023", "esaic-nmb-2023"]) {
    assert.ok(e.sources.includes(id), `entry cites ${id}`);
    assert.ok(sources[id], `source ${id} registered`);
  }
});

test("J-K33: the depth definitions and doses match Barash 9e ch 21", () => {
  const text = [...reversal().quick, ...reversal().learn]
    .map((s) => s.body)
    .join("\n");
  for (const must of [
    /Deep: no train-of-four twitches, but post-tetanic count 1 or more/,
    /Moderate: 1 to 3 train-of-four twitches/,
    /Shallow: 4 twitches, train-of-four ratio under 0\.4/,
    /Minimal: 4 twitches, ratio 0\.4 to 0\.9/,
    /Recovered: 4 twitches, ratio 0\.9 or more/,
    /0\.4-to-0\.9 blind zone/,
    /adductor pollicis/,
    /reading of 0\.95 against a 1\.1 baseline becomes 0\.85/,
    /minimal block \(4 twitches, no fade\): 15 to 30 mcg\/kg/,
    /40 to 50 mcg\/kg/,
    /glycopyrrolate about 0\.2 mg per 1 mg neostigmine/,
    /count 2 or more: 2 mg\/kg/,
    /Deep block \(count 0 down to a post-tetanic count of 1 to 2\): 4 mg\/kg/,
    /16 mg\/kg/,
    /ASA 2023/,
    /ESAIC 2023/,
  ])
    assert.match(text, must);
});

test("J-K33: every added line is a short bullet and the page is findable", () => {
  for (const s of [...reversal().quick, ...reversal().learn])
    for (const ln of bodyLines(s.body))
      if (ln.startsWith("• ")) {
        assert.ok(words(ln) <= WORD_LIMIT, `${s.title}: ${ln}`);
      }
  for (const q of [
    "train-of-four",
    "residual paralysis",
    "quantitative monitoring",
    "adductor pollicis",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 5)
        .some((e) => e.id === "reversal"),
      q,
    );
});
