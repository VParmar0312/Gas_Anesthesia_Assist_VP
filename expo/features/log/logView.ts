/**
 * S-007, F02 (packet 007, 06 mini-spec 2): what a save moved. After a case is logged, the toast shows each minimum it
 * counted toward with its number before and after ("Epidural 12 → 13 of 40"), from the same counting the Progress view
 * uses (deriveRequirements, then the resident's own targets, D-18). Counts are Gas's own log until ACGME reads them
 * back, and a combined spinal-epidural is marked "to confirm" (D-02a). Pure: no React, no storage.
 */
import { deriveRequirements, type CaseRecord } from "../../content/cases";
import { applyTargets, type Targets } from "../../content/acgme/targets";
import type { AcgmeCase } from "../../content/acgme/caseModel";

export type CountMove = {
  title: string;
  from: number;
  to: number;
  of: number;
  /** D-02a: a combined spinal-epidural moved this count; the ACGME's own counting is not yet confirmed. */
  toConfirm: boolean;
};

const CSE = "Combined spinal-epidural";

/** The minimums whose counts change when `saved` joins `before` (one case, or a tally batch). */
export function countMoves(
  legacy: readonly CaseRecord[],
  before: readonly AcgmeCase[],
  saved: readonly AcgmeCase[],
  targets: Targets,
): CountMove[] {
  const ids = new Set(saved.map((c) => c.caseId));
  const base = before.filter((c) => !ids.has(c.caseId));
  const rows = (list: AcgmeCase[]) =>
    applyTargets(deriveRequirements([...legacy], list), targets);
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
