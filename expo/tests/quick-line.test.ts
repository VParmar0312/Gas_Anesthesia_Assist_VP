/**
 * D-91 (owner, GAS2-Y05A-1 option c): Quick-view lines on library pages are drawn to three lines with a visible More;
 * In-depth always draws them whole; checklist items and drug-page dose lines are never clamped. The rendered check is
 * scripts/quick-lines-check.js on the web export; these source checks keep the wiring from drifting.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");

test("D-91: three lines, and the spoken name carries the visible More or Less", () => {
  const src = read("features/QuickLine.tsx");
  assert.match(src, /export const QUICK_LINES = 3;/);
  assert.match(src, /"More, show the whole line"/);
  assert.match(src, /"Less, show less of this line"/);
  assert.match(src, /minHeight: 44/);
});

test("D-91: only Quick view clamps; In-depth draws every line whole", () => {
  const page = read("app/library/[id].tsx");
  assert.match(page, /quick=\{mode !== "learn"\}/);
  assert.match(page, /const Line = quick \? QuickLine : Highlighted;/);
});

test("D-91: checklist items and drug pages never use the clamp", () => {
  // Imports and use, not comments.
  const uses = /from "[^"]*QuickLine"|<QuickLine\b/;
  assert.doesNotMatch(read("features/CaseChecklist.tsx"), uses);
  assert.doesNotMatch(read("features/CaseSections.tsx"), uses);
  assert.doesNotMatch(read("features/DrugDetail.tsx"), uses);
  assert.doesNotMatch(read("features/DrugDetail.tsx"), /numberOfLines/);
});
