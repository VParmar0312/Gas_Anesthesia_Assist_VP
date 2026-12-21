/**
 * U4.5 (S-089): the crisis protocol page's step ticks and its copied summary, as pure functions.
 *
 * tickStep: a step can be ticked without pressing Start; the first tick starts the event (its clock) at that moment.
 * crisisSummary: the ticked step titles, verbatim, with the clock time each was ticked. The times are kept in the page's
 * memory only; the saved crisis session (gas:crisis:v1) gains no field, and building or copying the summary writes
 * nothing. A step ticked before the app reloaded shows without a time.
 */
import type { CrisisSession } from "../services/data";
import { stampTitle } from "./dayTitle";

/** Ticks or unticks one step; with no event for the protocol, starts one at `now` with that step ticked. */
export function tickStep(
  sessions: CrisisSession[],
  protocol: string,
  stepId: string,
  now: number,
): CrisisSession[] {
  if (!sessions.some((s) => s.protocol === protocol))
    return [...sessions, { protocol, startedAt: now, checked: [stepId] }];
  return sessions.map((s) =>
    s.protocol === protocol
      ? {
          ...s,
          checked: s.checked.includes(stepId)
            ? s.checked.filter((x) => x !== stepId)
            : [...s.checked, stepId],
        }
      : s,
  );
}

/**
 * U4.5 fix (copy, rule 8): when the event started, as the event card and the summary write it: "Mon 21 Dec, 8:15 AM"
 * (stampTitle: weekday, day, month, then the time to the minute; no numeric date, no seconds), in the phone's time zone.
 */
export function startedTitle(ms: number): string {
  return stampTitle(new Date(ms).toISOString());
}

/** U4.5 fix (copy): a tick's clock time, the time part of startedTitle ("8:16 AM"), the same in the summary and on the step. */
export function clockTitle(ms: number): string {
  const stamp = startedTitle(ms);
  return stamp.slice(stamp.indexOf(", ") + 2);
}

/**
 * Plain text for the clipboard: the protocol's title, when the event started, then each ticked step in protocol order
 * as "1. <title>, ticked <time>". `time` formats a tick's clock time and `stamp` the start (clockTitle and
 * startedTitle by default, the formats the page shows).
 */
export function crisisSummary(
  guide: { title: string; actions: { id: string; title: string }[] },
  session: Pick<CrisisSession, "startedAt" | "checked">,
  tickedAt: ReadonlyMap<string, number>,
  time: (ms: number) => string = clockTitle,
  stamp: (ms: number) => string = startedTitle,
): string {
  const steps = guide.actions
    .map((a, i) => ({ a, n: i + 1 }))
    .filter(({ a }) => session.checked.includes(a.id))
    .map(({ a, n }) => {
      const at = tickedAt.get(a.id);
      return `${n}. ${a.title}, ${at === undefined ? "ticked (time not kept)" : `ticked ${time(at)}`}`;
    });
  return [
    guide.title,
    `Event started ${stamp(session.startedAt)}`,
    ...(steps.length ? steps : ["No steps ticked."]),
  ].join("\n");
}

/**
 * U4.5 fix (VoiceOver): what the pinned timer says as one element: the elapsed time in words, then its caveat, which is
 * the same words the footer shows under the time. "Elapsed 3 minutes 5 seconds. Wall clock, not a dosing alarm."
 */
export function elapsedLabel(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60),
    r = s % 60;
  const unit = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return `Elapsed ${unit(m, "minute")} ${unit(r, "second")}. Wall clock, not a dosing alarm.`;
}
