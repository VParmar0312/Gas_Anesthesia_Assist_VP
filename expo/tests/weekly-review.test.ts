/** W-15: the weekly review (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  changedSinceFiling,
  filedBetween,
  mondayOf,
  notFiled,
  weeklyReview,
} from "../content/weeklyReview";
import { startFromText } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { PaceRow } from "../content/acgme/pace";

const now = new Date("2026-12-09T18:00:00Z");
const ctx = { yearInProgram: 2 as const, site: "Main OR", attending: "Okafor" };
const logged = (date: string, r: number) =>
  draftFromTemplate(starterTemplates[1], { ...ctx, today: date }, () => r);
const planned = (text: string, date: string, id: string) =>
  startFromText(
    text,
    date,
    { yearInProgram: 2, site: "Main OR" },
    [],
    id,
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const row = (
  title: string,
  status: PaceRow["status"],
  behindBy: number,
): PaceRow => ({
  id: title,
  ruleId: title,
  title,
  minimum: 40,
  completed: 10,
  pr: "IV.C.1",
  expected: 10 + behindBy,
  status,
  behindBy,
  forecast: 20,
  shortfall: 20,
  missing: 30,
  perMonth: 1.5,
});

test("the week runs Monday to Sunday", () => {
  assert.equal(mondayOf("2026-12-09"), "2026-12-07"); // Wednesday
  assert.equal(mondayOf("2026-12-07"), "2026-12-07"); // Monday
  assert.equal(mondayOf("2026-12-13"), "2026-12-07"); // Sunday
});

test("weekly review: this week against last, by day, ready to file, behind pace, next seven days", () => {
  const log = [
    logged("2026-12-07", 0.1),
    logged("2026-12-07", 0.2),
    logged("2026-12-09", 0.3),
    logged("2026-12-02", 0.4),
    { ...logged("2026-12-08", 0.5), site: "" },
  ];
  const ws = [
    planned("lap chole", "2026-12-10", "a"),
    planned("repeat C-section", "2026-12-20", "b"),
    { ...planned("lap chole", "2026-12-11", "c"), loggedAt: now.toISOString() },
  ];
  const r = weeklyReview(
    log,
    ws,
    [row("Cesarean", "behind", 4), row("Epidural", "met", 0)],
    "2026-12-09",
  );
  assert.deepEqual(r.week, { start: "2026-12-07", end: "2026-12-13" });
  assert.equal(r.logged, 4);
  assert.equal(r.lastWeek, 1);
  assert.deepEqual(
    r.byDay.map((d) => d.n),
    [2, 1, 1, 0, 0, 0, 0],
  );
  assert.equal(r.readyToFile, 4); // the case with no site is owed, not ready
  // The logged case without a site, and the logged case record "c" (attending and anesthesia type still owed).
  assert.deepEqual(
    r.toFinish.map((t) => [t.kind, t.owed.join(", ")]),
    [
      ["case", "Attending, Anesthesia type"],
      ["log", "Site"],
    ],
  );
  assert.deepEqual(r.toFinish[0].confirmations,["ASA class","Patient age band"]);
  assert.deepEqual(r.behind, [
    { title: "Cesarean", behindBy: 4, need: "1.5 a month to finish" },
  ]);
  assert.deepEqual(
    r.upcoming.map((u) => u.id),
    ["a"],
  );
});

test("a filed case is no longer ready to file", () => {
  const c = logged("2026-12-07", 0.6);
  const r = weeklyReview([c], [], null, "2026-12-09", {
    [c.caseId]: {
      status: "filed",
      acgmeCaseNumber: "123",
      filedAt: "2026-12-08",
      mapVersion: 1,
      fingerprint: "x",
    },
  });
  assert.equal(r.readyToFile, 0);
  assert.deepEqual(r.behind, []);
});

test("logged but not filed: ready, submitted and incomplete counted apart; filed and changed are not counted", () => {
  const [ready, sub, filed, changed, noState] = [
    0.11, 0.22, 0.33, 0.44, 0.55,
  ].map((r) => logged("2026-12-08", r));
  const incomplete = { ...logged("2026-12-08", 0.66), site: "" };
  const log = [ready, sub, filed, changed, noState, incomplete];
  assert.equal(
    new Set(log.map((c) => c.caseId)).size,
    6,
    "distinct synthetic labels",
  );
  const done = (filedAt: string) => ({
    acgmeCaseNumber: "1",
    filedAt,
    mapVersion: 1,
    fingerprint: "x",
  });
  const filing = {
    [ready.caseId]: { status: "ready" as const },
    [sub.caseId]: {
      status: "submitted" as const,
      submittedAt: "2026-12-08T20:00:00",
      mapVersion: 1,
      fingerprint: "x",
    },
    [filed.caseId]: {
      status: "filed" as const,
      ...done("2026-12-08T21:00:00"),
    },
    [changed.caseId]: {
      status: "changed" as const,
      ...done("2026-12-01T21:00:00"),
    },
  };
  assert.deepEqual(notFiled(log, filing), {
    total: 4,
    ready: 2,
    submitted: 1,
    incomplete: 1,
    waiting: 0,
  });
  assert.equal(changedSinceFiling(log, filing), 1);
  const r = weeklyReview(log, [], null, "2026-12-09", filing);
  assert.deepEqual(r.notFiled, notFiled(log, filing));
  assert.equal(r.readyToFile, 2);
  assert.equal(
    r.firstReady,
    ready.caseId,
    "the oldest ready case, in save order",
  );
  // Only the filing found on the list this week (Monday 7 to Sunday 13 December) counts.
  assert.equal(r.filedThisWeek, 1);
});

test("filed this week uses the phone's calendar and ignores anything not found on the ACGME list", () => {
  const f = (status: "filed" | "changed", filedAt: string) => ({
    status,
    acgmeCaseNumber: "1",
    filedAt,
    mapVersion: 1,
    fingerprint: "x",
  });
  const filing = {
    a: f("filed", "2026-12-07T00:30:00"), // Monday, local
    b: f("changed", "2026-12-13T23:30:00"), // Sunday, local
    c: f("filed", "2026-12-06T23:59:00"), // the Sunday before
    d: f("filed", "2026-12-14T00:01:00"), // the Monday after
    e: f("filed", "not a time"),
    g: {
      status: "submitted" as const,
      submittedAt: "2026-12-08T10:00:00",
      mapVersion: 1,
      fingerprint: "x",
    },
    h: { status: "ready" as const },
  };
  assert.equal(filedBetween(filing, "2026-12-07", "2026-12-13"), 2);
});
