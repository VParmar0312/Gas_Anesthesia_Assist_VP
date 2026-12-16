/** L-10a: every clinical library page lists at least one source; only unit-arithmetic tools may list none. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import { sources } from "../content/sources";

// Pure unit arithmetic (rates, dilutions, percentages, units): no clinical claim to cite (L-10 review, run 141).
const ARITHMETIC = [
  "infusion",
  "dilution",
  "ventilation",
  "dose-volume",
  "percent",
  "units",
];

test("L-10a: only the six unit-arithmetic tools list no source", () => {
  const none = catalog
    .filter((e) => !e.sources.length)
    .map((e) => e.id)
    .sort();
  assert.deepEqual(none, [...ARITHMETIC].sort());
});

test("L-10a: hemorrhage, pediatric preparation and cardiac biomarkers cite registered, read sources", () => {
  const want: Record<string, string[]> = {
    hemorrhage: ["mm7-ch51"],
    pediatric: ["gas-v1", "mm7-ch42", "mm7-ch51", "aha2025-pals"],
    "cardiac-labs": ["mm7-ch21"],
  };
  for (const [id, ids] of Object.entries(want)) {
    const e = catalog.find((x) => x.id === id);
    assert.ok(e, id);
    assert.deepEqual(e.sources, ids, id);
    for (const s of ids)
      assert.ok(sources[s], `${id}: ${s} is not in the source registry`);
  }
});
