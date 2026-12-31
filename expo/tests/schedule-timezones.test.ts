// K-42: Windows time-zone names read from the feed's own VTIMEZONE block (RFC 5545 section 3.6.5), and WKST for
// weekly rules with INTERVAL > 1 (RFC 5545 section 3.3.10). Synthetic feeds only: made-up titles, no names.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeed } from "../content/schedule";
import { cpuMs } from "./helpers/speed";

const ev = (...l: string[]) => ["BEGIN:VEVENT", ...l, "END:VEVENT"].join("\r\n");
const feed = (...parts: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Synthetic//EN", ...parts, "END:VCALENDAR"].join("\r\n");

// Outlook style: Windows name, onsets from 1601, STANDARD -0400 -> -0500 first Sunday of November and DAYLIGHT
// -0500 -> -0400 second Sunday of March, both at 02:00 local.
const EASTERN_VTZ = [
  "BEGIN:VTIMEZONE",
  "TZID:Eastern Standard Time",
  "BEGIN:STANDARD",
  "DTSTART:16010101T020000",
  "TZOFFSETFROM:-0400",
  "TZOFFSETTO:-0500",
  "RRULE:FREQ=YEARLY;BYDAY=1SU;BYMONTH=11",
  "END:STANDARD",
  "BEGIN:DAYLIGHT",
  "DTSTART:16010101T020000",
  "TZOFFSETFROM:-0500",
  "TZOFFSETTO:-0400",
  "RRULE:FREQ=YEARLY;BYDAY=2SU;BYMONTH=3",
  "END:DAYLIGHT",
  "END:VTIMEZONE",
].join("\r\n");

const timed = (uid: string, tzid: string, start: string, end: string, ...more: string[]) =>
  ev(`UID:${uid}`, `DTSTART;TZID=${tzid}:${start}`, `DTEND;TZID=${tzid}:${end}`, "SUMMARY:OR call", ...more);

const times = (text: string, tz: string, today = "2027-03-01") =>
  parseFeed(text, { source: "Outlook", today, tz }).shifts.map((s) => `${s.date} ${s.start} ${s.end}`);

const OUTLOOK = feed(
  EASTERN_VTZ,
  timed("jan", "Eastern Standard Time", "20270111T070000", "20270111T170000"),
  timed("jul", "Eastern Standard Time", "20270712T070000", "20270712T170000"),
);

test("K-42: an Outlook feed's Windows zone is read from its VTIMEZONE (January EST, July EDT)", () => {
  // 07:00 EST (UTC-5) = 12:00 UTC = 04:00 PST (UTC-8); 07:00 EDT (UTC-4) = 11:00 UTC = 04:00 PDT (UTC-7).
  assert.deepEqual(times(OUTLOOK, "UTC"), ["2027-01-11 12:00 2027-01-11T22:00", "2027-07-12 11:00 2027-07-12T21:00"]);
  assert.deepEqual(times(OUTLOOK, "America/Los_Angeles"), [
    "2027-01-11 04:00 2027-01-11T14:00",
    "2027-07-12 04:00 2027-07-12T14:00",
  ]);
});

test("K-42: the VTIMEZONE reading matches Intl's America/New_York for the same wall times", () => {
  const iana = feed(
    timed("jan", "America/New_York", "20270111T070000", "20270111T170000"),
    timed("jul", "America/New_York", "20270712T070000", "20270712T170000"),
  );
  for (const tz of ["UTC", "America/Los_Angeles", "Asia/Tokyo"]) assert.deepEqual(times(OUTLOOK, tz), times(iana, tz));
});

test("K-42: a quoted TZID parameter and a shift that crosses midnight in UTC", () => {
  const text = feed(
    EASTERN_VTZ,
    ev(
      "UID:n1",
      'DTSTART;TZID="Eastern Standard Time":20270111T200000',
      'DTEND;TZID="Eastern Standard Time":20270112T070000',
      "SUMMARY:OB night call",
    ),
  );
  assert.deepEqual(times(text, "UTC"), ["2027-01-12 01:00 2027-01-12T12:00"]);
});

test("K-42: onsets are computed per year (second Sunday of March 2027 is 14 March, first Sunday of November is 7 November)", () => {
  const text = feed(
    EASTERN_VTZ,
    // Weekly Monday 07:00 across the March change: 1 and 8 March are EST, 15 March is EDT.
    timed("w", "Eastern Standard Time", "20270301T070000", "20270301T080000", "RRULE:FREQ=WEEKLY;COUNT=3"),
    // 13 March 09:00 is still EST; 14 March 03:00 is EDT; 6 November 09:00 is EDT; 8 November 09:00 is EST.
    timed("a", "Eastern Standard Time", "20270313T090000", "20270313T100000"),
    timed("b", "Eastern Standard Time", "20270314T030000", "20270314T040000"),
    timed("c", "Eastern Standard Time", "20271106T090000", "20271106T100000"),
    timed("d", "Eastern Standard Time", "20271108T090000", "20271108T100000"),
  );
  assert.deepEqual(times(text, "UTC"), [
    "2027-03-01 12:00 2027-03-01T13:00",
    "2027-03-08 12:00 2027-03-08T13:00",
    "2027-03-13 14:00 2027-03-13T15:00",
    "2027-03-14 07:00 2027-03-14T08:00",
    "2027-03-15 11:00 2027-03-15T12:00",
    "2027-11-06 13:00 2027-11-06T14:00",
    "2027-11-08 14:00 2027-11-08T15:00",
  ]);
});

test("K-42: a skipped wall time uses the offset before the gap; a repeated one means its first occurrence (RFC 5545 3.3.5)", () => {
  const text = feed(
    EASTERN_VTZ,
    // 02:30 on 14 March 2027 does not exist: read with EST (-5), 07:30 UTC.
    timed("gap", "Eastern Standard Time", "20270314T023000", "20270314T043000"),
    // 01:30 on 7 November 2027 happens twice: the first is EDT (-4), 05:30 UTC.
    timed("dup", "Eastern Standard Time", "20271107T013000", "20271107T033000"),
  );
  const out = parseFeed(text, { source: "Outlook", today: "2027-03-01", tz: "UTC" }).shifts;
  assert.deepEqual(
    out.map((s) => `${s.date} ${s.start}`),
    ["2027-03-14 07:30", "2027-11-07 05:30"],
  );
});

test("K-42: negative BYDAY (-1SU, last Sunday) in a made-up zone name", () => {
  const vtz = [
    "BEGIN:VTIMEZONE",
    "TZID:Synthetic Central Time",
    "BEGIN:STANDARD",
    "DTSTART:16010101T030000",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0100",
    "RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=10",
    "END:STANDARD",
    "BEGIN:DAYLIGHT",
    "DTSTART:16010101T020000",
    "TZOFFSETFROM:+0100",
    "TZOFFSETTO:+0200",
    "RRULE:FREQ=YEARLY;BYDAY=-1SU;BYMONTH=3",
    "END:DAYLIGHT",
    "END:VTIMEZONE",
  ].join("\r\n");
  // Last Sunday of March 2027 is 28 March; of October 2027, 31 October.
  const text = feed(
    vtz,
    timed("a", "Synthetic Central Time", "20270327T090000", "20270327T100000"),
    timed("b", "Synthetic Central Time", "20270329T090000", "20270329T100000"),
    timed("c", "Synthetic Central Time", "20271030T090000", "20271030T100000"),
    timed("d", "Synthetic Central Time", "20271101T090000", "20271101T100000"),
  );
  assert.deepEqual(times(text, "UTC"), [
    "2027-03-27 08:00 2027-03-27T09:00",
    "2027-03-29 07:00 2027-03-29T08:00",
    "2027-10-30 07:00 2027-10-30T08:00",
    "2027-11-01 08:00 2027-11-01T09:00",
  ]);
});

test("K-42: a VTIMEZONE without RRULE uses its DTSTART onsets only", () => {
  const fixed = [
    "BEGIN:VTIMEZONE",
    "TZID:Synthetic Fixed Time",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0530",
    "TZOFFSETTO:+0530",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n");
  // One change only: +0300 until 1 June 2027 00:00 local, +0400 after it.
  const once = [
    "BEGIN:VTIMEZONE",
    "TZID:Synthetic Changed Time",
    "BEGIN:STANDARD",
    "DTSTART:20270601T000000",
    "TZOFFSETFROM:+0300",
    "TZOFFSETTO:+0400",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n");
  const text = feed(
    fixed,
    once,
    timed("f", "Synthetic Fixed Time", "20270111T090000", "20270111T100000"),
    timed("may", "Synthetic Changed Time", "20270510T090000", "20270510T100000"),
    timed("jul", "Synthetic Changed Time", "20270712T090000", "20270712T100000"),
  );
  assert.deepEqual(times(text, "UTC"), [
    "2027-01-11 03:30 2027-01-11T04:30",
    "2027-05-10 06:00 2027-05-10T07:00",
    "2027-07-12 05:00 2027-07-12T06:00",
  ]);
});

test("K-42: an unknown TZID with no VTIMEZONE keeps the old fallback (calendar zone, then output zone)", () => {
  const ev1 = timed("u", "Nowhere Standard Time", "20270111T070000", "20270111T170000");
  // With X-WR-TIMEZONE: read in America/Chicago (CST, UTC-6), 13:00 UTC.
  assert.deepEqual(times(feed("X-WR-TIMEZONE:America/Chicago", ev1), "UTC"), ["2027-01-11 13:00 2027-01-11T23:00"]);
  // Without it: read as wall time in the output zone.
  assert.deepEqual(times(feed(ev1), "UTC"), ["2027-01-11 07:00 2027-01-11T17:00"]);
  assert.deepEqual(times(feed(ev1), "America/Los_Angeles"), ["2027-01-11 07:00 2027-01-11T17:00"]);
  // A VTIMEZONE for a different name does not apply.
  assert.deepEqual(times(feed(EASTERN_VTZ, ev1), "UTC"), ["2027-01-11 07:00 2027-01-11T17:00"]);
});

test("K-42: an IANA TZID still goes through Intl, even when the feed has a VTIMEZONE of the same name", () => {
  const wrong = [
    "BEGIN:VTIMEZONE",
    "TZID:America/New_York",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0000",
    "TZOFFSETTO:+0000",
    "END:STANDARD",
    "END:VTIMEZONE",
  ].join("\r\n");
  const text = feed(
    wrong,
    timed("jan", "America/New_York", "20270111T070000", "20270111T170000"),
    timed("jul", "America/New_York", "20270712T070000", "20270712T170000"),
  );
  assert.deepEqual(times(text, "UTC"), ["2027-01-11 12:00 2027-01-11T22:00", "2027-07-12 11:00 2027-07-12T21:00"]);
});

// WKST (RFC 5545 section 3.3.10): with FREQ=WEEKLY and INTERVAL > 1, the weeks counted by INTERVAL start on WKST
// (default MO); the week that holds DTSTART is week 0, every INTERVAL-th week after it is kept, and dates before
// DTSTART are not occurrences.
const weekly = (start: string, rule: string, today: string) =>
  parseFeed(feed(ev("UID:w", `DTSTART;TZID=America/New_York:${start}`, "SUMMARY:OR day", `RRULE:${rule}`)), {
    source: "Feed",
    today,
    tz: "America/New_York",
  }).shifts.map((s) => s.date);

test("K-42: WKST, the RFC 5545 example (DTSTART Tuesday 5 August 1997, BYDAY=TU,SU)", () => {
  // WKST=MO: weeks Mon 4-Sun 10 Aug (5, 10), skip 11-17, Mon 18-Sun 24 (19, 24).
  assert.deepEqual(weekly("19970805T090000", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=MO", "1997-08-01"), [
    "1997-08-05",
    "1997-08-10",
    "1997-08-19",
    "1997-08-24",
  ]);
  // WKST=SU: weeks Sun 3-Sat 9 Aug (3 is before DTSTART; 5), skip 10-16, Sun 17-Sat 23 (17, 19), skip 24-30,
  // Sun 31 Aug (31). These are the dates RFC 5545 gives for this example.
  assert.deepEqual(weekly("19970805T090000", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=SU", "1997-08-01"), [
    "1997-08-05",
    "1997-08-17",
    "1997-08-19",
    "1997-08-31",
  ]);
});

test("K-42: WKST with BYDAY=MO,SU from Monday 4 January 2027", () => {
  // WKST=MO: weeks Mon 4-Sun 10 Jan (4, 10), skip 11-17, Mon 18-Sun 24 (18, 24).
  const mo = ["2027-01-04", "2027-01-10", "2027-01-18", "2027-01-24"];
  assert.deepEqual(weekly("20270104T070000", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,SU;WKST=MO", "2027-01-01"), mo);
  // No WKST: the default is MO.
  assert.deepEqual(weekly("20270104T070000", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,SU", "2027-01-01"), mo);
  // WKST=SU: weeks Sun 3-Sat 9 Jan (3 is before DTSTART; 4), skip 10-16, Sun 17-Sat 23 (17, 18), skip 24-30,
  // Sun 31 Jan (31).
  assert.deepEqual(weekly("20270104T070000", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,SU;WKST=SU", "2027-01-01"), [
    "2027-01-04",
    "2027-01-17",
    "2027-01-18",
    "2027-01-31",
  ]);
});

test("K-42 review: a VTIMEZONE listing thousands of RDATE onsets is capped and still parses quickly", () => {
  const many = Array.from({ length: 5000 }, (_, i) => `RDATE:${2000 + (i % 50)}0101T000000`);
  const vtz = ["BEGIN:VTIMEZONE", "TZID:Made Up Time", "BEGIN:STANDARD", "DTSTART:19700101T000000", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0100", ...many, "END:STANDARD", "END:VTIMEZONE"].join("\r\n");
  const events = Array.from({ length: 200 }, (_, i) => timed(`e${i}`, "Made Up Time", "20270111T070000", "20270111T170000"));
  let out: string[] = [];
  const took = cpuMs(() => (out = times(feed(vtz, ...events), "UTC")));
  assert.ok(took < 2000, `${took} ms`);
  assert.equal(out[0], "2027-01-11 06:00 2027-01-11T16:00");
});
