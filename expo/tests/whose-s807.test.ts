/**
 * S-807, S-808: on a page that an older Gas started from a pasted note, and on a case from a board, a later note about a relative, a
 * donor or the next patient gives neither weight nor age. A blank is safer than somebody else's number. Synthetic lines.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import { isPlanned, parseBoardLine, planFromLines } from "../content/acgme/board";
import { plannedForLog } from "../content/acgme/planToCase";
import { caseMeasures } from "../content/caseSizing";
import { addPlanText, enrichFromPlan, fromPlanned, startFromPlan, startFromText, withTyped, type GasCase } from "../content/caseWorkspace";
import { readCapture, readOnto } from "../features/capture/readCapture";

const CTX = { today: "2026-12-01", yearInProgram: 1 as const, site: "Main OR", attending: "Usual" };
const NOW = new Date(0);
const none = () => undefined;
const same = (x: string) => x;

function pasted(text: string): GasCase {
  const { parsed } = readCapture(text, [], { kind: "note" });
  const p = plannedForLog(parsed, {}, CTX, CTX.today, new Set());
  return { ...fromPlanned(p, NOW), ...startFromPlan(p.draft, parsed, "plan", "c", NOW, none, same) };
}
function typed(text: string): GasCase {
  const { parsed } = readCapture(text, []);
  return withTyped(startFromText(parsed.clean, CTX.today, { yearInProgram: 1, site: "" }, [], "c", NOW, none, same, () => [], text)!.case, parsed.fields);
}
const plannedOn = (text: string) => planFromLines(readCapture(text, [], { kind: "board" }).rows, CTX.today, { yearInProgram: 1, site: "" })[0];
const board = (text: string) => fromPlanned(plannedOn(text), NOW);
/** A board case from before S-808: its band, and no age. */
const olderBoard = (text: string): GasCase => { const { typed: _, ...c } = board(text); return c; };
const add = (c: GasCase, note: string) => enrichFromPlan(c, readOnto(c, readCapture(note, [], { kind: "note" }), note), "plan", NOW, none, same).case;
/** The page as a Gas from before planRead kept it: only the text without its names. */
function older(c: GasCase): GasCase {
  const { planRead: _, ...page } = c;
  return { ...page, history: c.history.map(({ plan: __, ...e }) => e) };
}
const addedThere = (c: GasCase, note: string) => older(addPlanText(c, readCapture(note, [], { kind: "note" }).parsed.clean, "plan", NOW, "").case);
const said = (c: GasCase) => [caseMeasures(c).weightKg, caseMeasures(c).ageMonths];

test("S-807: a relative who lost the word for it gives an older page no weight and no age", () => {
  for (const [first, months, notes] of [
    ["T&A 6yo", 72, ["foster sister 9yo 30 kg", "foster mom small, 45 kg", "foster mom Ruth, 89 kg", "stepmom 44F 89 kg", "foster mom Ruth, wt 89 kg"]],
    ["TKA 70M", 840, ["foster mom Ruth, 89 kg", "foster mom small, 45 kg", "stepson 40M 90 kg"]],
  ] as const)
    for (const note of notes) {
      // Added later on the older Gas, and pasted with the case, on its own line or not.
      for (const page of [addedThere(older(pasted(first)), note), older(pasted(`${first}\n${note}`)), older(pasted(`${first}, ${note}`))]) {
        // Nor once this Gas adds to it. "[NAME] 44F" on its own line may be a second patient: then the age is not known either.
        // In "T&A 6[NAME] 44F" the name took the end of his age.
        const age = /6\[NAME\]|[^\n]\n\[NAME\] 44F/.test(page.planText!) ? undefined : months;
        for (const c of [page, add(page, "NPO since midnight")]) assert.deepEqual(said(c), [undefined, age], `${page.planText}`);
      }
    }
});

test("S-807: an older page keeps the patient's own weight", () => {
  for (const [first, notes, kg, months] of [
    ["T&A 6yo 20 kg", ["foster mom Ruth, 89 kg"], 20, 72],
    ["TKA 70M", ["wt 84 kg"], 84, 840],
    ["TKA 70M", ["NPO since midnight", "wt 84 kg today"], 84, 840],
    ["TKA 70M 82 kg", ["foster mom Ruth, 89 kg", "2 PIVs"], 82, 840],
    ["Smith 6yo T&A 20 kg", [], 20, 72],
    ["Smith 60M CABG 80 kg", ["TEE"], 80, 720],
    ["45M TKA, Dr. Okafor, GETA, ASA 3, 82 kg", [], 82, 540],
    ["45M TKA with Dr. Okafor, wt 82 kg today", [], 82, 540],
    // The age and the weight stand in a later part of the same note.
    ["Preop note\n\n70M TKA\n\nHTN, wt 82 kg", [], 82, 840],
    ["Preop note\n\nwt 82 kg", [], 82, undefined],
  ] as const) {
    const page = notes.reduce<GasCase>((c, note) => addedThere(c, note), older(pasted(first)));
    assert.deepEqual(said(page), [kg, months], `${page.planText}`);
    assert.deepEqual(said(add(page, "NPO since midnight")), [kg, months], `${page.planText}`);
  }
});

const OTHERS = [
  ["kidney transplant 45M", 540, ["donor 40F 60 kg", "donor 60 kg", "living donor, 40M, 60 kg", "60 kg donor", "40F donor, 60 kg", "donor is 40F, 60 kg", "donor: brother 45M 90 kg"]],
  ["donor nephrectomy 40F", 480, ["recipient 45M 90 kg", "recipient, 90 kg"]],
  ["EGD 55M", 660, ["next pt 60F 70 kg", "next pt 70 kg", "next patient 55F, 70 kg", "next case: EGD 55M 70.5 kg", "another pt 55M 70 kg"]],
  ["T&A 6yo", 72, ["sibling 5 yo 19 kg", "5 yo sibling sick", "brother is 5 yo", "sister 4F", "twin brother 6yo 21 kg", "older sister, 9 yo, 30 kg", "5 yo little brother here"]],
  ["hernia repair 2 mo old", 2, ["brother 14 mo", "sister 4yo 17 kg"]],
] as const;

test("S-808: a donor, the next patient or a sibling gives a case from a board no weight and no age", () => {
  for (const [first, months, notes] of OTHERS)
    for (const note of notes) {
      for (const start of [board, typed, pasted]) assert.deepEqual(said(add(start(first), note)), [undefined, months], `${first} + ${note}`);
      // Of a case from before, only the band is known.
      assert.deepEqual(said(add(olderBoard(first), note)), [undefined, undefined], `older board: ${first} + ${note}`);
    }
});

test("S-808: the patient's own words in a later note still count", () => {
  for (const [first, note, kg] of [
    ["EGD 55M", "55M 70 kg", 70], ["EGD 55M", "wt 70 kg", 70], ["T&A 6yo", "6yo 20 kg, brother 5 yo sick", 20], ["T&A 6yo", "wt 20 kg, twin sister at bedside", 20],
    ["kidney transplant 45M", "82 kg, donor kidney at 1300", 82], ["EGD 55M", "70 kg. next pt 60F 80 kg", 70], ["skin graft 45M", "82 kg, donor site thigh", 82], ["donor nephrectomy 40F", "donor 60 kg", 60],
    ["liver transplant 60M", "donor liver on ice, wt 91 kg", 91], ["kidney transplant 45M", "living donor kidney from wife, pt 82 kg", 82], ["EGD 55M", "other case cancelled, 88 kg today", 88],
    ["TURP 71M", "second case, 82 kg", 82], ["T&A 6yo", "mom, 20 kg", 20],
  ] as const)
    for (const start of [board, typed, pasted, olderBoard]) assert.equal(said(add(start(first), note))[0], kg, `${first} + ${note}`);
});

test("S-808: a case from a board has its age, as a typed one, and never one over 89 or of two patients", () => {
  for (const [line, months] of [["T&A 4yo 17 kg", 48], ["0730 OR 4 TKA 70M spinal", 840], ["TEF repair 2 day old", 0], ["hernia repair 14 wk old", 3], ["C/S 31F 39 wks", 372], ["EGD", undefined], ["C/S 32F spinal, donor 58F egg", undefined]] as const) {
    assert.equal(said(board(line))[1], months, line);
    assert.ok(isPlanned(JSON.parse(JSON.stringify([plannedOn(line)]))));
  }
  for (const line of ["hip fx 92F 60 kg", "hip fx 94 yo F"]) {
    assert.equal(said(board(line))[1], undefined, line);
    assert.doesNotMatch(JSON.stringify([board(line), parseBoardLine(line, [])]), /9[24] ?(?:F|yo)/, line);
  }
  // The resident sets another band: the age that was read is not the patient's.
  const c = board("EGD 55M"), other = { ...c, draft: { ...c.draft, ageBand: "3 to <12 years" as const } };
  assert.deepEqual(said(other), [undefined, undefined]);
  assert.deepEqual(said(add(other, "NPO since midnight")), [undefined, undefined]);
});

test("S-808: another case, a donor's organ or a relative only spoken with takes no weight away", () => {
  for (const [first, note, kg] of [
    ["kidney transplant 45M", "ESRD, deceased donor kidney, 82 kg, A line", 82], ["kidney transplant 45M", "deceased donor, wt 82 kg", 82], ["kidney transplant 45M", "DDKT, donor 24M MVC, pt 82 kg", 82],
    ["heart transplant 55M", "donor heart ETA 0400, wt 90 kg, EF 15%", 90], ["burn debridement 35M", "donor-site pain, 90 kg", 90], ["EGD 55M", "2nd case, wt 70 kg", 70],
    ["EGD 55M", "next case at 1000, wt 70 kg", 70], ["EGD 55M", "next case is a TKA, this pt 70 kg", 70], ["T&A 6yo", "spoke with mom, wt 20 kg", 20], ["T&A 6yo", "MH in brother, wt 20 kg", 20],
    ["T&A 6yo", "20 kg 6yo brother of 9yo", 20], ["CABG 64M", "DM x 20 yrs, 95 kg", 95], ["PE tubes 18 mo", "1yo 11 kg", 11],
  ] as const)
    for (const start of [board, typed, pasted]) assert.equal(said(add(start(first), note))[0], kg, `${first} + ${note}`);
  for (const [first, note] of [
    ["kidney transplant 45M", "deceased donor, 24M 60 kg"], ["kidney transplant 45M", "donor O+, 60 kg"], ["EGD 55M", "next case TKA, 70 kg"], ["EGD 55M", "next case moved up, 60F 70 kg"], ["T&A 6yo", "here with foster mom, 45 kg"],
  ] as const)
    for (const start of [board, typed, pasted]) assert.equal(said(add(start(first), note))[0], undefined, `${first} + ${note}`);
});

test("S-808: a board line's age is kept only where nothing else on the line could be it", () => {
  for (const line of ["foley 16F, TURP 74M", "0730\t3\tF\t66\tTKA", "2 M 71 CABG"]) assert.equal(said(board(line))[1], undefined, line);
  // S-819: a duration is read as one, so the age beside it is sure.
  for (const [line, months] of [["T&A 8M, snoring x 4 yrs", 96], ["lap chole 45F, smoker 20 yrs", 540], ["HTN 10 yrs, TKA 66 yo F", 792]] as const) assert.equal(said(board(line))[1], months, line);
  // The band the resident sets wins after a note too.
  for (const start of [board, typed]) {
    const c = add(start("EGD 55M"), "wt 82 kg");
    assert.deepEqual(said({ ...c, draft: { ...c.draft, ageBand: "3 to <12 years" } }), [82, undefined]);
  }
});

test("S-807: on an older page a surgeon, a number before a name or a relative's age elsewhere takes nothing away", () => {
  for (const [text, kg, months] of [
    ["70M TURP with Dr. Shah, spinal, 92 kg", 92, 840], ["58F lap chole. Seen by Dr. Patel in clinic, wt 84 kg", 84, 696], ["MP 3 Smith 70M TKA 92 kg", 92, 840], ["70M TKA 92 kg spinal L3-4 Dr. Okafor", 92, 840],
    ["58F lap chole\n\nmother died age 60 of MH\n\nwt 84 kg", 84, 696], ["8yo appy\n\nsib had MH at age 5\n\nwt 30 kg", 30, 96], ["6yo T&A\n\nstepmom 44F\n\n89 kg", undefined, 72],
    ["Endo 2 Smith 55M EGD 102 kg", 102, 660],
  ] as const) assert.deepEqual(said(older(pasted(text))), [kg, months], text);
});

test("S-818: somebody else's weight on the first line of a case is not the patient's; a teenager's sibling gives no age", () => {
  for (const line of ["kidney transplant 45M, donor 40F 60 kg", "donor nephrectomy 40F, recipient 45M 90 kg", "EGD 55M. next case TKA 60F 70 kg", "T&A 6yo, brother, 9 yo, 30 kg", "6yo T&A w/ stepmom, 45 kg"])
    for (const start of [typed, pasted]) assert.equal(said(start(line))[0], undefined, line);
  assert.equal(said(typed("living donor kidney transplant 45M 82 kg"))[0], 82);
  for (const start of [typed, pasted, board]) assert.deepEqual(said(add(start("lap appy"), "15F, sister 12 yo here, 58 kg")), [58, 180]);
});

test("S-808: a donor's numbers go with a relative, another age or a weight beside; one not there yet takes nothing away", () => {
  for (const [first, note, kg] of [
    ["kidney transplant 45M", "donor kidney from sister, 60 kg", undefined], ["liver transplant 9 mo old", "donor lobe from mom, 62 kg", undefined], ["kidney transplant 45M", "donor kidney from sister, pt 82 kg", 82],
    ["heart transplant 55M", "awaiting donor, 90 kg", 90], ["heart transplant 55M", "donor accepted, wt 90 kg", 90], ["ACL reconstruction 17M", "donor hamstring, 75 kg", 75],
    ["T&A 6yo", "brother 9yo going next, 30 kg", undefined], ["T&A 6yo", "sis 40 kg", undefined], ["scoliosis PSF 14F", "here w/ mom, 48 kg", 48],
    ["EGD 55M", "other pt no show, 70 kg", 70], ["EGD 55M", "next case ready, 60 kg", undefined], ["CABG 64M", "HTN 20 yrs, 95 kg", 95],
    ["mastectomy 52F", "chemo then 6 wks XRT, 70 kg", 70], ["TKA 70M", "last case 2 yrs ago easy tube, 95 kg", 95], ["kidney transplant 45M", "living related donor, wt 82 kg", 82],
    ["lung transplant 60F", "donor bronch ok, wt 58 kg", 58], ["PE tubes 18 mo old", "sick sib, 11 kg", 11], ["scoliosis PSF 14F", "w/ mom + dad, 48 kg", 48], ["cysto 63F", "add on after other case, 77 kg", 77],
  ] as const)
    for (const start of [board, typed, pasted]) assert.equal(said(add(start(first), note))[0], kg, `${first} + ${note}`);
  for (const line of ["DDKT, donor 24M", "TKA, next pt 58F", "T&A, brother 9yo done today", "18m PE tubes"]) assert.equal(said(board(line))[1], undefined, line);
  // S-819: with the sex after it, "9m" can only be months.
  assert.equal(said(board("9m F hernia"))[1], 9);
});

test("S-818: a first line about a donor, tomorrow's case or an adult with a child keeps the patient's weight", () => {
  for (const [line, kg] of [
    ["next case 70M TKA 92 kg", 92], ["25M fem nail, next case, 80 kg", 80], ["organ donor 24M 75 kg", 75], ["45M hernia, prior kidney donor, 82 kg", 82], ["OLT 58M, DCD donor, MELD 34, 95 kg", 95],
    ["28F lap appy, son 3 mo, 70 kg", 70], ["PSF 14F w/ mom, 48 kg", 48], ["TKA 70M; next 58F lap chole 84 kg", undefined], ["6yo T&A, sis 40kg", undefined],
  ] as const) for (const start of [typed, pasted]) assert.equal(said(start(line))[0], kg, line);
  assert.deepEqual(said(typed("45F lap chole, T&A age 6, 82 kg")), [82, 540]);
});

test("S-807: a long line about other patients is read in time", () => {
  const page = { ...older(pasted("TKA 70M")), planText: "donor 40F 60 kg, ".repeat(350) };
  const from = process.cpuUsage();
  caseMeasures(page);
  assert.ok(process.cpuUsage(from).user < 1_500_000);
});
