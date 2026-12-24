/**
 * S-242: the one name of a case on every title and button that writes to it, so two open cases never read alike: the
 * procedure, the day unless it is today, and the shortest fact that separates it from another open case of that name.
 */
import { knownFacts, type GasCase } from "./caseWorkspace";
import { isNotMine } from "./logFlow";
import { addDays } from "./serviceDay";
import { isOpen } from "./todayCases";
import { dayTitleIn } from "../utils/dayTitle";

/** "Today", "Tomorrow", "Yesterday", else the date as Today writes it. */
export function dayWord(date: string, today: string): string {
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  return dayTitleIn(date, today);
}

const nameOf = (c: GasCase) => c.draft.procedure?.trim() || "your case";
/** The name as compared: the screen shows several spaces as one, and capitals do not tell two cases apart. */
const compared = (c: GasCase) => nameOf(c).normalize("NFC").replace(/\s+/g, " ").toLowerCase();
export const sameName = (a: GasCase, b: GasCase) => compared(a) === compared(b);
/** A difference is one piece on the screen: no line breaks inside "2nd of 2" or "ASA 3". */
const whole = (text: string) => text.replace(/ /g, "\u00a0");

function ordinal(n: number): string {
  const teen = n % 100 > 10 && n % 100 < 14;
  return `${n}${(!teen && ["", "st", "nd", "rd"][n % 10]) || "th"}`;
}

/** Why a case is not open (isOpen). */
const closedWord = (c: GasCase) => (c.loggedAt || c.filedAt ? "Logged" : isNotMine(c) ? "Not my case" : "Removed from log");

/**
 * What separates the case from the other open cases with its name and day: the ASA class when each has one and all
 * differ ("ASA 3"), else its place among them, the one entered first being the 1st ("2nd of 2"); cases entered together
 * (a board) keep their order. Empty when there is no other.
 */
export function caseDiff(c: GasCase, cases: readonly GasCase[]): string {
  const alike = cases
    .filter((x) => x.id === c.id || (isOpen(x) && x.draft.date === c.draft.date && sameName(x, c)))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (alike.length < 2) return "";
  if (!isOpen(c)) return closedWord(c);
  const asa = alike.map((x) => knownFacts(x.draft, x.asks).asa);
  if (asa.every(Boolean) && new Set(asa).size === asa.length) return whole(knownFacts(c.draft, c.asks).asa);
  return whole(`${ordinal(alike.findIndex((x) => x.id === c.id) + 1)} of ${alike.length}`);
}

/** caseDiff for a line that already shows the case's ASA class and status: only its place among the alike cases. */
export function casePlace(c: GasCase, cases: GasCase[]): string {
  const diff = caseDiff(c, cases);
  return diff.includes(whole(" of ")) ? diff : "";
}

/** The day unless it is today, then the difference; either can be missing. */
export function caseMarks(c: GasCase, cases: readonly GasCase[], today: string): string[] {
  const { date } = c.draft;
  return [date === today ? "" : dayWord(date, today), caseDiff(c, cases)].filter(Boolean);
}

/**
 * "Lap chole", "Lap chole · Tomorrow", "Lap chole · Yesterday · 2nd of 2". S-478: a case that is not open always says so
 * ("Lap chole · Logged"), so a button never writes to one unsaid.
 */
export const caseName = (c: GasCase, cases: GasCase[], today: string): string =>
  [...new Set([nameOf(c), ...caseMarks(c, cases, today), ...(isOpen(c) ? [] : [closedWord(c)])])].join(" · ");

/** The name under a heading that gives the day: it says its own day only when an open case of another day has the name. */
export function caseTitle(c: GasCase, cases: readonly GasCase[], today: string): string {
  const otherDay = cases.some((x) => isOpen(x) && x.draft.date !== c.draft.date && sameName(x, c));
  const marks = otherDay ? caseMarks(c, cases, today) : [caseDiff(c, cases)].filter(Boolean);
  return [c.draft.procedure?.trim() || "Case", ...marks].join(" · ");
}
