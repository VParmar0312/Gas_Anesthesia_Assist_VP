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

/** S-454: a line and what both buttons must save; a longer line has only "Just log it". */
const buttons = (text: string) => (text.length < 40 ? [logged(text), started(text)] : [logged(text)]).map(facts);
const hasBlock = (f: ReturnType<typeof facts>) => f.anesthesia.some((a: string) => /nerve block/.test(a));

test("S-454: an emergency is lost only when the word itself is taken back", () => {
  for (const [text, asa] of [
    ["no a-line emergent ex lap 50M GETA asa 4", 4],
    ["possible perf emergent ex lap 60M asa 4 GETA", 4],
    ["no PMH emergent appy 23M GA asa 1", 1],
    ["not NPO stat c/s 25F GETA asa 2", 2],
    ["emergent AAA? 70M GETA asa 4", 4],
    ["emergent c/s NICU standby 25F GA", "?"],
  ] as const)
    for (const f of buttons(text)) {
      assert.deepEqual([f.emergency, f.asa, f.anesthesia], [true, asa, ["General"]], text);
    }
  for (const text of ["not emergent c/s 30F GA", "no longer emergent ex lap 50M GA", "possible emergent c/s 30F GA", "emergent? ex lap 50M GA", "s/p emergent c/s, D&C 30F GA",
    "ex lap 50M GETA asa 4 not truly emergent", "lap appy 23M GA not really emergent", "appy 23M GA not urgent or emergent",
    "appy 23M GA not urgent/emergent", "appy 23M GA not yet emergent", "appy 23M GA not stat or emergent", "c/s 30F spinal without emergency",
    "c/s 30F spinal, not a true emergency", "D&C 30F GA hx emergent c/s", "prior crash c/s, hernia 45F GA",
    "ex lap 50M GETA asa 4 not actually emergent", "appy 23M GA not considered emergent", "appy 23M GA not currently emergent",
    "appy 23M GA not super emergent", "appy 23M GA not an actual emergency", "c/s 30F spinal, not deemed emergent",
    "c/s 30F spinal emergency drugs ready", "c/s 30F spinal emergency meds available"])
    for (const f of buttons(text)) assert.equal(f.emergency, false, text);
});

test("S-454: a past operation is no category, and it does not hide this case's own", () => {
  const [CPB, CS, IO, TH] = ["Cardiac with CPB", "Cesarean section", "Intracerebral, open nonvascular", "Intrathoracic, non-cardiac"];
  for (const [text, category] of [
    ["C/S 34F GA h/o AVR", CS],
    ["c/s 31F GETA s/p AVR", CS],
    ["C/S 34F spinal h/o craniotomy", CS],
    ["stat c/s, 28F, s/p EVAR, LMA", CS],
    ["c/s GETA s/p VATS 31 yo F", CS],
    ["C/S 30F spinal hx preE", CS],
    ["csxn 30F spinal prior c/s x2", CS],
    ["c/s + tubal 34F spinal", CS],
    ["burr hole 80M MAC h/o afib", IO],
    ["crani 60M GETA hx HTN asa 3", IO],
    ["crani 60M GETA s/p CEA", IO],
    ["bentall 60M GETA hx HTN", CPB],
    ["s/p EVAR CABG 70M GETA", CPB],
    ["80 yr old CABG GETA", CPB],
    ["THA 70F spinal h/o CABG asa 3", undefined],
    ["lap chole 45F s/p CABG GA", undefined],
    ["TKA 70F GA prior craniotomy", undefined],
    ["hernia 60M GA s/p CABG/AVR", undefined],
    ["hernia 60M GA h/o TKA/AVR", undefined],
    ["R IJ MAC hernia 60M s/p bentall", undefined],
    ["MVR 2019 62 y/o asa 3 possibly 4 c/s", CS],
    ["s/p emergent lap chole, crani 72M GA", IO],
    ["crani 1y ago TKA 60F GA", undefined],
    ["c/s 2y ago, lap chole 34F GA", undefined],
    ["c/s '19 lap chole 34F GA", undefined],
    ["esophagectomy 2y ago EGD 60M MAC", undefined],
    ["RUL lobectomy 2y ago TKA 60F GA", undefined],
    ["bentall 2y ago hernia 60M GA", undefined],
    ["crani POD 2 trach 50M GA", undefined],
    ["c/s POD 3 wound washout 30F GA", undefined],
    ["c/s pending, I&D abscess 40M GA", undefined],
    // A condition, a "last case" or a "no PSH" is not a past operation.
    ["s/p MI CABG/AVR 70M GETA", CPB],
    ["hx CAD CABG/AVR 70M GETA", CPB],
    ["h/o AS CABG/AVR 70M GETA asa 4", CPB],
    ["CABG last case 60M GETA asa 4", CPB],
    ["CABG pt 62M GETA asa 4", CPB],
    ["craniotomy hematoma evacuation 70M GETA", IO],
    ["no PSH CABG 70M GETA", CPB],
    ["no sig PMH craniotomy 30F GETA", IO],
    ["neg PMH craniotomy 30F GETA", IO],
    ["CABG/AVR 2015, TKA 70F spinal", undefined],
    ["TKA 70F spinal CABG and AVR 3 yrs ago", undefined],
    ["TKA 60M spinal remote CABG", undefined],
    ["TKA 60M spinal PSHx CABG", undefined],
    ["CABG pt, 62M GETA asa 4", CPB],
    ["CABG pt asa 4 62M GETA", CPB],
    ["CABG patient, GETA 62M", CPB],
    ["no known PMH CABG 60M GETA", CPB],
    ["unremarkable PMH CABG 60M GETA", CPB],
    ["minimal PMH craniotomy 60M GETA", IO],
    ["negative PMH craniotomy 60M GETA", IO],
    ["premed declined CABG 60M GETA", CPB],
    ["blood declined CABG 60M GETA", CPB],
    ["1st case cancelled CABG 60M GETA", CPB],
    ["CABG 2026-12-22 60M GETA", CPB],
    // A cesarean: high risk, beside a past or valve word, or called off.
    ["high risk c/s 34F spinal", "High-risk cesarean section"],
    ["placenta accreta c/s 34F GETA", "High-risk cesarean section"],
    ["placenta accreta c-section 34F GETA", "High-risk cesarean section"],
    ["hx preeclampsia c/s 34F spinal", CS],
    ["rpt c/s 30F spinal", CS],
    ["SAB c/s 30F asa 2", CS],
    ["TKA 60M spinal h/o off pump CABG", undefined],
    ["cath, possible CABG 60M GA", undefined],
    ["not emergent CABG 60M GETA", CPB],
    ["robotic lobectomy 60F GETA", TH],
    ["c/s 34F spinal mechanical AVR", CS],
    ["C/S 34F spinal had AVR", CS],
    ["c/s 34F spinal, CABG x1 SCAD 2020", CS],
    ["CABG 34F, c/s pending", CPB],
    ["crani 60M abscess, send c/s", IO],
    ["cancelled c/s 30F epidural", undefined],
    ["held c/s 30F epidural", undefined],
    ["epidural vs c/s 30F", undefined],
    ["was c/s now D&C 30F GA", undefined],
    ["was planned c/s, now D&C 30F GA", undefined],
    ["prior stat c/s, hernia 45F GA", undefined],
  ] as const)
    for (const f of buttons(text)) assert.equal(f.category, category, text);
  for (const f of buttons("bentall 2y ago hernia 60M GA")) assert.equal(f.ageBand, "12 to <65 years", "2y ago is no age");
  const board = (s: string) => parseBoardLine(s, [])?.category;
  for (const text of ["THA 70F spinal h/o CABG asa 3", "lap chole 45F s/p CABG GA", "TKA 70F GA prior craniotomy", "bentall 2019, hernia 60M GA", "CABG/AVR 2015, TKA 70F spinal", "cancelled c/s 30F epidural"])
    assert.equal(board(text), undefined, text);
  assert.equal(board("crani 60M GETA s/p CEA"), IO);
  for (const text of ["was planned c/s, now D&C 30F GA", "held c/s 30F epidural", "epidural vs c/s 30F"]) assert.equal(board(text), undefined, text);
  for (const text of ["s/p MI CABG/AVR 70M GETA", "CABG last case 60M GETA asa 4", "CABG pt 62M GETA asa 4", "CABG patient, GETA 62M", "no PSH CABG 70M GETA", "no known PMH CABG 60M GETA",
    "blood declined CABG 60M GETA", "1st case cancelled CABG 60M GETA", "OR 4\t0730\tCABG\t2026-12-22\t60 M\tGeneral", "CABG 34F, c/s pending"])
    assert.equal(board(text), CPB, text);
  for (const text of ["c/s pt G2P1 30F spinal", "neuraxial declined c/s 30F GA", "regional refused c/s 30F GA"]) assert.equal(board(text), CS, text);
  assert.equal(board("VATS lobectomy, hepatic lobectomy"), TH);
  for (const text of ["mechanical thrombectomy M1 via femoral", "thrombectomy M1 occlusion arterial line", "coiling Acomm, femoral access", "thrombectomy left ICA, L arm plegia", "coiling pt on dialysis"])
    assert.equal(board(text), "Intracerebral, endovascular", text);
  for (const text of ["AVF thrombectomy", "mechanical thrombectomy DVT femoral", "PE thrombectomy"]) assert.equal(board(text), undefined, text);
});

test("S-454: a nerve block is saved when the line gives one, and not when it is past, called off or one of two", () => {
  for (const text of [
    "TKA 70F spinal with block", "TKA 70F spinal w/ block", "TKA 70F spinal, then block", "TKA 70F spinal, block",
    "TKA 70F GA plus block", "TKA 70F GA post op block", "TKA 70F GA pacu block", "TKA 70F GA block 20 ml ropi",
    "TKA 70F GA, block 30 min", "circ 2yo GA penile block", "crani 50M GA scalp block",
    "rib fx 40M intercostal block GA", "hip fx 80F GA FI block", "shoulder scope 60M GA ISB hx COPD",
    "TKA 70F GA block hx CAD", "csection GA, block hx CEA", "shoulder 60M GA ISB or supraclav block", "shoulder 60M GA + ISB or SCB",
    "TKA 70F GA adductor or femoral block", "TKA 70F spinal femoral block or ACB", "shoulder 60M GA COPD hx ISB",
    "shoulder 60M GA ISB not stat", "shoulder 60M GA ISB refused blood", "TKA 70F GA + block ? asa 2",
  ])
    for (const f of buttons(text)) {
      assert.ok(hasBlock(f), text);
      assert.equal(f.anesthesia.length, 2, text);
    }
  for (const text of [
    "shoulder scope 60M GA w/o ISB", "shoulder scope 60M GA, prior ISB", "shoulder scope 60M GA h/o ISB",
    "shoulder scope 60M GA ISB x2 failed", "shoulder scope 60M GA ISB if time", "TKA 60F GA declined block",
    "shoulder 60M GA hx interscalene block", "shoulder 60M GA h/o femoral nerve block",
    "TKA 70F GA ACB if time", "TKA 70F GA ACB?", "TKA 70F GA adductor canal block if time", "TKA 70F GA adductor canal block?", "hip fx 80F GA fascia iliaca block?",
    "hip fx 80F GA PENG block if pain", "shoulder 60M GA interscalene block?", "TKA 70F GA ACB on standby", "ex lap 60M GETA consider bilateral TAP block",
    "ex lap 60M GETA no bilateral TAP block", "TKA 70F GA ISB in pacu if needed", "TKA 70F GA ACB maybe",
  ]) {
    for (const f of buttons(text)) assert.deepEqual(f.anesthesia, ["General"], text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia, ["General"], text);
  }
  // Two readings: the anesthesia type is left for the resident.
  for (const text of ["shoulder scope 60M GA or ISB", "shoulder scope 60M ISB or GA", "shoulder scope 60M ISB vs GA", "shoulder scope 60M GA vs ISB", "TKA 70F spinal vs GA"]) {
    for (const f of buttons(text)) assert.deepEqual(f.anesthesia, [], text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia, [], text);
  }
  for (const f of buttons("no spinal GA vs ISB EVAR 66 M")) assert.deepEqual(f.anesthesia, []);
  for (const f of buttons("TKA 70F refused spinal or epidural GETA")) assert.deepEqual(f.anesthesia, ["General"]);
});

test("S-454: a 'no', a 'backup' or an 'if' reaches the next technique or line, unless it speaks of a word between", () => {
  for (const [text, type] of [
    ["appy 23M no allergies GETA", "General"], ["45F lap chole possible open GA", "General"], ["c/s 30F GA refused neuraxial", "General"],
    ["TKA 70F GETA refused blood products", "General"], ["60M ex lap GETA glidescope available", "General"],
    ["45F lap chole GA difficult airway?", "General"], ["70F TKA spinal DNR?", "Spinal"], ["70F TKA no anticoagulation spinal", "Spinal"],
    ["60M ex lap GETA glidescope backup", "General"], ["60M ex lap cmac backup GETA", "General"], ["c/s 30F spinal backup GA", "Spinal"],
    ["c/s 30F spinal GA backup", "Spinal"], ["60M CABG perfusion standby GETA", "General"], ["60M lap chole CAD hx GETA asa 3", "General"],
    ["45F lap chole PONV hx GETA", "General"], ["70F TKA CAD hx spinal asa 3", "Spinal"], ["TKA 70F GA hx spinal", "General"],
    ["45F lap chole no regional GETA", "General"], ["45F lap chole no indication for spinal GA", "General"],
    ["shoulder 60M GA declined regional block", "General"], ["TKA 70F spinal if stable", undefined], ["TKA 70F GA?", undefined], ["ISB refused spinal, GA 60M shoulder", "General"],
    ["TKA 80F spinal not fit for GA", "Spinal"], ["TKA 80F spinal, not stable for GA", "Spinal"], ["TKA 80F spinal not safe for GA", "Spinal"],
    ["c/s 30F spinal no issues with GA", "Spinal"], ["c/s 30F spinal no family hx issues with GA", "Spinal"], ["c/s 30F GA not suitable for spinal", "General"],
    ["c/s 30F GA not amenable to spinal", "General"], ["TKA 70F spinal avoid heavy sedation", "Spinal"], ["TKA 70F spinal refuses all sedation", "Spinal"],
    ["c/s 30F spinal, possible urgent GA", "Spinal"], ["c/s 30F spinal, GA available", "Spinal"], ["c/s 30F spinal, GA contraindicated", "Spinal"],
    ["TKA 70F spinal, GA contraindicated", "Spinal"], ["TKA 70F spinal low threshold to convert to GA", "Spinal"], ["60M ex lap GETA cmac backup", "General"],
    ["GA block if time TKA 70F", "General"], ["OR 4 / 0730 / TKA / 70 F / No / General", "General"],
    ["appy 23M no problems GETA", "General"], ["appy 23M not emergent GETA", "General"], ["45F lap chole GA ETT or spinal", undefined],
    // A patient or a room that is ready, and a "No" in its own column.
    ["0730 OR 4 TKA 70F Spinal Ready", "Spinal"], ["0730 OR 4 TKA 70F General Available", "General"], ["c/s 36F, CSE pt ready", "Combined spinal-epidural"],
    ["OR 4\t0730\tTKA\t70 F\tNo\tGeneral", "General"], ["OR 4 | 0730 | TKA | 70 F | No | General", "General"], ["TKA / 70F / No / General", "General"],
  ] as const) {
    for (const f of buttons(text)) assert.deepEqual(f.anesthesia, type ? [type] : [], text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia, type ? [type] : [], text);
  }
  assert.deepEqual(parseBoardLine("OR 4  0730  TKA  70 F  No  General", [])?.anesthesia, ["General"]);
  const lines = (text: string) => buttons(text).map((f) => f.lines);
  for (const text of ["CABG 60M GETA COPD hx a-line", "ex lap 60M a-line glidescope backup"])
    for (const l of lines(text)) assert.deepEqual(l, ["Arterial line"], text);
  for (const text of ["ex lap 60M GETA no invasive a-line", "ex lap 60M GETA a-line in room ready", "ex lap 60M GETA consider CVL a-line",
    "CEA 72M GETA consider preinduction a-line", "CEA 72M GETA no preinduction a-line", "CEA 72M GETA a-line after induction if needed",
    "ex lap 60M GETA a-line intraop if unstable", "ex lap 60M GETA possible subclavian CVL", "ex lap 60M GETA no plan for R IJ CVL", "ex lap 60M GETA +/- a-line",
    "CEA 72M GETA a-line declined", "ex lap 60M GETA possible R IJ CVL", "ex lap 60M GETA a-line in ICU if unstable"])
    for (const l of lines(text)) assert.deepEqual(l, [], text);
  for (const f of buttons("ex lap 60M GETA possible intraop TEE")) assert.deepEqual(f.monitoring, []);
  for (const [text, type] of [["EGD, 81M, MH hx, aline declined CSE", "Combined spinal-epidural"], ["CEA 72M a-line declined GETA", "General"]] as const) {
    for (const f of buttons(text)) assert.deepEqual([f.lines, f.anesthesia], [[], [type]], text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia, [type], text);
  }
  for (const f of buttons("cesarean GA asa 3, COPD hx emergency")) assert.equal(f.emergency, true);
});

test("S-454: a hedge passes a level, a gauge and a \"with\", and a 'no' does not pass a whole phrase", () => {
  // [text, technique, lines, block]
  const G = "General", S = "Spinal", M = "MAC / sedation";
  const rows: [string, string[], string[], boolean][] = [
    // A number between them is no stop; only an age is.
    ["whipple 62M GETA possible T7-8 epidural", [G], [], false], ["whipple 62M GETA no T7-8 epidural", [G], [], false],
    ["ex lap 60M GETA no 20g a-line", [G], [], false], ["ex lap 60M GETA consider 7Fr RIJ CVL", [G], [], false],
    ["ex lap 60M GETA possible 9Fr cordis", [G], [], false], ["TKA 62M GETA possible 15 cc ISB", [G], [], false],
    // What comes with a hedged technique is as unsure as it is.
    ["EGD 72M MAC, possible GA with a-line", [M], [], false], ["EGD 72M MAC, possible GETA w/ a-line", [M], [], false],
    ["EGD 72M MAC, consider GETA plus a-line", [M], [], false], ["EGD 72M MAC, consider GETA then a-line", [M], [], false],
    ["TAVR 85M MAC, possible conversion to GA with CVL", [M], [], false], ["TKA 70F spinal, consider GA with ACB", [S], [], false],
    // A short form and the word "block".
    ["TKA 70F GETA ACB block if time", [G], [], false], ["TKA 70F GETA ACB block?", [G], [], false],
    ["shoulder 60M GETA ISB block if time", [G], [], false], ["shoulder 60M GETA ISB block prn", [G], [], false],
    ["TKA 70F GETA ACB block", [G], [], true], ["shoulder 60M GETA ISB block", [G], [], true],
    // The spinal's own block.
    ["c/s 30F spinal, block patchy", [S], [], false], ["c/s 30F epidural, block one sided", ["Epidural"], [], false],
    ["TURP 70M spinal, block wearing off", [S], [], false], ["TKA 70F spinal, block asa 3", [S], [], true],
    ["knee scope 30M nerve block available", [], [], false], ["labor 28F epidural available", [], [], false],
    ["hip fx 80F GA poss FI block", [G], [], false], ["TKA 70F GA poss postop block", [G], [], false],
    // A plain technique after a "no", a "can't", a backup or a setup of something else.
    ["mastectomy 50F no BP left arm GETA", [G], [], false], ["lap chole 45F no chest pain or SOB GETA", [G], [], false],
    ["lap chole 45F no known cardiac disease GETA", [G], [], false], ["hernia 60M can't lie flat GETA", [G], [], false],
    ["hernia 60M cannot lie flat GETA", [G], [], false], ["MRI 6M can't hold still GA", [G], [], false],
    ["hernia 50M didn't take metoprolol GETA", [G], [], false], ["appy 23M GETA VL backup", [G], [], false],
    ["appy 23M GETA fiberoptic backup", [G], [], false], ["spine fusion 60M GETA prone setup", [G], [], false],
    ["CABG 65M GETA a-line cell saver setup", [G], ["Arterial line"], false],
    ["TURP 70M not a good candidate for GA, MAC", [M], [], false],
    ["TKA 63F no drips GETA", [G], [], false], ["T&A 41F no stairs GETA", [G], [], false], ["hernia 50M no latex spinal", [S], [], false],
    // What the patient wants is the plan.
    ["TKA 70F pt wants spinal", [S], [], false], ["labor 28F wants epidural", ["Epidural"], [], false],
  ];
  for (const [text, type, lines, block] of rows)
    for (const f of buttons(text)) {
      const nerve = (x: string) => /nerve block/i.test(x);
      assert.deepEqual(f.anesthesia.filter((x) => !nerve(x)), type, text);
      assert.deepEqual(f.lines, lines, text);
      assert.equal(f.anesthesia.some(nerve), block, text);
    }
  for (const text of ["TKA 63F no drips GETA", "T&A 41F no stairs GETA"]) assert.deepEqual(parseBoardLine(text, [])?.anesthesia, ["General"], text);
});

test("S-454: a hedged or past ASA class is asked, and its number is never the age", () => {
  for (const text of [
    "TKA 70F spinal maybe asa 3", "TKA 70F spinal possible asa 3", "TKA 70F spinal prob asa 3", "TKA 70F spinal likely asa 3",
    "TKA 70F spinal ?asa 3", "TKA 70F spinal prior asa 3", "TKA 70F spinal was asa 3", "TKA 70F spinal asa 3,4",
    "TKA 70F spinal asa 3 and 4", "TKA 70F spinal asa 3 & 4", "TKA 70F spinal asa 3 ~4", "TKA 70F spinal asa 3 possibly 4",
    "TKA 70F spinal asa 2, maybe 3", "TKA 70F spinal asa 2->3", "Whipple asa 2 (3?) 28F", "asa 3-4 F 70 TKA",
    "AKA asa 3-4 M 70yo GA", "TKA 70F spinal asa 3 or 4 F", "TKA 70F spinal asa 3 +/- 4", "TKA 70F asa 2-3 18g PIV spinal",
    "lap chole 45F GA asa 2 or maybe 3", "lap chole 45F GA asa 2, possibly 3 GETA",
  ])
    for (const f of buttons(text)) assert.equal(f.asa, "?", text);
  for (const [text, asa] of [["TKA 70F asa 3, 2 PIVs", 3], ["EGD 60M MAC asa 3 and 2 18g PIVs", 3], ["TKA 70F asa 3 and 2 grams TXA spinal", 3], ["T&A asa 2, 5 F", 2], ["AAA? asa 4 70M GETA", 4]] as const)
    for (const f of buttons(text)) assert.equal(f.asa, asa, text);
  for (const [text, asa] of [["TKA asa 3 F 70 spinal", 3], ["AKA asa 4 M 82 GA", 4], ["asa 3 or 4 F 70 TKA", "?"]] as const) {
    for (const f of buttons(text)) assert.deepEqual([f.ageBand, f.asa], ["?", asa], text);
    assert.equal(parseBoardLine(text, [])?.ageBand, undefined, text);
  }
  for (const text of ["TKA 70F asa3 or 4", "TKA 70F asa 3 or 4", "TKA 70F prob asa 3"])
    assert.equal(boardAsa(parseBoardLine(text, [])!.label), undefined, text);
  assert.equal(boardAsa(parseBoardLine("TKA 70F asa 3", [])!.label)?.patch.asa, 3);
});

test("S-454: 'R IJ MAC' is sedation for a line case and an introducer beside a general anesthetic", () => {
  for (const text of ["permacath 60F R IJ MAC", "port 60F right IJ MAC", "tunneled line 60F LIJ MAC asa 3", "vascath 60F RIJ MAC"]) {
    for (const f of buttons(text)) assert.deepEqual([f.anesthesia, f.lines], [["MAC / sedation"], []], text);
    assert.deepEqual(parseBoardLine(text, [])?.anesthesia, ["MAC / sedation"], text);
  }
  // A big case with no technique written: the introducer, and the type is asked.
  for (const text of ["esophagectomy 65M asa 3 RIJ MAC", "Whipple 65M asa 3 R IJ MAC", "liver transplant 55M asa 4 RIJ MAC"])
    for (const f of buttons(text)) assert.deepEqual([f.anesthesia, f.lines], [[], ["Central venous catheter"]], text);
  for (const text of ["R IJ MAC 60M CABG GETA", "CABG 60M GETA R IJ MAC"])
    for (const f of buttons(text)) assert.deepEqual([f.anesthesia, f.lines], [["General"], ["Central venous catheter"]], text);
});

test("S-454: an imported ASA cell that leaves the class open is not given, and the note says so", () => {
  const row = (cell: string) => {
    const { draft } = readCaseList(`Date,Age,ASA,Procedure,Anesthesia\n12/20/2026,45,"${cell}",TKA,Spinal`, [], ctx).rows[0];
    assert.equal(draft.kind, "procedure");
    return draft as Extract<typeof draft, { kind: "procedure" }>;
  };
  for (const cell of ["3-4", "2 or 3", "3?", "2/3", "3 vs 4", "1-2", "maybe 3", ""]) {
    assert.match(row(cell).reconcile!.join(), /confirm ASA and the rest/, cell);
    assert.equal(row(cell).asa, 2, `${cell}: the form's placeholder, as for an empty cell`);
  }
  for (const [cell, asa, emergency] of [["3", 3, false], ["ASA 3", 3, false], ["4E", 4, true], ["P3", 3, false], ["3.0", 3, false], ["3 - severe systemic disease", 3, false]] as const) {
    assert.deepEqual([row(cell).asa, row(cell).emergency], [asa, emergency], cell);
    assert.match(row(cell).reconcile!.join(), /check the rest of the form/, cell);
  }
});
