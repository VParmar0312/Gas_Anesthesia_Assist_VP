/**
 * E-09: prints the per-field report for every extractor on the E-07 golden set (tests/fixtures/plan-golden.json), or
 * on another fixture named as the first argument (E-06f: `npm run eval:plans -- plan-heldout.json`).
 */
import fs from "node:fs";
import path from "node:path";
import {
  evaluatePlans,
  formatReport,
  GoldenPlan,
} from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";

const golden: { cases: GoldenPlan[] } = JSON.parse(
  fs.readFileSync(
    path.join(
      __dirname,
      "..",
      "tests",
      "fixtures",
      process.argv[2] ?? "plan-golden.json",
    ),
    "utf8",
  ),
);
console.log(formatReport(evaluatePlans(golden.cases, rulesExtractor)));
