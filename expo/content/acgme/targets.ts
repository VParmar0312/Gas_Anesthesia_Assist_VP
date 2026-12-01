/**
 * D-18: the resident's own targets. A program can ask for more than the ACGME minimum, so a resident may set a higher
 * target for any minimum; progress and pace then use it, and the row is badged with both numbers so the ACGME minimum
 * is never hidden. A target below the ACGME minimum is refused: the ACGME number is the floor.
 */
import { rules } from "./rules";
import { RequirementRow } from "./pace";

export type Targets = Record<string, number>;
export type TargetedRow<T extends RequirementRow = RequirementRow> = T & {
  acgmeMinimum: number;
  edited: boolean;
};

const MAX_TARGET = 1000;

export const acgmeMinimumOf = (ruleId: string) =>
  rules.minimums.find((m) => m.id === ruleId)?.minimum;

/** Why a typed target cannot be saved, or null when it can. */
export function targetProblem(ruleId: string, text: string): string | null {
  const floor = acgmeMinimumOf(ruleId);
  if (floor === undefined) return "Not an ACGME minimum";
  if (!/^\d+$/.test(text.trim())) return "Enter a whole number";
  const n = Number(text.trim());
  if (n < floor) return `At least the ACGME minimum, ${floor}`;
  if (n > MAX_TARGET) return `At most ${MAX_TARGET}`;
  return null;
}

/** Rows with the resident's target applied; a stored target below the floor is ignored, never applied. */
export function applyTargets<T extends RequirementRow>(
  rows: T[],
  targets: Targets,
): TargetedRow<T>[] {
  return rows.map((r) => {
    const floor = acgmeMinimumOf(r.ruleId) ?? r.minimum;
    const t = targets[r.ruleId];
    const edited = Number.isInteger(t) && t > floor && t <= MAX_TARGET;
    return { ...r, minimum: edited ? t : floor, acgmeMinimum: floor, edited };
  });
}

/** The badge under an edited row, e.g. "Your target 60 · ACGME minimum 40". */
export const targetBadge = (r: {
  minimum: number;
  acgmeMinimum: number;
  edited: boolean;
}) =>
  r.edited
    ? `Your target ${r.minimum} · ACGME minimum ${r.acgmeMinimum}`
    : null;

export function isTargets(value: unknown): value is Targets {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value as Record<string, unknown>).every(
      ([k, v]) =>
        acgmeMinimumOf(k) !== undefined &&
        Number.isInteger(v) &&
        (v as number) > 0,
    )
  );
}
