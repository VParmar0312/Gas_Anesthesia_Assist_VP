import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// S-056: on the OR tab without a case, crisis chips and Start a case come first, the room tools follow, and the full
// crisis list (a repeat of the chips) sits in one fold with its source notice unchanged (D-12).
const src = readFileSync(join(__dirname, "..", "app", "(tabs)", "or", "index.tsx"), "utf8");
const empty = src.slice(src.indexOf('title="In the OR"'));

test("OR without a case: chips, Start a case, tools, then the crisis list folded", () => {
  const order = ["<CrisisChips", 'title="Start a case', "{tools}", "<Accordion title={`All crisis protocols", "crisisEntries.map((entry)"];
  const at = order.map((s) => empty.indexOf(s));
  at.forEach((i, n) => assert.ok(i > 0, `missing ${order[n]}`));
  assert.deepEqual([...at].sort((a, b) => a - b), at);
});

test("the crisis source notice keeps its words inside the fold", () => {
  const fold = empty.slice(empty.indexOf("<Accordion"), empty.indexOf("</Accordion>"));
  assert.match(fold.replace(/\s+/g, " "), /These summaries are checked against their sources\. They do not replace the full algorithms, your training or the emergency team\./);
});

test("every crisis protocol stays one tap from the top as a chip", () => {
  assert.ok(empty.indexOf("<CrisisChips") < empty.indexOf("<Button"));
  assert.match(src, /crisisEntries\.map\(\(e\) => \(\s*<Button/);
});
