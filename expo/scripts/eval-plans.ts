/** E-09: prints the per-field report for every extractor on the E-07 golden set (tests/fixtures/plan-golden.json). */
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
    path.join(__dirname, "..", "tests", "fixtures", "plan-golden.json"),
    "utf8",
  ),
);
console.log(formatReport(evaluatePlans(golden.cases, rulesExtractor)));
