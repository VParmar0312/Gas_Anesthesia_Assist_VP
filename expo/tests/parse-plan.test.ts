/** E-06: plan-level fields on top of the E-06d case parser. All text is synthetic. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findAttending,
  findHeightCm,
  findProcedure,
  findWeightKg,
  parsePlanText,
  procedureIndex,
} from "../content/acgme/parsePlan";
import { caseMeasures } from "../content/caseSizing";
import { caseSetups } from "../content/caseSetups";
import { addPlanText, type GasCase } from "../content/caseWorkspace";

test("weight needs a unit, converts pounds, ignores dose ratios and implausible values", () => {
  assert.deepEqual(findWeightKg("82 kg"), [82, "82 kg"]);
  assert.deepEqual(findWeightKg("Wt 4.2kg"), [4.2, "4.2kg"]);
  assert.equal(findWeightKg("180 lbs")![0], 81.6);
  assert.equal(findWeightKg("rocuronium 0.6 mg/kg"), undefined);
  assert.equal(findWeightKg("dex 1 mcg/kg/h"), undefined);
  assert.equal(findWeightKg("weight 70"), undefined);
  assert.equal(findWeightKg("900 kg"), undefined);
  assert.equal(findWeightKg("BMI 32 kg/m2"), undefined);
});

test("S-477: the patient's weight now is found whatever other weight stands beside it", () => {
  for (const [text, kg] of [
    ["IBW 60 kg, weight 110 kg", 110],
    ["weight 110 kg, IBW 60 kg", 110],
    ["110 kg (IBW 60 kg)", 110],
    ["60 kg IBW 110 kg TBW", 110],
    ["62F, wt 110 kg IBW 60 kg, lap chole", 110],
    ["Wt 110 kg\nIBW 60 kg\nBMI 40", 110],
    ["Weight: 110 kg\nIdeal body weight: 60 kg", 110],
    ["actual 110 kg ideal 60 kg", 110],
    ["TBW 110 kg IBW 60 kg LBW 70 kg ABW 80 kg", 110],
    ["wt 110 kg IBW 60", 110],
    ["110 kg ideal 60", 110],
    ["adjusted body weight 70 kg, actual 95 kg", 95],
    ["G2P1 39w 95 kg EFW 3.4 kg", 95],
    ["EFW 3.4 kg, G2P1 38 wk 82 kg", 82],
    ["EFW today 3.4 kg, 82 kg", 82],
    ["ESRD, wt 83 kg\ndry wt 80 kg", 83],
    ["dry weight now 80 kg, today 83 kg", 83],
    ["70 kg prepregnancy weight, 85 kg now", 85],
    ["3 mo 4.1 kg\nbirth weight 0.9 kg", 4.1],
    ["birth weight 0.9 kg now 3.2 kg", 3.2],
    ["130 kg lost 20 kg on GLP-1", 130],
    ["lost 10 kg (22 lb), 82 kg", 82],
    ["lost 5-10 kg, 82 kg", 82],
    ["40 kg weight loss, 95 kg", 95],
    ["weight 95 kg, previously 110 kg", 95],
    ["IBW 70 kg (154 lb), actual 82 kg", 82],
    ["82 kg (180 lb)", 82],
    ["ovarian tumor 25 kg, 80 kg", 80],
    ["traction 10 lbs, 80 kg", 80],
    ["4yo Wilms tumor 16 kg", 16],
    ["2yo 12 kg neck mass", 12],
    ["Wilms tumor 12 kg", 12],
    ["82 kg down from 110 kg", 82],
    ["preop weight 150 kg, 110 kg", 110],
    ["denies weight loss. wt. 82 kg", 82],
    ["82 kg/175 cm", 82],
    ["95 kg, 62 kg adjBW 175 cm", 95],
    ["61 kg ideal TBW 139 kg", 139],
    ["BMI 44, OSA wt 97 kg, 67 kg lean body weight GETA", 97],
    ["131 kg / specimen 9 kg", 131],
  ] as const)
    assert.equal(findWeightKg(text)?.[0], kg, text);
  // The same words about something else leave the patient's own weight alone.
  for (const text of ["tumor resection 82 kg", "82 kg goal MAP 65", "82 kg goal 65-75 MAP", "82 kg predicted difficult airway", "living donor nephrectomy 82 kg", "45F living donor 82 kg", "82 kg, lean", "82 kg weight loss surgery", "82 kg lost IV access", "hearing loss 82 kg", "baseline 82 kg", "weight was 82 kg today"])
    assert.equal(findWeightKg(text)?.[0], 82, text);
  assert.equal(caseMeasures({ checklist: [], planText: "45 yo, IBW 60 kg, weight 110 kg" } as unknown as GasCase).weightKg, 110);
});

test("S-477: an age in words, a relative, a baby and a specimen beside the patient's weight", () => {
  const ages = [["3 year old", 14], ["3-year-old", 14], ["6 month old", 7], ["6 week old", 4], ["9 yo", 30], ["67 years old", 82], ["45 yr old", 82]] as const;
  const others = ["", ", born at 0.9 kg", ", mom 80 kg", ", 2 kg tumor", ", mother's weight 75 kg", ", donor is mom 70 kg", ", uterine weight 1.2 kg", ", specimen weight 2 kg", ", baby's weight 3.4 kg"];
  for (const [age, kg] of ages)
    for (const join of [" ", ", ", " (", " male ", " weighing ", " wt ", " weight ", " - "])
      for (const other of others) {
        const text = `${age}${join}${kg} kg${join === " (" ? ")" : ""} for hernia repair${other}`;
        assert.equal(findWeightKg(text)?.[0], kg, text);
      }
  for (const [text, kg] of [
    ["newborn 3.2 kg, mom 80 kg", 3.2],
    ["baby 4 kg", 4],
    ["G2P1 mom 85 kg baby 3.4 kg", 85],
    ["45M recipient 82 kg, donor 70 kg", 82],
    ["IBW\n60 kg\nWeight\n110 kg", 110],
  ] as const)
    assert.equal(findWeightKg(text)?.[0], kg, text);
  // Said to be a weight, but not whose or when: nothing, never the second one.
  for (const text of ["82 kg M, his weight at diagnosis 100 kg", "82 kg skeletal traction, weight 5 kg", "5 yo, admission weight 18 kg, BW 0.9 kg, 45 kg", "ESRD 62M dry weight 70 kg, came in 3 kg over", "IBW\\r\\n60 kg", "baby 3.4 kg, mom 85 kg", "G2P1 39w, baby 3.4 kg", "3 yo, mom 70 kg", "EDW\n70 kg"])
    assert.equal(findWeightKg(text), undefined, text);
});

test("S-477: a weight the plan leaves unclear is not taken from the plan's own checklist lines", () => {
  const now = new Date("2026-12-23T09:00:00");
  const measured = (text: string) => caseMeasures(addPlanText({ checklist: [], history: [], prep: [] } as unknown as GasCase, text, "plan", now).case).weightKg;
  for (const text of ["3 mo ex-prem, hernia repair; BW 0.9 kg; 3.2 kg", "45F lap chole\n120 kg before surgery\n84 kg", "45F hernia\nweights: 110 kg; 84 kg", "ESRD 62M AVF\nEDW\n70 kg"])
    assert.equal(measured(text), undefined, text);
  assert.equal(measured("45F lap chole\nIBW\n60 kg\nWeight\n110 kg"), 110);
});

test("S-477: only another weight, or two that differ with nothing to say which is now: no weight at all", () => {
  for (const text of ["IBW 60 kg", "60 kg ideal body weight", "lean body weight 55 kg", "adj. BW 70 kg", "dosing weight 70 kg", "dry wt 70 kg", "EDW 80 kg", "goal: 70 kg", "70 kg pregravid", "prepreg wt 70 kg", "lost 40 kg", "weight was 110 kg", "62F tumor 3 kg", "62F ovarian mass 12 kg", "fibroid uterus 2 kg", "donor 90 kg", "110 kg IBW 60 kg", "60 kg IBW 110 kg", "120 kg -> 100 kg", "BW 0.9 kg, 3.2 kg"])
    assert.equal(findWeightKg(text), undefined, text);
});

test("height in cm, m, feet and inches, inside 30–250 cm", () => {
  assert.equal(findHeightCm("175 cm")![0], 175);
  assert.equal(findHeightCm("1.62 m")![0], 162);
  assert.equal(findHeightCm(`5'10"`)![0], 177.8);
  assert.equal(findHeightCm("5 ft 4 in")![0], 162.6);
  assert.equal(findHeightCm("68 inches")![0], 172.7);
  assert.equal(findHeightCm("2 cm mass"), undefined);
  assert.equal(findHeightCm("BP 120/80"), undefined);
});

test("procedure terms come from the case setups; shared terms return every candidate", () => {
  assert.ok(procedureIndex().length > 2000);
  assert.deepEqual(findProcedure("plan spinal for TKA")!.setupIds, [
    "setup-total-knee-arthroplasty",
  ]);
  assert.equal(findProcedure("plan spinal for TKA")!.text, "TKA");
  assert.deepEqual(findProcedure("for lap chole")!.setupIds, [
    "setup-lap-chole",
  ]);
  const shared = findProcedure("for splenectomy")!;
  assert.ok(shared.setupIds.length >= 2);
  for (const id of shared.setupIds)
    assert.ok(caseSetups.some((s) => s.id === id));
  assert.equal(findProcedure("no surgery named here"), undefined);
});

test("the attending comes only from the resident's own staff names", () => {
  assert.deepEqual(findAttending("with Dr. Patel, ASA 3", ["Patel"]), [
    "Patel",
    "Dr. Patel",
  ]);
  assert.equal(findAttending("attending: [NAME]", ["Patel"]), undefined);
  assert.equal(findAttending("with Dr. Patel", []), undefined);
  // Two listed names: the one after a cue word wins.
  assert.equal(
    findAttending("Nguyen's case earlier; today attending Dr. Patel", [
      "Nguyen",
      "Patel",
    ])![0],
    "Patel",
  );
});

test("a full plan: de-identified first, then every field with its evidence", () => {
  const p = parsePlanText(
    "MRN 1234567, 67 yo M 82 kg 175 cm for lap chole with Dr. Patel, ASA 3, GETA, a-line",
    ["Patel"],
  );
  assert.doesNotMatch(p.clean, /1234567/);
  assert.deepEqual(p.plan, {
    weightKg: 82,
    heightCm: 175,
    procedure: { text: "lap chole", setupIds: ["setup-lap-chole"] },
    attending: "Patel",
  });
  assert.equal(p.planEvidence.weightKg, "82 kg");
  assert.deepEqual(p.fields.anesthesia, ["General"]);
  assert.equal(p.fields.ageBand, "≥65 years");
  assert.equal(p.fields.asa, 3);
  assert.deepEqual(p.missing, []);
  // An unlisted name never becomes the attending.
  assert.equal(
    parsePlanText("attending Dr. Lee, spinal for TKA").plan.attending,
    undefined,
  );
});

test("E-06e: '90+ year old' is an age, and the age picks pediatric or adult setups for a shared term", () => {
  assert.equal(
    parsePlanText("ASA IV 90+ year old for hip fracture").fields.ageBand,
    "≥65 years",
  );
  const child = findProcedure("for orchiopexy", true)!.setupIds;
  assert.deepEqual(child, ["setup-orchiopexy"]);
  const adult = findProcedure("for orchiopexy", false)!.setupIds;
  assert.ok(!adult.includes("setup-orchiopexy"));
  // No age: every candidate stays.
  assert.ok(findProcedure("for orchiopexy")!.setupIds.length >= 2);
  assert.deepEqual(
    parsePlanText("11 year old for orchiopexy").plan.procedure!.setupIds,
    ["setup-orchiopexy"],
  );
});

test("E-06j: hyphens and the open or awake approach pick the right setup", () => {
  const ids = (t: string) => findProcedure(t)?.setupIds;
  assert.deepEqual(ids("71 yo M below knee amputation under spinal"), [
    "setup-below-knee-amputation",
  ]);
  assert.deepEqual(ids("open Nissen fundoplication via laparotomy"), [
    "setup-open-fundoplication",
  ]);
  assert.deepEqual(ids("laparoscopic Nissen fundoplication"), [
    "setup-lap-fundoplication",
  ]);
  assert.deepEqual(ids("awake craniotomy for tumor under MAC"), [
    "setup-awake-craniotomy",
  ]);
});

test("E-06l: conflicting approaches, robotic as laparoscopic, joined hyphens and generic pages", () => {
  const ids = (t: string) => findProcedure(t)?.setupIds;
  assert.deepEqual(ids("laparoscopic right hemicolectomy"), [
    "setup-lap-bowel-resection",
  ]);
  assert.deepEqual(ids("open sigmoid colectomy"), ["setup-colectomy"]);
  assert.deepEqual(ids("robotic myomectomy"), ["setup-lap-myomectomy"]);
  assert.deepEqual(ids("trans-metatarsal amputation"), [
    "setup-transmetatarsal-amputation",
  ]);
  assert.deepEqual(ids("cerclage under spinal"), ["setup-cerclage"]);
  assert.deepEqual(
    ids(
      "postpartum hemorrhage following C-section, back to the OR for exploratory laparotomy",
    ),
    ["setup-postpartum-hemorrhage"],
  );
  assert.deepEqual(ids("exploratory laparotomy for bowel obstruction"), [
    "setup-laparotomy",
  ]);
});

test("E-06n: plural procedure names find their page", () => {
  assert.deepEqual(findProcedure("bilateral cochlear implants")?.setupIds, [
    "setup-cochlear-implant",
  ]);
  assert.equal(
    findProcedure("bilateral cochlear implants")?.text,
    "cochlear implant",
  );
});
