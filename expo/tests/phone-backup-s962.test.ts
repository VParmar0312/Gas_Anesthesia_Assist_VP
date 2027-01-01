/**
 * S-962 (D-152, D-13): the cases are in the phone's own backup, so a phone can be set up from one that is older than what
 * was filed since. Such a phone holds every case that was not sent in it, and each one logged again, until the ACGME list
 * is checked. The storage is a model of iOS (tests/helpers/iosStorage.ts). Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import { isHeld, type FilingState } from "../content/acgme/filingStatus";
import type { CaseLists } from "../content/storedCase";
import { eraseGas } from "../services/account";
import { openCases } from "../services/caseRecords";
import { GasStorage } from "../services/gasStorage";
import { bin, byWord, filed, later, NOW, oldPhone, page, row, submitted } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { fileText } from "./helpers/source";

/** One launch on an iPhone whose native part leaves `out` out of its backups; `can`: it is able to. */
async function open(disk: Disk, { at = NOW, can = true, raw = new IosStorage(disk) } = {}) {
  const out = new Set<string>();
  const storage = new GasStorage(raw);
  storage.leaveOut = (key) => can && disk.files.has(key) && !!out.add(key);
  const records = openCases(storage, () => at);
  const views = { pages: records.view("pages"), log: records.view("log"), trash: records.view("trash"), filing: records.view("filing") };
  /** What the screens are given, from the first time on. */
  const shown: CaseLists["filing"][] = [];
  views.filing.subscribe(() => shown.push(views.filing.snapshot().data));
  const lists = (): CaseLists => ({ pages: views.pages.snapshot().data, log: views.log.snapshot().data, trash: views.trash.snapshot().data, filing: views.filing.snapshot().data });
  /** What Ready to file held at each telling, of any of the lists. */
  const ready = () => readyToFile(lists().log, lists().filing, new Map(), "2026-12-31").map((c) => c.caseId);
  const offered: number[] = [];
  for (const v of Object.values(views)) v.subscribe(() => offered.push(ready().length));
  await records.load();
  return { disk, raw, storage, records, ...views, lists, shown, out, offered, ready };
}
const OWN = "gas:this-phone:v1";
const byLetters = (i: number) => "CDFGHJKLM"[Math.floor(i / 9)] + "CDFGHJKLM"[i % 9];
/** A phone set up from the backup made of this disk: the file left out is not there, its key still is. */
function fromBackup(disk: Disk, out: Iterable<string> = [OWN]) {
  const d = disk.clone();
  for (const key of out) d.files.delete(key);
  return d;
}
/** Logged: 2 and 3 not sent, 4 filed, 5 submitted, 6 on ACGME by word. 7 is in Trash; not logged: 8 of today, 9 of next week. */
async function used() {
  const a = await open(new Disk());
  await a.log.update(() => [2, 3, 4, 5, 6].map((n) => row(`G-CASE${n}`)));
  await a.filing.update(() => ({ "G-CASE2": { status: "ready" }, "G-CASE4": filed(), "G-CASE5": submitted, "G-CASE6": byWord }) as Record<string, FilingState>);
  await a.trash.update(() => [bin("G-CASE7")]);
  await a.pages.update(() => [page("p1", "G-CASE8", false, "2026-12-22"), page("p2", "G-CASE9", false, "2026-12-29")]);
  return a;
}

test("S-962: a phone set up from its own backup offers no case that may have been filed since; what was sent stays as it was", async () => {
  const a = await used();
  assert.deepEqual(a.ready().sort(), ["G-CASE2", "G-CASE3"]);
  assert.deepEqual([...a.out], [OWN]);
  const b = await open(fromBackup(a.disk, a.out), { at: later(3) });
  assert.deepEqual(b.ready(), []);
  const { filing } = b.lists();
  assert.deepEqual(Object.keys(filing).filter((id) => isHeld(filing[id])).sort(), ["G-CASE2", "G-CASE3", "G-CASE7", "G-CASE8"]);
  assert.deepEqual([filing["G-CASE4"], filing["G-CASE5"], filing["G-CASE6"], filing["G-CASE9"]], [filed(), submitted, byWord, undefined]);
  // Never shown as ready, not even for a moment.
  assert.ok(b.shown.length > 0 && b.shown.every((f) => isHeld(f["G-CASE2"]) && isHeld(f["G-CASE3"])));
  assert.equal(b.lists().log.length, 5, "every case is there");
});

test("S-962: held once: after the resident's answer the case is ready at every later launch, on that phone and its next one", async () => {
  const b = await open(fromBackup((await used()).disk), { at: later(3) });
  await b.filing.update((s) => ({ ...s, "G-CASE2": { status: "ready" } }));
  const again = await open(b.disk, { at: later(4) });
  assert.deepEqual(again.ready(), ["G-CASE2"]);
  assert.deepEqual((await open(fromBackup(b.disk), { at: later(5) })).ready(), []);
});

test("S-962: a case filed after the backup is not on the new phone; logged again there it is held, and one of a later day is not", async () => {
  const b = await open(fromBackup((await used()).disk), { at: later(3) });
  await b.log.update((v) => [...v, row("G-CASEX", "2026-12-24"), row("G-LATER", "2026-12-28")]);
  assert.ok(isHeld(b.lists().filing["G-CASEX"]));
  assert.deepEqual(b.ready(), ["G-LATER"]);
});

test("S-962: the phone itself holds nothing: at each launch, after the update that brings this, and where nothing can be left out", async () => {
  const a = await used();
  for (let i = 0; i < 3; i++) assert.deepEqual((await open(a.disk)).ready().sort(), ["G-CASE2", "G-CASE3"]);
  // A build before this one kept no mark, and its backups had no cases.
  const older = a.disk.clone();
  for (const key of [OWN, "gas:phone-mark:v1"]) {
    older.files.delete(key);
    delete older.manifest[key];
  }
  assert.deepEqual((await open(older)).ready().sort(), ["G-CASE2", "G-CASE3"]);
  assert.deepEqual((await open(fromBackup(older))).ready(), [], "marked by that launch");
  const none = await open(new Disk(), { can: false });
  await none.log.update(() => [row("G-CASE2")]);
  assert.ok(!none.disk.keys().some((k) => /phone/.test(k)));
  assert.deepEqual((await open(none.disk, { can: false })).ready(), ["G-CASE2"]);
});

test("S-962: cut short at any step, the launch after the backup or the next one holds them; none is ever offered", async () => {
  const start = fromBackup((await used()).disk);
  for (let k = 0; ; k++) {
    const disk = start.clone();
    const raw = new IosStorage(disk, k);
    const cut = await open(disk, { raw, at: later(3) });
    assert.deepEqual(cut.ready(), [], `killed at ${k}`);
    assert.deepEqual((await open(disk, { at: later(3) })).ready(), [], `the launch after, killed at ${k}`);
    if (!raw.dead) break;
  }
  // A full phone: nothing can be saved, and the cases are held all the same, now and at the next launch.
  const full = start.clone();
  const refused = await open(full, { raw: new IosStorage(full, Infinity, () => true), at: later(3) });
  assert.equal(refused.lists().log.length, 5);
  assert.deepEqual(refused.ready(), []);
  assert.deepEqual((await open(full, { at: later(3) })).ready(), []);
  // Only the cases refused: this phone must not be marked as their own, or the next launch would offer them (D-13).
  const some = start.clone();
  const cases = new IosStorage(some, Infinity, (_step, _n, key) => key.startsWith("gas:case:v1:"));
  assert.deepEqual((await open(some, { raw: cases, at: later(3) })).ready(), []);
  assert.deepEqual((await open(some, { at: later(3) })).ready(), []);
});

test("S-962: with too many unreadable cases to open, the rest are held once those are removed, on a phone set up from a backup only", async () => {
  const a = await open(new Disk());
  const ids = Array.from({ length: 45 }, (_, i) => `G-${"CDFGHJKLM"[Math.floor(i / 9)]}${"CDFGHJKLM"[i % 9]}CDF`);
  await a.log.update(() => ids.map((id) => row(id)));
  for (const fromOld of [true, false])
    for (const all of [true, false]) {
      const disk = fromOld ? fromBackup(a.disk) : a.disk.clone();
      const keys = disk.keys().filter((k) => /^gas:case:v1:\d+$/.test(k)).sort().slice(0, 41);
      for (const key of keys) {
        if (disk.files.has(key)) disk.files.set(key, "{");
        else disk.manifest[key] = "{";
      }
      const b = await open(disk, { at: later(3) });
      const { unread, tooMany } = b.records.problems();
      assert.deepEqual([tooMany, unread.length, b.ready()], [true, 41, []]);
      await b.records.remove(unread.slice(0, all ? 41 : 1).map((u) => u.n));
      assert.equal(b.records.problems().tooMany, false);
      assert.equal(b.lists().log.length, 4);
      assert.deepEqual(b.ready().length, fromOld ? 0 : 4);
      assert.ok(!fromOld || (b.offered.length > 0 && b.offered.every((n) => n === 0)), "not for a moment");
      assert.equal((await open(disk, { at: later(4) })).ready().length, fromOld ? 0 : 4);
    }
});

test("S-962: whose phone it is cannot be read as the unreadable cases are removed: nothing is offered, and the next launch holds the rest", async () => {
  const a = await open(new Disk());
  await a.log.update(() => Array.from({ length: 45 }, (_, i) => row(`G-${"CDFGHJKLM"[Math.floor(i / 9)]}${"CDFGHJKLM"[i % 9]}CDF`)));
  const disk = fromBackup(a.disk);
  for (const key of disk.keys().filter((k) => /^gas:case:v1:\d+$/.test(k)).sort().slice(0, 41)) {
    if (disk.files.has(key)) disk.files.set(key, "{");
    else disk.manifest[key] = "{";
  }
  const mark = "gas:phone-mark:v1";
  const text = disk.files.get(mark) ?? disk.manifest[mark]!;
  disk.files.set(mark, text);
  disk.manifest[mark] = null;
  disk.bad.add(mark);
  const b = await open(disk, { at: later(3) });
  await b.records.remove(b.records.problems().unread.map((u) => u.n));
  assert.deepEqual([b.lists().log.length, b.ready(), b.records.problems().closed], [0, [], true]);
  disk.bad.delete(mark);
  const c = await open(disk, { at: later(4) });
  assert.deepEqual([c.lists().log.length, c.ready()], [4, []]);
});

test("S-962: an Erase begun at any moment of the removal keeps its lock: nothing is written for it while it runs", async () => {
  const phone = await open(new Disk());
  await phone.log.update(() => Array.from({ length: 42 }, (_, i) => row(`G-${byLetters(i)}CDF`)));
  let moments = 0;
  for (let at = 0; ; at++) {
    const disk = fromBackup(phone.disk);
    for (const key of disk.keys().filter((k) => /^gas:case:v1:\d+$/.test(k)).slice(0, 41)) disk.files.set(key, "{");
    const b = await open(disk);
    assert.equal(b.storage.lock, "many");
    let calls = 0, ended = false, lifted = 0;
    let erase: Promise<unknown> | undefined;
    b.raw.pause = async () => {
      if (erase && !ended && b.storage.lock === "open") lifted++;
      if (calls++ === at)
        erase = eraseGas(b.storage, { stores: [b.log], links: null, linkKeys: [], notifications: null }).then(() => (ended = true));
      await new Promise((r) => setImmediate(r));
    };
    await b.records.remove(b.records.problems().unread.map((u) => u.n)).catch(() => {});
    if (!erase) break;
    moments++;
    await erase;
    assert.equal(lifted, 0, `begun at call ${at}`);
  }
  assert.ok(moments > 5, String(moments));
});

test("S-962: this phone's own mark there and not readable: the cases are shown, held; only the mark in the backups leaves it open", async () => {
  const a = await used();
  const d = a.disk.clone();
  d.bad.add(OWN);
  const b = await open(d, { at: later(3) });
  assert.equal(b.records.problems().closed, false);
  assert.equal(b.lists().log.length, 5, "every case is shown");
  assert.deepEqual(b.ready(), []);
  assert.ok(isHeld(b.lists().filing["G-CASE2"]) && isHeld(b.lists().filing["G-CASE3"]));
  await b.filing.update((s) => ({ ...s, "G-CASE2": { status: "ready" } }));
  assert.deepEqual((await open(d, { at: later(4) })).ready(), ["G-CASE2"], "a new mark was made, so it asks once");
  // While its file stays unreadable, and no new one can be made: the same at each launch.
  const stuck = a.disk.clone();
  for (let i = 0; i < 2; i++) {
    stuck.bad.add(OWN);
    const c = await open(stuck, { raw: new IosStorage(stuck, Infinity, (_step, _n, key) => key === OWN), at: later(3) });
    assert.deepEqual([c.lists().log.length, c.ready()], [5, []]);
  }
  const doubt = a.disk.clone();
  const mark = "gas:phone-mark:v1";
  // As a file of its own, which alone can have a read error in this model.
  doubt.files.set(mark, doubt.manifest[mark]!);
  doubt.manifest[mark] = null;
  doubt.bad.add(mark);
  const e = await open(doubt, { at: later(3) });
  assert.deepEqual([e.lists().log.length, e.ready()], [0, []], "whose phone it is cannot be known");
});

test("S-962: a first launch cut short at any step does not take the phone for a new one", async () => {
  const start = (await used()).disk;
  for (const key of [OWN, "gas:phone-mark:v1"]) {
    start.files.delete(key);
    delete start.manifest[key];
  }
  for (let k = 0; ; k++) {
    const disk = start.clone();
    const raw = new IosStorage(disk, k);
    await open(disk, { raw });
    assert.deepEqual((await open(disk)).ready().sort(), ["G-CASE2", "G-CASE3"], `killed at ${k}`);
    if (!raw.dead) return;
  }
});

test("S-962: after Erase, a case logged before the next launch is held on a phone set up from the backup of that day", async () => {
  const a = await used();
  await eraseGas(a.storage, { stores: [a.pages, a.log, a.trash, a.filing], links: null, linkKeys: [], notifications: null });
  assert.deepEqual(a.disk.keys(), []);
  await a.log.update(() => [row("G-LATER")]);
  assert.deepEqual(a.ready(), ["G-LATER"]);
  assert.deepEqual((await open(a.disk)).ready(), ["G-LATER"]);
  assert.deepEqual((await open(fromBackup(a.disk))).ready(), []);
});

test("S-962: cases still in the four old stores are held too, whether they can be moved on the new phone or not", async () => {
  const disk = await oldPhone({ log: [row("G-CASE2"), row("G-CASE4")], filing: { "G-CASE4": filed() } });
  // No room for the records, so Gas stays on the old stores.
  const full = (d: Disk) => new IosStorage(d, Infinity, (step, _, key) => step === "file" && key.startsWith("gas:case-store:v1:probe"));
  const a = await open(disk, { raw: full(disk) });
  assert.deepEqual([a.records.onOld, a.ready()], [true, ["G-CASE2"]]);
  for (const room of [false, true]) {
    const d = fromBackup(disk);
    const b = await open(d, { raw: room ? undefined : full(d), at: later(3) });
    assert.deepEqual([b.records.onOld, b.ready(), b.lists().filing["G-CASE4"]], [!room, [], filed()]);
    // Another store's write is not kept waiting.
    await b.storage.setItem("gas:preferences:v1", "{}");
    await b.filing.update((s) => ({ ...s, "G-CASE2": { status: "ready" } }));
    assert.deepEqual((await open(d, { raw: room ? undefined : full(d), at: later(4) })).ready(), ["G-CASE2"]);
  }
});

test("S-962: the app asks its native part for it before any store is read", () => {
  assert.match(fileText("app/_layout.tsx"), /gasStorage\.leaveOut = keepOutOfPhoneBackup;\nvoid gasStorage\.ready\(\)/);
  assert.match(fileText("services/gasSystem.ts"), /keepOutOfPhoneBackup\?\.\(key\)\) === true/);
});
