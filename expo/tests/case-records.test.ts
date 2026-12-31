/**
 * ADR-007 (S-347): one record per case behind the four lists: writes, cases that cannot be read, Restore and Remove,
 * filing while a case is hidden (D-13), the raw export, Erase and the shared storage. The storage is a model of iOS
 * that is killed or refused at each step (tests/helpers/iosStorage.ts). Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import { readCaseList } from "../content/acgme/caseImport";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { acgmeCasesCsv } from "../content/acgme/exportCases";
import type { FilingState } from "../content/acgme/filingStatus";
import { restoreFromTrash } from "../content/acgme/trash";
import type { GasCase } from "../content/caseWorkspace";
import { keepOneSet } from "../content/oneSet";
import { scene } from "../content/devScenes";
import { localDate } from "../content/serviceDay";
import { caseText, removeAsk, restoreAsk, storageText } from "../content/storeHealth";
import {
  emptyLists,
  MARKER,
  previousKey,
  recordKey,
  recordNumber,
  pack,
  type CaseLists,
  type StoredCase,
} from "../content/storedCase";
import { eraseGas, finishErase } from "../services/account";
import { rawExport as exportRaw } from "../services/caseRecords";
import { CaptureNotes, CAPTURE_NOTE_KEY } from "../services/captureNote";
import { deleteLogged, restoreLogged } from "../services/logTrash";
import { linkKey } from "../services/scheduleFeedCore";
import { NOT_SAVED, Store } from "../services/store";
import { addRows, finishLogged, saveToLog } from "../services/workspaceLog";
import { bin, byWord, DAY, filed, heldBy, later, launch, markerOf, NOW, oldPhone, OLD_KEYS, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { appStores } from "./helpers/screen";

const PREFS = "gas:preferences:v1";
const COPIES = `${MARKER}:recovery:`;
const REMOVED = `${MARKER}:removed:`;
/** Labels as Gas gives them, in the order of `i`: with a 0 or a 1 in it no case is ever ready (caseProblems). */
const G = (i: number) => `G-${i.toString(8).padStart(5, "0").replace(/./g, (d) => "23456789"[+d])}`;
const ready = (l: CaseLists, today = "2026-12-31") => readyToFile(l.log, l.filing, new Map(), today).map((c) => c.caseId);
/** What Gas would file if nothing said that it was sent or is held. Said before each "never ready", which is empty words for a case that never could be. */
const fileable = (l: CaseLists) => ready({ ...l, filing: {} });
const labels = (a: Launch) => a.lists().log.map((c) => c.caseId);
const texts = (d: Disk) => d.keys().map((k) => d.text(k) ?? "").join("\n");
const records = (d: Disk) => d.keys().filter((k) => recordNumber(k)?.previous === false);
/** A new phone whose cases were written by the views: `n` log entries with a receipt, each record with a previous copy. */
async function phone(n: number, state: FilingState = filed()): Promise<Disk> {
  const a = await launch(new Disk());
  await a.log.update(() => Array.from({ length: n }, (_, i) => row(G(i + 1))));
  await a.filing.update(() => Object.fromEntries(Array.from({ length: n }, (_, i) => [G(i + 1), state])));
  return a.disk;
}
type Harm = "field" | "cut" | "error" | "gone";
/** A record that parses and fails the check, one cut short, one with a read error, one whose file is missing. */
function harm(d: Disk, key: string, how: Harm) {
  if (how === "error") d.bad.add(key);
  else if (how === "gone") d.files.delete(key);
  else {
    const text = d.files.get(key)!;
    d.files.set(key, how === "cut" ? text.slice(0, 30).padEnd(1200, "~") : JSON.stringify({ ...JSON.parse(text), version: 9 }).padEnd(1200));
  }
}
/** Runs `act` killed after each storage step, from the first step of `act` on. `check` gets the disk; ends with a full run. */
async function killed(base: Disk, act: (a: Launch) => Promise<unknown>, check: (d: Disk, k: number, done: boolean) => Promise<void>, at = NOW) {
  for (let k = 0; ; k++) {
    const d = base.clone();
    const a = await launch(d, at);
    a.raw.killAt = a.raw.steps + k;
    await act(a).catch(() => {});
    await check(d, k, !a.raw.dead);
    if (!a.raw.dead) return;
  }
}

// ---- Writes ----

test("S-347: every record, previous copy and recovery copy has a file of its own; a write replaces only the changed part", async () => {
  const d = await phone(3);
  const a = await launch(d);
  const before = a.lists();
  const changed = { ...before.log[1], site: "Other OR" } as AcgmeCase;
  let drawn: AcgmeCase[] | undefined;
  a.log.subscribe(() => (drawn = a.log.snapshot().data));
  await a.log.update((v) => v.map((c) => (c === before.log[1] ? changed : c)));
  const after = a.lists();
  assert.equal(drawn, after.log);
  assert.ok(after.log[0] === before.log[0] && after.log[1] === changed && after.log[2] === before.log[2]);
  assert.ok(after.pages === before.pages && after.trash === before.trash && after.filing === before.filing);
  // Only this record and its previous copy were written.
  assert.deepEqual(a.raw.sets.map(([k]) => k), [previousKey(2), recordKey(2)]);
  assert.ok(d.keys().every((k) => k === MARKER || (d.files.get(k)?.length ?? 0) > 1024), d.keys().join());
  // A change that changes nothing writes nothing.
  await a.log.update((v) => [...v]);
  assert.equal(a.raw.sets.length, 2);
  assert.equal(same((await launch(d)).lists()), same(after));
});

test("S-347: bytes per tick: at most 15 kB for a logged page of 24 items, at 300 and at 1,000 cases", async (t) => {
  for (const n of [300, 1000]) {
    const tick = (p: GasCase, done: boolean): GasCase => ({
      ...p,
      checklist: Array.from({ length: 24 }, (_, i) => ({
        text: `Checklist item ${i} of a synthetic plan, about as long as a real one`,
        done: done || i > 0,
        from: "setup" as const,
        phase: "Before induction",
        sourceIds: ["asa-monitoring-2020"],
      })),
    });
    const lists: CaseLists = {
      pages: Array.from({ length: n }, (_, i) => tick(page(`p${i}`, G(i)), false)),
      log: Array.from({ length: n }, (_, i) => row(G(i))),
      trash: [],
      filing: Object.fromEntries(Array.from({ length: n }, (_, i) => [G(i), filed(`M-${i}`)])),
    };
    const a = await launch(await oldPhone(lists));
    a.raw.written = 0;
    await a.pages.update((v) => v.map((p, i) => (i === 7 ? tick(p, true) : p)));
    t.diagnostic(`${n} cases: ${a.raw.written} characters for one tick`);
    assert.ok(a.raw.written <= 15_000, `${a.raw.written}`);
  }
});

test("S-347: append, prepend, an insert and another order come back the same after a relaunch", async () => {
  const d = await phone(4);
  const a = await launch(d);
  await a.log.update((v) => [row("G-FIRST"), ...v, row("G-LASTT")]);
  await a.log.update((v) => [...v.slice(0, 2), row("G-MIDDL"), row("G-MIDDM"), ...v.slice(2)]);
  const order = ["G-FIRST", G(1), "G-MIDDL", "G-MIDDM", G(2), G(3), G(4), "G-LASTT"];
  assert.deepEqual(labels(a), order);
  assert.deepEqual(labels(await launch(d)), order);
  await a.log.update((v) => [...v].reverse());
  assert.deepEqual(labels(await launch(d)), [...order].reverse());
});

test("S-347: delete, restore and purge keep the order, and a purged case is in no previous copy", async () => {
  const d = await phone(3, { status: "ready" });
  const a = await launch(d);
  await deleteLogged(a.cases, a.lists().log[1], NOW);
  assert.deepEqual([labels(a), a.lists().trash.map((x) => x.case.caseId)], [[G(1), G(3)], [G(2)]]);
  await restoreLogged(a.cases, a.lists().trash[0], NOW);
  assert.deepEqual(labels(await launch(d)), [G(1), G(2), G(3)]);
  // The second write of a Restore is no purge: its previous copy stays.
  assert.ok(d.text(previousKey(2)));
  await a.log.update((v) => v.map((c) => (c.caseId === G(2) ? ({ ...c, attending: "Attending PURGED" } as AcgmeCase) : c)));
  await deleteLogged(a.cases, a.lists().log[1], NOW);
  await killed(d, (x) => x.trash.update(() => []), async (e, k, done) => {
    const b = await launch(e);
    assert.deepEqual([b.named(), b.records.problems().notComplete, labels(b)], [[], 0, [G(1), G(3)]], `killed at ${k}`);
    // Closed before the end: still in Trash, so the purge runs again.
    if (!b.lists().trash.length) assert.ok(!texts(e).includes("PURGED"), `killed at ${k}`);
    if (done) assert.equal(b.lists().trash.length, 0);
  });
  // A record that stays, for its page: the purged copy leaves its previous copy too.
  const p = await oldPhone({ pages: [page("a", G(1), false)], trash: [bin(G(2), NOW.toISOString(), { pageId: "a", case: row(G(2), "2026-12-01", { attending: "PURGED" }) })] });
  const c = await launch(p);
  await c.pages.update((v) => v.map((x) => ({ ...x, notes: "changed" })));
  assert.match(p.text(previousKey(1))!, /PURGED/);
  await killed(p, (x) => x.trash.update(() => []), async (e, k) => {
    const b = await launch(e);
    assert.equal(b.lists().pages.length, 1, `killed at ${k}`);
    if (!b.lists().trash.length) assert.ok(!recordTexts(e).includes("PURGED"), `killed at ${k}`);
  });
});
/** The records and their previous copies; the old stores keep theirs until day 30 (§8). */
const recordTexts = (d: Disk) => d.keys().filter(recordNumber).map((k) => d.text(k)).join("\n");

test("S-347: a page that was never logged is removed whole; killed at each step it is there whole or gone, and nothing is named", async () => {
  const a = await launch(await phone(2));
  await a.pages.update((v) => [page("p9", "G-PAGED", false), ...v]);
  await killed(a.disk, (x) => x.pages.update(() => []), async (d, k, done) => {
    const b = await launch(d);
    assert.deepEqual([b.named(), b.records.problems().notComplete], [[], 0], `killed at ${k}`);
    if (done) assert.ok(b.lists().pages.length === 0 && records(d).length === 2);
    const c = await launch(d);
    assert.equal(same(c.lists()), same(b.lists()));
  });
});

test("S-347: 1,000 new cases are written 100 at a time, with one manifest write for each group", async () => {
  const a = await launch(new Disk());
  await a.log.update(() => Array.from({ length: 1000 }, (_, i) => row(G(i))));
  assert.ok(a.raw.manifests <= 11, `${a.raw.manifests}`);
  assert.equal(labels(await launch(a.disk)).length, 1000);
});

test("S-347: a take-back cut short after the last moved case was deleted: nothing named", async () => {
  const d = await oldPhone({ pages: [page("p2", G(2), false)], log: [row(G(1))], trash: [], filing: {} });
  await (await launch(d)).pages.update(() => []);
  assert.equal(d.text(recordKey(2)), undefined);
  let cut = 0;
  for (let extra = 0; extra < 8; extra++) {
    const e = d.clone();
    const a = await launch(e);
    const from = a.raw.steps;
    a.raw.refuse = (step, n) => step === "file" && n === from + 2;
    a.raw.killAt = from + 3 + extra;
    await a.log.update((v) => [...v, row(G(7)), row(G(8)), row(G(9))]).catch(() => {});
    const b = await launch(e);
    if (b.records.problems().notComplete) cut++;
    assert.deepEqual(b.named(), [], `killed ${extra} steps later`);
  }
  assert.ok(cut, "the take-back was cut short at least once");
});

test("S-347: a group refused at its 1st, 61st or 100th case is taken back whole; killed inside that, the file added again completes it", async () => {
  const base = await phone(1);
  const rows = Array.from({ length: 100 }, (_, i) => row(`G-R${String(i).padStart(4, "0")}`));
  for (const from of [0, 60, 99])
    for (const extra of [0, 1, 2, 30, 61, 62, Infinity]) {
      const d = base.clone();
      const a = await launch(d);
      const s0 = a.raw.steps;
      a.raw.refuse = (step, n) => step === "file" && n >= s0 + from && n < s0 + 100;
      a.raw.killAt = s0 + 101 + extra;
      await assert.rejects(a.log.update((v) => [...v, ...rows]), { message: NOT_SAVED });
      assert.deepEqual(labels(a), [G(1)]);
      const b = await launch(d);
      const p = b.records.problems();
      assert.deepEqual([b.named(), b.lists().filing[G(1)]?.status], [[], "filed"]);
      if (extra === Infinity) assert.deepEqual([labels(b), p.notComplete], [[G(1)], 0]);
      if (p.notComplete) assert.match(caseText(p)!, /not saved completely, and nothing is left of/);
      await addRows(b.cases, rows);
      const c = await launch(d);
      assert.deepEqual([labels(c).sort(), c.named(), c.records.problems().notComplete], [[G(1), ...rows.map((r) => r.caseId)].sort(), [], 0]);
    }
});

test("S-347: a log write and a filing change at the same moment both stay", async () => {
  const d = await phone(2, { status: "ready" });
  const a = await launch(d);
  await Promise.all([
    a.filing.update((s) => ({ ...s, [G(1)]: submitted })),
    a.log.update((v) => [...v.map((c) => ({ ...c, site: "Other OR" }) as AcgmeCase), row(G(3))]),
  ]);
  const l = (await launch(d)).lists();
  assert.deepEqual([l.log.map((c) => c.site), l.filing[G(1)]?.status], [["Other OR", "Other OR", "Main OR"], "submitted"]);
});

test("S-347 (D-13): a log entry always has its receipt beside it, with two pages of one label and after a new label; hide any record and none is ready", async () => {
  const d = await oldPhone({ pages: [page("p1", G(1), false), page("p2", G(1), false)], log: [], trash: [], filing: { [G(1)]: submitted, "G-NEWWW": filed() } });
  const a = await launch(d);
  await a.log.update((v) => [...v, row(G(1)), row(G(2))]);
  // S-177: a new label for the same row; its receipt was in a record of its own.
  await a.log.update((v) => v.map((c) => (c.caseId === G(2) ? ({ ...c, caseId: "G-NEWWW" } as AcgmeCase) : c)));
  assert.deepEqual(fileable(a.lists()), [G(1), "G-NEWWW"]);
  for (const k of records(d)) {
    const r: StoredCase = JSON.parse(d.text(k)!);
    if (r.log) assert.ok(r.filing?.[r.log.value.caseId], k);
  }
  for (const k of records(d))
    for (const how of ["field", "error"] as const) {
      const e = d.clone();
      harm(e, k, how);
      assert.deepEqual(ready((await launch(e)).lists()), []);
    }
});

test("S-347: random changes, removals, restores and relaunches: the lists are always those of plain arrays, and no case key is read after the load", async () => {
  let seed = 7;
  const rnd = (n: number) => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0), (seed >>> 8) % n);
  for (let game = 0; game < 60; game++) {
    const d = new Disk();
    let a = await launch(d);
    const plain = emptyLists();
    let reads = a.raw.reads.length;
    for (let i = 0; i < 40; i++) {
      const id = G(rnd(8));
      const at = rnd(plain.log.length + 1);
      const op = rnd(9);
      if (op === 0 && !plain.log.some((c) => c.caseId === id)) plain.log = [...plain.log.slice(0, at), row(id), ...plain.log.slice(at)];
      else if (op === 1) plain.log = plain.log.filter((c) => c.caseId !== id);
      else if (op === 2) plain.pages = rnd(2) ? [page(`p${i}`, id), ...plain.pages] : plain.pages.filter((p) => p.draft.caseId !== id);
      else if (op === 3 && !plain.trash.some((x) => x.case.caseId === id)) plain.trash = [bin(id), ...plain.trash];
      else if (op === 4) plain.trash = plain.trash.slice(1);
      else if (op === 5) plain.filing = { ...plain.filing, [id]: rnd(2) ? filed() : submitted };
      else if (op === 6) {
        const { [id]: _, ...rest } = plain.filing;
        plain.filing = rest;
      } else if (op === 7) plain.log = plain.log.map((c) => (c.caseId === id ? ({ ...c, site: `OR ${i}` }) as AcgmeCase : c));
      else {
        await a.records.texts();
        assert.equal(a.raw.reads.length, reads, "a case key was read after the load");
        a = await launch(d);
        reads = a.raw.reads.length;
        // As after any launch: the rows are other objects with the same values.
        Object.assign(plain, a.lists());
      }
      // S-356: a write to the pages or the log also keeps the two copies of a logged case the same.
      const asked = { ...plain };
      Object.assign(plain, a.lists());
      Object.assign(plain, keepOneSet(plain, { ...plain, pages: asked.pages }, NOW));
      Object.assign(plain, keepOneSet(plain, { ...plain, log: asked.log }, NOW), { trash: asked.trash, filing: asked.filing });
      await a.pages.update(() => asked.pages);
      await a.log.update(() => asked.log);
      await a.trash.update(() => plain.trash);
      await a.filing.update(() => plain.filing);
      assert.equal(same(a.lists()), same(plain), `game ${game}, step ${i}`);
      const b = await launch(d.clone());
      assert.equal(same(b.lists()), same(plain), `game ${game}, step ${i}, relaunched`);
      assert.deepEqual(b.named(), []);
      assert.ok(!a.raw.reads.slice(reads).some(recordNumber));
    }
  }
});

// ---- A case that cannot be read ----

test("S-347: one unreadable case is named by its label until it is restored or removed; the other cases work", async () => {
  for (const how of ["field", "cut", "error", "gone"] as const) {
    const d = await phone(3);
    harm(d, recordKey(2), how);
    const a = await launch(d);
    await a.storage.setItem(PREFS, "{}");
    assert.deepEqual([a.named(), labels(a)], [[2], [G(1), G(3)]], how);
    assert.equal(caseText(a.records.problems()), `1 case could not be read: ${G(2)}. Your other cases are fine.`);
    await a.log.update((v) => [...v, row(G(4))]);
    // The file is sound again after a read error: still named, because the lost write may have been a Submit.
    d.bad.clear();
    for (let i = 0; i < 3; i++) assert.deepEqual((await launch(d)).named(), [2], how);
    assert.deepEqual(labels(await launch(d)), [G(1), G(3), G(4)]);
  }
});

test("S-347: a write that comes while the records load waits, so the number of an unreadable case is saved with it", async () => {
  const base = await phone(1);
  base.bad.add(recordKey(1));
  base.bad.add(previousKey(1));
  // The write comes at each moment of the load.
  for (let late = 0; late < 12; late++)
    for (let k = 0; ; k++) {
      const d = base.clone();
      const raw = new IosStorage(d, k);
      raw.pause = turn;
      const a = await app(raw);
      await a.stores[2].load();
      void a.cases.load();
      for (let i = 0; i < late; i++) await turn();
      await a.stores[2].update(() => ["NEW"]).catch(() => {});
      assert.deepEqual((await launch(d)).named(), [1], `${late} turns late, killed at ${k}`);
      if (!raw.dead) break;
    }
});

test("S-347: when the key list cannot be opened once, nothing is taken as empty, and the next launch has every case", async () => {
  const d = await phone(3);
  for (const n of [1, 2]) {
    const raw = new IosStorage(d);
    raw.notOpened = n;
    const a = await launch(d, NOW, raw);
    assert.ok(a.log.snapshot().error);
    await assert.rejects(a.log.update((v) => [...v, row(G(9))]));
    assert.deepEqual(labels(await launch(d)), [G(1), G(2), G(3)]);
  }
});

test("S-347: 41 unreadable: no store writes; Remove one opens the store without a relaunch", async () => {
  const d = await phone(43);
  for (let i = 1; i <= 41; i++) harm(d, recordKey(i), "error");
  const a = await launch(d);
  assert.equal(a.records.problems().tooMany, true);
  assert.ok(a.log.snapshot().error);
  await assert.rejects(a.storage.setItem(PREFS, "{}"), { message: NOT_SAVED });
  await assert.rejects(a.log.update((v) => [...v, row(G(99))]));
  await a.records.remove([1]);
  assert.deepEqual([a.records.problems().tooMany, a.named().length, labels(a)], [false, 40, [G(42), G(43)]]);
  await a.log.update((v) => [...v, row(G(99))]);
  const b = await launch(d);
  assert.deepEqual([b.named().length, labels(b)], [40, [G(42), G(43), G(99)]]);
  assert.ok(d.manifest[MARKER]!.length <= 1024);
});

test("S-347: Remove all 45, killed at each step: each text is in the record or the copy, each case is named or its receipt stays, and the sound case is unchanged", async () => {
  for (const how of ["field", "cut", "error"] as const) {
    const base = await phone(46);
    assert.equal(fileable((await launch(base)).lists()).length, 46);
    const was = new Map(base.files);
    for (let i = 1; i <= 45; i++) harm(base, recordKey(i), how);
    const harmed = new Map(base.files);
    await killed(base, (a) => a.records.remove(a.named()), async (d, k, done) => {
      const all = [...d.files.values()].join("\n");
      if (how !== "error")
        for (let i = 1; i <= 45; i++) {
          const text = JSON.stringify(harmed.get(recordKey(i))!.trimEnd()).slice(1, 60);
          assert.ok(all.includes(text) || d.files.get(recordKey(i)) === harmed.get(recordKey(i)), `killed at ${k}: the text of ${i} is gone`);
        }
      const b = await launch(d);
      const open = !b.records.problems().tooMany;
      if (open) assert.deepEqual([labels(b).includes(G(46)), b.lists().filing[G(46)]?.status], [true, "filed"]);
      if (open) for (let i = 1; i <= 45; i++) assert.ok(b.named().includes(i) || b.lists().filing[G(i)] || markerOf(d)?.removed?.all, `killed at ${k}: ${i} left no trace`);
      assert.deepEqual(ready(b.lists()), []);
      // Tapped again, or at the next launch, it finishes.
      if (b.named().length) await b.records.remove(b.named());
      const c = await launch(d);
      assert.deepEqual([c.named(), c.records.problems().tooMany, c.log.snapshot().error], [[], false, null], `killed at ${k}`);
      assert.deepEqual([labels(c), c.lists().filing[G(46)]?.status], [[G(46)], "filed"]);
      if (done) for (let i = 1; i <= 45; i++) assert.notEqual(d.files.get(recordKey(i)), was.get(recordKey(i)));
    });
  }
});

test("S-347: five removals keep all five copies that day and three after 30 days", async () => {
  const d = await phone(6);
  for (let i = 1; i <= 6; i++) harm(d, recordKey(i), "field");
  const a = await launch(d);
  for (let i = 1; i <= 5; i++) await a.records.remove([i]);
  const copies = () => d.keys().filter((k) => k.startsWith(REMOVED)).length;
  assert.equal(copies(), 5);
  const b = await launch(d, later(31));
  await b.records.restore(6);
  // One Restore copy is the newest; two of the five are left beside it.
  assert.deepEqual([copies(), d.keys().filter((k) => k.startsWith(COPIES)).length], [2, 1]);
});

test("S-347 (D-13): Restore after a lost Submit receipt, killed at each step: the case is still named, or back and held, never ready", async () => {
  for (const how of ["field", "cut", "error"] as const) {
    const d0 = await phone(2, { status: "ready" });
    const s = await launch(d0);
    assert.deepEqual(ready(s.lists()), [G(1), G(2)], "ready, until it is submitted");
    await s.filing.update((v) => ({ ...v, [G(1)]: submitted }));
    harm(d0, recordKey(1), how);
    assert.equal(JSON.parse(d0.text(previousKey(1))!).filing[G(1)].status, "ready");
    await killed(d0, (a) => a.records.restore(1), async (d, k, done) => {
      const b = await launch(d);
      if (b.named().length) assert.equal(b.records.problems().unread[0].restorable, true, `killed at ${k}`);
      // Known to be sent when its damaged text still says so.
      else assert.equal(b.lists().filing[G(1)]?.status, how === "field" ? "submitted" : "held", `killed at ${k}`);
      assert.ok(!ready(b.lists()).includes(G(1)));
      if (done) assert.deepEqual([b.named(), labels(b)], [[], [G(1), G(2)]]);
    });
  }
});

test("S-347: Restore is refused when its log entry is in the log again; a page with its label does not count", async () => {
  const d = await phone(2);
  harm(d, recordKey(1), "field");
  const a = await launch(d);
  await a.pages.update((v) => [page("p1", G(1), false), ...v]);
  await a.log.update((v) => [...v, row(G(1))]);
  await assert.rejects(a.records.restore(1), /in your case log or Trash again/);
  await a.log.update((v) => v.filter((c) => c.caseId !== G(1)));
  await a.records.restore(1);
  assert.deepEqual([a.named(), labels(await launch(d))], [[], [G(1), G(2)]]);
});

test("S-347: a moved record whose file is gone is named, held when added again, and keeps the old stores; one above the last moved is only said once", async () => {
  const d = await oldPhone({ pages: [], log: [row(G(1)), row(G(2))], trash: [], filing: { [G(1)]: filed(), [G(2)]: filed() } });
  const first = await launch(d);
  await first.log.update((v) => [...v, row(G(3))]);
  d.files.delete(recordKey(1));
  d.files.delete(recordKey(3));
  const a = await launch(d);
  assert.deepEqual([a.named(), a.records.problems().notComplete], [[1], 1]);
  await a.log.update((v) => [...v, row(G(1))]);
  assert.equal(a.lists().filing[G(1)]?.status, "held");
  const b = await launch(d, later(40));
  assert.deepEqual([b.named(), b.records.problems().notComplete], [[1], 0]);
  assert.ok(d.text(OLD_KEYS.log));
});

test("S-347: a refused `unread` write does not stop the load; Remove cut short after its empty previous copy offers no Restore", async () => {
  const d = await phone(2);
  harm(d, recordKey(1), "cut");
  const a = await launch(d, NOW, new IosStorage(d, Infinity, (step) => step === "manifest"));
  assert.deepEqual([a.named(), labels(a), a.log.snapshot().error], [[1], [G(2)], null]);
  harm(d, previousKey(1), "cut");
  await killed(d, (x) => x.records.remove([1]), async (e) => {
    const b = await launch(e);
    if (b.named().length) assert.equal(b.records.problems().unread[0].restorable, false);
  });
});

test("S-347: two live log entries of one label: the higher record is named, its receipt still counts, and Remove clears it", async () => {
  const d = await phone(2);
  const s = new IosStorage(d);
  await s.setItem(recordKey(3), JSON.stringify({ version: 1, log: { at: 9, value: row(G(1)) }, filing: { [G(1)]: { ...filed(), status: "changed" } } }).padEnd(1200));
  const a = await launch(d);
  assert.deepEqual([a.named(), labels(a), a.lists().filing[G(1)]?.status], [[3], [G(1), G(2)], "changed"]);
  await a.records.remove([3]);
  const b = await launch(d);
  assert.deepEqual([b.named(), labels(b), b.lists().filing[G(1)]?.status], [[], [G(1), G(2)], "changed"]);
});

test("S-347: a case named because its label is live in a lower record is never written to", async () => {
  const d = await phone(2);
  await new IosStorage(d).setItem(recordKey(3), JSON.stringify({ version: 1, log: { at: 9, value: row(G(1)) }, filing: { [G(1)]: filed() } }).padEnd(1200));
  const text = d.text(recordKey(3));
  const a = await launch(d);
  await a.filing.update((v) => ({ ...v, [G(1)]: { ...filed(), status: "changed" } as FilingState }));
  await a.log.update((v) => v.map((c) => ({ ...c, site: "Other OR" }) as AcgmeCase));
  assert.equal(d.text(recordKey(3)), text);
});

test("S-347 (D-13): two receipts of one label, as a close between two writes leaves them: the one that says more counts, in either record", async () => {
  for (const [one, two] of [[submitted, { status: "ready" }], [{ status: "ready" }, submitted]] as FilingState[][]) {
    const s = new IosStorage();
    await s.setItem(MARKER, '{"version":1,"state":"done"}');
    await s.setItem(recordKey(1), pack({ version: 1, page: { at: 0, value: page("p1", G(1)) }, filing: { [G(1)]: one } }));
    await s.setItem(recordKey(2), pack({ version: 1, log: { at: 0, value: row(G(1)) }, filing: { [G(1)]: two } }));
    const a = await launch(s.disk);
    assert.deepEqual([a.lists().filing[G(1)]?.status, ready(a.lists())], ["submitted", []]);
    assert.deepEqual(fileable(a.lists()), [G(1)]);
  }
});

test("S-347 (D-13, §10): the record that gains a receipt is written before the one that loses it: closed at any step, the receipt is there", async () => {
  // Record 1 holds the receipt of another label beside its own entry; both entries change in one write.
  const s = new IosStorage();
  await s.setItem(MARKER, '{"version":1,"state":"done"}');
  await s.setItem(recordKey(1), pack({ version: 1, log: { at: 0, value: row(G(1)) }, filing: { [G(7)]: submitted } }));
  await s.setItem(recordKey(2), pack({ version: 1, log: { at: 1, value: row(G(2)) } }));
  const both = (a: Launch) => a.log.update(([one, two]) => [{ ...one, site: "Other OR" } as AcgmeCase, { ...two, caseId: G(7) } as AcgmeCase]);
  await killed(s.disk, both, async (d, k, done) => {
    const b = await launch(d);
    assert.equal(b.lists().filing[G(7)]?.status, "submitted", `killed at ${k}`);
    assert.ok(!ready(b.lists()).includes(G(7)), `killed at ${k}`);
    if (done) assert.deepEqual(fileable(b.lists()), [G(1), G(7)]);
    if (done) assert.deepEqual([labels(b), JSON.parse(d.text(recordKey(1))!).filing], [[G(1), G(7)], undefined]);
  });
});

test("S-347: a removal cut short is finished at the next launch: no key of the case is left", async () => {
  const base = await phone(1);
  await (await launch(base)).pages.update((v) => [...v, page("p1", G(9), false)]);
  const n = 2;
  assert.ok(base.text(recordKey(n))?.includes(G(9)));
  let cut = 0;
  await killed(base, (a) => a.pages.update(() => []), async (d) => {
    if (d.text(recordKey(n))?.includes(G(9))) return;
    if (d.text(recordKey(n)) !== undefined) cut++;
    await launch(d);
    assert.deepEqual([d.text(recordKey(n)), d.text(previousKey(n))], [undefined, undefined]);
  });
  assert.ok(cut, "one of the closes fell between the empty record and its removal");
});

test("S-347 (§4.1): on a nearly full phone, where a case's file fits and the key list does not, a page deleted twice is not taken for a lost case", async () => {
  const d = await oldPhone({ pages: [page("p1", G(1), false), page("p2", G(2), false)], log: [row(G(3))], trash: [], filing: {} });
  await launch(d);
  let full = false;
  const a = await launch(d, NOW, new IosStorage(d, Infinity, (step) => full && step === "manifest"));
  full = true;
  const remove = (x: Launch) => x.pages.update((v) => v.filter((p) => p.id !== "p1"));
  for (let i = 0; i < 2; i++) await assert.rejects(remove(a), { message: NOT_SAVED });
  assert.deepEqual(a.lists().pages.map((p) => p.id), ["p1", "p2"]);
  const b = await launch(d);
  assert.deepEqual([b.named(), b.records.problems().notComplete, b.lists().pages.map((p) => p.id)], [[], 0, ["p1", "p2"]]);
  await b.log.update((v) => [...v, row(G(9))]);
  assert.equal(b.lists().filing[G(9)], undefined, "a new case is not held");
  await remove(b);
  const c = await launch(d);
  assert.deepEqual([c.named(), c.lists().pages.map((p) => p.id)], [[], ["p2"]]);
});

test("S-347: Restore is refused when its Trash entry is in Trash again", async () => {
  const d = await phone(2);
  const s = await launch(d);
  await s.trash.update(() => [bin(G(5))]);
  await s.trash.update((v) => v.map((x) => ({ ...x, case: { ...x.case, site: "Other OR" } as AcgmeCase })));
  const n = records(d).map((k) => recordNumber(k)!.n).find((x) => d.text(recordKey(x))!.includes(G(5)))!;
  harm(d, recordKey(n), "field");
  const a = await launch(d);
  assert.deepEqual([a.named(), a.records.problems().unread[0].restorable], [[n], true]);
  await a.trash.update((v) => [...v, bin(G(5))]);
  await assert.rejects(a.records.restore(n), /in your case log or Trash again/);
  assert.deepEqual(a.named(), [n]);
});

// ---- Filing while a case is hidden, or after it was removed (§6.4) ----

const today = localDate(NOW);
/** The resident's own case list, and Gas's CSV without its ID column, read as Case import does. */
const listed = (c: AcgmeCase, have: AcgmeCase[]) =>
  readCaseList(`Date,Age,Procedure,Anesthesia,ASA\n${c.date},45,Laparoscopic cholecystectomy,GETA,2`, have, { yearInProgram: 2, site: "Main OR", attending: "Attending A" }).rows[0].draft;
const gasCsv = (c: AcgmeCase, have: AcgmeCase[]) => {
  const csv = acgmeCasesCsv([c], false).split("\n").map((l) => l.split(",").slice(1).join(",")).join("\n");
  return readCaseList(csv, have, { yearInProgram: 2, site: "Main OR", attending: "Attending A" }).rows[0].draft;
};
/** As when the resident settled the row on To finish: its note is gone. */
const finished = (c: AcgmeCase): AcgmeCase => {
  const { reconcile: _, ...rest } = c;
  return { ...row(c.caseId, c.date), ...rest, attending: "Attending A", site: "Main OR", asa: 2 } as AcgmeCase;
};

test("S-347 (D-13): a sent case hidden with or without a known label, or removed: every way back into the log is held, in one record write", async () => {
  for (const known of [true, false])
    for (const removed of [false, true]) {
      const base = await phone(2, submitted);
      await (await launch(base)).pages.update(() => [page("p2", G(1), false), page("p3", "G-OTHER", false)]);
      const n = records(base).map((k) => recordNumber(k)!.n).find((x) => JSON.parse(base.text(recordKey(x))!).log?.value.caseId === G(1))!;
      if (known) harm(base, recordKey(n), "field");
      else {
        harm(base, recordKey(n), "cut");
        harm(base, previousKey(n), "cut");
      }
      if (removed) await (await launch(base)).records.remove([n]);
      const ways: Record<string, (a: Launch) => Promise<unknown>> = {
        "second page with its label": (a) => a.pages.update((v) => [page("p9", G(1), false), ...v]).then(() => saveToLog(a.cases, ["p9"], NOW, "finish-later")),
        "Gas CSV row": (a) => addRows(a.cases, [row(G(1))]),
        "older log, new label": (a) => addRows(a.cases, [row("G-NEWWW", "2026-12-01", { legacyId: "old-1" } as Partial<AcgmeCase>)]),
        "own case list, new label": (a) => addRows(a.cases, [listed(row(G(1)), a.lists().log)]),
        "Gas CSV without its ID": (a) => addRows(a.cases, [gasCsv(row(G(1)), a.lists().log)]),
        "Trash restore": (a) => a.trash.update((v) => [bin(G(1)), ...v]).then(() => a.log.update((v) => restoreFromTrash(v, a.lists().trash, G(1)).cases)),
      };
      for (const [way, add] of Object.entries(ways)) {
        const d = base.clone();
        const a = await launch(d);
        const have = labels(a);
        await add(a);
        const added = labels(a).filter((id) => !have.includes(id));
        assert.equal(added.length, 1, way);
        const say = `${way}, label ${known ? "known" : "not known"}, ${removed ? "removed" : "hidden"}`;
        // To finish settles the row and drops its note; still held.
        await a.log.update((v) => v.map((c) => (c.caseId === added[0] ? finished(c) : c)));
        const status = a.lists().filing[added[0]]?.status;
        assert.ok(["held", "submitted"].includes(status!), `${say}: ${status}`);
        assert.ok(fileable(a.lists()).includes(added[0]), `${say}: nothing else keeps it back`);
        assert.ok(!ready(a.lists()).includes(added[0]), say);
        const first = a.raw.sets.find(([k, text]) => recordNumber(k)?.previous === false && JSON.parse(text).log?.value.caseId === added[0])!;
        assert.ok(JSON.parse(first[1]).filing?.[added[0]] || a.lists().filing[added[0]]?.status === "submitted", `${say}: not in the same write`);
      }
      // S-177: a new label for a row that has none of its own receipt.
      if (!known && !removed) {
        const a = await launch(base.clone());
        await a.log.update((v) => v.map((c) => (c.caseId === G(2) ? ({ ...c, caseId: "G-RELAB" } as AcgmeCase) : c)));
        assert.equal(a.lists().filing["G-RELAB"]?.status, "held");
      }
    }
});

test("S-347 (D-13): the hold after a removal covers the day after it and ends by itself; a later removal never narrows it", async () => {
  const d = await phone(3, submitted);
  for (const i of [1, 2]) {
    harm(d, recordKey(i), "cut");
    if (i === 1) harm(d, previousKey(i), "cut");
  }
  const a = await launch(d);
  assert.match(caseText(a.records.problems())!, /^2 cases could not be read\. .* Until you restore or remove them, Gas asks you/);
  assert.equal(a.records.holdsAllUntil([1]), "2026-12-23");
  assert.equal(a.records.holdsAllUntil([2]), undefined);
  await a.records.remove([1]);
  // The clock back by a week, and a case with a known label.
  const b = await launch(d, later(-7));
  await b.records.remove([2]);
  assert.deepEqual(markerOf(d)?.removed, { day: "2026-12-23", all: true });
  await b.log.update((v) => [...v, row("G-2DAY2", today), row("G-NEXTD", "2026-12-23"), row("G-AFTER", "2026-12-24")]);
  const f = b.lists().filing;
  assert.deepEqual([f["G-2DAY2"]?.status, f["G-NEXTD"]?.status, f["G-AFTER"]], ["held", "held", undefined]);
  assert.deepEqual(ready(b.lists()), ["G-AFTER"]);
});

test("S-347 (D-13): a case that no number names after a removal, with no label and nothing to read, holds every later case", async () => {
  const d = await phone(43);
  for (let i = 1; i <= 42; i++) {
    harm(d, recordKey(i), "error");
    harm(d, previousKey(i), "error");
  }
  harm(d, recordKey(43), "field");
  const a = await launch(d);
  assert.deepEqual([a.named().length, a.records.problems().unread.filter((u) => !u.labels).length], [43, 42]);
  // The marker names 40 of the 42 with nothing to read, so two would be forgotten.
  assert.equal(a.records.holdsAllUntil([43]), "2026-12-23");
  await a.records.remove([43]);
  assert.deepEqual(markerOf(d)?.removed, { day: "2026-12-23", all: true });
});

test("S-347: the sample is never held, and a sound phone holds nothing", async () => {
  const d = await phone(2);
  const a = await launch(d);
  await a.log.update((v) => [...v, row(G(3), today, { legacyId: "old-3" } as Partial<AcgmeCase>)]);
  assert.equal(a.lists().filing[G(3)], undefined);
  harm(d, recordKey(1), "cut");
  harm(d, previousKey(1), "cut");
  const b = await launch(d);
  await b.log.update((v) => [...v, row("G-SAMPL", today, { sample: true } as Partial<AcgmeCase>)]);
  assert.equal(b.lists().filing["G-SAMPL"], undefined);
});

// ---- Raw export, words, the old stores ----

const rawExport = async (a: Launch) => exportRaw(a.storage, a.records, (await a.storage.getAllKeys()).filter((k) => k.startsWith("gas:")));

test("S-347: the raw export while each key in turn cannot be read holds every other one; then a new case or another write, and every case is there", async () => {
  const moved = await oldPhone({ pages: [page("p1", G(1))], log: [row(G(1)), row(G(2))], trash: [], filing: { [G(1)]: filed(), [G(2)]: filed() } });
  await (await launch(moved)).log.update((v) => v.map((c) => (c.caseId === G(2) ? ({ ...c, site: "Other OR" } as AcgmeCase) : c)));
  await (await launch(moved)).storage.setItem("gas:my-checklists:v1", "synthetic".padEnd(1300));
  for (const key of [...moved.files.keys()])
    for (const next of ["case", "write"] as const) {
      const d = moved.clone();
      const a = await launch(d);
      d.bad.add(key);
      const file = await rawExport(a);
      for (const id of [G(1), G(2)]) assert.ok(Object.entries(file).some(([k, v]) => recordNumber(k) && v?.includes(id)), key);
      if (!recordNumber(key)) assert.equal(file[key], "could not be read");
      if (next === "case") await a.log.update((v) => [...v, row(G(3))]);
      else await a.storage.setItem(PREFS, "{}");
      d.bad.clear();
      const b = await launch(d);
      assert.deepEqual([b.named(), labels(b).slice(0, 2), ready(b.lists()).filter((x) => x !== G(3))], [[], [G(1), G(2)], []], key);
      assert.deepEqual(fileable(b.lists()).slice(0, 2), [G(1), G(2)], key);
    }
});

test("S-347: the raw export with a marker of an unknown state reads the records; after a failed read every write is refused", async () => {
  const base = await phone(3);
  for (const bad of [true, false]) {
    const d = base.clone();
    const marker = d.manifest[MARKER];
    d.manifest[MARKER] = '{"version":1,"state":"packed"}';
    const a = await launch(d);
    if (bad) d.bad.add(recordKey(1));
    const file = await rawExport(a);
    assert.equal(file[recordKey(1)] === "could not be read", bad);
    assert.ok(file[recordKey(2)]?.includes(G(2)));
    const write = a.storage.setItem(PREFS, "{}").then(() => true, () => false);
    assert.equal(await write, !bad);
    d.manifest[MARKER] = marker;
    d.bad.clear();
    assert.deepEqual(labels(await launch(d)), [G(1), G(2), G(3)]);
  }
});

test("S-347: a damaged previous copy is in the raw export and in the copy Remove saves", async () => {
  const d = await phone(1);
  harm(d, recordKey(1), "cut");
  harm(d, previousKey(1), "cut");
  const damaged = d.text(previousKey(1))!;
  const a = await launch(d);
  assert.equal((await rawExport(a))[previousKey(1)], damaged);
  await a.records.remove([1]);
  const copy = d.keys().find((k) => k.startsWith(REMOVED))!;
  assert.equal(JSON.parse(d.text(copy)!).texts[previousKey(1)], damaged);
});

test("S-347: the words of the notice and of each confirmation", () => {
  const u = (n: number, more = {}) => ({ n, text: "x", previous: null, restorable: false, labels: [G(n)], receipts: {}, ...more });
  const none = { notComplete: 0, tooMany: false, closed: false };
  assert.equal(caseText({ unread: [], ...none }), null);
  assert.equal(caseText({ unread: [u(1), u(2)], ...none }), `2 cases could not be read: ${G(1)}, ${G(2)}. Your other cases are fine.`);
  assert.equal(
    caseText({ unread: [u(1, { labels: null })], ...none }),
    "1 case could not be read. Your other cases are fine. Until you restore or remove it, Gas asks you to check your ACGME list before you file a case you log now.",
  );
  assert.equal(
    caseText({ ...none, unread: [], notComplete: 2 }),
    "2 cases were not saved completely, and nothing is left of them. If you were adding cases from a file, add it again: Gas adds only the ones that are missing.",
  );
  // §6.2: the whole store. The four lists are not named beside it, and nothing offers a previous copy of them.
  const lists = ["case log", "cases", "deleted cases", "ACGME filing status"];
  const closed = "Gas could not read your cases, so it shows none and saves no new ones. They are kept as they were. Export the raw data in Preferences & data, then close Gas and open it again, or update it.";
  assert.equal(storageText(lists, { ...none, unread: [], closed: true }), closed);
  assert.equal(
    storageText(lists, { ...none, unread: Array.from({ length: 41 }, (_, i) => u(i)), tooMany: true }),
    "Gas could not read 41 of your cases, so it shows no cases and saves nothing new. They are kept as they were. Export the raw data in Preferences & data, then close Gas and open it again, or update it. If that does not help, remove the 41 cases under Recover or reset a local store.",
  );
  const board = "Gas could not read your planned cases (board) on this phone, so new changes there are not saved. The saved data is kept as it was. In Preferences & data, Storage recovery exports it and can restore the previous copy.";
  assert.equal(storageText(["planned cases (board)", ...lists], { ...none, unread: [], closed: true }), `${closed} ${board}`);
  assert.match(storageText(["case log"], { ...none, unread: [] })!, /could not read your case log on this phone/, "the old store");
  assert.equal(storageText([], { ...none, unread: [] }), null);
  assert.equal(
    restoreAsk(u(1)),
    `Restore ${G(1)} as it was before its last change? If it is not marked as sent to ACGME, Gas asks you to check your ACGME list before you file it.`,
  );
  assert.equal(removeAsk([u(1)]), `Remove ${G(1)} from Gas? It could not be read. What is left of it stays in the raw export for at least 30 days.`);
  assert.equal(
    removeAsk([u(1, { text: null, labels: null })], "2026-12-23"),
    "Remove the case that could not be read? Nothing of it can be read, so Gas keeps no copy. This cannot be undone. Gas will also ask you to check your ACGME list before you file a case you add from now on that is dated 23 Dec 2026 or earlier.",
  );
  const forty = Array.from({ length: 45 }, (_, i) => u(i, i < 40 ? {} : { text: null }));
  assert.equal(
    removeAsk(forty),
    "Remove the 45 cases that could not be read? What is left of 40 of them stays in the raw export for at least 30 days. Nothing of the other 5 can be read.",
  );
});

test("S-347: the S-252 repair on the old stores: the load ends, the page is marked and another store's write is saved", async () => {
  const d = await oldPhone({ pages: [page("p1", G(1), false)], log: [row(G(1))], trash: [], filing: {} });
  const a = await launch(d, NOW, new IosStorage(d, Infinity, (step, _, key) => step === "file" && key.endsWith(":probe")));
  assert.equal(a.records.onOld, true);
  await finishLogged(a.cases, NOW);
  await a.storage.setItem(PREFS, '{"a":1}');
  assert.ok(a.lists().pages[0].loggedAt);
  assert.ok((await launch(d)).lists().pages[0].loggedAt);
});

test("S-347: while Gas is on the old stores, a change tells the screens", async () => {
  const d = await oldPhone({ pages: [], log: [row(G(1))], trash: [], filing: {} });
  const a = await launch(d, NOW, new IosStorage(d, Infinity, (step, _, key) => step === "file" && key.endsWith(":probe")));
  assert.equal(a.records.onOld, true);
  let told = 0;
  a.log.subscribe(() => told++);
  await a.log.update((v) => [...v, row(G(2))]);
  assert.ok(told);
  assert.deepEqual(labels(a), [G(1), G(2)]);
});

test("S-347 (D-13): Restore tapped twice on an almost full phone never says saved for a case that no list on the phone names", async () => {
  const d = await phone(2, { status: "ready" } as FilingState);
  d.files.delete(recordKey(1));
  const a = await launch(d);
  assert.deepEqual(a.named(), [1]);
  // A small file still fits; the manifest does not.
  a.raw.refuse = (step) => step === "manifest";
  const said = (p: Promise<unknown>) => p.then(() => "saved", () => "not saved");
  const taps = [await said(a.records.restore(1)), await said(a.records.restore(1))];
  const receipt = await said(a.filing.update((v) => ({ ...v, [G(1)]: submitted })));
  const b = await launch(d);
  if (taps.includes("saved")) assert.deepEqual(b.named(), [], "what was said to be restored is there");
  if (receipt === "saved") assert.equal(b.lists().filing[G(1)]?.status, "submitted", "a receipt said to be saved is there");
  assert.deepEqual(taps, ["not saved", "not saved"]);
  // With room again, the same tap restores it.
  await b.records.restore(1);
  assert.deepEqual((await launch(d)).named(), []);
});

test("S-347: Reset of a list keeps one recovery copy of the whole list and touches no unreadable case", async () => {
  const d = await phone(3);
  harm(d, recordKey(2), "field");
  const a = await launch(d);
  const text = await a.log.raw();
  const was = d.text(recordKey(2));
  await a.log.startFresh();
  const copy = d.keys().filter((k) => k.startsWith(`${OLD_KEYS.log}:recovery:`));
  assert.deepEqual([copy.length, d.text(copy[0])], [1, text]);
  assert.deepEqual([labels(a), a.named(), d.text(recordKey(2)), a.log.recoveries], [[], [2], was, 1]);
  await assert.rejects(a.log.recoverPrevious(), { message: "No previous backup is available." });
  assert.equal(await a.log.previousRaw(), null);
  assert.equal(await a.log.raw(), null);
});

// ---- The shared storage: Crisis, Erase ----

const turn = () => new Promise<void>((r) => setImmediate(r));

test("S-347: crisis steps are shown and kept at once while the records load, and saved after; with more than 40 unreadable they are shown, said to be not saved, and saved once Remove opens the store", async () => {
  const d = await phone(41);
  for (const many of [false, true]) {
    if (many) for (let i = 1; i <= 41; i++) harm(d, recordKey(i), "cut");
    const raw = new IosStorage(d);
    raw.pause = turn;
    const { GasStorage } = await import("../services/gasStorage");
    const { openCases } = await import("../services/caseRecords");
    const storage = new GasStorage(raw);
    const cases = openCases(storage, () => NOW);
    // The load stands still.
    let go = () => {};
    const stuck = new Promise<void>((r) => (go = r));
    const real = storage.caseLoad;
    storage.caseLoad = () => stuck.then(real);
    const steps = new Store<string[]>(storage.atOnce, "gas:crisis:v1", [], (v): v is string[] => Array.isArray(v));
    await steps.update(() => ["one"]);
    await steps.update((v) => [...v, "two"]);
    assert.deepEqual(steps.snapshot(), { data: ["one", "two"], loaded: true, error: null, writeError: null });
    assert.equal(d.text("gas:crisis:v1"), undefined);
    go();
    await cases.load();
    for (let i = 0; i < 9; i++) await turn();
    await steps.update((v) => [...v, "three"]);
    assert.deepEqual(steps.snapshot().data, ["one", "two", "three"]);
    assert.equal(steps.snapshot().writeError, null);
    assert.equal(d.text("gas:crisis:v1")?.includes("three") ?? false, !many);
    assert.equal(storage.notSaved(), many);
    if (!many) {
      delete d.manifest["gas:crisis:v1"];
      continue;
    }
    // A store loaded again (another page) still has them.
    await steps.load();
    assert.deepEqual(steps.snapshot().data, ["one", "two", "three"]);
    await cases.remove([1]);
    for (let i = 0; i < 9; i++) await turn();
    assert.match(d.text("gas:crisis:v1")!, /three/);
    assert.equal(storage.notSaved(), false);
  }
});

test("S-347: crisis steps ticked while the records load on a full phone: the page is told they are not saved, and the next save that works keeps them all", async () => {
  const d = await phone(3);
  const full = { on: true };
  const raw = new IosStorage(d, Infinity, () => full.on);
  const { GasStorage } = await import("../services/gasStorage");
  const { openCases } = await import("../services/caseRecords");
  const storage = new GasStorage(raw);
  const cases = openCases(storage, () => NOW);
  const steps = new Store<string[]>(storage.atOnce, "gas:crisis:v1", [], (v): v is string[] => Array.isArray(v));
  let told = 0;
  storage.subscribe(() => told++);
  await steps.update(() => ["one"]);
  assert.deepEqual([storage.notSaved(), told], [false, 0], "still loading");
  await cases.load();
  for (let i = 0; i < 9; i++) await turn();
  assert.deepEqual([steps.snapshot().data, storage.notSaved(), told], [["one"], true, 1]);
  assert.ok(!new IosStorage(d).disk.text("gas:crisis:v1"));
  // A tick that is itself refused is said by the store, as ever, and the earlier one still counts as not saved.
  await assert.rejects(steps.update((v) => [...v, "two"]));
  assert.equal(storage.notSaved(), true);
  full.on = false;
  await steps.update((v) => [...v, "two"]);
  assert.match(d.text("gas:crisis:v1")!, /one.*two/);
  assert.deepEqual([storage.notSaved(), told], [false, 2]);
  // Ticked again while the save is on its way and Gas may no longer write: the newer steps are not forgotten.
  await storage.atOnce.setItem("k", "0");
  storage.loaded = false;
  await storage.atOnce.setItem("k", "1");
  storage.loaded = true;
  const save = raw.multiSet;
  raw.multiSet = async (pairs) => {
    await save(pairs);
    storage.lock = "many";
    await storage.atOnce.setItem("k", "2");
  };
  await storage.saveHeld();
  raw.multiSet = save;
  assert.deepEqual([d.text("k"), await storage.atOnce.getItem("k"), storage.notSaved()], ["1", "2", true]);
  storage.lock = "open";
  await storage.saveHeld();
  assert.deepEqual([d.text("k"), storage.notSaved()], ["2", false]);
  // An erase takes what is only in memory too.
  full.on = true;
  storage.lock = "many";
  await steps.update((v) => [...v, "three"]);
  storage.dropHeld();
  assert.deepEqual([storage.notSaved(), await storage.atOnce.getItem("gas:crisis:v1")], [false, d.text("gas:crisis:v1")]);
});

const list = (v: unknown): v is string[] => Array.isArray(v);
const STORES = ["gas:board:v1", "gas:my-checklists:v1", PREFS];
const LINK = "gas:schedule:v1";
/** The app's stores over one storage, as services/data.ts and app/_layout.tsx set them up. Nothing is loaded yet. */
async function app(raw: IosStorage) {
  const { GasStorage } = await import("../services/gasStorage");
  const { openCases } = await import("../services/caseRecords");
  const storage = new GasStorage(raw);
  const links: string[] = [];
  const keychain = { removeItem: async (k: string) => void links.push(k) };
  storage.finishErase = () => finishErase(storage, keychain, { cancelAll: async () => {} });
  const cases = openCases(storage, () => NOW);
  const stores = STORES.map((k) => new Store<string[]>(storage, k, [], list));
  const schedule = new Store<{ feeds: { id: string }[] }>(storage, LINK, { feeds: [] }, (v): v is { feeds: { id: string }[] } => !!v);
  const notes = new CaptureNotes(storage);
  const log = cases.view("log");
  const erase = () =>
    eraseGas(storage, {
      stores: [...stores, schedule, cases.view("pages"), log, cases.view("trash"), cases.view("filing"), notes],
      links: keychain,
      linkKeys: ["link"],
      notifications: { cancelAll: async () => {} },
    });
  return { storage, cases, stores, schedule, notes, log, links, erase };
}
const OLD = "OLD".padEnd(1300, "o");
async function filled(): Promise<Disk> {
  const d = new Disk();
  const a = await app(new IosStorage(d));
  // Preferences fit in the manifest; the others have a file each.
  for (const s of a.stores) {
    await s.update(() => [s.key === PREFS ? "OLD" : OLD]);
    await s.update((v) => [...v]);
  }
  await a.schedule.update(() => ({ feeds: [{ id: "f1" }] }));
  await a.log.update(() => [row("G-OLD01"), row("G-OLD02")]);
  await a.notes.save([{ into: "", text: "OLD lap chole tomorrow" } as never], [], new Date());
  await new IosStorage(d).setItem("someone-elses-key", "stays");
  return d;
}
const hasOld = (d: Disk) => /OLD/.test(texts(d)) || d.keys().some((k) => k === CAPTURE_NOTE_KEY);

test("S-347: Erase leaves no Gas key, its links go, other apps' keys stay; a new case, checklist and note are then saved", async () => {
  const d = await filled();
  const a = await app(new IosStorage(d));
  await Promise.all([a.cases.load(), ...a.stores.map((s) => s.load()), a.notes.load()]);
  await a.erase();
  assert.deepEqual([d.keys(), a.links], [["someone-elses-key"], ["link"]]);
  assert.ok(a.log.snapshot().data.length === 0 && a.stores.every((s) => !s.snapshot().data.length));
  await a.log.update((v) => [...v, row("G-NEWWW")]);
  await a.stores[1].update((v) => [...v, "NEW"]);
  assert.deepEqual(labels(await launch(d)), ["G-NEWWW"]);
  assert.match(d.text(STORES[1])!, /NEW/);
});

test("S-347: Erase forgets a case that could not be read, and the end of an erase cut short cancels the reminders and the links", async () => {
  const d = await filled();
  harm(d, recordKey(1), "field");
  const a = await app(new IosStorage(d));
  await a.cases.load();
  assert.deepEqual([a.cases.problems().unread.length, a.cases.hides("G-OLD01")], [1, true]);
  await a.erase();
  assert.deepEqual([a.cases.problems().unread.length, a.cases.hides("G-OLD01")], [0, false]);

  const raw = new IosStorage(await filled());
  await raw.setItem(MARKER, '{"version":1,"state":"erasing"}');
  const { GasStorage } = await import("../services/gasStorage");
  const storage = new GasStorage(raw);
  const said: string[] = [];
  storage.finishErase = () => finishErase(storage, { removeItem: async (k) => void said.push(k) }, { cancelAll: async () => void said.push("reminders") });
  await storage.ready();
  assert.deepEqual([said, raw.disk.keys(), storage.lock], [[linkKey("f1"), "reminders"], ["someone-elses-key"], "open"]);
});

test("S-347: Erase with a write or a first read under way: nothing from before it comes back, and later saves stay", async () => {
  const base = await filled();
  for (let at = 0; at < 14; at++)
    for (const refusals of [0, 1, 2]) {
      const d = base.clone();
      const raw = new IosStorage(d);
      raw.pause = turn;
      const a = await app(raw);
      if (at % 2) await Promise.all([a.cases.load(), ...a.stores.map((s) => s.load())]);
      const busy = [a.stores[0].update((v) => [...v, "OLD LATE"]), a.log.update((v) => [...v, row("G-OLD03")])].map((p) => p.catch(() => {}));
      for (let i = 0; i < at; i++) await turn();
      let left = refusals;
      raw.refuse = (step) => step === "manifest" && a.storage.lock === "running" && left > 0 && !!left--;
      const done = await a.erase().then(() => true, () => false);
      await Promise.all(busy);
      const say = `at ${at}, ${refusals} refused, ${done ? "done" : "not done"}`;
      if (done) assert.ok(!hasOld(d), say);
      assert.ok(!/OLD/.test(JSON.stringify([a.stores.map((s) => s.snapshot().data), a.log.snapshot().data])), say);
      let saved = false;
      for (let i = 0; i < 4 && !saved; i++) saved = await a.stores[0].update((v) => [...v, "NEW"]).then(() => true, () => false);
      await a.log.update((v) => [...v, row("G-NEWWW")]);
      assert.ok(saved && !hasOld(d), say);
      assert.match(d.text(STORES[0])!, /NEW/);
      assert.deepEqual(labels(await launch(d)), ["G-NEWWW"], say);
    }
});

test("S-348: after an erase that was refused, a case logged before anything else is saved stays saved", async () => {
  const base = await filled();
  for (let at = 0; at < 14; at++) {
    const d = base.clone();
    const raw = new IosStorage(d);
    const a = await app(raw);
    await Promise.all([a.cases.load(), ...a.stores.map((s) => s.load())]);
    let n = 0;
    raw.refuse = () => a.storage.lock === "running" && n++ >= at;
    await a.erase().catch(() => {});
    raw.refuse = () => false;
    const said = await a.log.update((v) => [...v, row("G-NEWWW")]).then(() => true, () => false);
    for (let i = 0; i < 3; i++) await a.stores[0].update((v) => [...v, "NEW"]).catch(() => {});
    if (said) assert.ok(labels(await launch(d)).includes("G-NEWWW"), `refused from step ${at}`);
  }
});

test("S-347: Erase killed at each step, then a launch where every store loads at once: nothing old is shown or kept, and each edit is saved", async () => {
  const base = await filled();
  const relaunch = async (d: Disk, raw: IosStorage, order: "before" | "after" | "late", say: string) => {
    raw.pause = turn;
    const a = await app(raw);
    const seen: string[] = [];
    for (const s of a.stores) s.subscribe(() => seen.push(JSON.stringify(s.snapshot().data)));
    a.log.subscribe(() => seen.push(JSON.stringify(a.log.snapshot().data)));
    if (order !== "before") void a.cases.load();
    if (order === "late") for (let i = 0; i < 12; i++) await turn();
    await Promise.all([...a.stores.map((s) => s.load()), a.notes.load(), a.cases.load()]);
    const saved: string[] = [];
    for (const s of a.stores) await s.update((v) => [...v, "NEW"]).then(() => saved.push(s.key), () => {});
    await a.log.update((v) => [...v, row("G-NEWWW")]).then(() => saved.push("log"), () => {});
    await a.notes.save([{ into: "", text: "lap chole tomorrow" } as never], []);
    return { a, seen, saved, say };
  };
  let stops = 0;
  for (let k = 0; ; k++) {
    const d0 = base.clone();
    const raw = new IosStorage(d0);
    const a = await app(raw);
    await Promise.all([a.cases.load(), ...a.stores.map((s) => s.load())]);
    raw.killAt = raw.steps + k;
    await a.erase().catch(() => {});
    if (!raw.dead) break;
    // Closed before the marker says so, the erase never began.
    if (markerOf(d0)?.state !== "erasing") continue;
    stops++;
    // A launch that only looks finishes it too.
    const looked = d0.clone();
    const look = await app(new IosStorage(looked));
    await look.stores[0].load();
    assert.ok(!hasOldKept(looked) && markerOf(looked) === null, `erase killed at ${k}, then only looked at`);
    for (const order of ["before", "after", "late"] as const) {
      const d = d0.clone();
      const r = await relaunch(d, new IosStorage(d), order, `erase killed at ${k}, ${order}`);
      assert.ok(!r.seen.some((x) => x.includes("OLD")) && !hasOldKept(d), r.say);
      assert.equal(r.saved.length, STORES.length + 1, r.say);
      assert.match(d.text(CAPTURE_NOTE_KEY) ?? "", /lap chole/, r.say);
      // That launch killed, refused, or with the key list closed at its first calls.
      for (const [how, make] of [
        ["killed", (e: Disk, j: number) => new IosStorage(e, j)],
        ["refused", (e: Disk, j: number) => new IosStorage(e, Infinity, (_, n) => n === j)],
        ["closed", (e: Disk, j: number) => Object.assign(new IosStorage(e), { notOpened: j + 1 })],
      ] as const)
        for (let j = 0; j < (how === "closed" ? 4 : 9); j++) {
          const e = d0.clone();
          const x = await relaunch(e, make(e, j), order, `erase killed at ${k}, ${order}, then ${how} at ${j}`);
          assert.ok(!x.seen.some((y) => y.includes("OLD")), x.say);
          const last = await relaunch(e, new IosStorage(e), order, x.say);
          assert.ok(!last.seen.some((y) => y.includes("OLD")) && !hasOldKept(e), x.say);
          for (const key of x.saved) if (key !== "log") assert.match(e.text(key)!, /NEW/, x.say);
          if (x.saved.includes("log")) assert.ok(last.a.log.snapshot().data.length, x.say);
        }
    }
  }
  assert.ok(stops >= 8, `${stops}`);
});
/** From before the erase; a note typed since is not. */
const hasOldKept = (d: Disk) => /OLD/.test(texts(d));

test("S-347: preferences do not wait for the case records, and a case key is refused through the shared storage", async () => {
  const raw = new IosStorage(await filled());
  const a = await app(raw);
  a.storage.caseLoad = () => new Promise(() => {});
  await a.stores[2].load();
  assert.deepEqual(a.stores[2].snapshot().data, ["OLD"]);
  await assert.rejects(a.storage.getItem(recordKey(1)));
  await assert.rejects(a.storage.multiGet([previousKey(1)]));
  await assert.rejects(a.storage.setItem(recordKey(1), "x"));
});

// ---- The app's own stores ----

test("S-347 (D-13): maybeSent is true while the records load, when they or the old filing store cannot be read, and for the label of an unreadable case", async (t) => {
  const d = await phone(3, { status: "ready" });
  const one = appStores(t, d).data;
  assert.equal(one.maybeSent(G(1)), true, "not loaded");
  await one.caseRecords.load();
  assert.equal(one.maybeSent(G(1)), false);
  harm(d, recordKey(1), "field");
  const two = appStores(t, d).data;
  await two.caseRecords.load();
  assert.deepEqual([two.maybeSent(G(1)), two.maybeSent(G(2))], [true, false]);
  d.manifest[MARKER] = '{"version":2}';
  const three = appStores(t, d).data;
  await three.caseRecords.load();
  assert.equal(three.maybeSent(G(2)), true, "the whole record store");
  const old = await oldPhone({ pages: [], log: [row(G(1))], trash: [], filing: { [G(1)]: { status: "ready" } } });
  old.manifest[OLD_KEYS.filing] = "{";
  const four = appStores(t, old).data;
  await four.caseRecords.load();
  assert.deepEqual([four.caseRecords.onOld, four.maybeSent(G(1))], [true, true], "the old filing store");
});

test("S-347: the demo scene: seeded as the shipped build kept it, moved and relaunched, and loaded again on a phone that has moved", async (t) => {
  const values = scene("demo", "2026-12-22");
  const d = new Disk();
  const s = new IosStorage(d);
  for (const [k, v] of Object.entries(values)) await s.setItem(k, v);
  const data = (key: string) => JSON.parse(values[key] ?? "null")?.data;
  const want: CaseLists = { pages: data(OLD_KEYS.pages), log: data(OLD_KEYS.log), trash: data(OLD_KEYS.trash) ?? [], filing: data(OLD_KEYS.filing) ?? {} };
  assert.ok(want.pages.length && want.log.length);
  assert.equal(same((await launch(d)).lists()), same(want));
  assert.equal(same((await launch(d)).lists()), same(want));
  // features/dev/SeedLoader.tsx: recoverWith on each list, in the order of allStores.
  const { data: app2 } = appStores(t, await phone(5));
  for (const { store } of app2.allStores) {
    if (!(Object.values(OLD_KEYS) as string[]).includes(store.key)) continue;
    await store.load();
    if (values[store.key]) await store.recoverWith(JSON.parse(values[store.key]).data);
    else if ((await store.raw()) !== null) await store.startFresh();
  }
  const [pages, log, trash, filing] = [app2.workspaceStore, app2.acgmeCaseStore, app2.trashStore, app2.filingStore].map((x) => x.snapshot().data);
  assert.equal(same({ pages, log, trash, filing } as CaseLists), same(want));
});
void [byWord, heldBy, DAY];
