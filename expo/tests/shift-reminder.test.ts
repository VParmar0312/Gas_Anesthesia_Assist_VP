/**
 * D-15: the end-of-shift reminder fires only when cases dated that day or earlier are unlogged, names no case, and
 * opens only the OR tab.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  nextShiftAt,
  SHIFT_HOURS,
  SHIFT_ROUTE,
  shiftLabel,
  shiftReminder,
} from "../content/shiftReminder";
import { isReminderSetting, reminderRoute } from "../content/acgme/filingReminder";
import { GasCase, startFromText } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";

const mk = (text: string, date: string, id: string): GasCase =>
  startFromText(
    text,
    date,
    { yearInProgram: 2, site: "Main OR" },
    [],
    id,
    new Date(2026, 11, 9, 8, 0),
    checklistFor,
    (s) => s,
    () => [],
  )!.case;

test("D-15: the next reminder is today at the hour if still ahead, else tomorrow, on the phone's clock", () => {
  const morning = new Date(2026, 11, 9, 9, 30);
  assert.deepEqual(nextShiftAt(morning, 18), new Date(2026, 11, 9, 18, 0));
  const late = new Date(2026, 11, 9, 19, 5);
  assert.deepEqual(nextShiftAt(late, 18), new Date(2026, 11, 10, 18, 0));
  // Exactly at the hour counts as passed: the reminder never fires twice for one day.
  assert.deepEqual(
    nextShiftAt(new Date(2026, 11, 9, 18, 0), 18),
    new Date(2026, 11, 10, 18, 0),
  );
  assert.deepEqual(SHIFT_HOURS.map(shiftLabel), ["4 pm", "5 pm", "6 pm", "7 pm", "8 pm", "9 pm"]);
});

test("D-15: only unlogged cases dated that day or earlier count; logged, filed and later cases do not", () => {
  const now = new Date(2026, 11, 9, 12, 0);
  const today = mk("lap chole", "2026-12-09", "a");
  const old = mk("cesarean", "2026-12-08", "b");
  const tomorrow = mk("total knee", "2026-12-10", "c");
  const logged = { ...mk("lap chole", "2026-12-09", "d"), loggedAt: now.toISOString() };
  const r = shiftReminder([today, old, tomorrow, logged], now, 18);
  assert.equal(r?.count, 2);
  assert.equal(r?.title, "2 cases to log");
  assert.deepEqual(r?.at, new Date(2026, 11, 9, 18, 0));
  // No case detail in what the phone shows (D-07).
  assert.doesNotMatch(`${r?.title} ${r?.body}`, /chole|cesarean|knee|G-/i);
  assert.equal(shiftReminder([tomorrow, logged], now, 18), null, "nothing due today");
  // After today's hour the next reminder is tomorrow's, which counts tomorrow's case too.
  const evening = new Date(2026, 11, 9, 20, 0);
  assert.equal(shiftReminder([tomorrow], evening, 18)?.count, 1);
  assert.equal(shiftReminder([today], new Date(2026, 11, 9, 8, 0), 17)?.title, "1 case to log");
});

test("D-15: the setting keeps the Sunday choice, accepts only offered hours, and a tap opens only the OR tab", () => {
  assert.ok(isReminderSetting({ weekly: false }));
  assert.ok(isReminderSetting({ weekly: true, shiftHour: 18 }));
  for (const bad of [{ weekly: false, shiftHour: 3 }, { weekly: false, shiftHour: "18" }, { shiftHour: 18 }])
    assert.equal(isReminderSetting(bad), false, JSON.stringify(bad));
  assert.equal(reminderRoute({ url: SHIFT_ROUTE }), "/or");
  assert.equal(reminderRoute({ url: "/or/crisis/x" }), null);
  assert.equal(reminderRoute({ url: "/file/G-AB2CD" }), "/file/G-AB2CD");
});
