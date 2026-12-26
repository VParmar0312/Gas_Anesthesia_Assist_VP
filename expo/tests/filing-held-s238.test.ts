/**
 * S-238 (D-13, ADR-001): a restore, a reset or "Restore previous" never makes a case that may be on ACGME look ready to
 * file. The filing receipts travel in both backups; a case without a sent receipt is held until a list read finds it or
 * the resident says it is not there. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { textOf } from "./helpers/source";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { canFileNow, readyToFile } from "../content/acgme/batch";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { onPageLoaded, onTabMessage, startFlow, type Flow } from "../content/acgme/filingFlow";
import { filingReminder } from "../content/acgme/filingReminder";
import { submitAllQueue } from "../content/acgme/filingRun";
import {
  applyFilingEvents,
  isFilingStates,
  isHeld,
  moreAdvanced,
  nextFiling,
  type FilingEvent,
  type FilingState,
} from "../content/acgme/filingStatus";
import { emptyLearned } from "../content/acgme/learnedSite";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { isTrash, type Trashed } from "../content/acgme/trash";
import { displayStatus, logCases } from "../content/caseNow";
import { deriveRequirements } from "../content/cases";
import { isGasCases, newCase, type GasCase } from "../content/caseWorkspace";
import { finishedNote, heldLabelLine, relabel } from "../content/logFlow";
import { notFiled } from "../content/weeklyReview";
import { readBackup, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { caseSubtitle, statusWord } from "../features/case/caseStatus";
import { heldCard, heldCases, loggedCard, openTarget, readyCases, toFinishCases } from "../features/log/logListsModel";
import { wrapUpSaid } from "../features/log/wrapUpModel";
import { recordTap } from "../services/filingAttempt";
import { previousFilings, receiveFilings, resetFilings, backupWithFilings, type FilingStores } from "../services/filingRestore";
import { Store } from "../services/store";
import { casesOver } from "../services/caseChange";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, finishLogged, saveToLog } from "../services/workspaceLog";

type States = Record<string, FilingState>;
const flat = (rel: string) => textOf(rel).replace(/\s+/g, " ");
const now = new Date("2026-12-22T12:00:00Z");
const today = "2026-12-22";
const noReviews = new Map<string, string>();
const ids = ["G-7K3Q9", "G-7K3Q8", "G-7K3Q7"];
const row = (caseId: string, date = "2026-12-01"): AcgmeCase => ({
  kind: "procedure",
  caseId,
  date,
  yearInProgram: 2,
  ageBand: "12 to <65 years",
  site: "Main OR",
  attending: "Attending A",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
});
const rows = ids.map((id, i) => row(id, `2026-12-0${i + 1}`));
const page = (c: AcgmeCase, logged = true): GasCase => ({
  ...newCase(`case-${c.caseId}`, c, "manual", "synthetic", now),
  ...(logged ? { loggedAt: now.toISOString() } : {}),
});
const filed = (n: string, status: "filed" | "changed" = "filed"): FilingState => ({
  status,
  acgmeCaseNumber: n,
  filedAt: "2026-12-10T10:00:00.000Z",
  mapVersion: fieldMap.version,
  fingerprint: "0a0a0a0a",
});
const submitted: FilingState = { status: "submitted", submittedAt: now.toISOString(), mapVersion: 1, fingerprint: "a" };
const held: FilingState = { status: "held", heldAt: now.toISOString(), from: "restore" };
const byWord: FilingState = { status: "byWord", saidAt: now.toISOString() };
const three: States = Object.fromEntries(ids.map((id, i) => [id, filed(`M-${i}`)]));

/** A phone: its four stores on one disk. `writes` names the keys in the order they were saved. */
async function phone(have: { log?: AcgmeCase[]; work?: GasCase[]; states?: States; trash?: Trashed[]; disk?: Map<string, string> } = {}) {
  const disk = have.disk ?? new Map<string, string>();
  const writes: string[] = [];
  const fail = { key: "" };
  const kv = {
    getItem: async (k: string) => disk.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      if (k === fail.key) throw Error("killed");
      if (!k.includes(":")) writes.push(k);
      disk.set(k, v);
    },
  };
  const put = (k: string, data: unknown) => data && disk.set(k, JSON.stringify({ version: 1, data }));
  put("log", have.log);
  put("work", have.work);
  put("filing", have.states);
  put("trash", have.trash);
  const s = {
    filing: new Store<States>(kv, "filing", {}, isFilingStates),
    log: new Store<AcgmeCase[]>(kv, "log", [], isAcgmeCases),
    workspace: new Store<GasCase[]>(kv, "work", [], isGasCases),
    trash: new Store<Trashed[]>(kv, "trash", [], isTrash),
  };
  await Promise.all(Object.values(s).map((store) => store.load()));
  const sent = (id: string) => ["submitted", "filed", "changed"].includes(states()[id]?.status);
  const states = () => s.filing.snapshot().data;
  const cases = casesOver({ pages: s.workspace, log: s.log, trash: s.trash, filing: s.filing });
  /** What app/(tabs)/today/about.tsx "Check and restore" does (its order is pinned below). */
  const restore = async (text: string) => {
    const b = readBackup(text);
    const n = await receiveFilings(s, b, now);
    if (b.kind === "acgme") await addRows(cases, b.cases, sent);
    else await addPages(cases, b.cases, sent);
    return n;
  };
  return { ...s, cases, disk, writes, fail, states, restore, rows: () => s.log.snapshot().data };
}
type Phone = Awaited<ReturnType<typeof phone>>;
const statuses = (s: States) => ids.map((id) => s[id]?.status);
/** In none of the queues: Ready to file, Submit all, File now, the badge and the reminder. */
function inNoQueue(log: AcgmeCase[], states: States) {
  assert.equal(readyToFile(log, states, noReviews, today).length, 0, "Ready to file and the badge");
  assert.equal(readyCases(log, states, noReviews).length, 0, "the Log tab's list");
  for (const c of log) assert.equal(canFileNow(c, states, noReviews, today), false, "File now");
  const other = row("G-AAAAA", "2026-12-04");
  const ready = readyToFile([...log, other], states, noReviews, today).map((c) => c.caseId);
  assert.deepEqual(submitAllQueue(other.caseId, ready), [other.caseId], "Submit all");
  assert.equal(filingReminder(log, states, noReviews, today), null, "the reminder");
}

test("S-238 close test: file 3, back up, restore on an empty phone: 3 filed, 0 ready, in both formats and either order", async () => {
  const log = withReceipts(acgmeCasesJson(rows, now), three);
  const plans = withReceipts(workspaceJson(rows.map((c) => page(c)), [], [], now), three);
  for (const files of [[log], [log, plans], [plans, log]]) {
    const p = await phone();
    for (const f of files) assert.equal(await p.restore(f), 0, "nothing to check");
    assert.equal(p.rows().length, 3);
    assert.deepEqual(statuses(p.states()), ["filed", "filed", "filed"]);
    assert.deepEqual(p.states(), three, "the receipts as they were");
    inNoQueue(p.rows(), p.states());
  }
});

test("S-238: a backup from before receipts restores every case held, in no queue; one missing receipt holds one", async () => {
  const oldLog = acgmeCasesJson(rows, now);
  const oldPlans = workspaceJson(rows.map((c) => page(c)), [], [], now);
  for (const files of [[oldLog], [oldLog, oldPlans], [oldPlans, oldLog]]) {
    const p = await phone();
    for (const f of files.slice(0, 1)) assert.equal(await p.restore(f), 3, "said as cases to check");
    for (const f of files.slice(1)) await p.restore(f);
    assert.deepEqual(statuses(p.states()), ["held", "held", "held"]);
    assert.deepEqual(p.states()[ids[0]], held);
    inNoQueue(p.rows(), p.states());
    assert.deepEqual(heldCases(p.rows(), p.states(), noReviews, today).map((c) => c.caseId), ids);
  }
  // A case the backup calls ready arrives without a receipt too.
  const p = await phone();
  const states: States = { ...three, [ids[1]]: { status: "ready" } };
  const file = withReceipts(acgmeCasesJson(rows, now), states);
  assert.deepEqual(Object.keys(JSON.parse(file).filings), [ids[0], ids[2]]);
  assert.equal(await p.restore(file), 1);
  assert.deepEqual(statuses(p.states()), ["filed", "held", "filed"]);
  inNoQueue(p.rows(), p.states());
});

test("S-238: an old backup over a phone that has the cases changes no state and no row", async () => {
  const states: States = { [ids[0]]: filed("M-0"), [ids[1]]: { status: "ready" } }; // the third has no record: ready
  for (const text of [acgmeCasesJson(rows, now), workspaceJson(rows.map((c) => page(c)), [], [], now)]) {
    const p = await phone({ log: rows, work: rows.map((c) => page(c)), states });
    const before = [p.disk.get("log"), p.disk.get("work"), p.disk.get("filing")];
    const same = p.states();
    assert.equal(await p.restore(text), 0);
    assert.equal(p.states(), same, "not even written");
    assert.ok(!p.writes.includes("filing"));
    assert.deepEqual(p.rows(), JSON.parse(before[0]!).data);
    assert.deepEqual(readyToFile(p.rows(), p.states(), noReviews, today).map((c) => c.caseId), [ids[1], ids[2]]);
  }
  // Only a receipt that says more moves a case already here; a held one never does.
  const p = await phone({ log: rows, states: { [ids[1]]: filed("M-9") } });
  await p.restore(withReceipts(acgmeCasesJson(rows, now), { [ids[0]]: filed("M-0"), [ids[1]]: submitted, [ids[2]]: held }));
  assert.deepEqual(statuses(p.states()), ["filed", "filed", undefined]);
  assert.deepEqual(p.states()[ids[1]], filed("M-9"), "the phone's own receipt");
});

test("S-238: which arriving cases are known: the log and Trash are, a page alone is not; the sample and a future plan get no state", async () => {
  const trash: Trashed[] = [{ case: rows[0], deletedAt: now.toISOString() }];
  const p = await phone({ trash, work: [page(rows[1], false)] });
  assert.equal(await p.restore(acgmeCasesJson(rows, now)), 2);
  assert.deepEqual(statuses(p.states()), [undefined, "held", "held"]);
  const sample = { ...row("G-SAMPL"), sample: true as const };
  const b = { kind: "acgme" as const, filings: {}, cases: [sample] };
  assert.equal(await receiveFilings(p, b, now), 0);
  assert.equal(p.states()["G-SAMPL"], undefined);
  const plans = [page(row("G-22222", "2027-01-05"), false), page(row("G-33333", "2027-01-05")), page(row("G-44444"), false)];
  assert.equal(await p.restore(workspaceJson(plans, [], [], now)), 1, "only the logged one is said");
  assert.equal(p.states()["G-22222"], undefined, "a plan for a later day was never filed");
  assert.equal(p.states()["G-33333"].status, "held");
  assert.equal(p.states()["G-44444"].status, "held");
});

test("S-238: a stop between the receipts and the cases never leaves a ready case, and a retry finishes", async () => {
  for (const [text, key] of [
    [acgmeCasesJson(rows, now), "log"],
    [workspaceJson(rows.map((c) => page(c)), [], [], now), "work"],
  ]) {
    const p = await phone();
    p.fail.key = key;
    await assert.rejects(p.restore(text));
    assert.deepEqual(statuses(p.states()), ["held", "held", "held"], "the states are first");
    inNoQueue(p.rows(), p.states());
    p.fail.key = "";
    assert.equal(await p.restore(text), 3, "still said");
    assert.equal(p.writes[0], "filing");
    assert.ok(p.writes.indexOf(key) > 0);
    inNoQueue(p.rows(), p.states());
  }
  // The receipts cannot be saved: no case arrives either.
  const q = await phone();
  q.fail.key = "filing";
  await assert.rejects(q.restore(acgmeCasesJson(rows, now)));
  assert.equal(q.rows().length, 0);
  // Nor while the filing record cannot be read.
  const r = await phone();
  r.disk.set("filing", "damaged");
  const broken: FilingStores = { ...r, filing: new Store<States>({ getItem: async (k) => r.disk.get(k) ?? null, setItem: async () => {} }, "filing", {}, isFilingStates) };
  await assert.rejects(receiveFilings(broken, readBackup(acgmeCasesJson(rows, now)), now), /filing status/);
  // About calls it before either write.
  const about = flat("preferences");
  const at = about.indexOf("await receiveFilings(");
  assert.ok(at > about.indexOf("await filingStore.load();"));
  assert.ok(at < about.indexOf("await addRows(") && at < about.indexOf("await addPages("));
  assert.match(about, /to check on your ACGME list before filing\./);
  assert.match(about, /logged before: restore your case log backup too\./);
  // Pages that cannot be read: a plans backup writes nothing, so no case here is held by it.
  const u = await phone();
  u.disk.set("work", "damaged");
  const blind: FilingStores = { ...u, workspace: new Store<GasCase[]>({ getItem: async (k) => u.disk.get(k) ?? null, setItem: async () => {} }, "work", [], isGasCases) };
  await assert.rejects(receiveFilings(blind, readBackup(workspaceJson([page(rows[0])], [], [], now)), now), /could not read your cases/);
  assert.deepEqual(u.states(), {});
});

test("S-238: Reset ACGME filing status, and Restore previous, leave 0 ready", async () => {
  const p = await phone({ log: rows, work: [page(row("G-55555", "2027-02-01"), false)], states: three });
  await resetFilings(p, now);
  assert.deepEqual(statuses(p.states()), ["held", "held", "held"]);
  assert.equal(p.states()["G-55555"], undefined);
  assert.equal((p.states()[ids[0]] as { from: string }).from, "reset");
  inNoQueue(p.rows(), p.states());

  // Previous: the save before a case was filed. The newer receipt stays.
  const q = await phone({ log: rows, states: { [ids[0]]: filed("M-0") } });
  await q.filing.update((s) => ({ ...s, [ids[1]]: filed("M-1"), [ids[2]]: filed("M-2") }));
  await previousFilings(q, now);
  assert.deepEqual(statuses(q.states()), ["filed", "filed", "filed"]);
  inNoQueue(q.rows(), q.states());

  // A damaged record: what the older one says was sent stays sent; the rest is held, also what it called ready.
  const d = await phone({ log: rows });
  d.disk.set("filing", "damaged");
  d.disk.set("filing:previous", JSON.stringify({ version: 1, data: { [ids[0]]: filed("M-0"), [ids[1]]: { status: "ready" } } }));
  const kv = { getItem: async (k: string) => d.disk.get(k) ?? null, setItem: async (k: string, v: string) => void d.disk.set(k, v) };
  const damaged = { ...d, filing: new Store<States>(kv, "filing", {}, isFilingStates) };
  await previousFilings(damaged, now);
  assert.deepEqual(statuses(damaged.filing.snapshot().data), ["filed", "held", "held"]);
  inNoQueue(rows, damaged.filing.snapshot().data);

  // Without the cases Gas cannot name what to hold, so it refuses rather than empty the record.
  const e = await phone({ states: three });
  e.disk.set("log", "damaged");
  const lost = { ...e, log: new Store<AcgmeCase[]>(kvOf(e.disk), "log", [], isAcgmeCases) };
  await assert.rejects(resetFilings(lost, now), /could not read all your cases/);
  assert.deepEqual(e.states(), three);
  await assert.rejects(previousFilings(await phone(), now), /No previous backup/);

  const recovery = flat("features/Recovery.tsx");
  assert.match(recovery, /Object\.is\(store, filingStore\) \? \(\) => previousFilings\(stores\) : store\.recoverPrevious/);
  assert.match(recovery, /Object\.is\(store, filingStore\) \? \(\) => resetFilings\(stores\) : store\.startFresh/);
  assert.match(recovery, /action: previous\(store\), .*action: reset\(store\)/);
});
const kvOf = (disk: Map<string, string>) => ({
  getItem: async (k: string) => disk.get(k) ?? null,
  setItem: async (k: string, v: string) => void disk.set(k, v),
});

test("S-238: after a Reset, nothing Restore previous brings back is ready: a case from the log, from Trash or a page", async () => {
  const [x, y] = [ids[1], ids[0]];
  const ready = (p: Phone) => readyToFile(p.rows(), p.states(), noReviews, today).map((c) => c.caseId);
  /** Log x, log y, file x: the log's previous copy holds x alone. */
  const start = async () => {
    const p = await phone();
    for (const id of [x, y]) await p.log.update((v) => [...v, row(id)]);
    await p.filing.update((s) => ({ ...s, [x]: filed("M-1") }));
    return p;
  };

  // (a) The log is reset first, so only its previous copy still names x.
  const a = await start();
  await a.log.startFresh();
  await resetFilings(a, now);
  await a.log.recoverPrevious();
  assert.deepEqual([a.rows().map((c) => c.caseId), a.states()[x]?.status, ready(a)], [[x], "held", []]);

  // (b) The log and the filing record are both damaged. The refusal sends the resident to the log first.
  const was = await start();
  was.disk.set("log", "damaged");
  was.disk.set("filing", "damaged");
  const b = await phone({ disk: was.disk });
  await assert.rejects(resetFilings(b, now), /Recover the cases first/);
  await b.log.startFresh();
  await resetFilings(b, now);
  await b.log.recoverPrevious();
  assert.deepEqual([b.rows().map((c) => c.caseId), b.states()[x]?.status, ready(b)], [[x], "held", []]);

  // (c) x is deleted and Trash emptied; it comes back from the log's previous copy, or from Trash's.
  for (const from of ["log", "trash"] as const) {
    const c = await start();
    await deleteLogged(c.cases, c.rows().find((r) => r.caseId === x)!, now);
    await c.trash.update(() => []);
    await resetFilings(c, now);
    await c[from].recoverPrevious();
    if (from === "trash") await restoreLogged(c.cases, c.trash.snapshot().data[0], now);
    assert.ok(c.rows().some((r) => r.caseId === x), from);
    assert.deepEqual([c.states()[x]?.status, ready(c)], ["held", []], from);
  }

  // A page that only the previous copy of the cases holds, with the record damaged; the sample gets no state.
  const sample = { ...row("G-SAMPL"), sample: true as const };
  const d = await phone({ work: [page(rows[1], false), page(sample, false)] });
  await d.workspace.update(() => []);
  d.disk.set("filing", "damaged");
  const e = await phone({ disk: d.disk });
  await resetFilings(e, now);
  assert.deepEqual(Object.keys(e.states()), [x]);

  // x is named only by Trash's previous copy, or only by the filing record.
  const t = await phone({ trash: [{ case: rows[1], deletedAt: now.toISOString() }] });
  await t.trash.update(() => []);
  for (const p of [t, await phone({ states: { [x]: filed("M-1") } })]) {
    await resetFilings(p, now);
    assert.equal(p.states()[x]?.status, "held");
  }

  // The older record called x ready and the newer one, which said it was filed, is damaged: held, though no store has x.
  const f = await phone({ states: { [x]: { status: "ready" } } });
  await f.filing.update((s) => ({ ...s, [x]: filed("M-1") }));
  f.disk.set("filing", "damaged");
  const g = await phone({ disk: f.disk });
  await previousFilings(g, now);
  assert.equal(g.states()[x].status, "held");
  g.disk.set("filing:previous", "damaged");
  await assert.rejects(previousFilings(g, now), /Backup is invalid/);
});

test("S-238: the page's history never says a held case is ready to file", async () => {
  // As Log case does it, and as the finish of a log that was cut off does it.
  for (const log of [undefined, [rows[0]]]) {
    const s = await phone({ work: [page(rows[0], false)], log, states: { [ids[0]]: held } });
    if (log) await finishLogged(s.cases, now);
    else await saveToLog(s.cases, [`case-${ids[0]}`], now, "ready");
    const done = s.workspace.snapshot().data[0];
    assert.equal(displayStatus(done, "held"), "held");
    assert.equal(done.history.at(-1)!.added, "logged");
  }
  const p = page(rows[0], false);
  const owing = { ...p, draft: { ...rows[0], attending: "" } };
  assert.match(logCases([owing], [], [p.id], now).cases[0].history.at(-1)!.added!, /^logged; still owed: .*attending/i);
});

test("S-238: every state and event; a held case leaves only by a list read or its own Not on ACGME", () => {
  const all: Record<FilingState["status"], FilingState> = {
    draft: { status: "draft" },
    ready: { status: "ready" },
    held,
    byWord,
    submitted,
    filed: filed("M-1"),
    changed: filed("M-1", "changed"),
  };
  const events: Record<string, FilingEvent> = {
    savedSame: { type: "saved", complete: true, fingerprint: "0a0a0a0a" },
    savedOther: { type: "saved", complete: true, fingerprint: "b" },
    savedOwing: { type: "saved", complete: false, fingerprint: "b" },
    submitted: { type: "submitted", at: "t", mapVersion: 1, fingerprint: "a" },
    found: { type: "listRead", at: "t", found: "M-7", mapVersion: 3 },
    notFound: { type: "listRead", at: "t", found: null, mapVersion: 3 },
    notOnAcgme: { type: "saidNotOnAcgme", complete: true },
    notOnAcgmeOwing: { type: "saidNotOnAcgme", complete: false },
  };
  const names = Object.keys(events);
  const table: Record<FilingState["status"], string> = {
    //        savedSame savedOther savedOwing submitted found notFound notOnAcgme notOnAcgmeOwing
    draft: "ready ready draft draft draft draft draft draft",
    ready: "ready ready draft submitted ready ready ready ready",
    held: "held held held held filed held ready draft",
    byWord: "byWord byWord byWord byWord byWord byWord ready draft",
    submitted: "submitted submitted submitted submitted filed submitted submitted submitted",
    filed: "filed changed changed filed filed filed filed filed",
    changed: "filed changed changed changed changed changed changed changed",
  };
  for (const [from, state] of Object.entries(all))
    assert.deepEqual(
      names.map((n) => nextFiling(state, events[n]).status),
      table[from as FilingState["status"]].split(" "),
      from,
    );
  // Found: as a case imported from the list, whose values on ACGME Gas cannot know.
  assert.deepEqual(nextFiling(held, events.found), {
    status: "filed",
    acgmeCaseNumber: "M-7",
    filedAt: "t",
    mapVersion: 3,
    fingerprint: "imported",
  });
  assert.equal(applyFilingEvents(held, [events.submitted]), held);
});

test("S-238: of two records the one that says more about ACGME is kept; a tie is the phone's own object", () => {
  const order: FilingState[][] = [[{ status: "draft" }, { status: "ready" }], [held], [byWord], [submitted], [filed("1")], [filed("1", "changed")]];
  order.forEach((mine, i) =>
    order.forEach((theirs, j) => {
      for (const a of mine)
        for (const x of theirs) {
          const b = { ...x };
          assert.equal(moreAdvanced(a, b), j > i ? b : a, `${a.status} and ${b.status}`);
        }
    }),
  );
  assert.equal(moreAdvanced(undefined, held), held);
});

test("S-238: the stored record takes the new states whole and refuses half of one", () => {
  assert.ok(isFilingStates({ a: held, b: { ...held, from: "reset" }, c: byWord, d: { ...filed("1"), submittedAt: "t" } }));
  for (const bad of [
    { status: "held", heldAt: "t" },
    { status: "held", heldAt: 1, from: "reset" },
    { status: "held", heldAt: "t", from: "import" },
    { status: "byWord" },
    { ...filed("1"), submittedAt: 1 },
  ])
    assert.equal(isFilingStates({ a: bad }), false, JSON.stringify(bad));
});

test("S-238: receipts in the backups: only for cases in the file, none for ready ones; version 2; a damaged one refuses the file", async () => {
  const log = acgmeCasesJson(rows, now);
  assert.equal(withReceipts(log, { [ids[0]]: { status: "ready" }, "G-ZZZZZ": filed("9") }), log, "nothing to add: the file as before");
  const v2 = JSON.parse(withReceipts(log, { ...three, "G-ZZZZZ": filed("9") }));
  assert.equal(v2.version, 2);
  assert.deepEqual(v2.filings, three);
  assert.deepEqual(v2.cases, JSON.parse(log).cases);
  assert.deepEqual(readBackup(log).filings, {});
  for (const text of [withReceipts(log, three), withReceipts(workspaceJson(rows.map((c) => page(c)), [], [], now), three)]) {
    assert.deepEqual(readBackup(text).filings, three);
    const bad = JSON.parse(text);
    bad.filings[ids[0]].acgmeCaseNumber = 5;
    assert.throws(() => readBackup(JSON.stringify(bad)), /^Error: The filing status in this backup is damaged\.$/);
    assert.throws(() => readBackup(JSON.stringify({ ...bad, version: 3 })), /Unsupported backup/);
  }
  // The filing record cannot be read: the backup is still made, and says what it lacks.
  const p = await phone({ log: rows, states: three });
  assert.deepEqual(await backupWithFilings(p.filing, log), { json: withReceipts(log, three), left: "" });
  const broken = new Store<States>({ getItem: async () => "damaged", setItem: async () => {} }, "filing", {}, isFilingStates);
  const made = await backupWithFilings(broken, log);
  assert.equal(made.json, log);
  assert.match(made.left, /filing status could not be read, so it is not in this backup/);
  // S-097 (table procedure, program §4.4): the case log and plans parts of the full backup are made in one place.
  for (const [f, n] of [["services/backup.ts", 2], ["preferences", 1]] as const)
    assert.equal(flat(f).match(/await backupWithFilings\( filingStore, (acgmeCasesJson|workspaceJson)\(/g)?.length, n, f);
  for (const f of ["features/ExportCases.tsx", "features/LogNotices.tsx", "features/log/BackupNudge.tsx", "preferences"])
    assert.match(flat(f), /\bleft\b.*\bleft\b/, `${f} says it`);
});

const ctx = (c = rows[0]) => ({ map: fieldMap, c, intended: intendedValues(c), learned: { ...emptyLearned, listPath: "/list" }, now });
const list = (over: object = {}, cells: Record<string, string> | null = null) => {
  const { caseIdColumn, dateColumn, caseNumberColumn } = fieldMap.list;
  const cell = { [caseIdColumn]: ids[0], ...(dateColumn ? { [dateColumn]: "12/01/2026" } : {}), [caseNumberColumn]: "M-7", ...cells };
  // With no cells: a page that shows another case.
  const shown = cells ? cell : { ...cell, [caseIdColumn]: "G-ZZZZZ" };
  return JSON.stringify({ type: "list", mapVersion: fieldMap.version, tableFound: true, incomplete: false, rows: [{ caseNumber: "M-7", cells: shown }], ...over });
};

test("S-238: the filing screen only looks for a held case: no form, no fill, and the held flow survives each note", () => {
  for (const s of [held, byWord]) assert.deepEqual(startFlow(s), { step: "submitted", held: true });
  assert.deepEqual(onPageLoaded(ctx(), startFlow(held), "https://apps.acgme.org/entry").effects, [], "nothing on the form");
  let flow: Flow = startFlow(held);
  for (const message of [
    JSON.stringify({ type: "refused", reason: "path" }),
    list({ incomplete: true }),
    list({ tableFound: false }),
    list(),
  ]) {
    const r = onTabMessage(ctx(), flow, message);
    assert.equal(r.flow.step, "submitted");
    assert.equal(r.flow.held, true, message);
    assert.doesNotMatch(r.flow.note ?? "", /submi/i, "it may never have been submitted");
    flow = r.flow;
  }
  assert.equal(flow.note, `${ids[0]} is not on this page of your list. If it is on no page, tap Not on ACGME.`);
  const found = onTabMessage(ctx(), flow, list({}, {}));
  assert.equal(found.flow.step, "filed", String(found.flow.note));
  const events = found.effects.flatMap((e) => (e.type === "filing" ? [e.event] : []));
  assert.equal(applyFilingEvents(held, events).status, "filed");
  // The list shows this label with another date: "Not on ACGME" is not offered, also after a page without it.
  const other = onTabMessage(ctx(), flow, list({}, { [fieldMap.list.dateColumn!]: "11/02/2026" })).flow;
  assert.equal(other.step, "submitted");
  assert.equal(other.seen, true);
  assert.match(other.note!, /^Your list shows G-7K3Q9, but/);
  for (const next of [list(), list({ tableFound: false }), JSON.stringify({ type: "refused", reason: "path" })]) {
    const r = onTabMessage(ctx(), other, next).flow;
    assert.equal(r.seen, true, next);
    assert.doesNotMatch(r.note!, /tap Not on ACGME|submi/i);
  }
  // A submitted case keeps its own words.
  assert.match(onTabMessage(ctx(), startFlow(submitted), list()).flow.note!, /not on this list yet/);

  const src = flat("app/file/[id].tsx");
  assert.match(src, /next\.step === "filed" && !flow\.held\) setJustFiled\(true\);/, "no next case opens by itself");
  assert.match(src, /\{flow\.step === "submitted" && \(native \|\| flow\.held\) \? \(/, "the way out is there without the iPhone app too");
  assert.match(src, /\{flow\.held && !flow\.seen \? <AsyncButton title="Not on ACGME" busyTitle="Not on ACGME" subtle action=\{notOnAcgme\} \/> : null\}/);
  assert.match(src, /complete && !!reviews && !needsReview\(c, reviews\) \? "Not on ACGME moves it to Ready to file\." : "With Not on ACGME it stays under To finish\."/);
  // One tap only once Gas has read a page of the list without the case; before that, a slip is asked about first.
  assert.equal(startFlow(held).missed, undefined);
  assert.equal(flow.missed, true);
  assert.equal(other.missed, true, "the page read before it");
  for (const message of [list({ incomplete: true }), list({ tableFound: false }), list({ rows: [] }), JSON.stringify({ type: "refused", reason: "path" })])
    assert.equal(onTabMessage(ctx(), startFlow(held), message).flow.missed, undefined, message);
  assert.match(src, /const notOnAcgme = async \(\) => \{ if \(!flow\.missed && !\(await ask\(NOT_ON_LIST\)\)\) return; await filingStore\.update/);
  assert.match(src, /nextFiling\(s\[c\.caseId\] \?\? state, \{ type: "saidNotOnAcgme", complete \}\), \}\)\); router\.replace\("\/log"\);/);
  assert.match(src, /stallSignal\(filingRun, c\.caseId, flow\.held \? "held" : "alreadyFiled"\)/);
});

test("S-238: a tap on Submit for a held case sends nothing", async () => {
  const p = await phone({ log: rows, states: { [ids[0]]: held } });
  let sent = 0;
  const card = { ready: true, mapVersion: 1, reviewed: [], rows: [{ id: "caseDate", onPage: "2026-12-01" }, { id: "caseId", onPage: ids[0] }] };
  await recordTap(p.filing, ids[0], card as never, now, () => true, () => void sent++);
  assert.equal(sent, 0);
  assert.equal(p.states()[ids[0]].status, "held");
});

test("S-238: a held case says the same thing in every list, and never ready to file", () => {
  const states: States = Object.fromEntries(ids.map((id) => [id, held]));
  const line = "Check your ACGME list first";
  assert.deepEqual(heldCases([rows[2], rows[0]], states, noReviews, today).map((c) => c.caseId), [ids[0], ids[2]], "oldest first");
  assert.deepEqual(heldCases(rows, states, new Map([[ids[0], "p"]]), "2026-12-02").map((c) => c.caseId), [ids[1]], "not one to confirm first, nor one dated later");
  const owing = { ...rows[0], attending: "" };
  assert.equal(heldCases([owing, { ...rows[1], sample: true }], states, noReviews, today).length, 0);
  assert.equal(toFinishCases([owing], [], states).length, 1, "it stays in To finish");
  const card = heldCard(rows[0], today);
  assert.equal(card.next, "check your ACGME list");
  assert.equal(card.facts.at(-1), "G\u2060-\u20607K3Q9");
  assert.equal(loggedCard(rows[0], "held", false, true, "2026-11-30").next, "can be filed from Tue 1 Dec");
  assert.deepEqual(openTarget(rows[0], { status: "held" }, true, true), { to: "file" });

  const c: GasCase = page(rows[0]);
  assert.equal(displayStatus(c, "held"), "held");
  assert.equal(displayStatus({ ...c, draft: owing }, "held"), "done");
  assert.equal(statusWord(c, "held", today), line);
  assert.equal(caseSubtitle(c, "held"), `Tue 1 Dec · ${line} · Attending A`);
  assert.equal(caseSubtitle(c, "held", false), "Tue 1 Dec · Logged · Attending A", "a student has no filing words");

  assert.deepEqual(notFiled(rows, states, noReviews, today), { total: 3, ready: 0, submitted: 0, incomplete: 0, waiting: 0, toCheck: 3 });
  assert.ok(!("toCheck" in notFiled(rows, {}, noReviews, today)));
  assert.equal(finishedNote(ids[0], "Attending A", line), `Finished ${ids[0]}: Attending A. ${line}.`);
  assert.equal(wrapUpSaid(2, 0, 2), "Logged 2. Check them on your ACGME list first.");
  assert.equal(wrapUpSaid(3, 0, 1), "Logged 3. File them from Ready to file. Check 1 on your ACGME list first.");

  const logTab = flat("features/CaseList.tsx");
  assert.match(logTab, /const held = acgme && available \? heldCases\(cases\.data, filing\.data, reviews\) : \[\];/);
  assert.ok(logTab.indexOf("<HeldList") > logTab.indexOf("<WaitingList") && logTab.indexOf("<HeldList") < logTab.indexOf("<ReadyList"));
  assert.match(flat("features/log/LogLists.tsx"), /cases=\{all \|\| !more \? held : held\.slice\(0, READY_SHOWN\)\}/);
  // C1.4 (T-C1.4), table procedure: the Txt here was written `size=\{15\}`; the 15 pt line is the body role now (16/23).
  assert.match(flat("features/case/FinishCase.tsx"), /: held && !waiting \? `In your case log\. \$\{CHECK_LIST\}\.` : "";.*\{c\.loggedAt \? \( checkFirst \? <Txt muted role="body">\{checkFirst\}<\/Txt> :/);
  assert.match(flat("app/weekly-review.tsx"), /<CountRow label=\{CHECK_LIST\} n=\{r\.notFiled\.toCheck\} \/>/);
});

test("S-238: a held case whose label is not a Gas label is looked for before it gets a new one", async () => {
  // Why: the state is kept by label, so a new label leaves the hold behind and the case reads as ready.
  const old = row("case7");
  const p = await phone();
  await p.restore(acgmeCasesJson([old], now));
  await p.restore(workspaceJson([page(old)], [], [], now));
  assert.equal(p.states().case7.status, "held");
  const c = p.workspace.snapshot().data[0];
  const renamed = relabel(c, ["case7"], now).draft;
  assert.equal(readyToFile([renamed], p.states(), noReviews, today).length, 1);
  // So the log sheet offers the list check in its place, and nothing at all while the filing record loads.
  const flow = flat("features/LogFlow.tsx");
  assert.match(flow, /&& known && !isHeld\(\{ status: filingStatus \}\) \? \(\) => void save\(/);
  assert.match(flow, /const checkList = acgme && c\.loggedAt && \(filings\.error \|\| isHeld\(\{ status: filingStatus \}\)\) \? \(\) => \{ onClose\(\); router\.push\(`\/file\/\$\{encodeURIComponent\(caseId\)\}`\); \}/);
  const step = "make a new Gas label (G- and five characters).";
  assert.equal(heldLabelLine(c), `In your case log. Check your ACGME list first, then ${step}`);
  const owing = { ...c, draft: { ...c.draft, site: "" } };
  assert.equal(heldLabelLine(owing), `In your case log; site still owed. Check your ACGME list first, then ${step}`);
  assert.equal(heldLabelLine({ ...owing, loggedAt: undefined }), `When you log it, Gas will ask for: site. Log it and check your ACGME list before you ${step}`);
  assert.match(flat("features/case/FinishCase.tsx"), /acgme && !sample && mayBeSent && labelFault\(c\) \? heldLabelLine\(c\) :/);
  // The answer frees the label.
  await p.filing.update((s) => ({ ...s, case7: nextFiling(s.case7, { type: "saidNotOnAcgme", complete: false }) }));
  assert.equal(isHeld(p.states().case7), false);
});

test("S-238 (D-88): the counts are the same with the cases filed, held or without a record", async () => {
  const counts = deriveRequirements([], rows);
  const p = await phone();
  await p.restore(acgmeCasesJson(rows, now));
  assert.ok(ids.every((id) => isHeld(p.states()[id])));
  assert.deepEqual(deriveRequirements([], p.rows()), counts);
  await resetFilings(p, now);
  assert.deepEqual(deriveRequirements([], p.rows()), counts);
});
