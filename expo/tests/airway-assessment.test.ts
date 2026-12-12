/**
 * J-K30b: airway assessment before induction (Barash 9e ch 28, Tables 28-7 and 28-8B) and its prefill from the
 * case's own text. Synthetic plans only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { airwayAssessment, AIRWAY_QUESTIONS } from "../utils/airwayRisk";
import { toolDefinitions } from "../content/tools";
import { catalog } from "../content/catalog";
import { searchEntries } from "../services/search";
import { caseRiskScores } from "../content/caseRisk";
import { newCase, type GasCase } from "../content/caseWorkspace";
import type { AcgmeCase } from "../content/acgme/caseModel";

const all = (v: string, mallampati = "I") => ({
  mallampati,
  ...Object.fromEntries(AIRWAY_QUESTIONS.map((q) => [q.id, v])),
});

test("J-K30b: Table 28-7 score and incidence; Mallampati IV counts twice", () => {
  const none = airwayAssessment(all("No"))!;
  assert.equal(none.intubationScore, 0);
  assert.equal(none.intubationIncidence, "0%");
  assert.equal(airwayAssessment(all("No", "II"))!.intubationIncidence, "2%");
  const four = airwayAssessment(all("No", "IV"))!;
  assert.equal(four.intubationScore, 2);
  assert.deepEqual(four.intubationFactors, [
    "Mallampati above I",
    "Mallampati IV",
  ]);
  assert.equal(four.intubationIncidence, "4%");
  const most = airwayAssessment({
    ...all("No", "IV"),
    teeth: "Yes",
    mouth: "Yes",
  })!;
  assert.equal(most.intubationScore, 4);
  assert.equal(most.intubationIncidence, "17%");
  const five = airwayAssessment({ ...all("Yes", "IV") })!;
  assert.equal(five.intubationScore, 5);
  assert.equal(five.intubationIncidence, "17%");
  assert.equal(
    airwayAssessment({ ...all("No", "III"), priorDifficult: "Yes" })!
      .intubationIncidence,
    "4%",
  );
});

test("J-K30b: Langeron's mask factors, high at 2 or more; videolaryngoscopy findings listed", () => {
  assert.equal(
    airwayAssessment({ ...all("No"), beard: "Yes" })!.maskHigh,
    false,
  );
  const two = airwayAssessment({ ...all("No"), beard: "Yes", snoring: "Yes" })!;
  assert.equal(two.maskScore, 2);
  assert.equal(two.maskHigh, true);
  const vl = airwayAssessment({ ...all("No"), tmd: "Yes", mouth: "Yes" })!;
  assert.deepEqual(vl.videoFactors, [
    "Thyromental distance under 6 cm",
    "Small mouth opening",
  ]);
  // Unanswered is never "no".
  assert.equal(airwayAssessment({ ...all("No"), beard: undefined }), null);
  assert.equal(airwayAssessment({ ...all("No"), mallampati: "" }), null);
});

test("J-K30b: the tool reports both scores and is findable", () => {
  const tool = toolDefinitions.find((t) => t.id === "airway-assessment")!;
  assert.deepEqual(tool.sources, ["barash9-ch28"]);
  const out = tool.calculate({ ...all("No", "III"), beard: "Yes", age: "Yes" });
  const get = (l: string) => out.find((r) => r.label === l)?.value;
  assert.equal(
    get("Difficult intubation score"),
    "1 of 5 (Mallampati above I)",
  );
  assert.equal(
    get("Difficult intubation at that score"),
    "2% in the derivation study",
  );
  assert.equal(
    get("Difficult mask ventilation"),
    "High likelihood (2 or more factors)",
  );
  assert.equal(get("Findings that make videolaryngoscopy harder"), "none");
  assert.throws(() => tool.calculate({ mallampati: "II" }));
  for (const q of [
    "airway assessment",
    "Mallampati",
    "difficult mask ventilation",
  ])
    assert.ok(
      searchEntries(catalog, q, "all")
        .slice(0, 3)
        .some((e) => e.id === "airway-assessment"),
      q,
    );
});

const now = new Date("2026-12-11T12:00:00Z");
const withPlan = (planText: string): GasCase => {
  const c = newCase("case-1", {} as AcgmeCase, "name", "Lap chole", now);
  c.planText = planText;
  return c;
};
const airway = (plan: string) =>
  caseRiskScores(withPlan(plan)).find((s) => s.toolId === "airway-assessment");
const values = (plan: string) =>
  Object.fromEntries(
    Object.entries(airway(plan)?.answers ?? {}).map(([k, a]) => [k, a.value]),
  );

test("J-K30b: the case fills what the plan states and leaves the rest to ask", () => {
  const plan =
    "62 yo M, 95 kg, 175 cm, lap chole. Mallampati 3, full beard, snores. TMD 5 cm, mouth opening 4.5 cm.";
  assert.deepEqual(values(plan), {
    mallampati: "III",
    beard: "Yes",
    snoring: "Yes",
    age: "Yes",
    bmi: "Yes",
    tmd: "Yes",
    mouth: "No",
  });
  const s = airway(plan)!;
  assert.equal(s.params.mallampati, "III");
  // Teeth are never read; everything not stated is still to ask.
  assert.ok(s.missing.includes("Upper front teeth present"));
  assert.ok(s.missing.includes("History of difficult intubation"));
  assert.equal(s.answers.beard.evidence.trim(), "full beard");
});

test("J-K30b: negation, doubt, disagreement and the adult rule", () => {
  assert.equal(
    values("No history of difficult intubation. MP 2").priorDifficult,
    "No",
  );
  assert.equal(
    values("Known difficult airway, letter on file").priorDifficult,
    "Yes",
  );
  assert.equal(
    values("Edentulous, neck radiation for laryngeal cancer").neck,
    "Yes",
  );
  assert.equal(values("Edentulous").edentulous, "Yes");
  assert.equal(
    values("Mallampati II. Later exam Mallampati III. Beard").mallampati,
    undefined,
  );
  assert.equal(
    values("Possible difficult airway, beard").priorDifficult,
    undefined,
  );
  assert.equal(values("C-spine fusion, Mallampati 1").movement, "Yes");
  // Snoring, age or BMI alone do not open the airway assessment; children never get it.
  assert.equal(airway("58 yo M, BMI 32, snores, HTN"), undefined);
  assert.ok(
    caseRiskScores(withPlan("58 yo M, BMI 32, snores, HTN")).some(
      (s) => s.toolId === "stop-bang",
    ),
  );
  assert.equal(airway("6 yo M, 20 kg, Mallampati 2"), undefined);
  assert.equal(airway("Lap chole, GA with ETT"), undefined);
});

test("J-K30e: inconsistent, uncertain or unitless airway measurements leave the question open", () => {
  assert.equal(
    values("TMD 5 cm. Thyromental distance 7 cm. MP 2").tmd,
    undefined,
  );
  assert.equal(
    values("Interincisor distance 4 cm. Mouth opening 3 cm. MP 2").mouth,
    undefined,
  );
  assert.equal(values("MP 2. TMD 5, mouth opening 3.").tmd, undefined);
  assert.equal(values("MP 2. TMD 5, mouth opening 3.").mouth, undefined);
  assert.equal(values("MP 2. Possible TMD 5 cm.").tmd, undefined);
  assert.equal(values("MP 2. TMD 5 cm. TMD 5.0 cm.").tmd, "Yes");
  assert.equal(values("TMD 6 cm. Mouth opening 4 cm.").mouth, "No");
});
