/**
 * S-807, S-808: on a page that an older Gas started from a pasted note, and on a case from a board, a later note about a relative, a
 * donor or the next patient gives neither weight nor age. A blank is safer than somebody else's number. Synthetic lines.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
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
