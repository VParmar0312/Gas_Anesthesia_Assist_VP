/**
 * K-35 (packet 027 §4): what the connected calendar says about today and tomorrow, as plain lines, not controls
 * (Today's and Plan's surface budgets are unchanged). Nothing shows without a connected calendar.
 */
import React from "react";
import { Txt } from "../../components/ui";
import { scheduleStore, useStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { dayLine } from "../../content/schedule";
import { tomorrowLine } from "../../content/scheduleFeeds";
import { addDays } from "../../content/serviceDay";

/** Under Today's date: "OB Night Call · 17:00 to 07:00 · Main", "Post-call" or "Off". */
export function TodayDayLine() {
  const { data, loaded, error } = useStore(scheduleStore);
  const today = useLocalDay();
  const line = loaded && !error ? dayLine(data.shifts, today) : undefined;
  return line ? <Txt muted>{line}</Txt> : null;
}

/** Above Plan's preparations: "Tomorrow: Obstetric at Main". */
export function TomorrowLine() {
  const { data, loaded, error } = useStore(scheduleStore);
  const today = useLocalDay();
  const line =
    loaded && !error ? tomorrowLine(data.shifts, addDays(today, 1)) : undefined;
  return line ? <Txt bold>{line}</Txt> : null;
}
