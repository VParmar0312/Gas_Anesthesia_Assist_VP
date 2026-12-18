/**
 * U2.4 (S-078): the pure parts of the case page's motion, kept apart from the views so tests/motion.test.ts can run
 * them. Which sections a tick finished (they fold after metrics.motion.foldDelayMs and play the sectionComplete
 * haptic), and the one-shot that lets a case built from Capture assemble its sections once, on its first show only.
 */
import {
  atDepth,
  groupBySection,
  type Depth,
  type TodoSection,
} from "../content/caseSections";
import type { CaseItem } from "../content/caseWorkspace";

/**
 * The sections that went from below their total to their total because items were ticked between `prev` and `next`
 * (the same checklist, before and after one save), at the depth the page draws. A list that grew or shrank (an item
 * added, deleted or restored) and a section whose total changed are not a completion: nothing was ticked to finish it.
 */
export function sectionsCompleted(
  prev: readonly CaseItem[],
  next: readonly CaseItem[],
  depth: Depth,
): TodoSection[] {
  if (prev === next || prev.length !== next.length) return [];
  const before = new Map(
    groupBySection(atDepth(prev, depth).shown).map((g) => [g.section, g]),
  );
  return groupBySection(atDepth(next, depth).shown)
    .filter((g) => {
      const b = before.get(g.section);
      return (
        !!b &&
        g.total > 0 &&
        b.total === g.total &&
        b.done < b.total &&
        g.done === g.total
      );
    })
    .map((g) => g.section);
}

/** The delay before the section at `index` fades in when a captured case assembles. */
export const assembleDelay = (index: number, staggerMs: number): number =>
  Math.max(0, index) * staggerMs;

// One slot: the case Capture just built and opened. Read on the case page's first mount, cleared once read.
let justCaptured: string | null = null;

/** Capture built this case and is opening it: its sections assemble once. */
export function markJustCaptured(id: string): void {
  justCaptured = id;
}

/** True only for the case Capture just built, until clearJustCaptured. Safe to call twice in one mount. */
export function isJustCaptured(id: string): boolean {
  return justCaptured === id;
}

/** Called once the sections have started to assemble, so a later show of the case never does it again. */
export function clearJustCaptured(id: string): void {
  if (justCaptured === id) justCaptured = null;
}
