/**
 * S-361: a v1.0.0 dose line as one row per use, cut only at the semicolons already in the text. Joined with "; " the
 * rows are the dose string again: no word added, dropped or moved (D-12).
 *
 * Which clauses open a row is this table, sorted by reading each line, not a rule: a colon rule would part "Repeat:",
 * "Pre-eclampsia: same" or ketorolac's half doses from the dose they belong to. A clause that limits or continues the one
 * before stays in its row. A page not in the table keeps its sentence, because a cut would part a dose from its limit,
 * warning or condition, or only cut off a continuation. Epinephrine (drug-11) waits for S-152.
 */
import { clauses } from "../content/bodyLines";

/** Page id to the indexes of the clauses (content/bodyLines.ts) that open a row. */
export const ROW_STARTS: Record<string, number[]> = {
  "drug-1": [0, 1, 2],
  // "(induction)" is written once, after the IM dose, and covers the IV dose before it.
  "drug-3": [0, 2],
  // "total above 5 mg … usually unnecessary" limits Sedation.
  "drug-4": [0, 2],
  "drug-5": [0, 1],
  "drug-6": [0, 1],
  "drug-7": [0, 1],
  "drug-8": [0, 1],
  "drug-9": [0, 1, 2],
  "drug-10": [0, 1],
  "drug-12": [0, 1],
  "drug-15": [0, 1],
  "drug-17": [0, 1, 2],
  "drug-19": [0, 1],
  "drug-20": [0, 1, 2],
  "drug-21": [0, 1],
  "drug-22": [0, 1],
  "drug-23": [0, 1],
  "rx-lorazepam": [0, 1],
  "rx-morphine": [0, 1],
  "rx-hydromorphone": [0, 1],
  "rx-alfentanil": [0, 1],
  "rx-methadone": [0, 1],
  "rx-meperidine-demerol": [0, 1],
  "rx-vecuronium": [0, 1],
  "rx-pancuronium": [0, 1],
  "rx-milrinone": [0, 1],
  "rx-labetalol": [0, 1],
  "rx-esmolol": [0, 1],
  "rx-nitroglycerin": [0, 1],
  "rx-amiodarone": [0, 1, 2],
  // "Repeat:" continues VF/pVT.
  "rx-lidocaine-iv": [0, 2],
  "rx-atropine": [0, 1],
  "rx-tranexamic-acid-txa": [0, 1, 2],
  "rx-calcium-chloride": [0, 1],
  // "Pre-eclampsia: same" means Eclampsia's dose.
  "rx-magnesium-sulfate": [0, 1, 3],
  "rx-ketamine-analgesic": [0, 1],
  "rx-albuterol-salbutamol": [0, 1, 2],
  "rx-ipratropium": [0, 1],
};

/** The rows of a page's v1 dose line, or null for a page that keeps its sentence. */
export function doseRows(id: string, dose: string): string[] | null {
  const starts = ROW_STARTS[id];
  if (!starts) return null;
  const parts = clauses(dose);
  return starts.map((s, i) => parts.slice(s, starts[i + 1]).join("; "));
}

/** A row's use ("Maintenance:", up to its first colon outside brackets) and the rest of it; no use when it names none. */
export function splitUse(row: string): { use: string | null; amount: string } {
  const m = /^((?:[^:(]|\([^)]*\))*:) (.*)$/s.exec(row);
  return m ? { use: m[1], amount: m[2] } : { use: null, amount: row };
}
