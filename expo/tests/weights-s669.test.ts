/**
 * S-669, S-633, S-654: whose weight a line gives. 235 synthetic lines (tests/fixtures/weights-s669.json), the answers
 * written by hand before the reader was run on them: a weight in kg, or null where the line does not say.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findWeightKg } from "../content/acgme/parsePlan";
import { readCapture } from "../features/capture/readCapture";
import fixture from "./fixtures/weights-s669.json";

const read = (text: string) => findWeightKg(text)?.[0];

test("S-669: 235 new lines, and the note as pasted, never give another person's weight", () => {
  const lines = fixture as [string, number | null][];
  assert.equal(lines.length, 235);
  // The hand key says "none" for these three: ounces are read now, and a parent's own label leaves the baby's (S-758 for the mother's).
  const keyed: Record<string, number> = { "Imperforate anus newborn 6 lb 8 oz, mom 170 lb": 2.9, "Abscess drainage baby 4 kg dad 85 kg": 4, "VP shunt revision 9 mo 8 kg, mother 29F 70 kg": 8 };
  const empty: string[] = [];
  for (const [text, kg] of lines)
    for (const got of [read(text), readCapture(text, ["Lee"]).parsed.plan.weightKg]) {
      const want = keyed[text] ?? kg;
      if (got === undefined && want !== null) empty.push(text);
      else assert.ok(want === null ? got === undefined : Math.abs(got! - want) < 0.11, `${text}: ${got}, not ${want}`);
    }
  // An empty box is safe, but a line that says it should not give one.
  assert.ok(empty.length <= 13, empty.join("\n"));
});

test("S-669: every order of an operation, a baby's weight and a grown person's gives the patient's weight or none", () => {
  const babyOps = ["TEF repair", "PDA ligation", "Pyloromyotomy", "VP shunt", "Hernia repair", "NEC ex lap", "Cleft lip", "Perineal anoplasty", "Scalp laceration repair", "Vaginal atresia repair", "Cystoscopy PUV", "0730 Pyloric"];
  const babies = ["baby 3 kg", "3 kg baby", "newborn 3 kg", "3 kg neonate", "infant 3 kg", "BB 3 kg", "3 kg NB", "baby 3 kgs", "baby 6.6 pounds", "baby 3000 g", "900g preemie", "newborn 3000 grams", "3 kg, 4 day old", "DOL4 3 kg", "6 wk 3 kg", "3 mo M 3 kg", "ex 28 weeker 3 kg", "3 kg", "twin A 3 kg"];
  const grown = ["31F 82 kg", "mom 82 kg", "mom 31F 82 kg", "31F mom 82 kg", "dad 40M 82 kg", "31F G2P1 82 kg", "mom C/S 82 kg", "mom breastfeeding, 82 kg", "mom postpartum 82 kg", "mom has epidural, 82 kg", "31 yo mother, 180 lb"];
  const herOps = ["C/S", "PPH", "Perineal tear repair", "4th degree laceration repair", "Laceration repair", "Perineal repair", "D&C", "BTL", "Retained placenta", "Lap appy", "Bakri", "Vag lac repair", "Hemorrhoidectomy", "Hematoma evacuation", "Uterine inversion", "EUA", "Mastitis I&D"];
  const herBabies = ["baby 3 kg", "3 kg baby", "infant 3 kg to NICU", "after 3 kg baby", "s/p delivery of 3 kg newborn", "baby 3000 g", "baby 6.6 lb", "twin A 3 kg, twin B 2.8 kg"];
  const hers = ["31F 82 kg", "82 kg", "31F G2P1 82 kg", "mom 82 kg", "pt 82 kg", "31F 180 lb"];
  const wrong: string[] = [];
  let right = 0, all = 0;
  const check = (text: string, ok: (kg: number) => boolean) => {
    const kg = read(text);
    all++;
    if (kg !== undefined && !ok(kg)) wrong.push(`${text}: ${kg}`);
    else if (kg !== undefined) right++;
  };
  for (const s of [", ", ". ", " ", "\n", " / "]) {
    for (const o of babyOps) for (const b of babies) for (const g of grown)
      for (const t of [`${o} ${b}${s}${g}`, `${b} ${o}${s}${g}`, `${o}, ${g}${s}${b}`, `${g}${s}${b} ${o}`]) check(t, (kg) => kg < 4);
    for (const o of herOps) for (const b of herBabies) for (const g of hers)
      for (const t of [`${o} ${b}${s}${g}`, `${o} ${g}${s}${b}`, `${g} ${o}${s}${b}`, `${b}${s}${g} ${o}`]) check(t, (kg) => kg > 80 && kg < 83);
  }
  assert.deepEqual(wrong.slice(0, 10), []);
  assert.ok(right / all > 0.6, `${right} of ${all}`);
});

test("S-669: a line about one person gives that person's weight, whatever words of family stand in it", () => {
  for (const [text, kg] of [
    ["last fed 0400, baby 4 kg pyloromyotomy", 4], ["previous Norwood, infant 5.4 kg, Glenn", 5.4], ["IUGR baby 1.9 kg TEF repair", 1.9],
    ["estimated blood loss 5 mL, neonate 2.2 kg NEC", 2.2], ["breech, hip dysplasia, baby 6.2 kg spica cast", 6.2],
    ["mom at bedside, pyloromyotomy, baby 4.1 kg", 4.1], ["hernia repair, consent by mom, infant 5 kg", 5], ["brachial plexus injury forceps, infant 7 kg nerve graft", 7],
    ["9yo T&A twin 62 lbs", 28.1], ["TKA on BB 98 lb spinal", 44.5], ["64M TKA on baby aspirin 82 kg", 82], ["64M CABG LIMA-LAD SVG-PDA, father had MI, 88 kg", 88],
    ["preemie 900 g PDA ligation", 0.9],
  ] as const) assert.equal(read(text), kg, text);
});

test("S-669, S-694: \"newborn, mom\" is nobody's name in a note, which gives the newborn's weight", () => {
  for (const [text, kg] of [["TEF repair 3 kg newborn, mom 31F 82 kg", 3], ["PDA ligation 900 g preemie, mom 31F 82 kg", 0.9], ["Hernia repair newborn, mom 31F 82 kg", undefined]] as const) {
    const { parsed } = readCapture(text, ["Lee"]);
    assert.equal(parsed.clean, text);
    assert.equal(parsed.plan.weightKg, kg, text);
  }
});

test("S-633, S-654: a doubt, a rule, an old weight, a birth weight, a mass or two weights give none", () => {
  for (const text of [
    "weight 70 or 80 kg, unclear", "wt 60-65 kg", "last visit 80 kg, ex lap", "weight on file from 2021 is 80 kg", "lifting restriction 10 lb x 6 weeks, hernia repair",
    "use 70 kg for dosing, weight unknown", "Room 4: 60M 82 kg CABG. Room 5: 5F 18 kg T&A", "6 wk pyloric, BW 3.1 kg", "premie twins A 1.9 kg B 2.1 kg",
    "45F ovarian mass 25 kg", "6 yo T&A, father with MH 100 kg", "pre-op 82 kg, post-op 85 kg", "60 kg / 82 kg ideal / actual",
    "assume average 70 kg", "propofol 140 mg (average 70 kg)", "loading dose, average 70 kg: 1.5 g", "infant hernia 82,5 kg",
  ]) assert.equal(read(text), undefined, text);
  for (const [text, kg] of [
    ["Newborn 3.1 kg, Apgars 8/9. Mom 74 kg, cesarean under spinal", 74], ["Follow up 88 kg 57M", 88], ["butt lift 77 kg", 77],
    ["50M 95 kg sleeve. average 70 kg gets 140 mg", 95], ["newborn 7 lb 4 oz TEF", 3.3],
  ] as const) assert.equal(read(text), kg, text);
});

test("S-669: beside a child of 1 to 17 years a parent's weight is never the child's, in any order", () => {
  for (const [text, kg] of [
    ["110 kg dad with 6 yo 22 kg T&A", 22], ["82 kg dad and 12 yo 45 kg scoliosis", 45], ["100 kg father with MH and 6 yo 22 kg for T&A", 22],
    ["6 yo T&A, mom 31F, 82 kg", undefined], ["6 yo T&A, 82 kg mom", undefined], ["4 yo T&A, mom 31 yo G2P1, 82 kg", undefined],
    ["dad 40M, 110 kg, MH. 6 yo T&A", undefined], ["12 yo PSF, mom 31F, 82 kg", undefined], ["6 yo T&A, MOC 82 kg", undefined], ["6 yo T&A, 82 kg stepdad", undefined],
    // One person, and a parent who is only there.
    ["15 yo PSF 62 kg mom at bedside", 62], ["15 yo PSF, mom at bedside, 62 kg", 62], ["mom states weight 13 kg, 2 yo cleft palate", 13],
    ["16F C/S 75 kg, baby 3 kg", 75],
  ] as const) assert.equal(read(text), kg, text);
  const wrong: string[] = [];
  let right = 0, all = 0;
  for (const k of ["6 yo", "4 yo F", "8M", "12 yo", "16F", "toddler 2 yo"]) for (const g of ["mom", "mom 31F", "dad 40M", "her mother 33F", "guardian", "grandma 61F", "FOC"])
    for (const w of ["82 kg", "(82 kg)", "180 lb", "weighs 82 kg"]) for (const s of [", ", ". ", " ", "\n", " with ", " and "]) {
      const none = [`${k} T&A${s}${g} ${w}`, `${k} T&A${s}${g}, ${w}`, `${g}, ${w}${s}${k} T&A`, ...(/^\d/.test(w) ? [`${k} T&A, ${w} ${g}`, `${w} ${g}${s}${k} T&A`] : [])];
      const own = [`${k} 22 kg T&A${s}${g} ${w}`, `${k} 22 kg T&A${s}${g}, ${w}`, `${g} ${w}${s}${k} 22 kg T&A`, ...(/^\d/.test(w) ? [`${w} ${g}${s}${k} 22 kg T&A`] : [])];
      for (const t of none) if (read(t) !== undefined) wrong.push(`${t}: ${read(t)}`);
      for (const t of own) { const kg = read(t); all++; if (kg === 22) right++; else if (kg !== undefined) wrong.push(`${t}: ${kg}`); }
    }
  assert.deepEqual(wrong.slice(0, 10), []);
  assert.ok(right / all > 0.95, `${right} of ${all}`);
});

test("S-669: a mother's operation and talk of the birth give her weight; another operation beside the baby gives none", () => {
  for (const [text, kg] of [
    ["C/S for preeclampsia 31F 82 kg, baby 2.2 kg", 82], ["C/S failure to progress 31F 82 kg, baby 3.2 kg", 82], ["31F 82 kg C/S spinal, baby girl 3.2 kg, skin to skin", 82],
    ["C/S 31F 82 kg, baby 3 kg, methergine given", 82], ["C/S 31F 82 kg, baby 3 kg, Apgars 8 and 9, EBL 800", 82], ["35F 80 kg PPH, Bakri, baby 3.6 kg fine", 80],
    ["Newborn 3.1 kg, stat section, mom 31F 74 kg GETA", 74], ["stat section 31F 82 kg, newborn in NICU", 82],
    ["lap chole 34F 70 kg hx preterm", 70], ["lap chole 34F 70 kg, h/o neonatal death", 70], ["liposuction 3 kg removed 40F 70 kg", 70],
    ["31F, 82 kg. gastroschisis closure BG", undefined], ["2 mo M Glenn, 38F G3P2 (70kg)", undefined], ["6 wk for cleft lip repair, 95 kilos MOC", undefined],
    ["BG 3200 grams airway exam with 110 kg mom 31F", undefined],
  ] as const) assert.equal(read(text), kg, text);
  for (const o of ["hernia repair", "MRI", "intubation", "I&D", "coarctation", "volvulus", "encephalocele", "to OR", "ECMO cannulation"])
    for (const h of ["C/S 31F 82 kg", "31F 82 kg C/S", "stat section 31F 82 kg", "16F C/S 82 kg"])
      for (const t of [`${h}, baby 3 kg ${o}`, `${h}. Newborn 3.4 kg, ${o}`, `${h}, ${o} baby 3 kg`]) assert.notEqual(read(t), 82, t);
});

test("S-654: on a line with two grown ages a relative's weight is not the patient's", () => {
  for (const [text, kg] of [["70M TKA, wife 68F 82 kg", undefined], ["70M 90 kg TKA, wife 68F 60 kg", 90], ["70M 90 kg TKA wife at bedside", 90], ["110 kg husband 62 yo M weighs 77 kg spine fusion", undefined]] as const)
    assert.equal(read(text), kg, text);
});
