/**
 * S-338 (D-07) and S-341: the development set for a patient's name written after the age. Every name is invented. The
 * blind set is kept apart and scored once by the reviewer, so no line of it is here. The reviewer's findings from that
 * scoring told which shapes were missed; the tests marked "review" cover those shapes with other names.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { namesAfterAge, parseBoardLine, readBoard, type BoardLine } from "../content/acgme/board";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { procedureCategories } from "../content/acgme/caseModel";
import { catalog, cheatSheets } from "../content/catalog";
import { answerLogQuestion, savedFields } from "../content/logQuestions";
import { firstDetailBuildText } from "../content/firstDetail";
import { blocks } from "../content/regional";
import { isGasCases, startFromText, type GasCase } from "../content/caseWorkspace";
import { type AcgmeCase } from "../content/acgme/caseModel";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { attendingCandidates, readCapture } from "../features/capture/readCapture";
import { casesOver } from "../services/caseChange";
import { Store } from "../services/store";
import { editCaseFields } from "../services/workspaceLog";

const DAY = "2026-12-22";
const now = new Date(2026, 11, 22, 9);
/** Everything one typed text leaves behind: the text kept, the board rows, the case title and the text sent. */
function kept(text: string): string[] {
  const r = readCapture(text, []);
  const started = startFromText(
    r.parsed.clean, DAY, { yearInProgram: 1, site: "Main OR" }, [], "c1", now,
    () => undefined, (x) => x, () => [],
  );
  return [
    r.parsed.clean,
    ...r.rows.flatMap((x: BoardLine) => [x.label, x.attending ?? ""]),
    ...readBoard(text, []).lines.map((x) => x.label),
    started?.case.draft.kind === "procedure" ? (started.case.draft.procedure ?? "") : "",
    firstDetailBuildText(r.parsed.clean, [])?.clean ?? "",
    ...(text.includes("\n") ? [] : [firstDetailBuildText(text, [])?.clean ?? ""]),
  ];
}
const has = (text: string, word: string) =>
  new RegExp(`(?<![\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(text);

const PEOPLE: [string, string][] = [
  ["Jane", "Example"], ["Otto", "Fenn"], ["Mara", "Quillen"], ["Chidi", "Okonkwo"], ["Siobhan", "Marsh-Ortega"],
  ["Kofi", "O'Neill"], ["Callum", "McAllister"], ["José", "Ibarra"], ["Hye-jin", "Tranh"], ["Ravi", "Menon"],
  ["Priya", "Ross"], ["Ilya", "Lewis"], ["Zara", "Johnson"], ["Tomas", "Young"], ["Lena", "Graham"],
  ["Ruth", "de Vries"],
];
const FORMS: [string, (first: string, last: string) => string, "last" | "both"][] = [
  ["surname after the age", (_, l) => `62M ${l} lap chole`, "last"],
  ["full name after the age", (f, l) => `62 yo M ${f} ${l} TKA spinal`, "both"],
  ["capitals, comma", (f, l) => `62M ${l.toUpperCase()}, ${f.toUpperCase()} lap chole`, "both"],
  ["for, capitalised", (f, l) => `62M lap chole asa 2 GETA for ${f} ${l}`, "both"],
  ["age in months", (_, l) => `8 mo ${l} cleft palate`, "last"],
  ["room and time first", (_, l) => `OR 3 0730 62F ${l} lap appy GA`, "last"],
  ["case first", (_, l) => `TKA 62M ${l} spinal`, "last"],
  ["after the ASA class", (f, l) => `62M asa 3 ${f} ${l} hip hemi`, "both"],
  ["columns", (f, l) => `62 | F | ${l}, ${f} | lap chole`, "both"],
  ["years only", (_, l) => `62 y ${l} lap chole`, "last"],
  ["alone on a line", (f, l) => `62M lap chole GETA asa 2\n${f} ${l}`, "both"],
  ["surname alone on a line", (_, l) => `62M lap chole GETA asa 2\n${l}\nHTN, DM2`, "last"],
  ["name at the end", (f, l) => `lap chole 62M GETA ${f} ${l}`, "both"],
];

/** "Ross" alone on a line of a note may be the operation; it is the one line of this set that stays (see the next test).
 * Glenn, Norwood and Hickman stay the same way; the fourth review's test pins them. */
const ROSS_ALONE = "surname alone on a line: 62M lap chole GETA asa 2\nRoss\nHTN, DM2";
test("S-338: no name written after the age, after \"for\" or alone on a line is kept or sent", () => {
  const left: string[] = [];
  let n = 0;
  for (const [form, line, which] of FORMS)
    for (const [first, last] of PEOPLE) {
      const text = line(first, last);
      n++;
      const words = which === "both" ? [first, last] : [last];
      if (kept(text).some((t) => words.some((w) => has(t, w)))) left.push(`${form}: ${text}`);
    }
  left.splice(0, left.length, ...left.filter((t) => t !== ROSS_ALONE));
  // Two lower-case words after "for" or the age; a surname that is also an operation needs the first name beside it.
  for (const [first, last] of PEOPLE)
    for (const text of [`lap chole for ${first} ${last}`, `62m ${first} ${last} lap chole`].map((t) => t.toLowerCase())) {
      n++;
      if (kept(text).some((t) => has(t, first) || has(t, last))) left.push(text);
    }
  console.log(`names kept: ${left.length}/${n}`);
  assert.deepEqual(left, []);
  assert.equal(n, 240);
});

test("S-338: the case survives with the name gone, and the resident is told a name was removed", () => {
  for (const [text, clean] of [
    ["62M Example lap chole", "62M [NAME] lap chole"],
    ["62 yo M Jane Example TKA spinal", "62 yo M [NAME] TKA spinal"],
    ["62M EXAMPLE, JANE lap chole", "62M [NAME] lap chole"],
    ["62M lap chole asa 2 GETA for Jane Example", "62M lap chole asa 2 GETA for [NAME]"],
    ["lap chole for jane example", "lap chole for [NAME]"],
    ["8 mo Example hernia", "8 mo [NAME] hernia"],
    ["62yoM Example lap chole", "62yoM [NAME] lap chole"],
    ["62M L Example TKA", "62M L [NAME] TKA"],
    ["62M de la Cruz TKA", "62M [NAME] TKA"],
    ["62M J. Example Jr. TKA", "62M [NAME] TKA"],
    ["94F Example hip hemi spinal", "[AGE>89] [NAME] hip hemi spinal"],
    ["62M MRN 4482913 Example TKA", "62M [ID] [NAME] TKA"],
    ["62M lap chole\nExample", "62M lap chole\n[NAME]"],
  ]) {
    const r = readCapture(text, []);
    assert.equal(r.parsed.clean, clean, text);
    assert.ok(r.removed.includes("NAME"), text);
  }
  assert.equal(parseBoardLine("62M lap chole asa 2 GETA for Jane Example", [])!.label, "lap chole asa 2 GETA");
  // What still stays, so nobody reads this rule as complete.
  for (const text of [
    "62M example lap chole",
    "lap chole Example GETA",
    "8 mo Ross GETA",
    "62M asa 2 GETA\nRoss",
    "62M Example's hernia",
    // A surname, or a first name in no list, that Gas knows as a word.
    "62M Stone lap chole",
    "62M Case Quillen TKA",
    "62M MAC QUILLEN TKA",
    // Lower case: a lone surname that opens the line, and a full name with no listed first name away from the age.
    "example lap chole 62m",
    "cabg, zorba quillen, cvc 66m",
    // A surname that makes a known operation with the word after it.
    "62M Barton fracture",
  ])
    assert.equal(readCapture(text, []).parsed.clean, text);
  // S-426: this one stayed until then.
  assert.equal(readCapture("62M Vo TKA", []).parsed.clean, "62M [NAME] TKA");
  // S-455: this one stayed until then; right before the age it is a person.
  assert.equal(readCapture("c-section jane stone 29f", []).parsed.clean, "c-section [NAME] 29f");
  // The builder's text, read from the line as typed.
  assert.equal(firstDetailBuildText("patient 62M Example lap chole", [])!.clean, "patient 62M [NAME] lap chole");
});

/** Operations with a person's name, short forms, slips of the finger, history and drugs, none of them in a name's form. */
const NOT_NAMES = (
  "Whipple;Nissen;Ivor Lewis;Le Fort;Le Fort I;McKeown;Mohs;Fontan;Hartmann;Heller;Toupet;Billroth II;Roux-en-Y;" +
  "Puestow;Kasai;Ross;Norwood;Glenn shunt;Hill repair;Kelly plication;Jones fracture;Smith fracture;Bentall;Maze;Burch;" +
  "McDonald cerclage;Shirodkar;Bankart;Latarjet;Girdlestone;Lisfranc;Chiari;Zenker's;Caldwell-Luc;Nuss;Ramstedt;Kocher;" +
  "Pringle;Meckel's;Altemeier;Fournier's;Dupuytren;Hickman;Hickman Removal;Portacath;Lap Chole;Lap Appy;Cysto Stent;Chole;Lami;ACDF;TLIF;" +
  "TIPS;POEM;TAVR;Watchman;Cholecystectmy;Inguinal Hernai;Laproscopic Chole;Redo Sternotomy;Exploratory Laparotomy;Wound Vac;" +
  "Declot;Radical Cystectomy;Left Hip Hemi;Crohn's;Barrett's;Precedex;Zemuron;Labetalol;Glidescope;Foley;Example procedure"
).split(";");
test("S-338: no procedure, device, drug or history word is taken for a name", () => {
  const lost: string[] = [];
  let n = 0;
  for (const p of NOT_NAMES)
    for (const line of [`62F asa 3 ${p}`, `62M ${p} GETA`, `8 mo ${p}`, `62M ${p.toUpperCase()} GETA`, `GETA for ${p}`, `62M GETA asa 2\n${p}`]) {
      n++;
      const r = readCapture(line, []);
      if (r.parsed.clean !== line) lost.push(`${line} -> ${r.parsed.clean}`);
    }
  // Every name and other name of every case setup, and of every Library page.
  const listed = [
    ...caseSetupIndex.flatMap((s) => [s.title.replace(/:.*$/, "").replace(/\s*\([^)]*\)/g, ""), ...s.aliases]).filter((t) => t !== "Graves"),
    // "Winter's formula" and "ASRA" are a surname's and a society's name; neither is written on a case line. S-426: "Graves" alone with an
    // anesthetic is a patient.
    ...catalog.flatMap((e) => [e.title, ...e.aliases]).filter((t) => !/\b(?:winter|asra)\b|^graves$/i.test(t)),
  ];
  assert.ok(listed.length > 7000);
  for (const t of listed)
    for (const v of [t, t.toLowerCase()]) {
      n++;
      // The reader's own finding, so what the older rules do to the line is not counted here.
      if (namesAfterAge(`62M ${v} GETA`, []).length) lost.push(v);
    }
  console.log(`lines that lost a word: ${lost.length}/${n}`);
  assert.deepEqual(lost, []);
});

test("S-338 review: an infant's name, a surname that is also a word, and a lone Mc or O' surname go", () => {
  const left: string[] = [];
  const check = (text: string, ...words: string[]) => {
    if (kept(text).some((t) => words.some((w) => has(t, w)))) left.push(text);
  };
  for (const who of ["Baby Boy", "Baby Girl", "Baby", "BB", "BG", "baby boy"])
    for (const last of ["Quillen", "Okonkwo", "Ibarra"]) {
      check(`3 wk F ${who} ${last} inguinal hernia repair`, last);
      check(`9 day old M ${who} ${last} omphalocele closure PICU`, last);
      check(`${who} ${last} 3 wk F inguinal hernia repair`, last);
    }
  for (const [first, last] of [
    ["Owen", "Short"], ["Clara", "Stone"], ["Chase", "Banks"], ["Neil", "Block"], ["Grant", "Head"],
    ["Rosa", "Woods"], ["Kwame", "Best"], ["Will", "Quillen"],
  ])
    for (const text of [
      `62M ${first} ${last} lap appy, GETA`,
      `lap appy for ${first} ${last}`,
      `62M lap appy GETA\n${first} ${last}`,
      `62M ${last.toUpperCase()}, ${first.toUpperCase()} lap appy`,
      `${last.toUpperCase()}, ${first.toUpperCase()} 62M LAP APPY spinal`,
      `lap appy for ${first} ${last}`.toLowerCase(),
    ])
      check(text, first, last);
  for (const last of ["mcenroe", "mccarthy", "o'shea", "o’brien"]) {
    check(`62 yo m ${last} lap appy geta`, last);
    check(`62f ${last} hernia`, last);
  }
  check("62f de la cruz tka", "cruz");
  check("62F De la Cruz TKA", "Cruz");
  assert.deepEqual(left, []);
  // The start of a case after a first name stays.
  for (const [text, clean] of [
    ["62M Neil Stone Removal", "62M [NAME] Stone Removal"],
    ["62F Clara Colon Resection", "62F [NAME] Colon Resection"],
    ["62F Clara Knee Scope", "62F [NAME] Knee Scope"],
    ["62M Quillen Block, interscalene", "62M [NAME] Block, interscalene"],
    ["62m lee shoulder scope", "62m [NAME] shoulder scope"],
  ])
    assert.equal(readCapture(text, []).parsed.clean, clean);
});

test("S-338 review: a surname alone on a line is no row on the board screen", () => {
  const rows = (t: string) => readBoard(t, []).lines.map((x) => x.label);
  assert.deepEqual(rows("Quillen\nAVR\nattending Dr. Fenn"), ["AVR"]);
  assert.deepEqual(rows("62F TKA spinal asa 3\n\nOkonkwo\n"), ["TKA spinal asa 3"]);
  assert.deepEqual(rows("Whipple\nNissen"), ["Whipple", "Nissen"]);
});

/** Ordinary words and short forms of operations, none of them on a Gas page. */
const SHORT_FORMS = (
  "Bronch;Navigational Bronch;Bronch EBUS;Cubital Tunnel;Glioma;Pullthrough;Takeback;Relook;Twins;Ax Fem;Elephant Trunk;HOLEP;" +
  "Multivisceral;Miller banding;Evans calcaneal osteotomy;Aorto Bifem;FEVAR;Debranching;Cyberknife;Syrinx;Uni Knee;Poly Exchange;" +
  "Trimal;Ray Amp;Morton Neuroma;Ewing Sarcoma;Triseg;Abthera;HIPEC;Neuroendocrine;Trab;Bleph;Chalazion;Litho;Brachy;Seeds;Priapism;" +
  "Spermatocele;Percreta;Lat Flap;Lipo;Port Wine Stain;Degloving;Xenograft AVR;Paronychia;Mallet;Microfracture;Stereo EEG;Facet Block;" +
  "Hydatid Cyst;Desmoid;Myxoma;Cor Triatriatum;Concha Bullosa;Swan Neck;Premie Hernia;Myelo Closure;Supraclav;Tennis Elbow;" +
  "Convexity Meningioma;Colonic Interposition;Talc;Driveline;Pessary;Triplets;Lac Repair;Barrett Ablation;Omphalomesenteric;Orchi;" +
  "Rod Removal;Kit Exchange;Major Burns debridement;LE bypass"
).split(";");
test("S-338 second review: the ordinary words and short forms of operations stay, in the text and in the title", () => {
  const lost: string[] = [];
  for (const p of SHORT_FORMS)
    for (const v of [p, p.toUpperCase()])
      for (const line of [`62M ${v} GETA`, `62F asa 3 ${v}`, `GETA for ${v}`, `62M GETA asa 2\n${v}`]) {
        const clean = readCapture(line, []).parsed.clean;
        if (clean !== line) lost.push(`${line} -> ${clean}`);
        if (line.endsWith("GETA") && !parseBoardLine(line, [])!.label.includes(v)) lost.push(`title: ${line}`);
      }
  assert.deepEqual(lost, []);
  // A person's name beside them still goes.
  assert.equal(readCapture("62M Quillen Takeback GETA", []).parsed.clean, "62M [NAME] Takeback GETA");
  assert.equal(readCapture("62F Mara Quillen DIEP flap", []).parsed.clean, "62F [NAME] DIEP flap");
  assert.equal(readCapture("62F Jane DIEP flap", []).parsed.clean, "62F [NAME] DIEP flap");
  assert.equal(readCapture("62F JANE LE BYPASS", []).parsed.clean, "62F [NAME] LE BYPASS");
  assert.equal(readCapture("62M Jane No allergies", []).parsed.clean, "62M [NAME] No allergies");
});

test("S-338 second review: a name goes when its first name or its surname is also a word Gas knows", () => {
  const left: string[] = [];
  let n = 0;
  const check = (first: string, last: string, ...texts: string[]) => {
    for (const text of texts) {
      n++;
      if (kept(text).some((t) => has(t, first) || has(t, last))) left.push(text);
    }
  };
  for (const first of ["Pia", "An", "Uri", "Les", "Rod", "Major", "Kit", "Rees", "Sanford", "Skip", "Ed", "Tia", "Mel", "Red"])
    for (const last of ["Quillen", "Fenn", "Ibarra"])
      check(
        first, last,
        `62M ${first} ${last} TKA`,
        `62M ${first} B. ${last} TKA`,
        `lap appy for ${first} ${last}`,
        `62M ${first} ${last} TKA`.toUpperCase(),
        `62F ${last}, ${first} TKA`.toUpperCase(),
        `62M TKA GETA asa 2\n${first} ${last}`,
      );
  for (const last of [
    "Vo", "An", "Do", "To", "So", "No", "Mo", "He", "Gu", "Fan", "Du", "Bang", "Sun", "Tong", "You", "Das", "Said", "Le",
    "Barnett", "Chambers", "Cohen", "Becker", "Larsen", "McBride", "Foley", "York",
  ])
    check("Mara", last, `62M Mara ${last} TKA`, `62M TKA for Mara ${last}`, `62M ${last}, Mara TKA`, `62M ${last}, Mara TKA`.toUpperCase());
  check("Danny", "Le", "62M danny le TKA", "62M JOANNE LE TKA", "62M LE, DANNY TKA");
  check("Sam", "Quillen", "62M TKA GETA for Sam Quillen", "62m tka for sam quillen", "lap appy for Sam Quillen");
  console.log(`names kept beside a word: ${left.length}/${n}`);
  assert.deepEqual(left, []);
});

test("S-338 second review: a lower-case full name before the age, and a surname that opens the line, go", () => {
  for (const [text, clean] of [
    ["c-section ana ferreira 29f g3p2 spinal 1.4 ml", "c-section [NAME] 29f g3p2 spinal 1.4 ml"],
    ["priya raghunathan, avr, 71f, cvc rij", "[NAME], avr, 71f, cvc rij"],
    ["lap appy otto fenn geta 40m", "lap appy [NAME] geta 40m"],
    ["zorba quillen lap appy 40m", "[NAME] lap appy 40m"],
    ["tka zorba quillen 40m spinal", "tka [NAME] 40m spinal"],
    [
      "Alvarado lap appy 61M\nWhitcombe thyroid 48F\nLindqvist CABG 70M Swan",
      "[NAME] lap appy 61M\n[NAME] thyroid 48F\n[NAME] CABG 70M Swan",
    ],
    ["Whipple 61M GETA\nTakeback bleeding tonsil 8M", "Whipple 61M GETA\nTakeback bleeding tonsil 8M"],
  ]) {
    assert.equal(readCapture(text, []).parsed.clean, clean);
    const words = text.match(/\p{L}+/gu)!.filter((w) => !clean.includes(w));
    assert.ok(!kept(text).some((t) => words.some((w) => has(t, w))), text);
  }
});

/** Operations, devices, positions and places named after a person. */
const NAMED_AFTER = (
  "Austin Moore hemi;Cox Maze III;Swan CABG;Wilson frame, lami;Jackson table, TLIF;Miller 2;Mitchell bunionectomy;" +
  "Gilliam suspension;Hudson mask;Bookwalter retractor;Quincke spinal;Murphy eye;Parker tip;Dormia basket;Groshong;" +
  "Damus Kaye Stansel;Merendino;Warshaw;Ladd;Kidner;Blalock-Taussig-Thomas shunt;Konno;Smith Petersen;Watson Jones approach;" +
  "Allen stirrups;Gardner Wells tongs;Jackson Pratt;Thompson hemiarthroplasty;Lloyd Davies;Mercedes incision;Hill Sachs;" +
  "Filshie clips;Kielland forceps;Andexxa;Naropin;St. Anne's;St. Clare Pavilion;Mt. Sinai;Violet Pavilion;Lincoln Tower;Green Room"
).split(";");
test("S-338 review: an eponym or a place right after the age stays, whatever the ASA class and monitors beside it", () => {
  const lost: string[] = [];
  for (const p of NAMED_AFTER)
    for (const line of [`62F ${p}`, `62M ${p} GETA asa 3`, `62F ${p}, TEE, art line`, `62 yo M ${p} ASA IV GETA`]) {
      const clean = readCapture(line, []).parsed.clean;
      if (clean !== line) lost.push(`${line} -> ${clean}`);
    }
  for (const p of ["Norwood", "Glenn", "Hickman", "Hickman port", "Ross"])
    for (const age of ["2 mo", "5 yo", "62F"])
      for (const add of ["ASA IV GETA", "ASA IV", "ASA III MAC", "ASA IVE TEE", "GETA TEE", "CPB", "MAC PONV", "CPB TEE CVC ICU", "ASA V PRBC"]) {
        const line = `${age} ${p} ${add}`;
        const r = readCapture(line, []);
        if (r.parsed.clean !== line) lost.push(`${line} -> ${r.parsed.clean}`);
      }
  assert.deepEqual(lost, []);
  assert.equal(readCapture("2 mo Norwood ASA IV GETA", []).parsed.plan.procedure?.text, "Norwood");
  // Beside a full name the operation stays; beside another case the same word is the patient.
  assert.equal(readCapture("7 mo F Mara Quillen Glenn, CPB", []).parsed.clean, "7 mo F [NAME] Glenn, CPB");
  assert.equal(readCapture("8 mo Glenn ASA IV TEE hernia", []).parsed.clean, "8 mo [NAME] ASA IV TEE hernia");
  assert.equal(readCapture("TKA 62M Swan spinal", []).parsed.clean, "TKA 62M [NAME] spinal");
  assert.equal(readCapture("62M St. John TKA", []).parsed.clean, "62M [NAME] TKA");
});

/** What the reader keeps of one line, what the board shows as its case, and the procedure it reads. */
const read = (text: string) => {
  const r = readCapture(text, []).parsed;
  return [r.clean, parseBoardLine(text, [])?.label, r.plan.procedure?.text];
};
test("S-338 third review: a letter that belongs to the case is nobody's initial", () => {
  for (const [text, clean, label, procedure] of [
    ["31F Okonkwo, C section, spinal", "31F [NAME], C section, spinal", "C section, spinal", "C section"],
    ["Okonkwo, C section, 31F", "[NAME], C section, 31F", "C section", "C section"],
    ["31F OKONKWO, C SECTION", "31F [NAME], C SECTION", "C SECTION", "C SECTION"],
    ["31F Okonkwo, C/S spinal", "31F [NAME], C/S spinal", "C/S spinal", "C/S"],
    ["62M Okonkwo, G tube", "62M [NAME], G tube", "G tube", "G tube"],
    ["62M Okonkwo, A line, CABG", "62M [NAME], A line, CABG", "A line, CABG", "CABG"],
    ["62M Okonkwo, A fib ablation", "62M [NAME], A fib ablation", "A fib ablation", undefined],
    ["62M Okonkwo, A-fib ablation", "62M [NAME], A-fib ablation", "A-fib ablation", undefined],
    ["62M Okonkwo, V fib ablation", "62M [NAME], V fib ablation", "V fib ablation", undefined],
    ["62M Okonkwo, C spine fusion", "62M [NAME], C spine fusion", "C spine fusion", undefined],
    ["62M Okonkwo, T spine fusion", "62M [NAME], T spine fusion", "T spine fusion", undefined],
    ["62M Okonkwo, C 5-6 fusion", "62M [NAME], C 5-6 fusion", "C 5-6 fusion", undefined],
    ["62M Okonkwo, I & D knee", "62M [NAME], I & D knee", "I & D knee", undefined],
    ["62M Okonkwo, E lap", "62M [NAME], E lap", "E lap", undefined],
    ["62M Okonkwo, J tube", "62M [NAME], J tube", "J tube", undefined],
    ["62M Okonkwo, K wire", "62M [NAME], K wire", "K wire", undefined],
    // The label is the case even when no word in it has three letters.
    ["5 yo Okonkwo, T & A", "5 yo [NAME], T & A", "T & A", undefined],
    ["31F Okonkwo, D & C", "31F [NAME], D & C", "D & C", undefined],
    ["62M Okonkwo CI", "62M [NAME] CI", "CI", undefined],
    ["31F C/S Mara Osborne", "31F C/S [NAME]", "C/S", "C/S"],
    ["31F repeat C/S Osborne, Mara", "31F repeat C/S [NAME]", "repeat C/S", "C/S"],
    ["31F T & A Mara Osborne", "31F T & A [NAME]", "T & A", undefined],
    ["31F D and C Mara Osborne", "31F D and C [NAME]", "D and C", undefined],
    // An initial still goes with its name.
    ["62M OKONKWO, J TKA", "62M [NAME] TKA", "TKA", "TKA"],
    ["62M Okonkwo, J. lap chole", "62M [NAME] lap chole", "lap chole", "lap chole"],
    ["62M J Okonkwo TKA", "62M [NAME] TKA", "TKA", "TKA"],
    ["TKA 62M spinal J. Burns", "TKA 62M spinal [NAME]", "TKA spinal", "TKA"],
  ] as [string, string, string, string | undefined][])
    assert.deepEqual(read(text), [clean, label, procedure], text);
  assert.equal(readBoard("62M Okonkwo", []).lines.length, 0);
});

test("S-338 third review: a name ends where a short form in capitals begins, whether or not a list holds it", () => {
  // "TIVU", "OBAKS" and "EDOLA" are invented, so no list can know them.
  for (const form of ["LAR", "EVD", "OLIF", "TEER", "IPP", "URS", "VBAC", "EKOS", "NOE", "TIVU", "OBAKS", "EDOLA"])
    for (const [text, clean] of [
      [`62F Okonkwo ${form} GETA`, `62F [NAME] ${form} GETA`],
      [`62F Okonkwo, ${form} GETA`, `62F [NAME], ${form} GETA`],
      [`62F Jane Okonkwo ${form} GETA`, `62F [NAME] ${form} GETA`],
      [`62F Okonkwo, Jane ${form} GETA`, `62F [NAME] ${form} GETA`],
      [`62F ${form} Jane Okonkwo`, `62F ${form} [NAME]`],
      [`62M OKONKWO, JOHN ${form} GETA`, `62M [NAME] ${form} GETA`],
    ]) {
      assert.equal(readCapture(text, []).parsed.clean, clean);
      assert.ok(parseBoardLine(text, [])!.label.includes(form), text);
    }
  // A surname in capitals still goes: after a listed first name, and by its length after any other.
  for (const text of ["62M Jane DOE TKA", "62M Zorba QUILLEN TKA", "62M DOE, Jane TKA", "62M OKONKWO, JANE MARIE TKA"])
    assert.equal(readCapture(text, []).parsed.clean, "62M [NAME] TKA");
});

test("S-338 third review: a surname that opens the line goes, whatever stands between it and a word Gas knows", () => {
  for (const rest of [
    "ex lap 62F", "Ex Lap 62F GETA", "L TKA 62M", "AF ablation 62F", "SVT ablation 62F", "EUA 62F", "APR 62F", "AICD 62F",
    "TVH 62F", "robo hyst 62F", "ALCAPA 6 mo", "0730 ex lap 62F", "| TKA | 62M", "; TKA 62M", "asa 3 L TKA 62F",
    "guided growth 6F", "stent exchange 62F", "I & D 62F", "D and C 31F", "E lap 62F", "Cox maze 62F", "STARR 62F",
  ]) {
    const glue = /^;/.test(rest) ? "" : " ";
    const text = `Okonkwo${glue}${rest}`;
    assert.equal(readCapture(text, []).parsed.clean, `[NAME]${glue}${rest}`);
    assert.ok(!kept(text).some((t) => has(t, "Okonkwo")), text);
  }
  assert.equal(readCapture("0730 Okonkwo ex lap 62M", []).parsed.clean, "0730 [NAME] ex lap 62M");
  // A sentence, and a device that opens the line, hold no name.
  for (const text of ["Discussed the TKA, 62F", "Uneventful TKA 62F", "Breakfast was at 7, TKA 62F", "Zephyr valves 62F", "Monarch bronch 62F"])
    assert.equal(readCapture(text, []).parsed.clean, text);
});

test("S-338 third review: a full name goes whole, and the case beside it is read", () => {
  for (const [text, clean, procedure] of [
    ["62M Lukas Burns lap chole", "62M [NAME] lap chole", "lap chole"],
    ["62M Hiroyuki Stone lap chole", "62M [NAME] lap chole", "lap chole"],
    // "Zorba" is in no list: what follows the surname tells.
    ["62M Zorba Burns lap chole", "62M [NAME] lap chole", "lap chole"],
    ["62M ZORBA STONE TKA", "62M [NAME] TKA", "TKA"],
    ["lap chole for Zorba Stone", "lap chole for [NAME]", "lap chole"],
    ["62m lukas burns lap chole", "62m [NAME] lap chole", "lap chole"],
    // Where the word can be the case's own, it stays.
    ["62M Quillen Stone ureteroscopy", "62M [NAME] Stone ureteroscopy", "ureteroscopy"],
    ["62M Quillen Burns debridement", "62M [NAME] Burns debridement", undefined],
    ["62M Quillen Head CT", "62M [NAME] Head CT", undefined],
    ["71F asa 4 Tomas Quillen Fournier debridement", "71F asa 4 [NAME] Fournier debridement", undefined],
    // The de-identifier takes two words in capitals before an age for a name; here the name is already gone.
    ["Mara Osborne MIS TLIF 45F", "[NAME] MIS TLIF | 45F", "TLIF"],
  ] as [string, string, string | undefined][]) {
    const [text1, , found] = read(text);
    assert.deepEqual([text1, found], [clean, procedure], text);
  }
  assert.deepEqual(readCapture("Mara Osborne MIS TLIF 45F", []).rows.map((x) => x.label), ["MIS TLIF"]);
});

test("S-338 third review: a first name or an initial tells a patient from the operation of the same name", () => {
  for (const name of ["Austin", "Braun", "Herbert", "Hartmann", "Fournier", "Starr", "Strayer", "Caldwell", "Berlin", "Harrington"])
    for (const text of [
      `62F Jane ${name} GETA`, `62F ${name}, Jane GETA`, `62F ${name.toUpperCase()}, JANE GETA`, `62F GETA Jane ${name}`,
      `62F TKA ${name}, Jane`, `Jane ${name} TKA 62F`,
    ])
      assert.ok(!kept(text).some((t) => has(t, name) || has(t, "Jane")), text);
  // "J. Burns" is a patient, "E. coli" and "C. Section" are not, and L and R are sides.
  for (const [text, clean] of [
    ["62M J. Burns Lateral Fusion", "62M [NAME] Lateral Fusion"],
    ["62M K. Stone TKA", "62M [NAME] TKA"],
    ["5 yo TAPVC H. Osborne LMA", "5 yo TAPVC [NAME] LMA"],
    ["62M E. Coli sepsis", "62M E. Coli sepsis"],
    ["31F C. Section", "31F C. Section"],
    ["62M GETA, Hartmann, Kofi Castellano", "62M GETA, Hartmann, [NAME]"],
    ["62M Crawford 2 Chidi Okonkwo MAC", "62M Crawford 2 [NAME] MAC"],
    ["62M L. Hip ORIF", "62M L. Hip ORIF"],
    ["5 yo R. Strab", "5 yo R. Strab"],
  ])
    assert.equal(readCapture(text, []).parsed.clean, clean);
});

/** Common surnames that are also an operation: kept right after the age, a patient after another surname. */
const SURNAME_TOO = /^(?:hill|jones|cam|david|ahmed|o'leary|lewis|warren|wells|ray|pena|conn|graves|winter|pounds|asra|lam)$/i;
test("S-338 third review: no operation or short form is lost in any of five places", () => {
  const forms = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "or-short-forms.json"), "utf8")) as { groups: Record<string, string> };
  const typed = Object.values(forms.groups).flatMap((g) => g.split(";"));
  assert.ok(typed.length > 1400);
  const short = (t: string) => t.replace(/:.*$/, "").replace(/\s*\([^)]*\)/g, "").trim();
  // Every setup, block, cheat page, Library page and ACGME category, with each word's first letter in capitals.
  const listed = [...caseSetupIndex, ...blocks, ...cheatSheets, ...catalog]
    .flatMap((e) => [short(e.title), ...(e.aliases ?? [])])
    .concat(procedureCategories)
    .map((t) => t.replace(/(?<![\p{L}'’])\p{Ll}/gu, (x) => x.toUpperCase()));
  const all = [...new Set([...typed, ...listed])].filter(Boolean);
  assert.ok(all.length > 4500, String(all.length));
  const lost: string[] = [];
  const nameKept: string[] = [];
  for (const p of all) {
    const own = SURNAME_TOO.test(p);
    const alone = PATIENT_ALONE.test(p);
    for (const [line, name] of [
      [`62M ${p} GETA`, alone ? p : ""],
      [`62F Okonkwo ${p} GETA`, own ? "any" : "Okonkwo"],
      [`62F Okonkwo, ${p} GETA`, own ? "any" : "Okonkwo"],
      [`62F OKONKWO, JANE ${p} GETA`, "OKONKWO, JANE"],
      [`62F OKONKWO, JANE ${p.toUpperCase()} GETA`, "OKONKWO, JANE"],
      [`62M ${p.toUpperCase()} GETA`, alone ? p.toUpperCase() : ""],
    ]) {
      const got = namesAfterAge(line, []).map((f) => f.text).join("+");
      // "Okonkwo, CT" and "Okonkwo, VT" are a town and a state to the de-identifier, which takes them first.
      const place = !got && /, (?:CT|DC|VT)\b/.test(line);
      if (name === "any" || got === name || place) continue;
      (got ? lost : nameKept).push(`${line} -> ${got}`);
    }
  }
  console.log(`lines that lost a word: ${lost.length}/${all.length * 6}`);
  assert.deepEqual(lost, []);
  // Two page titles that are no operation keep the surname before them.
  assert.deepEqual(nameKept, ["62F Okonkwo Room Preparation Checklist GETA -> ", "62F Okonkwo Blade GETA -> "]);
  // The short forms the review found, as the resident sees them.
  for (const p of [
    "Strab", "Tymp", "Turb", "Decort", "Geniop", "Hemilami L4-5", "MyoSure", "Monarch bronch", "Minerva ablation",
    "Blount osteotomy", "Supraglotto", "Scap", "Pilo", "Aobifem", "Nutcracker", "Blowout", "Ecto", "Inari FlowTriever",
    "Shockwave IVL", "Gliadel wafers", "Jada", "Altis", "Solyx", "Axios", "Farapulse",
  ])
    assert.equal(readCapture(`62F ${p} GETA`, []).parsed.clean, `62F ${p} GETA`);
  // Both a surname and an operation: kept with no other case on the line, a name beside one.
  assert.equal(readCapture("62F Austin GETA", []).parsed.clean, "62F [NAME] GETA");
  for (const p of ["Braun", "David", "Herbert", "Wells", "STARR"]) {
    assert.equal(readCapture(`62F ${p} GETA`, []).parsed.clean, `62F ${p} GETA`);
    assert.equal(readCapture(`62F ${p} lap chole`, []).parsed.clean, "62F [NAME] lap chole");
  }
});

/** S-426: with no operation on the line these are the patient, and the operation of that name is lost there. */
const PATIENT_ALONE = /^(?:austin|graves|hill|jones|lewis)$/i;
/** Each short form as the fixture writes it. */
const typedForms = () => {
  const { groups } = JSON.parse(readFileSync(path.join(__dirname, "fixtures", "or-short-forms.json"), "utf8")) as { groups: Record<string, string> };
  return [...new Set(Object.values(groups).flatMap((g) => g.split(";")))];
};
test("S-338 fourth review: the capture sheet keeps a row for a case written in two letters", () => {
  const rows = (t: string) => readCapture(t, []).rows.map((x) => x.label);
  for (const [text, labels] of [
    ["31F Osborne C/S", ["C/S"]],
    ["31F C/S Mara Osborne", ["C/S"]],
    ["5 yo Okonkwo, T & A", ["T & A"]],
    ["31F Okonkwo, D & C", ["D & C"]],
    ["62M Okonkwo CI", ["CI"]],
    ["62M Okonkwo Y90", ["Y90"]],
    ["0730 31F Osborne C/S\n0900 62M Quillen TKA\n1100 28F Marsh repeat C/S", ["C/S", "TKA", "repeat C/S"]],
    ["0730 31F Osborne C/S\n0900 28F Quillen C/S\n1100 35F Marsh D & C", ["C/S", "C/S", "D & C"]],
    ["0730 5M Okonkwo T & A\n0900 6F Quillen T & A", ["T & A", "T & A"]],
  ] as [string, string[]][]) {
    assert.deepEqual(rows(text), labels, text);
    assert.deepEqual(readCapture(text, []).unread, [], text);
    const started = startFromText(
      readCapture(text, []).parsed.clean, DAY, { yearInProgram: 1, site: "Main OR" }, [], "c1", now,
      () => undefined, (x) => x, () => [],
    );
    assert.equal((started!.case.draft as { procedure?: string }).procedure, labels.join(" "), text);
  }
  // A name and nothing else is still no case.
  for (const text of ["62M Okonkwo", "62 yo M Okonkwo", "Okonkwo 62M"]) assert.deepEqual(rows(text), [], text);
  for (const text of ["62M lap chole\nDr. Jane Example MD", "62M lap chole\nJane Example RN"]) assert.deepEqual(rows(text), ["lap chole"], text);
  // Every short form gives a row beside a name. The ones that are also a common surname go with it (the module's header).
  const none = typedForms().filter((p) => !rows(`62F Osborne ${p}`).length);
  assert.deepEqual(none.filter((p) => !SURNAME_TOO.test(p) && !PATIENT_ALONE.test(p)), []);
});

test("S-338 fourth review: a full name goes whole when a word of it is also an operation", () => {
  for (const [text, clean] of [
    ["62M Austin Miller ex lap GETA", "62M [NAME] ex lap GETA"],
    ["62M Austin Miller GETA", "62M [NAME] GETA"],
    ["45M Austin Miller crani", "45M [NAME] crani"],
    ["62M Austin Miller bronch MAC", "62M [NAME] bronch MAC"],
    ["62M Glenn Morris bronch", "62M [NAME] bronch"],
    ["62M Herbert Davis fem pop", "62M [NAME] fem pop"],
    ["ex lap for Glenn Morris", "ex lap for [NAME]"],
    ["62M MILLER, AUSTIN ex lap", "62M [NAME] ex lap"],
    ["62M COX, HERBERT GETA", "62M [NAME] GETA"],
    ["62M ROSS, DAVID ex lap", "62M [NAME] ex lap"],
    ["62M ROSS, DAVID GETA", "62M [NAME] GETA"],
    ["62M ROSS, JENNIFER CRANI", "62M [NAME] CRANI"],
    ["62M Ross, David ex lap", "62M [NAME] ex lap"],
    ["70M ROSS, DANIEL ex lap asa 4E", "70M [NAME] ex lap asa 4E"],
    ["62M David Ross ex lap", "62M [NAME] ex lap"],
    ["62M Hunt, Craig ex lap", "62M [NAME] ex lap"],
    ["62M NG, MARK ex lap", "62M [NAME] ex lap"],
    ["62M Rod Cross TKA", "62M [NAME] TKA"],
    ["62m tom jones tka", "62m [NAME] tka"],
    ["62M tom bailey tka spinal", "62M [NAME] tka spinal"],
    ["tka for tom bailey", "tka for [NAME]"],
    ["62m david ross ex lap", "62m [NAME] ex lap"],
    // Operations that go together, or a name and an operation, stay.
    ["5 yo Ross Konno GETA", "5 yo Ross Konno GETA"],
    ["62F Austin Akin GETA", "62F Austin Akin GETA"],
    ["62M David Ross Hartmann", "62M [NAME] Hartmann"],
    ["62M NG tube placement", "62M NG tube placement"],
    ["62M ROSS, DAVID HILL GETA", "62M ROSS, [NAME] GETA"],
  ])
    assert.equal(readCapture(text, []).parsed.clean, clean);
  const left: string[] = [];
  const lost: string[] = [];
  const forms = typedForms();
  assert.ok(forms.length > 1400);
  for (const p of forms)
    for (const [text, name] of [
      [`62M Austin Miller ${p}`, "Austin Miller"],
      [`62M Glenn Morris ${p} GETA`, "Glenn Morris"],
      [`${p} for Herbert Davis`, "Herbert Davis"],
      [`62m tom jones ${p.toLowerCase()}`, "tom jones"],
      [`62M ROSS, JENNIFER ${p.toUpperCase()}`, "ROSS, JENNIFER"],
    ]) {
      const got = namesAfterAge(text, []).map((f) => f.text).join("+");
      if (got !== name) (got.length > name.length ? lost : left).push(text);
    }
  console.log(`full names kept: ${left.length}/${forms.length * 5}; forms lost: ${lost.length}`);
  // "ROSS, JENNIFER HILL": Ross may be the operation and Jennifer Hill the patient, so Ross stays and the name goes.
  const twoWays = (t: string) => t.startsWith("62M ROSS, ") && (SURNAME_TOO.test(t.slice("62M ROSS, JENNIFER ".length)) || t.endsWith("HARTMAN'S"));
  assert.deepEqual(lost.filter((t) => !twoWays(t)), []);
  // "Miller banding" and "Jones tendon", "Jones tube" are phrases of an operation.
  assert.deepEqual(left.filter((t) => !twoWays(t)).sort(), [
    "62M Austin Miller Banding", "62m tom jones tendon transfer", "62m tom jones tendon transfers",
    "62m tom jones tube shunt", "62m tom jones tubes",
  ]);
});

test("S-338 fourth review: \"burr hole\" stays in both numbers, and a surname before any case goes", () => {
  for (const [text, clean] of [
    ["82M Smith Burr Hole", "82M [NAME] Burr Hole"],
    ["82M Smith Burr Hole SDH MAC", "82M [NAME] Burr Hole SDH MAC"],
    ["82M James Smith Burr Hole", "82M [NAME] Burr Hole"],
    ["82M SMITH BURR HOLE", "82M [NAME] BURR HOLE"],
    ["82M Smith Burr Holes", "82M [NAME] Burr Holes"],
    ["Smith Burr Hole 62M", "[NAME] Burr Hole 62M"],
    ["62F OSBORNE ROH", "62F [NAME] ROH"],
    ["62F Osborne Star Ankle", "62F [NAME] Star Ankle"],
    ["Smith crani for SDH 62M", "[NAME] crani for SDH 62M"],
    ["Smith crani for tumor 62M", "[NAME] crani for tumor 62M"],
    ["0730 Okonkwo crani for tumor 45F GETA", "0730 [NAME] crani for tumor 45F GETA"],
    ["Okonkwo for crani 62M", "[NAME] for crani 62M"],
  ]) {
    assert.equal(readCapture(text, []).parsed.clean, clean);
    assert.equal(readCapture(text, []).rows.length, 1, text);
  }
  // Every short form after a surname that opens the line, with what it is for.
  const left = typedForms().filter((p) => namesAfterAge(`Okonkwo ${p} for bleeding 62M`, []).map((f) => f.text).join() !== "Okonkwo");
  assert.deepEqual(left.filter((p) => !SURNAME_TOO.test(p)), []);
});

test("S-338 fourth review: what the module's header says of a word that is a surname and an operation", () => {
  for (const [text, clean] of [
    // Kept with no other case on the line.
    ["62F Braun GETA", "62F Braun GETA"],
    ["62F Braun PENG", "62F Braun PENG"],
    ["62F Braun for tumor", "62F Braun for tumor"],
    // S-426: far more often a surname than an operation.
    ["62F Austin GETA", "62F [NAME] GETA"],
    ["62F Austin PENG", "62F [NAME] PENG"],
    ["62F Austin for tumor", "62F [NAME] for tumor"],
    ["62F Okonkwo Strayer GETA", "62F [NAME] Strayer GETA"],
    ["62M OKONKWO, AUSTIN GETA", "62M [NAME], AUSTIN GETA"],
    ["62F Austin James Example GETA", "62F Austin [NAME] GETA"],
    ["62M David Ross GETA", "62M [NAME] Ross GETA"],
    ["62M Austin Moore crani", "62M Austin Moore crani"],
    ["62m tom jones tendon transfer", "62m tom jones tendon transfer"],
    // A name beside another case, listed by a setup or not.
    ["62F Austin ex lap", "62F [NAME] ex lap"],
    ["62F Austin crani", "62F [NAME] crani"],
    ["62F Jane Austin GETA", "62F [NAME] GETA"],
    ["62F Okonkwo Wells GETA", "62F [NAME] GETA"],
    ["62M Miller TKA", "62M [NAME] TKA"],
    // Alone on a line of a note.
    ...["Ross", "Glenn", "Norwood", "Hickman"].map((w) => [`62M lap chole GETA\n${w}`, `62M lap chole GETA\n${w}`]),
    ...["Austin", "Jones", "Wells", "Miller"].map((w) => [`62M lap chole GETA\n${w}`, "62M lap chole GETA\n[NAME]"]),
    // Still kept.
    ["Example was seen, TKA 62M", "Example was seen, TKA 62M"],
  ])
    assert.equal(readCapture(text, []).parsed.clean, clean);
});

test("S-338 fifth review: a short surname is never cut out of the operation that holds it", () => {
  for (const [text, clean, label] of [
    ["62F Cho Lap Chole", "62F [NAME] Lap Chole", "Lap Chole"],
    ["Cho Lap Chole 62F", "[NAME] Lap Chole 62F", "Lap Chole"],
    ["Lap Chole Cho 62F", "Lap Chole [NAME] 62F", "Lap Chole"],
    ["62F Lap Chole for Cho", "62F Lap Chole for [NAME]", "Lap Chole"],
    ["62M Tran Kidney Transplant", "62M [NAME] Kidney Transplant", "Kidney Transplant"],
    ["62F Cole Colectomy GETA", "62F [NAME] Colectomy GETA", "Colectomy GETA"],
    ["62F COLE, COLECTOMY", "62F [NAME], COLECTOMY", "COLECTOMY"],
    ["62M Lam Laminectomy", "62M [NAME] Laminectomy", "Laminectomy"],
  ]) {
    const r = readCapture(text, []);
    assert.equal(r.parsed.clean, clean);
    assert.equal(r.rows[0]?.label, label, text);
    const all = kept(text);
    assert.ok(all.every((x) => !/\p{L}\[NAME\]|\[NAME\]\p{L}/u.test(x)), all.join(" | "));
  }
});

test("S-338 fifth review: a common surname before an anesthetic alone is the patient", () => {
  for (const [text, clean] of [
    ["31F Johnson epidural", "31F [NAME] epidural"],
    ["31F Johnson spinal", "31F [NAME] spinal"],
    ["Johnson epidural 31F", "[NAME] epidural 31F"],
    ["62M GETA for Johnson", "62M GETA for [NAME]"],
    ["62M Anderson, MRI", "62M [NAME], MRI"],
    ["31F Young epidural", "31F [NAME] epidural"],
    ["31F young epidural", "31F young epidural"],
    // What the header says still stays.
    ["62M Young, MRI", "62M Young, MRI"],
    // S-426: these stayed until then.
    ["62M GETA for Jones", "62M GETA for [NAME]"],
    ["Jones epidural 31F", "[NAME] epidural 31F"],
    ["62M Rod Stone TKA", "62M [NAME] TKA"],
    ["62F HARTMANN, JANE OKONKWO", "62F HARTMANN, [NAME]"],
    ["62F Hartmann, Jane Example", "62F [NAME]"],
    // The phrases that hold such a surname.
    ["62M Allen test", "62M Allen test"],
    ["62M Barrett ablation MAC", "62M Barrett ablation MAC"],
    ["80F Edwards TAVR MAC", "80F Edwards TAVR MAC"],
    ["62M Graham patch GETA", "62M Graham patch GETA"],
    ["63F Cohen blocker via 8.0 ETT", "63F Cohen blocker via 8.0 ETT"],
    ["34F Weber B ankle ORIF", "34F Weber B ankle ORIF"],
    ["60F Swanson arthroplasty", "60F Swanson arthroplasty"],
  ])
    assert.equal(readCapture(text, []).parsed.clean, clean);
});

test("S-338: staff names stay staff", () => {
  for (const text of ["62M lap chole for Dr. Example", "62M Dr. Example lap chole", "62M lap chole GETA for Dr. Jane Example"]) {
    const name = /Dr\. (.*?)(?= lap|$)/.exec(text)![1];
    assert.equal(parseBoardLine(text, [])!.attending, name, text);
    assert.deepEqual(attendingCandidates(text, []), [name], text);
  }
  assert.match(readCapture("62M Quillen lap chole GETA Example", ["Example"]).parsed.clean, /62M \[NAME\] lap chole GETA Example/);
  assert.equal(readCapture("62M lap chole for Jane Example", ["Jane Example"]).parsed.plan.attending, "Jane Example");
});

test("S-341: an age and sex that can be nothing else needs no case word after it", () => {
  const band = (t: string) => [readCapture(t, []).parsed.fields.ageBand, parseBoardLine(t, [])?.ageBand];
  for (const t of ["82F asa 4E, smoker 40 y", "82M asa 4E, smoker 40 y", "72M asa 3, dialysis 5 y", "72F asa 3 TKA spinal smoker 40 y", "82M asa 4E, fell at home, smoker 40 y", "82F asa 3, OR 4, smoker 40 y"])
    assert.deepEqual(band(t), ["≥65 years", "≥65 years"], t);
  for (const t of [
    // Two patients, a temperature, a tube size and a fall in metres.
    "82F asa 4E, lap chole 40 y",
    "82F asa 4E; 40 y lap chole",
    "99 F asa 4, smoker 40 y, 72M",
    "36F asa 3, chest tube 72 y",
    "fell 3 M, asa 3, 72 y",
    // Metres above 12, and a Fahrenheit temperature below 95.
    "fell 15 M, asa 3, 72 y",
    "trauma fall 14 M GETA asa 4E, 72 y",
    "fell 30 M off roof, asa 4E, 8 y",
    "20 M fall, asa 3, 72 y",
    "walks 50 M, asa 3, 72 y",
    "hypothermic 88 F asa 4E, 40 y",
    "88 F on arrival, rewarmed, asa 4E, 40 y",
    // The number of a bed or a bay.
    "Bed 14 M asa 3, 72 y",
    "bay 15 M GETA asa 3, 72 y",
    "bed 14 M GETA 72 y",
  ])
    assert.deepEqual(band(t), [undefined, undefined], t);
  // "M" before a surname may be the first name's initial, so the board reader asks.
  for (const t of [
    "TKA 14 M Jones 72 y", "Bed 14 M Jones 72 y GETA", "GETA bay 14 M Jones, 72 y", "CABG bed 15 M Quillen 72 y",
    "TKA 14 M. Quillen 72 y", "TKA 82 F Jones, 40 y",
  ])
    assert.equal(parseBoardLine(t, [])?.ageBand, undefined, t);
  assert.deepEqual(band("82M Quillen asa 4E, smoker 40 y"), ["≥65 years", "≥65 years"]);
  // The board reader drops "OR 68" as a room and reads 8 y, which is right.
  assert.equal(readCapture("OR 68 F asa 3, 8 y", []).parsed.fields.ageBand, undefined);
});

test("S-341: the log's copy takes the fields worked out from the stored case, not the one on the screen", async () => {
  const drawn = startFromText(
    "ortho trauma ORIF femur 82F asa 4E", DAY, { yearInProgram: 1, site: "Main OR" }, [], "c1", now,
    () => undefined, (x) => x, () => [],
  )!.case;
  const flag = (c: GasCase, emergency: boolean) => ({ ...c, draft: { ...c.draft, emergency } }) as GasCase;
  const stored = { ...flag(drawn, false), loggedAt: now.toISOString() };
  const row = { ...stored.draft, asa: 2 } as AcgmeCase;
  const kv = { getItem: async () => null, setItem: async () => {} };
  const work = new Store<GasCase[]>(kv, "work", [stored], isGasCases);
  const log = new Store<AcgmeCase[]>(kv, "log", [row], isAcgmeCases);
  const to = (x: GasCase) => answerLogQuestion(x, "asa", ["4"], now);
  // On the screen Emergency is already on, so an answer there would change the class alone.
  assert.deepEqual(savedFields("asa", flag(drawn, true), to(flag(drawn, true))), ["asa"]);
  await editCaseFields(casesOver({ pages: work, log }), "c1", to, (before, after) => savedFields("asa", before, after));
  const rows = log.snapshot().data;
  assert.deepEqual([(rows[0] as { asa: number }).asa, (rows[0] as { emergency: boolean }).emergency], [4, true]);
});

/** S-455: each line, its text as kept, and every word of the name in it. Accents are tried as one letter and as two. */
const S455: [string, string][] = [
  // "Last, First" with an accent, which an A to Z rule cut in two.
  ["Smith, José-62M-TKA", "[NAME] 62M TKA"],
  ["Child, René TKA spinal", "[NAME] TKA spinal"],
  ["Fish, María\nlap chole 62M GETA", "[NAME]\nlap chole 62M GETA"],
  ["Smith, María's lap chole 62M", "[NAME] lap chole 62M"],
  ["Peña, Ñuflo-62M-TKA", "[NAME] 62M TKA"],
  ["Müller, Jürgen TKA 62M", "[NAME] TKA 62M"],
  ["Sørensen, Łukasz TKA 62M", "[NAME] TKA 62M"],
  ["Sjöberg, Mélanie TKA 62F", "[NAME] TKA 62F"],
  ["62F Street, Åsa TKA", "62F [NAME] TKA"],
  ["62F Fish-De la Peña, Renée TKA", "62F [NAME] TKA"],
  ["62F D’Angelo, Ka'ana TKA", "62F [NAME] TKA"],
  ["62F DVOŘÁK, ŽOFIA TKA", "62F [NAME] TKA"],
  ["62f muñoz tka", "62f [NAME] tka"],
  // DE LA in capitals, and "St.".
  ["62F MARIA DE LA CRUZ TKA", "62F [NAME] TKA"],
  ["62F DE LA CRUZ, MARIA TKA", "62F [NAME] TKA"],
  ["TKA FOR JOSE DE LA ROSA", "TKA FOR [NAME]"],
  ["62F Maria De La Cruz TKA", "62F [NAME] TKA"],
  ["62F ANA DEL RIO TKA", "62F [NAME] TKA"],
  ["62F KAYLEE ST. CLAIR TKA", "62F [NAME] TKA"],
  ["62F Kaylee St. Clair TKA", "62F [NAME] TKA"],
  ["62F JANE LE BLANC TKA", "62F [NAME] TKA"],
  ["ELENA LE ROUX-62F-TKA", "[NAME] 62F TKA"],
  // A middle initial.
  ["62M John Stone lap chole", "62M [NAME] lap chole"],
  ["62M John A. Stone lap chole", "62M [NAME] lap chole"],
  ["62F Angel J Stone TKA", "62F [NAME] TKA"],
  ["TKA 62F Mary J. Best", "TKA 62F [NAME]"],
  ["62M james j lewis tka", "62M [NAME] tka"],
  ["62F priya j rosenthal tka", "62F [NAME] tka"],
  ["62F Jane L Quillen TKA", "62F [NAME] TKA"],
  // A first name before a surname that is an operation, beside another case.
  ["62F Faith Whipple TKA", "62F [NAME] TKA"],
  ["TKA for Jane Whipple", "TKA for [NAME]"],
  ["TKA for Heaven Bentall", "TKA for [NAME]"],
  ["62M Whipple, Faith TKA", "62M [NAME] TKA"],
  ["62F Mary Nissen TKA", "62F [NAME] TKA"],
  // After the second review: a surname that is no operation, before ", MAC".
  ["62M Buckley, MAC", "62M [NAME], MAC"],
  ["62M STAFFORD, MAC", "62M [NAME], MAC"],
  ["62F York, MAC", "62F [NAME], MAC"],
  ["62F Foley, MAC", "62F [NAME], MAC"],
  ["62M Street, LAR", "62M [NAME], LAR"],
  ["62F Stone-Burns, MAC", "62F [NAME], MAC"],
  // Two or more words in capitals after a title-case first name, and VAN and DEN.
  ["62F Jane VAN DEN BERG TKA", "62F [NAME] TKA"],
  ["62F Loïc VAN DEN HEUVEL TKA", "62F [NAME] TKA"],
  ["62F José GARCIA LOPEZ TKA", "62F [NAME] TKA"],
  ["José GARCIA LOPEZ 62M TKA", "[NAME] 62M TKA"],
  ["TKA for José GARCIA LOPEZ", "TKA for [NAME]"],
  ["62F Jane GARCIA LOPEZ TKA", "62F [NAME] TKA"],
  ["62M Raúl SAN MARTIN TKA", "62M [NAME] TKA"],
  ["62F Günther ABU BAKR TKA", "62F [NAME] TKA"],
  ["62F JANE VAN TKA", "62F [NAME] TKA"],
  ["62F NGUYEN, VAN TKA", "62F [NAME] TKA"],
  ["TKA FOR LINH VAN", "TKA FOR [NAME]"],
  ["62F ANA VAN DYKE TKA", "62F [NAME] TKA"],
  ["62F VAN DER BERG, ANA TKA", "62F [NAME] TKA"],
  // A surname that is a short form or a disease in other places.
  ["62F Jane Prim TKA", "62F [NAME] TKA"],
  ["62M PRIM, JOHN TKA", "62M [NAME] TKA"],
  ["62F TKA\nPANACEA PRIM", "62F TKA\n[NAME]"],
  ["45F Mallory Weiss lap chole", "45F [NAME] lap chole"],
  ["TKA for Mallory Weiss", "TKA for [NAME]"],
  ["62M Barré TKA", "62M [NAME] TKA"],
  ["62F Ana Barré TKA", "62F [NAME] TKA"],
  ["62F Ana Sjögren TKA", "62F [NAME] TKA"],
  ["62M Loïc Behçet TKA", "62M [NAME] TKA"],
  ["SMITH, Jane Abd closure 19M", "[NAME] Abd closure 19M"],
  ["SMITH, Hunter Abd washout 19M", "[NAME] Abd washout 19M"],
  ["62F KAYLEE ST.CLAIR TKA", "62F [NAME] TKA"],
  ["62F Ana St.Pierre-Jones TKA", "62F [NAME] TKA"],
  ["8yo GRAY Incarc hernia", "8yo [NAME] Incarc hernia"],
  ["31F York Rpt C/S", "31F [NAME] Rpt C/S"],
  ["62F Jane La Rue TKA", "62F [NAME] TKA"],
  ["62F DES JARDINS, ANA TKA", "62F [NAME] TKA"],
  ["62F MARIA MC DONALD TKA", "62F [NAME] TKA"],
  ["62F Máire V. USMAN TKA", "62F [NAME] TKA"],
  ["62F Begoña DUNN TKA", "62F [NAME] TKA"],
  ["62F Daniel KÖHLER-Vázquez TKA", "62F [NAME] TKA"],
  // The L and M of a surname are no side and no sex.
  ["62M L'Heureux TKA", "62M [NAME] TKA"],
  ["62M M'Bala TKA", "62M [NAME] TKA"],
  ["Pt mclaughlin 8yo facial nerve graft", "Pt [NAME] 8yo facial nerve graft"],
  // After a time and after a place word.
  ["0730 Pérez, Ana TKA 62F", "0730 [NAME] TKA 62F"],
  ["0730 Pérez TKA 62F", "0730 [NAME] TKA 62F"],
  ["0915 Ángel Muñoz TKA 62M", "0915 [NAME] TKA 62M"],
  ["TKA in Güneş, Louis, age 51", "TKA in [PLACE], age 51"],
  ["TKA in Ellis, Louis, age 51", "TKA in [PLACE], age 51"],
  // Third review: a surname that is an eponym only before its own noun.
  ["62F Jane de Lange TKA", "62F [NAME] TKA"],
  ["62F De Lange TKA", "62F [NAME] TKA"],
  ["62F de Lange, Jane TKA", "62F [NAME] TKA"],
  ["TKA for Jane de Lange", "TKA for [NAME]"],
  ["62F Jane van der Woude TKA", "62F [NAME] TKA"],
  ["62F Anna Van Praagh lap chole", "62F [NAME] lap chole"],
  ["62M John De Bakey TKA", "62M [NAME] TKA"],
  ["62F Jane Von Hippel TKA", "62F [NAME] TKA"],
  ["62M Jose Del Nido TKA", "62M [NAME] TKA"],
  ["31F Jane Prim C/S", "31F [NAME] C/S"],
  ["62M Tony Bennett fx", "62M [NAME] fx"],
  ["62M Peter Strang hernia repair", "62M [NAME] hernia repair"],
  ["62F Jane Bryan disc replacement", "62F [NAME] disc replacement"],
  ["Ana Vega annuloplasty", "[NAME] annuloplasty"],
  ["Jane Beard Trim", "[NAME] Trim"],
  // A room and a time together are blanked as a number; the age after them still counts.
  ["OR 10 0730 45M Smith lap chole GETA", "OR [ID] 45M [NAME] lap chole GETA"],
  ["José DE LEON 62M TKA", "[NAME] 62M TKA"],
  ["Loïc GARCIA LOPEZ 62M TKA", "[NAME] 62M TKA"],
  ["María VAN DYKE 62F TKA", "[NAME] 62F TKA"],
  // Before a schedule's short form.
  ["31f smith rpt c/s", "31f [NAME] rpt c/s"],
  ["62m smith abd washout", "62m [NAME] abd washout"],
  ["Okonkwo Rpt C/S", "[NAME] Rpt C/S"],
  ["Roy Recur hernia", "[NAME] Recur hernia"],
];
test("S-455: a name goes whole with an accent, a small word or an initial in it, or an operation's surname", () => {
  for (const [typed, want] of S455)
    for (const text of [typed, typed.normalize("NFD"), typed.replace(/['’]/g, "’"), typed.replace(/['’]/g, "'")]) {
      const r = readCapture(text, []);
      assert.equal(r.parsed.clean, want, text);
      assert.ok(r.removed.includes(want.includes("[NAME]") ? "NAME" : "PLACE"), text);
      const words = [...typed.matchAll(/\p{L}{3,}/gu)].map((m) => m[0]).filter((w) => !has(want, w));
      for (const left of kept(text))
        for (const w of words) assert.ok(!has(left.normalize("NFC"), w), `${text} -> ${left}`);
    }
});

test("S-455: a name joined to an age over 89 goes from the kept text, the row and the text to send, as the app reports", () => {
  for (const [text, name] of [["MCDUFFIE-92F-TKA", "MCDUFFIE"], ["Boyle-92F-TKA", "Boyle"], ["Smith-94 yo M-TKA", "Smith"]]) {
    const r = readCapture(text, []);
    assert.match(r.parsed.clean, /^\[NAME\] \[AGE>89\]/, text);
    assert.ok(r.removed.includes("NAME"), text);
    for (const left of [...r.rows.map((x) => x.label), firstDetailBuildText(r.parsed.clean, [])?.clean ?? ""])
      assert.ok(!has(left, name), `${text} -> ${left}`);
  }
  // The board screen too, since S-460.
  assert.equal(parseBoardLine("MCDUFFIE-92F-TKA", [])?.label, "TKA");
});

test("S-455: the operation after \"pt <name> <age>\" stays, and PA or pt alone is no case", () => {
  for (const [text, op] of [
    ["pt Jane Doe 45M thigh lift", "thigh lift"], ["pt Jane Doe 62F brow lift", "brow lift"],
    ["pt PARK, THADDEUS 45 y/o M arterial switch", "arterial switch"], ["pt Jane Doe 45M TLIF", "TLIF"],
    ["pt Jane Doe 45M RFA", "RFA"], ["pt Jane Doe 45M DIEP", "DIEP"], ["pt Jane Doe 45M TEP", "TEP"],
    ["pt Jane Doe 45M TAPP", "TAPP"], ["pt Jane Doe 45M PEG", "PEG"], ["pt Jane Doe 45M duodenal switch", "duodenal switch"],
    ["pt José Muñoz 45M thigh lift", "thigh lift"],
  ]) {
    assert.match(readCapture(text, []).parsed.clean, new RegExp(`^(?:pt )?\\[NAME\\] .*${op}$`), text);
    assert.equal(parseBoardLine(text, [])?.label, op, text);
  }
  for (const text of ["Jane Doe 62F pt", "Jane Doe 62F PA"]) assert.equal(parseBoardLine(text, []), null, text);
});

test("S-455: an operation with no person beside it stays as typed", () => {
  const ops = "Hartmann Fournier Colon Rives Cotton Burch Orringer Morrow Pemberton Strasberg Lothrop Roux Root Hashimoto";
  const short =
    "Sched Emerg Elec Urg Recur Incarc Obstr Exc Inj Manip Repl Hdwr Hware Suprascap Intuss Esoph Myring Ectop Rect Vented " +
    "Demented Amputee Snakebite Rpt";
  for (const text of [
    ...ops.split(" ").flatMap((x) => [`62M ${x}, MAC`, `62M ${x}, Mac`, `62F for ${x}, MAC`, `62F, ${x}, MAC, asa 3`, `62M ${x}, GETA`]),
    "62F Colon, LAR", "62F Hartmann, LAR",
    ...short.split(" ").map((x) => `45M ${x} hernia`),
    "31F Rpt C/S", "Rpt CS 31F spinal", "31F Prim CS", "45M Bryan disc replacement", "25M Jones ORIF GETA", "25M Jones Fx",
    "70F Swan and Aline", "70M Tirone David", "30F EGD Mallory Weiss tear", "12M T&A Prader Willi",
    "30F lap chole, Zollinger Ellison", "45M Strang hernia", "45M Abd washout", "45M Sig colectomy", "45M Beard trim",
    // Small words and accents of an operation, not of a person.
    "62F DE QUERVAIN RELEASE", "DE NOVO KIDNEY 45M", "62M ST ELEVATION MI", "62M LE BYPASS", "62F Le Fort I", "62F LA CLOT",
    "44F Ménière shunt", "44F Sjögren biopsy", "44F Guillain-Barré GETA", "62F Sauvé-Kapandji GETA", "12M van Ness rotationplasty",
    "62F TKA at St. Luke's", "62F TKA at St.Luke's",
    "62F, Caldwell-Luc, MAC", "York-Mason, MAC", "62M Whipple, MAC", "62F Bankart, MAC", "62M Block, MAC", "62M Drain, MAC",
    "31F Prim C/S", "31F Prim c-section", "45F Mallory Weiss tear EGD", "62F Guillain-Barré plex line", "31F Behçet's EUA", "12M de Lange syndrome EUA", "44F Von Hippel-Lindau crani", "6M Van Praagh type A3 repair",
    "44F Legg-Calvé-Perthes osteotomy", "6M Legg-Calve-Perthes", "62F Bennett fx", "25M Jones Fx ORIF", "45F Mommy makeover",
    "45M David valve sparing root", "TKA 0730 a 62F", "62F protégé stent", "31F cesárea",
    "62M Bone Hdwr removal", "62M Block Sched", "pt 62M Graham patch", "pt 47F Le Fort I osteotomy", "pt 33 F Barrett's ablation", "62M Hartmann Sched",
  ])
    assert.equal(readCapture(text, []).parsed.clean, text);
  // Beside a person only the person goes.
  assert.equal(readCapture("62F Jane L Hand fracture", []).parsed.clean, "62F [NAME] L Hand fracture");
  assert.equal(readCapture("62F Faith Whipple GETA", []).parsed.clean, "62F [NAME] Whipple GETA");
  assert.equal(readCapture("62F JANE LE BYPASS", []).parsed.clean, "62F [NAME] LE BYPASS");
});

test("S-455: the attending's name is read whole, and names this pass still keeps", () => {
  for (const name of ["Muñoz", "Müller", "Łoś", "Séguin"]) {
    for (const text of [`62M TKA attending ${name}`, `62M TKA attending ${name}`.normalize("NFD")]) {
      const line = parseBoardLine(text, []);
      assert.deepEqual([line?.attending, line?.label], [name, "TKA"], text);
    }
    assert.equal(parseBoardLine(`62M TKA ${name}`.normalize("NFD"), [name])?.attending, name);
    // Capture too: the resident's own attending is not taken for the patient.
    for (const text of [`62M TKA ${name}`, `62M TKA ${name}`.normalize("NFD")]) {
      const r = readCapture(text, [name]);
      assert.deepEqual([r.rows[0]?.attending, r.removed], [name, []], text);
    }
  }
  // An open miss of the header's list, not a rule to keep.
  for (const text of [
    "stone, jane tka 62f", "62F Kit Whipple TKA", "62M Jones ORIF GETA",
  ])
    assert.equal(readCapture(text, []).parsed.clean, text);
  // S-460: this one stayed until then.
  assert.equal(readCapture("FENN-62M-TKA", []).parsed.clean, "[NAME] 62M TKA");
  // S-627: this one stayed until then.
  assert.equal(readCapture("TKA GETA garcía 62F", []).parsed.clean, "TKA GETA [NAME] 62F");
  assert.equal(readCapture("62F Jane R Cross TKA", []).parsed.clean, "62F [NAME] R Cross TKA");
  assert.equal(readCapture("62F Jane Child's TKA", []).parsed.clean, "62F [NAME] Child's TKA");
});
