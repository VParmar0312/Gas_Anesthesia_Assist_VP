/**
 * ADR-007 §13 (S-347): today's store tests of the filing, delete, restore and sample rules, run again with the four case
 * stores as views over one record per case. The files are run as they are: only `Store` is replaced, by a view for the
 * lists of cases. The test's own storage is given each changed list in the old form before its records are written, so a
 * write that a test refuses is refused here too, and a test that opens the same storage again moves it.
 */
import { createRequire } from "node:module";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readyToFile } from "../content/acgme/batch";
import { isFilingStates, type FilingState } from "../content/acgme/filingStatus";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { isTrash } from "../content/acgme/trash";
import { isGasCases } from "../content/caseWorkspace";
import { emptyLists, listsOf, MARKER, recordNumber, type CaseLists, type Part, type StoredCase } from "../content/storedCase";
import * as change from "../services/caseChange";
import { openCases, type CaseRecords } from "../services/caseRecords";
import { previousFilings, resetFilings } from "../services/filingRestore";
import { GasStorage } from "../services/gasStorage";
import * as real from "../services/store";
import { bin, filed, launch, NOW, oldPhone, OLD_KEYS, page, row } from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";

const PARTS = new Map<unknown, Part>([[isGasCases, "pages"], [isAcgmeCases, "log"], [isTrash, "trash"], [isFilingStates, "filing"]]);
/** One launch over a test's own storage. A second store for the same list is a relaunch. */
type Run = { disk: Disk; names: Map<Part, { name: string; initial: unknown }>; records: CaseRecords; onRecords: () => number };
const runs = new Map<real.KeyValue, Run>();
let views = 0;

function start(kv: real.KeyValue, disk: Disk): Run {
  const names = new Map<Part, { name: string; initial: unknown }>();
  const listsIn = (pairs: [string, string][] = []) => {
    const all = new Map(disk.keys().map((k) => [k, disk.text(k)!]));
    for (const [k, text] of pairs) all.set(k, text);
    return listsOf(
      new Map([...all].flatMap(([k, text]) => (recordNumber(k)?.previous === false ? [[recordNumber(k)!.n, JSON.parse(text) as StoredCase]] : []))),
    ).lists;
  };
  const raw = new IosStorage(disk);
  const { multiSet, getAllKeys } = raw;
  raw.getAllKeys = async () => {
    // What the test put in its storage is the phone of the build before.
    if (!disk.keys().includes(MARKER))
      for (const [part, { name, initial }] of names) {
        const text = await kv.getItem(name);
        if (text !== null || Object.keys(initial as object).length)
          await multiSet([[OLD_KEYS[part], text ?? JSON.stringify({ version: 1, data: initial })]]);
      }
    return getAllKeys();
  };
  raw.multiSet = async (pairs) => {
    if (disk.keys().includes(MARKER) && pairs.some(([k]) => recordNumber(k)?.previous === false)) {
      const [was, now] = [listsIn(), listsIn(pairs)];
      for (const [part, { name }] of names)
        if (JSON.stringify(was[part]) !== JSON.stringify(now[part])) {
          await kv.setItem(`${name}:previous`, JSON.stringify({ version: 1, data: was[part] }));
          await kv.setItem(name, JSON.stringify({ version: 1, data: now[part] }));
        }
    }
    return multiSet(pairs);
  };
  const records = openCases(new GasStorage(raw));
  return { disk, names, records, onRecords: () => disk.keys().filter(recordNumber).length };
}
class StoreOrView<T> {
  constructor(...args: ConstructorParameters<typeof real.Store<T>>) {
    const [kv, name, initial, validate] = args;
    const part = PARTS.get(validate);
    if (!part) return new real.Store<T>(...args) as never;
    let run = runs.get(kv);
    if (!run || run.names.has(part)) runs.set(kv, (run = start(kv, run?.disk ?? new Disk())));
    run.names.set(part, { name, initial });
    views++;
    const view = run.records.view(part);
    recordsOf.set(view, run.records);
    return view as never;
  }
}

/**
 * S-348: an action over these views is one change of the records, as in the app. A list the test did not name is left as
 * it is and read as empty, as over the stores.
 */
const recordsOf = new Map<unknown, CaseRecords>();
const casesOverViews: typeof change.casesOver = (stores) => {
  const records = Object.values(stores).map((s) => recordsOf.get(s)).find(Boolean);
  if (!records) return change.casesOver(stores);
  const without = (["pages", "log", "trash", "filing"] as Part[]).filter((p) => !stores[p]);
  const swap = <T extends CaseLists>(to: T, from: CaseLists): T => ({ ...to, ...Object.fromEntries(without.map((p) => [p, from[p]])) });
  return {
    load: () => records.load(),
    change: (fn) =>
      records.change((now) => {
        const done = fn(swap(now, emptyLists()));
        return { ...done, next: swap(done.next, now) };
      }),
  };
};

/**
 * ADR-007 §2.1, §16: a view has no previous copy of a whole list, so "Restore previous" has nothing to bring back. These
 * two go through it; what they guard is tested for the views below.
 */
const PREVIOUS_LIST = new Set([
  "S-238: Reset ACGME filing status, and Restore previous, leave 0 ready",
  "S-238: after a Reset, nothing Restore previous brings back is ready: a case from the log, from Trash or a page",
]);
const load = createRequire(__filename);
const runner = load("node:test") as { test: typeof test };
const plain = runner.test;
let left = 0;
runner.test = ((name: string, run: () => Promise<void>) =>
  PREVIOUS_LIST.has(name) ? void left++ : plain(name, run)) as unknown as typeof test;
const module_ = load.cache[load.resolve("../services/store")]!;
const changes = load.cache[load.resolve("../services/caseChange")]!;
module_.exports = { ...real, Store: StoreOrView };
changes.exports = { ...change, casesOver: casesOverViews };
for (const file of ["filing-attempt", "log-integrity-s4x2", "log-truth-s376", "log-trash-links", "filing-held-s238", "sample-case", "trash"])
  describe(`over the case records: ${file}`, () => void load(`./${file}.test`));
module_.exports = real;
changes.exports = change;
runner.test = plain;

test("S-347: the tests above ran over views, and the views wrote records", () => {
  assert.ok(views > 60, `${views}`);
  assert.ok([...runs.values()].filter((r) => r.onRecords() > 0).length > 30);
});

test("S-347 (S-238): over the views, Reset ACGME filing status holds every case, and Restore previous has nothing to bring back", async () => {
  assert.equal(left, PREVIOUS_LIST.size);
  const states = { "G-AAAAA": filed(), "G-BBBBB": { status: "ready" } as FilingState };
  const a = await launch(await oldPhone({ pages: [page("p1", "G-AAAAA")], log: [row("G-AAAAA"), row("G-BBBBB")], trash: [bin("G-CCCCC")], filing: states }));
  const stores = { filing: a.filing, log: a.log, workspace: a.pages, trash: a.trash };
  await resetFilings(stores, NOW);
  const b = await launch(a.disk);
  assert.deepEqual(["G-AAAAA", "G-BBBBB", "G-CCCCC"].map((id) => b.lists().filing[id]?.status), ["held", "held", "held"]);
  assert.deepEqual(readyToFile(b.lists().log, b.lists().filing, new Map(), "2026-12-22"), []);
  await assert.rejects(previousFilings(stores, NOW), { message: "No previous backup is available." });
  for (const v of [a.log, a.pages, a.trash]) await assert.rejects(v.recoverPrevious(), { message: "No previous backup is available." });
  assert.deepEqual((await launch(a.disk)).lists().filing, b.lists().filing);
});
