/** W-14: prints the Tool-view readability report and the longest blocks (npm run readability [-- --top N]). */
import {
  gradeReport,
  readabilityReport,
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
console.log(`Longest ${top}:`);
for (const b of [...blocks].sort((a, b) => b.words - a.words).slice(0, top))
  console.log(`  ${b.words} words · ${b.page} · ${b.kind} · ${b.label}`);
if (jsonAt > 0) {
  writeFileSync(process.argv[jsonAt + 1], JSON.stringify(blocks));
  console.log(`Wrote ${blocks.length} blocks to ${process.argv[jsonAt + 1]}`);
}
