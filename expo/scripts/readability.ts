/** W-14: prints the Tool-view readability report and the longest blocks (npm run readability [-- --top N]). */
import {
  gradeReport,
  openingWords,
  readabilityReport,
  TIER_BUDGETS,
  tierReport,
  toolViewBlocks,
  WORD_LIMIT,
} from "../content/readability";

import { writeFileSync } from "node:fs";

// Y-05: `--json <file>` also writes every block with its rendered text, for scripts/line-audit.js (repo root).
const jsonAt = process.argv.indexOf("--json");
const top = Number(process.argv[process.argv.indexOf("--top") + 1]) || 15;
const blocks = toolViewBlocks();
const r = readabilityReport(blocks);
console.log(
  `W-14 Tool view: ${r.pages} pages, ${r.blocks} blocks, ${r.over} over ${WORD_LIMIT} words on ${r.pagesWithOver} pages`,
);
for (const [k, v] of Object.entries(r.byKind))
  console.log(`  ${k}: ${v.over} of ${v.blocks} over`);
// Y-05: Flesch-Kincaid grade (pooled text, then the median block); clinical words read high, so watch the trend.
for (const [k, v] of Object.entries(gradeReport(blocks)))
  console.log(`  grade level ${k}: ${v.grade} (median block ${v.median})`);
// S-008: the three-tier budgets (ops/v3/fable/03-VISION-AND-IA.md §5), counted per page; report only.
const t = tierReport();
const B = TIER_BUDGETS;
console.log(
  `S-008 tiers on ${t.pages} pages: ${t.pagesOverAny} pages over at least one budget`,
);
console.log(
  `  tier 1 glance (summary ≤ ${B.glanceWords} words, ≤ ${B.glanceNumbers} numbers): ${t.glance.over} over (${t.glance.overWords} on words, ${t.glance.overNumbers} on numbers)`,
);
console.log(
  `  tier 2 working (≤ ${B.bullets} bullets, ≤ ${B.bulletWords} words each, ≤ ${B.sectionWords} words a section): ${t.working.over} of ${t.working.sections} sections over (${t.working.overBullets} on bullets, ${t.working.overSectionWords} on section words); ${t.working.overBulletWords} of ${t.working.bullets} bullets over ${B.bulletWords} words`,
);
console.log(
  `  tier 3 deep (paragraphs ≤ ${B.paragraphWords} words): ${t.deep.over} of ${t.deep.paragraphs} over`,
);
const o = openingWords();
console.log(
  `  Quick view on open (${o.pages} pages with sections): ${o.allOpen} words with every section open; ${o.firstOpen} with the first open and ${o.collapsedSections} later sections closed to their first line`,
);
console.log(`Longest ${top}:`);
for (const b of [...blocks].sort((a, b) => b.words - a.words).slice(0, top))
  console.log(`  ${b.words} words · ${b.page} · ${b.kind} · ${b.label}`);
if (jsonAt > 0) {
  writeFileSync(process.argv[jsonAt + 1], JSON.stringify(blocks));
  console.log(`Wrote ${blocks.length} blocks to ${process.argv[jsonAt + 1]}`);
}
