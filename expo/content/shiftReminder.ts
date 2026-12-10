/**
 * D-15: the end-of-shift reminder to log the day's cases. Off until the resident picks a time (iOS asks first). One
 * local notification, scheduled only when cases dated that day or earlier are still unlogged; it says how many and
 * opens the OR tab, where "Log all of today's cases" puts them in the log in one tap (W-20). It names no case (D-07),
 * files nothing (D-13), and nothing leaves the phone.
 */
import { toLogThroughToday } from "./caseNow";
import type { GasCase } from "./caseWorkspace";

/** The times offered, as hours on the phone's 24-hour clock (4 pm to 9 pm: after most OR days, before sleep). */
export const SHIFT_HOURS = [16, 17, 18, 19, 20, 21] as const;
export type ShiftHour = (typeof SHIFT_HOURS)[number];

export const isShiftHour = (v: unknown): v is ShiftHour =>
  (SHIFT_HOURS as readonly unknown[]).includes(v);

/** "6 pm" for 18. */
export const shiftLabel = (h: ShiftHour) => `${h - 12} pm`;

const ymd = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** The next time the reminder may fire: today at the hour if that is still ahead, else tomorrow. */
export function nextShiftAt(now: Date, hour: ShiftHour): Date {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 0);
  if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
  return t;
}

export type ShiftReminder = { at: Date; count: number; title: string; body: string };

/** The reminder for the next shift end, or null when no case dated that day or earlier would still be unlogged. */
export function shiftReminder(
  cases: GasCase[],
  now: Date,
  hour: ShiftHour,
): ShiftReminder | null {
  const at = nextShiftAt(now, hour);
  const count = toLogThroughToday(cases, ymd(at)).length;
  if (!count) return null;
  return {
    at,
    count,
    title: count === 1 ? "1 case to log" : `${count} cases to log`,
    body: "Log them in one tap while the day is fresh. Filing waits until you tap Submit.",
  };
}

/** Where a tapped reminder goes. */
export const SHIFT_ROUTE = "/or";
