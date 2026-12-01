/** D-32, D-33: tonight's board. Every board below is synthetic; names are invented placeholders. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  boardAge,
  isPlanned,
  parseBoard,
  planFromLines,
  readyToLog,
} from "../content/acgme/board";
import { caseProblems } from "../content/acgme/caseModel";

test("board ages become months, never kept as text", () => {
  assert.deepEqual(boardAge("72M lap chole"), { months: 864, text: "72M" });
  assert.equal(boardAge("lap chole 45 yo F")?.months, 540);
  assert.equal(boardAge("6 mo pyloromyotomy")?.months, 6);
  assert.equal(boardAge("3 wk inguinal hernia")?.months, 0);
  assert.equal(boardAge("5 days old TEF")?.months, 0);
  assert.equal(boardAge("L4-5 laminectomy"), null);
  assert.equal(boardAge("C5 corpectomy"), null);
});

const board = `OR 5
0730  Lap chole  58F  Dr Attending A  MRN 00123456
09:30 | Cesarean section, spinal | 31 F | Attending B
Room 3:
7:30am Jane Placeholder 81 yo M AAA open repair, art line
1pm  CABG x3 on CPB 66M
Time Procedure Surgeon
EVAR 74 M Attending A
6 mo pyloromyotomy, GA
`;

test("each case line becomes one planned line; rooms, times, headers, names and IDs are dropped", () => {
  const lines = parseBoard(board, ["Attending A", "Attending B"]);
  assert.equal(lines.length, 6);
  const all = JSON.stringify(lines.map((l) => l.label));
  for (const gone of [
    "OR 5",
    "0730",
    "09:30",
    "7:30am",
    "1pm",
    "Room 3",
    "00123456",
    "Jane",
    "Placeholder",
    "MRN",
    "58F",
    "81 yo",
  ])
    assert.ok(!all.includes(gone), `${gone} in ${all}`);
  assert.deepEqual(
    lines.map((l) => [
      l.label,
      l.ageBand,
      l.attending ?? null,
      l.category ?? null,
      l.anesthesia,
    ]),
    [
      ["Lap chole", "12 to <65 years", "Attending A", null, []],
      [
        "Cesarean section, spinal",
        "12 to <65 years",
        "Attending B",
        "Cesarean section",
        ["Spinal"],
      ],
      [
        "AAA open repair, art line",
        "≥65 years",
        null,
        "Major vessel, open",
        [],
      ],
      ["CABG x3 on CPB", "≥65 years", null, "Cardiac with CPB", []],
      ["EVAR", "≥65 years", "Attending A", "Major vessel, endovascular", []],
      ["pyloromyotomy, GA", "3 months to <3 years", null, null, ["General"]],
    ],
  );
  assert.ok(
    lines[0].findings.length >= 1,
    "the MRN is reported to the resident",
  );
});

test("a planned case is unfinished until confirmed, and only complete ones for today are ready to log", () => {
  const lines = parseBoard(board, ["Attending A", "Attending B"]);
  let n = 0;
  const planned = planFromLines(
    lines,
    "2027-03-05",
    { yearInProgram: 2, site: "Main OR" },
    () => (n += 0.137) % 1,
  );
  assert.equal(
    new Set(planned.map((p) => p.draft.caseId)).size,
    planned.length,
  );
  assert.ok(isPlanned(planned));
  // The cesarean has an attending and a technique, so it is complete; the lap chole has no technique yet.
  assert.deepEqual(caseProblems(planned[1].draft), []);
  assert.ok(caseProblems(planned[0].draft).includes("Anesthesia type"));
  assert.match(planned[0].draft.reconcile![0], /^Planned from tonight's board/);
  assert.deepEqual(readyToLog(planned, "2027-03-04"), [], "not on another day");
  const ready = readyToLog(planned, "2027-03-05");
  assert.deepEqual(
    ready.map((p) => p.draft.procedure),
    ["Cesarean section, spinal"],
  );
  planned[1].loggedAt = "2027-03-05T18:00:00.000Z";
  assert.deepEqual(
    readyToLog(planned, "2027-03-05").map((p) => p.draft.procedure),
    [],
  );
});
