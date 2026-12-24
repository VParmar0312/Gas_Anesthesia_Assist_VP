/**
 * K-36a: the workdays a connected calendar shows that have no case logged in Gas. Pure. No calendar: null. Today is left
 * out, and a call that ends today, as its case may still be logged.
 */
import type { AcgmeCase } from "./acgme/caseModel";
import type { CaseRecord } from "./cases";
import { caseDays } from "./caseYear";
import { type Rotation, rotationOn } from "./rotations";
import { classify, type Shift, shiftsOn } from "./schedule";
import type { ScheduleState } from "./scheduleFeeds";
import { addDays } from "./serviceDay";

export const WORKDAY_WINDOW = 14;
/** A longer all-day entry (two weeks of "Night call") does not say which of its days were worked. */
const WORKING_WEEK = 5;
/** Titles the calendar's classifier reads as a call or an OR day, though they say there is no work or no patient. */
const NO_CASES =
  /\bno call\b|\bjeopardy\b|\bphone call\b|\bmeeting\b|\bconference\b|\borientation\b|\blabou?r day\b|\blecture\b|\bdidactic|\bm&m\b|\bsimulation\b/i;

/** The words of a call in house: the shift, who has it, and where. */
const DUTY = new Set(
  ("call night overnight float shift coverage duty team on in house first second third early late short long day evening weekday weekend " +
    "ca pgy resident senior junior general or main hospital campus va ob obstetric obstetrics l&d labor labour delivery cardiac ct cvor heart " +
    "cardiothoracic thoracic vascular neuro peds pediatric pediatrics paediatric regional acute pain aps icu sicu micu ccu critical care trauma " +
    "transplant liver airway code endo anes anesthesia anesthesiology week h hr hrs hour hours " +
    "a b c d and & to until am pm room pacu neurosurgery surgery obstetrical burn ortho spine lung kidney ecmo ep nora gen gor ambulatory outpatient").split(" "),
);
/** Words of a call that beside "night" alone are personal: "Sunday call", but "Friday night" and "Overnight stay". */
const CALL_WORDS =
  /\b((mon|tues?|wed(s|nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?|christmas|thanksgiving|swing|stay|fellow|attending|chief|primary|east|west|north|south|university|children['\u2019]?s?)\b/gi;
/** Said so plainly that other words, such as a hospital's name, may stand beside it. */
const DUTY_PHRASE = /\b(night|overnight|in-?house|ob|cardiac|ct|peds|neuro|trauma)[ -](call|float|shift)\b(?! (schedule|requests?|swaps?)\b)/i;
/**
 * S-559: "Date night" and "Call mom" are no call in house, though the calendar's classifier reads any "call" or "night" as
 * one. A title without such a word had it beside a name, which is not kept, as a phone number is not (parseFeed).
 */
const namesDuty = (title: string): boolean =>
  !/\b(call|night|overnight|24 ?h\w*)\b/i.test(title) ||
  DUTY_PHRASE.test(title) ||
  (/\bcall\b/i.test(title) ? title.replace(CALL_WORDS, " ") : title).toLowerCase().split(/[^a-z0-9&]+/).every((word) => !word || /\d/.test(word) || DUTY.has(word));

/**
 * The shift that shows this day as worked in the OR: an OR day, or a call in house on the day it starts. A rotation
 * block does not say which of its days were worked; home call, clinic (but for pain) and teaching may hold no case.
 */
function workedOn(shifts: readonly Shift[], own: readonly Rotation[], date: string): Shift | undefined {
  const on = shiftsOn(shifts, date);
  if (on.some((s) => s.kind === "off" || s.kind === "postCall")) return undefined;
  // As elsewhere, the resident's own rotation wins over the calendar: a vacation block or an ICU month is no OR day.
  const mine = rotationOn([...own], date);
  if (mine && classify(mine.name).kind === "off") return undefined;
  return on.find((s) => {
    if (NO_CASES.test(s.title) || (s.allDay && s.end >= addDays(s.date, WORKING_WEEK))) return false;
    const service = mine && mine.service !== "Other" ? mine.service : s.service;
    return service !== "Critical care" && (s.kind === "or" || (s.kind === "callIn" && namesDuty(s.title)) || (s.kind === "clinic" && service === "Pain medicine"));
  });
}

/**
 * How many worked days of the last WORKDAY_WINDOW have no case dated that day; a night's case may carry either date. A case
 * that kept only its month may be any day's, so that month's days are not counted. `older`: the records caseDays reads.
 */
export function workdaysWithoutCase(
  schedule: ScheduleState,
  own: readonly Rotation[],
  log: readonly AcgmeCase[],
  today: string,
  older: readonly CaseRecord[] = [],
): number | null {
  if (!schedule.feeds.length) return null;
  const days = caseDays(older, log);
  const logged = new Set(days.filter((c) => c.known).map((c) => c.date));
  const months = new Set(days.filter((c) => !c.known).map((c) => c.date.slice(0, 7)));
  const mayHold = (date: string) => logged.has(date) || months.has(date.slice(0, 7));
  let n = 0;
  for (let back = 1; back <= WORKDAY_WINDOW; back++) {
    const date = addDays(today, -back);
    const shift = workedOn(schedule.shifts, own, date);
    if (!shift) continue;
    // One that ends at midnight ends with its own day.
    const ends = shift.allDay || shift.end === `${addDays(date, 1)}T00:00` ? date : shift.end.slice(0, 10);
    // A timed entry over several nights is held by a case of any of its days; a week of them says as little as an all-day one.
    if (ends >= today || (!shift.allDay && ends >= addDays(date, WORKING_WEEK))) continue;
    let held = false;
    for (let day = date; day <= ends; day = addDays(day, 1)) held ||= mayHold(day);
    if (!held) n++;
  }
  return n;
}

/** "3 workdays on your calendar without a case logged in Gas, last 14 days." "" when every one has one, and with no calendar. */
export const workdaysLine = (n: number | null): string =>
  n ? `${n} ${n === 1 ? "workday" : "workdays"} on your calendar without a case logged in Gas, last ${WORKDAY_WINDOW} days.` : "";
