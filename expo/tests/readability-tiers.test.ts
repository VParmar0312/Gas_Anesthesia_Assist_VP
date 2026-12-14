// S-008 (packet 008): three-tier budgets from ops/v3/fable/03-VISION-AND-IA.md §5, counted on every library page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog } from "../content/catalog";
import {
  numberChips,
  openingWords,
  TIER_BUDGETS,
  tierReport,
  tierSections,
} from "../content/readability";

test("S-008: the budgets are the ones written in 03 §5", () => {
  assert.deepEqual(TIER_BUDGETS, {
    glanceWords: 12,
    glanceNumbers: 3,
    bullets: 5,
    bulletWords: 14,
    sectionWords: 60,
    paragraphWords: 80,
  });
});

test("S-008: a number or a range is one chip", () => {
  assert.equal(numberChips("Propofol 2–2.5 mg/kg IV"), 1);
  assert.equal(numberChips("MAP 60 and SpO2 92%"), 2);
  assert.equal(numberChips("0.5-1 mcg/kg then 0.1 mcg/kg/min"), 2);
  assert.equal(numberChips("no numbers here"), 0);
});

test("S-008: the tier report covers every library page and counts within its totals", () => {
  const r = tierReport();
  assert.equal(r.pages, catalog.length);
  assert.ok(r.pages >= 663);
  assert.ok(r.glance.over <= r.pages);
  assert.ok(
    r.glance.over >= Math.max(r.glance.overWords, r.glance.overNumbers),
  );
  assert.equal(r.working.sections, tierSections().length);
  assert.ok(r.working.over <= r.working.sections);
  assert.ok(r.working.overBulletWords <= r.working.bullets);
  assert.ok(r.deep.over <= r.deep.paragraphs);
  assert.ok(r.pagesOverAny <= r.pages);
});

test("S-008: every catalog page with Quick sections, a sheet or a checklist has tier-2 sections", () => {
  const pages = new Set(tierSections().map((s) => s.page));
  for (const e of catalog.filter((x) => x.quick.length > 0))
    assert.ok(pages.has(e.id), e.id);
});

test("S-008: closing later Quick sections to their first line never shows more words than every section open", () => {
  const o = openingWords();
  assert.ok(o.pages > 0);
  assert.ok(o.firstOpen <= o.allOpen);
  assert.ok(o.collapsedSections > 0);
});
