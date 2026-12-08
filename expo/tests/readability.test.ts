/**
 * W-14: Tool-view readability, measured (npm run readability). Baseline on 7 Dec 2026 (78th run), counted as
 * app/library/[id].tsx renders Quick view: 643 pages, 12,614 blocks, 251 over 40 words on 132 pages. Counting each
 * line of a body as its own block (as it renders): 236 on 132 pages. After the shared block-page paragraph was split
 * into its five sentences, word for word: 208 on 128 pages (summary 76, quick 81, glance 10, checklist 41). The
 * W-14a (79th run): long one-paragraph bodies show as their own sentences (content/bodyLines.ts): 142 on 106 pages
 * (quick 15); At a glance rows too: 132 on 103 pages (glance 0); long
 * summaries as Key points: 81 on 65 pages (summary 25). 81st run: the 17 long source sentences behind generated
 * checklist items and the 37 long summaries and Quick bodies split at their list joints (every value kept, Corrections
 * table), a unit such as "6 h." ends a sentence, and long lines in bodies with their own lines split too: 0 of 13,311.
 * No Tool-view block may be over 40 words.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fkGrade,
  gradeCounts,
  readabilityReport,
  syllables,
  toolViewBlocks,
  words,
  WORD_LIMIT,
} from "../content/readability";
import { LOCAL_ANESTHETIC_GUIDE } from "../content/blockDetails";

test("word count ignores punctuation and counts numbers with units as words", () => {
  assert.equal(words("Propofol 2 mg/kg — titrate."), 4);
  assert.equal(words("  "), 0);
  assert.equal(WORD_LIMIT, 40);
});

test("the shared local anesthetic panel is one sentence per line, each 40 words or less", () => {
  const lines = LOCAL_ANESTHETIC_GUIDE.split("\n");
  assert.equal(lines.length, 5);
  for (const l of lines) assert.ok(words(l) <= WORD_LIMIT, l);
});

test("no Tool-view block is over 40 words", () => {
  const blocks = toolViewBlocks();
  const r = readabilityReport(blocks);
  assert.ok(r.pages >= 643, `pages ${r.pages}`);
  const over = blocks.filter((b) => b.words > WORD_LIMIT);
  assert.deepEqual(
    over.map((b) => `${b.page} · ${b.kind} · ${b.label} (${b.words} words)`),
    [],
  );
});

test("Y-05 reading level: syllable estimate and Flesch-Kincaid grade", () => {
  assert.deepEqual(
    ["cat", "make", "table", "the", "anesthesia", "mg"].map(syllables),
    [1, 1, 2, 1, 4, 1],
  );
  const c = gradeCounts("The cat sat on the mat.");
  assert.deepEqual(c, { words: 6, sentences: 1, syllables: 6 });
  assert.equal(Math.round(fkGrade(c) * 100) / 100, -1.45);
});
