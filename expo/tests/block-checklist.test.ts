/**
 * H-34: pre-block checklist and block note (content/blockChecklist.ts; /(tabs)/or/block-checklist).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blockChecklist,
  blockNoteText,
  BlockNote,
} from "../content/blockChecklist";
import { findIdentifiers } from "../utils/deidentify";
import { sources } from "../content/sources";
import { catalog } from "../content/catalog";

const base: BlockNote = {
  block: "Interscalene block",
  side: "Left",
  agent: "Bupivacaine, plain",
  percent: "0.5",
  volumeMl: "20",
  guidance: "Ultrasound",
  catheter: "No",
  checked: blockChecklist.map((i) => i.id),
};

test("checklist covers the row: side, consent, monitors, dose, LAST kit; every item has a source", () => {
  const ids = blockChecklist.map((i) => i.id);
  for (const id of ["site", "consent", "monitors", "dose", "drugs", "observe"])
    assert.ok(ids.includes(id), id);
  for (const i of blockChecklist) assert.ok(sources[i.source], i.source);
  assert.match(blockChecklist.find((i) => i.id === "drugs")!.label, /lipid/);
  assert.match(
    blockChecklist.find((i) => i.id === "observe")!.label,
    /30 minutes/,
  );
});

test("note: mg = percent × 10 × mL; all confirmed lists nothing missing", () => {
  const text = blockNoteText(base);
  // 0.5% × 10 × 20 mL = 100 mg
  assert.match(text, /Bupivacaine, plain 0\.5%, 20 mL \(100 mg\)/);
  assert.match(text, /13 of 13 confirmed/);
  assert.doesNotMatch(text, /Not confirmed/);
});

test("note names unconfirmed items and refuses an incomplete dose or block", () => {
  const text = blockNoteText({ ...base, checked: ["consent"] });
  assert.match(text, /1 of 13 confirmed/);
  assert.match(text, /Not confirmed: Pre-block check/);
  assert.throws(() => blockNoteText({ ...base, side: "" }), /block and side/);
  assert.throws(
    () => blockNoteText({ ...base, volumeMl: "0" }),
    /concentration and volume/,
  );
});

test("the note carries no patient identifiers (D-07)", () => {
  assert.deepEqual(
    findIdentifiers(blockNoteText({ ...base, checked: [] })),
    [],
  );
  const keys = Object.keys(base);
  for (const k of keys) assert.doesNotMatch(k, /name|mrn|dob|birth|patient/i);
});

test("listed among the OR tools", () => {
  assert.ok(
    catalog.some((e) => e.id === "block-checklist" && e.kind === "tool"),
  );
});
