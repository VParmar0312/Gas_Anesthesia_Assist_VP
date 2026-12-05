/** E-04: restore and hide on the review screen; only the reviewed clean text leaves it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyReview, noChoices } from "../utils/deidReview";

const text =
  "Pt Maria Alvarez, MRN 1234567, for lap chole with Trendelenburg; daughter Rosa at bedside";

test("with no choices the review equals the detector's output", () => {
  const r = applyReview(text, [], noChoices);
  assert.equal(
    r.clean,
    "[NAME], [ID], for lap chole with [NAME]; daughter [NAME] at bedside" /* the cue word goes with the name, as the detector has always done */,
  );
  assert.equal(r.hidden.length, 4);
  assert.equal(r.segments.map((s) => s.text).join(""), text);
});

test("restoring a flagged clinical word keeps it everywhere; identifiers stay hidden", () => {
  const r = applyReview(text, [], { restored: ["Trendelenburg"], extra: [] });
  assert.match(r.clean, /with Trendelenburg;/);
  assert.doesNotMatch(r.clean, /Alvarez|1234567|Rosa/);
  assert.equal(r.restoredCount, 1);
  assert.ok(
    r.segments.some((s) => s.kind === "restored" && s.text === "Trendelenburg"),
  );
});

test("hiding a missed word hides every occurrence, case-insensitively, as whole words only", () => {
  const t = "Kept for Okoro: okoro prefers TIVA; Okoroafor is a different word";
  const r = applyReview(t, [], {
    restored: [],
    extra: [{ text: "Okoro", type: "NAME" }],
  });
  assert.equal(r.addedCount, 2);
  assert.match(r.clean, /for \[NAME\]: \[NAME\] prefers TIVA; Okoroafor/);
  // Too short to hide safely.
  assert.equal(
    applyReview("a b c", [], {
      restored: [],
      extra: [{ text: "a", type: "NAME" }],
    }).addedCount,
    0,
  );
});
