/**
 * E-06d: spoken or typed case description → ACGME draft fields (content/acgme/parseCaseText.ts). Every sample is
 * synthetic. The first test is the owner's own example sentence (D-39).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ageBandFromYears,
  parseCaseText,
  wordsToNumber,
} from "../content/acgme/parseCaseText";

test("the owner's example: epidural corrected to a combined spinal-epidural, 30-year-old woman", () => {
  const p = parseCaseText(
    "Hey Siri, I'm going to be doing an epidural right now on a 30-year-old woman. I'm going to be doing an epidural spinal combination",
  );
  assert.deepEqual(p.fields.anesthesia, ["Combined spinal-epidural"]);
  assert.equal(p.fields.ageBand, "12 to <65 years");
  assert.deepEqual(p.missing, ["ASA class"]);
  assert.equal(p.fields.emergency, undefined);
});

test("labor epidural, 24 yo, ASA 2", () => {
  const p = parseCaseText("Labor epidural, 24 yo, ASA 2");
  assert.deepEqual(p.fields.anesthesia, ["Epidural"]);
  assert.equal(p.fields.category, "Vaginal delivery");
  assert.equal(p.fields.ageBand, "12 to <65 years");
  assert.equal(p.fields.asa, 2);
  assert.deepEqual(p.missing, []);
});

test("general with an LMA plus an adductor canal block, sixty-seven year old, ASA three", () => {
  const p = parseCaseText(
    "GA with LMA for knee scope plus adductor canal block, sixty-seven year old, ASA three",
  );
  assert.deepEqual(p.fields.anesthesia, [
    "General",
    "Peripheral nerve block, single shot",
  ]);
  assert.equal(p.fields.ageBand, "≥65 years");
  assert.equal(p.fields.asa, 3);
  assert.deepEqual(p.fields.airwayTechniques, ["Supraglottic airway"]);
});

test("emergency laparotomy, ASA 4E, glidescope, A-line", () => {
  const p = parseCaseText(
    "Emergency ex lap, 50 year old man, ASA 4E, intubated with a glidescope, A-line placed",
  );
  assert.deepEqual(p.fields.anesthesia, ["General"]);
  assert.equal(p.fields.asa, 4);
  assert.equal(p.fields.emergency, true);
  assert.deepEqual(p.fields.airwayTechniques, ["Video laryngoscope"]);
  assert.deepEqual(p.fields.vascularAccess, ["Arterial line"]);
});

test("ASA in roman numerals with E", () => {
  const p = parseCaseText("ASA IIIE cesarean under spinal, 31 year old");
  assert.equal(p.fields.asa, 3);
  assert.equal(p.fields.emergency, true);
  assert.equal(p.fields.category, "Cesarean section");
  assert.deepEqual(p.fields.anesthesia, ["Spinal"]);
});

test("words that look like techniques but are not: spinal fusion, Mac 3 blade, general surgery", () => {
  const p = parseCaseText(
    "Spinal fusion under general anesthesia, Mac 3 blade, general surgery resident helped",
  );
  assert.deepEqual(p.fields.anesthesia, ["General"]);
});

test("ages in months, weeks and words map to the ACGME bands", () => {
  assert.equal(
    parseCaseText("six month old for pyloromyotomy, general").fields.ageBand,
    "3 months to <3 years",
  );
  assert.equal(parseCaseText("two week old, GA").fields.ageBand, "<3 months");
  assert.equal(parseCaseText("newborn TEF repair").fields.ageBand, "<3 months");
  assert.equal(
    parseCaseText("7 year old tonsillectomy").fields.ageBand,
    "3 to <12 years",
  );
  assert.equal(
    parseCaseText("an infant for hernia repair").fields.ageBand,
    undefined,
  );
});

test("an age over 89 is removed by the de-identifier and still counts as 65 or over", () => {
  const p = parseCaseText("92 year old hip fracture under spinal, ASA 3");
  assert.equal(p.fields.ageBand, "≥65 years");
  assert.ok(p.findings.some((f) => f.type === "AGE>89"));
  assert.doesNotMatch(p.clean, /92/);
});

test("identifiers are removed before parsing and never returned", () => {
  const p = parseCaseText(
    "Mr. John Smith MRN 12345678, 45 year old, spinal for TKA, ASA 2",
  );
  assert.doesNotMatch(p.clean, /Smith|12345678/);
  assert.ok(p.findings.length >= 2);
  assert.deepEqual(p.fields.anesthesia, ["Spinal"]);
  assert.equal(p.fields.asa, 2);
});

test("procedure categories, including the ambiguous ones left out", () => {
  const cat = (t: string) => parseCaseText(t).fields.category;
  assert.equal(cat("off-pump CABG"), "Cardiac without CPB");
  assert.equal(cat("CABG on cardiopulmonary bypass"), "Cardiac with CPB");
  assert.equal(cat("craniotomy for tumor"), "Intracerebral, open nonvascular");
  assert.equal(cat("aneurysm coiling in IR"), "Intracerebral, endovascular");
  assert.equal(
    cat("high risk c-section for previa"),
    "High-risk cesarean section",
  );
  assert.equal(cat("EVAR"), "Major vessel, endovascular");
  assert.equal(cat("open AAA repair"), "Major vessel, open");
  assert.equal(cat("right VATS wedge"), "Intrathoracic, non-cardiac");
  assert.equal(cat("thyroid lobectomy"), undefined);
  assert.equal(cat("TAVR under MAC"), undefined);
  assert.equal(cat("AAA repair"), undefined);
});

test("continuous versus single-shot nerve blocks", () => {
  assert.deepEqual(
    parseCaseText("interscalene catheter for shoulder").fields.anesthesia,
    ["Peripheral nerve block, continuous"],
  );
  assert.deepEqual(parseCaseText("popliteal block, MAC").fields.anesthesia, [
    "MAC / sedation",
    "Peripheral nerve block, single shot",
  ]);
});

test("difficult airway is classified only when anticipated or unanticipated is said", () => {
  assert.equal(
    parseCaseText("unanticipated difficult airway, fiberoptic").fields
      .difficultAirway,
    "Unanticipated",
  );
  assert.equal(
    parseCaseText("difficult airway").fields.difficultAirway,
    undefined,
  );
});

test("number words and the band boundaries", () => {
  assert.equal(wordsToNumber("thirty-five"), 35);
  assert.equal(wordsToNumber("thirty five"), 35);
  assert.equal(wordsToNumber("twelve"), 12);
  assert.equal(ageBandFromYears(0.24), "<3 months");
  assert.equal(ageBandFromYears(2.99), "3 months to <3 years");
  assert.equal(ageBandFromYears(12), "12 to <65 years");
  assert.equal(ageBandFromYears(65), "≥65 years");
});

test("nothing found: every required field is listed as missing", () => {
  const p = parseCaseText("just finished a case");
  assert.deepEqual(p.missing, [
    "Anesthesia type",
    "Patient age band",
    "ASA class",
  ]);
  assert.deepEqual(p.fields, {});
});

test("E-06j: a delivery named only as history is not the case's category", () => {
  const cat = (t: string) => parseCaseText(t).fields.category;
  assert.equal(
    cat("29 yo F postpartum hemorrhage after vaginal delivery, GA, ASA 3E"),
    undefined,
  );
  assert.equal(
    cat(
      "D&C for retained products following an uncomplicated vaginal delivery",
    ),
    undefined,
  );
  assert.equal(cat("tubal ligation s/p cesarean last week"), undefined);
  assert.equal(cat("status post C-section, now for wound washout"), undefined);
  // The delivery itself still counts.
  assert.equal(cat("repeat C-section under spinal"), "Cesarean section");
  assert.equal(cat("labor epidural for G1P0"), "Vaginal delivery");
  assert.equal(cat("NSVD with epidural"), "Vaginal delivery");
  assert.equal(
    cat("high risk C-section for accreta"),
    "High-risk cesarean section",
  );
});

test("E-06l: anatomic words are not blocks, and a postpartum procedure is not the delivery", () => {
  const anes = (t: string) => parseCaseText(t).fields.anesthesia ?? [];
  const pnb = (t: string) => anes(t).some((a) => a.startsWith("Peripheral"));
  assert.equal(
    pnb("hip hemiarthroplasty for femoral neck fracture under spinal"),
    false,
  );
  assert.equal(pnb("CABG x3 with saphenous vein harvest, GETA"), false);
  assert.equal(pnb("mastectomy with axillary node dissection, GA"), false);
  assert.equal(pnb("popliteal artery bypass under GA"), false);
  assert.equal(pnb("TKA under spinal with femoral block"), true);
  assert.equal(pnb("ankle ORIF under popliteal and saphenous blocks"), true);
  assert.equal(pnb("continuous popliteal sciatic catheter"), true);
  const cat = (t: string) => parseCaseText(t).fields.category;
  assert.equal(
    cat("retained placenta, dosing the labor epidural already in place"),
    undefined,
  );
  assert.equal(
    cat("postpartum tubal ligation using the labor epidural"),
    undefined,
  );
  assert.equal(cat("labor epidural for G2P1"), "Vaginal delivery");
});
