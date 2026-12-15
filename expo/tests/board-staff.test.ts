// S-034: a titled staff name on a board is kept for one row only. Synthetic names ("Example", "Sample") only.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readCapture } from "../features/capture/readCapture";
import {
  applyRowStaff,
  dropRowStaff,
  rowStaffCandidates,
  rowStaffFor,
  toggleRowStaff,
} from "../features/capture/boardStaff";

const BOARD =
  "OR 3 0730 Lap chole GA Dr. Example\nOR 3 0930 Inguinal hernia GA LMA Dr Sample\nOR 3 1130 TKA spinal";

function read(raw: string, staff: string[] = []) {
  const r = readCapture(raw, staff, { kind: "board" });
  return { r, names: rowStaffCandidates(raw, staff, r) };
}

test("S-034: each titled name is offered for the row it came from, and only there", () => {
  const { r, names } = read(BOARD);
  assert.equal(r.rows.length, 3);
  assert.deepEqual(names, [["Example"], ["Sample"], []]);
  // The reader itself never keeps the name: it is offered, not applied.
  assert.doesNotMatch(JSON.stringify(r.rows), /Example|Sample/);
});

test("S-034: a choice is tied to its row; nothing is applied to a row the user did not choose for", () => {
  const { r, names } = read(BOARD);
  const choices = toggleRowStaff([], 0, "Example", r.rows[0].label);
  const out = applyRowStaff(r.rows, [], choices, names);
  assert.deepEqual(
    out.map((x) => x.attending),
    ["Example", undefined, undefined],
  );
  // A name offered for row 1 cannot be chosen for row 0 by index.
  const wrong = toggleRowStaff([], 0, "Sample", r.rows[0].label);
  assert.deepEqual(
    applyRowStaff(r.rows, [], wrong, names).map((x) => x.attending),
    [undefined, undefined, undefined],
  );
  // A choice for a row index that does not exist applies nowhere.
  const missing = toggleRowStaff([], 7, "Example", r.rows[0].label);
  assert.deepEqual(
    applyRowStaff(r.rows, [], missing, names).map((x) => x.attending),
    [undefined, undefined, undefined],
  );
  // Tapping the same choice again clears it.
  assert.deepEqual(toggleRowStaff(choices, 0, "Example", r.rows[0].label), []);
});

test("S-034: two rows with different names each keep their own", () => {
  const { r, names } = read(BOARD);
  let choices = toggleRowStaff([], 0, "Example", r.rows[0].label);
  choices = toggleRowStaff(choices, 1, "Sample", r.rows[1].label);
  assert.deepEqual(
    applyRowStaff(r.rows, [], choices, names).map((x) => x.attending),
    ["Example", "Sample", undefined],
  );
});

test("S-034: the same name in two rows is two independent choices", () => {
  const raw =
    "OR 3 0730 Lap chole GA Dr. Example\nOR 3 0930 Inguinal hernia GA LMA Dr. Example";
  const { r, names } = read(raw);
  assert.deepEqual(names, [["Example"], ["Example"]]);
  const one = toggleRowStaff([], 1, "Example", r.rows[1].label);
  assert.deepEqual(
    applyRowStaff(r.rows, [], one, names).map((x) => x.attending),
    [undefined, "Example"],
  );
  const both = toggleRowStaff(one, 0, "Example", r.rows[0].label);
  const cleared = toggleRowStaff(both, 1, "Example", r.rows[1].label);
  assert.deepEqual(
    applyRowStaff(r.rows, [], cleared, names).map((x) => x.attending),
    ["Example", undefined],
  );
});

test("S-034: a deselected row's choice is not applied, and is dropped", () => {
  const { r, names } = read(BOARD);
  let choices = toggleRowStaff([], 0, "Example", r.rows[0].label);
  choices = toggleRowStaff(choices, 1, "Sample", r.rows[1].label);
  // Deselected: the row is not built and its choice cannot move to the next row.
  const out = applyRowStaff(r.rows, [0], choices, names);
  assert.deepEqual(
    out.map((x) => [x.label, x.attending]),
    [
      [r.rows[1].label, "Sample"],
      [r.rows[2].label, undefined],
    ],
  );
  assert.equal(rowStaffFor(choices, 0, r.rows, names, [0]), undefined);
  // The sheet drops the choice on deselection; selecting the row again does not bring it back.
  const dropped = dropRowStaff(choices, 0);
  assert.deepEqual(
    applyRowStaff(r.rows, [], dropped, names).map((x) => x.attending),
    [undefined, "Sample", undefined],
  );
});

test("S-034: editing a row so its name disappears drops the choice", () => {
  const { r, names } = read(BOARD);
  const choices = toggleRowStaff([], 0, "Example", r.rows[0].label);
  // Same row label, name removed from the text.
  const edited = read(
    "OR 3 0730 Lap chole GA\nOR 3 0930 Inguinal hernia GA LMA Dr Sample\nOR 3 1130 TKA spinal",
  );
  assert.deepEqual(edited.names[0], []);
  assert.deepEqual(
    applyRowStaff(edited.r.rows, [], choices, edited.names).map(
      (x) => x.attending,
    ),
    [undefined, undefined, undefined],
  );
  // A line inserted above shifts the rows: the choice does not follow the index onto another case.
  const shifted = read("OR 2 0700 TKA spinal Dr. Example\n" + BOARD);
  assert.deepEqual(
    applyRowStaff(shifted.r.rows, [], choices, shifted.names).map(
      (x) => x.attending,
    ),
    [undefined, undefined, undefined, undefined],
  );
  // Still valid for the unchanged board.
  assert.equal(rowStaffFor(choices, 0, r.rows, names), "Example");
});

test("S-034: no choice where the row cannot be tied to one line, or the name is the patient's", () => {
  // The board reader reads a titled name before an age and sex as the patient: nothing to keep.
  const patient = read(
    "OR 2 0800 Dr. Example 45M lap chole GA\nOR 2 1000 TKA spinal",
  );
  assert.deepEqual(patient.names, [[], []]);
  // Line counts that do not match the reader's output: hide every choice.
  const { r } = read(BOARD);
  assert.deepEqual(rowStaffCandidates(BOARD + "\nextra", [], r), [[], [], []]);
  assert.deepEqual(
    rowStaffCandidates(BOARD, [], { ...r, rowLines: [0, 0, 2] }),
    [[], [], []],
  );
  // A row that already has a listed attending offers nothing more.
  assert.deepEqual(read(BOARD, ["Example"]).names[0], []);
  // A patient cue right before the name.
  assert.deepEqual(
    read("OR 3 0730 Lap chole GA patient Dr. Example\nOR 3 0930 TKA spinal")
      .names[0],
    [],
  );
});

test("S-034: the board strip offers per-row choices with labels that start with the visible words", () => {
  const source = (file: string) =>
    readFileSync(join(__dirname, "..", file), "utf8");
  const strip = source("features/capture/IdentifierStrip.tsx");
  assert.match(strip, /title=\{`Keep as attending · \$\{name\} · case /);
  const sheet = source("features/capture/CaptureSheet.tsx");
  assert.match(sheet, /applyRowStaff\(/);
  assert.match(sheet, /dropRowStaff\(/);
  assert.match(sheet, /setRowStaff\(\[\]\)/);
  assert.doesNotMatch(sheet, /candidates=\{isBoard \? attendingCandidates/);
});
