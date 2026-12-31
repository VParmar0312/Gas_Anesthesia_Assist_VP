/**
 * S-771, S-817, S-769, S-779, S-780, S-613, S-426, S-427, S-460, S-709: a name goes from every place that keeps typed text,
 * and the case beside it stays. Each line is read by the capture sheet, the case notes, the plan form, the message, the
 * case's own note and Siri, and has to come out right in all of them. Every line and name is invented.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { cleanPrivateFields } from "../content/acgme/quickLog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { toInboxItems } from "../content/acgme/siriInbox";
import { setCaseNotes } from "../content/caseNow";
import { newCase } from "../content/caseWorkspace";
import { cleanMessage } from "../content/planCheck";
import { emptyPlanForm, setNote } from "../content/planForm";
import { readCapture } from "../features/capture/readCapture";
import { deidentify, findIdentifiers, nameIn } from "../utils/deidentify";

const NOW = new Date("2026-12-31T12:00:00Z");
const ADULT = "12 to <65 years";
const STAFF = ["Lee", "Kim", "Walsh", "Okafor", "Nguyen"];
const draft = { kind: "procedure", ageBand: ADULT } as AcgmeCase;
const workspace = newCase("k1", draft, "manual", "synthetic", NOW);

/** What each reader keeps of a typed line. */
const readers = (text: string, staff: string[]): Record<string, string> => ({
  sheet: readCapture(text, staff).parsed.clean,
  notes: setCaseNotes(workspace, text, staff, NOW).case.notes ?? "",
  form: setNote(emptyPlanForm(NOW), "patient", text, staff, NOW).form.notes.patient ?? "",
  message: cleanMessage(text, ADULT, staff).text,
  own: cleanPrivateFields({ note: text } as AcgmeCase, staff).case.note ?? "",
  siri: toInboxItems([{ id: "a", text, capturedAt: NOW.toISOString(), capturedOn: "2026-12-31" }], new Set(), staff)[0].clean,
});
/** What the message leaves out by design, whoever it is of. */
const AGE = /\b\d{1,3} ?(?:yo ?)?[mf]\b|\b\d{1,3} ?yo\b|\b\d+ day old\b/gi;
const has = (text: string, word: string) =>
  new RegExp(`(?<![\\p{L}\\d])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "iu").test(text);

/** Every fault of `text`: a word of a name still there, or a word of the case that is not. The message leaves the age out by design. */
function faults(text: string, gone: string, keep: string, staff: string[] = []): string[] {
  const words = (s: string) => s.split(" ").filter(Boolean);
  const ageless = words(keep.replace(AGE, ""));
  return Object.entries(readers(text, staff)).flatMap(([reader, left]) => [
    ...words(gone).filter((w) => has(left, w)).map((w) => `${reader} keeps ${w}: ${text} -> ${left}`),
    ...(reader === "message" ? ageless : words(keep)).filter((w) => !has(left, w)).map((w) => `${reader} loses ${w}: ${text} -> ${left}`),
  ]);
}
type Row = [text: string, gone: string, keep: string, staff?: string[]];
const right = (rows: Row[]) => assert.deepEqual(rows.flatMap((r) => faults(...r)), []);
/** Lines in which nothing is anybody's. */
const bare = (text: string) => text.replace(AGE, "").replace(/^[\s/]+/, "").replace(/\s+/g, " ").trim();
const stays = (lines: string[]) =>
  assert.deepEqual(lines.flatMap((t) => Object.entries(readers(t, [])).filter(([reader, left]) => (reader === "message" ? bare(left) !== bare(t) : left !== t)).map(([reader, left]) => `${reader}: ${t} -> ${left}`)), []);
const age = (text: string) => readCapture(text, []).parsed.fields.ageBand;
const label = (text: string, staff: string[] = []) => readCapture(text, staff).rows.map((r) => r.label).join(" // ");
const attending = (text: string, staff = STAFF) => readCapture(text, staff).parsed.plan.attending;
/** Surnames in none of Gas's lists, listed ones, and ones that are words too. */
const NAMES = ["Zebra", "Quintanilla", "Smith", "Osborne", "Fennimore", "Abara"];

test("S-771: a name after the ASA class, the weight or the sex goes, and one glued to the age", () => {
  right([
    ["ASA 2, Smith", "Smith", "ASA 2"],
    ["80 kg, Smith", "Smith", "80 kg"],
    ["male Smith", "Smith", "male"],
    ["62MAli TKA", "Ali", "TKA"],
    ...NAMES.flatMap((n): Row[] => [
      [`ASA 3, ${n}`, n, "ASA 3"],
      [`72 kg, ${n}`, n, "72 kg"],
      [`female ${n}`, n, "female"],
      [`45F${n} lap chole`, n, "lap chole"],
    ]),
  ]);
  assert.equal(age("62MAli TKA"), ADULT);
  assert.equal(age("70FZebra TKA"), "≥65 years");
});
test("S-771: a disease, an airway or a drug in the same place stays", () => {
  stays(["ASA 2, GERD", "80 kg, MP2", "ASA 3, OSA", "ASA 2, Obese", "male, Latex allergy", "ASA 4E, Sepsis", "95 kg, Asthma", "80 kg, Hispanic"]);
});

test("S-817: a relative beside an age does not take the patient's age away", () => {
  for (const kin of ["stepson", "stepmom", "stepfather", "aunt", "nephew", "son", "grandmother", "niece"]) {
    assert.equal(age(`TKA 70yo, ${kin} 40M`), "≥65 years", kin);
    assert.equal(age(`T&A 6yo, ${kin} 44F 89 kg`), "3 to <12 years", kin);
    assert.match(label(`TKA 70yo, ${kin} 40M`), /^TKA/, kin);
    // The app keeps no relative of a patient beside his age.
    for (const [reader, left] of Object.entries(readers(`TKA 70yo, ${kin} 40M`, [])))
      if (reader !== "message") assert.ok(has(left, "70yo"), `${reader} ${kin}: ${left}`);
  }
  // The relative's own name still goes.
  right([["TKA 70yo, stepson Zebra 40M", "Zebra", "TKA 70yo"], ["T&A 6yo, daughter of Mara Quillen", "Mara Quillen", "6yo"]]);
});

test("S-769: a surname that opens a line before an initial, a dash or its operation goes", () => {
  right([
    ["Nguyen Y", "Nguyen", ""],
    ["Quintanilla - lap chole", "Quintanilla", "lap chole"],
    ["Smith TKA", "Smith", "TKA"],
    ...NAMES.flatMap((n): Row[] => [
      [`${n} TKA`, n, "TKA"],
      [`${n} - lap chole`, n, "lap chole"],
      [`${n} T`, n, ""],
      [`${n} J nephrectomy`, n, "nephrectomy"],
    ]),
  ]);
});
test("S-769: a blade, a vitamin, a block or an operation with a surname opens a line and stays", () => {
  stays(["Miller 2", "Vitamin K", "TAP - bilateral", "Factor V", "Hepatitis B", "Whipple", "Nissen - lap", "Ross procedure", "Glenn shunt", "Pringle maneuver", "Neo gtt", "Mac 3", "Hip pinning"]);
});

test("S-779: a cell of a surname and one initial is the patient, and the saved attending beside him stays", () => {
  right([
    ["33F / lindqvist m / ORIF ankle", "lindqvist", "ORIF ankle"],
    ["0800 | TKA | GETA | Hollis J | Walsh", "Hollis", "TKA GETA Walsh", STAFF],
    ["0915 | CABG | GETA | zebra p | Kim", "zebra", "CABG GETA Kim", STAFF],
  ]);
  assert.match(label("33F / lindqvist m / ORIF ankle"), /^[\s/]*ORIF ankle$/);
  for (const n of ["Hollis J", "Fennimore P", "Abara T"]) {
    assert.equal(attending(`0915 | CABG | GETA | ${n} | Walsh`), "Walsh", n);
    assert.equal(attending(`0730 / 44M / cystoscopy / ${n} / GETA / Kim`), "Kim", n);
  }
});
test("S-779: a side in its own cell is no initial", () => {
  stays(["33F / shoulder l / GETA", "33F / hip r / spinal", "40M / ankle L / LMA"]);
  // Two doctors on a line, neither with an initial alone: nobody is given.
  assert.notEqual(attending("0915 | CABG | GETA | Zebra | Walsh"), "Zebra");
});

test("S-780: a surname in small letters after the operation goes, and a whole name in its own cell", () => {
  right([
    ["38F hip pinning tanaka", "tanaka", "hip pinning"],
    ["1300 / xiuying okafor / tka / geta / dr. kim", "xiuying okafor", "tka geta kim", STAFF],
    ["1300 / xiuying okafor / tka / geta / dr. kim", "xiuying okafor", "tka geta kim", ["Kim"]],
    ...["tanaka", "zebrowski", "lindqvist", "quintanilla"].flatMap((n): Row[] => [
      [`71F tka ${n}`, n, "tka"],
      [`hip pinning ${n}`, n, "hip pinning"],
    ]),
  ]);
  assert.equal(label("38F hip pinning tanaka"), "hip pinning");
  assert.equal(attending("1300 / xiuying okafor / tka / geta / dr. kim"), "Kim");
});
test("S-780: a word of the case in the last place stays", () => {
  stays(["45F thyroidectomy goiter", "62M tka revision", "45F lap chole robotic", "71F hip pinning lateral", "5M t&a adenoids", "Bicarb 1 amp OR 2 amps"]);
});

test("S-613: a name in letters that have no capitals goes beside a number, an age or in a name's place", () => {
  right([
    ["김민준 MRN 1234567", "김민준", ""],
    ["555-123-4567 王小明", "王小明", ""],
    ["MRN 1234567 Иван Петров", "Иван Петров", ""],
    ["62M 王小明 TKA", "王小明", "TKA"],
    ["김민준 45F lap chole", "김민준", "lap chole"],
    ["MRN 1234567 محمد", "محمد", ""],
    ["משה 62M TKA", "משה", "TKA"],
    ["สมชาย 62M TKA", "สมชาย", "TKA"],
    ["राम 62M TKA", "राम", "TKA"],
  ]);
});
test("S-613: a saved attending beside a number stays, another doctor's initial does not make him one", () => {
  right([
    ["MRN 1234567 Ada M. Okafor", "", "Ada Okafor", ["Ada M. Okafor"]],
    ["Dr. Penaloza 555-123-4567", "", "Penaloza", ["Joaquín Peñaloza"]],
    ["MRN 1234567 M. Okafor", "Okafor", "", ["Ada M. Okafor"]],
  ]);
  // Reading it again finds nobody new, and "Pt" is still there.
  const once = readCapture("555-123-4567 Cook Pt 66M", []).parsed.clean;
  assert.equal(once, "[CONTACT] [NAME] Pt 66M");
  assert.equal(readCapture(once, []).parsed.clean, once);
});

test("S-426: a common surname that is an operation too is the patient when the line has no other case", () => {
  right([
    ...["Jones", "Lewis", "Hill", "Ward", "Graves", "Austin"].flatMap((n): Row[] => [[`62M ${n} GETA`, n, "62M GETA"], ...(n === "Graves" ? [] : [[`62M GETA for ${n}`, n, "62M GETA"] as Row])]),
    ...["Hand", "Foot", "Post", "Pace", "Block", "Case", "Field"].map((n): Row => [`62F Jane ${n} TKA`, `Jane ${n}`, "62F TKA"]),
    ["62F Peg Quillen TKA", "Peg Quillen", "TKA"],
    ["62M Rod Stone TKA", "Rod Stone", "TKA"],
    ...["DOE", "VOSS", "OSEI", "RAO"].map((n): Row => [`62M ${n} TKA`, n, "62M TKA"]),
    ["62M marsh lap chole", "marsh", "lap chole"],
  ]);
});
test("S-426: it is the operation when the name was found already", () => {
  right([
    ...["Jones", "Hill", "Lewis", "Ray", "Cam"].map((w): Row => [`62M Quillen ${w} GETA`, "Quillen", `${w} GETA`]),
    ...["Colon", "Block", "Hartmann", "Stone", "Burns"].map((w): Row => [`62F Taylor ${w} GETA`, "Taylor", `${w} GETA`]),
    ["62M Jane Quillen Head CT", "Jane Quillen", "Head CT"],
    ["62M Neil Quillen Pace Maker", "Neil Quillen", "Pace Maker"],
    ["Quillen Mri 62M", "Quillen", "Mri 62M"],
  ]);
  // Short forms in capitals before an operation are the case, and so is the operation with its noun.
  stays(["62M ACL TKA", "62M PEG GETA", "62M MAC TKA", "62M Hill repair", "62M Hartmann reversal", "62F hand surgery", "62F Rod removal"]);
});

test("S-427: the operation, the drug or the position beside a name is no part of it", () => {
  right([
    ["Smith Sigmoid 62M", "Smith", "Sigmoid 62M"],
    ["Osborne, Ex Lap", "Osborne", "Ex Lap"],
    ["Toradol, Zebra", "Zebra", "Toradol"],
    ["Prone, Jackson", "Jackson", "Prone"],
    ...NAMES.flatMap((n): Row[] => [[`${n} Colectomy 62M`, n, "Colectomy 62M"], [`${n}, Ex Lap`, n, "Ex Lap"], [`Colectomy ${n} 62M`, n, "Colectomy 62M"]]),
  ]);
  assert.equal(label("Smith Sigmoid 62M"), "Sigmoid");
  assert.equal(label("Osborne, Ex Lap"), "Ex Lap");
  assert.equal(label("Bronch 62M GETA"), "Bronch GETA");
});
test("S-427: words of the case alone are nobody", () => {
  stays(["Bronch 62M GETA", "Propofol, Miller 2", "Sevo, Nitrous", "Prone, Jackson table", "Ivor Lewis Esophagectomy 62M", "VATS Bronchial Blocker 45M", "EX LAP 62M"]);
  assert.deepEqual(nameIn(["Smith", "Sigmoid"]), [0, 1]);
  assert.deepEqual(nameIn(["Ex", "Lap", "Osborne"]), [2, 3]);
  assert.equal(nameIn(["Wheezy"]), null);
});

test("S-460: a name joined to its age, in mixed letters, or before a short form goes", () => {
  right([
    ["FENN-62M-TKA", "FENN", "62M TKA"],
    ["Quillen-62 yo F-lap chole", "Quillen", "lap chole"],
    ["Priya kowalczyk 45F TKA", "Priya kowalczyk", "45F TKA"],
    ["priya Kowalczyk 45F TKA", "Priya kowalczyk", "45F TKA"],
    ["62F Priya kowalczyk TKA", "Priya kowalczyk", "62F TKA"],
    ["owen J Tellez 45M TKA", "owen Tellez", "45M TKA"],
    ["L THA for marsh", "marsh", "THA"],
    ["62M STONE INCARC HERNIA", "STONE", "INCARC HERNIA"],
    ["62M STONE Rpt C/S", "STONE", "Rpt C/S"],
    ["62M STONE Abd washout", "STONE", "Abd washout"],
    ["OR 10 0730 45 yo M Smith", "Smith", "45 yo M"],
  ]);
  assert.equal(age("FENN-62M-TKA"), ADULT);
  assert.equal(age("OR 10 0730 45 yo M Smith"), ADULT);
  assert.equal(label("FENN-62M-TKA"), "TKA");
});
test("S-460: an attending of two words is given whole, and what the patient did is no name", () => {
  for (const who of ["de la Peña", "van Dijk", "O'Rourke"]) assert.equal(attending(`TKA 45F attending ${who}`, [who]), who);
  assert.equal(attending("TKA 45F Dr. O’Rourke", ["O'Rourke"]), "O'Rourke");
  right([["pt declined regional", "", "pt declined regional"], ["0730 | GETA RIJ CVL 41 F | CABG", "", "GETA RIJ CVL 41 F CABG"]]);
});

test("S-709: how the patient is stays, and stays out of the names", () => {
  const signs = ["afebrile", "febrile", "aphasic", "delirious", "hoarse", "messy", "pancytopenic", "parkinsonian", "shortstay", "tricky", "vaper", "veneers", "contactlenses", "hearingaids", "squeezable", "sleepy", "tearful", "bearded", "ticklish", "vegan"];
  stays(signs.map((w) => `lap chole ${w} 45f`));
  for (const w of signs) assert.equal(age(`lap chole ${w} 45f`), ADULT, w);
  // Before an age and with a capital, where the shape rules read "Smith 45F".
  stays(["Wheezy", "Blind", "Deaf", "Sleepy", "Hoarse"].map((w) => `${w} 45F GETA`));
  stays(["Norwood 5 day old GETA", "long arm cast 6M"]);
  right([["Lapchole Lee 45F GETA", "Lee", "Lapchole 45F GETA"]]);
  // A temperature is still no age.
  assert.equal(age("febrile 101f lap chole"), undefined);
});

/** Surnames that Gas knows as a word: of its lists, of a setup's title, of every day. */
const WORD_NAMES = ["Bland", "Dye", "Meek", "Sheehan", "Beckwith", "Osler", "Penrose", "Kind", "Tuohy", "Cormack"];
test("S-427: a surname that Gas knows as a word goes with the first name beside it, and alone in a name's place", () => {
  right([
    ...WORD_NAMES.flatMap((n): Row[] => [
      [`Mary ${n} 62F TKA`, `Mary ${n}`, "62F TKA"],
      [`${n}, Mary 62F TKA`, `Mary ${n}`, "62F TKA"],
      [`Mary J. ${n} 62F TKA`, `Mary ${n}`, "62F TKA"],
      [`${n}, 45F, TKA`, n, "45F TKA"],
      [`${n} 62M TKA`, n, "62M TKA"],
      [`${n} is a 62 yo M for TKA`, n, "TKA"],
      [`Spoke with ${n}`, n, "Spoke with"],
      [`wife Mary ${n} at bedside`, `Mary ${n}`, "wife at bedside"],
    ]),
    ["OR 3 | 0730 | Sheehan, Mary | 62F | TKA", "Sheehan Mary", "62F TKA"],
    ["Dye (DOB 3/4/71) TKA", "Dye", "TKA"],
    ["45F TKA consent per Father Ng", "Ng", "45F TKA consent per Father"],
    ["girlfriend Le 63yo had MH", "Le", "girlfriend had MH"],
    ["TKA discussed with Ng", "Ng", "TKA discussed with"],
    ["Le is a 45 yo F for TKA", "Le", "for TKA"],
  ]);
  // The copy on the server reads with the de-identifier alone.
  for (const n of WORD_NAMES)
    for (const t of [`Mary ${n} 62F TKA`, `${n}, 62M TKA`, `Spoke with ${n}`]) assert.ok(!has(deidentify(t).clean, n), t);
});

test("S-817: a relative's name goes, and an age over 89 beside one is covered", () => {
  right(["Niece", "Nephew", "Aunt", "Uncle", "Cousin", "Sibling"].flatMap((k): Row[] => [[`${k} Smith will drive home. 82F TKA`, "Smith", "will drive home. 82F TKA"], [`${k} Holloway will drive home. 82F TKA`, "Holloway", "TKA"]]));
  assert.equal(age("TKA 70yo, stepson Darnell 40M"), "≥65 years");
  for (const t of ["TKA 91yr stepdaughter Maria", "TKA 91 yr stepdaughter is here", "TKA 91yr, stepson Maria"]) {
    for (const [reader, left] of Object.entries(readers(t, []))) assert.ok(!/91/.test(left), `${reader}: ${left}`);
    assert.equal(age(t), "≥65 years", t);
  }
});

test("S-771: a weight in pounds tells a name as one in kilograms does; a disease, a drug or a device there stays", () => {
  right([
    ...["Smith", "Zebra", "Ng", "White", "Young", "West"].flatMap((n): Row[] => [[`180 lbs, ${n}, lap chole`, n, "180 lbs lap chole"], [`ASA 2, ${n}`, n, "ASA 2"], [`80 kg, ${n}`, n, "80 kg"]]),
    ["ASA 2, johnson", "johnson", "ASA 2"],
  ]);
  stays([
    "80 kg Nardil", "ASA 3 Januvia", "80 kg Tresiba", "ASA 2 Dupixent", "ASA 3 Swan", "80 kg Swan", "TAVR, 80 kg, Swan", "ASA 3 Pompe", "ASA 3 Fabry",
    "ASA 3 Noonan", "ASA 3 Turner", "80 kg Parker tube", "80 kg Rose allergy", "ASA 3, Narcolepsy", "ASA 3, Anasarca", "ASA 3, Tremulous",
    "ASA 2, Lupron", "Breastfeeding, lap appy", "Lactating, port placement", "MRI brain / Blake drain", "ASA 2, young", "ASA 2, long NPO",
  ]);
});

test("S-780: a common surname after the case goes in any letters, one that is a word with its capital", () => {
  right([
    ...["Johnson", "Jones", "Anderson", "Lewis", "Allen", "Edwards", "Collins", "Bailey", "Kelly", "Brooks", "Dunn", "Wu"].flatMap((n): Row[] => [
      [`lap chole ${n}`, n, "lap chole"], [`lap chole ${n.toLowerCase()}`, n, "lap chole"], [`${n.toLowerCase()} tka`, n, "tka"],
    ]),
    ...["White", "Young", "Hill", "Ward", "Walker", "Hunt", "Li", "Ng"].map((n): Row => [`lap chole ${n}`, n, "lap chole"]),
    ["1300 / xiuying johnson / tka / geta / dr. kim", "xiuying johnson", "tka geta kim", STAFF],
    ["52M craniotomy for tumor Hill, Beatrice MAC", "Hill Beatrice", "52M craniotomy for tumor MAC"],
    ["1300  83M  shoulder arthroscopy  JONES, MARCUS  MAC", "JONES MARCUS", "83M shoulder arthroscopy MAC"],
  ]);
  stays(["Long lap chole", "cards c/s", "Rosa TKA", "Cori TKA", "33F / pinky l / ORIF", "33F / vit k / CABG", "33F / childs b / TIPS", "cabg onpump", "cabg offpump", "cabg flolan", "lap chole short stay", "TKA, Black female", "45M ACDF, short neck"]);
  for (const t of ["tka / staffing okafor", "tka / staffed okafor"]) assert.equal(attending(t), "Okafor", t);
});
test("S-661, S-780: a surname after a mark goes when an anesthetic stands before the mark", () => {
  right(
    ["Zebra", "Smith", "Kim", "Patel", "zebra", "ZEBRA"].flatMap((n): Row[] => [
      [`52F lap chole GETA, ${n}`, n, "52F lap chole GETA"],
      [`52F TKA spinal, ${n}`, n, "52F TKA spinal"],
      [`52F lap chole LMA, ${n}`, n, "52F lap chole LMA"],
      [`0730 52F lap chole GETA, ${n}`, n, "52F lap chole GETA"],
      [`52F lap chole GETA. ${n}`, n, "52F lap chole"],
      [`52F lap chole GETA; ${n}`, n, "52F lap chole GETA"],
    ]),
  );
});

test("S-426: under an epidural, a spinal or a CSE two surnames are one person; read again, the operation stays", () => {
  right([
    ["31F Taylor Hill epidural", "Taylor Hill", "31F epidural"],
    ["31F Taylor Jones epidural", "Taylor Jones", "31F epidural"],
    ["31F Campbell Burns epidural", "Campbell Burns", "31F epidural"],
    ["31F Quillen Jones CSE", "Quillen Jones", "31F CSE"],
    ["62F Taylor Jones spinal", "Taylor Jones", "62F spinal"],
    ["62M Parker Lewis GETA", "Parker Lewis", "62M GETA"],
    ["62F Campbell Jones MAC", "Campbell Jones", "62F MAC"],
    ["62M [NAME] Jones GETA", "", "62M Jones GETA"],
  ]);
  for (const w of ["Jones", "Hill", "Lewis"]) assert.equal(label(`62M Quillen ${w} GETA`), `${w} GETA`);
  // Graves with any word more is the disease, and Austin after a side the bunion.
  stays(["62F Graves storm GETA", "62F Graves orbitopathy GETA", "62F Graves on methimazole GETA", "62F Graves on PTU GETA", "62F GETA for Graves", "ASA 2, Graves, HTN", "62F L Austin MAC"]);
});
test("S-426: short forms of a disease or a plan in capitals before the operation stay", () => {
  stays(
    ["LEMS", "IDDM", "IRDM", "CIDP", "POTS", "MDRO", "CRE", "CDIF", "CDI", "AFB", "PAF", "SCID", "AIHA", "ANCA", "UIP", "ICM", "CLI", "CLTI", "ALI", "FAP", "SAB", "MAB", "AUB", "DUB", "IDA", "OUD", "AUD", "ACEI", "ARNI", "AFOI", "MASH", "SDA", "VIP"].map(
      (w) => `62M ${w} TKA`,
    ),
  );
  stays(["SAB for TKA"]);
});

test("S-460: a surname joined to its age goes also when it is a word; a tube's French size is no age", () => {
  right(["KIM", "LEE", "FOX", "COX", "LI", "WU", "NG", "PARK", "WOOD", "STONE", "WEST", "DAY", "CROSS", "SHARP", "PAGE", "STRONG", "BOND", "DYE", "BLAND"].map((n): Row => [`${n}-62M-TKA`, n, "62M TKA"]));
  stays(["Cordis-9F-RIJ", "TKA RIJ 9FCordis", "TAVR 14FSheath", "CABG 28FChest tube", "Foley-16F-coude"]);
  for (const t of ["45F DLT-37F-left", "62M TKA Cordis-9F-RIJ", "62M chest tube-28F-left", "45F lap chole 14FNgt"]) assert.equal(age(t), ADULT, t);
  assert.equal(age("18FCoude TURP 71M"), "≥65 years");
});

test("S-613: a saved attending in letters without capitals stays in every place", () => {
  right([
    ["TKA | 45F | 김민준", "", "TKA 45F 김민준", ["김민준"]],
    ["62M 王小明 TKA", "", "62M 王小明 TKA", ["王小明"]],
    ["TKA 62M 王医生", "", "TKA 62M 王医生", ["王医生"]],
  ]);
});

test("K1: the second reading of a cleaned line finds nobody", () => {
  for (const text of ["ASA 2, Smith", "62MAli TKA", "Smith TKA", "62M Jones GETA", "62M Quillen Jones GETA", "31F Taylor Hill epidural", "KIM-62M-TKA", "Osborne, Ex Lap", "FENN-62M-TKA", "33F / lindqvist m / ORIF ankle", "김민준 45F lap chole"])
    for (const [reader, left] of Object.entries(readers(text, []))) {
      assert.deepEqual(findIdentifiers(left, []), [], `${reader}: ${left}`);
      assert.equal(readers(left, [])[reader], left, reader);
    }
});

test("K1: the new rules read a long text in a moment", () => {
  for (const run of [" ".repeat(2000), "Zebra T ".repeat(300), "王".repeat(3000), "ASA 2, ".repeat(400)]) {
    const start = performance.now();
    findIdentifiers(`62M ${run} TKA`, []);
    // Under 20 ms each when measured; the limit leaves room for a busy machine.
    assert.ok(performance.now() - start < 1500, `${run.slice(0, 8)}: ${Math.round(performance.now() - start)} ms`);
  }
});

/** Surnames of every kind: common ones in and out of the lists of operations, short ones, and ones that are words. */
const COMMON = ["Smith", "Jones", "Johnson", "Lewis", "Diaz", "Pham", "Ramirez", "Gupta", "Kaur", "Bell", "Cook", "Ford", "Moore", "Abernathy", "Quillen"];

test("S-771: a name with a middle initial after a label goes whole, by its place in the line", () => {
  right([
    ["Patient: John K Kaur, TKA", "John K Kaur", "TKA"],
    ["Patient: Anna R Gupta for lap chole tomorrow", "Anna R Gupta", "for lap chole tomorrow"],
    ["Patient: John K Kaur, 14 mo, T&A", "John K Kaur", "T&A"],
    ["Patient: John K Kaur, age 62, TKA", "John K Kaur", "TKA"],
    ["Patient: John K Kaur, 62/M, TKA", "John K Kaur", "TKA"],
    ["Patient: John K Kaur, 62M, TKA", "John K Kaur", "62M TKA"],
    ["Patient: Rice, G, 23F", "Rice G", "23F"],
    ...COMMON.flatMap((n): Row[] => [[`Patient: F M ${n}, TKA`, n, "TKA"], [`Patient: Mary K. ${n}, TKA`, `Mary ${n}`, "TKA"], [`Patient: John K ${n}\nTKA`, `John ${n}`, "TKA"]]),
  ]);
});

test("S-779: a surname and one initial in a cell go from the form, the notes and the message too", () => {
  right([
    ...COMMON.flatMap((n): Row[] => [
      [`TKA | GETA | ${n.toUpperCase()} J | 45F`, n, "TKA GETA 45F"],
      [`TKA | GETA | ${n.toLowerCase()} j | 45F`, n, "TKA GETA 45F"],
      [`TKA | GETA | ${n} A | 45F`, n, "TKA GETA 45F"],
      [`0730 | ${n.toUpperCase()} J | 45F | TKA | GETA`, n, "0730 45F TKA GETA"],
      [`33F / ${n.toLowerCase()} m / ORIF ankle`, n, "33F ORIF ankle"],
    ]),
    ["TKA | GETA | PHAM T | 45F | Kim", "PHAM", "TKA GETA 45F Kim", STAFF],
  ]);
  assert.equal(attending("TKA | GETA | PHAM T | 45F | Kim"), "Kim");
});

test("S-771: a surname opens the line before a disease and the operation", () => {
  right(
    [...COMMON, "Glass", "Long", "Stone", "Keller"].flatMap((n): Row[] => [
      [`${n.toUpperCase()} IDDM TKA`, n, "IDDM TKA"],
      [`${n} POTS lap chole`, n, "POTS lap chole"],
      [`${n} OCD LADA lap chole`, n, "OCD LADA lap chole"],
    ]),
  );
  right([["Ramirez Sarcoid EBUS", "Ramirez", "Sarcoid EBUS"]]);
  stays(["Bad IBS lap chole", "HIGH RSI LAP CHOLE", "Severe AKI TKA"]);
});

test("S-427: a diagnosis, an operation, a part of the body or a device right before the age is the case in every reader", () => {
  const words =
    "Cleft Lip;Asthma;Myasthenia;Down Syndrome;Seizures;Sleep Apnea;Full Stomach;Cea;Tubes;Sleeve;Sling;Maze;Trigger;Disc;Laser;Skin;Cancer;Lump;Wire;Watchman;Lapidus;" +
    "Access;Finger;Toe;Thumb;Arm;Leg;Limb;Rib;Scalp;Skull;Cleft;Tap;Twins;Wedge;Lift;Buckle;Packing;Pressure;Swallow;Tube;Seeds;Coil;Spacer;Leech;Hives;Wart;Binder;" +
    "Bartholin;Billroth;Husband;Boy;Woman;First;Next;Goiter;Hemothorax;Neobladder;Pheo;Impingement;Diastematomyelia;Translabyrinthine;Latarjet;Kocher-Langenbeck;Ilizarov;" +
    "Tongue;Blade;Kidney Stone;Bone Tumor Excision;Simple Cystectomy;Pelvic Ex-fix;PCNL Child;Brooks Fusion;Swanson Implant";
  const lost = words.split(";").flatMap((w) => [`${w} 62M GETA`, `${w} 9F TKA`].flatMap((t) => faults(t, "", w)));
  assert.deepEqual(lost, []);
  assert.equal(label("Tubes 2M mask"), "Tubes mask");
});

test("S-427, S-709: the case is cut from both ends of a name, and two words of the case are nobody", () => {
  right([
    ["Liver Txp (Tyrone Howell, 58F)", "Tyrone Howell", "Liver Txp 58F"],
    ["spinal + ACB Sims, Maria 64F", "Sims Maria", "spinal ACB 64F"],
    ["TKA ACB Sims, Maria 64F", "Sims Maria", "TKA ACB 64F"],
    ["Vats Wedge 53F Reyes", "Reyes", "Vats Wedge 53F"],
    ["11kg, Robert Bauer, Ect", "Robert Bauer", "11kg Ect"],
  ]);
  // After the case and right before the age such a word is the patient; opening the line it is the case.
  right([["Lap chole Brace 45F GETA", "Brace", "Lap chole 45F GETA"]]);
  stays(["Brace 45F GETA", "VATS Wedge 60M"]);
  stays(["Adductor Canal, Remi", "Adductor Canal, Spinal", "Fem-Sci, Ancef 2 g", "Scop Patch, Prone", "Esmolol, Tap Block", "Tee,No nsaids", "TIVA with Remi", "TKA Remi 45F"]);
});

test("S-427: a first name or a surname that is a drug too, or sounds like one, is a name beside another name", () => {
  right([
    ["Remi Quillen 45F TKA", "Remi Quillen", "45F TKA"],
    ["Spoke with daughter Remi", "Remi", "Spoke with daughter"],
    ["daughter Allegra at bedside", "Allegra", "daughter at bedside"],
    ["son Neo at bedside", "Neo", "son at bedside"],
    ["Allegra 45F TKA", "Allegra", "45F TKA"],
    ["Arni 45M TKA", "Arni", "45M TKA"],
    ["Neo Quillen 6M T&A", "Neo Quillen", "6M T&A"],
    ["Gad Levy 62M TKA", "Gad Levy", "62M TKA"],
    ["Lauria, Mary 62F TKA", "Lauria Mary", "62F TKA"],
    ["Renaldo Quillen 45M TKA", "Renaldo Quillen", "45M TKA"],
    ...["Caine", "McCaine", "Lauria", "Luria", "Dauria", "Renaldi"].map((n): Row => [`Michael ${n} 62M TKA`, `Michael ${n}`, "62M TKA"]),
    ...["Euphemia", "Indiana", "Jeremias", "Noemia", "Artemia", "Lyrica", "Humira", "Lada", "Salvator", "Angiolino"].map((n): Row => [`${n} Quillen 62F TKA`, `${n} Quillen`, "62F TKA"]),
  ]);
});

test("S-771: a name in capitals or small letters glued to the age goes, and a unit, a scan or a catheter stays", () => {
  right(COMMON.flatMap((n): Row[] => [[`62M${n.toUpperCase()} TKA`, n, "TKA"], [`45F${n.toLowerCase()} lap chole`, n, "lap chole"]]));
  assert.equal(age("62MSMITH TKA"), ADULT);
  stays(["62MRI TKA", "45FNB TKA", "CABG 10FJackson drain", "TURP 24FCouncil", "ECMO 25FMulti", "TURP 71M 18FRobinson"]);
  assert.equal(age("TURP 71M 18FRobinson"), "≥65 years");
  for (const t of ["62M TURP 22FThree way", "62M TAVR 14FEsheath"]) assert.equal(age(t), ADULT, t);
  for (const t of ["CABG 10FJackson drain", "TURP 24FCouncil", "ECMO 25FMulti"]) assert.equal(age(t), undefined, t);
});

test("S-780, S-769: with no age on the line a surname in its own part goes", () => {
  right(
    [...COMMON, "Zebra"].flatMap((n): Row[] => [
      [`TKA, ${n}`, n, "TKA"],
      [`TKA; ${n}`, n, "TKA"],
      [`TKA - ${n}`, n, "TKA"],
      [`lap chole MAC, ${n}`, n, "lap chole MAC"],
      [`TKA / ${n} / GETA`, n, "TKA GETA"],
      [`${n} / TKA / GETA`, n, "TKA GETA"],
      [`0730 / ${n} / TKA / GETA`, n, "0730 TKA GETA"],
    ]),
  );
  stays(["Patient was anxious. Second IV in the left hand. Swan - RIJ", "TKA, spinal", "lap chole / GETA"]);
});

test("S-460: a surname joined to an age of 40 or less goes, and a tube with a size stays", () => {
  right(
    ["Fenn", "Tellez", "Smith", "Johnson", "O'Brien", "Ross"].flatMap((n): Row[] => [
      [`${n.toUpperCase()}-38F-TKA`, n, "TKA"],
      [`${n}-29F-lap chole`, n, "lap chole"],
      [`${n.toUpperCase()}-8F-T&A`, n, "T&A"],
      [`${n.toUpperCase()}-62M-TKA`, n, "TKA"],
    ]),
  );
  assert.equal(age("FENN-38F-TKA"), ADULT);
  assert.equal(age("JOHNSON-8F-T&A"), "3 to <12 years");
  assert.equal(label("ROSS-62M-TKA"), "TKA");
  stays(["Cordis-9F-RIJ", "DLT-37F-left"]);
});

test("S-426, S-460: a common surname after the age, or after a listed first name, goes in any letters", () => {
  right([
    ...["Johnson", "Jones", "Lewis", "Allen", "Edwards", "Kelly", "Brooks", "Graham", "Marshall", "Anderson"].map((n): Row => [`62M ${n.toLowerCase()} lap chole`, n, "62M lap chole"]),
    ...["XU", "DUNN", "WU", "LI", "NG", "MA", "YU", "HUNT", "DAY", "PARK"].map((n): Row => [`62M ${n} TKA`, n, "62M TKA"]),
    ["62F lewis m TKA", "lewis m", "62F TKA"],
    ["62M Ng GETA", "Ng", "62M GETA"],
    ["31F Le epidural", "Le", "31F epidural"],
    ["31F Pena epidural", "Pena", "31F epidural"],
    ["62M Crawford GETA", "Crawford", "62M GETA"],
    ...["fowler", "wu", "young", "pratt", "mccoy", "washington", "walker", "ward", "white", "li", "ng", "xu"].map((n): Row => [`Mary ${n} 62F TKA`, `Mary ${n}`, "62F TKA"]),
  ]);
});

test("S-780: what a doctor is called by the staff is not a patient's first name", () => {
  for (const w of ["chief", "boss", "paired", "oncall", "teacher", "faculty", "doc", "prof", "mda"]) {
    assert.equal(attending(`tka / ${w} okafor`), "Okafor", w);
    assert.equal(readCapture(`tka / ${w} okafor`, STAFF).parsed.clean, `tka / ${w} okafor`);
  }
  assert.equal(attending("TKA | GETA | MDA Okafor"), "Okafor");
  assert.equal(attending("tka / xiuying okafor"), undefined);
});

test("S-771: a disease, a drug or a device after the ASA class or the weight stays", () => {
  stays([
    ...["Becker", "McArdle", "Steinert", "Rett", "Angelman", "Dravet", "Kabuki", "Bartter", "Gitelman", "Fahr", "Kennedy", "Lewy body", "Sturge Weber", "Black lung"].map((w) => `ASA 3, ${w}`),
    "ASA 3 Antabuse", "ASA 3 Chantix", "ASA 3 Zyban", "80 kg Hall airway", "ASA 2 Allen arm board", "70 kg Glide 3",
  ]);
});

test("S-460: a record number before a sex is no time and age, and a time before an age is no record number", () => {
  for (const t of ["1042 381 M TKA", "TKA 12 1042 381 F"]) assert.deepEqual(faults(t, "1042 381", "TKA"), []);
  assert.equal(age("0730 62 M TKA"), ADULT);
});
