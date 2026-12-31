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
    ["goal now down to 90 kg, 45F 120 kg", undefined],
    // S-820: no 6-year-old weighs 100 kg, so 21 kg is the child's.
    ["dad now down to 100 kg, 6 yo 21 kg", 21],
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

test("S-485: a rule in words, a range and another's weight are not the patient's; a donor named in the operation leaves the child's", () => {
  for (const [line, kg] of [
    // Rules.
    ["if under 50 kg give cefazolin 1 g, 45F TKA", undefined], ["45F 82 kg TKA, cefazolin 1 g if under 50 kg", 82],
    ["cefazolin 3 g if over 120 kg, 45F TKA", undefined], ["cefazolin 3 g for 120 kg or more, 45F TKA", undefined],
    ["cefazolin 2 g (3 g if at least 120 kg), 45F 82 kg TKA", 82], ["use size 4 LMA above 50 kg, 45F 62 kg", 62],
    // From one weight to another, and a range.
    ["110 kg > 95 kg after sleeve, 45F panniculectomy", undefined], ["45F 80-85 kg", undefined], ["LMA 4 for 50 to 70 kg, 45F knee scope", undefined],
    ["ASA 3 - 82 kg", 82],
    // The donor's, whoever the line is about.
    ["recipient 82 kg, donor (father) 90 kg", undefined], ["donor is dad, 90 kg, recipient 82 kg", undefined], ["45M kidney tx 82 kg, donor (father) 90 kg", 82],
    // The child's own operation.
    ["5 yo living donor kidney transplant 18 kg", 18], ["pediatric deceased donor kidney transplant 18 kg", 18], ["8 mo living donor liver transplant 7 kg", 7],
    ["6 yo burn, skin graft, donor site left thigh, 21 kg", 21], ["6 yo burn 21 kg with donor site back", 21],
    ["5 yo living donor kidney transplant, dad 90 kg", undefined], ["5 yo living donor kidney transplant, 90 kg dad", undefined],
    ["5 yo living donor kidney transplant, uncle, 90 kg", undefined], ["5 yo living donor kidney transplant from dad, 90 kg", undefined],
    // Who said it, and operations that are called a lift.
    ["70M hip fx, weight from wife: 82 kg", 82], ["per wife 82 kg, 70M hip fx", 82], ["72F Brazilian butt lift 90 kg", 90],
    ["78 kg, not to lift more than 5 kg", 78], ["now down to 70 kg goal 45M 82 kg", undefined],
  ] as const) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-651: a line that opens with a newborn never gets the mother's weight, whatever it says of the birth", () => {
  const lines: [string, number | undefined][] = [
    ["neonate TEF 3.1 kg, mom G2P1 85 kg", 3.1],
    ["2 day old 2.6 kg TEF, C-section delivery, mom 85 kg", 2.6],
    ["newborn 3.1 kg myelomeningocele, maternal weight 85 kg, C/S", 3.1],
    ["newborn gastroschisis 2.3 kg, mother 70 kg postpartum", 2.3],
    ["neonatal gastroschisis 2.2 kg, mom C/S 78 kg", 2.2],
    ["infant 5 kg inguinal hernia, mom 61 kg breastfeeding postpartum", 5],
    ["1 day old CDH repair 2.9 kg, mom 33F G3P2 85 kg", 2.9],
    ["newborn TEF, mom 85 kg C/S", undefined],
    // About the mother still.
    ["twins 2.1 kg and 2.4 kg, mom 80 kg for C-section", 80],
    ["G2P1 mom 85 kg baby 3.4 kg", 85],
    ["32F G2P1 repeat C/S 88 kg, newborn 3.4 kg", 88],
    ["C-section, neonate expected 3 kg, mom 95 kg", 95],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-651: a newborn's line is the newborn's wherever the word stands, and a mother's line stays hers", () => {
  const lines: [string, number | undefined][] = [
    ["baby boy 2.9 kg TEF, mom G2P1 85 kg", 2.9],
    ["baby girl 3.1 kg gastroschisis, mother postpartum 82 kg", 3.1],
    ["TEF repair newborn 3.1 kg, mom C/S 85 kg", 3.1],
    ["PDA ligation 1.1 kg neonate, mom C-section 85 kg", 1.1],
    ["0730 newborn 2.2 kg gastroschisis, mom C/S 77 kg", 2.2],
    ["preemie 1.4 kg PDA ligation, mom C-section 80 kg", 1.4],
    ["ex 26 wk 2.4 kg RIH, mom postpartum 71 kg", 2.4],
    ["6 wk pyloric stenosis 4.0 kg, mom postpartum 80 kg", 4],
    ["9 mo hernia 8.5 kg, mom postpartum 70 kg", 8.5],
    ["newborn 3 kg TEF, G2P1 85 kg C/S", 3],
    ["newborn TEF, G2P1 85 kg C/S", undefined],
    ["newborn TEF\nmom C/S\n85 kg", undefined],
    // The mother's still.
    ["baby breech 3.4 kg, C/S mom 80 kg", 80],
    ["32 wk IUGR baby 1.4 kg, C/S 71 kg", 71],
    ["prior baby 9 lb, TOLAC 90 kg", 90],
    ["38 wks labor epidural 88 kg baby 3.3 kg", 88],
    ["6 wk postpartum lap chole 77 kg", 77],
    ["postpartum BTL 82 kg, newborn 3.4 kg healthy", 82],
    ["2 week old C/S wound infection 82 kg washout", 82],
    ["2 wk nausea lost 5 kg, 34F pregnant 62 kg appy", 62],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-652: more rules in words give no weight", () => {
  for (const line of ["acetaminophen 1 g over 50 kg", "heparin for anyone heavier than 80 kg", "80 kg and up get 2 tabs"])
    assert.equal(findWeightKg(line), undefined, line);
  assert.equal(findWeightKg("acetaminophen 1 g over 50 kg, pt 62 kg")?.[0], 62);
});

test("S-652: a donor's own case and a number for anybody give no weight; the patient's own beside them stays", () => {
  const lines: [string, number | undefined][] = [
    ["dad 90 kg donating kidney to 20 kg son, donor nephrectomy", undefined],
    ["living related donor hepatectomy, donor 68 kg, recipient child 12 kg", undefined],
    ["34F lap donor nephrectomy 66 kg (145 lb)", 66],
    ["7yo living donor kidney transplant 18 kg, donor (father) 90 kg", 18],
    ["standard 70 kg adult", undefined],
    ["max dose for 70 kg adult is 490 mg", undefined],
    ["dose cap at 70 kg", undefined],
    ["up to 100 kg", undefined],
    ["minimum weight 40 kg for this device", undefined],
    ["52M TKA 98 kg, cefazolin 3 g if weight over 120 kg", 98],
    ["6 yo T&A standard GETA 21 kg", 21],
    ["45F, average build, 70 kg", 70],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-651: a newborn named beside its mother, with no operation of its own, leaves the line hers", () => {
  const lines: [string, number | undefined][] = [
    ["Newborn 3.2 kg delivered. 34F c-section 80 kg", 80],
    ["Newborn 3.2 kg to NICU. 34F PPH D&C 80 kg", 80],
    ["Newborn 3.4 kg, 34F PPD1 BTL 80 kg", 80],
    ["Infant 3.4 kg at bedside, 34F PPD1 BTL 80 kg", 80],
    ["Baby out 0312, 3.4 kg, Apgars 9/9. Mother C/S 80 kg", 80],
    ["D&C for retained POC, newborn 3.4 kg, 34F 80 kg", 80],
    ["Newborn in NICU. 34F PPD2 BTL 80 kg", 80],
    ["Breastfeeding infant. 34F lap appy 80 kg", 80],
    ["Lap chole, breastfeeding infant, 31F 77 kg", 77],
    ["Lap chole, newborn at home, 31F 77 kg", 77],
    // The newborn's operation is named: still the newborn's.
    ["TEF repair newborn 3.1 kg, 34F mom C/S 85 kg", 3.1],
    ["CDH repair infant 2.9 kg, mother G1P1 77 kg", 2.9],
    ["PDA ligation preemie 1.2 kg, 31F mom 77 kg", 1.2],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-652: the words of a rule beside the patient's own weight do not take it away", () => {
  const lines: [string, number | undefined][] = [
    ["6 yo T&A 20 kg and up to date on vaccines", 20],
    ["45M lap chole 82 kg and up walking", 82],
    ["45M TKA spinal standard 82 kg", 82],
    ["45M sleeve, up to 180 kg now", 180],
    ["45M sleeve, currently up to 120 kg", 120],
    ["45M sleeve, weight has crept up to 120 kg", 120],
    ["45M HF, up to 120 kg on admission", 120],
    ["34F donor nephrectomy 58 kg, cefazolin 3 g if >120 kg", 58],
    ["34F donor nephrectomy 60 kg, recipient 125 kg", 60],
    ["7 yo kidney transplant 18 kg, donor nephrectomy in OR 4, donor 80 kg", 18],
    // Still rules.
    ["cefazolin 2 g up to 120 kg", undefined],
    ["80 kg and up: 3 g", undefined],
    ["average 70 kg man", undefined],
    ["Doses assume 70 kg", undefined],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-651: a mother's own operation named before her baby's weight leaves the line hers; the newborn's operation still does not", () => {
  const lines: [string, number | undefined][] = [
    ["Perineal tear repair after 4 kg baby, 28F 70 kg, spinal", 70],
    ["4th degree laceration repair, 3.9 kg baby, 28F 70 kg spinal", 70],
    ["Delivered 3.8 kg baby, uterine atony, 33F 68 kg, GETA", 68],
    ["Forceps delivery of 3.4 kg baby under spinal, 31F 72 kg", 72],
    ["Hysterectomy for bleeding, infant 3.8 kg to NICU, 33F 68 kg", 68],
    ["PDA ligation preemie 1.2 kg, mom 31F 77 kg", 1.2],
    ["TEF repair newborn 3.1 kg, 31F G2P1 mom 77 kg", 3.1],
    ["PDA ligation preemie 1.2 kg, 31F G2P1 77 kg", 1.2],
    ["Hernia repair, ex 26 weeker 2.8 kg, born to 28F", 2.8],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-652: a dose or volume for an average or a standard weight is nobody's", () => {
  const lines: [string, number | undefined][] = [
    ["tidal volume for an average 70 kg", undefined],
    ["typical dose for standard 70 kg", undefined],
    ["45M 82 kg. Doses for average 70 kg", 82],
    ["45M TKA spinal standard 82 kg", 82],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-669: beside a baby's own operation a grown person's weight is never the baby's, nor the baby's the mother's", () => {
  const lines: [string, number | undefined][] = [
    // The baby's: a grown person's 82 kg here would be a dose twenty times too large.
    ["Pyloric stenosis 4.1 kg baby, mom breastfeeding at bedside, 31F 82 kg", 4.1],
    ["TEF repair 2.8 kg baby, mom G2P1 C/S under spinal, 31F 82 kg", 2.8],
    ["Perineal anoplasty newborn 3.1 kg, 31F 82 kg", 3.1],
    ["Imperforate anus, perineal fistula, neonate 3.1 kg, 31F G2P1 82 kg", 3.1],
    ["Face laceration repair infant 5 kg, dad 33M 90 kg", 5],
    // Not said for sure: empty.
    ["Hernia repair 3.9 kg baby, dad 33M 90 kg", undefined],
    ["Hernia repair 3.9 kg baby, grandmother 55F 80 kg", undefined],
    ["Hernia repair baby 3.9 kg, mom at bedside. 31F 82 kg", undefined],
    ["Hernia repair 3900 g baby, 31F mom 82 kg", undefined],
    ["Gastroschisis closure bb 2.4 kg, delivered by C/S to 24F 70 kg", undefined],
    ["PDA ligation baby 0.9 kg, 31F 82 kg", undefined],
    ["TEF repair baby 2.8 kg, C/S 31F 82 kg", undefined],
    ["Myelomeningocele repair baby 3.1 kg born to 28F 70 kg", undefined],
    ["Uterine inversion after 3.4 kg newborn, 31F 82 kg GETA", undefined],
    // The mother's own operation comes first.
    ["Cervical tear repair after newborn 3.4 kg, 31F 82 kg spinal", 82],
    ["Bakri balloon, infant 3.8 kg, 33F 68 kg", 68],
    ["31F lap appy 77 kg, baby 3.4 kg", 77],
    // One weight only.
    ["Pyloromyotomy 4 kg infant", 4],
  ];
  for (const [line, kg] of lines) assert.equal(findWeightKg(line)?.[0], kg, line);
});

test("S-652: a patient's own averaged weight is kept", () => {
  for (const line of ["45M TKA. Last 3 clinic weights average 82 kg", "Home weights average 82 kg, 45M TKA"]) assert.equal(findWeightKg(line)?.[0], 82, line);
});
