/**
 * S-007, F02 (packet 007, 06 mini-spec 2): what a save moved. After a case is logged, the toast shows each minimum it
 * counted toward with its number before and after ("Epidural 12 → 13 of 40"), from the same counting the Progress view
 * uses (deriveRequirements, then the resident's own targets, D-18). Counts are Gas's own log until ACGME reads them
 * back, and a combined spinal-epidural is marked "to confirm" (D-02a). Pure: no React, no storage.
 */
import { deriveRequirements, joiningCases, type CaseRecord } from "../../content/cases";
import type { Start } from "../../content/acgme/startingTotals";
import { applyTargets, type Targets } from "../../content/acgme/targets";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { asReal, isSample } from "../../content/sample";

export type CountMove = {
  title: string;
  from: number;
  to: number;
  of: number;
  /** D-02a: a combined spinal-epidural moved this count; the ACGME's own counting is not yet confirmed. */
  toConfirm: boolean;
};

const CSE = "Combined spinal-epidural";
/** S-354: said for a save that Progress counts only once Gas has filed it; null when there is none. */
export function joinsLater(saved: readonly AcgmeCase[], start: Start): string | null {
  const n = joiningCases(saved, start).length;
  if (!n) return null;
  return n === 1 ? "Counts toward Progress once it is filed" : `${n} count toward Progress once they are filed`;
}
/** "In your Gas log: Spinal anesthesia 31 → 32 of 40"; with ACGME's totals (S-354) the counts are Progress's, not the log's. */
export const movesLine = (moves: readonly CountMove[], start?: Start): string =>
  `${start?.totals ? "On Progress" : "In your Gas log"}: ${moves.map(moveLine).join(" · ")}`;

/** The minimums whose counts change when `saved` joins `before` (one case, or a tally batch). */
export function countMoves(
  legacy: readonly CaseRecord[],
  before: readonly AcgmeCase[],
  saved: readonly AcgmeCase[],
  targets: Targets,
  start?: Start,
): CountMove[] {
  const ids = new Set(saved.map((c) => c.caseId));
  const base = before.filter((c) => !ids.has(c.caseId));
  const rows = (list: AcgmeCase[]) =>
    applyTargets(deriveRequirements([...legacy], list, undefined, start), targets);
  const was = rows(base);
  const now = rows([...base, ...saved]);
  const cse = saved.some(
    (c) => c.kind === "procedure" && c.anesthesia.includes(CSE),
  );
  return now.flatMap((r, i) =>
    r.completed === was[i].completed
      ? []
      : [
          {
            title: r.title,
            from: was[i].completed,
            to: r.completed,
            of: r.minimum,
            toConfirm:
              cse && (r.ruleId === "spinal" || r.ruleId === "epidural"),
          },
        ],
  );
}

/** "Epidural 12 → 13 of 40", with "(CSE: to confirm)" where D-02a applies. */
export function moveLine(m: CountMove): string {
  return `${m.title} ${m.from} → ${m.to} of ${m.of}${m.toConfirm ? " (CSE: to confirm)" : ""}`;
}

/** The log entries a save added: those in `after` whose case id was not in `before`. */
export function newEntries(
  before: readonly AcgmeCase[],
  after: readonly AcgmeCase[],
): AcgmeCase[] {
  const ids = new Set(before.map((c) => c.caseId));
  return after.filter((c) => !ids.has(c.caseId));
}

/**
 * S-007: "In your Gas log: Epidural 12 → 13 of 40" for whatever a save added, or null when no count moved (a case that
 * still owes a field does not count yet, D-88). An entry that was already in the log is left out, so re-saving a case
 * never shows a count that moved earlier. S-354: a finished case that ACGME's total may already hold moves nothing yet, and
 * the line says when it will.
 */
export function countLine(
  legacy: readonly CaseRecord[],
  before: readonly AcgmeCase[],
  after: readonly AcgmeCase[],
  targets: Targets,
  start?: Start,
): string | null {
  const added = newEntries(before, after);
  // U3.7 (S-083): the welcome sample counts toward nothing, so its line shows what a real case would move, marked
  // "Sample:" (never "Suggested", D-60/D-51).
  if (added.length && added.every(isSample)) {
    const moves = countMoves(legacy, before, added.map(asReal), targets, start);
    // A sample that would move nothing has no count line; the case page says what it is (content/sample.ts).
    return moves.length ? `Sample: ${moves.map(moveLine).join(" · ")}` : null;
  }
  const moves = countMoves(legacy, before, added, targets, start);
  if (moves.length) return movesLine(moves, start);
  return start ? joinsLater(added, start) : null;
}
