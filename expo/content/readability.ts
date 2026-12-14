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

/**
 * S-008 (packet 008; ops/v3/fable/03-VISION-AND-IA.md §5): the three-tier word budgets, counted on every library page
 * as the content stands. Report only: it says how far each tier is from its budget, so presentation changes (glance
 * line, collapsed sections, chips) can be measured before and after. No content is changed here.
 *  - Tier 1, glance: the page summary, at most 12 words and 3 numbers (each number or range is one chip).
 *  - Tier 2, working view: each Quick section (or each "At a glance" row, or each checklist phase), at most 5 bullets,
 *    14 words per bullet and 60 words per section.
 *  - Tier 3, deep dive: each In-depth paragraph, at most 80 words.
 */
export const TIER_BUDGETS = {
  glanceWords: 12,
  glanceNumbers: 3,
  bullets: 5,
  bulletWords: 14,
  sectionWords: 60,
  paragraphWords: 80,
} as const;

/** Numbers as chips: "2–2.5 mg/kg" is one chip, "60 and 80" two. */
export const numberChips = (s: string): number =>
  s.match(/(?<![A-Za-z\d.])\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?/g)
    ?.length ?? 0;

export interface TierSection {
  page: string;
  kind: "quick" | "glance" | "checklist";
  label: string;
  bullets: number[];
}

export interface TierReport {
  pages: number;
  glance: {
    pages: number;
    overWords: number;
    overNumbers: number;
    over: number;
  };
  working: {
    sections: number;
    overBullets: number;
    bullets: number;
    overBulletWords: number;
    overSectionWords: number;
    over: number;
  };
  deep: { paragraphs: number; over: number };
  pagesOverAny: number;
}

export function tierSections(): TierSection[] {
  const out: TierSection[] = [];
  const lines = (body: string) =>
    bodyLines(body)
      .map(words)
      .filter((n) => n > 0);
  for (const e of catalog) {
    const sheet = cheatSheets.find((c) => c.id === e.id);
    const list = checklistFor(e.id);
    if (sheet)
      for (const r of sheet.rows)
        out.push({
          page: e.id,
          kind: "glance",
          label: r.label,
          bullets: lines(r.value),
        });
    else if (!list)
      for (const s of e.quick)
        out.push({
          page: e.id,
          kind: "quick",
          label: s.title,
          bullets: lines(s.body),
        });
    for (const ph of list?.phases ?? [])
      out.push({
        page: e.id,
        kind: "checklist",
        label: ph.phase,
        bullets: ph.items.map((it) => words(it.text)),
      });
  }
  return out;
}

export function tierReport(): TierReport {
  const b = TIER_BUDGETS;
  const over = new Set<string>();
  let overWords = 0,
    overNumbers = 0,
    glanceOver = 0;
  for (const e of catalog) {
    const w = words(e.summary) > b.glanceWords;
    const n = numberChips(e.summary) > b.glanceNumbers;
    if (w) overWords++;
    if (n) overNumbers++;
    if (w || n) {
      glanceOver++;
      over.add(e.id);
    }
  }
  const secs = tierSections();
  let overBullets = 0,
    bullets = 0,
    overBulletWords = 0,
    overSectionWords = 0,
    workingOver = 0;
  for (const s of secs) {
    const tooMany = s.bullets.length > b.bullets;
    const longOnes = s.bullets.filter((n) => n > b.bulletWords).length;
    const tooLong = s.bullets.reduce((a, n) => a + n, 0) > b.sectionWords;
    bullets += s.bullets.length;
    if (tooMany) overBullets++;
    overBulletWords += longOnes;
    if (tooLong) overSectionWords++;
    if (tooMany || longOnes || tooLong) {
      workingOver++;
      over.add(s.page);
    }
  }
  let paragraphs = 0,
    deepOver = 0;
  for (const e of catalog)
    for (const s of e.learn)
      for (const ln of bodyLines(s.body)) {
        const n = words(ln);
        if (!n) continue;
        paragraphs++;
        if (n > b.paragraphWords) {
          deepOver++;
          over.add(e.id);
        }
      }
  return {
    pages: catalog.length,
    glance: { pages: catalog.length, overWords, overNumbers, over: glanceOver },
    working: {
      sections: secs.length,
      overBullets,
      bullets,
      overBulletWords,
      overSectionWords,
      over: workingOver,
    },
    deep: { paragraphs, over: deepOver },
    pagesOverAny: over.size,
  };
}

/**
 * S-008 (03 §5 rule 1): words on a Quick page as it opens, over the pages whose Quick view shows sections (no sheet,
 * no checklist), excluding the page's summary and key points, which show either way. `allOpen` counts every section; `firstOpen` counts the first section in full and each later
 * section's one-line glance (its first line, counted whole, so an upper bound: the screen cuts it to one line).
 */
export function openingWords(): {
  pages: number;
  collapsedSections: number;
  allOpen: number;
  firstOpen: number;
} {
  let pages = 0,
    collapsedSections = 0,
    allOpen = 0,
    firstOpen = 0;
  for (const e of catalog) {
    if (cheatSheets.some((c) => c.id === e.id) || checklistFor(e.id)) continue;
    if (!e.quick.length) continue;
    pages++;
    e.quick.forEach((s, i) => {
      const n = words(s.body);
      allOpen += n;
      if (i === 0) firstOpen += n;
      else {
        collapsedSections++;
        firstOpen += words(bodyLines(s.body)[0] ?? "");
      }
    });
  }
  return { pages, collapsedSections, allOpen, firstOpen };
}
