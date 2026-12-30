/**
 * S-093 bug bash, round 1: typed and pasted case text that Gas misread. One block per report (B01, B02, B03, B04, B06,
 * B07, B08, B09, B11), with the reports' own lines. Synthetic text only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  nameBeforeAge,
  parseBoard,
  parseBoardLine,
  planFromLines,
} from "../content/acgme/board";
import { plannedForLog } from "../content/acgme/planToCase";
import { boardAsa } from "../content/boardAsa";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { checklistFor } from "../content/caseChecklists";
import {
  confirmAsks,
  fromPlanned,
  startFromPlan,
  startFromText,
  type GasCase,
} from "../content/caseWorkspace";
import { firstDetailBuildText } from "../content/firstDetail";
import { confirmRows } from "../content/logFlow";
import {
  answerLogQuestion,
  changeLogAnswer,
  logQuestions,
  reopenQuestion,
  savedFields,
} from "../content/logQuestions";
import { searchAliases } from "../content/searchAliases";
import { caseView } from "../features/case/caseView";
import { loggedCaseCard, otherCaseCard } from "../features/case/orCaseCards";
import { readCapture } from "../features/capture/readCapture";
import { planCard } from "../features/plan/planModel";
import { todayView } from "../features/today/todayView";
import { fileText } from "./helpers/source";

const DAY = "2026-12-21";
const now = new Date("2026-12-21T12:00:00Z");
const ctx = {
  today: DAY,
  yearInProgram: 1 as const,
  site: "Main OR",
  attending: "Attending A",
};
const start = (
  text: string,
  defaults: object = { yearInProgram: 1, site: "Main OR" },
) =>
  startFromText(
    text,
    DAY,
    defaults as never,
    [],
    "case-1",
    now,
    checklistFor,
    (id) => id,
    () => [],
  )!.case;
/** What Build case and Just log it keep for a note (CaptureSheet: plannedForLog, then startFromPlan). */
const fromNote = (text: string): GasCase => {
  const { parsed } = readCapture(text, [], { kind: "note" });
  const p = plannedForLog(parsed, {}, ctx, DAY, new Set());
  const c = startFromPlan(
    p.draft,
    parsed,
    "plan",
    "case-1",
    now,
    checklistFor,
    (id) => id,
  );
  return p.unconfirmed ? { ...c, asks: confirmAsks(p.unconfirmed) } : c;
};
const draftOf = (c: GasCase) => {
  assert.equal(c.draft.kind, "procedure");
  return c.draft as Extract<GasCase["draft"], { kind: "procedure" }>;
};
const types = (line: string) => parseBoardLine(line, [])?.anesthesia;

test("B02: csection is not a combined spinal-epidural; the abbreviation still is", () => {
  for (const s of [
    "csection",
    "c-section",
    "c section",
    "csection 31F",
    "0930 csection 31F",
  ])
    assert.deepEqual(types(s), [], s);
  for (const s of [
    "csection spinal",
    "csection w spinal",
    "c-section spinal",
    "c section spinal",
    "0930 csection 31F spinal",
  ])
    assert.deepEqual(types(s), ["Spinal"], s);
  for (const s of ["labor cse", "TKA CSE", "TKA c.s.e.", "TKA C.S.E. 70F"])
    assert.ok(types(s)?.includes("Combined spinal-epidural"), s);
  for (const s of ["TKA combined spinal", "TKA combined spinal-epidural"])
    assert.ok(types(s)?.includes("Combined spinal-epidural"), s);
});

test("B02: no other technique or category hint matches the start of a longer word", () => {
  assert.deepEqual(types("Thyroidectomy GA, continuous nerve monitoring"), [
    "General",
  ]);
  assert.deepEqual(types("TKA spinal, continuous nerve block"), [
    "Spinal",
    "Peripheral nerve block, continuous",
    "Peripheral nerve block, single shot",
  ]);
  assert.equal(
    parseBoardLine("Mediastinoscopy GA", [])?.category,
    "Intrathoracic, non-cardiac",
  );
  assert.equal(
    parseBoardLine("anterior mediastinal mass GA", [])?.category,
    "Intrathoracic, non-cardiac",
  );
  // Every alternation in the two hint tables closes its last word.
  const src = fileText("content/acgme/board.ts");
  const hints = src.slice(
    src.indexOf("const categoryHints"),
    src.indexOf("/** Title-case name word"),
  );
  assert.doesNotMatch(hints, /(?<!\(\?!\[a-z\])\)\/i,/);
});

test("B01: every line that looks like a case is a row or is named as not read", () => {
  const board =
    "0730 lap chole 45M GA\n0900 john smith 3yo\n1030 TKA 70F spinal\nOR 4 GA\n\n1200 csection 30F\nmary jones 41F";
  const r = readCapture(board, []);
  assert.equal(r.kind, "board");
  assert.equal(r.rows.length, 3);
  assert.deepEqual(r.unread, [
    { line: 2, time: "0900" },
    { line: 4 },
    { line: 7 },
  ]);
  assert.doesNotMatch(
    JSON.stringify([r.rows, r.unread]),
    /smith|jane|doe|mary|jones/i,
  );
  // The rows and the named lines together are every line that holds a case.
  assert.equal(
    r.rows.length + r.unread.length,
    board.split("\n").filter((l) => l.trim()).length,
  );
  // A header, a blank line and a line with no time, room or age are not named.
  assert.deepEqual(
    readCapture("OR 5\n0730 lap chole GA\n0930 TKA spinal\n--", []).unread,
    [],
  );
  // Lines that are all unreadable still open as a board, never as one note.
  const none = readCapture("0730 john smith 45M\n0900 jane doe 50F", []);
  assert.equal(none.kind, "board");
  assert.deepEqual([none.rows.length, none.unread.length], [0, 2]);
  // The name on such a line is removed from the text the case keeps too.
  for (const t of ["jane doe 3yo GA", "0900 jane doe 94F", board]) {
    assert.doesNotMatch(
      JSON.stringify(readCapture(t, [])),
      /smith|jane|doe|mary|jones/i,
      t,
    );
    assert.ok(readCapture(t, []).removed.includes("NAME"), t);
  }
  assert.equal(
    readCapture("acoustic neuroma 45M", []).parsed.clean,
    "acoustic neuroma 45M",
  );
  // An age over 89 is a tag by then; its line is still named.
  assert.deepEqual(
    readCapture("0730 lap chole GA\n0900 TKA spinal\njane doe 94F", []).unread,
    [{ line: 3 }],
  );
});

test("B01: both board screens show the lines that were not read, beside the count", () => {
  for (const f of ["features/capture/CaptureSheet.tsx", "app/board.tsx"])
    assert.match(fileText(f), /unreadLine\(/, f);
});

test("B08: the reports' procedures stay, and names in the same place still go", () => {
  for (const [line, label] of [
    ["dental rehab 3yo", "dental rehab"],
    ["0900 dental rehab 3yo", "dental rehab"],
    ["cleft palate 8mo", "cleft palate"],
    ["wisdom teeth 19F MAC", "wisdom teeth MAC"],
    ["sinus surgery 33M GETA", "sinus surgery GETA"],
    ["Cleft palate 8mo", "Cleft palate"],
  ]) {
    assert.equal(parseBoardLine(line, [])?.label, label, line);
    assert.deepEqual(readCapture(line, []).removed, [], line);
  }
  assert.equal(
    readCapture(
      "0730 lap chole 45M GA\n0900 dental rehab 3yo\n1030 TKA 70F spinal\n1200 csection 30F",
      [],
    ).rows.length,
    4,
  );
  for (const line of [
    "jane doe 3yo GA",
    "wisdom okafor 19F MAC",
    "JANE DOE 33M GETA",
    "Jane Doe 8mo GA",
  ])
    assert.doesNotMatch(
      readCapture(line, [])
        .rows.map((r) => r.label)
        .join(),
      /jane|doe|wisdom|okafor/i,
      line,
    );
});

const words = () =>
  [...fileText("utils/procedureWords.ts").matchAll(/^\s+"([^"]*)"/gm)].flatMap(
    (m) => m[1].trim().split(" "),
  );

test("B08: each procedure word is one the app's own content uses, and none is a name in the identifier sets", () => {
  assert.ok(words().length >= 100);
  const content = new Set(
    [
      ...caseSetupIndex.flatMap((s) => [s.title, ...s.aliases]),
      JSON.stringify(searchAliases),
      fileText("content/caseChecklists.ts"),
    ]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z-]+/),
  );
  assert.deepEqual(
    words().filter((w) => !content.has(w)),
    [],
  );
  const names = new Set<string>();
  const add = (s: string) =>
    s
      .toLowerCase()
      .split(/[^a-z-]+/)
      .forEach((w) => names.add(w));
  const dc = readCapture("D&C\nhysteroscopy 34F GA", []);
  assert.equal(dc.several, false);
  assert.notEqual(dc.kind, "board");
  assert.deepEqual(dc.parsed.fields.anesthesia, ["General"]);
  const read = (f: string) =>
    JSON.parse(readFileSync(join(__dirname, "fixtures", `${f}.json`), "utf8"));
  for (const f of [
    "deid-golden",
    "deid-heldout",
    "deid-l18",
    "deid-l18-b",
    "deid-l18-heldout",
    "deid-l19c",
    "deid-l19c-fresh",
  ])
    for (const s of read(f).snippets)
      for (const i of s.identifiers) if (i.type === "NAME") add(i.text);
  for (const f of ["board-golden", "board-heldout", "board-heldout3"])
    for (const l of read(f).lines) l.ids.forEach(add);
  assert.ok(names.size > 100);
  assert.deepEqual(
    words().filter((w) => names.has(w)),
    [],
  );
});

test("B08: a first and last name beside a procedure word is still removed, in any case and either order", () => {
  let n = 0;
  for (const w of words())
    for (const line of [
      `jane doe ${w} 45M`,
      `${w} jane doe 45M`,
      `jane doe cleft ${w} 45M`,
      `Jane Doe 45M ${w}`,
      `JANE DOE 45M ${w}`,
    ]) {
      n++;
      const r = readCapture(`${line} GA`, []);
      assert.doesNotMatch(
        [r.parsed.clean, ...r.rows.map((x) => x.label)].join("\n"),
        /\b(?:jane|doe)\b/i,
        line,
      );
    }
  assert.ok(n > 500);
});

test("B08: one surname beside any procedure word is removed from the text kept, the rows, the title and what is sent", () => {
  const lines = words().flatMap((w) => [
    `smith ${w} 45M GA`,
    `${w} smith 45M GA`,
  ]);
  lines.push(
    "smith cleft palate 8mo GA",
    "0900 smith cleft palate 8mo GA",
    "smith dental rehab 3yo GA",
    "wisdom smith 19F MAC",
    "smith wisdom teeth 19F MAC",
  );
  const kept = lines.filter((line) => {
    const r = readCapture(line, []);
    return /smith/i.test(
      JSON.stringify([
        r.parsed.clean,
        r.rows,
        fromNote(line).draft,
        firstDetailBuildText(line, []),
      ]),
    );
  });
  assert.deepEqual(kept, []);
  for (const line of lines)
    assert.ok(readCapture(line, []).removed.includes("NAME"), line);
});

test("B08: far fewer of Gas's own case names, typed in lower case, are taken as a patient's name before an age", () => {
  const all = caseSetupIndex
    .flatMap((s) => [
      s.title.replace(/:.*$/, "").replace(/\s*\([^)]*\)/g, ""),
      ...s.aliases,
    ])
    .map((t) => `${t.toLowerCase()} `);
  const taken = all.filter((t) => nameBeforeAge(t, [])).length;
  console.log(
    `lower-case setup names taken as a patient's: ${taken}/${all.length}`,
  );
  assert.equal(all.length, 3046);
  // 156 at the fix; 589 before it. The rest hold a word that could be a name and are not listed without a capital.
  assert.ok(taken <= 156, `${taken}/${all.length}`);
});

const TWO = [
  "cysto MAC 55F asa 2, then TURP spinal 71M asa 3",
  "lap chole 45M asa 2 GETA; then L TKA 70F asa 3 spinal",
];
test("B03: two patients in one typed note open as a board, each with only their own facts", () => {
  const [a, b] = TWO.map((t) => readCapture(t, []));
  for (const r of [a, b]) {
    assert.equal(r.kind, "board");
    assert.equal(r.rows.length, 2);
  }
  assert.deepEqual(
    a.rows.map((x) => [
      x.label,
      x.ageBand,
      x.anesthesia,
      boardAsa(x.label)?.patch.asa,
    ]),
    [
      ["cysto MAC asa 2", "12 to <65 years", ["MAC / sedation"], 2],
      ["TURP spinal asa 3", "≥65 years", ["Spinal"], 3],
    ],
  );
  assert.deepEqual(
    b.rows.map((x) => [x.ageBand, x.anesthesia]),
    [
      ["12 to <65 years", ["General"]],
      ["≥65 years", ["Spinal"]],
    ],
  );
  const list = readCapture("lap chole\nL TKA spinal\ncysto MAC", []);
  assert.equal(list.kind, "board");
  assert.deepEqual(
    list.rows.map((x) => x.anesthesia),
    [[], ["Spinal"], ["MAC / sedation"]],
  );
});

test("B03: where the text cannot be split safely, no patient's fact goes on the case and each is asked", () => {
  for (const text of [
    ...TWO,
    "lap chole 45M asa 2 and TKA spinal 70F asa 3",
    "lap chole 45M\nGETA asa 2\nTKA 70F\nspinal asa 3",
    "cysto MAC asa 2, TURP spinal asa 3",
  ]) {
    const r = readCapture(text, [], { kind: "note" });
    assert.equal(r.several, true, text);
    assert.deepEqual(r.parsed.fields, {}, text);
    const c = fromNote(text);
    assert.deepEqual(draftOf(c).anesthesia, [], text);
    assert.equal(draftOf(c).category, undefined, text);
    assert.deepEqual(c.setupIds, [], text);
    const asked = logQuestions(c).map((q) => q.field);
    for (const f of ["anesthesia", "ageBand", "asa"] as const)
      assert.ok(asked.includes(f), `${text}: ${f}`);
    assert.doesNotMatch(
      JSON.stringify(logQuestions(c).map((q) => q.suggested ?? "")),
      /[1-9]/,
      text,
    );
  }
  // The same on one board line: nothing from either patient is filled.
  const line = parseBoardLine("0730 lap chole 45M GA and TKA 70F spinal", [])!;
  assert.deepEqual(
    [line.ageBand, line.category, line.anesthesia],
    [undefined, undefined, []],
  );
});

test("B03: one patient's note is still read as one case", () => {
  for (const text of [
    "72M TKA spinal asa 3, MI at 65 yo, stent 8 mo ago",
    "45M lap chole GA asa 2. Temp 99 F. ASA 81 daily.",
    "Lap chole GETA 45M 45 yo asa 2",
    "Procedure: lap chole\nPSH: appendectomy, TKA\nPlan: GETA, asa 2, 45M",
    "CABG on CPB, 62M, asa 4\nTEE, a-line, GETA",
    // How long something has lasted is not a second patient's age.
    "45M lap chole GA asa 3, stent 3 mo",
    "72M TKA spinal asa 3, s/p MI 2 mo",
    "62M CABG asa 4 GETA, CVA 6 mo",
    "45M lap chole GA asa 2, wt loss 6 mo",
    "72F TKA spinal asa 3, smoker 40 y",
    "72F TKA spinal asa 3 smoker 40 y",
    "TKA 72 yo F spinal asa 3, aortic stenosis 2 y",
    "5y tonsillectomy GA asa 2, snoring 6 mo",
    "72M TURP spinal asa 3, 22 F foley",
    // A second case word on a line of its own is the same anesthetic.
    "Total thyroidectomy 45F GETA asa 2\nneck dissection",
  ]) {
    const r = readCapture(text, []);
    assert.equal(r.several, false, text);
    assert.notEqual(r.kind, "board", text);
    assert.ok(
      r.parsed.fields.anesthesia?.length &&
        r.parsed.fields.ageBand &&
        r.parsed.fields.asa,
      text,
    );
  }
  const read = (f: string) =>
    JSON.parse(readFileSync(join(__dirname, f), "utf8")).cases as {
      text: string;
      staff: string[];
    }[];
  const notes = [
    "fixtures/plan-golden.json",
    "fixtures/plan-heldout.json",
    "fixtures/plan-heldout2.json",
    "fixtures/plan-heldout3.json",
    "fixtures/plan-heldout4.json",
    "fixtures/first-detail-golden.json",
    "../content/evals/fresh-2026-q4.json",
  ].flatMap(read);
  assert.equal(notes.length, 202);
  assert.deepEqual(
    notes
      .filter((g) => readCapture(g.text, g.staff).several)
      .map((g) => g.text),
    [],
  );
});

test("B03: how long something has lasted is never read as the age", () => {
  for (const [text, band] of [
    ["45M lap chole GA asa 3, stent 3 mo", "12 to <65 years"],
    ["72F TKA spinal asa 3, smoker 40 y", "≥65 years"],
    ["62M AVR GETA asa 4, pacemaker 2 y", "12 to <65 years"],
    ["72 y F TKA spinal asa 3, smoker 40 y", "≥65 years"],
    ["45 y TKA spinal, 5 F sheath", "12 to <65 years"],
  ]) {
    assert.equal(readCapture(text, []).parsed.fields.ageBand, band, text);
    assert.equal(parseBoardLine(text, [])?.ageBand, band, text);
  }
  // Two numbers that could be the age, in different bands: neither is taken, and the resident is asked.
  for (const text of [
    "TURP 22 F 3-way foley 72 y spinal",
    "10 F chest tube 72 y TKA spinal",
    "39F DLT VATS 72 y GA",
    "41F DLT lobectomy 70 y GA asa 3",
    "36F chest tube 72 y",
    "fell 3 m, hip hemi 82 y spinal",
  ]) {
    const r = readCapture(text, []);
    assert.equal(r.parsed.fields.ageBand, undefined, text);
    assert.ok(r.parsed.missing.includes("Patient age band"), text);
    assert.equal(parseBoardLine(text, [])?.ageBand, undefined, text);
  }
  assert.equal(readCapture("22F foley TURP 72 y spinal", []).parsed.fields.ageBand, "≥65 years");
  // The name before the age is still the one removed.
  assert.doesNotMatch(
    readCapture("Jane Doe 62M AVR GETA, pacemaker 2 y", []).parsed.clean,
    /jane|doe/i,
  );
});

test("D-07: a name or an age over 89 is removed beside any age-shaped number on the line", () => {
  for (const [text, gone] of [
    ["6 F sheath removal John Smith 62 y GA", /john|smith/i],
    ["fell 2 m, Mary Jones 82 y hip hemi spinal", /mary|jones/i],
    ["2 M Jones 62 y TKA spinal", /jones/i],
    ["Jane Doe 62M AVR GETA, pacemaker 2 y", /jane|doe/i],
    ["5 F sheath pull 94 y GA", /94/],
    ["22 F foley TURP 92 y spinal", /92/],
    ["fell 3 m hip hemi 91 y spinal", /91/],
    ["94F hip hemi spinal, pacemaker 3 y", /94/],
    ["lap chole Jane Doe 72F Mary Vos 45M", /jane|doe|mary|vos/i],
    ["lap chole Jane Doe 72F, Mary Vos 45M", /jane|doe|mary|vos/i],
    ["0730 lap chole Smith 72F Jones 45M", /smith|jones/i],
    ["Smith 62 M Jones 44 F lap chole", /smith|jones/i],
    ["lap chole KIM LEE 45M ANN POE 91F", /kim|lee|ann|poe|91/i],
    ["TKA 34F asa 4E 0730 Palmer 91F", /palmer|91/i],
  ] as const) {
    assert.doesNotMatch(readCapture(text, []).parsed.clean, gone, text);
    assert.doesNotMatch(firstDetailBuildText(text, [])!.clean, gone, text);
    assert.doesNotMatch(parseBoardLine(text, [])!.label, gone, text);
  }
});

test("B03: two names and ages on one line are still two patients once the names are gone", () => {
  for (const text of ["lap chole Jane Doe 72F Mary Vos 45M", "lap chole Jane Doe 72F, Mary Vos 45M"]) {
    const r = readCapture(text, []);
    assert.equal(r.several, true, text);
    assert.equal(r.parsed.fields.ageBand, undefined, text);
  }
});

test("B03: a second patient's age in months or years beside its own case is still seen", () => {
  for (const text of [
    "lap chole 45M GA, cleft palate 8mo GA",
    "lap chole 45M GA cleft palate 8mo GA",
    "lap chole 45M GA and tonsillectomy 5y",
    "cleft palate 8mo GA; tonsillectomy 5y GA",
  ]) {
    const r = readCapture(text, [], { kind: "note" });
    assert.equal(r.several, true, text);
    assert.deepEqual(r.parsed.fields, {}, text);
  }
});

test("B04: no card shows an ASA class or age band the resident has not given", () => {
  const cards = (c: GasCase) => [
    todayView({ work: [c], log: [], today: DAY, acgme: true }).hero!.facts,
    planCard(c, "Today", DAY).facts,
    otherCaseCard(c, DAY).facts,
    loggedCaseCard(c, "ready", undefined, []).facts,
    caseView(c, { stage: "prep", profile: { acgme: true } }).header,
  ];
  const typed = start("ortho trauma ORIF femur 82F asa 4E");
  for (const f of cards(typed)) {
    assert.ok(f.includes("≥65 years"));
    assert.ok(!f.some((x) => x.startsWith("ASA")), f.join(" · "));
  }
  const [bare] = planFromLines(parseBoard("0730 hip pinning GA", []), DAY, {
    yearInProgram: 1,
    site: "Main OR",
  });
  for (const f of cards(fromPlanned(bare, now))) {
    assert.ok(f.includes("General"));
    assert.ok(!f.some((x) => /^ASA|years/.test(x)), f.join(" · "));
  }
  // Once answered, every card shows the class the same way, its E included.
  const known: GasCase = {
    ...typed,
    asks: undefined,
    draft: { ...draftOf(typed), asa: 4, emergency: true },
  };
  for (const f of cards(known)) assert.ok(f.includes("ASA 4E"), f.join(" · "));
});

test("B06: a typed asa 4E is offered in the log sheet, and choosing it turns Emergency on", () => {
  for (const [text, asa, says] of [
    ["ortho trauma ORIF femur 82F asa 4E", "4", "4E"],
    ["hip hemi GA 82F asa 3E", "3", "3E"],
    ["hip hemi 82F asa 3E GA", "3", "3E"],
  ]) {
    const c = start(text);
    assert.equal(draftOf(c).emergency, false, "never set on reading");
    const q = logQuestions(c).find((x) => x.field === "asa")!;
    assert.equal(q.suggested, asa);
    assert.match(q.hint ?? "", new RegExp(`ASA ${says}\\b.*Emergency`));
    const yes = answerLogQuestion(c, "asa", [asa], now);
    assert.equal(draftOf(yes).emergency, true, text);
    assert.equal(confirmRows(yes).find((r) => r.field === "asa")?.value, says);
    const other = answerLogQuestion(c, "asa", ["2"], now);
    assert.equal(
      draftOf(other).emergency,
      false,
      "another class is the resident's own answer",
    );
  }
  const plain = logQuestions(start("hip hemi GA 82F asa 3")).find(
    (x) => x.field === "asa",
  )!;
  assert.equal(plain.suggested, "3");
  assert.equal(plain.hint, undefined);
  assert.equal(
    logQuestions(start("lap chole GA")).find((x) => x.field === "asa")
      ?.suggested,
    undefined,
  );
  for (const s of [
    "CABG no ASA 4E",
    "hip ASA 3E vs 4E",
    "hip ASA 3E or ASA 4E",
    "hip asa 3E?",
  ])
    assert.equal(boardAsa(s), undefined, s);
});

test("B06: Emergency follows the typed class when the ASA answer is changed, in either order", () => {
  const c = start("hip hemi GA 82F asa 4E");
  const row = (x: GasCase) => confirmRows(x).find((r) => r.field === "asa")?.value;
  const flag = (x: GasCase) => [draftOf(x).asa, draftOf(x).emergency, row(x)];
  const four = answerLogQuestion(c, "asa", ["4"], now);
  const two = answerLogQuestion(c, "asa", ["2"], now);
  assert.deepEqual(flag(four), [4, true, "4E"]);
  assert.deepEqual(flag(changeLogAnswer(four, "asa", ["2"], now)), [2, false, "2"]);
  assert.deepEqual(flag(changeLogAnswer(two, "asa", ["4"], now)), [4, true, "4E"]);
  assert.deepEqual(flag(changeLogAnswer(two, "asa", ["3"], now)), [3, false, "3"]);
  // Changed from the entry while the question is still open: the same.
  assert.deepEqual(flag(changeLogAnswer(c, "asa", ["4"], now)), [4, true, "4E"]);
  assert.deepEqual(flag(changeLogAnswer(c, "asa", ["2"], now)), [2, false, "2"]);
  // The reopened question says so before the switch goes on.
  assert.match(reopenQuestion(two, "asa")!.hint!, /typed ASA 4E.*Emergency/);
  // An Emergency the resident turned on, or off, for another reason is left alone.
  const own = (x: GasCase, emergency: boolean): GasCase => ({
    ...x,
    draft: { ...draftOf(x), emergency },
  });
  const plain = answerLogQuestion(start("hip hemi GA 82F asa 4"), "asa", ["4"], now);
  assert.deepEqual(flag(changeLogAnswer(own(plain, true), "asa", ["2"], now)), [2, true, "2E"]);
  assert.deepEqual(flag(changeLogAnswer(own(two, true), "asa", ["3"], now)), [3, true, "3E"]);
  assert.equal(changeLogAnswer(own(four, false), "asa", ["4"], now).draft.kind, "procedure");
  assert.equal(draftOf(changeLogAnswer(own(four, false), "asa", ["4"], now)).emergency, false);
  // A logged case's copy takes the flag with the class, on a first answer and on a change.
  const off = own(four, false);
  const on = { ...off, draft: { ...off.draft, emergency: true } } as GasCase;
  assert.deepEqual(savedFields("asa", off, on), ["asa", "emergency"]);
  assert.deepEqual(savedFields("asa", on, on), ["asa"]);
  assert.deepEqual(savedFields("site", off, on), ["site"]);
  // C3.6a (T-C3.6), table procedure: was `void save(to, …);`. The same two saves, given to `sending`, which holds the words again
  // when the phone refuses them (S-892).
  assert.equal(
    fileText("features/LogFlow.tsx").match(/\bsending\((?:field|changing\(field\)), \(\) => save\(to, \(before, after\) => savedFields\(field, before, after\)\)\);/g)?.length,
    2,
  );
});

test("B07: the usual attending is filled for a case typed in a few words", () => {
  const d = { yearInProgram: 1, site: "Main OR", attending: "Attending A" };
  assert.equal(start("lap chole GA 45M", d).draft.attending, "Attending A");
  assert.equal(
    start("lap chole GA 45M Dr. Okafor", d).draft.attending,
    "Okafor",
    "the text's own attending wins",
  );
  assert.equal(start("lap chole GA 45M").draft.attending, "");
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  assert.match(sheet, /startFromText\(\s*t,\s*date,\s*d,/);
});

test("B09: a case whose procedure is not recognised keeps the resident's own words as its title", () => {
  assert.equal(
    fromNote("82F hip fx asa 4E spinal, fascia iliaca block").draft.procedure,
    "hip fx asa 4E spinal, fascia iliaca block",
  );
  assert.equal(
    fromNote("Jane Doe 82F hip fx spinal, asa 3").draft.procedure,
    "hip fx spinal, asa 3",
  );
  const long = fromNote(`hip fx with ${"very ".repeat(30)}long note`).draft
    .procedure!;
  assert.ok(long.length <= 61 && /^hip fx with very .*very…$/.test(long), long);
  assert.equal(
    fromNote("lap chole GA 45M asa 2, some more words here").draft.procedure,
    "lap chole",
    "a known procedure is unchanged",
  );
});

test("B11: GETA is general anesthesia and ACB an adductor canal block, on a board and in a note", () => {
  const block = "Peripheral nerve block, single shot";
  assert.deepEqual(types("GETA lap chole asa 2"), ["General"]);
  assert.deepEqual(types("CEA GETA a-line"), ["General"]);
  assert.deepEqual(types("L TKA spinal + ACB"), ["Spinal", block]);
  assert.deepEqual(types("L TKA spinal + ACB catheter"), [
    "Spinal",
    "Peripheral nerve block, continuous",
  ]);
  const note = readCapture("L TKA spinal + ACB", []).parsed;
  assert.deepEqual(note.fields.anesthesia, ["Spinal", block]);
  assert.equal(note.clean, "L TKA spinal + ACB", "the words stay as typed");
  assert.deepEqual(
    readCapture("L TKA spinal, no ACB", []).parsed.fields.anesthesia,
    ["Spinal"],
  );
  // "ACB x3" is an aortocoronary bypass.
  assert.deepEqual(types("ACB x3 GA"), ["General"]);
  assert.deepEqual(readCapture("ACB x3 GA", []).parsed.fields.anesthesia, [
    "General",
  ]);
});
