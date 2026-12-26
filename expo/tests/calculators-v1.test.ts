/**
 * G-32: the App Store v1.0.0 calculator formulas as pure functions (utils/calculatorsV1.ts). Every expected value is
 * hand-computed from the v1 formula written beside it (regression: 2.0 shows exactly what v1 showed, D-12). Rounding is
 * v1's: toFixed(n) or Math.round, as each screen did. Textbook verification of the formulas is Phase V.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import {
  airwayRiskV1,
  bloodV1,
  EBV_BANDS_V1,
  bodyWeightV1,
  dantroleneV1,
  dripV1,
  fluidsV1,
  localAnestheticV1,
  localVolumeV1,
  macV1,
  opioidV1,
  ponvV1,
  stopBangRiskV1,
} from "../utils/calculatorsV1";
import {
  OPIOID_EQUIANALGESIC,
  VASOACTIVE_DRUGS,
  VOLATILE_AGENTS,
} from "../content/appstore/calculators.v1";
import { localAnesthetics } from "../content/appstore/drugs.v1";

const drug = (name: string) => {
  const d = VASOACTIVE_DRUGS.find((x) => x.name === name);
  assert.ok(d, name);
  return d;
};

test("weight tab: Devine IBW, James LBM, adjusted weight and BMI class", () => {
  // 170 cm = 66.93 in, 6.93 in over 5 ft. IBW 50 + 2.3 × 6.93 = 65.94; LBM 1.1 × 70 − 128 × (70/170)² = 55.30;
  // ABW 65.94 + 0.4 × (70 − 65.94) = 67.56; BMI 70 / 1.7² = 24.2.
  assert.deepEqual(bodyWeightV1(70, 170, "male"), {
    ibw: "65.9",
    lbm: "55.3",
    abw: "67.6",
    bmi: "24.2",
    bmiCategory: "Normal",
  });
  // 160 cm = 62.99 in. IBW 45.5 + 2.3 × 2.99 = 52.38; LBM 1.07 × 60 − 148 × (60/160)² = 43.39;
  // ABW 52.38 + 0.4 × 7.62 = 55.43; BMI 60 / 1.6² = 23.4.
  assert.deepEqual(bodyWeightV1(60, 160, "female"), {
    ibw: "52.4",
    lbm: "43.4",
    abw: "55.4",
    bmi: "23.4",
    bmiCategory: "Normal",
  });
  // Under 5 ft the inches over 5 ft clamp to 0: IBW = 50.0. BMI 120 / 1.5² = 53.3.
  const short = bodyWeightV1(120, 150, "male");
  assert.equal(short.ibw, "50.0");
  assert.equal(short.bmiCategory, "Obese III (Morbid)");
  assert.equal(bodyWeightV1(50, 170, "male").bmiCategory, "Underweight"); // 17.3
  assert.equal(bodyWeightV1(80, 170, "male").bmiCategory, "Overweight"); // 27.7
  assert.equal(bodyWeightV1(95, 170, "male").bmiCategory, "Obese I"); // 32.9
  assert.equal(bodyWeightV1(110, 170, "male").bmiCategory, "Obese II"); // 38.1
});

test("fluids tab: 4-2-1 maintenance and the v1 NPO deficit split", () => {
  // 70 kg: 60 + 50 = 110 mL/h; deficit 110 × 8 = 880; first hour 440 + 110 = 550; second 220 + 110 = 330.
  assert.deepEqual(fluidsV1(70, 8), {
    hourlyRate: 110,
    npoDeficit: 880,
    firstHour: 550,
    secondHour: 330,
  });
  // 8 kg: 32 mL/h; deficit 192; first 96 + 32 = 128; second 48 + 32 = 80.
  assert.deepEqual(fluidsV1(8, 6), {
    hourlyRate: 32,
    npoDeficit: 192,
    firstHour: 128,
    secondHour: 80,
  });
  assert.equal(fluidsV1(15, 1).hourlyRate, 50); // 40 + 5 × 2
  assert.equal(fluidsV1(10, 1).hourlyRate, 40); // boundary: 10 × 4
  assert.equal(fluidsV1(20, 1).hourlyRate, 60); // boundary: 40 + 10 × 2
});

test("blood tab: EBV by age and sex, allowable loss and Hct/3", () => {
  // 70 kg adult man: EBV 4900; ABL 4900 × (40 − 25) / 40 = 1837.5 → 1838; trigger 25 / 3 = 8.3.
  assert.deepEqual(bloodV1(70, 40, "male", 40, 25), {
    ebv: 4900,
    abl: 1838,
    transfusionTrigger: "8.3",
    mtpRisk: false,
  });
  assert.equal(bloodV1(5, 0.5, "male", 40, 25).ebv, 400); // < 1 y: 80 mL/kg
  assert.equal(bloodV1(20, 5, "female", 40, 25).ebv, 1500); // < 12 y: 75 mL/kg
  assert.equal(bloodV1(60, 30, "female", 40, 25).ebv, 3900); // adult woman: 65 mL/kg
  assert.equal(bloodV1(60, 12, "male", 40, 25).ebv, 4200); // 12 is adult: 70 mL/kg
  assert.equal(bloodV1(70, 40, "male", 0, 25).abl, 0); // Hct 0 guarded
  // Minimum above the starting Hct: v1 shows 0 and sets its (unrendered) MTP flag.
  const over = bloodV1(70, 40, "male", 25, 30);
  assert.equal(over.abl, 0);
  assert.equal(over.mtpRisk, true);
});

test("local tab: mg/kg × weight and the volume per concentration", () => {
  const lido = localAnesthetics.find((l) => l.name === "Lidocaine")!;
  const r = localAnestheticV1(lido, false, 70); // 4.5 × 70 = 315
  assert.deepEqual(r, {
    name: "Lidocaine",
    maxPerKg: 4.5,
    totalMax: 315,
    concentrations: ["0.5%", "1%", "1.5%", "2%"],
  });
  assert.equal(localAnestheticV1(lido, true, 70).totalMax, 490); // 7 × 70
  assert.deepEqual(localVolumeV1(315, "1%"), { mgPerMl: 10, maxVol: "31.5" });
  assert.deepEqual(localVolumeV1(315, "0.25%"), {
    mgPerMl: 2.5,
    maxVol: "126.0",
  });
  const bupi = localAnesthetics.find((l) => l.name === "Bupivacaine")!;
  assert.equal(localAnestheticV1(bupi, false, 63).totalMax, 158); // 2.5 × 63 = 157.5 → 158
});

test("MAC tab: linear 6% per decade over 40, 30% floor, N2O 104%, opioid saving", () => {
  assert.equal(VOLATILE_AGENTS[0].name, "Sevoflurane");
  assert.deepEqual(macV1(0, 40, 0, 0), {
    baseMac: "2.00",
    ageMac: "2.00",
    finalMac: "2.00",
    macAwake: "0.60",
    macBar: "3.00", // V-D52d: 1.5 x MAC (Barash 9e ch 18, Miller's Basics 8e ch 7, Roizen 1981)
    bloodGas: 0.65,
  });
  // 80 y: 2 × (1 − 0.06 × 4) = 1.52; with 52% N2O: 1.52 × 0.5 = 0.76; awake 0.6 × 0.76 = 0.456; BAR 3.0 × 0.76 = 2.28.
  const old = macV1(0, 80, 52, 0);
  assert.equal(old.ageMac, "1.52");
  assert.equal(old.finalMac, "0.76");
  assert.equal(old.macAwake, "0.46");
  assert.equal(old.macBar, "2.28");
  assert.equal(macV1(0, 200, 0, 0).ageMac, "0.60"); // floor 0.3 × 2
  assert.equal(macV1(1, 30, 0, 50).finalMac, "3.00"); // desflurane 6 × 0.5; no change under 40
  assert.equal(macV1(2, 40, 104, 0).finalMac, "0.00"); // 104% N2O alone is 1 MAC
});

test("PONV tab: Apfel count, risk and level (Fifth consensus, V-calc Apfel PONV)", () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((n) => {
      const r = ponvV1([n > 0, n > 1, n > 2, n > 3]);
      return [r.score, r.risk, r.level];
    }),
    [
      [0, 10, "Low"],
      [1, 20, "Moderate"],
      [2, 40, "Moderate"],
      [3, 60, "High"],
      [4, 80, "High"],
    ],
  );
  assert.match(
    ponvV1([true, true, false, false]).recommendation,
    /^2 antiemetics/,
  );
  // Fifth consensus Guideline 3: two interventions in adults at any risk, so no level says none is needed.
  for (let n = 0; n <= 4; n++) {
    const r = ponvV1([n > 0, n > 1, n > 2, n > 3]).recommendation;
    assert.doesNotMatch(r, /No prophylaxis/);
    assert.match(r, /Ondansetron 4 mg/);
  }
});

test("drip tab: v1 pump rates for every preset", () => {
  // Norepinephrine 4 mg / 250 mL = 0.016 mg/mL; 0.1 × 70 × 60 / 16 = 26.25 → 26.3 mL/h; 7.0 mcg/min.
  assert.deepEqual(dripV1(drug("Norepinephrine"), 0.1, 70), {
    rateMLPerHr: "26.3",
    mcgPerMin: "7.0",
    totalUnit: "mcg/min (70 kg)",
    concMgPerMl: "0.016",
    stdMix: "4 mg in 250 mL",
    concDisplay: "16 mcg/mL",
  });
  assert.equal(dripV1(drug("Phenylephrine"), 0.2, 80).rateMLPerHr, "6.0"); // 0.2×80×60/160
  assert.equal(dripV1(drug("Dobutamine"), 5, 70).rateMLPerHr, "21.0"); // 5×70×60/1000
  assert.equal(dripV1(drug("Milrinone"), 0.375, 80).rateMLPerHr, "9.0"); // 0.375×80×60/200
  assert.equal(dripV1(drug("Nitroglycerin"), 0.5, 70).rateMLPerHr, "10.5"); // 0.5×70×60/200
  assert.equal(dripV1(drug("Epinephrine"), 0.05, 70).rateMLPerHr, "13.1"); // 210/16 = 13.125
  // Nicardipine 20 mg / 200 mL = 0.1 mg/mL; 5 mg/h / 0.1 = 50 mL/h.
  assert.equal(dripV1(drug("Nicardipine"), 5, 70).rateMLPerHr, "50.0");
});

test("drip tab corrections (G-32a): vasopressin in units, nicardipine not weight-based", () => {
  // 20 units / 250 mL = 0.08 units/mL; 0.02 units/min × 60 = 1.2 units/h; 1.2 / 0.08 = 15 mL/h (v1 showed 0.0).
  assert.deepEqual(dripV1(drug("Vasopressin"), 0.02, 70), {
    rateMLPerHr: "15.0",
    mcgPerMin: undefined,
    totalUnit: undefined,
    concMgPerMl: "0.080",
    stdMix: "20 units in 250 mL",
    concDisplay: "0.08 units/mL",
  });
  assert.equal(dripV1(drug("Vasopressin"), 0.04, 120).rateMLPerHr, "30.0"); // weight plays no part
  // 5 mg/h = 5000 mcg / 60 min = 83.3 mcg/min whatever the weight (v1 showed 5 × 70 = 350 "mcg/min (70 kg)").
  const nicardipine = dripV1(drug("Nicardipine"), 5, 70);
  assert.equal(nicardipine.mcgPerMin, "83.3");
  assert.equal(nicardipine.totalUnit, "mcg/min");
  assert.equal(dripV1(drug("Nicardipine"), 5, 120).mcgPerMin, "83.3");
  assert.equal(
    dripV1(drug("Norepinephrine"), 0.1, 70).totalUnit,
    "mcg/min (70 kg)",
  );
});

test("opioid table (computed, not rendered in v1): dose / factor = IV morphine equivalent", () => {
  const r = opioidV1(0, 10); // morphine IV 10 mg
  assert.equal(r.morphineEquivalent, "10.0");
  assert.equal(r.highDose, false);
  assert.deepEqual(
    r.allConversions.map((c) => [c.name, c.dose]),
    OPIOID_EQUIANALGESIC.map((d) => [d.name, (10 * d.factor).toFixed(1)]),
  );
  assert.equal(r.allConversions[1].dose, "30.0"); // morphine PO factor 3
  assert.equal(r.allConversions[8].dose, "66.7"); // codeine factor 6.67
  assert.equal(opioidV1(1, 30).morphineEquivalent, "10.0"); // 30 mg PO / 3
  assert.equal(opioidV1(0, 90).highDose, true); // ≥ 90 flagged
});

test("v1 airway screen: exam factors, LEMON and STOP-BANG levels", () => {
  const exam = {
    mallampati: 1,
    thyromental: 0,
    mouthOpening: 0,
    neckMobility: 0,
    interincisor: 0,
    lemonScore: 0,
  };
  assert.deepEqual(airwayRiskV1(exam), {
    difficultyFactors: 0,
    numericScore: 0,
    level: "LOW RISK",
  });
  assert.equal(airwayRiskV1({ ...exam, mallampati: 2 }).level, "MODERATE");
  assert.equal(airwayRiskV1({ ...exam, mallampati: 3 }).level, "HIGH RISK");
  assert.equal(
    airwayRiskV1({ ...exam, thyromental: 1, neckMobility: 1 }).level,
    "MODERATE",
  );
  assert.deepEqual(
    airwayRiskV1({
      ...exam,
      thyromental: 1,
      neckMobility: 1,
      mouthOpening: 1,
      lemonScore: 1,
    }),
    {
      difficultyFactors: 3,
      numericScore: 4,
      level: "HIGH RISK",
    },
  );
  assert.equal(airwayRiskV1({ ...exam, lemonScore: 2 }).level, "MODERATE");
  assert.equal(airwayRiskV1({ ...exam, lemonScore: 3 }).level, "HIGH RISK");
  assert.deepEqual(
    [2, 3, 4, 5, 8].map(
      // Answers filled from the A, N, G end so the STOP-pair rule does not apply.
      (n) =>
        stopBangRiskV1(Array.from({ length: 8 }, (_, i) => i >= 8 - n)).level,
    ),
    [
      "Low Risk",
      "Intermediate Risk",
      "Intermediate Risk",
      "High Risk OSA",
      "High Risk OSA",
    ],
  );
});

test("v1 MH card: 2.5 mg/kg bolus, 10 mg/kg total, 20 mg vials", () => {
  assert.deepEqual(dantroleneV1(70), {
    bolus: "175",
    maxTotal: "700",
    vials: 9,
  }); // 175 / 20 = 8.75 → 9
  assert.deepEqual(dantroleneV1(8), { bolus: "20", maxTotal: "80", vials: 1 });
});

test("V-calc dantrolene: the card's arithmetic matches M&M 7e ch 52", () => {
  // M&M 7e ch 52: 2.5 mg/kg IV, repeated every 5 min, upper limit 10 mg/kg; 20 mg per conventional vial.
  for (const kg of [3, 8, 20, 45.5, 70, 100, 150]) {
    const d = dantroleneV1(kg);
    assert.equal(Number(d.bolus), Math.round(2.5 * kg));
    assert.equal(Number(d.maxTotal), Math.round(10 * kg));
    assert.ok(d.vials * 20 >= 2.5 * kg, `${kg} kg: vials cover the bolus`);
    assert.ok((d.vials - 1) * 20 < 2.5 * kg, `${kg} kg: no extra vial`);
  }
  assert.equal(Number(dantroleneV1(70).maxTotal) / 20, 35); // 10 mg/kg at 70 kg is 35 conventional vials
});

test("V-calc fluids: 4-2-1 and the fasting deficit match M&M 7e Table 51–3", () => {
  assert.equal(fluidsV1(25, 0).hourlyRate, 65); // M&M's worked example: 40 + 20 + 5
  const adult = fluidsV1(70, 8);
  assert.equal(adult.hourlyRate, 110);
  assert.equal(adult.npoDeficit, 880); // M&M: (40 + 20 + 50) mL/h × 8 h
  assert.equal(fluidsV1(8, 0).hourlyRate, 32);
  assert.equal(fluidsV1(15, 0).hourlyRate, 50);
});

test("V-calc blood: EBV and allowable blood loss against M&M 7e Table 51–5", () => {
  // M&M's example: 85 kg woman, Hct 35% → 30%: EBV 65 mL/kg = 5525 mL (matches v1).
  const woman = bloodV1(85, 40, "female", 35, 30);
  assert.equal(woman.ebv, 5525);
  // v1 ABL = EBV × (35 − 30) / 35 = 789 mL; M&M's 3 × red cell loss gives 828 mL (v1 is the lower, kept unchanged).
  assert.equal(woman.abl, 789);
  assert.ok(woman.abl <= 828);
  assert.equal(bloodV1(5, 0.5, "male", 35, 25).ebv, 400); // infants 80 mL/kg in M&M and v1
  assert.equal(bloodV1(70, 40, "male", 45, 30).ebv, 4900); // v1 70 mL/kg; M&M Table 51–5 gives 75 (V-calc-b)
});

test("V-calc weights: v1 scalars match Miller's Basics 8e Table 4.1 and its worked example", () => {
  // Table 4.2: 176 cm man, 68 kg (BMI 22) and 185 kg (BMI 60): LBM 56 and 62 kg, IBW about 72 kg.
  const lean = bodyWeightV1(68, 176, "male");
  const obese = bodyWeightV1(185, 176, "male");
  assert.equal(Math.round(Number(lean.lbm)), 56);
  assert.equal(Math.round(Number(obese.lbm)), 62);
  assert.ok(Math.abs(Number(lean.ibw) - 72) <= 1);
  assert.equal(lean.ibw, obese.ibw, "IBW does not change with total weight");
  assert.equal(lean.bmi, "22.0");
  assert.equal(obese.bmi, "59.7");
  // Corrected weight: IBW + 0.4 × (TBW − IBW).
  const ibw = Number(obese.ibw);
  assert.equal(obese.abw, (ibw + 0.4 * (185 - ibw)).toFixed(1));
  // Devine: 45.5 kg + 2.3 kg per inch over 5 ft for women; 5 ft 5 in (165.1 cm) → 57.0 kg.
  assert.equal(bodyWeightV1(60, 165.1, "female").ibw, "57.0");
  // Obesity ≥ 30 and extreme obesity > 40 (M&M 7e ch 35).
  assert.equal(bodyWeightV1(87, 170, "male").bmiCategory, "Obese I"); // BMI 30.1
  assert.equal(
    bodyWeightV1(116, 170, "male").bmiCategory,
    "Obese III (Morbid)",
  ); // BMI 40.1
});

test("V-calc local anesthetics: v1 maximums against M&M 7e Table 16–3", () => {
  // M&M 7e Table 16–3, maximum dose (mg/kg); one value unless the table gives a with-epinephrine figure.
  const mm: Record<string, [number, number]> = {
    Lidocaine: [4.5, 7],
    Mepivacaine: [4.5, 7],
    Bupivacaine: [3, 3],
    Ropivacaine: [3, 3],
    Chloroprocaine: [12, 12],
    Tetracaine: [3, 3],
    Prilocaine: [8, 8],
  };
  const aboveBook: string[] = [];
  for (const la of localAnesthetics) {
    const [plain, epi] = mm[la.name];
    if (la.maxDoseWithout > plain) aboveBook.push(`${la.name} plain`);
    if (la.maxDoseWith > epi) aboveBook.push(`${la.name} with epinephrine`);
  }
  // Both are at Barash 9e Table 22–9's caps for 70 kg (250 mg and 1000 mg); any new excess must be reviewed.
  assert.deepEqual(aboveBook, [
    "Ropivacaine with epinephrine",
    "Chloroprocaine with epinephrine",
  ]);
  assert.ok(Math.abs(3.5 * 70 - 250) <= 5 && Math.abs(14 * 70 - 1000) <= 20);
});

test("V-calc MAC: v1 agent values and age adjustment against M&M 7e ch 8", () => {
  const [sevo, des, iso] = VOLATILE_AGENTS;
  // M&M 7e Table 8–3: MAC 2.0, 6.0, 1.2 (v1 isoflurane 1.15); blood:gas 0.65, 0.42, 1.4.
  assert.deepEqual(
    [sevo.mac, des.mac, Math.round(iso.mac * 10) / 10],
    [2.0, 6.0, 1.2],
  );
  assert.deepEqual(
    [sevo.bloodGas, des.bloodGas, iso.bloodGas],
    [0.65, 0.42, 1.4],
  );
  // MAC-awake 0.3–0.4 MAC.
  for (const a of VOLATILE_AGENTS) {
    const ratio = a.macAwake / a.mac;
    assert.ok(ratio >= 0.29 && ratio <= 0.41, `${a.name} MAC-awake ${ratio}`);
  }
  // About 6% less per decade of age: sevoflurane at 60 years.
  assert.equal(macV1(0, 60, 0, 0).ageMac, "1.76");
  // MACs add: 52% nitrous oxide is half a MAC (v1 divides by 104; M&M gives 105%).
  assert.equal(macV1(0, 40, 52, 0).finalMac, "1.00");
});

test("V-calc drips: unit conversion is exact for every v1 preset", () => {
  const by = (n: string) => VASOACTIVE_DRUGS.find((d) => d.name === n)!;
  // Norepinephrine 4 mg / 250 mL = 16 mcg/mL; 0.1 mcg/kg/min × 70 kg × 60 / 16 = 26.25 mL/h.
  const ne = dripV1(by("Norepinephrine"), 0.1, 70);
  assert.equal(ne.rateMLPerHr, "26.3");
  assert.equal(ne.mcgPerMin, "7.0");
  assert.equal(ne.concDisplay, "16 mcg/mL");
  // Vasopressin 20 units / 250 mL = 0.08 units/mL; 0.04 units/min × 60 / 0.08 = 30 mL/h.
  assert.equal(dripV1(by("Vasopressin"), 0.04, 70).rateMLPerHr, "30.0");
  // Nicardipine 20 mg / 200 mL = 0.1 mg/mL; 5 mg/h → 50 mL/h.
  assert.equal(dripV1(by("Nicardipine"), 5, 70).rateMLPerHr, "50.0");
  for (const d of VASOACTIVE_DRUGS) {
    if (d.unit !== "mcg/kg/min") continue;
    const r = dripV1(d, 1, 80);
    const mcgPerMl = (d.stdConc * 1000) / d.stdVolume;
    assert.ok(
      Math.abs(Number(r.rateMLPerHr) - (80 * 60) / mcgPerMl) < 0.051,
      d.name,
    );
  }
});

test("V-calc STOP-Bang (Corrections): Chung 2016 combination rates STOP ≥ 2 with BMI, neck or male as high", () => {
  const ans = (...yes: number[]) =>
    Array.from({ length: 8 }, (_, i) => yes.includes(i));
  // Score 3: snoring + tired + male → high (was intermediate by score alone).
  assert.equal(stopBangRiskV1(ans(0, 1, 7)).level, "High Risk OSA");
  assert.equal(stopBangRiskV1(ans(2, 3, 4)).level, "High Risk OSA"); // observed + pressure + BMI
  assert.equal(stopBangRiskV1(ans(0, 3, 6)).level, "High Risk OSA"); // snoring + pressure + neck
  // STOP ≥ 2 with age only stays intermediate; one STOP item with BMI, neck and male stays intermediate.
  assert.equal(stopBangRiskV1(ans(0, 1, 5)).level, "Intermediate Risk");
  assert.equal(stopBangRiskV1(ans(0, 4, 6, 7)).level, "Intermediate Risk");
  assert.equal(stopBangRiskV1(ans(0, 1)).level, "Low Risk");
});

test("V-calc-b: the EBV card names the neonatal bands; the arithmetic is unchanged (D-52)", () => {
  assert.deepEqual(EBV_BANDS_V1, [
    "Under 1 yr: 80 (term neonate 85, premature 95) | Child: 75",
    "Adult ♂: 70 | Adult ♀: 65",
  ]);
  assert.equal(bloodV1(3, 0, "male", 45, 30).ebv, 240); // every age under 1 year: 80 mL/kg
  assert.equal(bloodV1(70, 40, "male", 45, 30).ebv, 4900); // men stay 70 mL/kg (Barash 9e; Hilberath 2015)
  assert.equal(bloodV1(60, 40, "female", 40, 30).ebv, 3900);
});

test("V-D52n: BMI classes follow WHO (overweight from 25, obesity from 30), with the WHO source registered", async () => {
  const { sources } = await import("../content/sources");
  assert.match(sources["who-bmi"].scope, /overweight is a BMI of 25 or more; obesity a BMI of 30 or more/);
  const at = (bmi: number) => bodyWeightV1(bmi * 1.7 * 1.7, 170, "male").bmiCategory;
  assert.equal(at(24.9), "Normal");
  assert.equal(at(25.1), "Overweight");
  assert.equal(at(29.9), "Overweight");
  assert.equal(at(30.1), "Obese I");
});

test("V-D52d (Corrections, run 144): MAC-BAR is 1.5 × MAC for every v1 agent", () => {
  // Barash 9e ch 18 ("approximated at 50% higher than standard MAC"), Miller's Basics 8e ch 7 ("approximately 1.5 to
  // 1.6 times MAC") and Roizen 1981 (1.45–1.6 MAC). v1 shipped about 1.1 × MAC.
  for (const a of VOLATILE_AGENTS) {
    const ratio = a.macBar / a.mac;
    assert.ok(
      ratio >= 1.49 && ratio <= 1.55,
      `${a.name} MAC-BAR ${a.macBar} is ${ratio.toFixed(2)} × MAC`,
    );
  }
  // The age factor still scales MAC-BAR with MAC, and MAC-awake is untouched.
  const at60 = macV1(0, 60, 0, 0);
  assert.equal(at60.ageMac, "1.76");
  assert.equal(at60.macBar, "2.64");
  assert.equal(at60.macAwake, "0.53");
});

test("V-D52o (run 144): sevoflurane MAC 2.0% stays, inside the sources' spread", () => {
  // FDA label 2.1% and Miller's Basics 2.05% at age 40; Barash 9e Table 18-1 and Mapleson 1996 give 1.8%.
  assert.equal(VOLATILE_AGENTS[0].mac, 2.0);
  assert.ok(Math.abs(2.0 - 2.1) / 2.1 < 0.05, "within 5% of the label figure");
  // The linear 6%-per-decade line against the label's own age table (1.7% at 60, 1.4% at 80).
  assert.equal(macV1(0, 60, 0, 0).ageMac, "1.76");
  assert.equal(macV1(0, 80, 0, 0).ageMac, "1.52");
});
