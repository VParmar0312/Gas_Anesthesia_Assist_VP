/**
 * Studio rules §5 and D-12: no review-status text in the product. Questions for the owner go to
 * ops/OWNER-REVIEW.md, never onto a screen. This scans every source file that renders copy.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(__dirname, "..");
const dirs = ["app", "components", "features", "content", "services", "utils"];
const banned = [
  /pending (clinical )?review/i,
  /review build/i,
  /under review/i,
  /needs? (independent )?(clinical )?review/i,
  /awaiting review/i,
  /review is pending/i,
  /TODO: ask/i,
  // B-36: the same claims in other word orders.
  /review (is |are )?pending/i,
  /clinical ownership/i,
  /this build is for review/i,
  /reconciliation draft/i,
  // D-35 (1 Dec 2026): the TestFlight build is a true prototype; no withheld or incomplete notices.
  /\bwithheld\b/i,
  /incomplete reference/i,
  // B-24 (11 Dec 2026): a pediatric badge and module copy slipped past the patterns above.
  /pending (pediatric|source|independent|device)[a-z /]*review/i,
  /monograph pending/i,
  /remains? unavailable/i,
  /no size estimates/i,
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

test("no review-status or owner-question text appears in product source", () => {
  const hits: string[] = [];
  for (const dir of dirs) {
    for (const file of files(join(root, dir))) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (banned.some((re) => re.test(line)))
            hits.push(`${relative(root, file)}:${i + 1}: ${line.trim()}`);
        });
    }
  }
  assert.deepEqual(hits, []);
});
