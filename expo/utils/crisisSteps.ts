/**
 * U4.5 (S-089): the crisis protocol page's step ticks and its copied summary, as pure functions.
 *
 * tickStep: a step can be ticked without pressing Start; the first tick starts the event (its clock) at that moment.
 * dropStrayTick (S-214): unticking that first tick within a few seconds, before anything else happened, takes the event
 * away again.
 * crisisSummary: the ticked step titles, verbatim, with the clock time each was ticked. The times are kept in the page's
 * memory only; the saved crisis session (gas:crisis:v1) gains no field, and building or copying the summary writes
 * nothing. A step ticked before the app reloaded shows without a time.
 * isEarlierEvent (S-237): an event left for CRISIS_EVENT_LIMIT_MS is an earlier one: its ticks wait for Resume.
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
 * S-214 fix: how long after the tick that started an event its untick still counts as a stray tap, in ms. Past it, the
 * tick is the event's real start (a start time and a tick time) and an untick never clears it. A product value, not a
 * clinical one: 10 s is the short default and is on the owner's list.
 */
export const STRAY_TICK_WINDOW_MS = 10_000;

/** S-214: the step whose tick started the protocol's event, and when (page memory only, never stored). */
export type StrayTick = { step: string; at: number } | null;

/**
 * S-214: a stray tick. When a tick started the protocol's event (`stray` is that step and its tick time, kept in the
 * page's memory) and the next action, within STRAY_TICK_WINDOW_MS of that tick, is unticking that same step, so no step
 * stays ticked, the event is taken away again: a tick and its quick untick leave nothing saved and no Active events
 * panel on the OR tab. An event started with Start, loaded from storage, or given any other tick, a dose calculation, a
 * confirm or an end has no stray step (`stray` null), and an untick after the window keeps the event, so a real event's
 * start time stays. Any other call returns `sessions` unchanged.
 */
export function dropStrayTick(
  sessions: CrisisSession[],
  protocol: string,
  stepId: string,
  stray: StrayTick,
  now: number,
): CrisisSession[] {
  if (stray === null || stray.step !== stepId) return sessions;
  if (!(now >= stray.at && now - stray.at <= STRAY_TICK_WINDOW_MS)) return sessions;
  const session = sessions.find((s) => s.protocol === protocol);
  if (!session || session.checked.length > 0) return sessions;
  return sessions.filter((s) => s.protocol !== protocol);
}

/**
 * S-237: how long after its start (or its last Resume) an event still shows its ticks and timer when a page is looked at.
 * Past it the ticks may be an earlier patient's, so the page offers Resume instead. A product value, not a clinical one.
 */
export const CRISIS_EVENT_LIMIT_MS = 6 * 60 * 60_000;

const eventSince = (s: CrisisSession) => s.resumedAt ?? s.startedAt;

/** S-237: whether an event is an earlier one at `at`. After the phone's clock was set back it is not. */
export const isEarlierEvent = (s: CrisisSession, at: number) => at - eventSince(s) >= CRISIS_EVENT_LIMIT_MS;

/**
 * S-237: whether what a page still holds (a weight, a dose) was for an earlier event, when it is looked at again at `at`
 * after `seenAt`: its event has turned earlier, or `was`, the one it showed, has been replaced, ended or resumed since.
 */
export const isPastEvent = (
  was: CrisisSession | undefined,
  now: CrisisSession | undefined,
  seenAt: number,
  at: number,
): boolean =>
  (was && eventSince(was)) !== (now && eventSince(now)) || (!!now && isEarlierEvent(now, at) && !isEarlierEvent(now, seenAt));

/**
 * S-237, S-463: a tick's time is kept under its event's start and its step, so an earlier event's is never shown as this
 * one's. By the event, not by which time is later: the phone's clock can be set back while an event runs.
 */
export const tickKey = (startedAt: number, stepId: string) => `${startedAt} ${stepId}`;

/** S-237: the tick times that belong to `session`, by step. */
export const ticksOf = (
  session: CrisisSession | undefined,
  tickedAt: ReadonlyMap<string, number>,
): ReadonlyMap<string, number> => {
  const own = session ? tickKey(session.startedAt, "") : "";
  return new Map([...tickedAt].filter(([key]) => session && key.startsWith(own)).map(([key, at]) => [key.slice(own.length), at]));
};

/** The stored event is still the one the page showed: not one started or resumed since. */
const isShown = (s: CrisisSession, shown: CrisisSession | undefined) =>
  !!shown && s.protocol === shown.protocol && eventSince(s) === eventSince(shown);

/** S-237: Resume. The event shows its ticks for another CRISIS_EVENT_LIMIT_MS; its start time stays. */
export const resumeEvent = (sessions: CrisisSession[], shown: CrisisSession, now: number): CrisisSession[] =>
  sessions.map((s) => (isShown(s, shown) ? { ...s, resumedAt: now } : s));

/**
 * S-237: a page's tick while it shows `earlier` as an earlier event. The first tick starts a new event in its place; when
 * that tick is taken back as a stray one, the earlier event returns. `replaced` is the page's memory of it. Read from the
 * stored event, so a second tap before the first is drawn, or one straight after Resume, replaces nothing.
 */
export const overEarlier =
  (
    protocol: string,
    earlier: CrisisSession | undefined,
    replaced: { current: CrisisSession | undefined },
    change: (sessions: CrisisSession[]) => CrisisSession[],
  ) =>
  (stored: CrisisSession[]): CrisisSession[] => {
    const saved = stored.find((s) => s.protocol === protocol);
    const old = saved && isShown(saved, earlier) ? saved : undefined;
    if (old || !saved) replaced.current = old;
    const next = change(old ? stored.filter((s) => s !== old) : stored);
    return !replaced.current || next.some((s) => s.protocol === protocol) ? next : [...next, replaced.current];
  };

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

/** S-352: the first step of a 2.0 page that gives a drug dose, and its drug as the step's title names it. */
export const FIRST_DOSE: Partial<Record<string, { step: string; drug: string }>> = {
  mh: { step: "3", drug: "dantrolene" },
  last: { step: "3", drug: "20% lipid emulsion" },
  anaphylaxis: { step: "2", drug: "epinephrine" },
};
export const doseStepTitle = ({ step, drug }: { step: string; drug: string }) => `Step ${step}: ${drug}`;
