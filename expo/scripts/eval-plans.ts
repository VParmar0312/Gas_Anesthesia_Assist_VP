/**
 * E-09: prints the per-field report for every extractor on the E-07 golden set (tests/fixtures/plan-golden.json), or
 * on another fixture named as the first argument (E-06f: `npm run eval:plans -- plan-heldout.json`; the fresh set
 * `fresh-2026-q4.json` is found in content/evals).
 *
 * P-09b: `--json` also writes the machine-readable record (counts and miss positions, no plan text) to
 * ops/evals/results/<set>.<version>.json, or to the path that follows it.
 */
import path from "node:path";
import { evaluatePlans, formatReport } from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import { jsonFlag, readFixture, recordFor, writeResult } from "./eval-results";

const json = jsonFlag(process.argv);
const name =
  process.argv
    .slice(2)
    .find(
      (a, i, all) =>
        !a.startsWith("--") && (all[i - 1] !== "--json" || json === ""),
    ) ?? "plan-golden.json";
const report = evaluatePlans(readFixture(name).cases, rulesExtractor);
console.log(formatReport(report));
if (json !== undefined) {
  const out = writeResult(recordFor(report, name), json || undefined);
  console.log(`\nRecord written to ${path.relative(process.cwd(), out)}`);
}
