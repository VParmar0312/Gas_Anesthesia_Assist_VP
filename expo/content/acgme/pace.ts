/**
 * D-16: progress against the ACGME minimums with pace and a forecast. Straight-line: the share of the three CA years
 * that has passed (paceStart) sets the expected count today, and the current rate projects the count at graduation. Rows
 * that will fall short come first; rows already met go last. Every row carries its Program Requirements section (citation).
 * A forecast is an arithmetic projection, not a judgment of competence; the program director verifies logs (PR 4.11.n).
 */
import { rules } from "./rules";

export type Residency = { start: string; years: 3 | 4 };
export type RequirementRow = {
  id: string;
  ruleId: string;
  title: string;
  minimum: number;
  completed: number;
  /** S-497: how many of `completed` came before the pace starts (paceStart): they count, but say nothing about the rate. */
  early?: number;
  /** S-240: intracerebral only: how many of `completed` were open. */
  open?: number;
  /** Of those, how many older cases do not say whether they were open. */
  unclassified?: number;
};
export type PaceRow = RequirementRow & {
  pr: string;
  expected: number;
  status: "met" | "on pace" | "behind";
  behindBy: number;
  forecast: number | null;
  shortfall: number;
  perMonth: number | null;
};

const DAY = 86_400_000;
const t = (d: string) => Date.parse(`${d}T00:00:00Z`);

export function residencyEnd(r: Residency): string {
  const y = Number(r.start.slice(0, 4)) + r.years;
  return `${y}${r.start.slice(4)}`;
}

/** S-370: the last day of the residency, for the screen: a start of 1 July ends on 30 June. */
export function residencyLastDay(r: Residency): string {
  // By parts: three years after 29 February is a date that does not exist, and parsing it would throw on some engines.
  const [y, m, d] = residencyEnd(r).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

/** Share of the residency elapsed on `today`, 0 to 1. */
export function elapsed(r: Residency, today: string): number {
  const span = t(residencyEnd(r)) - t(r.start);
  return Math.min(1, Math.max(0, (t(today) - t(r.start)) / span));
}

/**
 * S-245: pace runs over the three CA years, so a four-year program's starts a year after the residency does. Cases of
 * the first year still count, but not toward the rate (S-497).
 */
export function paceStart(r: Residency): string {
  const [y, m, d] = r.start.split("-").map(Number);
  return new Date(Date.UTC(y + r.years - 3, m - 1, d)).toISOString().slice(0, 10);
}

/** S-240: the number is reached, but no more than half of the cases were open, so the minimum is not met. */
export const majorityShort = (r: Pick<RequirementRow, "minimum" | "completed" | "open">): boolean =>
  r.open !== undefined && r.completed >= r.minimum && r.open * 2 <= r.completed;

export function paceRows(
  rows: RequirementRow[],
  r: Residency,
  today: string,
): PaceRow[] {
  const start = paceStart(r);
  const f = elapsed({ start, years: 3 }, today);
  const monthsLeft = Math.max(
    0,
    (t(residencyEnd(r)) - Math.max(t(today), t(start))) / (DAY * 30.44),
  );
  const out = rows.map((row) => {
    const pr = rules.minimums.find((m) => m.id === row.ruleId)?.pr ?? "";
    const early = row.early ?? 0;
    // S-497: from the first-year cases to the minimum, so "on pace" and the forecast agree.
    const expected = Math.round(early + Math.max(0, row.minimum - early) * f);
    // Too early for a rate (under 5% of the three years): no forecast rather than a wild one.
    const forecast = f >= 0.05 ? early + Math.round((row.completed - early) / f) : null;
    const met = row.completed >= row.minimum && !majorityShort(row);
    const status: PaceRow["status"] = met
      ? "met"
      : row.completed >= expected
        ? "on pace"
        : "behind";
    const remaining = Math.max(0, row.minimum - row.completed);
    return {
      ...row,
      pr,
      expected,
      status,
      behindBy: status === "behind" ? expected - row.completed : 0,
      forecast,
      shortfall:
        met || forecast === null ? 0 : Math.max(0, row.minimum - forecast),
      perMonth: met
        ? 0
        : monthsLeft > 0
          ? Math.ceil((remaining / monthsLeft) * 10) / 10
          : null,
    };
  });
  const rank = (p: PaceRow) =>
    p.status === "met" ? 2 : p.status === "on pace" ? 1 : 0;
  return out.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      b.shortfall - a.shortfall ||
      b.behindBy - a.behindBy ||
      a.completed / a.minimum - b.completed / b.minimum,
  );
}

/** The academic year (1 July to 30 June) that contains `today`. */
export function academicYear(today: string): { start: string; end: string } {
  const y = Number(today.slice(0, 4));
  const startYear = today.slice(5) >= "07-01" ? y : y - 1;
  return { start: `${startYear}-07-01`, end: `${startYear + 1}-06-30` };
}
