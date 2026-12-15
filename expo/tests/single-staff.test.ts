// S-034a: the single-case review strip offers a titled name as attending only where the board reader also reads it as
// staff. Synthetic names only ("Example", "Sample").
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { attendingCandidates } from "../features/capture/readCapture";
import { deidentify } from "../utils/deidentify";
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
    // S-034c: a patient cue before a staff word and the title; the board reader gives no attending.
    "pt Attending Dr. Example lap chole",
    "patient Attending: Dr Example TKA spinal",
    "Patient: Attending Dr. Sam Example lap chole",
    "name = Attending Dr. Example lap chole GA",
    "Pt: Attending: Dr Example lap chole 45M",
    "lap chole pt Attending Dr. Example",
    "45M lap chole pt: Attending: Dr Example",
    "OR 3 0730 pt Attending Dr. Example lap chole",
    // S-034c: two titled names on one line; the board reader keeps the first as the attending.
    "Lap chole Dr. Example w/ Dr. Sample",
  ];
  let offered = 0;
  for (const line of lines) {
    const board = parseBoardLine(line, []);
    const single = attendingCandidates(line, []);
    assert.deepEqual(single, board?.attending ? [board.attending] : [], line);
    offered += single.length;
  }
  assert.equal(offered, 12);
});

test('S-034b: a cue before the title: the board reader\'s attending is the surname, never "Dr"', () => {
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

test('S-034c: a patient cue before "Attending Dr.": no offer, on a case line, a line with no case, or another line', () => {
  for (const text of [
    "pt Attending Dr. Example lap chole",
    "pt Attending Dr. Example",
    "patient: Att: Dr. Example",
    "Patient name: Staff: Dr Example",
    "45M lap chole\npt Attending Dr. Example",
    "pt Attending Dr. Example\nTKA spinal",
    "pt Attending Dr. Example lap chole\nGA",
  ])
    assert.deepEqual(attendingCandidates(text, []), [], text);
  // A line with no case for the board reader: a staff cue alone is still offered.
  for (const [text, want] of [
    ["with Dr. Example", ["Example"]],
    ["Attending: Dr. Example", ["Example"]],
    ["Attending Dr Example", ["Example"]],
    ["Lap chole GA\nw/ Dr. Example", ["Example"]],
  ] as [string, string[]][])
    assert.deepEqual(attendingCandidates(text, []), want, text);
});

test("S-034c: on a case line the single strip offers only the board reader's attending", () => {
  // The board reader reads one attending per line; a second titled name is not offered there.
  assert.deepEqual(
    attendingCandidates("Lap chole Dr. Example w/ Dr. Sample", []),
    ["Example"],
  );
  // A known staff name is the board reader's attending; another titled name on the line is not offered.
  assert.deepEqual(
    attendingCandidates("Lap chole Dr. Okafor w/ Dr. Example", ["Okafor"]),
    [],
  );
  // On separate lines each name is read with its own line.
  assert.deepEqual(
    attendingCandidates("Lap chole w/ Dr. Example\nTKA spinal Dr. Sample", []),
    ["Example", "Sample"],
  );
});

/** S-034c: synthetic board and note lines, every combination of a patient cue, a staff cue, a name form, an age and sex,
 * a case and the order of the parts, on one line or beside another line. `patientCue`: a patient cue comes before the
 * title with only staff words between ("pt Attending Dr."), not "pt w/ Dr.", where "with" makes the name staff. */
function generated(): { text: string; patientCue: boolean }[] {
  const patientCues = [
    "",
    "pt ",
    "patient ",
    "Patient: ",
    "name = ",
    "Pt: ",
    "Patient name: ",
  ];
  const staffCues = [
    "",
    "Dr. ",
    "Dr ",
    "Attending ",
    "Attending: ",
    "Attending Dr. ",
    "Attending: Dr ",
    "attending dr. ",
    "w/ Dr. ",
    "with Dr ",
    "Att: Dr. ",
    "Anesthesia: Dr. ",
    "Staff: Dr. ",
  ];
  const names = ["Example", "Sam Example", "O'Example-Sample"];
  const ages = ["", "45M", "45 yo F", "6 mo"];
  const cases = ["", "lap chole", "TKA spinal GA"];
  const out = new Map<string, boolean>();
  for (const room of ["", "OR 3 0730 "])
    for (const pc of patientCues)
      for (const sc of staffCues)
        for (const n of names)
          for (const age of ages)
            for (const k of cases) {
              const who = pc + sc + n;
              const forms = [
                [who, age, k],
                [k, who, age],
                [who, k, age],
                [age, k, who],
                [who + ",", age, k],
              ].map((p) => room + p.filter(Boolean).join(" "));
              const texts = [
                ...forms,
                "45M lap chole\n" + forms[0],
                forms[1] + "\nTKA spinal",
                who + "\n" + [age, k].filter(Boolean).join(" "),
              ];
              const cue = pc !== "" && !/^(?:w\/|with)\s/.test(sc);
              for (const t of texts) out.set(t, out.get(t) || cue);
            }
  return [...out].map(([text, patientCue]) => ({ text, patientCue }));
}

test("S-034c: generated lines: the single strip never offers a name the board reader reads as the patient's or after a patient cue", () => {
  let offers = 0;
  let cueOffers = 0;
  let checked = 0;
  for (const { text, patientCue } of generated()) {
    const offered = attendingCandidates(text, []);
    // S-034d: after a patient cue nothing is offered, whatever staff word sits between the cue and the title.
    if (patientCue) cueOffers += offered.length;
    else offers += offered.length;
    checked++;
    for (const line of text.split("\n")) {
      const mine = offered.filter((n) => line.includes(n));
      if (!mine.length) continue;
      const board = parseBoardLine(line, []);
      // On a case line: only the board reader's attending; none when it saw a patient cue or a patient name.
      if (board) assert.deepEqual(mine, [board.attending], text);
      // On any line: never a name the board reader removes as the patient's. On a line with no case: never after a
      // patient cue.
      const patients = boardPatientNames(line, []);
      for (const n of mine)
        assert.ok(
          !patients.some((p) => p.includes(n.split(" ").at(-1)!)),
          text,
        );
      if (!board) assert.ok(!patientCue, text);
    }
  }
  assert.ok(checked > 20000, `only ${checked} generated`);
  assert.equal(cueOffers, 0, "offers after a patient cue");
  // The rule still offers names: the test is not met by offering nothing. S-034d: counted on texts with no patient
  // cue only. Before S-034d the 6756 offers here included 2376 after a patient cue ("pt Att: Dr. Example"), which the
  // old floor of 5000 relied on; the 4380 offers with no patient cue are kept (4428 after S-034d).
  assert.ok(offers >= 4380, `only ${offers} offers`);
});

test("S-034d: a patient cue, then any staff word or a linking verb, then a title: no attending in either reader", () => {
  for (const line of [
    "pt Att: Dr. Example lap chole",
    "pt Staff: Dr. Example lap chole",
    "pt Anesthesia: Dr. Example lap chole",
    "patient: Anesthesiologist Dr. Example lap chole",
    "Pt Att Dr Example TKA spinal",
    "lap chole pt Staff Dr. Example",
    "Patient is Dr. Example lap chole",
    "Patient is Dr. Example",
    "pt name is Dr. Sam Example TKA",
    "OR 3 0730 pt Att: Attending Dr. Example lap chole",
  ]) {
    assert.equal(parseBoardLine(line, [])?.attending, undefined, line);
    assert.deepEqual(attendingCandidates(line, []), [], line);
    assert.ok(
      !(parseBoardLine(line, [])?.label ?? "").includes("Example"),
      line,
    );
  }
  for (const before of [
    "pt Att: ",
    "patient: Anesthesiologist ",
    "Patient is ",
    "pt Staff: Att ",
  ])
    assert.ok(patientCueBefore(before), before);
  // A staff word or "is" with no patient cue before it is not a cue.
  for (const before of [
    "Att: ",
    "lap chole, Anesthesia: ",
    "plan is ",
    "TKA spinal ",
  ])
    assert.ok(!patientCueBefore(before), before);
  // Staff cues with no patient cue are still read and offered.
  for (const line of [
    "Att: Dr. Example lap chole",
    "Staff: Dr. Example lap chole",
    "Anesthesiologist Dr. Example TKA spinal",
    "Pt: lap chole, Attending: Dr. Example",
  ]) {
    assert.equal(parseBoardLine(line, [])?.attending, "Example", line);
    assert.deepEqual(attendingCandidates(line, []), ["Example"], line);
  }
});

test('S-034d: a board time before a staff word and "Dr." is not a street address', () => {
  for (const line of [
    "0730 Attending Dr. Example",
    "OR 3 0730 Attending Dr. Example lap chole",
    "0730 Staff Dr Example TKA",
  ]) {
    const found = deidentify(line, []).findings;
    assert.ok(!found.some((f) => f.type === "PLACE"), line);
    assert.ok(
      found.some((f) => f.type === "NAME" && f.text.endsWith("Example")),
      line,
    );
    assert.deepEqual(attendingCandidates(line, []), ["Example"], line);
  }
  // A street address with "Dr" is still removed.
  assert.ok(
    deidentify("lives at 4410 Harbor View Dr", []).findings.some(
      (f) => f.type === "PLACE",
    ),
  );
});

/** S-034d: every combination of a patient cue (incl. "Patient is"), a staff cue (incl. "Att", "Staff", "Anesthesia",
 * "Anesthesiologist"), a name form, an age and sex, a case and the order of the parts, on one line or beside another.
 * After a patient cue neither reader may set or offer the name as the attending. */
test("S-034d: generated lines: no attending after a patient cue in either reader", () => {
  const patientCues = [
    "pt ",
    "patient ",
    "pt: ",
    "Pt: ",
    "Patient: ",
    "Patient is ",
    "pt is ",
    "name = ",
    "Patient name: ",
    "Patient name is ",
    // S-034e: any punctuation between the cue and what follows.
    "Pt, ",
    "pt (",
    "pt / ",
    "pt. ",
    "Patient - ",
    "pt; ",
  ];
  const staffCues = [
    "Dr. ",
    "Dr ",
    "Attending ",
    "Attending: ",
    "Attending Dr. ",
    "Att: Dr. ",
    "Att Dr. ",
    "Staff: Dr. ",
    "Staff Dr ",
    "Anesthesia: Dr. ",
    "Anesthesia Dr ",
    "Anesthesiologist Dr. ",
    "Anesthesiologist: Dr ",
    "Att: Attending Dr. ",
    // S-034e: punctuation around the staff word.
    "attending Dr. ",
    "(Att) Dr. ",
    "Att.: Dr. ",
    "/ Att: Dr. ",
    "- Staff - Dr ",
  ];
  const names = ["Example", "Sam Example", "O'Example-Sample"];
  let checked = 0;
  for (const room of ["", "OR 3 0730 "])
    for (const pc of patientCues)
      for (const sc of staffCues)
        for (const n of names)
          for (const age of ["", "45M", "6 mo"])
            for (const k of ["", "lap chole", "TKA spinal GA"]) {
              const who = pc + sc + n;
              const forms = [
                [who, age, k],
                [k, who, age],
                [age, k, who],
                [who + ",", age, k],
              ].map((p) => room + p.filter(Boolean).join(" "));
              const last = n.split(" ").at(-1)!;
              for (const t of [
                ...forms,
                "45M lap chole\n" + forms[0],
                forms[1] + "\nTKA spinal",
              ]) {
                checked++;
                assert.ok(
                  !attendingCandidates(t, []).some((o) => o.includes(last)),
                  t,
                );
                for (const line of t.split("\n"))
                  assert.ok(
                    !(parseBoardLine(line, [])?.attending ?? "").includes(last),
                    t,
                  );
              }
            }
  assert.ok(checked > 10000, `only ${checked} generated`);
});

test("S-034e: punctuation between a patient cue, a staff word and the title still means no attending", () => {
  for (const line of [
    "Pt, attending Dr. Example lap chole",
    "pt (Att) Dr. Example",
    "pt / Att: Dr. Example",
    "pt Att.: Dr. Example",
    "Pt; Staff - Dr Example TKA spinal",
    "OR 3 0730 patient (Anesthesia) Dr. Example lap chole",
  ]) {
    assert.equal(parseBoardLine(line, [])?.attending, undefined, line);
    assert.deepEqual(attendingCandidates(line, []), [], line);
  }
  // With no patient cue, or a patient cue followed by case words, a later staff cue is still read and offered.
  for (const line of [
    "Att: Dr. Example lap chole",
    "Pt: lap chole, Attending: Dr. Example",
    "Pt: lap chole; Att: Dr. Example",
    "pt - TKA spinal (Att) Dr. Example",
    "Patient: lap chole / Staff: Dr. Example",
  ]) {
    assert.equal(parseBoardLine(line, [])?.attending, "Example", line);
    assert.deepEqual(attendingCandidates(line, []), ["Example"], line);
  }
});

test("S-034e: the patient-cue check reads only the text near the title, in linear time", () => {
  // Before S-034e a 60 KB run of "is " took about 4.4 s (the cue regex was re-run over the whole prefix per word).
  for (const before of [
    "is ".repeat(20000),
    "att ".repeat(15000),
    "x".repeat(60000) + " ",
  ]) {
    const t = performance.now();
    assert.equal(patientCueBefore(before), false);
    const ms = performance.now() - t;
    assert.ok(ms < 50, `${before.length} chars took ${ms.toFixed(1)} ms`);
  }
  // A cue near the title is still seen after a long prefix; a far one is not needed and a word cut at the window's
  // start never reads as a cue.
  assert.ok(patientCueBefore("lap chole ".repeat(5000) + "pt Att: "));
  const cut = "accept" + " ".repeat(193) + "Att: ";
  assert.equal(
    cut.slice(-200).slice(0, 2),
    "pt",
    'the window starts inside "accept"',
  );
  assert.ok(!patientCueBefore(cut));
});
