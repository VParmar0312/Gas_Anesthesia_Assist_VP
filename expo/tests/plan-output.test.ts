/** E-01: the paste-to-plan output schema and its device half. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  devicePlanOutput,
  planOutputSchema,
  RISK_SCORE_IDS,
} from "../content/acgme/planOutput";
import { parsePlanText } from "../content/acgme/parsePlan";
import {
  ageBands,
  anesthesiaTypes,
  procedureCategories,
} from "../content/acgme/caseModel";
import { toolDefinitions } from "../content/tools";

const json = JSON.stringify(planOutputSchema);

test("the schema has the six outputs plus questions, and enums come from Gas's own lists", () => {
  assert.deepEqual(
    [...planOutputSchema.required],
    [
      "acgme",
      "log",
      "prepare",
      "calculators",
      "riskScores",
      "literature",
      "questions",
    ],
  );
  const a = planOutputSchema.properties.acgme.properties;
  assert.deepEqual(a.anesthesia.properties.value.items.enum, [
    ...anesthesiaTypes,
  ]);
  assert.deepEqual(a.ageBand.properties.value.enum, [...ageBands]);
  assert.deepEqual(a.category.properties.value.enum, [...procedureCategories]);
  for (const id of RISK_SCORE_IDS)
    assert.ok(
      toolDefinitions.some((t) => t.id === id),
      id,
    );
});

test("no property in the schema can hold a patient identifier, and model values need evidence", () => {
  const names = [...json.matchAll(/"([A-Za-z]+)":\{/g)].map((m) =>
    m[1].toLowerCase(),
  );
  for (const banned of [
    "name",
    "patient",
    "mrn",
    "dob",
    "birth",
    "address",
    "phone",
    "email",
    "ssn",
  ])
    assert.ok(!names.some((n) => n.includes(banned)), banned);
  assert.deepEqual(
    [...planOutputSchema.properties.acgme.properties.asa.required],
    ["value", "evidence"],
  );
});

test("device output: found fields carry evidence, missing required fields become questions", () => {
  const out = devicePlanOutput(
    parsePlanText("for lap chole with Dr. Patel, 82 kg, GETA", ["Patel"]),
  );
  assert.deepEqual(out.acgme.anesthesia, {
    value: ["General"],
    evidence: "GETA",
  });
  assert.equal(out.acgme.attending?.value, "Patel");
  assert.deepEqual(out.log.procedure?.setupIds, ["setup-lap-chole"]);
  assert.equal(out.log.weightKg?.value, 82);
  assert.deepEqual(
    out.questions.map((q) => q.field),
    ["ageBand", "asa"],
  );
  for (const q of out.questions) {
    assert.ok(q.options.length >= 2 && q.options.length <= 8);
  }
  assert.deepEqual(
    [out.calculators, out.riskScores, out.literature],
    [[], [], []],
  );
});
