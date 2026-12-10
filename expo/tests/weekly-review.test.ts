/** W-15: the weekly review (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mondayOf, weeklyReview } from "../content/weeklyReview";
import { startFromText } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { draftFromTemplate, starterTemplates } from "../content/acgme/quickLog";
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
  assert.deepEqual(r.behind, [
    { title: "Cesarean", behindBy: 4, perMonth: 1.5 },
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

test("W-15: logged but not filed, waiting for the list, changed since filing, filed this week", () => {
  const [a, b, c, d, e] = [0.11, 0.21, 0.31, 0.41, 0.51].map((r) => logged("2026-12-07", r));
  const filed = (at: string, fp = "x") => ({
    status: "filed" as const,
    acgmeCaseNumber: "9",
    filedAt: at,
    mapVersion: 1,
    fingerprint: fp,
  });
  const r = weeklyReview([a, b, c, d, e], [], null, "2026-12-09", {
    [a.caseId]: filed("2026-12-08T20:00:00Z"),
    [b.caseId]: filed("2026-12-01T20:00:00Z"),
    [c.caseId]: { status: "submitted", submittedAt: "2026-12-09T08:00:00Z", mapVersion: 1, fingerprint: "y" },
    [d.caseId]: { ...filed("2026-12-08T09:00:00Z"), status: "changed" },
  });
  assert.equal(r.readyToFile, 1);
  assert.equal(r.firstReady, e.caseId);
  assert.equal(r.notFiled, 3); // submitted, changed and ready; the two filed cases are on ACGME
  assert.deepEqual(r.submitted, [c.caseId]);
  assert.deepEqual(r.changed, [d.caseId]);
  assert.equal(r.filedThisWeek, 1); // a's confirmation is this week; b's was last week
});
