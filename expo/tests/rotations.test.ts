/** D-10 rotation schedule and .ics import; D-11 rotation-aware defaults. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  guessService,
  isRotations,
  parseIcs,
  rotationOn,
  thirteenBlocks,
  usualCase,
  Rotation,
} from "../content/rotations";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

test("thirteen four-week blocks cover the academic year with no gap", () => {
  const b = thirteenBlocks("2027-07-01");
  assert.equal(b.length, 13);
  assert.deepEqual(
    [b[0].start, b[0].end, b[1].start],
    ["2027-07-01", "2027-07-28", "2027-07-29"],
  );
  assert.equal(b[12].end, "2028-06-30");
  for (let i = 1; i < 13; i++)
    assert.equal(Date.parse(b[i].start) - Date.parse(b[i - 1].end), 86_400_000);
  assert.ok(isRotations(b));
});

test("rotationOn finds the block for a date, inclusive at both ends", () => {
  const b = thirteenBlocks("2027-07-01");
  assert.equal(rotationOn(b, "2027-07-28")?.name, "Block 1");
  assert.equal(rotationOn(b, "2027-07-29")?.name, "Block 2");
  assert.equal(rotationOn(b, "2026-01-01"), undefined);
});

test(".ics import: folded lines, exclusive all-day end, timed events, bad events skipped, identifiers removed", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "SUMMARY:OB Anesthesia - L&D",
    "DTSTART;VALUE=DATE:20270701",
    "DTEND;VALUE=DATE:20270729",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "SUMMARY:Cardiac anes",
    " thesia (CVOR)",
    "DTSTART:20270729T070000",
    "DTEND:20270825T170000",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "SUMMARY:No date here",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "SUMMARY:Peds with Mrs. Eleanor Vance call 555-201-3344",
    "DTSTART;VALUE=DATE:20270826",
    "DTEND;VALUE=DATE:20270923",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const { rotations, skipped } = parseIcs(ics);
  assert.equal(skipped, 1);
  assert.deepEqual(
    rotations.map((r) => [r.name, r.service, r.start, r.end]),
    [
      ["OB Anesthesia - L&D", "Obstetric", "2027-07-01", "2027-07-28"],
      ["Cardiac anesthesia (CVOR)", "Cardiac", "2027-07-29", "2027-08-25"],
      [
        "Peds with [NAME] call [CONTACT]",
        "Pediatric",
        "2027-08-26",
        "2027-09-22",
      ],
    ],
  );
  assert.ok(isRotations(rotations));
});

test("service guesses from common rotation names", () => {
  assert.deepEqual(
    [
      "Acute Pain Service",
      "Pain clinic",
      "SICU",
      "Neuroanesthesia",
      "Vascular/Thoracic",
      "Main OR",
      "Research",
    ].map(guessService),
    [
      "Regional / acute pain",
      "Pain medicine",
      "Critical care",
      "Neuro",
      "Thoracic / vascular",
      "General OR",
      "Other",
    ],
  );
});

test("usual case appears after 3 cases on the rotation and is the most common shape", () => {
  const rot: Rotation = {
    id: "r",
    name: "OB",
    service: "Obstetric",
    start: "2027-07-01",
    end: "2027-07-28",
  };
  const ctx = {
    today: "2027-07-02",
    yearInProgram: 2 as const,
    site: "L&D",
    attending: "Attending A",
  };
  const epi = (d: string) => ({
    ...draftFromTemplate(starterTemplates[0], ctx),
    date: d,
  });
  const cs = (d: string) => ({
    ...draftFromTemplate(starterTemplates[1], ctx),
    date: d,
  });
  assert.equal(
    usualCase([epi("2027-07-02"), cs("2027-07-03")], rot),
    undefined,
  );
  const u = usualCase(
    [epi("2027-07-02"), cs("2027-07-03"), epi("2027-07-05"), epi("2026-07-05")],
    rot,
  );
  assert.ok(
    u &&
      u.kind === "procedure" &&
      u.category === "Vaginal delivery" &&
      u.date === "2027-07-05",
  );
});
