/**
 * W-14: the readability measure for Tool view (Quick view) on every library page (ops/design/CASE-WORKSPACE.md §5):
 * the blocks a resident reads first, with their word counts. A block over 40 words is flagged. Blocks are the page
 * summary, each Quick section (pages with an "At a glance" sheet show the sheet instead; pages with a checklist show
 * the checklist and keep their sections for In-depth), each sheet row, and each checklist item, as
 * app/library/[id].tsx renders them. Counting only; no content is changed here.
 */
import { catalog, cheatSheets } from "./catalog";
import { checklistFor } from "./caseChecklists";
import {
  asPoint,
  bodyLines,
  keyPoints,
  sentences,
  words,
  WORD_LIMIT,
} from "./bodyLines";

export { words, WORD_LIMIT };

export type BlockKind = "summary" | "quick" | "glance" | "checklist";

export interface Block {
  page: string;
  kind: BlockKind;
  label: string;
  words: number;
  /** The text as the screen shows it (Y-05 measures its rendered lines; scripts/line-audit.js). */
  text: string;
}

export function toolViewBlocks(): Block[] {
  const out: Block[] = [];
  for (const e of catalog) {
    const sheet = cheatSheets.find((c) => c.id === e.id);
    const list = checklistFor(e.id);
    // A long summary shows as key points (content/bodyLines.ts keyPoints), one block per point.
    const points = keyPoints(e.summary);
    for (const [i, ln] of (points ?? [e.summary]).entries())
      out.push({
        page: e.id,
        kind: "summary",
        label: i ? `summary · point ${i + 1}` : "summary",
        words: words(ln),
        text: points ? `• ${asPoint(ln)}` : ln,
      });
    if (sheet)
      for (const r of sheet.rows)
        for (const [i, ln] of bodyLines(r.value).entries())
          out.push({
            page: e.id,
            kind: "glance",
            label: i ? `${r.label} · line ${i + 1}` : r.label,
            words: words(ln),
            text: ln,
          });
    // Pages with a checklist (case setups) show their sections only in In-depth view.
    else if (!list)
      for (const s of e.quick)
        // A body's lines render as separate lines (CABG steps, bullet lists), so each line is one block.
        for (const [i, ln] of bodyLines(s.body).entries())
          if (words(ln) > 0)
            out.push({
              page: e.id,
              kind: "quick",
              label: i ? `${s.title} · line ${i + 1}` : s.title,
              words: words(ln),
              text: ln,
            });
    for (const ph of list?.phases ?? [])
      for (const it of ph.items)
        out.push({
          page: e.id,
          kind: "checklist",
          label: `${ph.phase}: ${it.text.slice(0, 40)}`,
          words: words(it.text),
          text: it.text,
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

/**
 * Y-05: reading level. Syllables by vowel groups (a trailing silent "e" drops one; every word has at least one), the
 * usual estimate for English text. Clinical words and abbreviations make it read high, so it is a trend measure for
 * Tool view, not a target a clinical page has to meet.
 */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 1;
  const groups = w.match(/[aeiouy]+/g)?.length ?? 0;
  const silentE = /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w) ? 1 : 0;
  return Math.max(1, groups - silentE);
}

/** Flesch-Kincaid grade level of a text: 0.39 × words per sentence + 11.8 × syllables per word − 15.59. */
export function gradeCounts(text: string): {
  words: number;
  sentences: number;
  syllables: number;
} {
  const ws = text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  return {
    words: ws.length,
    sentences: Math.max(1, sentences(text).length),
    syllables: ws.reduce((n, w) => n + syllables(w), 0),
  };
}

export function fkGrade(c: {
  words: number;
  sentences: number;
  syllables: number;
}): number {
  if (!c.words) return 0;
  return (
    0.39 * (c.words / c.sentences) + 11.8 * (c.syllables / c.words) - 15.59
  );
}

/** Y-05: the grade level of all Tool-view text of each kind (pooled counts) and the median block. */
export function gradeReport(
  blocks: Block[],
): Record<BlockKind | "all", { grade: number; median: number }> {
  const one = (bs: Block[]) => {
    const cs = bs.map((b) => gradeCounts(b.text));
    const sum = cs.reduce(
      (a, c) => ({
        words: a.words + c.words,
        sentences: a.sentences + c.sentences,
        syllables: a.syllables + c.syllables,
      }),
      { words: 0, sentences: 0, syllables: 0 },
    );
    const gs = cs.map(fkGrade).sort((a, b) => a - b);
    return {
      grade: Math.round(fkGrade(sum) * 10) / 10,
      median: Math.round((gs[Math.floor(gs.length / 2)] ?? 0) * 10) / 10,
    };
  };
  const kinds: BlockKind[] = ["summary", "quick", "glance", "checklist"];
  return {
    ...(Object.fromEntries(
      kinds.map((k) => [k, one(blocks.filter((b) => b.kind === k))]),
    ) as Record<BlockKind, { grade: number; median: number }>),
    all: one(blocks),
  };
}
