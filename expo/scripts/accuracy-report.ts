/** E-24. Local-only report. No model calls or fixture text in the output. */
import fs from "node:fs";
import path from "node:path";
import { evaluateDeid, type DeidSnippet } from "../utils/deidEval";
import {
  evaluatePlans,
  PLAN_FIELDS,
  type GoldenPlan,
  type PlanField,
} from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import { boardPrediction } from "./board-prediction";

const read = (name: string) =>
  JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "tests", "fixtures", name + ".json"),
      "utf8",
    ),
  );

export function assessment(correct: number, total: number, minimum: number) {
  if (
    ![correct, total, minimum].every(Number.isSafeInteger) ||
    total < 0 ||
    correct < 0 ||
    correct > total ||
    minimum <= 0 ||
    minimum > 100
  )
    throw Error("Invalid accuracy counts or threshold");
  if (total === 0) return "Unmeasured";
  return correct * 100 >= minimum * total ? "Meets" : "Below";
}

const minimums: Record<PlanField, number> = {
  anesthesia: 95,
  ageBand: 95,
  asa: 95,
  emergency: 95,
  category: 95,
  attending: 95,
  weightKg: 90,
  heightCm: 90,
  setup: 90,
};

export function accuracyReport() {
  const gaps: string[] = [];
  const row = (label: string, n: number, total: number, minimum: number) => {
    const status = assessment(n, total, minimum);
    if (status !== "Meets") gaps.push(label);
    return `| ${label} | ${total ? n + "/" + total : "—"} | ${minimum}% | ${status} |`;
  };
  const header = [
    "| Check | Correct | Target | Result |",
    "|---|---:|---:|---|",
  ];
  const lines = [
    "# Preparation accuracy",
    "",
    "Run `npm run --silent eval:accuracy` in expo. Add `-- --strict` for a nonzero exit on any low or missing result. This is an offline engineering report under D-52 and GAS2-07. It grants no clinical approval and changes no app access.",
    "",
    "## Identifier recall",
    "",
    ...header,
  ];
  for (const name of ["deid-golden", "deid-heldout"]) {
    const data: { snippets: DeidSnippet[]; keepNames: string[] } = read(name);
    const r = evaluateDeid(data.snippets, data.keepNames);
    lines.push(row(name, r.caught, r.identifiers, 99));
    if (name === "deid-golden")
      for (const key of ["MRN", "DOB"]) {
        const v = r.byKey[key];
        lines.push(row(key, v?.caught ?? 0, v?.total ?? 0, 100));
      }
  }
  lines.push(
    "",
    "A hit must cover the entire labeled span. Only the first set labels MRN and date of birth separately. The second set groups all identifiers under one key.",
    "",
    "## Field agreement before resident confirmation",
    "",
    "The extraction target is 95% for ACGME fields and 90% for setup, height and weight. Every row includes cases with absent values. A correct blank counts as a match. Weight tolerance is 0.1 kg and height tolerance is 0.5 cm. Setup must be the sole correct match. Compare integer counts without rounding.",
    "",
    "These synthetic examples have been used for tuning. File names containing heldout reflect the original split. They do not constitute independent validation. Do not pool sets to hide a miss.",
  );
  const board = { name: "Board", version: "W-03", run: boardPrediction };
  for (const name of [
    "plan-golden",
    "plan-heldout",
    "plan-heldout2",
    "plan-heldout3",
    "plan-heldout4",
    "first-detail-golden",
  ]) {
    const first = name === "first-detail-golden";
    const cases: GoldenPlan[] = read(name).cases;
    const r = evaluatePlans(cases, first ? board : rulesExtractor);
    lines.push("", "### " + name + " · " + r.version, "");
    if (first)
      lines.push(
        "Start a case does not extract height or weight on this path. Omit those fields. Resident confirmation of ASA and emergency status receives no automatic credit.",
        "",
      );
    lines.push(...header);
    for (const field of PLAN_FIELDS) {
      if (first && (field === "weightKg" || field === "heightCm")) continue;
      lines.push(
        row(name + " · " + field, r.perField[field], r.total, minimums[field]),
      );
    }
    if (r.misses.length)
      lines.push(
        "",
        "Zero-based fixture rows with mismatches include " +
          [...new Set(r.misses.map((m) => m.index))].join(", ") +
          ".",
      );
  }
  lines.push(
    "",
    "## Evidence still needed",
    "",
    "The deployed model needs a matching prompt and rules evaluation (E-23a). Literature citations need a verified sample (E-22, 100% required). Neither inherits an on-device score. Faculty review remains separate.",
    "",
    ...header,
    row("Live literature citations", 0, 0, 100),
  );
  gaps.push("Deployment-specific model evidence");
  return { gaps, markdown: lines.join("\n") + "\n" };
}
