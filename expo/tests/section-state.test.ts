// S-008 (03 §5 rule 2): a Quick-view section's open state is remembered per page type, not per page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isSectionState, pageType, sectionOpen, setSectionOpen, type SectionState } from "../content/sectionState";
import { catalog } from "../content/catalog";

const read = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8");

test("S-008: page types follow 03 §5 (block pages are their own type)", () => {
  assert.equal(pageType({ id: "block-pecs-serratus", kind: "topic" }), "block");
  assert.equal(pageType({ id: "pocus", kind: "topic" }), "topic");
  assert.equal(pageType({ id: "setup-lap-chole", kind: "procedure" }), "procedure");
  // Every type the catalog yields fits the store guard's bound.
  assert.ok(new Set(catalog.map(pageType)).size <= 12);
});

test("S-008: first section always open; later ones closed until opened, then open on every page of that type", () => {
  let st: SectionState = {};
  assert.equal(sectionOpen(st, "block", "Volume", 0), true);
  assert.equal(sectionOpen(st, "block", "Needle", 3), false);
  st = setSectionOpen(st, "block", "Needle", true);
  assert.equal(sectionOpen(st, "block", "Needle", 3), true, "same type, any page");
  assert.equal(sectionOpen(st, "block", "Needle", 5), true, "position does not matter, the title does");
  assert.equal(sectionOpen(st, "procedure", "Needle", 3), false, "another type keeps its own state");
  st = setSectionOpen(st, "block", "Needle", false);
  assert.deepEqual(st, {}, "closing forgets: the record holds only what is open");
});

test("S-008: the store guard takes only small records of content titles and booleans", () => {
  assert.ok(isSectionState({}));
  assert.ok(isSectionState({ block: { Volume: true }, procedure: { "Before the case": false } }));
  assert.ok(!isSectionState([]));
  assert.ok(!isSectionState({ block: { Volume: "yes" } }));
  assert.ok(!isSectionState({ block: { ["x".repeat(121)]: true } }));
  assert.ok(!isSectionState(Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`t${i}`, {}]))));
  // Every real section title fits.
  const titles = catalog.flatMap((e) => e.quick.map((s) => s.title));
  assert.ok(titles.every((t) => t.length > 0 && t.length <= 120));
});

test("S-008: library pages keep Quick sections' state in the store, not per panel", () => {
  const page = read("app", "library", "[id].tsx").replace(/\s+/g, " ");
  assert.match(page, /open=\{sectionOpen\(sections, pageType\(entry\), s\.title, i\)\}/);
  assert.match(page, /setSectionOpen\(st, pageType\(entry\), s\.title, o\)/);
  assert.match(read("services", "data.ts"), /"gas:section-state:v1"/);
  const panel = read("components", "ui", "clinical.tsx");
  assert.match(panel, /const opened = openProp \?\? ownOpen;/);
});
