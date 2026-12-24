/**
 * S-670 and the rows on names read beside it. Every person is invented. The 178 lines of the fixture were written with their
 * expected answers before the change; on the code before it 28 gave a wrong attending, 25 kept a part of a patient's name
 * and 10 lost a word of the case.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { ageBandFromMonths } from "../content/acgme/migrate";
import { boardAge, parseBoardLine } from "../content/acgme/board";
import { mayReuse, notKept } from "../content/acgme/listCells";
import { findAttending, parsePlanText } from "../content/acgme/parsePlan";
import { plannedForLog, usualAttending } from "../content/acgme/planToCase";
import { cleanPrivateFields } from "../content/acgme/quickLog";
import { matchAttending } from "../content/schedule";
import { readCapture } from "../features/capture/readCapture";
import { deidentify } from "../utils/deidentify";
import type { AcgmeCase } from "../content/acgme/caseModel";

type Line = { text: string; attending: string | null; gone: string[]; stay: string[] };
const set: { staff: string[]; lines: Line[]; second: Line[] } = JSON.parse(readFileSync(join(__dirname, "fixtures", "names-s670.json"), "utf8"));
const has = (text: string, word: string) =>
  new RegExp(`(?<![\\p{L}\\d])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d])`, "iu").test(text);
/** What Gas keeps of a line: the board's label, the kept note, the rows and the attending of both readers. */
function kept(text: string, staff: string[]) {
  const board = text.includes("\n") ? undefined : parseBoardLine(text, staff);
  const read = readCapture(text, staff);
  return {
    label: board?.label,
    note: read.parsed.clean,
    rows: read.rows.map((r) => r.label).join(" | "),
    attendings: [board?.attending, read.parsed.plan.attending, ...read.rows.map((r) => r.attending)].filter(Boolean),
  };
}
const all = (text: string, staff: string[] = []) => {
  const { label, note, rows } = kept(text, staff);
  return [label, note, rows, parsePlanText(text, staff).clean, deidentify(text, staff).clean].filter((x) => x !== undefined).join(" || ");
};
/** Nothing of the name is left anywhere, and the other words are all there. */
const gone = (text: string, name: string[], stay: string[] = [], staff: string[] = []) => {
  const { label, note, rows } = kept(text, staff);
  for (const w of name) assert.ok(![label ?? "", note, rows].some((x) => has(x, w)), `${w} stays: ${text} -> ${label} || ${note}`);
  for (const w of stay) assert.ok(has(note, w) && (label === undefined || has(label, w)), `${w} is lost: ${text} -> ${label} || ${note}`);
};

function score(lines: Line[]) {
  const wrong: string[] = [];
  const leaks: string[] = [];
  const lost: string[] = [];
  for (const { text, attending, gone: names, stay } of lines) {
    const k = kept(text, set.staff);
    const saved = k.attendings.filter((a) => set.staff.includes(a!));
    if (attending && set.staff.includes(attending) ? !saved.includes(attending) || saved.some((a) => a !== attending) : saved.length) wrong.push(text);
    // The note keeps the attending's own surname, which a patient beside him may have too.
    const his = (n: string) => n.toLowerCase() === attending?.toLowerCase();
    if (names.some((n) => has(`${k.label} | ${k.rows}`, n) || (has(k.note, n) && !his(n)))) leaks.push(text);
    if (stay.some((w) => !has(k.note, w))) lost.push(text);
  }
  return { wrong, leaks, lost };
}

test("S-670: 178 lines written before the change: no patient is the attending, no patient's name stays, and the case keeps its words", () => {
  assert.equal(set.lines.length, 178);
  const { wrong, leaks, lost } = score(set.lines);
  assert.deepEqual([wrong, leaks], [[], []]);
  // Both were lost before too: an operation named after someone, and three plain words, that open a line right before an age.
  assert.deepEqual(lost, ["Norwood 5 day old GETA", "long arm cast 6M"]);
});

test("S-670: a second set of 58, written after the change: the old code had 8 attendings wrong and 2 names left, the first run of the new one 4 and none", () => {
  assert.equal(set.second.length, 58);
  // Left: a titled saved name right before the age, which may be the attending's or the patient's.
  assert.deepEqual(score(set.second), { wrong: ["Dr. Quill 55F lap chole"], leaks: [], lost: [] });
});

test("S-670: the cell or the heading says who the attending is, else the only one who can be; two who could be are asked", () => {
  const S = ["Lee", "Marsh"];
  for (const [text, name] of [
    ["63M | TKA | GETA | MARSH, HELEN", "Marsh"],
    ["63M | TKA | GETA | Staff: Novak | LEE, ROBERT", undefined],
    ["63M | TKA | GETA | Novak, M.D. | LEE, ROBERT", undefined],
    ["63M | TKA | GETA | guardian LEE, SUSAN | MARSH", "Marsh"],
    ["63M | TKA | GETA | Emergency contact | LEE, SUSAN", undefined],
    ["LEE, ROBERT / 63M / TKA / MARSH, HELEN", "Marsh"],
    ["MRN 1234567\tLEE, ROBERT\tTKA\tGETA", undefined],
    ["Time | Age | Case | Type | Patient\n0730 | 63M | TKA | GETA | LEE, ROBERT", undefined],
    ["63M | TKA | GETA | MARSH, HELEN | LEE, ROBERT", undefined],
  ] as const)
    assert.deepEqual([...new Set(kept(text, S).attendings.filter((a) => S.includes(a!)))], name ? [name] : [], text);
  // Finding 12: the first name beside the attending's surname goes from the label and the note.
  gone("63M TKA GETA attending: Marsh, Helen", ["Helen"], ["TKA", "GETA"], S);
  assert.match(kept("63M TKA GETA attending: Marsh, Helen", S).note, /attending: Marsh/);
  // Finding 2.
  for (const t of ["preemie, mom 31F, PDA ligation", "newborn, mom 28F, TEF repair"]) assert.doesNotMatch(all(t), /\[NAME\]/, t);
});

test("S-661 close test: a surname before the age, after a diagnosis or at a title's end goes, and the case stays", () => {
  for (const [text, name, stay] of [
    ["0730 lap chole pemberton 45F", ["pemberton"], ["lap", "chole"]],
    ["lap chole ormond 45-year-old f", ["ormond"], ["lap", "chole"]],
    ["lap chole ormond age 45", ["ormond"], ["lap", "chole"]],
    ["lap chole ormond j 45f", ["ormond", "j"], ["lap", "chole"]],
    ["lap chole ormond f 45", ["ormond"], ["lap", "chole"]],
    ["SMALL BOWEL OBSTRUCTION WALKER 77F", ["WALKER"], ["SMALL", "BOWEL", "OBSTRUCTION"]],
    ["ACUTE CHOLECYSTITIS HUNTER 52F", ["HUNTER"], ["ACUTE", "CHOLECYSTITIS"]],
    ["62M lap chole ormond", ["ormond"], ["lap", "chole"]],
    ["Lap chole jane Whitcombe 45F", ["jane", "Whitcombe"], ["Lap", "chole"]],
  ] as [string, string[], string[]][])
    gone(text, name, stay);
  for (const [text, stay] of [
    ["kidney stone 51m", ["kidney", "stone"]],
    ["SMALL BOWEL OBSTRUCTION 77F", ["SMALL", "BOWEL", "OBSTRUCTION"]],
    ["62M lap chole hip pain", ["lap", "chole", "hip", "pain"]],
    ["45F thyroidectomy goiter hoarse", ["thyroidectomy", "goiter", "hoarse"]],
  ] as [string, string[]][])
    gone(text, [], stay);
});

test("S-664 close test: a whole name in a typed note gives [NAME], and an eponym or a word of the plan stays", () => {
  for (const [text, staff, clean] of [
    ["Maria Gomez for TKA, GETA", [], "[NAME] for TKA, GETA"],
    ["TKA for Mei-Ling Chen", [], "TKA for [NAME]"],
    ["TKA for Seung-Ho Bae", [], "TKA for [NAME]"],
    ["TKA for Omar El-Sayed", [], "TKA for [NAME]"],
    ["LEE, BRUCE / TKA / GETA", ["Lee"], "[NAME] / TKA / GETA"],
    ["LEE, MIN-JUN / TONSILLECTOMY", ["Lee"], "[NAME] / TONSILLECTOMY"],
    ["Patient Okafor, Will for TKA", [], "[NAME] for TKA"],
    ["for Marie-Strumpell spine", [], "for Marie-Strumpell spine"],
    ["LEE, GRAHAM PATCH / GETA", ["Lee"], "LEE, GRAHAM PATCH / GETA"],
    ["LEE, RUSSELL TRACTION GETA", ["Lee"], "LEE, RUSSELL TRACTION GETA"],
    ["patient Okafor, will need GETA", [], "[NAME], will need GETA"],
    ["Mason Likar leads", [], "Mason Likar leads"],
    ["hx of Christian Weber disease", [], "hx of Christian Weber disease"],
    ["relief for David Lee", ["Lee"], "relief for David Lee"],
  ] as [string, string[], string][])
    assert.equal(parsePlanText(text, staff).clean, clean, text);
  assert.equal(findAttending("[NAME] / TONSILLECTOMY", ["Lee"]), undefined);
  assert.equal(cleanPrivateFields({ note: "LEE, BRUCE / TKA / GETA" } as AcgmeCase, ["Lee"]).case.note, "[NAME] / TKA / GETA");
  for (const text of ["LEE, RUSSELL TRACTION GETA", "MARSH, MITCHELL OSTEOTOMY"]) assert.equal(parseBoardLine(text, ["Lee", "Marsh"])?.attending, text.startsWith("LEE") ? "Lee" : "Marsh", text);
  assert.match(kept("relief for David Lee, TKA", ["Lee"]).note, /David Lee/);
});

test("S-637 close test: a patient beside a room or after the attending in a list's cell comes in empty and owed", () => {
  for (const c of ["Main OR Kowalczyk", "Main OR J Kowalczyk", "MGH J Whitlock", "PACU Austin Hill"]) assert.deepEqual(notKept("site", c), [{ type: "NAME" }], c);
  for (const c of ["Tower B Harkness", "UNC Chapel Hill", "Main OR East", "PACU overflow", "Cath lab", "Lincoln Park"]) assert.deepEqual(notKept("site", c), [], c);
  for (const c of ["Okafor doing Maria Gomez", "Okafor (Maria Gomez)", "BB Tran"]) assert.deepEqual(notKept("attending", c), [{ type: "NAME" }], c);
  for (const c of ["Okafor with Lee", "Okafor on call", "Okafor with Maria Lee", "Okafor (resident Maria Lee)", "Okafor relieved by Maria Lee", "Dr. BB King"]) assert.deepEqual(notKept("attending", c), [], c);
});

test("S-662 close test: beside a parent's age the baby's own is the case's", () => {
  const band = (t: string) => parseBoardLine(t, [])?.ageBand;
  for (const t of ["2 mo old, mom 28F, pyloric stenosis RSI", "mom 28F, 2 mo old pyloric stenosis RSI", "6 wk old, dad 34M, pyloromyotomy"]) assert.equal(band(t), "<3 months", t);
  assert.equal(band("28F 8 months pregnant ORIF ankle spinal"), "12 to <65 years");
  assert.equal(band("mother 31F, epidural"), ageBandFromMonths(31 * 12));
  assert.equal(boardAge("45-year-old f")?.months, 45 * 12);
});

const CTX = { today: "2026-12-01", yearInProgram: 1 as const, site: "Main OR", attending: "Usual" };
const planned = (text: string, staff: string[]) => plannedForLog(readCapture(text, staff).parsed, {}, CTX, "2026-12-01", new Set()).draft.attending;
test("S-479, S-480 close test: a titled surname is the one saved name it fits; two, or none, are asked and never the usual one", () => {
  const typed = "62M lap chole GETA asa 2 with Dr. Okafor";
  assert.equal(planned(typed, ["Ada Okafor"]), "Ada Okafor");
  assert.equal(planned(typed, ["Okafor, Ada"]), "Okafor, Ada");
  assert.equal(planned(typed, ["Ada Okafor", "Ben Okafor"]), "");
  assert.equal(planned(typed, ["Lee"]), "");
  assert.equal(planned("62M lap chole GETA asa 2", ["Lee"]), "Usual");
  assert.equal(planned("62M lap chole GETA asa 2 with Dr. Jose", ["José"]), "José");
  assert.equal(planned("62M lap chole GETA asa 2 with Dr. Munoz", ["Muñoz"]), "Muñoz");
  assert.equal(planned("62M lap chole GETA asa 2 with Dr. Meller", ["Müller"]), "", "not every accent is an e");
  assert.equal(parseBoardLine(typed, ["Ada Okafor", "Ben Okafor"])?.attending, "Okafor", "the board keeps the surname as typed");
});

test("S-632 close test: a calendar's title gives the one logged name it fits, accents aside", () => {
  assert.equal(matchAttending("OR 3 Dr. Lee Park", ["Lee"]), undefined);
  assert.equal(matchAttending("OR 3 Dr. Lee cardiac", ["Lee"]), "Lee");
  assert.equal(matchAttending("OR 3 Dr. Munoz", ["Muñoz"]), "Muñoz");
  assert.equal(matchAttending("OR 3 Dr. Stone", ["Mark Stone"]), "Mark Stone");
  assert.equal(matchAttending("OR 3 Dr. Stone", ["Mark Stone", "Ann Stone"]), undefined);
  assert.equal(matchAttending("Stone clinic", ["Mark Stone"]), undefined);
  assert.equal(findAttending("TKA with Dr. Lee Park", ["Lee"]), undefined);
});

test("S-665 close test: a floor and a pager are no patient's age or number", () => {
  assert.equal(mayReuse("site", "University Hospital 5F"), true);
  assert.equal(mayReuse("attending", "Dr Lee x5521"), true);
  assert.equal(mayReuse("site", "Main 67F"), false);
  for (const site of ["Hospital 45F", "University Hospital 72F", "Clinic 34F"]) assert.equal(mayReuse("site", site), false, site);
  assert.equal(mayReuse("attending", "Jane Doe 67F MRN 123456"), false);
  assert.equal(deidentify("TKA with Dr. Lee", ["Dr Lee x5521"]).clean, "TKA with Dr. Lee");
});

const MORE = ["Kim", "Lee", "Okafor", "Walsh"];
/** Every reader that keeps an attending or a note gives `name` (none: nobody saved) and none of the words of `names`. */
const reads = (text: string, staff: string[], name: string | undefined, names: string[], stay: string[] = []) => {
  const saved = [...kept(text, staff).attendings, parsePlanText(text, staff).plan.attending].filter((a) => staff.includes(a!));
  assert.deepEqual([...new Set(saved)], name ? [name] : [], text);
  gone(text, names, stay, staff);
  for (const w of names) assert.ok(!has(parsePlanText(text, staff).clean, w), `${w} stays in the plan: ${text}`);
};

test("S-670: a patient whose first name is a saved surname is no attending, and the whole name goes", () => {
  for (const [text, name, names, stay] of [
    ["SMITH, KIM | 41F | TKA | spinal | WALSH", "Walsh", ["SMITH", "KIM"], ["TKA", "spinal"]],
    ["JAMES, LEE 60M CABG GETA OKAFOR", "Okafor", ["JAMES", "LEE"], ["CABG", "GETA"]],
    ["Kim Smith 41F TKA spinal", undefined, ["Kim", "Smith"], ["TKA", "spinal"]],
    ["41F | Kim Smith | TKA | spinal | Walsh", "Walsh", ["Kim", "Smith"], ["TKA", "spinal"]],
    ["NGUYEN-TRAN, KIM 41F breast lumpectomy", undefined, ["NGUYEN", "TRAN", "KIM"], ["breast", "lumpectomy"]],
  ] as [string, string | undefined, string[], string[]][])
    reads(text, MORE, name, names, stay);
  // Two of the staff in one cell, and the attending's own first name, are no patient.
  assert.equal(findAttending("TKA GETA attending: Walsh, Kim", ["Walsh"])?.[0], "Walsh");
});

test("S-670: right before the age a word that is none of the case's is the first name beside a saved surname", () => {
  for (const [text, name, names, stay] of [
    ["LEE XIUYING 60F CABG GETA KIM", "Kim", ["LEE", "XIUYING"], ["CABG", "GETA"]],
    ["Xiuying Lee 60F CABG GETA", undefined, ["Lee", "Xiuying"], ["CABG", "GETA"]],
    ["LEE BRUCE A 60M CABG GETA KIM", "Kim", ["LEE", "BRUCE"], ["CABG", "GETA"]],
    ["LEE JR, BRUCE 60M CABG GETA KIM", "Kim", ["LEE", "BRUCE"], ["CABG", "GETA"]],
    ["wisdom okafor 19F MAC", undefined, ["wisdom", "okafor"], ["MAC"]],
  ] as [string, string | undefined, string[], string[]][])
    reads(text, MORE, name, names, stay);
  for (const text of ["Lee lap chole 60F GETA", "Lee CABG 60M", "lap chole Lee 60F GETA", "Lee TKA redo 60F"]) assert.equal(parseBoardLine(text, MORE)?.attending, "Lee", text);
});

test("S-661: a first name before 'is a 78-year-old' goes from the label too", () => {
  for (const [text, name] of [
    ["Maria is a 78-year-old with OSA for lap chole", "Maria"],
    ["Priya was a 42-year-old F for lap chole", "Priya"],
    ["Mateo is an 8-year-old for T&A", "Mateo"],
  ])
    gone(text, [name]);
});

test("S-670: a relative or another clinician before a whole name in the last cell is no attending", () => {
  for (const who of ["grandmother LEE, GRACE", "uncle LEE, TOM", "caregiver LEE, GRACE", "POA LEE, GRACE", "surrogate LEE, GRACE", "interpreter LEE, GRACE", "to follow: LEE, GRACE", "f/u LEE, GRACE", "scheduled by LEE, GRACE", "ENT LEE, GRACE", "Ortho: LEE, GRACE", "aunt: Grace Lee", "DPOA: Grace Lee", "Next of kin: Grace Lee"])
    reads(`4M | T&A | GETA | ${who}`, ["Lee"], undefined, ["Lee", "Grace", "Tom"], ["GETA"]);
});

test("S-670: the capture screen reads the heading as the Board page does", () => {
  for (const [text, staff] of [
    ["Time | Surgeon | Age | Procedure\n0730 | KIM | 33F | D&C", MORE],
    ["Time | Patient | Age | Procedure | Surgeon | Attending\n0730 | HOLLIS, JUNE | 33F | D&C | KIM | NOVAK", MORE],
    ["Time | Patient | Age | Procedure | CRNA\n0730 | HOLLIS, JUNE | 33F | D&C | KIM", MORE],
    ["Time | Patient | Age | Procedure | Resident\n0730 | HOLLIS, JUNE | 33F | D&C | KIM", MORE],
  ] as [string, string[]][]) {
    const read = readCapture(text, staff);
    assert.deepEqual([read.parsed.plan.attending, ...read.rows.map((r) => r.attending || undefined)].filter((a) => a && staff.includes(a)), [], text);
    assert.notEqual(planned(text, staff), "Kim", text);
  }
  const text = "Time | Patient | Age | Procedure | Surgeon | Attending\n0730 | HOLLIS, JUNE | 33F | D&C | KIM | WALSH";
  assert.deepEqual([readCapture(text, MORE).parsed.plan.attending, readCapture(text, MORE).rows[0]?.attending], ["Walsh", "Walsh"]);
});

test("S-670: of two saved surnames with no title neither is taken, and the attending is asked", () => {
  for (const text of ["LEE 33F D&C MAC KIM", "Lee, 33F, D&C, MAC, Kim", "CABG GETA LEE / KIM", "Kim/Lee | TKA | 63F | spinal"]) {
    assert.equal(parseBoardLine(text, MORE)?.attending, "", text);
    assert.equal(planned(text, MORE), "", text);
  }
  gone("LEE 33F D&C MAC KIM", ["LEE"], ["MAC"], MORE);
  // A word written otherwise than the surname is the case's, and a title's first name may be a word too.
  for (const word of ["lapchole", "botox", "ESWL"]) assert.deepEqual([parseBoardLine(`Lee ${word} 45F GETA`, MORE)?.attending, planned(`Lee ${word} 45F GETA`, MORE)], ["Lee", "Lee"], word);
  for (const text of ["TKA 60F Dr. [NAME] Lee", "Dr. Nora Lee TKA 60F", "attending: lee\ttanaka, g\tTKA\t60F"]) assert.equal(planned(text, MORE), "Lee", text);
  assert.equal(parseBoardLine("colectomy GETA 97-y-o", MORE)?.label, "colectomy GETA");
  for (const by of ["Dr. Stone", "Dr. Lee", "Lee"]) assert.equal(parseBoardLine(`TKA 60F with ${by}`, ["Lee", "Mark Stone"])?.label, "TKA", by);
  // After a diagnosis the surname before the age is the patient's.
  gone("CEREBRAL PALSY LEE 9F HIP OSTEOTOMY GETA", ["LEE"], ["CEREBRAL PALSY", "HIP OSTEOTOMY"], MORE);
  assert.equal(parseBoardLine("CEREBRAL PALSY LEE 9F HIP OSTEOTOMY GETA", MORE)?.attending || "", "");
  assert.equal(planned("CEREBRAL PALSY LEE 9F HIP OSTEOTOMY GETA KIM", MORE), "Kim");
  // Two cases on a line keep an attending each, and two who fill a cell each are asked only where they differ.
  assert.deepEqual(readCapture("lap chole 45F GETA Lee; TURP 71M spinal Kim", MORE).rows.map((r) => r.attending), ["Lee", "Kim"]);
  for (const text of ["33F | TKA | HOLLIS, JUNE | LEE", "0730 | TKA | 33F | KIM | LEE, ROBERT", "0730 | KIM | 33F | TKA | Dr. Novak"]) {
    assert.equal(parseBoardLine(text, MORE)?.attending || undefined, text.includes("Novak") ? "Novak" : undefined, text);
    assert.equal(planned(text, MORE), "", text);
  }
  assert.deepEqual([parseBoardLine("63M | TKA | GETA | LEE | LEE, ROBERT", MORE)?.attending, readCapture("63M | TKA | GETA | LEE | LEE, ROBERT", MORE).rows[0].attending], ["Lee", "Lee"]);
  assert.equal(parseBoardLine("TKA | GETA | Lee", MORE)?.attending, "Lee");
  assert.equal(parseBoardLine("Lee 63F TKA", MORE)?.attending, "Lee");
});

test("S-479: a titled name that fits nobody saved never gets the usual attending, however it is written", () => {
  for (const end of [", Dr. Okafor", " Dr. Okafor", " | Dr. Okafor", " / Dr. Okafor", ". Dr. Okafor staffing", ", Dr Okafor attending", " attending: Okafor", " with dr okafor"]) assert.equal(planned(`62M lap chole GETA asa 2${end}`, ["Lee"]), "", end);
  assert.equal(planned("45F lap chole GETA Dr. Sunil Raman", ["Priya Raman"]), "");
  // A surname that is a word too, and a name saved with its title.
  for (const end of ["Dr. Stone", "Dr. Church", "dr long"]) assert.equal(planned(`45F lap chole GETA ${end}`, ["Lee"]), "", end);
  assert.equal(planned("45F lap chole GETA dr to see", ["Lee"]), "Usual");
  assert.equal(planned("Dr Quill likes Dr Lee's bougie trick, 45F lap chole", ["Dr Quill"]), "Dr Quill");
  // The few-words path of the capture screen asks as well.
  assert.deepEqual(["", "Usual"], [readCapture("TKA Dr. Okafor", ["Lee"]), readCapture("TKA spinal", ["Lee"])].map((r) => usualAttending(r.parsed, "Usual")));
  assert.equal(planned("Lee | 33F | D&C | MAC | Kim", MORE), "");
  // A product after "with" is no person.
  for (const text of ["62M lap chole with Exparel", "60M ex lap GETA with Foley and OGT", "60M TKA with Stryker robot, spinal", "60M TKA spinal with Duramorph", "60M TAVR MAC with Edwards valve"]) assert.equal(planned(text, ["Lee"]), "Usual", text);
});

test("S-632: a hospital's short form or a second clinician after the surname leaves the logged name", () => {
  for (const after of ["MGH", "BWH", "UCSF", "JHH", "NORA", "Endo", "Tower", "Mount Sinai", "/ Kim"]) assert.equal(matchAttending(`Dr. Lee ${after}`, ["Lee"]), "Lee", after);
});
