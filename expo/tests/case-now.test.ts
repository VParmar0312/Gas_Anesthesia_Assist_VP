/** D-55, W-17–W-21: the case-first middle tab and logging from the case (synthetic data only). */
import { readyToFile, requiredReviews } from "../content/acgme/batch";
import { filingReminder } from "../content/acgme/filingReminder";
import { weeklyReview } from "../content/weeklyReview";
import { test } from "node:test";
import assert from "node:assert/strict";
import "./helpers/assertGuard.cjs";
import {
  caseDrugs,
  caseReading,
  currentCase,
  logGroups,
  displayStatus,
  logCases,
  loggedToday,
  setCaseNotes,
  toLogThroughToday,
} from "../content/caseNow";
import { liveResults, toolNoteLine } from "../content/toolLive";
import { toolDefinitions } from "../content/tools";
import {
  addPersonalItem,
  answerAsk,
  deriveStatus,
  isGasCases,
  openRequiredAsks,
  startFromText,
  GasCase,
} from "../content/caseWorkspace";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { saveToLog, editCaseFields } from "../services/workspaceLog";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { toFinish } from "../content/todayCases";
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

test("W-17, S-241: today's first unlogged case is current, or the one worked in the room; tomorrow's only when today has none", () => {
  const a = touched(mk("lap chole", "2026-12-09", "a"), "2026-12-09T13:00:00Z");
  const b = touched(mk("cesarean", "2026-12-09", "b"), "2026-12-09T14:30:00Z");
  const t = mk("total knee", "2026-12-10", "t");
  const old = mk("lap chole", "2026-12-08", "old");
  const done = {
    ...mk("lap chole", "2026-12-09", "d"),
    loggedAt: now.toISOString(),
  };
  const r = currentCase([a, b, t, old, done], "2026-12-09");
  assert.equal(r.current?.id, "a", "the order Today shows, not the one touched last (b)");
  assert.deepEqual(
    r.others.map((c) => c.id),
    ["b", "t"],
  );
  const worked = currentCase([a, { ...b, roomAt: new Date().toISOString() }, t, old, done], "2026-12-09");
  assert.equal(worked.current?.id, "b", "the one worked in the room");
  assert.deepEqual(
    worked.others.map((c) => c.id),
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
  assert.equal(r.cases[0].history.at(-1)!.added, "logged");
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

test("S-212: a Gas tool line in the notes survives a later edit byte for byte; typed text is still de-identified", () => {
  const crcl = toolDefinitions.find((t) => t.id === "crcl")!;
  const v = { sex: "female", age: "71", weight: "58", cr: "1.3" };
  const line = toolNoteLine(crcl, v, liveResults(crcl, v)!);
  const c = { ...mk("lap chole", "2026-12-09", "gas-line"), notes: `Synthetic note.\n${line}` };
  // The notes field saves the whole text on every edit, with only the staff names kept (CaseNotes.tsx).
  const r = setCaseNotes(c, `${c.notes}\nPt Kestrel Moon DOB 03/04/1961 wants a 7.0 tube.`, [], now);
  const notes = r.case.notes ?? "";
  assert.ok(notes.startsWith(`Synthetic note.\n${line}\n`), notes);
  assert.doesNotMatch(notes, /Kestrel|03\/04\/1961/);
  assert.deepEqual(r.removed.map((f) => f.type).sort(), ["DATE", "NAME"], "nothing removed from the Gas line");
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
  assert.equal(
    deriveStatus(r.cases[0]),
    "done",
    "logged but not ready to file",
  );
  // Answered, they leave what is owed.
  const answered = answerAsk(
    answerAsk(c, "asa", "3", now),
    "ageBand",
    "≥65 years",
    now,
  );
  assert.deepEqual(openRequiredAsks(answered), []);
  assert.equal(answered.draft.kind === "procedure" && answered.draft.asa, 3);
  assert.equal(answered.draft.ageBand, "≥65 years");
});

test("W-22: today's batch excludes earlier and future cases, including across months", () => {
  const a = mk("lap chole", "2026-11-30", "a");
  const b = mk("lap chole", "2026-12-01", "b");
  const c = mk("lap chole", "2026-12-02", "c");
  assert.deepEqual(logGroups([a, c, b], "2026-12-01"), {
    today: [b],
    earlier: [a],
  });
});

test("W-22: open questions have one destination until submission, distinct from confirmed filing", () => {
  const c = mk("lap chole", "2026-12-09", "a");
  const result = logCases([c], [], [c.id], now);
  const list = toFinish(result.cases, result.log);
  assert.equal(list.length, 1);
  assert.ok(list[0].owed.includes("ASA class"));
  for (const status of ["submitted", "filed", "changed"] as const)
    assert.equal(displayStatus(result.cases[0], status), status);
  assert.equal(
    toFinish(result.cases, result.log, {
      [c.draft.caseId]: {
        status: "submitted",
        submittedAt: now.toISOString(),
        mapVersion: 1,
        fingerprint: "test",
      },
    }).length,
    0,
  );
});

function stores(initial: GasCase[]) {
  const disk = new Map<string, string>();
  let rejectKey = "";
  const storage = {
    async getItem(k: string) {
      return disk.get(k) ?? null;
    },
    async setItem(k: string, v: string) {
      if (k === rejectKey) throw Error("full");
      disk.set(k, v);
    },
  };
  const open = () => {
    const workspace = new Store(storage, "workspace", initial, isGasCases);
    const log = new Store<GasCase["draft"][]>(storage, "log", [], isAcgmeCases);
    return { workspace, log, cases: casesOver({ pages: workspace, log }) };
  };
  return {
    open,
    reject: (key: string) => {
      rejectKey = key;
    },
  };
}

test("W-22a: a failed write to either store is retryable after relaunch, once per case", async () => {
  for (const key of ["workspace", "log"]) {
    const disk = stores([mk("lap chole", "2026-12-09", "case")]);
    const { workspace, log, cases } = disk.open();
    disk.reject(key);
    await assert.rejects(
      saveToLog(cases, ["case"], now, "finish-later"),
      /This phone did not save the change/,
    );
    assert.ok(!workspace.snapshot().data[0].loggedAt);
    assert.equal(log.snapshot().data.length, 0);
    disk.reject("");
    const next = disk.open();
    await saveToLog(next.cases, ["case"], now, "finish-later");
    assert.ok(next.workspace.snapshot().data[0].loggedAt);
    assert.equal(next.log.snapshot().data.length, 1);
  }
});

test("W-22a: overlapping log actions and later answers preserve unrelated edits", async () => {
  const a = mk("lap chole", "2026-12-09", "a");
  const b = mk("cesarean", "2026-12-09", "b");
  const { workspace, log, cases } = stores([a, b]).open();
  await Promise.all([
    saveToLog(cases, ["a"], now, "finish-later"),
    saveToLog(cases, ["a", "b"], now, "finish-later"),
    cases.change((lists) => ({ next: { ...lists, log: [...lists.log, mk("total knee", "2026-12-09", "c").draft] }, result: undefined })),
  ]);
  assert.equal(log.snapshot().data.length, 3);
  await log.update((rows) => rows.map((r) => ({ ...r, site: "Other OR" })));
  await editCaseFields(cases, "a", (x) => answerAsk(x, "asa", "3", now), ["asa"]);
  const saved = log.snapshot().data.find((c) => c.caseId === a.draft.caseId)!;
  assert.equal((saved as ProcedureCase).asa, 3);
  assert.equal(saved.site, "Other OR");
  assert.deepEqual(openRequiredAsks(workspace.snapshot().data[0]), [
    "Patient age band",
  ]);
});

test("W-22b: placeholders never make an unanswered preparation ready, even between writes", () => {
  const c = mk("lap chole", "2026-12-09", "review");
  c.draft = {
    ...(c.draft as ProcedureCase),
    attending: "Attending A",
    anesthesia: ["General"],
  };
  const result = logCases([c], [], [c.id], now);
  assert.deepEqual(caseProblems(result.log[0]), []);
  const first = answerAsk(result.cases[0], "asa", "3", now);
  for (const x of [c, result.cases[0], first]) {
    const reviews = requiredReviews([x]);
    assert.equal(reviews.get(c.draft.caseId), c.id);
    assert.deepEqual(readyToFile(result.log, {}, reviews), []);
    assert.equal(filingReminder(result.log, {}, reviews), null);
    const r = weeklyReview(result.log, [x], null, "2026-12-09");
    assert.equal(r.notFiled.incomplete, 1);
    assert.equal(r.notFiled.ready, 0);
    assert.equal(r.firstReady, null);
  }
  const done = answerAsk(first, "ageBand", "≥65 years", now);
  const log = [done.draft];
  assert.equal(
    weeklyReview(log, [done], null, "2026-12-09").firstReady,
    c.draft.caseId,
  );
  assert.equal(filingReminder(log, {}, requiredReviews([done]))?.ready, 1);
});

test("S-005: one owed case blocks a ready-only write and a mixed batch until Finish later is chosen", async () => {
  const incomplete = mk("lap chole", "2026-12-09", "part");
  const complete = mk("lap chole", "2026-12-09", "full");
  complete.draft = {
    ...(complete.draft as ProcedureCase),
    attending: "Attending A",
    anesthesia: ["General"],
  };
  delete complete.asks;
  const { workspace, log, cases } = stores([complete, incomplete]).open();
  for (const ids of [["part"], ["full", "part"]]) {
    await assert.rejects(
      saveToLog(cases, ids, now, "ready"),
      /Finish later/,
    );
    assert.equal(log.snapshot().data.length, 0);
    assert.ok(workspace.snapshot().data.every((c) => !c.loggedAt));
  }
  const logged = await saveToLog(cases, ["full"], now, "ready");
  assert.equal(logged.logged, 1);
  assert.deepEqual(logged.owed, []);
  const later = await saveToLog(cases, ["part"], now, "finish-later");
  assert.equal(later.logged, 1);
  assert.equal(later.owed.length, 1);
  assert.equal(log.snapshot().data.length, 2);
});
test("S-005: a ready confirmation cannot save after the queued case loses its site", async () => {
  const c = mk("lap chole", "2026-12-09", "case");
  c.draft = {
    ...(c.draft as ProcedureCase),
    attending: "Attending A",
    anesthesia: ["General"],
  };
  delete c.asks;
  assert.deepEqual(caseProblems(c.draft), []);
  const { workspace, log, cases } = stores([c]).open();
  const edit = cases.change((lists) => ({
    next: { ...lists, pages: lists.pages.map((x) => ({ ...x, draft: { ...x.draft, site: "" } })) },
    result: undefined,
  }));
  const save = saveToLog(cases, [c.id], now, "ready");
  await edit;
  await assert.rejects(save, /Finish later/);
  assert.equal(log.snapshot().data.length, 0);
  assert.equal(workspace.snapshot().data[0].draft.site, "");
});

test("S-007 review: saveToLog returns the log as the write found it, for the count line", async () => {
  const disk = stores([mk("lap chole", "2026-12-09", "case")]);
  const { cases } = disk.open();
  const result = await saveToLog(cases, ["case"], now, "finish-later");
  assert.deepEqual(result.before, [], "the log was empty when this write ran");
  assert.equal(result.log.length, 1);
});
