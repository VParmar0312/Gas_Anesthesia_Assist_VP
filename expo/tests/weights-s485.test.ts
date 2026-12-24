/**
 * S-485: sixty synthetic lines, each with the patient's weight or none (tests/fixtures/weights-s485.json, answers written
 * before the code). Two people, or two kinds of weight, with nothing to say which is the patient's now: none.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findWeightKg } from "../content/acgme/parsePlan";
import lines from "./fixtures/weights-s485.json";

test("S-485: each of sixty lines gives the patient's weight now, or none", () => {
  assert.equal(lines.length, 60);
  assert.deepEqual(lines.map(([text]) => [text, findWeightKg(text as string)?.[0] ?? null]), lines);
});

test("S-485: words that only look like another person or an earlier weight do not take the patient's away", () => {
  for (const [text, kg] of [
    ["45M lap chole 82 kg, brother had MH", 82], ["6 yo here with dad, 20 kg", 20], ["6 yo son 20 kg", 20], ["45M 82 kg MI 2 years ago", 82],
    ["82 kg s/p CABG 3 months ago", 82], ["liver resection 82 kg", 82], ["58F kidney transplant 63 kg", 63], ["8 mo liver transplant 7 kg", 7],
    ["87yoF - face lift - Wt: 77 kg (170 lb)", 77], ["45M living kidney donor 70 kg, recipient 82 kg", 70], ["wants to get down to 90 kg, 120 kg", 120],
  ] as const)
    assert.equal(findWeightKg(text)?.[0], kg, text);
});

test("S-485: \"down to 90 kg\" is the weight now only where it is said; an aim never is", () => {
  for (const [text, kg] of [
    // An aim beside the weight now.
    ["45F 120 kg, target is down to 90 kg", 120], ["45F 120 kg, plan is down to 90 kg", 120], ["45F 120 kg sleeve gastrectomy. Down to 90 kg goal", 120],
    ["45F 120 kg, diet for 6 months, down to 90 kg by summer", 120], ["Wt 120 kg (down to 90 kg before TKA per ortho)", 120],
    ["BMI 44, 120 kg. Must lose weight, down to 90 kg, before listing", 120], ["45F sleeve gastrectomy 120 kg, down to 90 kg is her aim", 120],
    ["45F 120 kg\nDown to 90 kg by summer", 120], ["Down to 90 kg is the aim, wt 120 kg", 120],
    // Said to be now.
    ["45F 120 kg last year, now down to 90 kg", 90], ["45F 120 kg, now down to 90 kg", 90], ["Currently down to about 90 kg", 90], ["was 120 kg now down to 90 kg", 90],
    // Which one is now, or whose it is, is not said for sure.
    ["45F 120 kg down to 90 kg", undefined], ["45F 120 kg today down to 90 kg by June", undefined], ["45F 120 kg, weight is down to 90 kg", undefined],
    ["45F TKA, down to 90 kg from 120 kg", undefined], ["EDW now down to 70 kg, wt 75 kg", undefined], ["EDW 73 kg, now down to 70 kg, wt 75 kg", undefined],
    ["dad now down to 100 kg, 6 yo 21 kg", undefined], ["goal now down to 90 kg, 45F 120 kg", undefined],
    // The label after the number, or another number that is said to be now, settles it.
    ["45F 120 kg, now down to 90 kg goal", 120], ["EDW now down to 70 kg, 73 kg today", 73],
  ] as const)
    assert.equal(findWeightKg(text)?.[0], kg, text);
});

test("S-485: a donor's weight is never a child's, and a rule's or a bed's number is nobody's", () => {
  for (const [line, kg] of [
    ["pediatric kidney transplant, recipient 25 kg, donor (father) 90 kg", undefined],
    ["5 yo kidney tx, donor is dad, 90 kg", undefined],
    ["5 yo kidney tx, 90 kg dad is donor", undefined],
    ["5 yo 21 kg kidney tx, donor is dad, 90 kg", 21],
    ["5 yo kidney tx, donor is dad 90 kg; wt 21 kg", 21],
    ["45M 82 kg kidney tx, deceased donor", 82],
    ["45M kidney tx, deceased donor, 82 kg", 82],
    ["cefazolin 3 g if >120 kg, TKA 66F", undefined],
    ["TKA 66F 82 kg, cefazolin 3 g if > 120 kg", 82],
    ["weight limit of the bed 300 kg, 66F 180 kg TKA", 180],
  ] as const) assert.equal(findWeightKg(line)?.[0], kg, line);
});
