/** D-55, W-17–W-21: the case-first middle tab and logging from the case (synthetic data only). */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  caseDrugs,
  caseReading,
  currentCase,
  logCases,
  loggedToday,
  setCaseNotes,
  toLogThroughToday,
} from "../content/caseNow";
import {
  addPersonalItem,
  answerAsk,
  deriveStatus,
  isGasCases,
  openRequiredAsks,
  startFromText,
  GasCase,
} from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { caseProblems, ProcedureCase } from "../content/acgme/caseModel";
import { catalog } from "../content/catalog";
import { caseSetups } from "../content/caseSetups";

const now = new Date("2026-12-09T15:00:00Z");
const mk = (text: string, date: string, id: string, at = now) =>
  startFromText(
    text,
    date,
    { yearInProgram: 2, site: "Main OR" },
    [],
    id,
    at,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const touched = (c: GasCase, iso: string): GasCase => ({
  ...c,
  updatedAt: iso,
});
const related = (id: string) =>
  caseSetups.find((s) => s.id === id)?.related ?? [];

test("W-17: today's unlogged case touched last is current; tomorrow's only when today has none", () => {
  const a = touched(mk("lap chole", "2026-12-09", "a"), "2026-12-09T13:00:00Z");
  const b = touched(mk("cesarean", "2026-12-09", "b"), "2026-12-09T14:30:00Z");
  const t = mk("total knee", "2026-12-10", "t");
  const old = mk("lap chole", "2026-12-08", "old");
  const done = {
    ...mk("lap chole", "2026-12-09", "d"),
    loggedAt: now.toISOString(),
  };
  const r = currentCase([a, b, t, old, done], "2026-12-09");
  assert.equal(r.current?.id, "b");
  assert.deepEqual(
    r.others.map((c) => c.id),
    ["a", "t"],
  );
  // The evening before: nothing left today, so tomorrow's case is the one to prepare.
  const night = currentCase([t, done, old], "2026-12-09");
  assert.equal(night.current?.id, "t");
  assert.equal(currentCase([old, done], "2026-12-09").current, undefined);
  // After "log it" the case leaves "now" but stays listed for the day until it is filed.
  const filed = { ...done, id: "f", filedAt: now.toISOString() };
  assert.deepEqual(
    loggedToday([a, done, filed, old], "2026-12-09").map((c) => c.id),
    ["d"],
  );
});

test("W-20: every unlogged case through today, oldest first; logged, filed and future cases are left", () => {
  const cases = [
    mk("cesarean", "2026-12-09", "b"),
    mk("lap chole", "2026-12-08", "old"),
    mk("total knee", "2026-12-10", "t"),
    { ...mk("lap chole", "2026-12-09", "d"), loggedAt: now.toISOString() },
    { ...mk("lap chole", "2026-12-09", "f"), filedAt: now.toISOString() },
  ];
  assert.deepEqual(
    toLogThroughToday(cases, "2026-12-09").map((c) => c.id),
    ["old", "b"],
  );
});

test("W-18, W-20: logging puts each case in the log once, marks it logged and names what is still owed", () => {
  const full = mk("lap chole", "2026-12-09", "full");
  full.draft = {
    ...(full.draft as ProcedureCase),
    attending: "Okafor",
    ageBand: "12 to <65 years",
    asa: 2,
    anesthesia: ["General"],
  };
  // The resident answered the board's questions (D-33a), so nothing is left to confirm.
  delete full.asks;
  const part = mk("cesarean", "2026-12-09", "part");
  assert.ok(caseProblems(part.draft).length > 0, "fixture owes fields");
  const already = mk("total knee", "2026-12-09", "dup");
  const r = logCases(
    [full, part, already],
    [already.draft],
    ["full", "part", "dup"],
    now,
  );
  assert.equal(r.logged, 2, "the case already in the log is not added twice");
  assert.equal(r.log.length, 3);
  assert.ok(r.cases.every((c) => c.loggedAt === now.toISOString()));
  assert.deepEqual(
    r.owed.map((o) => o.id),
    ["part", "dup"],
  );
  assert.ok(r.owed[0].owed.includes("Attending"));
  assert.match(r.cases[0].history.at(-1)!.added, /ready to file/);
  assert.match(r.cases[1].history.at(-1)!.added, /still owed: .*attending/);
  // A second tap logs nothing more.
  const again = logCases(r.cases, r.log, ["full", "part"], now);
  assert.equal(again.logged, 0);
  assert.equal(again.log.length, 3);
});

test("W-18: the private label is de-identified again on the way into the log (D-07)", () => {
  const c = mk("lap chole", "2026-12-09", "x");
  c.draft = { ...c.draft, procedure: "Lap chole MRN 4417302" };
  const r = logCases([c], [], ["x"], now);
  assert.doesNotMatch(r.log[0].procedure ?? "", /4417302/);
  assert.doesNotMatch(r.cases[0].draft.procedure ?? "", /4417302/);
});

test("W-19: case notes are de-identified before they are kept, staff names stay, empty clears", () => {
  const c = mk("lap chole", "2026-12-09", "n");
  const r = setCaseNotes(
    c,
    "Okafor wants a 7.0 tube. Pt John Smith DOB 03/04/1961, MRN 4417302.",
    ["Okafor"],
    now,
  );
  assert.match(r.case.notes ?? "", /Okafor wants a 7\.0 tube/);
  assert.doesNotMatch(r.case.notes ?? "", /4417302|03\/04\/1961|John Smith/);
  assert.ok(r.removed.length >= 2);
  assert.ok(isGasCases([r.case]), "notes survive the store's shape check");
  assert.equal(setCaseNotes(r.case, "   ", [], now).case.notes, undefined);
  assert.equal(isGasCases([{ ...c, notes: 5 }]), false);
});

test("W-21: drugs the case names, once each, in the order they first appear; none invented", () => {
  let c = mk("lap chole", "2026-12-09", "drugs");
  c = { ...c, checklist: [], planText: "" };
  c = addPersonalItem(c, "Induction propofol and rocuronium", [], now).case;
  c = setCaseNotes(
    c,
    "Sugammadex at the end; Diprivan again if needed; ondansetron for PONV",
    [],
    now,
  ).case;
  const names = caseDrugs(c, catalog).map((e) => e.title.toLowerCase());
  assert.ok(names[0].startsWith("propofol"), names.join(", "));
  assert.ok(names.some((n) => n.startsWith("rocuronium")));
  assert.ok(names.some((n) => n.startsWith("sugammadex")));
  assert.ok(names.some((n) => n.startsWith("ondansetron")));
  assert.equal(
    names.filter((n) => n.startsWith("propofol")).length,
    1,
    "Diprivan is the same drug as propofol",
  );
  assert.equal(
    new Set(names.map((n) => n.split(" ")[0])).size,
    names.length,
    "one entry per drug",
  );
  const empty = {
    ...c,
    checklist: [],
    notes: "Room 4, music low",
    planText: "",
  };
  assert.deepEqual(caseDrugs(empty, catalog), []);
});

test("W-21: reading for the case comes from its setups' links, real catalog pages only, no drugs", () => {
  const c = mk("lap chole", "2026-12-09", "read");
  assert.ok(c.setupIds.length > 0, "lap chole matches a setup");
  const pages = caseReading(c, catalog, related);
  assert.ok(pages.length > 0);
  const ids = new Set(catalog.map((e) => e.id));
  assert.ok(pages.every((e) => ids.has(e.id) && e.kind !== "drug"));
  assert.ok(pages.every((e) => !c.setupIds.includes(e.id)));
});

test("D-33a: a case started from a board line asks ASA and the age band; open, they are owed and block ready", () => {
  const c = mk("lap chole", "2026-12-09", "q");
  assert.deepEqual(
    c.asks?.map((a) => [a.field, a.options.length]),
    [
      ["asa", 6],
      ["ageBand", 5],
    ],
  );
  assert.deepEqual(openRequiredAsks(c), ["ASA class", "Patient age band"]);
  const r = logCases([c], [], ["q"], now);
  assert.ok(r.owed[0].owed.includes("ASA class"));
  assert.equal(deriveStatus(r.cases[0]), "done", "logged but not ready to file");
  // Answered, they leave what is owed.
  const answered = answerAsk(answerAsk(c, "asa", "3", now), "ageBand", "≥65 years", now);
  assert.deepEqual(openRequiredAsks(answered), []);
  assert.equal(answered.draft.kind === "procedure" && answered.draft.asa, 3);
  assert.equal(answered.draft.ageBand, "≥65 years");
});
