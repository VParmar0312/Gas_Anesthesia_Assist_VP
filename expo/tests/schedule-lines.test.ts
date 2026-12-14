// K-35 (packet 027 §4): Today's day line and Plan's tomorrow line from a connected calendar. Synthetic shifts only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tomorrowLine } from "../content/scheduleFeeds";
import type { Shift } from "../content/schedule";

const shift = (o: Partial<Shift>): Shift => ({
  id: `f|${o.title ?? "x"}|${o.date}`,
  date: "2027-01-11",
  end: "2027-01-11",
  allDay: true,
  kind: "or",
  service: "General OR",
  title: "OR",
  source: "f",
  ...o,
});
const flat = (...p: string[]) => readFileSync(join(__dirname, "..", ...p), "utf8").replace(/\s+/g, " ");

test("K-35: tomorrow names the service and site; call beats the rotation it sits in", () => {
  const block = shift({ kind: "rotation", service: "Obstetric", title: "CA-2 OB Rotation", date: "2027-01-04", end: "2027-01-31" });
  assert.equal(tomorrowLine([block], "2027-01-11"), "Tomorrow: Obstetric");
  const call = shift({ kind: "callIn", service: "Obstetric", title: "OB Night Call", start: "17:00", end: "2027-01-12T07:00", allDay: false, site: "Main" });
  assert.equal(tomorrowLine([block, call], "2027-01-11"), "Tomorrow: Obstetric call at Main");
  assert.equal(tomorrowLine([shift({ kind: "callHome", service: "Other", title: "Home Call" })], "2027-01-11"), "Tomorrow: home call");
  assert.equal(tomorrowLine([shift({ kind: "or", service: "Cardiac", site: "Heart Center" })], "2027-01-11"), "Tomorrow: Cardiac at Heart Center");
  assert.equal(tomorrowLine([shift({ kind: "didactics", service: "Other", title: "Grand Rounds" })], "2027-01-11"), "Tomorrow: Grand Rounds");
});

test("K-35: off and post-call say so; an empty day has no line", () => {
  assert.equal(tomorrowLine([shift({ kind: "off", title: "Vacation" }), shift({ kind: "or" })], "2027-01-11"), "Tomorrow: off");
  assert.equal(tomorrowLine([shift({ kind: "postCall", title: "Post-call" })], "2027-01-11"), "Tomorrow: post-call");
  assert.equal(tomorrowLine([shift({ date: "2027-01-12", end: "2027-01-12" })], "2027-01-11"), undefined);
});

test("K-35: the lines are text, not controls, and sit under Today's date and above Plan's preparations, behind the lock", () => {
  const lines = flat("features", "schedule", "DayLines.tsx");
  assert.doesNotMatch(lines, /Pressable|Button|onPress/);
  const today = flat("app", "(tabs)", "today", "index.tsx");
  assert.match(today, /<Screen title=\{dayTitle\(today\)\}> \{\/\*[^}]*\*\/\} <Private fallback=\{null\}> <TodayDayLine \/> <\/Private>/);
  assert.match(flat("app", "(tabs)", "plan.tsx"), /<Private> \{\/\*[^}]*\*\/\} <TomorrowLine \/> <Preparations \/> <\/Private>/);
});
