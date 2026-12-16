/**
 * P-09b (ADR-006 G3): compares two evaluation records and exits 1 on any drop.
 *
 *   npm run eval:compare -- <base.json> <new.json>              fail on a count drop or a plan field newly wrong
 *   npm run eval:compare -- <base.json> <new.json> --counts-only fail on a count drop only (two different extractors)
 *   npm run eval:compare -- --latest                            each set: the newest rules record against the one
 *                                                               before it on the same labels (exit 0 when none)
 *
 * Exit 2 when the records cannot be compared (different labels, size or an incomplete run).
 */
import fs from "node:fs";
import path from "node:path";
import {
  compareResults,
  formatComparison,
  type EvalResult,
} from "../content/acgme/evalResult";
import { RESULTS_DIR } from "./eval-results";

const read = (f: string) =>
  JSON.parse(fs.readFileSync(f, "utf8")) as EvalResult;
const countsOnly = process.argv.includes("--counts-only");
const files = process.argv.slice(2).filter((a) => !a.startsWith("--"));

/** Rules records per set, oldest version first (rules-YYYY-MM-DD[letter] sorts by name). */
export function rulesHistory(dir = RESULTS_DIR) {
  const bySet = new Map<string, EvalResult[]>();
  if (!fs.existsSync(dir)) return bySet;
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const r = read(path.join(dir, f));
    if (!r.version.startsWith("rules-")) continue;
    bySet.set(r.fixture, [...(bySet.get(r.fixture) ?? []), r]);
  }
  for (const list of bySet.values())
    list.sort((a, b) => a.version.localeCompare(b.version));
  return bySet;
}

if (require.main === module) {
  if (process.argv.includes("--latest")) {
    let failed = 0;
    for (const [set, list] of rulesHistory()) {
      const latest = list[list.length - 1];
      const base = [...list.slice(0, -1)]
        .reverse()
        .find((r) => r.fixtureSha256 === latest.fixtureSha256);
      if (!base) {
        console.log(
          `${set}: one rules record on these labels (${latest.version}); nothing to compare`,
        );
        continue;
      }
      const c = compareResults(base, latest, { countsOnly });
      console.log(formatComparison(base, latest, c, countsOnly));
      if (!c.ok) failed++;
    }
    process.exitCode = failed ? 1 : 0;
  } else if (files.length === 2) {
    const [base, next] = files.map(read);
    const c = compareResults(base, next, { countsOnly });
    console.log(formatComparison(base, next, c, countsOnly));
    process.exitCode = c.problems.length ? 2 : c.ok ? 0 : 1;
  } else {
    console.error(
      "usage: eval:compare -- <base.json> <new.json> [--counts-only] | --latest",
    );
    process.exitCode = 2;
  }
}
