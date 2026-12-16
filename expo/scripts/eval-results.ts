/**
 * P-09b (ADR-006 G2, G3): shared file handling for machine-readable evaluation records, and the command that writes
 * the rules extractor's record for every plan set:
 *
 *   npm run eval:results            write ops/evals/results/<set>.<rules version>.json for each set in RESULT_SETS
 *   npm run eval:results -- --check exit 1 if a committed record differs from what the rules give today
 *
 * Records hold counts and miss positions only (content/acgme/evalResult.ts), never plan text.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  evaluatePlans,
  type EvalReport,
  type GoldenPlan,
} from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import {
  resultFileName,
  toEvalResult,
  type EvalResult,
} from "../content/acgme/evalResult";

export const RESULTS_DIR = path.join(
  __dirname,
  "..",
  "..",
  "ops",
  "evals",
  "results",
);

/** Every plan set the rules are scored on; the fresh 2026 Q4 set lives outside tests/fixtures (S-021). */
export const RESULT_SETS = [
  "plan-golden.json",
  "plan-heldout.json",
  "plan-heldout2.json",
  "plan-heldout3.json",
  "plan-heldout4.json",
  "plan-injection.json",
  "fresh-2026-q4.json",
];

/** A fixture named by file name: tests/fixtures first, then content/evals (the fresh set). */
export function fixturePath(name: string) {
  const base = path.basename(name);
  const inFixtures = path.join(__dirname, "..", "tests", "fixtures", base);
  if (fs.existsSync(inFixtures)) return inFixtures;
  const inEvals = path.join(__dirname, "..", "content", "evals", base);
  if (fs.existsSync(inEvals)) return inEvals;
  throw Error(`no fixture named ${base} in tests/fixtures or content/evals`);
}

function isFixture(name: string) {
  try {
    fixturePath(name);
    return true;
  } catch {
    return false;
  }
}

export function readFixture(name: string) {
  const raw = fs.readFileSync(fixturePath(name), "utf8");
  return {
    cases: (JSON.parse(raw) as { cases: GoldenPlan[] }).cases,
    sha256: createHash("sha256").update(raw).digest("hex"),
  };
}

export function rulesResult(name: string): EvalResult {
  const { cases, sha256 } = readFixture(name);
  return toEvalResult(
    evaluatePlans(cases, rulesExtractor),
    path.basename(name),
    sha256,
  );
}

export function recordFor(report: EvalReport, name: string, complete = true) {
  return toEvalResult(
    report,
    path.basename(name),
    readFixture(name).sha256,
    complete,
  );
}

/** Writes a record; with no path, into ops/evals/results under its standard name. Returns the path written. */
export function writeResult(r: EvalResult, file?: string) {
  const out = file || path.join(RESULTS_DIR, resultFileName(r));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(r, null, 2) + "\n");
  return out;
}

/** The value after --json, or "" when --json is the last argument or followed by another flag (standard path). */
export function jsonFlag(argv: string[]): string | undefined {
  const i = argv.indexOf("--json");
  if (i < 0) return undefined;
  const v = argv[i + 1];
  // A fixture name after --json is the set to score, not the output path (review, run 142).
  return v && !v.startsWith("--") && !isFixture(v) ? v : "";
}

if (require.main === module) {
  const check = process.argv.includes("--check");
  let bad = 0;
  for (const name of RESULT_SETS) {
    const r = rulesResult(name);
    const file = path.join(RESULTS_DIR, resultFileName(r));
    const want = JSON.stringify(r, null, 2) + "\n";
    if (check) {
      const have = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
      const same = have === want;
      if (!same) bad++;
      console.log(
        `${same ? "same   " : "DIFFERS"} ${path.relative(process.cwd(), file)}`,
      );
    } else {
      writeResult(r, file);
      console.log(`wrote ${path.relative(process.cwd(), file)}`);
    }
  }
  if (bad) {
    console.log(
      `${bad} record(s) differ: run npm run eval:results and compare with the previous version (eval:compare).`,
    );
    process.exitCode = 1;
  }
}
