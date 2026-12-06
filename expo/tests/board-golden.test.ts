/**
 * D-32b: the board name rule measured on tests/fixtures/board-golden.json (30 synthetic lines).
 * First run (answers committed first, 2026-12-06): identifiers removed 25/42, procedure words kept 33/41.
 * After the general rule (nameBeforeAge): 42/42 and 40/41. Floors are pinned there; the set is now tuned, so a fresh
 * held-out set is the next measurement (ledger D-32d).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BoardGoldenLine, evaluateBoard } from "../content/acgme/boardEval";
import { nameBeforeAge } from "../content/acgme/board";

const golden: { attendings: string[]; lines: BoardGoldenLine[] } = JSON.parse(
  readFileSync(join(__dirname, "fixtures", "board-golden.json"), "utf8"),
);

test("every identifier on the board golden set is removed from the card label", () => {
  const e = evaluateBoard(golden.lines, golden.attendings);
  assert.equal(e.ids.total, 42);
  assert.deepEqual(
    e.lines.filter((r) => r.leaked.length).map((r) => r.line),
    [],
  );
});

test("procedure words survive (floor 40/41; the one loss is D-32c, the de-identifier's Last, First rule)", () => {
  const e = evaluateBoard(golden.lines, golden.attendings);
  assert.ok(e.keep.kept >= 40, `${e.keep.kept}/${e.keep.total}`);
  assert.ok(e.overRemoved <= 1, String(e.overRemoved));
});

test("capitalized procedure words before the age are never taken as a name", () => {
  for (const b of [
    "Robotic Prostatectomy ",
    "Elective Lap Chole ",
    "Carotid Endarterectomy ",
    "Right TKA ",
    "Add-on Appendectomy ",
    "Whipple ",
  ])
    assert.equal(nameBeforeAge(b, []), null, b);
});

test("name shapes: Title Case, ALL CAPS pairs, initials, honorifics, mid-line, and lower case only at line start", () => {
  const span = (b: string) => {
    const n = nameBeforeAge(b, []);
    return n ? b.slice(n.start, n.end) : null;
  };
  assert.equal(span("Jane Doe "), "Jane Doe");
  assert.equal(span("DOE, JANE "), "DOE, JANE");
  assert.equal(span("J. Doe "), "J. Doe");
  assert.equal(span("Lap chole - Mara Quill "), "Mara Quill");
  assert.equal(span(" |  Ravi Tamsin | "), "Ravi Tamsin");
  assert.equal(span("Ravi Tamsin MRN 4482913 "), "Ravi Tamsin");
  assert.equal(span("jane doe "), "jane doe");
  assert.equal(
    span("Lap chole jane doe "),
    null,
    "lower case mid-line is not taken",
  );
  assert.equal(span("PCNL "), null, "one ALL CAPS word is not taken");
});

test("an attending's name before the age is kept for the attending field", () => {
  assert.equal(nameBeforeAge("Dr Okafor ", ["Okafor"]), null);
});
