// S-059: the standing ACGME notice on Log -> Progress folds behind one line; its words are unchanged (D-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const log = readFileSync(join(__dirname, "..", "app", "(tabs)", "log", "index.tsx"), "utf8").replace(/\s+/g, " ");

test("S-059: the ACGME minimums notice sits inside one fold, words intact", () => {
  const start = log.indexOf('<Accordion title="What these counts are, and are not" tone="amber" >');
  assert.ok(start > 0, "fold present");
  const fold = log.slice(start, log.indexOf("</Accordion>", start));
  assert.ok(
    fold.includes(
      "US ACGME minimum experiences, effective July 2026. Program verification is required. This is not the official ACGME log or a competency score. ${independence} No “600 total cases” requirement is asserted. Intracerebral experience must also meet the majority-open condition; months of ICU training are tracked by your program.",
    ),
  );
});

test("S-059: the progress panel stays above the fold line, the requirements below it", () => {
  const fold = log.indexOf('title="What these counts are, and are not"');
  assert.ok(log.indexOf("recorded cases`}") < fold);
  assert.ok(log.indexOf("<Heading>Experience progress & requirements</Heading>") > fold);
});
