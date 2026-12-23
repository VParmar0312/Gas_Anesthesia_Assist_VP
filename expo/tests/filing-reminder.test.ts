/**
 * W-10 (D-49): the weekly reminder to file shows and is scheduled only when cases wait. Synthetic cases only.
 * Dates are built on the local clock, as the phone schedules them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  filingReminder,
  isReminderSetting,
  nextReminderAt,
  reminderRoute,
  showOnToday,
  WAITING_DAYS,
} from "../content/acgme/filingReminder";
import { readyToFile } from "../content/acgme/batch";
import { FilingState } from "../content/acgme/filingStatus";
import {
  cleanPrivateFields,
  draftFromTemplate,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

function syntheticCase(today: string, r: number) {
  const t = starterTemplates.find((x) => x.id === "labor-epidural")!;
  return cleanPrivateFields(
    draftFromTemplate(
      t,
      { today, yearInProgram: 2, site: "Main OR", attending: "Attending A" },
      () => r,
    ),
    ["Attending A"],
  ).case;
}

const filed = (n: string): FilingState =>
  ({
    status: "filed",
    acgmeCaseNumber: n,
    filedAt: "2027-03-01T10:00:00Z",
    mapVersion: 1,
    fingerprint: "x",
  }) as FilingState;

test("no reminder, card or schedule when nothing waits", () => {
  const a = syntheticCase("2027-03-01", 0.1);
  assert.equal(filingReminder([], {}), null);
  assert.equal(filingReminder([a], { [a.caseId]: filed("1") }, undefined, "2027-03-01"), null);
  // A Sunday with nothing ready shows nothing.
  assert.equal(
    showOnToday([a], { [a.caseId]: filed("1") }, new Date(2027, 2, 7, 9)),
    false,
  );
});

test("the reminder counts ready cases and opens the oldest", () => {
  const newer = syntheticCase("2027-03-05", 0.2);
  const older = syntheticCase("2027-03-02", 0.3);
  assert.equal(
    readyToFile([newer, older], {}, undefined, "2027-03-05").length,
    2,
    "both synthetic cases are complete",
  );
  const r = filingReminder([newer, older], {}, undefined, "2027-03-05")!;
  assert.equal(r.ready, 2);
  assert.equal(r.firstCaseId, older.caseId);
  assert.equal(r.title, "2 cases are ready to file");
  assert.equal(filingReminder([older], {}, undefined, "2027-03-05")!.title, "1 case is ready to file");
  // D-07: the words carry a count only, never case details.
  assert.ok(!r.body.includes(older.caseId) && !r.title.includes(older.caseId));
});

test("Today shows the card on Sundays, or once the oldest ready case is a week old", () => {
  const c = syntheticCase("2027-03-02", 0.4); // a Tuesday
  assert.equal(
    showOnToday([c], {}, new Date(2027, 2, 3, 12)),
    false,
    "Wednesday, one day old",
  );
  assert.equal(showOnToday([c], {}, new Date(2027, 2, 7, 12)), true, "Sunday");
  assert.equal(
    showOnToday([c], {}, new Date(2027, 2, 8, 12)),
    false,
    "Monday, six days old",
  );
  assert.equal(WAITING_DAYS, 7);
  assert.equal(
    showOnToday([c], {}, new Date(2027, 2, 9, 0, 5)),
    true,
    "Tuesday, seven days old",
  );
});

test("the next reminder is the coming Sunday at 18:00 local time", () => {
  const at = (d: Date) => [
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
    d.getDay(),
  ];
  // Wednesday 3 March 2027 -> Sunday 7 March 18:00.
  assert.deepEqual(
    at(nextReminderAt(new Date(2027, 2, 3, 9))),
    [2027, 2, 7, 18, 0, 0],
  );
  // Sunday before 18:00 -> the same day; at or after 18:00 -> the next Sunday.
  assert.deepEqual(
    at(nextReminderAt(new Date(2027, 2, 7, 17, 59))),
    [2027, 2, 7, 18, 0, 0],
  );
  assert.deepEqual(
    at(nextReminderAt(new Date(2027, 2, 7, 18, 0))),
    [2027, 2, 14, 18, 0, 0],
  );
  // Across a month end: Saturday 27 Feb 2027 -> Sunday 28 Feb.
  assert.deepEqual(
    at(nextReminderAt(new Date(2027, 1, 27, 20))),
    [2027, 1, 28, 18, 0, 0],
  );
  // Always in the future, within a week.
  for (let h = 0; h < 24 * 7; h += 5) {
    const now = new Date(2027, 2, 1, h);
    const next = nextReminderAt(now).getTime() - now.getTime();
    assert.ok(next > 0 && next <= 7 * 86_400_000 + 3_600_000, `hour ${h}`);
  }
});

test("a tapped reminder opens only a filing screen", () => {
  assert.equal(reminderRoute({ url: "/file/G-AB2CD" }), "/file/G-AB2CD");
  for (const bad of [
    null,
    undefined,
    {},
    { url: 3 },
    { url: "/account" },
    { url: "https://example.com/file/G-AB2CD" },
    { url: "/file/../account" },
    { url: "/file/G-AB2CD?x=1" },
  ])
    assert.equal(reminderRoute(bad), null, JSON.stringify(bad));
});

test("the reminder setting is validated before it is read", () => {
  assert.ok(isReminderSetting({ weekly: true }));
  assert.ok(isReminderSetting({ weekly: false }));
  for (const bad of [null, [], {}, { weekly: "yes" }, true])
    assert.ok(!isReminderSetting(bad));
});

test("W-24: a student can open shift reminders but a stale filing alert cannot open filing", () => {
  assert.equal(reminderRoute({ url: "/file/G-AB2CD" }, false), null);
  assert.equal(reminderRoute({ url: "/or" }, false), "/or");
});

test("D-32i: a week is seven local dates across a daylight saving transition", () => {
  const c = syntheticCase("2027-03-09", 0.4);
  assert.equal(showOnToday([c], {}, new Date(2027, 2, 15, 23, 59)), false);
  assert.equal(showOnToday([c], {}, new Date(2027, 2, 16, 0, 1)), true);
});
