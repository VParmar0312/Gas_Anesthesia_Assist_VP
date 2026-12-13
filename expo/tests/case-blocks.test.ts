// S-053 (owner, run 137): the long blocks on the case page collapse to a titled row with a count.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const src = fs.readFileSync(
  path.join(__dirname, "..", "features", "case", "CasePage.tsx"),
  "utf8",
);

test("S-053: drugs, reading, calculators and risk scores each open from their own collapsed row", () => {
  for (const title of [
    "Drugs on this case (${drugs.length})",
    "Blocks, tools and reading (${reading.length})",
    "Risk scores for this case (${scores.length})",
    "Calculators for this case",
  ])
    assert.ok(
      src.includes(`<Details\n      title={\`${title}`) ||
        src.includes(`<Details title={\`${title}`),
      title,
    );
  // None of them is a bare heading any more, so the page does not scroll through them unasked.
  for (const heading of [
    "<Heading>Drugs on this case</Heading>",
    "<Heading>Blocks, tools and reading for this case</Heading>",
    "<Heading>Calculators for this case</Heading>",
    "<Heading>Risk scores for this case</Heading>",
  ])
    assert.ok(!src.includes(heading), heading);
});
