/**
 * E-17: risk scores pre-filled from the case by rules. Golden synthetic plans (no patient data): each line states
 * which questions must be answered and how, and which must stay unanswered. A wrong "No" is as bad as a wrong "Yes",
 * so the negation, doubt and conflict cases are here too.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { newCase, type GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";
import {
  caseRiskScores,
  caseLabs,
  caseToolExtras,
  creatinineMgDl,
  readFindings,
  readCreatinine,
} from "../content/caseRisk";

const now = new Date("2026-12-11T12:00:00Z");
const withPlan = (planText: string): GasCase => {
  const c = newCase("case-1", {} as AcgmeCase, "name", "Lap chole", now);
  c.planText = planText;
  return c;
};
const score = (plan: string, id: string) =>
  caseRiskScores(withPlan(plan)).find((s) => s.toolId === id);
const values = (plan: string, id: string) =>
  Object.fromEntries(
    Object.entries(score(plan, id)?.answers ?? {}).map(([k, a]) => [
      k,
      a.value,
    ]),
  );

test("a full adult plan answers what it states and nothing else", () => {
  const plan =
    "67 yo F for lap chole, 98 kg, 160 cm. PMH: HTN, CAD s/p PCI, insulin-dependent DM, Cr 1.4. Snores. Nonsmoker. Hx PONV.";
  assert.deepEqual(values(plan, "stop-bang"), {
    snoring: "Yes",
    pressure: "Yes",
    bmi: "Yes",
    age: "Yes",
    male: "No",
  });
  assert.deepEqual(values(plan, "apfel"), {
    female: "Yes",
    history: "Yes",
    nonsmoker: "Yes",
  });
  assert.deepEqual(values(plan, "rcri"), {
    ihd: "Yes",
    insulin: "Yes",
    creatinine: "No",
  });
  // Never answered from a plan: tiredness, observed apnea, neck, postoperative opioids, high-risk surgery, CHF, CVD here.
  const stop = score(plan, "stop-bang")!;
  assert.equal(stop.missing.length, 3);
  assert.deepEqual(score(plan, "apfel")!.missing, [
    "Postoperative opioids expected",
  ]);
  assert.deepEqual(stop.params, {
    snoring: "Yes",
    pressure: "Yes",
    bmi: "Yes",
    age: "Yes",
    male: "No",
  });
});

test("negations answer No; doubt and family history answer nothing", () => {
  assert.deepEqual(
    values("54 yo M. Denies CAD, CHF or stroke. No HTN.", "rcri"),
    { ihd: "No", chf: "No", cvd: "No" },
  );
  assert.equal(values("54 yo M. No HTN.", "stop-bang").pressure, "No");
  assert.equal(
    values("45 yo M, no PMH besides HTN", "stop-bang").pressure,
    "Yes",
  );
  assert.equal(values("60 yo M, possible CAD", "rcri").ihd, undefined);
  assert.equal(values("60 yo M, ?CHF", "rcri").chf, undefined);
  assert.equal(
    values("60 yo M, family history of stroke", "rcri").cvd,
    undefined,
  );
  assert.equal(values("60 yo M, mother had CAD", "rcri").ihd, undefined);
});

test("mentions that disagree answer nothing", () => {
  assert.equal(
    values("HTN. No HTN on recheck", "stop-bang").pressure,
    undefined,
  );
});

test("smoking: current, never, denied and former", () => {
  assert.equal(values("40 yo F, smoker 1 ppd", "apfel").nonsmoker, "No");
  assert.equal(values("40 yo F, never smoker", "apfel").nonsmoker, "Yes");
  assert.equal(values("40 yo F, denies tobacco", "apfel").nonsmoker, "Yes");
  assert.equal(
    values("40 yo F, former smoker, quit 2019", "apfel").nonsmoker,
    undefined,
  );
  assert.equal(values("40 yo F, ex-smoker", "apfel").nonsmoker, undefined);
});

test("sex: words and age shorthand count; catheter sizes do not", () => {
  assert.equal(readFindings(["72M for TURP"]).male?.value, "Yes");
  assert.equal(readFindings(["Plan: 16F Foley, GA"]).female, undefined);
  assert.equal(readFindings(["7F sheath via femoral"]).female, undefined);
  assert.equal(readFindings(["G2P1 at 39 weeks"]).female?.value, "Yes");
  assert.equal(readFindings(["65 year old woman"]).female?.value, "Yes");
  assert.equal(
    readFindings(["65 year old woman", "man"]).female,
    undefined,
    "both sexes stated",
  );
  assert.equal(readFindings(["manual inline stabilization"]).male, undefined);
});

test("PONV is history only with a history word; a PONV plan item is not history", () => {
  assert.equal(readFindings(["PONV: dex + ondansetron"]).ponv, undefined);
  assert.equal(readFindings(["hx of PONV"]).ponv?.value, "Yes");
  assert.equal(readFindings(["motion sickness"]).ponv?.value, "Yes");
  assert.equal(readFindings(["no hx of PONV"]).ponv?.value, "No");
});

test("RCRI words: stroke volume and a bare MI do not count; insulin needs a home-use word", () => {
  assert.equal(
    readFindings(["monitor stroke volume variation"]).cvd,
    undefined,
  );
  assert.equal(readFindings(["MI on echo"]).ihd, undefined);
  assert.equal(readFindings(["prior MI 2019"]).ihd?.value, "Yes");
  assert.equal(readFindings(["insulin gtt per protocol"]).insulin, undefined);
  assert.equal(readFindings(["on insulin glargine"]).insulin?.value, "Yes");
});

test("creatinine in mg/dL only", () => {
  assert.equal(readCreatinine(["Cr 2.4"])?.value, "Yes");
  assert.equal(readCreatinine(["creatinine: 1.1"])?.value, "No");
  assert.equal(readCreatinine(["Cr 2.0"])?.value, "No", "over 2.0, not at it");
  assert.equal(readCreatinine(["creat 177"]), undefined, "µmol/L is not read");
});

test("no score for a child, and none when the case states nothing", () => {
  assert.deepEqual(caseRiskScores(withPlan("6 yo M, 20 kg, T&A, snores")), []);
  assert.deepEqual(caseRiskScores(withPlan("Lap chole, GA with ETT")), []);
});

test("BMI from an explicit value or from weight and height", () => {
  assert.equal(values("BMI 42, OSA", "stop-bang").bmi, "Yes");
  assert.equal(values("70 kg, 175 cm", "stop-bang").bmi, "No");
});

test("a 'no' earlier in the sentence leaves a later list item unanswered", () => {
  assert.equal(values("60 yo M. PMH: HTN, no DM, CHF", "rcri").chf, undefined);
  assert.equal(
    values("60 yo M. PMH: HTN, no DM, CHF", "stop-bang").pressure,
    "Yes",
  );
});

test("a denial carries through an 'or' list only", () => {
  assert.equal(
    values("58 yo M. Denies smoking, drinks socially, HTN", "stop-bang")
      .pressure,
    undefined,
  );
  assert.equal(values("58 yo M. Denies CAD, CHF or stroke", "rcri").chf, "No");
});

test("a case link answers only the tool's own choices, with values it offers", async () => {
  const { choicesFromParams } = await import("../content/caseSizing");
  const { toolDefinitions } = await import("../content/tools");
  const apfel = toolDefinitions.find((t) => t.id === "apfel")!;
  assert.deepEqual(
    choicesFromParams(apfel, {
      id: "apfel",
      female: "Yes",
      history: "maybe",
      nonsmoker: ["No"],
      weight: "70",
    }),
    { female: "Yes", nonsmoker: "No" },
  );
});

test("a carried denial shows the whole sentence as its evidence", () => {
  const chf = score("58 yo M. Denies CAD, CHF or stroke", "rcri")!.answers.chf;
  assert.equal(chf.evidence, "Denies CAD, CHF or stroke");
  assert.equal(chf.label, "History of congestive heart failure");
});

test("E-16: the adult tube tool and creatinine clearance take the stated sex and an agreeing creatinine", () => {
  const x = caseToolExtras(
    withPlan("67 yo F for lap chole, 98 kg, 160 cm. PMH: HTN, Cr 1.4."),
  );
  assert.deepEqual(x["adult-ett"]?.params, { sex: "Female" });
  assert.deepEqual(x.crcl?.params, { sex: "female", cr: "1.4" });
  assert.deepEqual(x.crcl?.evidence, ["67 yo F for lap chole", "Cr 1.4"]);
  // The values are the tools' own choice values and in the creatinine field's range.
  assert.deepEqual(
    caseToolExtras(withPlan("54M, cr 0.9"))["adult-ett"]?.params,
    { sex: "Male" },
  );
  // Disagreeing creatinines, both sexes, a child: nothing.
  assert.equal(
    creatinineMgDl(["Cr 1.4 on admission, Cr 2.1 today"]),
    undefined,
  );
  assert.equal(creatinineMgDl(["creat 177"]), undefined, "µmol/L is not read");
  assert.equal(
    caseToolExtras(withPlan("twins: 34 yo F and 36 yo M")).crcl,
    undefined,
  );
  assert.deepEqual(caseToolExtras(withPlan("6 yo M for T&A, Cr 0.4")), {});
});

test("E-16: hemoglobin and hematocrit fill the blood loss model (any age) and the expected rise (adults)", () => {
  assert.deepEqual(caseLabs(["H/H 12.1/36"]), {
    hb: { v: "12.1", evidence: "H/H 12.1/36" },
    hct: { v: "36", evidence: "H/H 12.1/36" },
  });
  assert.deepEqual(caseLabs(["Hgb 11 on admission, Hgb 9.2 today"]), {});
  assert.deepEqual(caseLabs(["Hb 120 g/L"]), {}, "g/L is not read as g/dL");
  assert.deepEqual(caseLabs(["HbA1c 7.2%"]), {}, "HbA1c is not hemoglobin");
  assert.deepEqual(caseLabs(["Hb 120"]), {}, "120 is not read as 12");
  const adult = caseToolExtras(
    withPlan("58 yo M, Hgb 13.5, Hct 40. Plan GETA"),
  );
  assert.deepEqual(adult.blood?.params, { initial: "40" });
  assert.deepEqual(adult.transfusion?.params, { hb: "13.5", hct: "40" });
  const child = caseToolExtras(
    withPlan("4 yo F, 16 kg, Hct 35, for craniofacial"),
  );
  assert.deepEqual(child.blood?.params, { initial: "35" });
  assert.equal(child.transfusion, undefined, "adult rules of thumb only");
});
