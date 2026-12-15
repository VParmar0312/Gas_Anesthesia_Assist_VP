// S-034a: the single-case review strip offers a titled name as attending only where the board reader also reads it as
// staff. Synthetic names only ("Example", "Sample").
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { attendingCandidates } from "../features/capture/readCapture";
import {
  boardPatientNames,
  parseBoardLine,
  patientCueBefore,
} from "../content/acgme/board";

test("S-034a: a titled name right before age and sex is the patient's: no offer", () => {
  for (const line of [
    "Dr. Example 45M lap chole",
    "Dr. Example, 45M lap chole",
    "Dr Example 45 yo F TKA",
    "Dr. Sam Example 45 yo F TKA",
    "Lap chole Dr. Example 45M",
    "OR 3 0730 Dr. Example 45M lap chole",
    "Example, Sam lap chole GA",
  ])
    assert.deepEqual(attendingCandidates(line, []), [], line);
});

test("S-034a: a patient cue before the titled name: no offer", () => {
  for (const line of [
    "pt Dr. Example lap chole",
    "patient Dr Example TKA",
    "Patient: Dr. Example TKA spinal",
    "name = Dr. Example lap chole",
  ])
    assert.deepEqual(attendingCandidates(line, []), [], line);
  assert.ok(patientCueBefore("pt "));
  assert.ok(!patientCueBefore("TKA spinal "));
});

test("S-034a: staff cues are still offered", () => {
  const cases: [string, string[]][] = [
    ["TKA spinal Dr. Example", ["Example"]],
    ["Lap chole w/ Dr. Example", ["Example"]],
    ["with Dr. Example", ["Example"]],
    ["Attending Dr. Example", ["Example"]],
    ["45M lap chole. Attending: Dr. Example", ["Example"]],
    ["45M lap chole GA, Dr. Example", ["Example"]],
    ["Example, Sam lap chole Dr. Sample", ["Sample"]],
    // A clinical word after the surname is the case, as on the board.
    ["Dr. Example Lap chole 45M", ["Example"]],
    // The age is on another line, so the name is not read as the patient's.
    ["Dr. Example\n45M lap chole", ["Example"]],
  ];
  for (const [line, want] of cases)
    assert.deepEqual(attendingCandidates(line, []), want, line);
});

test("S-034a: a name read as the patient on one line is not offered from another line either", () => {
  assert.deepEqual(
    attendingCandidates("Dr. Example 45M lap chole\nGA, Dr. Sample", []),
    ["Sample"],
  );
  // The same name as patient and as staff on one line: the safe side, no offer.
  assert.deepEqual(
    attendingCandidates("Dr. Example 45M lap chole w/ Dr. Example", []),
    [],
  );
});

test("S-034a: the board and the single strip agree, line by line", () => {
  const lines = [
    "Dr. Example 45M lap chole",
    "Lap chole Dr. Example 45M",
    "Dr Example 45 yo F TKA",
    "pt Dr. Example lap chole",
    "patient Dr Example TKA",
    "Example, Sam lap chole GA",
    "TKA spinal Dr. Example",
    "Lap chole w/ Dr. Example",
    "OR 3 0730 Lap chole GA Dr. Example",
    "OR 3 0930 Inguinal hernia GA LMA Dr Sample",
    "OR 4 0730 Dr. Example 62F TKA spinal",
    "Dr. Example Lap chole 45M",
    "Example, Sam lap chole Dr. Sample",
    "OR 3 1130 TKA spinal",
    // S-034b: a cue before the title; the board reader read these as "Dr".
    "Lap chole Attending Dr. Example",
    "45M lap chole. Attending: Dr. Example",
    "Attending Dr Example lap chole",
    "Lap chole Att: Dr. Example",
    "OR 3 1330 Appendectomy GA Attending: Dr. Example",
  ];
  let offered = 0;
  for (const line of lines) {
    const board = parseBoardLine(line, []);
    const single = attendingCandidates(line, []);
    assert.deepEqual(single, board?.attending ? [board.attending] : [], line);
    offered += single.length;
  }
  assert.equal(offered, 11);
});

test("S-034b: a cue before the title: the board reader's attending is the surname, never \"Dr\"", () => {
  const read = (t: string) => {
    const r = parseBoardLine(t, [])!;
    return { label: r.label, attending: r.attending };
  };
  for (const [line, label] of [
    ["Attending Dr. Example lap chole", "lap chole"],
    ["Attending: Dr. Example lap chole", "lap chole"],
    ["attending: Dr. Example lap chole", "lap chole"],
    ["Attending Dr Example lap chole", "lap chole"],
    ["lap chole Attending Dr. Example", "lap chole"],
    ["45M lap chole. Attending: Dr. Example", "lap chole."],
    ["Att: Dr. Example lap chole", "Att: lap chole"],
    ["Anesthesia: Dr. Example lap chole", "Anesthesia: lap chole"],
  ])
    assert.deepEqual(read(line), { label, attending: "Example" }, line);
  // Two name words after the title are kept, as without the cue.
  assert.deepEqual(read("lap chole Attending: Dr. Sam Example"), {
    label: "lap chole",
    attending: "Sam Example",
  });
  // A surname that starts with "Dr" is a name, not a title.
  assert.equal(read("lap chole Attending Drake").attending, "Drake");
  // Patient positions are unchanged: before an age and sex, or after a patient cue.
  for (const line of [
    "Attending Dr. Example 45M lap chole",
    "pt Dr. Example lap chole",
  ]) {
    const r = parseBoardLine(line, [])!;
    assert.equal(r.attending, undefined, line);
    assert.ok(!r.label.includes("Example"), line);
  }
  assert.ok(
    boardPatientNames("Attending Dr. Example 45M lap chole", []).some((n) =>
      n.endsWith("Dr. Example"),
    ),
  );
});

test("S-034a: the board's patient names are what the board reader removes", () => {
  assert.deepEqual(boardPatientNames("Dr. Example 45M lap chole", []), [
    "Dr. Example",
  ]);
  assert.deepEqual(boardPatientNames("TKA spinal Dr. Example", []), []);
  // A known staff name before the age is not the patient's.
  assert.deepEqual(boardPatientNames("Example 45M lap chole", ["Example"]), []);
});

test("S-034a: the single strip still takes its candidates from attendingCandidates", () => {
  const sheet = readFileSync(
    join(__dirname, "../features/capture/CaptureSheet.tsx"),
    "utf8",
  );
  assert.match(
    sheet,
    /candidates=\{isBoard \? \[\] : attendingCandidates\(text, staff\)\}/,
  );
});
