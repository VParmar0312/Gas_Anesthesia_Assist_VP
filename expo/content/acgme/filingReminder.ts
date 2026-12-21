/**
 * W-10 (D-49): the weekly reminder to file, only when cases are waiting. Pure logic; the Today card and the phone
 * notification (features/FilingReminder.tsx) both read it. The reminder opens File all ready (the first ready case;
 * the filing screen then offers the next ones). Gas still files nothing on its own: the resident taps Submit (D-13).
 */
import { AcgmeCase } from "./caseModel";
import { FilingState } from "./filingStatus";
import { readyToFile, type Reviews } from "./batch";
import { isShiftHour, type ShiftHour, SHIFT_ROUTE } from "../shiftReminder";
import { localDate } from "../serviceDay";

/** Sunday at 18:00 on the phone's clock: the end of most residents' week, outside OR hours. */
export const REMINDER_TIME = { weekday: 0, hour: 18, minute: 0 } as const;

/** A ready case older than this many days puts the card on Today whatever the weekday. */
export const WAITING_DAYS = 7;

export type Reminder = {
  ready: number;
  /** The case the reminder opens (oldest ready first). */
  firstCaseId: string;
  title: string;
  body: string;
};

/** The reminder's words, or null when nothing waits (then nothing is shown or scheduled). S-163: a case dated after
 * `today` (the phone's local day unless given) is not waiting yet. */
export function filingReminder(
  cases: AcgmeCase[],
  states: Record<string, FilingState>,
  reviews?: Reviews,
  today: string = localDate(),
): Reminder | null {
  const ready = readyToFile(cases, states, reviews, today);
  if (!ready.length) return null;
  const n = ready.length;
  return {
    ready: n,
    firstCaseId: ready[0].caseId,
    title: n === 1 ? "1 case is ready to file" : `${n} cases are ready to file`,
    body: "Open Gas to file them on ACGME. You check each one and tap Submit.",
  };
}

/** Compare calendar labels. Seven local midnights can span 167 or 169 hours. */
function daysSince(date: string, now: Date): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return (today - Date.parse(date)) / 86_400_000;
}

/** Show the Today card: cases wait, and it is the reminder day or the oldest ready case is a week old or more. */
export function showOnToday(
  cases: AcgmeCase[],
  states: Record<string, FilingState>,
  now: Date,
  reviews?: Reviews,
): boolean {
  const ready = readyToFile(cases, states, reviews, localDate(now));
  if (!ready.length) return false;
  return (
    now.getDay() === REMINDER_TIME.weekday ||
    daysSince(ready[0].date, now) >= WAITING_DAYS
  );
}

/** The next reminder time after `now`, on the phone's clock: the coming Sunday 18:00 (today if it is still ahead). */
export function nextReminderAt(now: Date): Date {
  const t = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    REMINDER_TIME.hour,
    REMINDER_TIME.minute,
  );
  const ahead = (REMINDER_TIME.weekday - now.getDay() + 7) % 7;
  t.setDate(t.getDate() + ahead);
  if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 7);
  return t;
}

/**
 * The resident's choices: a phone reminder on Sundays when cases wait (W-10), and an end-of-shift reminder to log the
 * day's cases at one of the offered hours (D-15; absent means off). Both off until turned on (iOS asks first).
 */
export type ReminderSetting = { weekly: boolean; shiftHour?: ShiftHour };

export const isReminderSetting = (v: unknown): v is ReminderSetting =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  typeof (v as ReminderSetting).weekly === "boolean" &&
  ((v as ReminderSetting).shiftHour === undefined ||
    isShiftHour((v as ReminderSetting).shiftHour));

/**
 * Where a tapped reminder may go: the filing screen of a Gas case label (W-10) or the OR tab (D-15), nothing else from a
 * notification.
 */
export function reminderRoute(data: unknown, acgme = true): string | null {
  const url = (data as { url?: unknown } | null)?.url;
  return typeof url === "string" &&
    ((acgme && /^\/file\/[A-Za-z0-9_-]{1,64}$/.test(url)) ||
      url === SHIFT_ROUTE)
    ? url
    : null;
}
