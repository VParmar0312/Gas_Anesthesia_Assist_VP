import { addDays } from "./serviceDay";

/**
 * U3.2 (S-082): Start a case's day row. Pure (no React), so the day a choice gives is tested without a screen.
 *
 * Three chips in time order, Yesterday | Today | third (U3.2 fix), where the third names the day otherwise chosen:
 * "Tomorrow" (the intake default, content/serviceDay.ts), a kept day (a YYYY-MM-DD the screen writes as dayTitle does,
 * "Thu 17 Dec"), or "Other day" when Today or Yesterday is chosen. The third chip opens the other days in place; it
 * never picks a day itself.
 * Option values stay "Today", "Yesterday", "Tomorrow", "Other day" or a YYYY-MM-DD; how they read on screen is
 * utils/dayTitle.ts whenTitle, so no chip shows a numeric date.
 */
export const OTHER_DAY = "Other day";

/**
 * S-171: the day option a fresh sheet starts on. The Log tab's "Log a case" (mode "log") logs a case already done, so
 * it starts on Today; Start a case (no mode, or any other) keeps the intake default, Tomorrow. An untouched sheet on its
 * own start option is not a draft (CaptureSheet's draftDirty).
 *
 * @example
 * startOption("log"); // "Today"
 * startOption(undefined); // "Tomorrow"
 */
export function startOption(mode?: string): "Today" | "Tomorrow" {
  return mode === "log" ? "Today" : "Tomorrow";
}

/**
 * S-171: the day a fresh sheet keeps on its first render. Only log mode keeps one (today), and only when nothing was
 * kept before (`kept`, a held draft's day, always wins). Otherwise undefined, so the sheet keeps following the clock
 * (content/serviceDay.ts defaults to tomorrow).
 *
 * @example
 * seedDay("log", "2026-12-19"); // "2026-12-19"
 * seedDay(undefined, "2026-12-19"); // undefined
 * seedDay("log", "2026-12-19", "2026-12-15"); // undefined
 */
export function seedDay(mode: string | undefined, today: string, kept?: string): string | undefined {
  return mode === "log" && !kept ? today : undefined;
}

/**
 * S-231: the day to keep when a link switches the open sheet from one mode to another; undefined leaves the day alone.
 * A day other than the old mode's start day was picked by the resident and stays. Otherwise log mode starts on Today,
 * and back from it an untouched sheet is on Tomorrow again; a typed draft then keeps the day it shows.
 *
 * @example
 * switchDay(undefined, "log", "2026-12-19", "2026-12-20", false); // "2026-12-19"
 * switchDay(undefined, "log", "2026-12-19", "2026-12-18", false); // undefined
 */
export function switchDay(
  from: string | undefined,
  to: string | undefined,
  today: string,
  date: string,
  typed: boolean,
): string | undefined {
  const start = startOption(to);
  if (start === startOption(from) || optionFor(today, date) !== startOption(from)) return undefined;
  if (start === "Today") return today;
  return typed ? undefined : addDays(today, 1);
}

/** The 7 days before yesterday, newest first (yesterday has its own chip). */
export function earlierDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, -(i + 2)));
}

/** The stored option for a day: a word for today, yesterday and tomorrow, the day itself otherwise. */
function optionFor(today: string, day: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  if (day === addDays(today, 1)) return "Tomorrow";
  return day;
}

/**
 * The day row. `pick` keeps a day (useServiceDay's pick); `toggle` opens or closes the other days; `open` says whether
 * they are open. U3.2 fix (B-10): the third chip opens a row rather than choosing a day, so it reports `expanded`
 * (open or not) for VoiceOver, as More options and Starters do; Today and Yesterday report none.
 *
 * @example
 * let kept = "";
 * captureWhen("2026-12-19", "2026-12-20", (d) => (kept = d), () => {}).onChange("Yesterday");
 * // kept === "2026-12-18"
 */
export function captureWhen(
  today: string,
  date: string,
  pick: (day: string) => void,
  toggle: () => void,
  open = false,
) {
  const value = optionFor(today, date);
  const third = value === "Today" || value === "Yesterday" ? OTHER_DAY : value;
  return {
    value,
    options: ["Yesterday", "Today", third],
    expanded: (option: string) => (option === third ? open : undefined),
    onChange: (option: string) => {
      if (option === "Today") pick(today);
      else if (option === "Yesterday") pick(addDays(today, -1));
      else toggle();
    },
  };
}

/** The row the third chip opens: Tomorrow, then the 7 days before yesterday. Choosing one keeps it and closes the row. */
export function otherDays(
  today: string,
  date: string,
  pick: (day: string) => void,
  close: () => void,
) {
  const days = [addDays(today, 1), ...earlierDays(today)];
  return {
    value: optionFor(today, date),
    options: days.map((day) => optionFor(today, day)),
    onChange: (option: string) => {
      pick(option === "Tomorrow" ? addDays(today, 1) : option);
      close();
    },
  };
}
