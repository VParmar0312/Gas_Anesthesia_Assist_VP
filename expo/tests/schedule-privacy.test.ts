/**
 * K-48, K-49, K-50 (run 139 review of the calendar feature, synthetic data only): the subscription link's secret never
 * reaches the stored host, a shift id never carries an event's UID or title, and a personal name in a feed title is
 * not kept. Names below are made up.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { feedHost, feedUrl, parseFeed } from "../content/schedule";
import { isScheduleState } from "../content/scheduleFeeds";

test("K-48: the host is only the host name; a query, fragment or userinfo never reaches it", () => {
  assert.equal(feedHost("https://cal.example.org?token=SYNTHETICTOKEN"), "cal.example.org");
  assert.equal(feedHost("https://cal.example.org#SYNTHETICTOKEN"), "cal.example.org");
  assert.equal(feedHost("webcal://Calendar.Google.com/calendar/ical/x/private-SYNTHETIC/basic.ics"), "calendar.google.com");
  assert.equal(feedHost("https://cal.example.org:8443/feed.ics"), "cal.example.org");
  assert.equal(feedHost("webcal://SYNTHETICTOKEN@calendar.google.com/x.ics"), "");
  assert.equal(feedHost("https://user:SYNTHETICTOKEN@host.example/x"), "");
  // the fetched URL keeps the path and query (the calendar needs them); userinfo and plain http are refused
  assert.equal(feedUrl("webcal://cal.example.org/f.ics?token=SYNTHETICTOKEN"), "https://cal.example.org/f.ics?token=SYNTHETICTOKEN");
  assert.equal(feedUrl("https://cal.example.org?token=SYNTHETICTOKEN"), "https://cal.example.org?token=SYNTHETICTOKEN");
  assert.equal(feedUrl("webcal://SYNTHETICTOKEN@calendar.google.com/x.ics"), null);
  assert.equal(feedUrl("http://cal.example.org/f.ics"), null);
  // the store refuses a host that is more than a host name
  const meta = (host: string) => ({
    feeds: [{ id: "feed-1", label: "x", host, connectedAt: "2027-01-01T00:00:00.000Z", updatedAt: "2027-01-01T00:00:00.000Z" }],
    shifts: [],
  });
  assert.equal(isScheduleState(meta("cal.example.org")), true);
  assert.equal(isScheduleState(meta("cal.example.org?token=SYNTHETICTOKEN")), false);
});

const feed = (...events: string[][]) =>
  ["BEGIN:VCALENDAR", ...events.map((e) => ["BEGIN:VEVENT", ...e, "END:VEVENT"].join("\r\n")), "END:VCALENDAR"].join("\r\n");
const read = (text: string) => parseFeed(text, { source: "feed-1", today: "2027-01-10", tz: "UTC" }).shifts;

test("K-49: shift ids name an event by its order, never by its UID or title", () => {
  const shifts = read(
    feed(
      ["UID:epic-MRN4417726-synthetic", "DTSTART;VALUE=DATE:20270111", "SUMMARY:OR call"],
      ["DTSTART:20270112T070000Z", "DTEND:20270112T170000Z", "SUMMARY:OR 4 - Zed Quill lap chole"],
    ),
  );
  assert.equal(shifts.length, 2);
  for (const s of shifts) {
    assert.doesNotMatch(s.id, /4417726|MRN|epic|Zed|Quill|chole/, s.id);
    assert.match(s.id, /^feed-1\|e\d+\|2027-01-1[12]/);
  }
  assert.notEqual(shifts[0].id, shifts[1].id);
  // a moved occurrence (RECURRENCE-ID) still replaces its own day, as before
  const moved = read(
    feed(
      ["UID:r1", "DTSTART;VALUE=DATE:20270111", "RRULE:FREQ=DAILY;COUNT=3", "SUMMARY:OR call"],
      ["UID:r1", "RECURRENCE-ID;VALUE=DATE:20270112", "DTSTART;VALUE=DATE:20270112", "SUMMARY:Post call"],
    ),
  );
  assert.deepEqual(moved.map((s) => `${s.date} ${s.title}`).sort(), ["2027-01-11 OR call", "2027-01-12 Post call", "2027-01-13 OR call"]);
});

test("K-50: a personal name in a feed title is not kept; ordinary schedule titles are", () => {
  // Labelled before the rule: first run 5 of 7 names kept; a held-out set of 4 written after the rule kept a partial
  // surname ("Brien" from O'Brien) on its first run, fixed. Now 0 of 11.
  const named: [string, string[]][] = [
    ["OR 4 - John Smith lap chole", ["John", "Smith"]],
    ["Cardiac room- Robert Brown CABG", ["Robert", "Brown"]],
    ["Bed 12 J. Doe", ["Doe"]],
    ["Add-on: Mary Jones 67F hip", ["Mary", "Jones"]],
    ["Smith, John - TKA", ["Smith", "John"]],
    ["Lap chole Maria Garcia-Lopez", ["Maria", "Garcia", "Lopez"]],
    ["OR 2 Anna Lee Taylor", ["Anna", "Lee", "Taylor"]],
    ["Rm 5 Peter Novak hernia", ["Peter", "Novak"]],
    ["Add on Kevin O'Brien appy", ["Kevin", "Brien"]],
    ["T. Nguyen TKA left", ["Nguyen"]],
    ["Endo suite Sarah Kim EGD", ["Sarah", "Kim"]],
  ];
  const plain = ["OR Call", "Main OR", "Cardiac Anesthesia", "Night Float", "Post Call", "Peds Cardiac", "OB Night Call", "Regional Block Service", "Grand Rounds", "Vacation", "Liver Transplant Call", "Neuro Anesthesia Day", "Acute Pain Service", "Journal Club", "Simulation Lab", "Ortho Spine Call", "CT Surgery Day", "Pediatric Cardiac Call", "OB Day Shift"];
  const all = [...named.map(([t]) => t), ...plain];
  const shifts = read(feed(...all.map((t, i) => [`UID:u${i}`, "DTSTART;VALUE=DATE:20270111", `SUMMARY:${t}`])));
  assert.equal(shifts.length, all.length);
  named.forEach(([t, parts], i) => {
    for (const p of parts) assert.doesNotMatch(shifts[i].title, new RegExp(`\\b${p}\\b`), `${t} → ${shifts[i].title}`);
  });
  plain.forEach((t, j) => assert.equal(shifts[named.length + j].title, t));
});
