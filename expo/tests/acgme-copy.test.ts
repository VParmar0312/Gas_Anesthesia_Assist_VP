/**
 * D-40: no copy claims ACGME endorsement or compliance (ops/ACGME-RULES.md §1.1, the ACGME Non-Endorsement Policy),
 * and the independence statement appears wherever Gas shows minimums, exports a case log or files a case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { independence } from "../content/acgme/independence";

const root = join(__dirname, "..");
const sources = [
  "app",
  "components",
  "features",
  "content",
  "services",
  "utils",
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|json|html)$/.test(name) ? [path] : [];
  });
}

// A sentence that names the ACGME and makes one of these claims, without a negation, is banned.
const claim =
  /\b(endorse[sd]?|endorsement|approved|approves|certified|certifies|accredited|official|partner(ed)?|affiliated|sanctioned|compliant|compliance|meets? (acgme )?(standards|requirements)|guarantee[sd]?|ensures?)\b/i;
const negation = /\b(not|never|no|nor|independent|without|false)\b/i;

export function claims(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => /\bACGME\b/.test(s) && claim.test(s) && !negation.test(s));
}

test("the claim finder catches claims and lets the independence statement through", () => {
  assert.deepEqual(claims(independence), []);
  for (const bad of [
    "Gas is endorsed by the ACGME.",
    "Logging in Gas ensures ACGME compliance.",
    "Meets ACGME standards for case logging.",
    "The official ACGME companion app.",
    "ACGME-approved case logging.",
  ])
    assert.equal(claims(bad).length, 1, bad);
});

test("no product source, store text or web page claims ACGME endorsement or compliance", () => {
  const hits: string[] = [];
  const paths = [
    ...sources.flatMap((d) => files(join(root, d))),
    join(root, "app.json"),
    ...files(join(root, "..", "docs")),
  ];
  for (const file of paths)
    for (const s of claims(readFileSync(file, "utf8")))
      hits.push(`${relative(root, file)}: ${s.slice(0, 160)}`);
  assert.deepEqual(hits, []);
});

test("the independence statement is shown with the minimums, the export, the filing card and how cases count", () => {
  for (const file of [
    "app/(tabs)/log/index.tsx",
    "features/HowCasesCount.tsx",
    "features/filing/MatchCardView.tsx",
    "features/filing/CopyFields.tsx",
    "features/filing/ReconcileView.tsx",
    "content/acgme/exportCases.ts",
  ])
    assert.match(
      readFileSync(join(root, file), "utf8"),
      /\bindependence\b/,
      file,
    );
});
