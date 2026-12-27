import { useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { localDate, roomClock, serviceDay } from "../content/serviceDay";

// One foreground clock for the whole app. React rechecks the snapshot on
// render and only notifies consumers when the local calendar day or the hour changes.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
let subscription: ReturnType<typeof AppState.addEventListener> | undefined;
function refresh() {
  clearTimeout(timer);
  if (AppState.currentState === "background" || !listeners.size) return;
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  // Also catch manual clock and time-zone changes while staying in Gas.
  timer = setTimeout(
    refresh,
    Math.min(60000, midnight.getTime() - now.getTime() + 1),
  );
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    subscription = AppState.addEventListener("change", refresh);
    refresh();
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      subscription?.remove();
      subscription = undefined;
      clearTimeout(timer);
    }
  };
}

/** S-241: the hour is in the snapshot, so a case held in the room leaves every screen in the hour its time is up. */
const dayAndHour = () => `${localDate()} ${roomClock()}`;
export function useLocalDay() {
  return useSyncExternalStore(subscribe, dayAndHour, dayAndHour).slice(0, 10);
}

/** Pristine intake follows the clock. Once the resident types or chooses
 * a day, keep the absolute date even if its relative label changes.
 * U2.2 fix: `initial` is a day already kept (a held Start a case draft). */
export function useServiceDay(initial?: string) {
  const today = useLocalDay();
  // S-880: a day kept is an object made anew at each pick. The capture sheet picks a day while it draws a new mode; a tap on
  // the day already chosen, an equal value, was kept back by React and played over that pick.
  const [{ day: pinned }, setKept] = useState<{ day?: string }>({ day: initial });
  const setPinned = (day?: string) => setKept({ day });
  const { date, when, tomorrow } = serviceDay(today, pinned);
  const retain = () => {
    if (!pinned) setPinned(date);
  };
  const reset = () => setPinned(undefined);
  /** U3.2 (S-082): keep any day (Start a case's Yesterday and its other days); `choice` below stays Today or Tomorrow. */
  const pick = (day: string) => setPinned(day);
  const choice = {
    value: when,
    options:
      when === date ? [date, "Today", "Tomorrow"] : ["Today", "Tomorrow"],
    onChange: (name: string) =>
      setPinned(
        name === "Today" ? today : name === "Tomorrow" ? tomorrow : date,
      ),
  };
  return { today, date, choice, retain, reset, pick };
}
