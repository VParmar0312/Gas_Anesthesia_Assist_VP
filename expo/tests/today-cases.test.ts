/** W-09: Today's case block (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loggedThisWeek,
  toFinish,
  upcoming,
  planGroups,
} from "../content/todayCases";
import { startFromText, toggleCaseItem } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import {
  draftFromTemplate,
  quickRepeat,
  requiredStatus,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const now = new Date("2026-12-07T18:00:00Z");
const mk = (text: string, date: string, id: string) =>
  startFromText(
    text,
    date,
    { yearInProgram: 1, site: "Main OR" },
    [],
    id,
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const ctx = { yearInProgram: 2 as const, site: "Main OR", attending: "Okafor" };
const logged = (date: string, r: number) =>
  draftFromTemplate(starterTemplates[1], { ...ctx, today: date }, () => r);

test("upcoming: today's and tomorrow's cases that are not logged, today first, with checklist progress", () => {
  const a = toggleCaseItem(mk("lap chole", "2026-12-08", "a"), 0, now);
  const b = mk("repeat C-section", "2026-12-07", "b");
  const old = mk("lap chole", "2026-12-01", "c");
  const done = {
    ...mk("lap chole", "2026-12-07", "d"),
    loggedAt: now.toISOString(),
  };
  const u = upcoming([a, b, old, done], "2026-12-07");
  assert.deepEqual(
    u.map((x) => x.id),
    ["b", "a"],
  );
  assert.equal(u[1].done, 1);
  // S-004: the lap chole list has 24 items, 4 of them under "Watch for"; those have no checkbox and are not counted.
  // S-028: curation marks one more as something to know ("Usually home from PACU or within 24 h."), so 19 to tick.
  // S-681 with S-704: two hold only for some patients. "Severe heart or lung disease ...: agree with the surgeon if open is
  // safer" is not counted; "Acute cholecystitis: if septic, ..." is, because it is the one ticked above: 18.
  assert.equal(u[1].total, 18);
});

test("to finish: owed fields are named for logged cases and for drafts saved to finish later", () => {
  const c = {
    ...mk("lap chole", "2026-12-07", "a"),
    loggedAt: now.toISOString(),
  };
  const draft = { ...logged("2026-12-07", 0.1), attending: "" };
  const ok = logged("2026-12-07", 0.5);
  const confirm = {
    ...logged("2026-12-06", 0.7),
    reconcile: ["Check the technique"],
  };
  const f = toFinish([c], [draft, ok, confirm]);
  assert.equal(f.length, 3);
  assert.equal(f[0].kind, "case");
  assert.ok(f[0].owed.includes("Attending"), f[0].owed.join(", "));
  assert.deepEqual(f[1].owed, ["Attending"]);
  assert.deepEqual(f[2].owed, ["check what was done"]);
});

test("logged this week counts Monday to Sunday, by case date", () => {
  // 2026-12-07 is a Monday.
  const log = [
    logged("2026-12-06", 0.1),
    logged("2026-12-07", 0.2),
    logged("2026-12-09", 0.3),
  ];
  // S-268: a case dated later this week counts from Monday on.
  assert.equal(loggedThisWeek(log, "2026-12-07"), 2);
  assert.equal(loggedThisWeek(log, "2026-12-14"), 0);
  assert.equal(loggedThisWeek(log, "2026-12-13"), 2);
});

test("W-09: press and hold repeats the last case for today only when the copy is complete", () => {
  const a = logged("2026-12-01", 0.1);
  const r = quickRepeat([a], "2026-12-07", () => 0.1)!;
  assert.equal(r.date, "2026-12-07");
  assert.notEqual(
    r.caseId,
    a.caseId,
    "a fixed random source still gets a new label",
  );
  assert.equal(r.attending, "Okafor");
  assert.equal(r.note, undefined, "private fields are not copied");
  assert.equal(quickRepeat([{ ...a, attending: "" }], "2026-12-07"), undefined);
  assert.equal(quickRepeat([], "2026-12-07"), undefined);
});

test("W-09: the confirm card footer names what is still blank", () => {
  const a = logged("2026-12-01", 0.1);
  assert.equal(requiredStatus(a), "All 7 required fields set");
  assert.equal(
    requiredStatus({ ...a, attending: "", site: " " }),
    "5 of 7 required fields set · site, attending still blank",
  );
});

test("W-23: Plan keeps board order, crosses the year and shows each preparation only once", () => {
  const date = "2026-12-31";
  const c = mk("lap chole", date, "a");
  const row = (id: string, date: string) => ({
    ...c,
    id,
    draft: { ...c.draft, date },
  });
  const groups = planGroups(
    [
      c,
      row("z", "2027-03-04"),
      row("d", "2027-01-01"),
      row("b", date),
      row("c", "2026-12-29"),
      row("e", "2027-01-10"),
      { ...row("f", date), loggedAt: now.toISOString() },
      { ...row("g", "2026-01-01"), filedAt: now.toISOString() },
    ],
    date,
  );
  assert.deepEqual(
    Object.values(groups).map((group) => group.map((c) => c.id)),
    [["a", "b"], ["d"], ["e", "z"], ["c"], ["f", "g"]],
  );
});
