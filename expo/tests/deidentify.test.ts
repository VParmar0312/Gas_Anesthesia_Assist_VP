/**
 * E-02: the on-device de-identifier, one test per identifier type (ADR-002 §4), plus clinical text that must pass
 * untouched. All identifiers below are invented for the test.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  deidentify,
  describeFindings,
  findIdentifiers,
} from "../utils/deidentify";

const types = (t: string, keep: string[] = []) =>
  findIdentifiers(t, keep).map((f) => f.type);

test("record, account and other ID numbers", () => {
  assert.equal(deidentify("MRN: 00482913 seen today").clean, "[ID] seen today");
  assert.equal(
    deidentify("Acct # A55-201 and CSN 7734412").clean,
    "[ID] and [ID]",
  );
  assert.equal(
    deidentify("chart 1234567 reviewed").clean,
    "chart [ID] reviewed",
  );
  assert.equal(deidentify("serial ZX81K4429Q1").clean, "serial [ID]");
});

test("dates of birth and calendar dates; relative days and a year alone are kept", () => {
  assert.deepEqual(types("DOB 03/14/1961"), ["DATE"]);
  assert.deepEqual(types("surgery on 7/4/27 and 2027-07-05"), ["DATE", "DATE"]);
  assert.deepEqual(types("seen January 5, 2027 and 12 Feb"), ["DATE", "DATE"]);
  assert.deepEqual(types("POD 3, admitted in 2027"), []);
  // V-D52u (run 144): the DOB cue has to end its word, or a drug name that starts with it reads as a date of birth.
  assert.deepEqual(types("dobutamine 5 mcg/kg/min, borne well"), []);
  assert.deepEqual(types("DOB06/23/1912"), ["DATE"]);
  // E-03f review: a month glued to the cue is still a date of birth, removed whole.
  for (const t of ["DOBJan 3, 1950", "dobJune 3, 1950", "DOBMarch 3 1950", "bornJan 3, 1950"])
    assert.equal(deidentify(t).clean, "[DATE]", t);
  assert.doesNotMatch(deidentify("Pt DOBJan 3 1950").clean, /1950/);
});

test("ages over 89 only", () => {
  assert.equal(deidentify("93 year old for hip").clean, "[AGE>89] for hip");
  assert.deepEqual(types("a 92yo and a 101-year-old"), ["AGE>89", "AGE>89"]);
  assert.deepEqual(types("a 72 year old"), []);
});

test("phone, email, web address and IP", () => {
  assert.deepEqual(types("call (555) 201-3344 or 555.201.3344"), [
    "CONTACT",
    "CONTACT",
  ]);
  assert.deepEqual(
    types("email jane.doe@example.org, see www.example.org, host 10.0.0.12"),
    ["CONTACT", "CONTACT", "CONTACT"],
  );
});

test("street addresses and ZIP codes", () => {
  assert.equal(
    deidentify("lives at 42 Elm Grove St near FL 33431").clean,
    "lives at [PLACE] near [PLACE]",
  );
  assert.deepEqual(types("zip code 33431-2207"), ["PLACE"]);
});

test("names after a title or 'patient', but staff on the resident's lists are kept", () => {
  assert.equal(
    deidentify("Mrs. Eleanor Vance for lap chole").clean,
    "[NAME] for lap chole",
  );
  assert.equal(deidentify("patient Tomas Reyes, ASA 3").clean, "[NAME], ASA 3");
  assert.equal(deidentify("Name: Priya Nair").clean, "[NAME]");
  assert.equal(
    deidentify("Dr Okafor wants a block", ["Ada Okafor"]).clean,
    "Dr Okafor wants a block",
  );
  assert.equal(
    deidentify("Dr Jon wants a block", ["Jonathan Smith"]).clean,
    "[NAME] wants a block",
  );
});

test("ordinary clinical text passes untouched", () => {
  const text =
    "ASA 3E, ETT 7.0 cuffed at 22 cm, fentanyl 100 mcg, propofol 2 mg/kg, BP 120/80, SpO2 98%, " +
    "ratio 1:2, LMA 4, 30 mL/kg, epidural T8-T9, POD 2, PACU, INR 1.4, Hgb 9.8 g/dL, 1000 mL LR";
  assert.deepEqual(findIdentifiers(text), []);
  assert.equal(deidentify(text).clean, text);
});

test("overlaps are counted once and described for the review screen", () => {
  const r = deidentify(
    "Mr. Alan Turing, DOB 06/23/1912, MRN 1912062, call 555-201-3344",
  );
  assert.equal(r.clean, "[NAME], [DATE], [ID], call [CONTACT]");
  assert.equal(
    describeFindings(r.findings),
    "1 name, 1 date, 1 record or ID number, 1 contact detail",
  );
});

test("E-03b: names with no cue word and cue-based month/day dates; clinical look-alikes stay", () => {
  const types = (t: string) =>
    deidentify(t).findings.map((f) => `${f.type}:${f.text}`);
  assert.deepEqual(types("Room 3: Delgado, 54F, lap chole"), ["NAME:Delgado"]);
  assert.deepEqual(types("Adeyemi, Tolu | TURP"), ["NAME:Adeyemi, Tolu"]);
  assert.deepEqual(types("Talked with Henrik about the spinal"), [
    "NAME:Henrik",
  ]);
  assert.deepEqual(types("Priya is a 45-year-old with OSA"), ["NAME:Priya"]);
  assert.deepEqual(types("moved to 4/15"), ["DATE:4/15"]);
  for (const clinical of [
    "TOF 4/4 before reversal",
    "1/2 NS at 100 mL/h",
    "She is a 45-year-old with OSA",
    "with FiO2 0.5 and PaCO2 40",
    "Marfan, Ehlers-Danlos and other connective tissue disease",
    "Hip fracture, 88 yo F",
    "with Dr. Okafor",
  ])
    assert.deepEqual(
      clinical === "with Dr. Okafor"
        ? deidentify(clinical, ["Ada Okafor"]).findings
        : deidentify(clinical).findings,
      [],
      clinical,
    );
});

test("D-32c: a shape-rule name made of clinical words is a procedure, while real names in the same shapes are still caught", () => {
  assert.deepEqual(findIdentifiers("Hernia Repair, Bilateral 55 yo M"), []);
  assert.deepEqual(findIdentifiers("Carotid Endarterectomy 74 yo M"), []);
  assert.equal(
    findIdentifiers("Whitaker, Ellen - lap chole")[0]?.text,
    "Whitaker, Ellen",
  );
  assert.equal(findIdentifiers("Delgado, 54F")[0]?.text, "Delgado");
  assert.equal(
    findIdentifiers("Pt Right Knee")[0]?.type,
    "NAME",
    "a cue word still wins",
  );
});

test("S-034e: a street address whose street words include a staff word is still removed as PLACE (D-07)", () => {
  for (const [line, address] of [
    ["Lives at 123 Staff Rd", "123 Staff Rd"],
    ["home 123 Att Way, apt 2", "123 Att Way"],
    ["45 Oak Staff Ln", "45 Oak Staff Ln"],
    ["1200 Anesthesia Dr, Springfield", "1200 Anesthesia Dr"],
    ["moved to 88 Attending Ave", "88 Attending Ave"],
    ["9 Anesthesiologist Ct", "9 Anesthesiologist Ct"],
  ]) {
    const place = findIdentifiers(line).find((f) => f.type === "PLACE");
    assert.ok(place, line);
    assert.ok(place.text.startsWith(address), `${line}: ${place.text}`);
    assert.ok(!deidentify(line).clean.includes(address), line);
  }
  // The board shape alone (a time, a staff word, "Dr" and a capitalised name) is not an address.
  for (const line of [
    "0730 Attending Dr. Example",
    "0730 Staff Dr Example",
    "1100 Att Dr. Example TKA",
    "0800 Anesthesiologist Dr Example",
  ])
    assert.ok(!types(line).includes("PLACE"), line);
});
