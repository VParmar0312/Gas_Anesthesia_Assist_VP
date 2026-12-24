/** E-24. Local-only report. No model calls or fixture text in the output. */
import fs from "node:fs";
import path from "node:path";
import { evaluateDeid, type DeidSnippet } from "../utils/deidEval";
import {
  evaluatePlans,
  fieldCorrect,
  lowerBound,
  PLAN_FIELDS,
  type GoldenPlan,
  type PlanField,
} from "../content/acgme/planEval";
import { RULES_VERSION, rulesExtractor } from "../content/acgme/planExtractors";
import { startPrediction } from "./board-prediction";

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
    return `| ${label} | ${total ? n + "/" + total : "—"} | ${lowerBound(n, total)} | ${minimum}% | ${status} |`;
  };
  const header = [
    "| Check | Correct | 95% lower bound | Target | Result |",
    "|---|---:|---:|---:|---|",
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
    "The 95% lower bound is the Wilson score interval (z = 1.96). It assumes fresh lines, so on a tuned set it says how small the set is, not how the rules will do on new text. The result compares the count with the target, not the bound.",
    "",
    "These synthetic examples have been used for tuning (first-detail-blind only after its one blind score). File names containing heldout reflect the original split. They do not constitute independent validation. Do not pool sets to hide a miss.",
  );
  const start = { name: "Start a case", version: RULES_VERSION, run: startPrediction };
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
    const r = evaluatePlans(cases, first ? start : rulesExtractor);
    lines.push("", "### " + name + " · " + r.version, "");
    if (first)
      lines.push(
        "Start a case does not extract height or weight on this path. Omit those fields. Resident confirmation of ASA and emergency status receives no automatic credit.",
        "",
        "Until 23 Dec 2026 this set was scored through the reader of pasted boards, which Start a case no longer uses for one line (anesthesia 22/24, ASA 20/24, emergency 22/24, setup 24/24). Through the app's own steps the same rules scored 23/24, 24/24, 24/24 and 23/24. That difference is a change of scorer, not of the app.",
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
  const blind: GoldenPlan[] = read("first-detail-blind").cases;
  const guesses = blind.map((g) => startPrediction(g.text, g.staff));
  const blindMisses = new Set<number>();
  lines.push(
    "",
    "### first-detail-blind · " + RULES_VERSION,
    "",
    "Written and hashed before the rules changed, then scored once on 23 Dec 2026 after they were frozen. The agent that changed the rules also wrote these lines, so an independent writer has not checked them. The writer already knew one planned rule (a mask or inhalational induction is General), and lines 47 and 48 test it: without that rule anesthesia is 77/80. That one blind score was 79/80 for anesthesia; the miss, line 54 (an epidural hematoma read as an epidural), was mended later the same day (S-546), so the counts below are no longer blind. Only the three fields below are labeled.",
    "",
    ...header,
  );
  for (const field of ["anesthesia", "asa", "emergency"] as const) {
    const right = blind.filter((g, i) => {
      const ok = fieldCorrect(field, g, guesses[i]);
      if (!ok) blindMisses.add(i);
      return ok;
    }).length;
    lines.push(row("first-detail-blind · " + field, right, blind.length, minimums[field]));
  }
  if (blindMisses.size)
    lines.push("", "Zero-based fixture rows with mismatches include " + [...blindMisses].join(", ") + ".");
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
