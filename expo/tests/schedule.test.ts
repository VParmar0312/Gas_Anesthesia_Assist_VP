// K-32, K-33 (packet 027): calendar feed parser, classifier and privacy guard. All feeds here are synthetic.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  blocksFrom,
  classify,
  dayLine,
  feedHost,
  feedUrl,
  parseFeed,
  shiftsOn,
} from "../content/schedule";

const ics = (...events: string[]) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Synthetic//EN",
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
const ev = (...lines: string[]) =>
  ["BEGIN:VEVENT", ...lines, "END:VEVENT"].join("\r\n");
const opts = { source: "Test", today: "2027-01-10", tz: "America/New_York" };

test("K-32: an all-day block keeps its inclusive last day and becomes a rotation", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:b1",
        "DTSTART;VALUE=DATE:20270104",
        "DTEND;VALUE=DATE:20270201",
        "SUMMARY:CA-2 OB Anesthesia Block",
      ),
    ),
    opts,
  );
  assert.equal(r.shifts.length, 1);
  const s = r.shifts[0];
  assert.deepEqual(
    [s.date, s.end, s.allDay, s.kind, s.service],
    ["2027-01-04", "2027-01-31", true, "rotation", "Obstetric"],
  );
  assert.equal(shiftsOn(r.shifts, "2027-01-31").length, 1);
  assert.equal(shiftsOn(r.shifts, "2027-02-01").length, 0);
});

test("K-32: a timed call across midnight in another zone is shown in the phone's zone", () => {
  // 17:00 to 07:00 Chicago time is 18:00 to 08:00 New York time.
  const r = parseFeed(
    ics(
      ev(
        "UID:c1",
        "DTSTART;TZID=America/Chicago:20270112T170000",
        "DTEND;TZID=America/Chicago:20270113T070000",
        "SUMMARY:OB Night Call",
        "LOCATION:Main",
      ),
    ),
    opts,
  );
  const s = r.shifts[0];
  assert.deepEqual(
    [s.date, s.start, s.end, s.kind, s.site],
    ["2027-01-12", "18:00", "2027-01-13T08:00", "callIn", "Main"],
  );
  assert.equal(
    dayLine(r.shifts, "2027-01-12"),
    "OB Night Call · 18:00 to 08:00 · Main",
  );
});

test("K-32: UTC times and a daylight-saving change convert correctly", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:u1",
        "DTSTART:20270313T120000Z",
        "DTEND:20270313T200000Z",
        "SUMMARY:OR 7",
      ),
      ev(
        "UID:u2",
        "DTSTART:20270315T120000Z",
        "DTEND:20270315T200000Z",
        "SUMMARY:OR 7",
      ),
    ),
    { ...opts, today: "2027-03-14" },
  );
  // New York is UTC-5 before 14 Mar 2027 and UTC-4 after.
  assert.deepEqual(
    r.shifts.map((s) => s.start),
    ["07:00", "08:00"],
  );
});

test("K-32: a weekly RRULE with BYDAY, COUNT and EXDATE expands, and an override replaces its date", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:w1",
        "DTSTART;TZID=America/New_York:20270104T063000",
        "DTEND;TZID=America/New_York:20270104T153000",
        "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=6",
        "EXDATE;TZID=America/New_York:20270111T063000",
        "SUMMARY:Main OR",
      ),
      ev(
        "UID:w1",
        "RECURRENCE-ID;TZID=America/New_York:20270113T063000",
        "DTSTART;TZID=America/New_York:20270113T070000",
        "DTEND;TZID=America/New_York:20270113T170000",
        "SUMMARY:Cardiac OR",
      ),
    ),
    opts,
  );
  // Mo 4, We 6, (Mo 11 excluded), We 13 overridden, Mo 18, We 20: COUNT counts the excluded date too.
  assert.deepEqual(
    r.shifts.map((s) => `${s.date} ${s.start} ${s.title}`),
    [
      "2027-01-04 06:30 Main OR",
      "2027-01-06 06:30 Main OR",
      "2027-01-13 07:00 Cardiac OR",
      "2027-01-18 06:30 Main OR",
      "2027-01-20 06:30 Main OR",
    ],
  );
});

test("K-32: daily RRULE with UNTIL and INTERVAL; other frequencies keep the first occurrence", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:d1",
        "DTSTART;VALUE=DATE:20270101",
        "RRULE:FREQ=DAILY;INTERVAL=2;UNTIL=20270107",
        "SUMMARY:Didactics",
      ),
      ev(
        "UID:m1",
        "DTSTART;VALUE=DATE:20270105",
        "RRULE:FREQ=MONTHLY;COUNT=3",
        "SUMMARY:Grand Rounds",
      ),
    ),
    opts,
  );
  assert.deepEqual(
    r.shifts.filter((s) => s.title === "Didactics").map((s) => s.date),
    ["2027-01-01", "2027-01-03", "2027-01-05", "2027-01-07"],
  );
  assert.equal(r.shifts.filter((s) => s.title === "Grand Rounds").length, 1);
});

test("K-32: cancelled, dateless and duplicate events; folded lines, escapes and alarms", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:x1",
        "STATUS:CANCELLED",
        "DTSTART;VALUE=DATE:20270110",
        "SUMMARY:Vacation",
      ),
      ev("UID:x2", "SUMMARY:No date here"),
      ev(
        "UID:x3",
        "DTSTART;VALUE=DATE:20270111",
        "SUMMARY:Peds\\, In-House",
        "\tCall",
      ),
      ev(
        "UID:x3",
        "DTSTART;VALUE=DATE:20270111",
        "SUMMARY:Peds\\, In-House Call",
      ),
      ev(
        "UID:x4",
        "DTSTART;VALUE=DATE:20270112",
        "SUMMARY:Home Call",
        "BEGIN:VALARM",
        "SUMMARY:Reminder that would be odd",
        "END:VALARM",
      ),
    ),
    opts,
  );
  assert.deepEqual(r.skipped, { noDate: 1, looksLikePatient: 0, cancelled: 1 });
  assert.deepEqual(
    r.shifts.map((s) => [s.title, s.kind, s.service]),
    [
      ["Peds, In-House Call", "callIn", "Pediatric"],
      ["Home Call", "callHome", "General OR"],
    ],
  );
});

test("K-32: events outside 400 days of today are not kept", () => {
  const r = parseFeed(
    ics(
      ev("UID:o1", "DTSTART;VALUE=DATE:20200101", "SUMMARY:Main OR"),
      ev(
        "UID:o2",
        "DTSTART;VALUE=DATE:20270101",
        "RRULE:FREQ=DAILY",
        "SUMMARY:Main OR",
      ),
    ),
    opts,
  );
  assert.equal(r.shifts[0].date, "2027-01-01");
  assert.equal(r.shifts.at(-1)!.date, "2028-02-14");
});

test("K-33: DESCRIPTION is never kept; a title or location holding a record number is dropped and counted", () => {
  const text = ics(
    ev(
      "UID:p1",
      "DTSTART;VALUE=DATE:20270110",
      "SUMMARY:Main OR",
      "DESCRIPTION:MRN 48213977 synthetic",
    ),
    ev("UID:p2", "DTSTART;VALUE=DATE:20270110", "SUMMARY:OR 4 MRN 48213977"),
    ev(
      "UID:p3",
      "DTSTART;VALUE=DATE:20270110",
      "SUMMARY:OR 5",
      "LOCATION:Call 555-201-3344",
    ),
  );
  const r = parseFeed(text, opts);
  assert.equal(r.skipped.looksLikePatient, 2);
  assert.equal(r.shifts.length, 1);
  assert.doesNotMatch(
    JSON.stringify(r),
    /48213977|555-201-3344|synthetic|DESCRIPTION/,
  );
  assert.deepEqual(Object.keys(r.shifts[0]).sort(), [
    "allDay",
    "date",
    "end",
    "id",
    "kind",
    "service",
    "source",
    "title",
  ]);
});

test("K-33: names are removed from kept titles; a title left too short falls back to its kind", () => {
  const r = parseFeed(
    ics(
      ev("UID:n1", "DTSTART;VALUE=DATE:20270110", "SUMMARY:Pain Clinic"),
      ev("UID:n2", "DTSTART;VALUE=DATE:20270111", "SUMMARY:Post Call Day"),
    ),
    opts,
  );
  assert.deepEqual(
    r.shifts.map((s) => [s.title, s.kind, s.service]),
    [
      ["Clinic", "clinic", "Pain medicine"],
      ["Post Call", "postCall", "Other"],
    ],
  );
});

test("K-32: feed blocks collapse 5+ days of one service, and hand-made rotations win", () => {
  const days = ["11", "12", "13", "14", "15"].map((d) =>
    ev(
      `UID:r${d}`,
      `DTSTART;TZID=America/New_York:202701${d}T070000`,
      `DTEND;TZID=America/New_York:202701${d}T170000`,
      "SUMMARY:Peds OR 3",
    ),
  );
  const r = parseFeed(
    ics(
      ...days,
      ev(
        "UID:blk",
        "DTSTART;VALUE=DATE:20270201",
        "DTEND;VALUE=DATE:20270301",
        "SUMMARY:Cardiac Anesthesia Rotation",
      ),
    ),
    opts,
  );
  const blocks = blocksFrom(r.shifts);
  assert.deepEqual(
    blocks.map((b) => [b.service, b.start, b.end]),
    [
      ["Pediatric", "2027-01-11", "2027-01-15"],
      ["Cardiac", "2027-02-01", "2027-02-28"],
    ],
  );
  const hand = [
    {
      id: "h",
      name: "Peds",
      service: "Pediatric" as const,
      start: "2027-01-04",
      end: "2027-01-31",
    },
  ];
  assert.deepEqual(
    blocksFrom(r.shifts, hand).map((b) => b.service),
    ["Cardiac"],
  );
});

test("K-34: links: webcal becomes https, plain http is refused, only the host is ever shown", () => {
  assert.equal(
    feedUrl(" webcal://cal.example.org/ical/abc123.ics "),
    "https://cal.example.org/ical/abc123.ics",
  );
  assert.equal(
    feedUrl("https://cal.example.org/x"),
    "https://cal.example.org/x",
  );
  assert.equal(feedUrl("http://cal.example.org/x"), null);
  assert.equal(feedUrl("not a link"), null);
  assert.equal(
    feedHost("webcal://cal.example.org/ical/secret-token"),
    "cal.example.org",
  );
});

test("K-35: the day line prefers the day's shift over its rotation and says Off plainly", () => {
  const r = parseFeed(
    ics(
      ev(
        "UID:a",
        "DTSTART;VALUE=DATE:20270101",
        "DTEND;VALUE=DATE:20270129",
        "SUMMARY:Neuro Anes Block 9",
      ),
      ev(
        "UID:b",
        "DTSTART;TZID=America/New_York:20270112T063000",
        "DTEND;TZID=America/New_York:20270112T160000",
        "SUMMARY:Neuro OR",
      ),
      ev("UID:c", "DTSTART;VALUE=DATE:20270113", "SUMMARY:Vacation"),
    ),
    opts,
  );
  assert.equal(dayLine(r.shifts, "2027-01-12"), "Neuro OR · 06:30 to 16:00");
  assert.equal(dayLine(r.shifts, "2027-01-13"), "Off");
  assert.equal(dayLine(r.shifts, "2027-01-14"), "Neuro Anes Block 9");
  assert.equal(dayLine(r.shifts, "2027-03-01"), undefined);
});

// The labelled sets (tests/fixtures/schedule-titles*.tsv) were written before the classifier. Target (packet 027):
// kind accuracy at least 90% on each. Run 135 first measurement: tuning 150/150 kind, 149/150 service; held-out
// 49/50 kind, 46/50 service (first and only run; never tuned on).
const SERVICE: Record<string, string> = {
  G: "General OR",
  O: "Obstetric",
  C: "Cardiac",
  P: "Pediatric",
  R: "Regional / acute pain",
  N: "Neuro",
  T: "Thoracic / vascular",
  M: "Pain medicine",
  I: "Critical care",
  X: "Other",
};
const score = (file: string) => {
  const rows = readFileSync(join(__dirname, "fixtures", file), "utf8")
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("|"));
  let kind = 0;
  let service = 0;
  for (const [title, k, s] of rows) {
    const c = classify(title);
    if (c.kind === k) kind++;
    if (c.service === SERVICE[s]) service++;
  }
  return { n: rows.length, kind, service };
};

test("K-32: classifier on the tuning set (150 titles): kind ≥ 90%", () => {
  const r = score("schedule-titles.tsv");
  assert.equal(r.n, 150);
  assert.ok(r.kind / r.n >= 0.9, `kind ${r.kind}/${r.n}`);
  assert.ok(
    r.kind >= 150 && r.service >= 149,
    `regression: kind ${r.kind}/150, service ${r.service}/150`,
  );
});

test("K-32: classifier on the held-out set (50 titles): kind ≥ 90%", () => {
  const r = score("schedule-titles-heldout.tsv");
  assert.equal(r.n, 50);
  assert.ok(r.kind / r.n >= 0.9, `kind ${r.kind}/${r.n}`);
  assert.ok(
    r.kind >= 49 && r.service >= 46,
    `regression: kind ${r.kind}/50, service ${r.service}/50`,
  );
});
