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

// One slot: the case Capture just built and is opening, with the time it was marked. Read on the case page's first
// mount and cleared once read. It also lapses on its own (S-136): Capture opens the case only while its form is still
// in front, so a mark made just before a crisis detour would otherwise wait and fire when that case is opened later.
let justCaptured: { id: string; at: number } | null = null;

/** How long a mark lasts. The case page mounts well inside this on the normal path; later it is no longer "just". */
export const JUST_CAPTURED_TTL_MS = 5000;

/** Capture built this case and is opening it: its sections assemble once, if it is shown within the time above. */
export function markJustCaptured(id: string, now: number = Date.now()): void {
  justCaptured = { id, at: now };
}

/**
 * True only for the case Capture just built, within JUST_CAPTURED_TTL_MS of the mark and until clearJustCaptured.
 * A read that finds the mark lapsed drops it; a read that finds it valid changes nothing, so calling twice in one
 * mount is safe.
 */
export function isJustCaptured(id: string, now: number = Date.now()): boolean {
  if (!justCaptured) return false;
  if (now - justCaptured.at > JUST_CAPTURED_TTL_MS) {
    justCaptured = null;
    return false;
  }
  return justCaptured.id === id;
}

/** Called once the sections have started to assemble, so a later show of the case never does it again. */
export function clearJustCaptured(id: string): void {
  if (justCaptured?.id === id) justCaptured = null;
}
