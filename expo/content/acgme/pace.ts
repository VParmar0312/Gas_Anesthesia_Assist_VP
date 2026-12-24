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
  /** S-354: ACGME's own number in `completed`, typed by the resident, and its day. The rest are cases in Gas. */
  fromAcgme?: { count: number; asOf: string };
  /**
   * S-497: how many of `completed` came before the pace starts (paceStart): they count, but say nothing about the rate.
   * Of the cases in Gas only: ACGME's number has no dates.
   */
  early?: number;
  /** S-240: intracerebral only: how many of `completed` are known to be open. */
  open?: number;
  /** How many of `completed` do not say whether they were open: older cases, and ACGME's own number (S-556). */
  unclassified?: number;
};
/**
 * Where a minimum stands. S-354: "unsure" when the number is not behind, and ACGME's own number leaves open whether it is
 * met or on pace, or older cases that do not say whether they were open do. S-471, S-542: "majority short" when the number is
 * not behind and too few of the cases were open for ACGME's 20 (majorityShort). "not met" is all that can be said with no
 * residency start.
 */
export type Standing = "met" | "on pace" | "behind" | "unsure" | "majority short" | "not met";
export type PaceRow = RequirementRow & {
  pr: string;
  expected: number;
  status: Exclude<Standing, "not met">;
  /** S-354: ACGME's number may hold first-year cases of a four-year program, so there is no rate and no forecast. */
  undated?: true;
  behindBy: number;
  forecast: number | null;
  shortfall: number;
  /** How many more it takes: up to the minimum, or to an open majority if that is more (S-542). 0 when met. */
  missing: number;
  /** `missing` a month; null with less than a month left (S-558). */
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

/** ACGME's own number: the majority is owed from there on, however high the resident's own target is (D-18). */
const BRAIN_MINIMUM = rules.minimums.find((m) => m.id === "intracerebral")!.minimum;
/**
 * PR 4.4.c.6.a: "care for 20 patients, the majority of which must involve an open cranium". So 11 open ones, and the
 * majority is of those 20: endovascular cases past them take nothing away.
 */
const OPEN_MAJORITY = Math.floor(BRAIN_MINIMUM / 2) + 1;

type Split = Pick<RequirementRow, "completed" | "open" | "unclassified" | "fromAcgme">;
/** No open majority of 20 yet, and the next cases up to 20 cannot make one: 10 or more were not open. So before the 20th too (S-542). */
const tooFew = (completed: number, open: number) => completed - open > BRAIN_MINIMUM - OPEN_MAJORITY && open < OPEN_MAJORITY;
/** Were the cases that do not say so all open, there would be enough. */
const mayBeOpen = (r: Split): boolean => !tooFew(r.completed, (r.open ?? 0) + (r.unclassified ?? 0));

/**
 * S-240, S-542: too few were open. An older case that does not say whether it was open is counted as not open: see
 * mayBeOpen. S-556: with a number from ACGME only when it holds however many of that number were open.
 */
export const majorityShort = (r: Split): boolean =>
  r.open !== undefined && tooFew(r.completed, r.open) && !(r.fromAcgme && mayBeOpen(r));

/** S-542: how many more open cases make the majority of 20, for a row that is majorityShort; 0 for any other. It passes 20 too. */
export const openOwed = (r: Split): number =>
  majorityShort(r) ? OPEN_MAJORITY - r.open! : 0;

/** S-240, S-556: whether enough were open turns on how many of ACGME's own number were, which it does not say. */
export const openNotKnown = (r: Pick<RequirementRow, "ruleId"> & Split): boolean =>
  r.ruleId === "intracerebral" && !!r.fromAcgme && (r.open === undefined || (tooFew(r.completed, r.open) && mayBeOpen(r)));

/** What to look up for a row that is openNotKnown. Not "more than half": 10 of 18 are, but it takes 11; 11 of 30 are not, and are enough. */
export const openCheck = `check on ACGME how many were open: a majority of ${BRAIN_MINIMUM} is ${OPEN_MAJORITY}`;

/** "8 open of 20, 2 unclassified; a majority of 20 needs up to 3 more open", for a row that is majorityShort. */
export const majorityWords = (r: Split): string =>
  `${r.open} open of ${r.completed}${r.unclassified ? `, ${r.unclassified} unclassified` : ""}; a majority of ${BRAIN_MINIMUM} needs ${r.unclassified ? "up to " : ""}${openOwed(r)} more open`;

/** How many more a row that is not met takes. Where ACGME's number leaves the open majority open (openNotKnown), only up to the minimum. */
const missingIn = (r: Split & Pick<RequirementRow, "minimum">): number => Math.max(0, r.minimum - r.completed, openOwed(r));

/**
 * "1.8 a month to finish", or "11 more to finish" with less than a month left (S-558); "" when nothing is missing. S-580:
 * "up to" where fewer do if the cases that do not say so were open, and "at least" where the open majority may take more
 * than the minimum itself, which ACGME's number does not say (openNotKnown).
 */
export function needWords(r: RequirementRow & Partial<Pick<PaceRow, "missing" | "perMonth">>, to: string): string {
  if (!r.missing) return "";
  const least = missingIn({ ...r, open: r.open === undefined ? undefined : r.open + (r.unclassified ?? 0), unclassified: 0 });
  const more = openNotKnown(r) && OPEN_MAJORITY - (r.open ?? 0) > r.missing;
  return `${more ? "at least " : least < r.missing ? "up to " : ""}${r.perMonth ? `${r.perMonth} a month` : `${r.missing} more`} to ${to}`;
}

const isMet = (r: RequirementRow): boolean => r.completed >= r.minimum && !majorityShort(r) && !openNotKnown(r);

/**
 * S-471: the minimums by where they stand, for every screen that says how many are met or on pace: Progress, Today and the
 * weekly review. `short` are the deficits; an intracerebral count without its open majority is one.
 */
export function byStanding<T extends { status: Standing }>(rows: readonly T[]) {
  const at = (...standing: Standing[]) => rows.filter((r) => standing.includes(r.status));
  return { short: at("behind", "majority short", "not met"), unsure: at("unsure"), onPace: at("on pace"), met: at("met") };
}

/** With no residency start there is no pace: each row is met, or it is not met yet. */
export const withoutPace = <T extends RequirementRow>(rows: readonly T[]): (T & { status: Standing })[] =>
  rows.map((r) => ({
    ...r,
    status: isMet(r) ? "met" : majorityShort(r) && !mayBeOpen(r) ? "majority short" : r.completed >= r.minimum ? "unsure" : "not met",
  }));

/**
 * S-354: ACGME's number has no dates. In a three-year program all of it falls in the CA years, so the pace is worked out as
 * before. In a four-year program it is all first-year cases when its day is no later than the start of CA-1; after that
 * nobody can say how many are, so such a row has no rate: no forecast and never "on pace". `expected` is then the least it
 * can be, so "behind" still holds.
 */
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
    const from = row.fromAcgme;
    const allEarly = r.years === 4 && !!from && from.asOf <= start;
    const undated = r.years === 4 && !!from && !allEarly;
    const early = undated ? 0 : (row.early ?? 0) + (allEarly ? from.count : 0);
    // S-497: from the first-year cases to the minimum, so "on pace" and the forecast agree.
    const expected = Math.round(early + Math.max(0, row.minimum - early) * f);
    // Too early for a rate (under 5% of the three years): no forecast rather than a wild one.
    const forecast = f >= 0.05 && !undated ? early + Math.round((row.completed - early) / f) : null;
    const met = isMet(row);
    const status: PaceRow["status"] = met
      ? "met"
      : row.completed < expected
        ? "behind"
        : majorityShort(row)
          ? mayBeOpen(row)
            ? "unsure"
            : "majority short"
          : undated || openNotKnown(row)
            ? "unsure"
            : "on pace";
    const missing = met ? 0 : missingIn(row);
    return {
      ...row,
      pr,
      expected,
      status,
      ...(undated ? { undated } : {}),
      behindBy: status === "behind" ? expected - row.completed : 0,
      forecast,
      shortfall:
        met || forecast === null ? 0 : Math.max(0, row.minimum - forecast),
      missing,
      perMonth: met ? 0 : monthsLeft >= 1 ? Math.ceil((missing / monthsLeft) * 10) / 10 : null,
    };
  });
  const rank = (p: PaceRow) =>
    p.status === "met" ? 2 : p.status === "behind" || p.status === "majority short" ? 0 : 1;
  return out.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      // Before the shortfall, which a row with no forecast does not have.
      b.behindBy - a.behindBy ||
      b.shortfall - a.shortfall ||
      a.completed / a.minimum - b.completed / b.minimum,
  );
}

/** The academic year (1 July to 30 June) that contains `today`. */
export function academicYear(today: string): { start: string; end: string } {
  const y = Number(today.slice(0, 4));
  const startYear = today.slice(5) >= "07-01" ? y : y - 1;
  return { start: `${startYear}-07-01`, end: `${startYear + 1}-06-30` };
}
