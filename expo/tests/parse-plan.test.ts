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
import { caseSetups } from "../content/caseSetups";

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
