/**
 * U2.4 (S-078): the pure parts of the case page's motion, kept apart from the views so tests/motion.test.ts can run
 * them: which sections a tick finished (they fold after metrics.motion.foldDelayMs and play the sectionComplete haptic).
 * T-C3.6c (S-888 item 31): a case Capture just built stands whole at once. Its sections rose one after another, and that was over
 * before the sheet had uncovered the page.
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
  anesthesia: readonly string[] = [],
): TodoSection[] {
  if (prev === next || prev.length !== next.length) return [];
  const before = new Map(
    groupBySection(atDepth(prev, depth).shown, anesthesia).map((g) => [g.section, g]),
  );
  return groupBySection(atDepth(next, depth).shown, anesthesia)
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

/**
 * C3.3 (S-889 item 1): a name for each line of a case that stays with the line: its words and where it came from, not its
 * place in the list. With the place for a name, the line under a deleted, moved or restored one was drawn by that one's row: it
 * stood where the row had been swiped to and played a tick nobody made. Two lines that are the same in all are told apart by
 * their order. A line given new words is a new row.
 */
export function lineKeys(items: readonly Pick<CaseItem, "text" | "phase" | "source" | "from">[]): string[] {
  const seen = new Map<string, number>();
  return items.map(({ text, phase, source, from }) => {
    const name = JSON.stringify([text, phase, source, from]);
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n ? `${name} ${n}` : name;
  });
}
