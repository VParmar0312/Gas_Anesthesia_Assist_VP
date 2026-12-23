/**
 * S-487, S-488, S-489: a deleted case, a backup, the older log and Restore in Recovery. However they follow each other, a
 * case is in the log or in Trash, never in both and never twice, and its page says which. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { batchKeep } from "../features/log/logBatch";
import * as olderLogModel from "../features/log/olderLogModel";
import { statusWord } from "../features/case/caseStatus";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesJson } from "../content/acgme/exportCases";
import { fieldMap } from "../content/acgme/fieldmap";
import { type FlowContext, onTabMessage, startFlow } from "../content/acgme/filingFlow";
import { type FilingState, isBroughtAgain, isSent } from "../content/acgme/filingStatus";
import { heldAgain } from "../content/acgme/migrate";
import { LIVE_AGAIN, purgeTrash } from "../content/acgme/trash";
import type { GasCase } from "../content/caseWorkspace";
import { scene } from "../content/devScenes";
import { relabel, removedFromLog } from "../content/logFlow";
import { previousKey, recordKey, recordNumber } from "../content/storedCase";
import { readBackup, withReceipts, workspaceJson } from "../content/workspaceBackup";
import { receiveFilings, resetFilings } from "../services/filingRestore";
import { deleteCase, deleteLogged, restoreLogged } from "../services/logTrash";
import { addPages, addRows, editCaseFields, saveToLog } from "../services/workspaceLog";
import { byWord, filed, launch, later, NOW, oldPhone, oldTexts, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, press, screen } from "./helpers/screen";

const A = "G-AAAA2";
/** As `maybeSent` in services/data.ts: the label of a case that could not be read counts as sent. */
const sentOn = (a: Launch) => (id: string) => isSent(a.lists().filing[id]) || a.records.hides(id);
/** The two backups, as Export makes them. */
const backups = (a: Launch) => {
  const l = a.lists();
  return { log: withReceipts(acgmeCasesJson(l.log, NOW), l.filing), plans: withReceipts(workspaceJson(l.pages, [], [], NOW), l.filing) };
};
/** "Check and restore" on the Data page. */
async function restore(a: Launch, text: string) {
  const b = readBackup(text);
  await receiveFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, b, later(3));
  return b.kind === "acgme" ? addRows(a.cases, b.cases, sentOn(a)) : addPages(a.cases, b.cases, sentOn(a));
}
const where = (a: Launch) => {
  const l = a.lists();
  return { log: l.log.map((c) => c.caseId), trash: l.trash.map((t) => t.case.caseId), pages: l.pages.map((c) => c.id) };
};
const word = (a: Launch, c = a.lists().pages[0]) => statusWord(c, a.lists().filing[c.draft.caseId]?.status, "2026-12-30");
const withSite = (site: string) => (v: AcgmeCase[]) => v.map((c) => ({ ...c, site }));
const phone = (lists: Parameters<typeof oldPhone>[0]) => oldPhone({ pages: [], log: [], trash: [], filing: {}, ...lists }).then((d) => launch(d));
/** The next launch, with the record `n` damaged. */
const damaged = (a: Launch, n = 1) => {
  a.disk.files.set(recordKey(n), "{");
  return launch(a.disk);
};
const ORDERS = [["plans", "log"], ["log", "plans"]] as const;

test("S-487: a deleted case comes back from its backups as Removed from log, in both orders, also once Trash is empty", async () => {
  for (const logged of [true, false])
    for (const order of ORDERS) {
      const a = await phone({ pages: [page("p1", A, logged)], log: logged ? [row(A)] : [] });
      const old = oldTexts(a.disk);
      const files = backups(a);
      if (!logged) await saveToLog(a.cases, ["p1"], later(1), "finish-later");
      await deleteCase(a.cases, "p1", later(1), sentOn(a));
      const name = `${order} ${logged ? "logged" : "planned"} in the backup`;
      for (const f of order) await restore(a, files[f]);
      assert.deepEqual(where(a), { log: [], trash: [A], pages: ["p1"] }, name);
      assert.ok(removedFromLog(a.lists().pages[0]), name);
      assert.equal(word(a), "Removed from log", name);
      const once = same(a.lists());
      for (const f of order) assert.equal((await restore(a, files[f])).added, 0, name);
      assert.equal(same(a.lists()), once, "a second run adds nothing");
      assert.equal(oldTexts(a.disk), old, "the old stores stay as they were");

      // Restore from Trash.
      const b = await launch(a.disk.clone());
      await restoreLogged(b.cases, b.lists().trash[0], later(4), sentOn(b));
      assert.deepEqual(where(b), { log: [A], trash: [], pages: ["p1"] }, name);
      assert.ok(b.lists().pages[0].loggedAt, name);
      // Log case.
      const c = await launch(a.disk.clone());
      assert.equal((await saveToLog(c.cases, ["p1"], later(4), "finish-later")).logged, 1, name);
      assert.deepEqual(where(c), { log: [A], trash: [], pages: ["p1"] }, name);
      // Trash is emptied after 30 days: Log case is still there, and so is the log backup, which logs the page too.
      await a.trash.update((v) => purgeTrash(v, later(40)));
      const d = await launch(a.disk, later(40));
      assert.deepEqual([where(d).trash, word(d)], [[], "Removed from log"], name);
      assert.ok(!batchKeep(d.lists().pages[0]), "Log all leaves it out");
      const e = await launch(d.disk.clone(), later(40));
      assert.equal((await saveToLog(d.cases, ["p1"], later(40), "finish-later")).logged, 1, name);
      if (!logged) continue;
      await restore(e, files.log);
      assert.deepEqual([where(e).log, !!e.lists().pages[0].loggedAt], [[A], true], name);
    }
});

test("S-487: Restore from Trash also takes the page an older backup brought back with other values", async () => {
  const a = await phone({ pages: [page("p1", A)], log: [row(A)] });
  const { plans } = backups(a);
  // The page and its row are corrected after the backup, the row alone keeps a cleared list, then the case is deleted.
  await editCaseFields(a.cases, "p1", (c) => ({ ...c, draft: { ...c.draft, asa: 4, airwayTechniques: ["Mask"] } as AcgmeCase }), ["asa"]);
  await deleteCase(a.cases, "p1", later(1), sentOn(a));
  await restore(a, plans);
  await restoreLogged(a.cases, a.lists().trash[0], later(4), sentOn(a));
  const [r] = a.lists().log;
  const [p] = a.lists().pages;
  assert.deepEqual([(r as { asa: number }).asa, (p.draft as { asa: number }).asa, !!p.loggedAt], [4, 4, true]);
  // Deleted while it had no page: the entry has no logged time, and the page is still marked logged.
  const b = await phone({ log: [row(A)] });
  await deleteLogged(b.cases, b.lists().log[0], later(1));
  await restore(b, plans);
  assert.equal(word(b), "Removed from log");
  await restoreLogged(b.cases, b.lists().trash[0], later(4), sentOn(b));
  assert.ok(b.lists().pages[0].loggedAt);
  // A page edited after it came back is still not replaced by Restore.
  const c = await phone({ pages: [page("p1", A)], log: [row(A)] });
  await deleteCase(c.cases, "p1", later(1), sentOn(c));
  await restore(c, plans);
  await editCaseFields(c.cases, "p1", (x) => ({ ...x, draft: { ...x.draft, asa: 5 } as AcgmeCase, updatedAt: later(3).toISOString() }), ["asa"]);
  await assert.rejects(restoreLogged(c.cases, c.lists().trash[0], later(4), sentOn(c)), /changed after it was deleted/);
});

test("S-487 (D-13): a page that was sent or filed keeps what it says", async () => {
  for (const state of [submitted, filed()])
    for (const order of ORDERS) {
      const a = await phone({ pages: [page("p1", A)], log: [row(A)], filing: { [A]: state } });
      const files = backups(a);
      const was = word(a);
      await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
      await a.pages.update(() => []);
      for (const f of order) await restore(a, files[f]);
      assert.deepEqual([where(a).trash, !!a.lists().pages[0].loggedAt, word(a)], [[A], true, was], state.status);
      assert.deepEqual(a.lists().filing[A], state);
    }
  const a = await phone({ pages: [], trash: [{ case: row(A), deletedAt: later(1).toISOString() }] });
  const done = { ...page("p1", A), filedAt: NOW.toISOString() } as GasCase;
  await addPages(a.cases, [done]);
  assert.ok(a.lists().pages[0].loggedAt && !removedFromLog(a.lists().pages[0]));
});

test("S-487 (D-13): a case sent under a later Gas label is not offered under the label its backup had", async () => {
  const a = await phone({ pages: [page("p1", A)], log: [row(A)] });
  const { plans } = backups(a);
  await editCaseFields(a.cases, "p1", (c) => relabel(c, [A], later(1)), ["caseId"]);
  const label = where(a).log[0];
  assert.notEqual(label, A);
  await a.filing.update((v) => ({ ...v, [label]: submitted }));
  await deleteLogged(a.cases, a.lists().log[0], later(2), sentOn(a));
  await a.pages.update(() => []);
  await restore(a, plans);
  const [p] = a.lists().pages;
  assert.deepEqual([p.draft.caseId, !!p.loggedAt], [label, true]);
});

/** The older log of an App Store phone (8 cases), all brought in through the Log tab's own offer. */
async function olderPhone(t: Parameters<typeof appStores>[0]) {
  const [key, text] = Object.entries(scene("v1", "2026-12-23"))[0];
  const disk = new Disk();
  disk.manifest[key] = null;
  disk.files.set(key, text);
  const open = async () => {
    const { data } = appStores(t, disk);
    await Promise.all([data.caseStore.load(), data.caseRecords.load(), data.preferencesStore.load(), data.filingStore.load()]);
    const banner = () => nodes(screen("features/log/OlderLog.tsx", data, { "features/log/olderLogModel": olderLogModel }).draw("OlderLog", { place: "banner" }));
    const offer = () => banner().map((n) => n.props.title).find((x) => /older case/.test(x ?? "")) as string | undefined;
    const bring = async () => {
      const title = offer();
      if (title) await press(banner(), title);
      await data.caseRecords.change((lists) => ({ next: lists, result: undefined }));
    };
    const log = () => data.acgmeCaseStore.snapshot().data;
    return { data, offer, bring, log, key, was: text };
  };
  const first = await open();
  assert.equal(first.offer(), "Bring 8 older cases in");
  await first.bring();
  assert.equal(first.log().length, 8);
  return { disk, open, ...first };
}

test("S-488 (D-13): the case brought in again: a list with its old label does not make it one tap from ready, and the date is what to look for", async (t) => {
  const { data, bring, log } = await olderPhone(t);
  const [gone] = log();
  await data.filingStore.update((v) => ({ ...v, [gone.caseId]: submitted }));
  await deleteLogged(data.caseRecords, gone, new Date(), data.maybeSent);
  await data.trashStore.update(() => []);
  await bring();
  const again = log().find((c) => c.legacyId === gone.legacyId)!;
  assert.notEqual(again.caseId, gone.caseId);
  const state = data.filingStore.snapshot().data[again.caseId];
  assert.ok(isBroughtAgain(state));
  const ctx = { c: again, map: fieldMap, now: NOW, base: { hosts: ["mock.test"], entryPaths: ["/entry"], listPaths: ["/list"] }, learned: {} } as unknown as FlowContext;
  const list = { type: "list", mapVersion: fieldMap.version, tableFound: true, rows: [{ caseNumber: "M-7", cells: { [fieldMap.list.caseIdColumn]: gone.caseId, [fieldMap.list.dateColumn ?? "Date"]: gone.date } }] };
  const { flow } = onTabMessage(ctx, startFlow(state), JSON.stringify(list));
  assert.deepEqual([flow.step, flow.held, flow.again, flow.missed], ["submitted", true, true, undefined], "Not on ACGME still asks");
  assert.match(flow.note!, /Look for its date and procedure on every page/);
});

test("S-488 (D-13): with a copy pasted back from Gas's CSV, its day corrected, the older case of that month is held and no other; a held page holds none", () => {
  const older = ["2026-03-01", "2026-09-02"].map((date, i) => row(`G-NEW0${i}`, date, { legacyId: `old-${i}` } as Partial<AcgmeCase>));
  const lists = { log: [row(A, "2026-03-14")], trash: [], pages: [], filing: { [A]: submitted } };
  assert.deepEqual(Object.keys(heldAgain(older, lists, NOW)), ["G-NEW00"]);
  assert.deepEqual(heldAgain(older, { ...lists, filing: {} }, NOW), {});
  const held = { status: "held", heldAt: NOW.toISOString(), from: "restore" } as const;
  assert.deepEqual(heldAgain(older, { ...lists, log: [], pages: [page("p1", A, false)], filing: { [A]: held } }, NOW), {});
  assert.deepEqual(heldAgain(older, { ...lists, log: [], filing: { [A]: { ...held, from: "waiting" } } }, NOW), {}, "it was on the board");
  assert.equal(Object.keys(heldAgain(older, { ...lists, log: [], filing: { [A]: held } }, NOW)).length, 2);
});

test("S-488 (D-13): a backup that has the older case under another label adds no second row, and holds the one here", async () => {
  const older = (label: string) => row(label, "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>);
  const B = "G-BBBB2";
  for (const [there, want] of [[submitted, "held"], [filed(), "held"], [undefined, "held"]] as const) {
    const file = withReceipts(acgmeCasesJson([older(B)], NOW), there ? { [B]: there } : {});
    const a = await phone({ log: [older(A)] });
    assert.deepEqual(await restore(a, file), { added: 0, kept: 1, inTrash: 0 });
    assert.deepEqual([where(a).log, a.lists().filing[A]?.status], [[A], want]);
    const sent = await phone({ log: [older(A)], filing: { [A]: filed() } });
    await restore(sent, file);
    assert.deepEqual([where(sent).log, sent.lists().filing[A]], [[A], filed()], "a filed one stays filed");
    const bin = await phone({ trash: [{ case: older(A), deletedAt: NOW.toISOString() }] });
    const onAcgme = there ? 1 : 0;
    assert.deepEqual(await restore(bin, file), { added: onAcgme, kept: 0, inTrash: 1 - onAcgme });
    assert.deepEqual(where(bin).log, there ? [B] : [], "a sent one comes in from the file");
    assert.equal(bin.lists().filing[A]?.status, "held", "the copy in Trash is held");
  }
});

test("S-488: a finished copy from a backup takes the place of one only brought in here, and its hold", async () => {
  const older = (label: string, more = {}) => row(label, "2026-12-01", { legacyId: "old-1", ...more } as Partial<AcgmeCase>);
  const B = "G-BBBB2", stub = older(A, { site: "", attending: "", reconcile: ["Site", "Attending"] });
  const again: FilingState = { status: "held", heldAt: NOW.toISOString(), from: "older" };
  const file = withReceipts(acgmeCasesJson([older(B)], NOW), { [B]: filed() });
  for (const mine of [undefined, again]) {
    const a = await phone({ log: [stub], filing: mine ? { [A]: mine } : {} });
    assert.deepEqual(await restore(a, file), { added: 1, kept: 0, inTrash: 0 });
    assert.deepEqual([where(a).log, a.lists().filing], [[B], { [B]: filed() }]);
    assert.deepEqual(await restore(a, file), { added: 0, kept: 1, inTrash: 0 }, "and again: nothing new");
  }
  const held = await phone({ log: [stub], filing: { [A]: again } });
  await restore(held, acgmeCasesJson([older(B)], NOW));
  assert.deepEqual([where(held).log, held.lists().filing[B]?.status], [[B], "held"]);
  // A file with both labels: one row, the sent one, and nothing of the other left to file.
  for (const rows of [[older(A), older(B)], [older(B), older(A)], [stub, older(B)]]) {
    const both = await phone({ log: [stub], filing: { [A]: again } });
    await restore(both, withReceipts(acgmeCasesJson(rows, NOW), { [B]: filed() }));
    assert.deepEqual([where(both).log, both.lists().filing[B]?.status], [[B], "filed"]);
  }
  // One answered here stays: the copy in the file may be the older of the two.
  const done = await phone({ log: [older(A)] });
  await restore(done, file);
  assert.deepEqual([where(done).log, done.lists().filing[A]?.status], [[A], "held"]);
});

test("S-488: the answer Not on ACGME stays when a backup from before it is restored on the same phone", async () => {
  const again: FilingState = { status: "held", heldAt: NOW.toISOString(), from: "older" };
  const file = withReceipts(acgmeCasesJson([row(A)], NOW), { [A]: again });
  const a = await phone({ log: [row(A)], filing: { [A]: { status: "ready" } } });
  await restore(a, file);
  assert.equal(a.lists().filing[A].status, "ready");
});

test("S-488: a reset keeps what the hold says of such a case", async () => {
  const again: FilingState = { status: "held", heldAt: NOW.toISOString(), from: "older" };
  const a = await phone({ log: [row(A)], filing: { [A]: again } });
  await resetFilings({ filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash }, later(1));
  assert.deepEqual(a.lists().filing[A], again);
});

test("S-488: a case of the older log that is in Trash is not offered again, and its Restore gives one row", async (t) => {
  const { data, offer, log, disk, key, was } = await olderPhone(t);
  const gone = log()[0];
  await deleteLogged(data.caseRecords, gone, new Date(), data.maybeSent);
  assert.deepEqual([log().length, offer()], [7, undefined]);
  await restoreLogged(data.caseRecords, data.trashStore.snapshot().data[0], new Date(), data.maybeSent);
  assert.equal(log().filter((c) => c.legacyId === gone.legacyId).length, 1);
  assert.equal(disk.text(key), was, "the older app's own store is not touched");
  // A phone that brought it in again before this fix.
  await deleteLogged(data.caseRecords, log()[0], new Date(), data.maybeSent);
  const [entry] = data.trashStore.snapshot().data;
  await data.acgmeCaseStore.update((v) => [...v, { ...entry.case, caseId: "G-ZZZZ9" } as AcgmeCase]);
  await assert.rejects(restoreLogged(data.caseRecords, entry, new Date(), data.maybeSent), { message: LIVE_AGAIN });
  assert.deepEqual([log().length, data.trashStore.snapshot().data.length], [8, 1], "both are as they were");
});

test("S-488 (D-13): an older case sent, deleted and gone from Trash is held when it is brought in again", async (t) => {
  for (const state of [submitted, filed(), undefined]) {
    const { data, offer, bring, log } = await olderPhone(t);
    const [gone] = log();
    if (state) await data.filingStore.update((v) => ({ ...v, [gone.caseId]: state }));
    await deleteLogged(data.caseRecords, gone, new Date(), data.maybeSent);
    await data.trashStore.update(() => []);
    assert.equal(offer(), "Bring 1 older case in");
    await bring();
    const [again] = log().filter((c) => c.legacyId === gone.legacyId);
    const { [again.caseId]: now, ...others } = data.filingStore.snapshot().data;
    assert.equal(now?.status, state ? "held" : undefined, state?.status ?? "never sent");
    assert.deepEqual(others, state ? { [gone.caseId]: state } : {}, "the receipt stays, and no other case is held");
  }
});

test("S-488: a case of the older log that could not be read is not offered; with nothing of it known, none is", async (t) => {
  const { data, disk, open, log } = await olderPhone(t);
  const id = log()[0].legacyId;
  await data.acgmeCaseStore.update(withSite("Main OR"));
  // Its previous copy still says which case it is. One of the others was never brought in.
  await data.acgmeCaseStore.update((v) => v.slice(0, -1));
  disk.files.set(recordKey(1), "{");
  const b = await open();
  assert.equal(b.data.caseRecords.problems().unread.length, 1);
  assert.equal(b.offer(), "Bring 1 older case in", "the one that is not on the phone, not the unreadable one");
  await b.bring();
  await b.data.caseRecords.restore(1);
  assert.deepEqual([b.log().length, b.log().filter((c) => c.legacyId === id).length, b.offer()], [8, 1, undefined]);
  // Nothing reads, and another one is not on the phone.
  await b.data.acgmeCaseStore.update((v) => v.filter((c) => c.legacyId !== log()[3].legacyId));
  disk.files.set(recordKey(1), "{");
  disk.files.set(`${recordKey(1)}:previous`, "{");
  const c = await open();
  assert.deepEqual([c.data.caseRecords.problems().unread.map((u) => u.labels), c.offer()], [[null], undefined]);
});

test("S-488 (D-13): an older case back from a backup, with only its receipt left to read, is not offered; brought in after Restore it is held", async (t) => {
  for (const state of [undefined, submitted]) {
    const { data, disk, open, log } = await olderPhone(t);
    const [gone] = log();
    const file = readBackup(withReceipts(acgmeCasesJson([gone], NOW), state ? { [gone.caseId]: state } : {}));
    assert.ok(file.kind === "acgme");
    await data.acgmeCaseStore.update((v) => v.slice(1));
    // Restore on the Data page: the receipt first, then the row in the same record.
    await receiveFilings({ filing: data.filingStore, log: data.acgmeCaseStore, workspace: data.workspaceStore, trash: data.trashStore }, file, NOW);
    await addRows(data.caseRecords, file.cases, data.maybeSent);
    const n = Math.max(...disk.keys().map((k) => recordNumber(k)?.n ?? 0));
    const before = JSON.parse(disk.text(previousKey(n))!);
    assert.deepEqual([before.log, before.deleted, Object.keys(before.filing)], [undefined, undefined, [gone.caseId]]);
    disk.files.set(recordKey(n), "{");
    const b = await open();
    assert.deepEqual([b.data.caseRecords.problems().unread.map((u) => [u.n, u.labels]), b.offer()], [[[n, [gone.caseId]]], undefined]);
    // Restore brings back the receipt only, so the case can be brought in, once, and is not ready.
    await b.data.caseRecords.restore(n);
    assert.equal(b.offer(), "Bring 1 older case in");
    await b.bring();
    const mine = b.log().filter((c) => c.legacyId === gone.legacyId);
    assert.deepEqual([mine.length, b.data.filingStore.snapshot().data[mine[0].caseId]?.status, b.offer()], [1, "held", undefined]);
  }
});

test("S-488 (D-13): Restore of such a case, killed at each step: the case is still named, or its older copy is held", async () => {
  const older = (label: string) => row(label, "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>);
  const a0 = await phone({ filing: { [A]: submitted } });
  await addRows(a0.cases, [older(A)]);
  a0.disk.files.set(recordKey(1), "{");
  for (let k = 0, done = false; !done; k++) {
    const disk = a0.disk.clone();
    const a = await launch(disk);
    a.raw.killAt = a.raw.steps + k;
    await a.records.restore(1).catch(() => {});
    done = !a.raw.dead;
    const b = await launch(disk, later(1));
    if (done) assert.deepEqual(b.named(), []);
    await b.log.update((v) => [...v, older("G-AAAA3")]);
    assert.equal(b.lists().filing["G-AAAA3"]?.status, "held", `killed at ${k}`);
  }
});

test("S-488: Restore in Recovery is refused while another copy of the same older case is in the log or in Trash", async () => {
  const older = (label: string) => row(label, "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>);
  const a0 = await phone({ log: [older(A)] });
  await a0.log.update(withSite("Other OR"));
  const a = await damaged(a0);
  await a.log.update((v) => [...v, older("G-AAAA3")]);
  await assert.rejects(a.records.restore(1), { message: `${LIVE_AGAIN} Remove it instead.` });
  await deleteLogged(a.cases, a.lists().log[0], later(1));
  await assert.rejects(a.records.restore(1), { message: `${LIVE_AGAIN} Remove it instead.` });
  assert.deepEqual([a.named(), where(a)], [[1], { log: [], trash: ["G-AAAA3"], pages: [] }]);
});

test("S-489: a page from an older plans backup, logged again, clears its old copy in Trash; Delete and Restore work", async () => {
  // As a phone holds it that restored the backup before S-487: the page reads planned, not removed.
  const open = page("p1", A, false);
  const a = await phone({ pages: [open], trash: [{ case: row(A, undefined, { site: "Other OR" }), deletedAt: later(1).toISOString() }] });
  await saveToLog(a.cases, ["p1"], later(4), "finish-later");
  assert.deepEqual(where(a), { log: [A], trash: [], pages: ["p1"] });
  await a.log.update(withSite("East OR"));
  await deleteLogged(a.cases, a.lists().log[0], later(5));
  await restoreLogged(a.cases, a.lists().trash[0], later(6));
  await deleteCase(a.cases, "p1", later(7), sentOn(a));
  assert.deepEqual(where(a), { log: [], trash: [A], pages: [] });
  // A case of its own in Trash stays there.
  const b = await phone({ pages: [open], trash: [{ case: row("G-AAAA9"), deletedAt: later(1).toISOString() }] });
  await saveToLog(b.cases, ["p1"], later(4), "finish-later");
  assert.deepEqual(where(b), { log: [A], trash: ["G-AAAA9"], pages: ["p1"] });
});

test("S-489 (D-13): a sent case logged again from such a page comes back from Trash as it was sent", async () => {
  const sent = row(A, undefined, { site: "Other OR", asa: 4 } as Partial<AcgmeCase>);
  const a = await phone({ pages: [page("p1", A, false)], trash: [{ case: sent, deletedAt: later(1).toISOString() }], filing: { [A]: filed() } });
  const r = await saveToLog(a.cases, ["p1"], later(4), "finish-later", undefined, sentOn(a));
  assert.deepEqual([a.lists().log, r.log, a.lists().trash, a.lists().filing[A]], [[sent], [sent], [], filed()]);
});

test("S-489: Restore in Recovery never leaves a case in the log and in Trash, in either direction", async () => {
  // Edited twice, damaged, added again from a backup, and that copy deleted.
  const a0 = await phone({ log: [row(A)] });
  await a0.log.update(withSite("Edited 1"));
  await a0.log.update(withSite("Edited 2"));
  const a = await damaged(a0);
  await addRows(a.cases, [row(A)]);
  await deleteLogged(a.cases, a.lists().log[0], later(1));
  await assert.rejects(a.records.restore(1), { message: `${LIVE_AGAIN} Remove it instead.` });
  assert.deepEqual([where(a), a.named()], [{ log: [], trash: [A], pages: [] }, [1]], "nothing is lost");
  await restoreLogged(a.cases, a.lists().trash[0], later(2));
  await deleteLogged(a.cases, a.lists().log[0], later(3));
  assert.deepEqual(where(a), { log: [], trash: [A], pages: [] });
  // The unreadable copy is the deleted one, and the case is in the log again.
  const b0 = await phone({ trash: [{ case: row(A), deletedAt: NOW.toISOString() }] });
  await b0.trash.update((v) => v.map((x) => ({ ...x, case: { ...x.case, site: "Other OR" } as AcgmeCase })));
  const b = await damaged(b0);
  await addRows(b.cases, [row(A)]);
  await assert.rejects(b.records.restore(1), { message: `${LIVE_AGAIN} Remove it instead.` });
  await deleteLogged(b.cases, b.lists().log[0], later(1));
  assert.deepEqual(where(b), { log: [], trash: [A], pages: [] });
});

test("S-489: Restore in Recovery never brings a page in twice; once the other one is deleted it brings back page and row", async () => {
  const a0 = await phone({ pages: [page("p1", A)], log: [row(A)], filing: { [A]: byWord } });
  const { plans } = backups(a0);
  await a0.pages.update((v) => v.map((c) => ({ ...c, notes: "note" }) as GasCase));
  const a = await damaged(a0);
  await restore(a, plans);
  const before = same(a.lists());
  await assert.rejects(a.records.restore(1), /page is in Gas again.*delete that page first/);
  assert.deepEqual([same(a.lists()), a.named()], [before, [1]]);
  await deleteCase(a.cases, "p1", later(1), sentOn(a));
  await a.records.restore(1);
  assert.deepEqual([where(a), a.named()], [{ log: [A], trash: [], pages: ["p1"] }, []]);
  await deleteCase(a.cases, "p1", later(2), () => false);
  assert.deepEqual(where(a), { log: [], trash: [A], pages: [] });
  assert.equal(same((await launch(a.disk)).lists()), same(a.lists()), "as saved");
});

/** Page and row in one record that cannot be read, both back from the backups, and that row deleted: the page stays logged. */
async function deletedWhileUnread(state?: typeof submitted) {
  const a0 = await phone({ pages: [page("p1", A)], log: [row(A)], filing: state ? { [A]: state } : {} });
  const files = backups(a0);
  await a0.pages.update((v) => v.map((c) => ({ ...c, notes: "note" }) as GasCase));
  const a = await damaged(a0);
  await restore(a, files.plans);
  await restore(a, files.log);
  await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
  assert.deepEqual([where(a), a.named(), !!a.lists().pages[0].loggedAt], [{ log: [], trash: [A], pages: ["p1"] }, [1], true]);
  return { a, files };
}
/** The page reads Removed from log, now and at the next launch; Restore, Log case and the log backup each log it once, held. */
async function readsRemoved(a: Launch, log: string, name: string) {
  const inTrash = where(a).trash.length > 0;
  for (const x of [a, await launch(a.disk.clone())])
    assert.deepEqual([where(x).log, where(x).pages, x.named(), word(x)], [[], ["p1"], [], "Removed from log"], name);
  const ways: ((x: Launch) => Promise<unknown>)[] = [
    (x) => saveToLog(x.cases, ["p1"], later(41), "finish-later", undefined, sentOn(x)),
    (x) => (inTrash ? restoreLogged(x.cases, x.lists().trash[0], later(4), sentOn(x)) : restore(x, log)),
  ];
  for (const way of ways) {
    const x = await launch(a.disk.clone());
    await way(x);
    assert.deepEqual(where(x), { log: [A], trash: [], pages: ["p1"] }, name);
    assert.deepEqual([!!x.lists().pages[0].loggedAt, x.lists().filing[A]?.status], [true, "held"], name);
  }
}

test("S-487: Remove in Recovery leaves a page whose row is only in Trash as Removed from log, also once Trash is empty", async () => {
  for (const purge of ["never", "after", "before"]) {
    const { a, files } = await deletedWhileUnread();
    const empty = () => a.trash.update((v) => purgeTrash(v, later(40)));
    if (purge === "before") await empty();
    else await assert.rejects(a.records.restore(1), { message: `${LIVE_AGAIN} Remove it instead.` });
    await a.records.remove([1]);
    if (purge === "after") await empty();
    await readsRemoved(a, files.log, purge);
  }
});

test("S-487: Restore in Recovery of a page with no row, whose row is only in Trash, brings it back as Removed from log", async () => {
  for (const purge of ["never", "after", "before"]) {
    const files = backups(await phone({ pages: [page("p1", A)], log: [row(A)] }));
    const a0 = await phone({});
    await restore(a0, files.plans);
    await restore(a0, files.log);
    const a = await damaged(a0);
    await restore(a, files.log);
    await deleteLogged(a.cases, a.lists().log[0], later(1), sentOn(a));
    const empty = () => a.trash.update((v) => purgeTrash(v, later(40)));
    if (purge === "before") await empty();
    await a.records.restore(1);
    if (purge === "after") await empty();
    await readsRemoved(a, files.log, purge);
  }
});

test("S-487: Restore in Recovery of a receipt alone also frees the page another record holds", async () => {
  const { a: b, files } = await deletedWhileUnread();
  // Its previous copy has the receipt only, as after a restored log backup.
  b.disk.files.set(previousKey(1), JSON.stringify({ version: 1, filing: { [A]: byWord } }));
  const a = await launch(b.disk);
  await a.records.restore(1);
  assert.deepEqual([word(a), where(a).trash, a.lists().filing[A]], ["Removed from log", [A], byWord]);
  await restore(a, files.log);
  assert.deepEqual(where(a), { log: [], trash: [A], pages: ["p1"] });
});

test("S-487 (D-13): after Remove in Recovery the page of a sent case stays logged, and so does one another unreadable case may be", async () => {
  const { a } = await deletedWhileUnread(submitted);
  await a.records.remove([1]);
  assert.deepEqual([!!a.lists().pages[0].loggedAt, a.lists().filing[A]], [true, submitted]);
  const { a: b0 } = await deletedWhileUnread();
  // A second record that names the same label, and cannot be read either.
  const n = Math.max(...b0.disk.keys().map((k) => recordNumber(k)?.n ?? 0)) + 1;
  b0.disk.manifest[recordKey(n)] = null;
  b0.disk.files.set(recordKey(n), JSON.stringify({ version: 9, log: { at: 0, value: row(A) } }));
  const b = await launch(b0.disk);
  assert.deepEqual(b.named(), [1, n]);
  await b.records.remove([1]);
  assert.ok(b.lists().pages[0].loggedAt);
  await b.records.remove([n]);
  assert.equal(word(b), "Removed from log");
});

test("S-487 (D-13): after Remove in Recovery a page marked filed stays filed, also without its receipt", async () => {
  const { a } = await deletedWhileUnread();
  await a.pages.update((v) => v.map((c) => ({ ...c, filedAt: NOW.toISOString() })));
  await a.records.remove([1]);
  assert.deepEqual([!!a.lists().pages[0].loggedAt, removedFromLog(a.lists().pages[0])], [true, false]);
});

test("S-487: Remove, killed or refused at each step: the case is still named and can be removed again, or its page reads right", async () => {
  const { a: a0, files } = await deletedWhileUnread();
  for (const how of ["killed", "refused"])
    for (let k = 0, done = false; !done; k++) {
      const a = await launch(a0.disk.clone());
      const at = a.raw.steps + k;
      if (how === "killed") a.raw.killAt = at;
      else a.raw.refuse = (_, step) => step === at;
      await a.records.remove([1]).catch(() => {});
      done = a.raw.steps <= at && !a.raw.dead;
      a.raw.refuse = () => false;
      const name = `${how} at ${k}`;
      const next = await launch(a.disk.clone());
      if (!a.raw.dead) assert.deepEqual(a.lists().pages, next.lists().pages, `${name}: as saved`);
      // The next launch, or the same one when the phone refused.
      const b = a.raw.dead ? next : a;
      assert.deepEqual([where(b).trash, where(b).pages], [[A], ["p1"]], name);
      if (b.named().length) await b.records.remove([1]);
      if (done) assert.deepEqual(b.named(), []);
      await readsRemoved(b, files.log, name);
    }
});

test("S-488 (D-13): a Restore whose last write is refused, then another Restore or Remove: the older case is still held", async () => {
  const older = (label: string) => row(label, "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>);
  const a0 = await phone({ log: [row("G-AAAA9")], filing: { [A]: submitted } });
  await a0.log.update(withSite("Other OR"));
  await addRows(a0.cases, [older(A)]);
  for (const n of [1, 2]) a0.disk.files.set(recordKey(n), "{");
  for (const next of ["restore", "remove"] as const) {
    const a = await launch(a0.disk.clone());
    assert.deepEqual(a.records.problems().unread.map((u) => u.labels), [["G-AAAA9"], [A]]);
    let manifests = 0;
    a.raw.refuse = (step) => step === "manifest" && ++manifests === 3;
    await assert.rejects(a.records.restore(2), /did not save/);
    assert.equal(manifests, 3, "the last write");
    a.raw.refuse = () => false;
    await (next === "restore" ? a.records.restore(1) : a.records.remove([1]));
    const b = await launch(a.disk, later(1));
    await b.log.update((v) => [...v, older("G-AAAA3")]);
    assert.equal(b.lists().filing["G-AAAA3"]?.status, "held", next);
  }
});
