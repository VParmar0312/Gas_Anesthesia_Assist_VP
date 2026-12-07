/** W-14: prints the Tool-view readability report and the longest blocks (npm run readability [-- --top N]). */
import {
  readabilityReport,
  toolViewBlocks,
  WORD_LIMIT,
} from "../content/readability";

const top = Number(process.argv[process.argv.indexOf("--top") + 1]) || 15;
const blocks = toolViewBlocks();
const r = readabilityReport(blocks);
console.log(
  `W-14 Tool view: ${r.pages} pages, ${r.blocks} blocks, ${r.over} over ${WORD_LIMIT} words on ${r.pagesWithOver} pages`,
);
for (const [k, v] of Object.entries(r.byKind))
  console.log(`  ${k}: ${v.over} of ${v.blocks} over`);
console.log(`Longest ${top}:`);
for (const b of [...blocks].sort((a, b) => b.words - a.words).slice(0, top))
  console.log(`  ${b.words} words · ${b.page} · ${b.kind} · ${b.label}`);
