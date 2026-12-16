/** D-32, D-33: tonight's board. Every board below is synthetic; names are invented placeholders. */
import { boardAsa } from "../content/boardAsa";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  boardAge,
  confirmPlanned,
  isPlanned,
  parseBoard,
  parseBoardLine,
  planFromLines,
  readyToLog,
  unconfirmedLabels,
} from "../content/acgme/board";
import { caseProblems } from "../content/acgme/caseModel";
import { checklistsForLabel } from "../content/boardChecklists";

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
  // D-33a (GAS2-28 (a)): the board gives no ASA, so even the complete case waits until the resident sets it.
  assert.ok(planned[1].unconfirmed?.includes("asa"));
  assert.deepEqual(
    readyToLog(planned, "2027-03-05"),
    [],
    "ASA not yet confirmed",
  );
  planned[1] = confirmPlanned(planned[1], {
    asa: 2,
    ageBand: planned[1].draft.ageBand,
  });
  assert.equal(planned[1].unconfirmed, undefined);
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

test("W-03b: a titled name is the attending; a titled name where a patient's would be is still removed", () => {
  const read = (t: string) => {
    const r = parseBoardLine(t, [])!;
    return {
      label: r.label,
      attending: r.attending,
      removed: r.findings.map((f) => f.text),
    };
  };
  assert.deepEqual(read("lap chole Dr. Okafor"), {
    label: "lap chole",
    attending: "Okafor",
    removed: [],
  });
  assert.deepEqual(read("0730 OR 4 TKA spinal Dr Okafor"), {
    label: "TKA spinal",
    attending: "Okafor",
    removed: [],
  });
  assert.deepEqual(read("lap chole with Dr. Ada Okafor"), {
    label: "lap chole",
    attending: "Ada Okafor",
    removed: [],
  });
  assert.deepEqual(read("lap chole, attending: Ada Okafor"), {
    label: "lap chole",
    attending: "Ada Okafor",
    removed: [],
  });
  assert.deepEqual(read("Dr. Okafor Lap chole"), {
    label: "Lap chole",
    attending: "Okafor",
    removed: [],
  });
  assert.deepEqual(read("CABG Dr. O'Brien-Lee"), {
    label: "CABG",
    attending: "O'Brien-Lee",
    removed: [],
  });
  // Patient positions: before an age and sex, after a patient cue, or "Lastname, Firstname" opening the line.
  for (const t of [
    "Dr. Smith 54 M lap chole",
    "Dr. Smith, 54F lap chole",
    "patient Dr. Smith lap chole",
    "pt: Dr Smith lap chole",
  ]) {
    const r = read(t);
    assert.equal(r.attending, undefined, t);
    assert.ok(!r.label.includes("Smith"), t);
    assert.ok(
      r.removed.some((x) => x.includes("Smith")),
      t,
    );
  }
  const both = read("Smith, John 54M lap chole Dr. Okafor");
  assert.equal(both.attending, "Okafor");
  assert.deepEqual(both.removed, ["Smith, John"]);
  // Only the first titled name is the attending; a second is removed, never kept in the label.
  const two = read("lap chole Dr. Okafor and Dr. Patel");
  assert.equal(two.attending, "Okafor");
  assert.ok(!two.label.includes("Patel"));
});

test("D-33a: ASA and a missing age band are asked on the card, never logged as the board's placeholder", () => {
  const [withAge, noAge] = planFromLines(
    parseBoard("OR 1 | 0730 | lap chole | 45M\nOR 2 | 0900 | lap chole", []),
    "2027-03-05",
    { yearInProgram: 2, site: "Main OR" },
  );
  assert.deepEqual(withAge.unconfirmed, ["asa"]);
  assert.deepEqual(noAge.unconfirmed, ["asa", "ageBand"]);
  assert.deepEqual(unconfirmedLabels(noAge), ["ASA class", "Patient age band"]);
  // Setting one field confirms only that field.
  const asaSet = confirmPlanned(noAge, { asa: 3 });
  assert.deepEqual(asaSet.unconfirmed, ["ageBand"]);
  assert.equal(asaSet.draft.kind === "procedure" && asaSet.draft.asa, 3);
  assert.ok(isPlanned([withAge, noAge, asaSet]));
  assert.equal(isPlanned([{ ...withAge, unconfirmed: ["weight"] }]), false);
  // A plan saved before D-33a (no list) reads as confirmed, as it was.
  assert.ok(isPlanned([{ draft: withAge.draft }]));
});

test("W-03c: a block with 'catheter' after it is continuous, not also single shot", () => {
  const acl = parseBoardLine("ACL recon GA + adductor canal catheter", [])!;
  assert.deepEqual([...acl.anesthesia].sort(), [
    "General",
    "Peripheral nerve block, continuous",
  ]);
  const two = parseBoardLine(
    "TKA spinal, femoral catheter and popliteal block",
    [],
  )!;
  assert.ok(two.anesthesia.includes("Peripheral nerve block, continuous"));
  assert.ok(
    two.anesthesia.includes("Peripheral nerve block, single shot"),
    "the popliteal block is a single shot",
  );
  // An arterial or Foley catheter is not a block.
  const art = parseBoardLine("CEA under GA, art line catheter", [])!;
  assert.ok(!art.anesthesia.includes("Peripheral nerve block, continuous"));
});

test("W-03d: C/S finds the cesarean setup", () => {
  assert.deepEqual(
    checklistsForLabel("CSE for C/S, twins").map((k) => k.setupId),
    ["setup-cesarean"],
  );
});

test("W-03f: a board line's age decides between the adult and the pediatric page; no age is an adult", () => {
  assert.deepEqual(
    checklistsForLabel("EGD/colonoscopy MAC").map((k) => k.setupId),
    ["setup-gi-endoscopy"],
  );
  assert.deepEqual(
    checklistsForLabel("EGD MAC", 2, "3 to <12 years").map((k) => k.setupId),
    ["setup-pediatric-gi-endoscopy"],
  );
  // Only a pediatric page matches: it stays.
  assert.ok(checklistsForLabel("pyloromyotomy").length > 0);
});

test("W-03j: a written class is offered for explicit confirmation, never committed on parse", () => {
  for (const [line, asa, emergency] of [
    ["stat C-section GA, ASA 3E", 3, true],
    ["Ex lap for SBO, ASA 4E", 4, true],
    ["Hip fx 88F spinal ASA 3", 3, false],
    ["ERCP GA 55F ASA 2", 2, false],
  ] as const) {
    const lines = parseBoard(line, []);
    const [p] = planFromLines(lines, "2026-12-12", {
      yearInProgram: 1,
      site: "Main",
    });
    const hint = boardAsa(p.draft.procedure);
    assert.ok(hint, line);
    assert.ok(p.unconfirmed?.includes("asa"));
    assert.deepEqual(readyToLog([p], "2026-12-12"), []);
    assert.equal(p.draft.kind === "procedure" && p.draft.emergency, false);
    const result = confirmPlanned(p, hint.patch);
    assert.ok(result.draft.kind === "procedure");
    assert.equal(result.draft.asa, asa);
    assert.equal(result.draft.emergency, emergency);
    assert.equal(result.unconfirmed?.includes("asa") ?? false, false);
    assert.equal(
      result.unconfirmed?.includes("ageBand") ?? false,
      !lines[0].ageBand,
    );
  }
});

test("W-03j: no shortcut for ambiguous class, aspirin, doses, history or missing information", () => {
  for (const label of [
    "stat lap chole",
    "ASA 3",
    "lap ASA 81",
    "hip fx ASA 3 mg",
    "lap on ASA 3",
    "prior ASA 2",
    "Lap ASA 3?",
    "CABG ASA 3 vs ASA 4",
    "ERCP ASA 2/3",
    "ERCP ASA 0",
    "ERCP ASA 7",
    "CABG no ASA 4E",
    "lap ASA 4 E",
    "lap ASA 2-3",
  ]) {
    assert.equal(boardAsa(label), undefined, label);
  }
  assert.deepEqual(
    boardAsa("Lap ASA 3")?.patch,
    { asa: 3 },
    "class alone must not reset a confirmed emergency",
  );
});

test("S-030d: a procedure named for the spine or the popliteal artery is not read as a spinal or a nerve block", () => {
  const types = (line: string) => parseBoardLine(line, [])?.anesthesia ?? [];
  // Procedure words, not techniques (found by the S-030a review, run 141).
  assert.deepEqual(types("0730 Posterior spinal fusion GA"), ["General"]);
  assert.deepEqual(types("0800 Femoral-popliteal bypass GA"), ["General"]);
  assert.deepEqual(types("1030 Spinal cord stimulator GA"), ["General"]);
  assert.deepEqual(types("1100 Popliteal artery aneurysm repair GA"), ["General"]);
  // Techniques still read.
  assert.deepEqual(types("0930 TKA spinal"), ["Spinal"]);
  assert.deepEqual(types("1130 Lumbar decompression under spinal"), ["Spinal"]);
  assert.deepEqual(types("1000 Popliteal block for ankle ORIF"), ["Peripheral nerve block, single shot"]);
  assert.deepEqual(types("1200 Ankle ORIF popliteal catheter GA"), ["Peripheral nerve block, continuous", "General"]);
});
