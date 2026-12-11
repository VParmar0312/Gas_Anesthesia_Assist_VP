/**
 * E-01: the paste-to-plan output (ops/design/PASTE-TO-PLAN.md). `PlanOutput` is what the device rules and the model
 * together produce for one plan; `planOutputSchema` is the same structure as JSON Schema for structured outputs, with
 * enumerations taken from Gas's own lists so a model cannot invent a category, setup or calculator. Every model value
 * carries the words of the de-identified plan it came from. There is no field for a patient identifier.
 */
import { ageBands, anesthesiaTypes, procedureCategories } from "./caseModel";
import { caseSetupIndex as caseSetups } from "../caseSetupIndex";
import { toolDefinitions } from "../tools";
import type { ParsedPlan } from "./parsePlan";

/** Gas risk scores the model may propose (inputs only; Gas computes the score). */
export const RISK_SCORE_IDS = [
  "rcri",
  "apfel",
  "stop-bang",
  "dasi",
  "periscope",
] as const;

type Evidence = { evidence: string };

export type PlanOutput = {
  acgme: {
    anesthesia?: { value: (typeof anesthesiaTypes)[number][] } & Evidence;
    ageBand?: { value: (typeof ageBands)[number] } & Evidence;
    asa?: { value: 1 | 2 | 3 | 4 | 5 | 6 } & Evidence;
    emergency?: { value: boolean } & Evidence;
    category?: { value: (typeof procedureCategories)[number] } & Evidence;
    attending?: { value: string } & Evidence;
  };
  log: {
    procedure?: { label: string; setupIds: string[] } & Evidence;
    weightKg?: { value: number } & Evidence;
    heightCm?: { value: number } & Evidence;
  };
  prepare: { item: string; reason: string }[];
  calculators: { toolId: string; inputs: Record<string, number | string> }[];
  riskScores: {
    toolId: string;
    inputs: Record<string, number | string>;
    missing: string[];
  }[];
  literature: { title: string; pmid?: string; doi?: string; why: string }[];
  questions: { field: string; question: string; options: string[] }[];
};

const withEvidence = <T extends object>(value: T) => ({
  type: "object",
  additionalProperties: false,
  required: ["value", "evidence"],
  properties: { value, evidence: { type: "string", minLength: 1 } },
});

export const planOutputSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "acgme",
    "log",
    "prepare",
    "calculators",
    "riskScores",
    "literature",
    "questions",
  ],
  properties: {
    acgme: {
      type: "object",
      additionalProperties: false,
      properties: {
        anesthesia: withEvidence({
          type: "array",
          minItems: 1,
          items: { enum: [...anesthesiaTypes] },
        }),
        ageBand: withEvidence({ enum: [...ageBands] }),
        asa: withEvidence({ enum: [1, 2, 3, 4, 5, 6] }),
        emergency: withEvidence({ type: "boolean" }),
        category: withEvidence({ enum: [...procedureCategories] }),
        attending: withEvidence({ type: "string" }),
      },
    },
    log: {
      type: "object",
      additionalProperties: false,
      properties: {
        procedure: {
          type: "object",
          additionalProperties: false,
          required: ["label", "setupIds", "evidence"],
          properties: {
            label: { type: "string", maxLength: 80 },
            setupIds: {
              type: "array",
              items: { enum: caseSetups.map((s) => s.id) },
            },
            evidence: { type: "string", minLength: 1 },
          },
        },
        weightKg: withEvidence({ type: "number", minimum: 0.3, maximum: 400 }),
        heightCm: withEvidence({ type: "number", minimum: 30, maximum: 250 }),
      },
    },
    prepare: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["item", "reason"],
        properties: {
          item: { type: "string" },
          reason: { type: "string", minLength: 1 },
        },
      },
    },
    calculators: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "inputs"],
        properties: {
          toolId: { enum: toolDefinitions.map((t) => t.id) },
          inputs: {
            type: "object",
            additionalProperties: { type: ["number", "string"] },
          },
        },
      },
    },
    riskScores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["toolId", "inputs", "missing"],
        properties: {
          toolId: { enum: [...RISK_SCORE_IDS] },
          inputs: {
            type: "object",
            additionalProperties: { type: ["number", "string"] },
          },
          missing: { type: "array", items: { type: "string" } },
        },
      },
    },
    literature: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "why"],
        properties: {
          title: { type: "string" },
          pmid: { type: "string", pattern: "^[0-9]{1,9}$" },
          doi: { type: "string", pattern: "^10\\." },
          why: { type: "string" },
        },
      },
    },
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["field", "question", "options"],
        properties: {
          field: { type: "string" },
          question: { type: "string" },
          options: {
            type: "array",
            minItems: 2,
            maxItems: 8,
            items: { type: "string" },
          },
        },
      },
    },
  },
} as const;

/**
 * The device half of the output (offline, no model): the E-06 rules result in PlanOutput form, with a clarifying
 * question, not a guess, for each required ACGME field the rules did not find.
 */
export function devicePlanOutput(p: ParsedPlan): PlanOutput {
  const f = p.fields;
  const e = p.evidence;
  const acgme: PlanOutput["acgme"] = {};
  if (f.anesthesia)
    acgme.anesthesia = { value: f.anesthesia, evidence: e.anesthesia! };
  if (f.ageBand) acgme.ageBand = { value: f.ageBand, evidence: e.ageBand! };
  if (f.asa) acgme.asa = { value: f.asa, evidence: e.asa! };
  if (f.emergency) acgme.emergency = { value: true, evidence: e.emergency! };
  if (f.category) acgme.category = { value: f.category, evidence: e.category! };
  if (p.plan.attending)
    acgme.attending = {
      value: p.plan.attending,
      evidence: p.planEvidence.attending!,
    };
  const log: PlanOutput["log"] = {};
  if (p.plan.procedure)
    log.procedure = {
      label: p.plan.procedure.text,
      setupIds: p.plan.procedure.setupIds,
      evidence: p.planEvidence.procedure!,
    };
  if (p.plan.weightKg !== undefined)
    log.weightKg = {
      value: p.plan.weightKg,
      evidence: p.planEvidence.weightKg!,
    };
  if (p.plan.heightCm !== undefined)
    log.heightCm = {
      value: p.plan.heightCm,
      evidence: p.planEvidence.heightCm!,
    };
  const questions: PlanOutput["questions"] = [];
  if (!f.anesthesia)
    questions.push({
      field: "anesthesia",
      question: "Which anesthesia type?",
      options: [...anesthesiaTypes, "Other"],
    });
  if (!f.ageBand)
    questions.push({
      field: "ageBand",
      question: "Patient age band?",
      options: [...ageBands, "Other"],
    });
  if (!f.asa)
    questions.push({
      field: "asa",
      question: "ASA class?",
      options: ["1", "2", "3", "4", "5", "6"],
    });
  return {
    acgme,
    log,
    prepare: [],
    calculators: [],
    riskScores: [],
    literature: [],
    questions,
  };
}
