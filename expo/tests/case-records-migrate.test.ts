/**
 * ADR-007 §5, §6.1, §8 (S-347): the move of the four old case stores to one record per case, over a model of the iOS
 * storage that is killed, refused or cannot read at each step. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { FilingState } from "../content/acgme/filingStatus";
import { deriveRequirements } from "../content/cases";
import { isSample } from "../content/sample";
import { emptyLists, MARKER, previousKey, recordKey, recordNumber, type CaseLists } from "../content/storedCase";
import { finishLogged } from "../services/workspaceLog";
import { bin, byWord, DAY, filed, heldBy, later, launch, markerOf, NOW, oldPhone, oldTexts, OLD_KEYS, page, row, same, submitted, type Launch } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";

const today = "2026-12-22";
const PREFS = "gas:preferences:v1";
const sample = (id: string) => row(id, "2026-12-01", { sample: true } as Partial<AcgmeCase>);
/** Pages with and without a row, two with one label and two with one id, a label live and deleted, every filing state. */
const full: CaseLists = {
  pages: [
    page("p1", "G-AAAAA"),
    page("p2", "G-BBBBB", false),
    page("p3", "G-AAAAA", false),
    page("p4", "G-DDDDD", false),
    page("p4", "G-EEEEE"),
  ],
  log: ["G-CCCCC", "G-AAAAA", "G-EEEEE", "G-FFFFF", "G-HHHHH", "G-JJJJJ"].map((id, i) => row(id, `2026-12-0${i + 1}`)),
  trash: [bin("G-AAAAA"), bin("G-ZZZZZ", later(-3).toISOString(), { pageId: "p2", place: 1 })],
  filing: {
    "G-AAAAA": filed(),
    "G-CCCCC": submitted,
    "G-EEEEE": heldBy,
    "G-FFFFF": byWord,
    "G-HHHHH": { status: "ready" },
    "G-JJJJJ": { ...filed("M-2"), status: "changed" } as FilingState,
    "G-NOCASE": filed("M-3"),
  },
};
/** What a resident counts on: Ready to file (the badge is its length) and Progress. */
const counts = (l: CaseLists) => [readyToFile(l.log, l.filing, new Map(), today).map((c) => c.caseId), deriveRequirements([], l.log)];
const recordKeys = (d: Disk) => d.keys().filter(recordNumber);
/** A clean launch shows exactly these lists and names nothing. */
async function sound(d: Disk, lists: CaseLists, at = NOW) {
  const a = await launch(d, at);
  assert.equal(same(a.lists()), same(lists));
  assert.deepEqual([a.named(), a.records.problems().notComplete, a.log.snapshot().error], [[], 0, null]);
  return a;
}

test("S-347: the move gives the same cases, order, receipts, Trash, Ready to file and Progress, and leaves the old stores as they were", async () => {
  const d = await oldPhone(full);
  const before = oldTexts(d);
  const a = await sound(d, full);
  assert.deepEqual(counts(a.lists()), counts(full));
  assert.equal(oldTexts(d), before);
  assert.equal(a.records.onOld, false);
  const marker = markerOf(d)!;
  assert.equal(marker.state, "done");
  assert.equal(marker.moved, recordKeys(d).length);
  assert.equal(marker.movedAt, NOW.toISOString());
  // The next launch does not open an old store, and nothing is written.
  const b = await sound(d, full);
  assert.equal(b.raw.steps, 0);
  assert.ok(!b.raw.reads.some((k) => Object.values(OLD_KEYS).some((old) => k.startsWith(old))));
  // A log entry has its receipt beside it, and the page marked logged when two share its label.
  for (const k of recordKeys(d)) {
    const r = JSON.parse(d.text(k)!);
    if (r.log) assert.ok(r.filing?.[r.log.value.caseId], `${k}: no receipt beside its log entry`);
    if (r.log?.value.caseId === "G-AAAAA") assert.equal(r.page.value.id, "p1");
    assert.ok(d.text(k)!.length >= 1200);
  }
});

test("S-347: 1,000 cases move with the same lists, Ready to file and Progress", async () => {
  const ids = Array.from({ length: 1000 }, (_, i) => `G-${String(i).padStart(5, "0")}`);
  const lists: CaseLists = {
    pages: ids.slice(0, 300).map((id, i) => page(`p${i}`, id)),
    log: ids.map((id, i) => row(id, `2026-${String(1 + (i % 11)).padStart(2, "0")}-15`)),
    trash: ids.slice(0, 5).map((id) => bin(id)),
    filing: Object.fromEntries(ids.slice(0, 700).map((id, i) => [id, i % 2 ? filed(`M-${i}`) : submitted])),
  };
  const d = await oldPhone(lists);
  await launch(d);
  const a = await sound(d, lists);
  assert.deepEqual(counts(a.lists()), counts(lists));
});

test("S-347: killed after every single storage write, twice in a row: every case is there once and the old stores are untouched", async () => {
  const base = await oldPhone(full);
  const before = oldTexts(base);
  const free = (await launch(base.clone())).raw.steps;
  assert.ok(free > 10);
  for (let k = 0; k <= free; k++)
    for (const second of [0, 1, Math.floor(free / 2), Infinity]) {
      const d = base.clone();
      await launch(d, NOW, new IosStorage(d, k));
      if (second !== Infinity) await launch(d, NOW, new IosStorage(d, second));
      assert.equal(oldTexts(d), before, `killed at ${k}`);
      await sound(d, full);
      await sound(d, full);
      assert.equal(markerOf(d)?.state, "done");
      assert.equal(oldTexts(d), before);
    }
});

test("S-347: refused at every single storage write, Gas works on the old stores or on whole records, and a new case is kept", async () => {
  const base = await oldPhone(full);
  const free = (await launch(base.clone())).raw.steps;
  for (let k = 0; k < free; k++) {
    const d = base.clone();
    const a = await launch(d, NOW, new IosStorage(d, Infinity, (_, n) => n === k));
    assert.equal(same(a.lists()), same(full), `refused at ${k}`);
    if (a.records.onOld) assert.equal(a.records.problems().notMoved, "full");
    await a.log.update((v) => [...v, row("G-NEWWW")]);
    await a.storage.setItem(PREFS, "{}");
    await sound(d, { ...full, log: [...full.log, row("G-NEWWW")] });
  }
});

test("S-347: with no room for the records the move stops at the test for room and writes no record", async () => {
  const d = await oldPhone(full);
  const a = await launch(d, NOW, new IosStorage(d, Infinity, (step, _, key) => step === "file" && key.endsWith(":probe")));
  assert.equal(a.records.onOld, true);
  assert.deepEqual(recordKeys(d), []);
  assert.ok(!a.raw.sets.some(([k]) => recordNumber(k)));
  assert.equal(markerOf(d), null);
  await sound(d, full);
});

test("S-347: a record that reads back with another text stops the move, and Gas works on the old stores", async () => {
  const d = await oldPhone(full);
  const raw = new IosStorage(d);
  const get = raw.multiGet;
  raw.multiGet = async (keys, done) =>
    (await get(keys, done)).map(([k, v]) => [k, recordNumber(k) && v ? v.replace("Main OR", "Site B") : v] as const);
  const a = await launch(d, NOW, raw);
  assert.deepEqual([a.records.onOld, recordKeys(d), markerOf(d)], [true, [], null]);
  await sound(d, full);
});

test("S-347: the refused marker: `done` refused, then `old` refused 0 to 2 times and a kill at every step: every case there, none named", async () => {
  const base = await oldPhone(full);
  const free = await launch(base.clone());
  const at = free.raw.steps - 1;
  for (const times of [0, 1, 2])
    for (let k = at; k < at + 40; k++) {
      const d = base.clone();
      let left = 1 + times;
      const raw = new IosStorage(d, k, (step, n) => step === "manifest" && n >= at && left > 0 && !!left--);
      const a = await launch(d, NOW, raw);
      let saved = false;
      for (let i = 0; i < 4 && !saved; i++) {
        await a.storage.setItem(PREFS, `{"i":${i}}`).catch(() => {});
        saved = await a.log.update((v) => [...v, row("G-NEWWW")]).then(() => true, () => false);
      }
      const b = await launch(d);
      const has = b.lists().log.some((c) => c.caseId === "G-NEWWW");
      if (saved) assert.ok(has, `${times} refusals, killed at ${k}: a saved case is missing`);
      assert.equal(same({ ...b.lists(), log: b.lists().log.filter((c) => c.caseId !== "G-NEWWW") }), same(full));
      assert.deepEqual([b.named(), b.records.problems().notComplete], [[], 0]);
      if (!raw.dead) break;
    }
});

test("S-347: one label live and deleted, identical or different, and an old Trash entry of a page keep their places", async () => {
  for (const more of [{}, { case: row("G-AAAAA", "2026-11-11") }]) {
    const lists: CaseLists = { ...emptyLists(), log: [row("G-AAAAA")], trash: [bin("G-AAAAA", NOW.toISOString(), more)], filing: { "G-AAAAA": filed() } };
    const d = await oldPhone(lists);
    await sound(d, lists);
    assert.equal(recordKeys(d).length, 1);
  }
});

test("S-347: an old store that cannot be read stops the move; its writes stay blocked and the others save; Reset lets the next launch move", async () => {
  for (const how of ["damaged", "error", "gone", "only previous"] as const) {
    const d = await oldPhone(full);
    // Long enough to have a file of its own.
    assert.ok(d.files.has(OLD_KEYS.log));
    if (how === "damaged") d.files.set(OLD_KEYS.log, "{".padEnd(2000));
    if (how === "error") d.bad.add(OLD_KEYS.log);
    if (how === "gone") d.files.delete(OLD_KEYS.log);
    if (how === "only previous") delete d.manifest[OLD_KEYS.log];
    const trash = d.text(OLD_KEYS.trash);
    const a = await launch(d);
    assert.equal(a.records.onOld, true, how);
    assert.equal(a.records.problems().notMoved, "unreadable");
    assert.ok(a.log.snapshot().error);
    assert.equal(a.pages.snapshot().error, null);
    assert.deepEqual(recordKeys(d), []);
    // A second read of a lost file gives nothing: Gas must not take that for an empty log.
    await assert.rejects(a.log.update((v) => [...v, row("G-NEWWW")]));
    await a.pages.update((v) => [...v, page("p9", "G-NEWWW", false)]);
    assert.equal(d.text(OLD_KEYS.trash), trash);
    await a.log.recoverPrevious();
    assert.equal(same({ ...a.lists(), pages: full.pages }), same(full), "the match changes no entry, Trash or filing");
    // S-552: the log that is back is matched with its pages at once, as a launch of a sound phone does.
    const pages = [...full.pages, page("p9", "G-NEWWW", false)];
    const b = await launch(await oldPhone({ ...full, pages }));
    await finishLogged(b.cases, NOW);
    assert.match(b.lists().pages[0].history.at(-1)!.added, /this page had date 1 Dec 2026$/);
    await sound(d, b.lists());
  }
});

test("S-347: the sample moves with its page and still never counts or files", async () => {
  const lists: CaseLists = { ...emptyLists(), pages: [{ ...page("s", "G-SAMPL"), draft: sample("G-SAMPL") }], log: [sample("G-SAMPL"), row("G-AAAAA")] };
  const a = await sound(await oldPhone(lists), lists);
  assert.equal(a.lists().log.filter(isSample).length, 1);
  assert.deepEqual(counts(a.lists()), counts(lists));
});

test("S-347: a new phone has no marker until its first case, and then one", async () => {
  const d = new Disk();
  const a = await launch(d);
  assert.deepEqual([d.keys(), a.records.onOld, a.log.snapshot().loaded], [[], false, true]);
  await a.log.update((v) => [...v, row("G-AAAAA")]);
  assert.deepEqual(markerOf(d), { version: 1, state: "done" });
  await sound(d, { ...emptyLists(), log: [row("G-AAAAA")] });
});

test("S-347: records whose marker was lost are never moved over; what the marker held is taken as unknown", async () => {
  const d = await oldPhone(full);
  const a = await launch(d);
  await a.log.update((v) => [...v, row("G-NEWWW")]);
  delete d.manifest[MARKER];
  const b = await sound(d, { ...full, log: [...full.log, row("G-NEWWW")] });
  assert.deepEqual(markerOf(d)?.removed, { day: "2026-12-23", all: true });
  // Not known: did an unreadable case leave with the marker? So a new case dated by then is held.
  await b.log.update((v) => [...v, row("G-LATER")]);
  assert.equal(b.lists().filing["G-LATER"]?.status, "held");
  // Never moved, so never removed on day 30.
  await launch(d, later(40));
  assert.ok(d.text(OLD_KEYS.log));
});

test("S-347 (D-13): the marker is lost and no changed case can be read: nothing is moved again, and a sent case is never ready", async () => {
  const ready = (a: Launch) => readyToFile(a.lists().log, a.lists().filing, new Map(), today).map((c) => c.caseId);
  for (const ids of [["G-AAAAA", "G-BBBBB"], ["G-AAAAA"]])
    for (const how of ["error", "damaged", "error, and its previous copy too", "record not listed", "removed"] as const) {
      const d = await oldPhone({ log: ids.map((id) => row(id)) });
      const before = oldTexts(d);
      const a = await launch(d);
      await a.filing.update((f) => ({ ...f, "G-AAAAA": submitted }));
      if (how === "damaged") d.files.set(recordKey(1), "{".padEnd(1200));
      else if (how === "record not listed") delete d.manifest[recordKey(1)];
      else if (how === "removed") {
        // A damaged text with no label, so Remove leaves no receipt and only its copy says that Gas had moved.
        for (const k of [recordKey(1), previousKey(1)]) d.files.set(k, "{".padEnd(1200));
        await (await launch(d)).records.remove([1]);
      } else d.bad.add(recordKey(1));
      if (how === "error, and its previous copy too") d.bad.add(previousKey(1));
      delete d.manifest[MARKER];

      const what = `${ids.length} cases, ${how}`;
      for (const b of [await launch(d), await launch(d)]) {
        assert.deepEqual(ready(b), ids.slice(1), what);
        assert.deepEqual(b.named(), how === "removed" ? [] : [1], what);
        assert.deepEqual(markerOf(d)?.removed, { day: "2026-12-23", all: true }, what);
      }
      const b = await launch(d);
      await b.log.update((v) => [...v, row("G-AAAAA")]);
      assert.equal(b.lists().filing["G-AAAAA"]?.status, "held", `${what}: added again`);
      assert.equal(oldTexts(d), before);
    }
});

test("S-347: a move cut short before its marker, with a record that cannot be read, is still done again", async () => {
  for (const how of ["error", "damaged"] as const) {
    const d = await oldPhone(full);
    await launch(d);
    delete d.manifest[MARKER];
    if (how === "error") d.bad.add(recordKey(1));
    else d.files.set(recordKey(1), "{".padEnd(1200));
    await sound(d, full);
    assert.equal(markerOf(d)?.removed, undefined);
  }
});

test("S-347: a marker of an unknown state or version is not touched and every case write is refused", async () => {
  for (const text of ['{"version":2,"state":"done"}', '{"version":1,"state":"packed"}', "not json"]) {
    const d = await oldPhone(full);
    await launch(d);
    d.manifest[MARKER] = text;
    const before = JSON.stringify([d.manifest, [...d.files]]);
    const a = await launch(d);
    assert.ok([a.pages, a.log, a.trash, a.filing].every((v) => v.snapshot().error));
    await assert.rejects(a.log.update((v) => [...v, row("G-NEWWW")]));
    assert.equal(JSON.stringify([d.manifest, [...d.files]]), before);
  }
});

test("S-347: the old stores go 30 days after the move, not before, and a removal killed at each step finishes", async () => {
  const moved = await oldPhone(full);
  await moved.keys();
  const s = new IosStorage(moved);
  await s.setItem(`${OLD_KEYS.log}:recovery:${NOW.getTime() - DAY}`, "an older copy".padEnd(1300));
  await launch(moved);
  // A copy made after the move holds records, so it stays.
  const s2 = new IosStorage(moved);
  await s2.setItem(`${OLD_KEYS.log}:recovery:${NOW.getTime() + DAY}`, "a newer copy".padEnd(1300));
  const olds = (d: Disk) => d.keys().filter((k) => Object.values(OLD_KEYS).some((old) => k.startsWith(old)));
  const kept = [`${OLD_KEYS.log}:recovery:${NOW.getTime() + DAY}`];
  await launch(moved, new Date(NOW.getTime() + 30 * DAY - 1));
  assert.equal(olds(moved).length, 10);
  const free = await launch(moved.clone(), later(30));
  assert.deepEqual(olds(free.disk), kept);
  for (let k = 0; k <= free.raw.steps; k++) {
    const d = moved.clone();
    await launch(d, later(30), new IosStorage(d, k));
    await sound(d, full, later(30));
    assert.deepEqual(olds(d), kept, `killed at ${k}`);
  }
});

test("S-347 (§8): an old store that cannot be read on day 30 keeps all of them, and they go at the next launch that can", async () => {
  const d = await oldPhone(full);
  await launch(d);
  const before = oldTexts(d);
  d.bad.add(OLD_KEYS.log);
  const a = await launch(d, later(31));
  assert.deepEqual([oldTexts(d), a.records.problems().olderBuild], [before, false]);
  d.bad.clear();
  await launch(d, later(31));
  assert.equal(d.text(OLD_KEYS.log), undefined);
});

test("S-347: an old store that an older build changed, or a case that cannot be read, keeps the old stores past day 30", async () => {
  const changed = await oldPhone(full);
  await launch(changed);
  const older = new IosStorage(changed);
  await older.setItem(OLD_KEYS.log, JSON.stringify({ version: 1, data: [...full.log, row("G-OLDER")] }));
  const a = await launch(changed, later(31));
  assert.equal(a.records.problems().olderBuild, true);
  assert.ok(changed.text(OLD_KEYS.log)!.includes("G-OLDER") && changed.text(OLD_KEYS.pages));

  for (const how of ["damaged", "gone"] as const) {
    const d = await oldPhone(full);
    await launch(d);
    if (how === "damaged") d.files.set(recordKey(1), "{".padEnd(1300));
    else d.files.delete(recordKey(1));
    const b = await launch(d, later(31));
    assert.deepEqual(b.named(), [1], how);
    assert.ok(d.text(OLD_KEYS.log));
  }
  assert.equal(changed.keys().some((k) => k === previousKey(1)), false);
});
