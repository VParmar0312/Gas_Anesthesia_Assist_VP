/**
 * W-14: the readability measure for Tool view (Quick view) on every library page (ops/design/CASE-WORKSPACE.md §5):
 * the blocks a resident reads first, with their word counts. A block over 40 words is flagged. Blocks are the page
 * summary, each Quick section (pages with an "At a glance" sheet show the sheet instead; pages with a checklist show
 * the checklist and keep their sections for In-depth), each sheet row, and each checklist item, as
 * app/library/[id].tsx renders them. Counting only; no content is changed here.
 */
import { catalog, cheatSheets } from "./catalog";
import { checklistFor } from "./caseChecklists";

export const WORD_LIMIT = 40;

export type BlockKind = "summary" | "quick" | "glance" | "checklist";

export interface Block {
  page: string;
  kind: BlockKind;
  label: string;
  words: number;
}

export const words = (s: string): number =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export function toolViewBlocks(): Block[] {
  const out: Block[] = [];
  for (const e of catalog) {
    const sheet = cheatSheets.find((c) => c.id === e.id);
    const list = checklistFor(e.id);
    out.push({
      page: e.id,
      kind: "summary",
      label: "summary",
      words: words(e.summary),
    });
    if (sheet)
      for (const r of sheet.rows)
        out.push({
          page: e.id,
          kind: "glance",
          label: r.label,
          words: words(r.value),
        });
    // Pages with a checklist (case setups) show their sections only in In-depth view.
    else if (!list)
      for (const s of e.quick)
        // A body's lines render as separate lines (CABG steps, bullet lists), so each line is one block.
        for (const [i, ln] of s.body.split("\n").entries())
          if (words(ln) > 0)
            out.push({
              page: e.id,
              kind: "quick",
              label: i ? `${s.title} · line ${i + 1}` : s.title,
              words: words(ln),
            });
    for (const ph of list?.phases ?? [])
      for (const it of ph.items)
        out.push({
          page: e.id,
          kind: "checklist",
          label: `${ph.phase}: ${it.text.slice(0, 40)}`,
          words: words(it.text),
        });
  }
  return out;
}

export interface ReadabilityReport {
  pages: number;
  blocks: number;
  over: number;
  byKind: Record<BlockKind, { blocks: number; over: number }>;
  pagesWithOver: number;
}

export function readabilityReport(blocks: Block[]): ReadabilityReport {
  const kinds: BlockKind[] = ["summary", "quick", "glance", "checklist"];
  const byKind = Object.fromEntries(
    kinds.map((k) => {
      const b = blocks.filter((x) => x.kind === k);
      return [
        k,
        {
          blocks: b.length,
          over: b.filter((x) => x.words > WORD_LIMIT).length,
        },
      ];
    }),
  ) as ReadabilityReport["byKind"];
  const overBlocks = blocks.filter((b) => b.words > WORD_LIMIT);
  return {
    pages: new Set(blocks.map((b) => b.page)).size,
    blocks: blocks.length,
    over: overBlocks.length,
    byKind,
    pagesWithOver: new Set(overBlocks.map((b) => b.page)).size,
  };
}
