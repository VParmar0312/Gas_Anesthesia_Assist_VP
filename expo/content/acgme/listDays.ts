/**
 * S-568: the day a cell of a pasted list gives. A form that means one day is read ("Dec 1, 2026", "1-Dec-26", "2026-12-01
 * 07:30"). "5/12/2026" can be two days: the other dates of its column say which part is the month, or else the resident
 * does. ACGME's own list is always month first (caseDate.ts listDate). No I/O.
 */
import { addDays } from "../serviceDay";
import { validCaseDate } from "./caseDate";

/** Which part of a date in figures is written first. */
export type DateOrder = "month" | "day" | "year";
/** A day a cell can be; `order`: the one that gives it, when the cell is in figures and does not say. */
type Reading = { day: string; order?: DateOrder };

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DAY = "(\\d{1,2})(?:st|nd|rd|th)?";
const YEAR = "'?(\\d{4}|\\d{2})";
const GAP = "[\\s./-]";
const DAY_MONTH = new RegExp(`^${DAY}(?:\\s+of)?${GAP}*${MONTH},?${GAP}*${YEAR}$`, "i");
const MONTH_DAY = new RegExp(`^${MONTH}${GAP}*${DAY}(?:,\\s*|${GAP}+)${YEAR}$`, "i");
const YEAR_MONTH = new RegExp(`^(\\d{4})${GAP}*${MONTH}${GAP}*(\\d{1,2})$`, "i");

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const WEEKDAY = /^(sun|mon|tue|wed|thu|fri|sat)(?:day|s|sday|nesday|rs?|rsday|urday)?\.?,?\s+/i;
/** A time after the date, and the zone it is in. S-594: Oracle writes "01-DEC-26 07.30.00.000000 AM". */
const TIME = /(?:T|,?\s+(?:at\s+)?)(\d{1,2}[:.]\d{2}(?:[:.]\d{2}(?:\.\d+)?)?(?:\s*[ap]\.?m\.?)?|\d{1,2}\s*[ap]\.?m\.?|(?:[01]\d|2[0-3])[0-5]\d)\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})?$/i;

/** `thisYear`: a year of two figures is ten years back at most and one ahead; without it any will do. */
function inFigures(text: string, thisYear?: number): Reading[] {
  const on = (y: string, month: number | string, d: string, order?: DateOrder): Reading[] => {
    const year = y.length === 4 ? Number(y) : 2000 + Number(y);
    const near = y.length === 4 ? year >= 1990 : !thisYear || (year >= thisYear - 10 && year <= thisYear + 1);
    const day = `${year}-${String(month).padStart(2, "0")}-${d.padStart(2, "0")}`;
    return near && validCaseDate(day) ? [{ day, order }] : [];
  };
  const named = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  let m = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(text) ?? /^(\d{4})()(\d\d)(\d\d)$/.exec(text);
  if (m) return on(m[1], m[3], m[4]);
  if ((m = DAY_MONTH.exec(text))) return on(m[3], named(m[2]), m[1]);
  if ((m = MONTH_DAY.exec(text))) return on(m[3], named(m[1]), m[2]);
  if ((m = YEAR_MONTH.exec(text))) return on(m[1], named(m[2]), m[3]);
  if (!(m = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/.exec(text))) return [];
  const [, a, , b, c] = m;
  const yearFirst = a.length + b.length + c.length === 6 ? on(a, b, c, "year") : [];
  return [...on(c, a, b, "month"), ...on(c, b, a, "day"), ...yearFirst];
}

/** Every day the cell can be, and the date as written, without its weekday and time: nothing else can stand in it. */
function readings(cell: string, thisYear?: number): { written: string; all: Reading[] } {
  const text = cell.trim();
  const weekday = WEEKDAY.exec(text);
  let written = text.slice(weekday?.[0].length ?? 0);
  let all = inFigures(written, thisYear);
  const time = all.length ? null : TIME.exec(written);
  if (time) {
    written = written.slice(0, time.index);
    all = inFigures(written, thisYear);
    // An hour in universal time can be the evening before where the case was. Midnight is a day with no hour.
    if (/^(?:[zug]|[+-]00:?00$)/i.test(time[2] ?? "") && /[1-9]/.test(time[1]))
      all = all.flatMap((r) => [{ ...r, day: addDays(r.day, -1) }, r]);
  }
  if (weekday) all = all.filter((r) => WEEKDAYS[new Date(`${r.day}T12:00:00Z`).getUTCDay()] === weekday[1].toLowerCase());
  return { written, all };
}

/** Whether the cell is a date, whichever day it means. */
export const isListDate = (cell: string): boolean => readings(cell).all.length > 0;

/** The one question for the whole list, on one of its dates. */
export type DateQuestion = { written: string; days: { order: DateOrder; day: string }[] };

/** S-594: the order that a header names: "Date (MM/DD/YYYY)", "Date (day/month/year)". */
export function statedOrder(header: string): DateOrder | undefined {
  const [M, D, Y] = ["(?:m{1,3}|month)", "(?:d{1,2}|day)", "(?:y{4}|y{1,2}|year)"];
  const says = (...parts: string[]) => new RegExp(`(?<![a-z])${parts.join("[\\s/._-]*")}(?![a-z])`, "i").test(header);
  return says(M, D, Y) ? "month" : says(D, M, Y) ? "day" : says(Y, M, D) ? "year" : undefined;
}

/** Which part every date was read with first, and the date that shows it. */
export type DatesRead = { order: DateOrder; written: string };

const distinct = (all: readonly Reading[]) => [...new Set(all.map((r) => r.day))];

/**
 * The days of a column's cells: none for no date, one, or more when it cannot be told. An order counts only when it gives a
 * date for every cell in figures; a column with dates in two orders is not guessed. `asked`: the cells the question is about.
 * `because` (S-594): the date that shows the order is not the header's, or with none there not month first, when others could have been read another way.
 */
export function listDays(
  cells: readonly string[],
  thisYear: number,
  said?: DateOrder,
  /** What the header says (statedOrder). */
  stated?: DateOrder,
): { days: string[][]; asked: boolean[]; question?: DateQuestion; because?: DatesRead } {
  const read = cells.map((c) => readings(c, thisYear));
  const fits = ({ all }: { all: Reading[] }, o: DateOrder) => !all.some((r) => r.order) || all.some((r) => r.order === o);
  const could = (["month", "day", "year"] as const).filter((o) => read.every((r) => fits(r, o)));
  const orders = stated && could.includes(stated) ? [stated] : could;
  const by = (all: readonly Reading[], open: readonly DateOrder[]) =>
    open.length ? all.filter((r) => !r.order || open.includes(r.order)) : all;
  const asked = read.map(({ all }) => orders.length > 1 && distinct(by(all, [orders[0]])).join() !== distinct(by(all, orders)).join());
  const first = read[asked.indexOf(true)];
  const [only] = orders;
  // The date that has no other order; with none, one that the usual order does not fit.
  const shows = read.find(({ all }) => all.length > 0 && all.every((r) => r.order === only)) ?? read.find((r) => !fits(r, stated ?? "month"));
  const decided = could.length === 1 && only !== (stated ?? "month") && read.some(({ all }) => distinct(all).length > distinct(by(all, orders)).length);
  return {
    days: read.map(({ all }) => distinct(by(all, said ? [said] : orders))),
    asked,
    question: first && {
      written: first.written,
      days: orders.map((order) => ({ order, day: by(first.all, [order]).at(-1)!.day })),
    },
    because: decided ? { order: only, written: shows!.written } : undefined,
  };
}
