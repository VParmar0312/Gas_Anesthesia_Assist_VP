/**
 * K-35, K-35a, D-79: the attending a connected calendar names for the case's day, offered next to an attending picker
 * (QuickLog, Capture, paste-plan, tonight's board). Only attendings the resident has already logged, in the logged
 * spelling (calendarAttendings); nothing when no calendar is connected. A suggestion only: the value is set by the
 * tap alone, never filled in.
 */
import React from "react";
import { Button } from "../components/ui";
import { calendarOffers } from "../content/scheduleFeeds";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeSpellingStore, calendarAttendings, scheduleStore, useStore } from "../services/data";

export default function CalendarAttending({
  cases,
  date,
  current,
  choose,
  keepChosen = false,
}: {
  cases: AcgmeCase[];
  date: string;
  current: string;
  choose: (attending: string) => void;
  keepChosen?: boolean;
}) {
  // Re-render when a feed is connected, refreshed or removed, or a spelling is remembered or forgotten. Spoken labels start with the visible words (WCAG 2.5.3).
  useStore(scheduleStore);
  useStore(acgmeSpellingStore);
  return (
    <>
      {calendarOffers(calendarAttendings(cases, date), current, keepChosen).map((o) => (
        <Button
          key={o.name}
          subtle
          selected={keepChosen ? o.selected : undefined}
          title={`From your calendar: ${o.name}`}
          label={
            o.selected
              ? `From your calendar: ${o.name}, chosen as the attending; tap to clear`
              : `From your calendar: ${o.name}, use as the attending`
          }
          onPress={() => choose(o.next)}
        />
      ))}
    </>
  );
}
