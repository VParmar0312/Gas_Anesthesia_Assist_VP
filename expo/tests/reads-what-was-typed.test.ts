/**
 * The board reader, the note reader and the case-list import use what was typed or say what was not read: S-378, S-379,
 * S-380, S-383, S-384, S-390, S-398. Synthetic text only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBoardLine, readBoard } from "../content/acgme/board";
import { readCaseList } from "../content/acgme/caseImport";
import { parseCaseText } from "../content/acgme/parseCaseText";
import { plannedForLog } from "../content/acgme/planToCase";
import { checklistsForLabel } from "../content/boardChecklists";
import { boardAsa } from "../content/boardAsa";
import { checklistFor } from "../content/caseChecklists";
import { checklistProgress, nextAction } from "../content/caseSections";
import * as workspace from "../content/caseWorkspace";
import type { GasCase } from "../content/caseWorkspace";
import { guessService } from "../content/rotations";
import { readCapture } from "../features/capture/readCapture";
import { fileText } from "./helpers/source";

const DAY = "2026-12-21";
const now = new Date("2026-12-21T12:00:00Z");
const ctx = { today: DAY, yearInProgram: 1 as const, site: "Main OR", attending: "" };
const same = (id: string) => id;

/** What "Just log it" (and Build case, for a longer note) saves: CaptureSheet's plannedForLog, then startFromPlan. */
function logged(text: string, kind?: "note"): GasCase {
  const { parsed } = readCapture(text, [], { kind });
  const p = plannedForLog(parsed, {}, ctx, DAY, new Set());
  const c = workspace.startFromPlan(p.draft, parsed, "plan", "c1", now, checklistFor, same);
  return p.unconfirmed ? { ...c, asks: workspace.confirmAsks(p.unconfirmed) } : c;
}
/** What "Start the case" saves for the few words of one case. */
function started(text: string): GasCase {
  const { parsed, kind } = readCapture(text, []);
  assert.equal(kind, "detail", text);
  const c = workspace.startFromText(parsed.clean, DAY, ctx, [], "c1", now, checklistFor, same, (label, band) =>
    checklistsForLabel(label, 2, band).map((x) => x.setupId),
  )!.case;
  return workspace.withTyped(c, parsed.fields);
}
/** The facts of a case that go to the log; one still to confirm is "?". */
function facts(c: GasCase) {
  assert.equal(c.draft.kind, "procedure");
  const d = c.draft as Extract<GasCase["draft"], { kind: "procedure" }>;
  const asked = new Set<string>((c.asks ?? []).map((a) => a.field));
  return {
    ageBand: asked.has("ageBand") ? "?" : d.ageBand,
    asa: asked.has("asa") ? "?" : d.asa,
    emergency: d.emergency,
    anesthesia: [...d.anesthesia].sort(),
    category: d.category,
    airway: [...d.airwayTechniques].sort(),
    lines: [...d.vascularAccess].sort(),
    monitoring: [...d.monitoring].sort(),
  };
}

test("S-378: a heading row, a day or a room is no case; the cases under it all are", () => {
  const cases = "OR 3\t0730\tLap chole\t45\tF\t2\tGeneral\nOR 3\t0930\tTKA\t70\tF\t3\tSpinal";
  const headings = [
    "Room\tTime\tProcedure\tAge\tSex\tASA\tAnes",
    "OR  Time  Procedure  Age  Anesthesia",
    "Room Procedure Age Type",
    "Case Procedure Pt Anes",
    "Start Procedure Age/Sex ASA Anesthesia Type",
    "Pt | Dx | Procedure | Surgeon | Anes | Start | Loc",
    "Patient Name,MRN,DOB,Procedure,Surgeon,Start Time",
    "Start Time | Procedure Description | Surgeon | Anesthesia Type | Room",
    "Loc\tStart\tEnd\tCase\tAttending\tResident",
    "Case #, Room, Procedure, Surgeon, Anes",
    "No. Room Time Pt Proc Dx Surg Anes",
    "Location Scheduled Start Procedure Primary Surgeon",
    "Sched Start,Est Dur,Procedure(s),Surgeon(s)",
    "| Room | Start | Patient | Procedure | Anes Type | ASA |",
    "OR|Start|Dur|Proc|Laterality|Surgeon|Attending|CRNA",
    "StartTime,ProcedureDescription,PatientAge,ASAClass",
    "Procedure Description",
    "Surgeon\tProcedure\tPosition\tSpecial Needs",
    "Patient\tAge/Sex\tProcedure\tSurgeon\tAnesthesiologist\tAllergies",
    "Wheels In | Procedure | Surgeon | Anes | PACU",
    "Tomorrow OR 5:",
    "OR 5 Tue",
    "Rm 12 - Wednesday",
    "Tuesday, December 23, 2026",
    "OR 5 12/23/2026",
    "OR Schedule for 12/23/2026",
    "Tomorrow's cases",
    "Main OR Tuesday",
    "Time | Procedure | Surgeon | Airway | Lines",
    "Time Case Attending Block",
    "Room Time Procedure Airway Lines Plan",
    "Procedure Age Airway Lines Plan",
    "Procedure | Anticipated Anesthesia | Airway | Lines | Comments",
    "Panel | Time | Procedure | Access | Monitors",
    "Time Procedure Surgeon ICU",
    "My cases",
    "Daily schedule",
  ];
  for (const h of headings) {
    assert.equal(readBoard(h, []).lines.length, 0, h);
    const r = readCapture(`${h}\n${cases}`, []);
    assert.equal(r.kind, "board", h);
    assert.deepEqual(r.rows.map((x) => x.anesthesia[0]), ["General", "Spinal"], h);
    // "Pt Anes" reads as a patient's name, so that one line is reported as not read; it is still no case.
    if (!/\[NAME\]/.test(r.parsed.clean)) assert.deepEqual(r.unread, [], h);
  }
  // Column words beside an operation, a technique, an age or a time are a case.
  for (const line of [
    "Procedure: lap chole",
    "Room 4 TKA",
    "OR 5 Tue EGD",
    "Case lap appy",
    "APR",
    "Start CABG",
    "Labor epidural",
    "Block room TKA",
    "Block room",
    "Block",
    "OR 5 block",
    "Resident block case",
    "Emergent airway case",
    "Procedure: block, Surgeon: none",
    "Tomorrow lap chole GA",
    "0730 Anes stand by",
  ])
    assert.equal(readBoard(line, []).lines.length, 1, line);
  assert.match(fileText("features/capture/CaptureSheet.tsx"), /isHeading\(line\)/);
});

test("S-379: Start the case and Just log it save the same facts for the same words", () => {
  for (const text of [
    "R knee arthroscopy 19F ASA 1 LMA",
    "AVR 71M asa 4 GETA aline central line",
    "lap chole 45F ASA3 GETA",
    "L TKA spinal + ACB",
    "TKA 68F spinal adductor block",
    "AV fistula supraclavicular block MAC",
    "stat csection GA 28F",
    "csxn 34F CSE",
    "CABG x4 66M",
    "EVAR 74M GA",
    "open AAA 70M GETA aline",
    "CEA 72M GETA a-line",
    "burr hole 80M MAC",
    "VATS lobectomy 66F DLT",
    "thyroid lobectomy 45F GA",
    "lap appy 23M asa 1E",
    "colonoscopy propofol MAC",
    "TAVR 82F MAC",
    "lap chole no aline",
    "TKA no spinal GA 70F",
    "lap chole difficult airway 45F",
    "liver txp swan TEE aline",
    "coiling 50F GETA aline",
    "cataract MAC 75F",
  ])
    assert.deepEqual(facts(started(text)), facts(logged(text)), text);
  const avr = facts(started("AVR 71M asa 4 GETA aline central line"));
  assert.equal(avr.asa, 4);
  assert.deepEqual(avr.lines, ["Arterial line", "Central venous catheter"]);
  assert.deepEqual(facts(started("R knee arthroscopy 19F ASA 1 LMA")).airway, ["Supraglottic airway"]);
  assert.match(fileText("features/capture/CaptureSheet.tsx"), /withTyped\(detail\.case, parsed\.fields\)/);
});

test("S-379: a word for what the patient has, or for where the surgeon cuts, is no category and no block", () => {
  const BLOCK = "Peripheral nerve block, single shot";
  const [CPB, OPEN, ENDO] = ["Cardiac with CPB", "Intracerebral, open nonvascular", "Intracerebral, endovascular"];
  for (const [text, category, anesthesia] of [
    ["mech valve, TKA 60F GA", undefined, ["General"]],
    ["supraclavicular LN biopsy 40M MAC", undefined, ["MAC / sedation"]],
    ["TKA 60F GA valve disease", undefined, ["General"]],
    ["aortic valve disease lap chole GA", undefined, ["General"]],
    ["LVAD EGD 50M MAC", undefined, ["MAC / sedation"]],
    ["VP shunt valve revision 5yo GETA", undefined, ["General"]],
    ["ileocecal valve resection 40M GETA", undefined, ["General"]],
    ["EVD in place trach 50F GETA", undefined, ["General"]],
    ["GDA embolization 60M MAC", undefined, ["MAC / sedation"]],
    ["popliteal cyst excision 40M GA", undefined, ["General"]],
    ["femoral nerve repair 30M GA", undefined, ["General"]],
    ["TKA block failed 70F GA", undefined, ["General"]],
    ["TKA failed ISB 70F GA", undefined, ["General"]],
    ["2nd degree block TKA GA", undefined, ["General"]],
    ["fem-pop bypass graft 70M GA", undefined, ["General"]],
    // The word beside it makes it this case's own.
    ["tricuspid valve repair 50F GETA", CPB, ["General"]],
    ["LVAD placement 50M GETA", CPB, ["General"]],
    ["EVD placement 50F GETA", OPEN, ["General"]],
    ["MMA embolization 70M MAC", ENDO, ["MAC / sedation"]],
    ["popliteal block ankle ORIF GA", undefined, ["General", BLOCK]],
    ["supraclav block AVF MAC", undefined, ["MAC / sedation", BLOCK]],
    // One meaning.
    ["shoulder scope 40M GA ISB", undefined, ["General", BLOCK]],
    ["L TKA spinal + ACB", undefined, ["Spinal", BLOCK].sort()],
    ["csxn 34F spinal", "Cesarean section", ["Spinal"]],
    ["C/S 34F spinal", "Cesarean section", ["Spinal"]],
    ["crani 50F GETA", OPEN, ["General"]],
    ["burr hole 80M MAC", OPEN, ["MAC / sedation"]],
    ["mediastinoscopy 60M GETA", "Intrathoracic, non-cardiac", ["General"]],
    ["esophagectomy 66M GETA", "Intrathoracic, non-cardiac", ["General"]],
  ] as const)
    for (const c of [logged(text), started(text)]) {
      assert.equal(facts(c).category, category, text);
      assert.deepEqual(facts(c).anesthesia, anesthesia, text);
    }
});

test("S-379: a past operation is not this case's category, and only a nerve block is saved as one", () => {
  const BLOCK = "Peripheral nerve block, single shot";
  for (const text of [
    "hysteroscopy 40F h/o c/s x2 LMA", "EGD 60M MAC h/o esophagectomy", "TKA 60F spinal h/o crani",
    "hernia 60M GA h/o Bentall", "hyst 40F GETA c/s x2", "IVF retrieval 34F MAC h/o c/s",
    "ex lap 33F GETA bleeding post c/s", "post crani MRI 50F GA", "crani pt PEG 60F MAC",
    "bentall 2019, hernia 60M GA", "c/s wound vac 33F MAC", "esophagectomy pt, EGD dil 60M MAC",
    "crani 3 mos ago, TKA 60F GA", "old crani, TKA 60F GA", "C/S scar niche repair 34F GA",
  ])
    for (const c of [logged(text), started(text)]) assert.equal(facts(c).category, undefined, text);
  for (const text of [
    "pacer 80M MAC complete block", "hemorrhoidectomy 40M saddle block", "csection 30F epidural patchy block",
    "lap chole 45F GA deep block", "pacer 80M MAC high grade block", "pacer 80M MAC Mobitz block",
    "pacer 80M MAC 3rd deg block", "lap chole 45F GA NM block", "appy 20M GA residual block",
    "csection 30F spinal, T4 block", "labor epidural 30F, block T10", "spinal, GA if block fails TKA 60F",
    "pain clinic 50M facet block", "TKA 60F GA +/- block", "TKA 60F GA maybe block", "TKA 60F GA block cancelled",
    "Block 4 cysto 60M", "csection 30F epidural, block to T4", "TKA 60F GA +/- ISB", "TKA 60F GA vs block", "Block room",
  ])
    for (const c of [logged(text), started(text)])
      assert.ok(!facts(c).anesthesia.some((a: string) => /nerve block/.test(a)), text);
  // This case's own operation and block are still read.
  for (const [text, category] of [
    ["0730 OR 4 stat c/s 33F GETA asa 3E", "Cesarean section"],
    ["repeat c/s 34F spinal", "Cesarean section"],
    ["NRFHT stat csxn 25F GETA", "Cesarean section"],
    ["39 wk twins c/s 33F spinal", "Cesarean section"],
    ["50M redo Bentall asa 4 GETA", "Cardiac with CPB"],
    ["left frontal crani 50F GETA", "Intracerebral, open nonvascular"],
    ["robotic esophagectomy 66M DLT", "Intrathoracic, non-cardiac"],
  ] as const)
    for (const c of [logged(text), started(text)]) assert.equal(facts(c).category, category, text);
  for (const text of ["TKA 60F GA + block", "TKA 60F spinal and block", "TKA spinal/block 70F", "TKA 60F GA block", "TKA GA block 70F", "ankle ORIF 30M ankle block MAC"])
    for (const c of [logged(text), started(text)]) assert.ok(facts(c).anesthesia.includes(BLOCK), text);
});

test("S-379: 'non emergent' is no emergency, and a class with a reason after it is read", () => {
  for (const text of ["non emergent hernia 40M GA", "non emergent C/S 30F spinal", "non-emergent hernia 40M GA"])
    for (const c of [logged(text), started(text)]) assert.equal(facts(c).emergency, false, text);
  for (const text of ["ASA 3 d/t COPD, lobectomy 66M DLT", "ASA 3 day surgery hernia 40M GA LMA", "hernia 45F GA asa 3 - 2 PIVs"])
    for (const c of [logged(text), started(text)]) assert.equal(facts(c).asa, 3, text);
});

test("S-379: an ASA class left open or ruled out is asked, whichever button saves the case", () => {
  for (const text of [
    "AKA 80M GA asa 3 or 4",
    "asa 3-4 AKA 80M",
    "AKA 80M asa 2-3",
    "asa 3 vs 4 AKA 80M",
    "asa 3 to 4 AKA 80M",
    "asa 3? AKA 80M",
    "not ASA 3 hernia 40M",
    "hernia 40M not ASA 3",
    "asa 3E or 4E AKA 80M",
    "asa III-IV AKA 80M",
    "asa three or four AKA 80M",
  ])
    for (const c of [logged(text), started(text)]) {
      assert.equal(facts(c).asa, "?", text);
      assert.equal(facts(c).emergency, false, text);
    }
  // A class said plainly is still read; the number after it is an age.
  for (const [text, asa] of [
    ["AKA 80M GA asa 3", 3],
    ["asa 3, AKA 80M", 3],
    ["T&A asa 2 - 5yo GETA", 2],
    ["asa 3 - GA AKA 80M", 3],
    ["asa 4-E ex lap 50M", 4],
    ["AKA 80M asa 3, OR 4", 3],
  ] as const)
    for (const c of [logged(text), started(text)]) assert.equal(facts(c).asa, asa, text);
});

test("S-379: ASA3 is a class; aspirin written as ASA is not", () => {
  assert.equal(boardAsa("lap chole 45F GETA ASA3")?.patch.asa, 3);
  assert.equal(boardAsa("lap chole asa2")?.patch.asa, 2);
  for (const text of ["took asa in am", "ASA 3 days ago", "hold ASA 3 days", "ASA 325"])
    assert.equal(parseCaseText(text).fields.asa, undefined, text);
});

test("S-380: the short forms of lines and airways are read, and only where the meaning is certain", () => {
  const lines = (s: string) => parseCaseText(s).fields.vascularAccess ?? [];
  const airway = (s: string) => parseCaseText(s).fields.airwayTechniques ?? [];
  const [ART, CVC, PA] = ["Arterial line", "Central venous catheter", "PA catheter"];
  assert.deepEqual([...lines("lap chole GETA and right IJ CVL, art line, prop roc")].sort(), [ART, CVC]);
  assert.deepEqual([...lines("AVR aline CVL PAC TEE")].sort(), [ART, CVC, PA]);
  assert.deepEqual([...lines("R IJ TLC, art line")].sort(), [ART, CVC]);
  for (const s of ["triple lumen", "TLC line", "TLC R IJ", "R IJ MAC line", "IJ introducer"])
    assert.deepEqual(lines(s), [CVC], s);
  assert.deepEqual(airway("GETA glide"), ["Video laryngoscope"]);
  assert.deepEqual(airway("GETA w/ VL"), ["Video laryngoscope"]);
  assert.deepEqual(airway("awake FOI"), ["Fiberoptic intubation"]);
  // Another meaning, or no field for it: nothing is saved.
  for (const s of ["PFTs TLC 5.2", "frequent PACs", "PAC on ekg", "bougie introducer", "existing PICC", "no CVL", "EVD"])
    assert.deepEqual(lines(s), [], s);
  for (const s of ["glidewire", "HIV VL undetectable"]) assert.deepEqual(airway(s), [], s);
  for (const s of ["C-MAC", "R IJ MAC line", "MAC 3 blade"])
    assert.equal(parseCaseText(s).fields.anesthesia?.includes("MAC / sedation") ?? false, false, s);
  assert.deepEqual(parseCaseText("D&C MAC").fields.anesthesia, ["MAC / sedation"]);
});

test("S-383: cases that are numbered on one line are more than one case, and none of their facts are mixed", () => {
  for (const text of [
    "1st case lap chole, 2nd case EGD",
    "First case TKA spinal, second case TURP",
    "case 1 lap chole 45F, case 2 EGD",
  ]) {
    const r = readCapture(text, []);
    assert.equal(r.several, true, text);
    assert.deepEqual(r.parsed.fields, {}, text);
  }
  // One patient's combined case, and a case that only says where it stands in the day.
  for (const text of ["lap chole then EGD 45F", "1st case lap chole 45F", "second case, TKA 70F spinal"])
    assert.equal(readCapture(text, []).several, false, text);
});

test("S-384: Next is the first thing to do, not the line that states the case", () => {
  for (const text of [
    "lap appy 34M asa 2 GETA, 20g R hand, done w dr patel",
    "Whipple 66M asa 3 GETA epidural, a-line and central line, 2 PIVs",
    "labor epidural 28F ASA 2",
    "colonoscopy 50M MAC",
  ]) {
    const c = logged(text, "note");
    const own = c.checklist.filter((i) => i.from === "plan");
    assert.equal(own.length, 1, "the typed line stays on the case");
    assert.equal(c.planText?.startsWith(own[0].text), true);
    assert.equal(nextAction(c.checklist)?.from, "setup", text);
    assert.equal(checklistProgress(own).total, 0, "nothing to tick");
  }
  // What the resident wrote to do is still to do, and still first.
  assert.equal(nextAction(logged("ex lap 60M asa 4E, two units in room\nCall the blood bank", "note").checklist)?.text, "Call the blood bank");
  for (const text of ["Hold ASA 3 days", "ASA 3, needs an a-line", "Check the blood bank, then 45M asa 3 Whipple"])
    assert.equal(nextAction(logged(text, "note").checklist)?.text, text);
});

test("S-390: rows of a pasted list are held back only for a case each one matches, and never without a line", () => {
  const list = (rows: string[]) => ["Date,Age,ASA,Procedure,Anesthesia,Category,Attending", ...rows].join("\n");
  const epidural = (age: number, asa: string, staff: string) =>
    `2026-12-02,${age},${asa},Labor epidural,Epidural,Vaginal delivery,${staff}`;
  const read = (text: string, log: Parameters<typeof readCaseList>[1]) => readCaseList(text, log, ctx).rows;
  const three = list([epidural(31, "2", "Attending A"), epidural(27, "3", "Attending B"), epidural(38, "2", "Attending A")]);
  const rows = read(three, []);
  assert.deepEqual(rows.map((r) => r.skip), [undefined, undefined, undefined]);
  const log = rows.map((r) => r.draft);
  assert.deepEqual(read(three, log).map((r) => r.skip), ["duplicate", "duplicate", "duplicate"]);
  // One logged case stands for one row, and an ASA class or attending that differs is another patient.
  assert.deepEqual(read(three, [log[1]]).map((r) => r.skip), [undefined, "duplicate", undefined]);
  assert.equal(read(three, [log[0]]).filter((r) => r.skip).length, 1);
  // Identical in every column: shown, with the line it repeats, and it can be added; then the file adds nothing more.
  const twins = list([epidural(31, "2", "Attending A"), epidural(31, "2", "Attending A")]);
  const held = read(twins, []);
  assert.deepEqual(held.map((r) => [r.skip, r.sameAs]), [[undefined, undefined], ["duplicate", 2]]);
  for (const kept of [held.slice(0, 1), held])
    assert.deepEqual(read(twins, kept.map((r) => r.draft)).map((r) => r.skip), ["duplicate", "duplicate"]);
  const screen = fileText("features/CaseImport.tsx");
  assert.match(screen, /Another patient: add it/);
  assert.match(screen, /!r\.skip \|\| anyway\.includes\(r\)/);
  // Whatever its cells leave out, a list read twice adds nothing the second time. A small fixed generator, so a failure
  // can be repeated.
  let seed = 7;
  const pick = <T,>(xs: T[]) => xs[(seed = (seed * 48271) % 2147483647) % xs.length];
  for (let n = 0; n < 400; n++) {
    const text = [
      "Date,Age,ASA,Procedure,Anesthesia,Attending",
      ...Array.from({ length: 1 + (n % 6) }, () =>
        ["2026-12-03", pick(["40", "41", "2", ""]), pick(["1", "2", "3E", ""]), pick(["EGD", "TKA"]), pick(["MAC", ""]), pick(["", "Attending A", "Dr. Okafor", "Okafor"])].join(","),
      ),
    ].join("\n");
    const first = readCaseList(text, [], ctx).rows;
    const log = first.filter((r) => !r.skip).map((r) => r.draft).reverse();
    const again = readCaseList(text, log, { ...ctx, attending: "Attending Z" }).rows;
    assert.deepEqual(again.filter((r) => !r.skip), [], text);
  }
});

test("S-398: a numbered rotation block is no nerve block", () => {
  for (const [name, service] of [
    ["Neuro block 4", "Neuro"],
    ["Block 5 ICU", "Critical care"],
    ["Block 2 Cardiac", "Cardiac"],
    ["Block 7 General OR", "General OR"],
    ["Nerve block", "Regional / acute pain"],
    ["Block team", "Regional / acute pain"],
    ["Block service", "Regional / acute pain"],
    ["Block room", "Regional / acute pain"],
    ["Regional block 3", "Regional / acute pain"],
  ] as const)
    assert.equal(guessService(name), service, name);
});

test("S-379: the board reader names no technique or category that belongs to another word", () => {
  const read = (s: string) => parseBoardLine(s, []);
  assert.deepEqual(read("heart block pacemaker")?.anesthesia, []);
  assert.deepEqual(read("adductor release")?.anesthesia, []);
  assert.deepEqual(read("adductor canal block")?.anesthesia, ["Peripheral nerve block, single shot"]);
  assert.equal(read("thyroid lobectomy")?.category, undefined);
  assert.equal(read("VATS lobectomy")?.category, "Intrathoracic, non-cardiac");
  assert.equal(read("AV graft thrombectomy")?.category, undefined);
  assert.equal(read("stroke thrombectomy")?.category, "Intracerebral, endovascular");
});
