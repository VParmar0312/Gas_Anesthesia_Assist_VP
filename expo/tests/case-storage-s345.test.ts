/**
 * S-345: scripts/case-storage.js, the one place in scripts/ that knows where cases are stored (ADR-007 sections 3 to 5),
 * and the parts of scripts/kill-test.py that need no simulator. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { SCENE_KEYS } from "../content/devScenes";
import * as made from "./helpers/cases";
import { Disk, IosStorage } from "./helpers/iosStorage";
import { acgmeCaseStore, filingStore, trashStore, workspaceStore } from "../services/data";

type Part = "pages" | "log" | "trash" | "filing";
type Data = any;
type Api = {
  source(): "records" | "old"; read(p: Part): Data; readOr(p: Part, none?: unknown): Data; raw(p: Part): string | null;
  write(p: Part, data: unknown): void; summary(): Data;
};
type Page = { evaluate(x: unknown): Promise<unknown>; waitForFunction(x: unknown, arg: unknown, o: unknown): Promise<unknown> };
type Storage345 = {
  KEYS: { marker: string; record: string; old: Record<Part, string>; fields: Record<Part, string> };
  seed(map: Record<string, string | null>): Api;
  read(page: Page, p: Part): Promise<Data>; readOr(page: Page, p: Part, none: unknown): Promise<Data>;
  write(page: Page, p: Part, data: unknown): Promise<void>; source(page: Page): Promise<string>;
  refuseNextWrite(page: Page, p: Part): Promise<() => Promise<boolean>>;
};
const scripts = join(__dirname, "../../scripts");
const storage = createRequire(__filename)("../../scripts/case-storage.js") as Storage345;
const { KEYS, seed } = storage;

type Map345 = Record<string, string | null>;
const key = (n: number) => `gas:case:v1:${String(n).padStart(6, "0")}`;
const pack = (v: unknown) => JSON.stringify(v).padEnd(1200, " ");
const row = (caseId: string, site = "Main OR") => ({ caseId, site });
const page = (id: string, caseId: string, more = {}) => ({ id, draft: row(caseId), ...more });
const bin = (caseId: string, pageId?: string) => ({ case: row(caseId), deletedAt: "2026-12-20T12:00:00.000Z", pageId });
const sent = { status: "submitted" }, filed = { status: "filed" };
const marker = (more = {}) => JSON.stringify({ version: 1, state: "done", moved: 3, ...more });
const old = (): Map345 => ({
  [KEYS.old.pages]: JSON.stringify({ version: 1, data: [page("old", "G-OLD22")] }),
  [KEYS.old.log]: JSON.stringify({ version: 1, data: [row("G-OLD22")] }),
});
/** Three moved cases: A has a page, a log entry and a receipt; B is log only; C is a page with a deleted copy. */
const records = (more: Map345 = {}, mark = marker()): Map345 => ({
  ...old(), [KEYS.marker]: mark,
  [key(1)]: pack({ version: 1, page: { at: 1, value: page("a", "G-AAAA2") }, log: { at: 0, value: row("G-AAAA2") }, filing: { "G-AAAA2": filed }, later: 7 }),
  [key(2)]: pack({ version: 1, log: { at: 1, value: row("G-BBBB2") } }),
  [key(3)]: pack({ version: 1, page: { at: 0, value: page("c", "G-CCCC2") }, deleted: [{ at: 0, value: bin("G-CCCC2", "c") }] }),
  ...more,
});
const rec = (map: Map345, n: number) => JSON.parse(map[key(n)]!);
const labels = (list: { caseId: string }[]) => list.map((r) => r.caseId);

/** A page as Playwright gives it: the text runs in its own world, with a localStorage and nothing of this file. */
function fakePage(map: Map345) {
  const world = vm.createContext({});
  vm.runInContext(`class Storage { getItem(k) { return k in this ? this[k] : null; } setItem(k, v) { this[k] = String(v); } removeItem(k) { delete this[k]; } }
    var window = globalThis, localStorage = new Storage();`, world);
  const local = world.localStorage as Record<string, string> & { setItem(k: string, v: string): void };
  Object.assign(local, map);
  const evaluate = async (x: unknown) => {
    const out: unknown = vm.runInContext(typeof x === "string" ? x : `(${String(x)})()`, world);
    return out === undefined ? undefined : JSON.parse(JSON.stringify(out));
  };
  return { page: { evaluate, waitForFunction: evaluate } as Page, local, world };
}

test("no marker, or state old: the four old keys, even when records exist; a store never written is an error or the caller's value", () => {
  for (const mark of [null, JSON.stringify({ version: 1, state: "old" })]) {
    const map = records();
    if (mark) map[KEYS.marker] = mark; else delete map[KEYS.marker];
    const s = seed(map), was = { ...map };
    assert.equal(s.source(), "old");
    assert.deepEqual(labels(s.read("log")), ["G-OLD22"]);
    assert.throws(() => s.read("filing"), /no stored filing/);
    assert.deepEqual(s.readOr("filing", {}), {});
    s.write("log", [row("G-NEW22")]);
    assert.equal(map[KEYS.old.log], JSON.stringify({ version: 1, data: [row("G-NEW22")] }));
    assert.deepEqual({ ...map, [KEYS.old.log]: was[KEYS.old.log] }, was, "nothing else is written");
  }
  const damaged = seed({ ...old(), [KEYS.old.log]: "{not json" });
  assert.throws(() => damaged.readOr("log", []));
  assert.throws(() => seed({}).read("cases" as Part), /unknown case part/);
});

test("an old store that is listed with no text, or of which only the previous copy is listed, is an error, never empty", () => {
  for (const part of ["pages", "log", "trash", "filing"] as Part[]) {
    const k = KEYS.old[part], whole = old(), only = old();
    whole[k] = null;
    delete only[k];
    only[`${k}:previous`] = JSON.stringify({ version: 1, data: [] });
    for (const map of [whole, only]) {
      const was = { ...map }, s = seed(map);
      for (const call of [() => s.read(part), () => s.readOr(part, []), () => s.raw(part), () => s.write(part, [])])
        assert.throws(call, new RegExp(`stored ${part} cannot be read`));
      assert.deepEqual(map, was, "nothing is written");
      assert.deepEqual(s.summary().unread, [part]);
    }
  }
  // Never written is not lost; a text that is damaged is named too, and the other stores are still shown.
  assert.deepEqual(seed({}).summary().unread, []);
  const damaged = seed({ ...old(), [KEYS.old.log]: "{cut", [KEYS.old.filing]: JSON.stringify({ version: 1, data: { "G-OLD22": null } }) }).summary();
  assert.deepEqual([damaged.unread, damaged.pages.length], [["log", "filing"], 1]);
});

test("state done: the records, in their order, never the old keys", () => {
  const s = seed(records());
  assert.equal(s.source(), "records");
  assert.deepEqual(s.read("pages").map((c: Data) => c.id), ["c", "a"]);
  assert.deepEqual(labels(s.read("log")), ["G-AAAA2", "G-BBBB2"]);
  assert.deepEqual(s.read("trash"), [bin("G-CCCC2", "c")]);
  assert.deepEqual(s.read("filing"), { "G-AAAA2": filed });
  // No case yet: an empty list, not the old store's.
  const none = seed({ ...old(), [KEYS.marker]: JSON.stringify({ version: 1, state: "done" }) });
  assert.deepEqual([none.read("log"), none.read("filing")], [[], {}]);
  // Two copies of a receipt: the more advanced one counts.
  const twice = records({ [key(2)]: pack({ version: 1, log: { at: 1, value: row("G-BBBB2") }, filing: { "G-AAAA2": sent } }) });
  assert.deepEqual(seed(twice).read("filing"), { "G-AAAA2": filed });
});

test("a write changes only its record: the copy before it, padded, unknown fields kept, the old stores untouched", () => {
  const map = records(), was = { ...map }, s = seed(map);
  s.write("log", [row("G-AAAA2", "Site B"), row("G-BBBB2")]);
  assert.deepEqual(Object.keys(map).filter((k) => map[k] !== was[k]), [key(1), `${key(1)}:previous`]);
  assert.equal(map[`${key(1)}:previous`], was[key(1)]);
  assert.equal(map[key(1)]!.length, 1200);
  const now = rec(map, 1);
  assert.deepEqual([now.log, now.page, now.later], [{ at: 0, value: row("G-AAAA2", "Site B") }, { at: 1, value: page("a", "G-AAAA2") }, 7]);
  assert.match(now.savedAt, /^\d{4}-/);
  const same = { ...map };
  for (const part of ["pages", "log", "trash", "filing"] as Part[]) s.write(part, s.read(part));
  assert.deepEqual(map, same, "the same list writes nothing");
  // A new label in the same place is the same case.
  s.write("log", [row("G-AAAA2", "Site B"), row("G-ZZZZ2")]);
  assert.equal(rec(map, 2).log.value.caseId, "G-ZZZZ2");
});

test("a new part joins the record of its label, else gets the next number; receipts sit beside their log entry", () => {
  const map = records({}, marker({ moved: 5 })), s = seed(map);
  s.write("log", [...s.read("log"), row("G-CCCC2"), row("G-DDDD2")]);
  assert.deepEqual([rec(map, 3).log.at, rec(map, 6).log], [2, { at: 3, value: row("G-DDDD2") }], "numbered after moved");
  s.write("filing", { ...s.read("filing"), "G-DDDD2": sent, "G-LONE2": sent });
  assert.deepEqual([rec(map, 6).filing, rec(map, 7)?.filing], [{ "G-DDDD2": sent }, { "G-LONE2": sent }]);
  s.write("pages", [page("d", "G-DDDD2"), ...s.read("pages")]);
  assert.deepEqual(rec(map, 6).page.at, -1);
  assert.deepEqual(s.read("pages").map((c: Data) => c.id), ["d", "c", "a"]);
  // Between two rows; then the other way round.
  const log = s.read("log");
  s.write("log", [log[0], row("G-MMMM2"), ...log.slice(1)]);
  assert.equal(rec(map, 8).log.at, 0.5);
  s.write("log", s.read("log").reverse());
  assert.deepEqual(labels(s.read("log")), ["G-DDDD2", "G-CCCC2", "G-BBBB2", "G-MMMM2", "G-AAAA2"]);
  // The log entry goes; its receipt stays, as in the old stores.
  s.write("log", []);
  assert.deepEqual(s.read("filing"), { "G-AAAA2": filed, "G-DDDD2": sent, "G-LONE2": sent });
});

test("what leaves for good leaves no copy", () => {
  const map = records(), s = seed(map);
  s.write("log", [row("G-AAAA2")]);
  assert.deepEqual([key(2) in map, `${key(2)}:previous` in map], [false, false]);
  s.write("pages", [{ ...page("c", "G-CCCC2"), notes: "x" }, page("a", "G-AAAA2")]);
  assert.ok(`${key(3)}:previous` in map);
  s.write("trash", []); // a purge
  assert.equal(`${key(3)}:previous` in map, false);
  assert.equal(rec(map, 3).deleted?.length ?? 0, 0);
});

test("a record that cannot be read is an error by number, never an empty list or the old stores", () => {
  const bad: [string, Map345, string?][] = [
    ["not JSON", { [key(2)]: "{cut" }],
    ["another version", { [key(2)]: pack({ version: 2 }) }],
    ["a part with no place", { [key(2)]: pack({ version: 1, log: { value: row("G-BBBB2") } }) }],
    ["a page with no draft", { [key(2)]: pack({ version: 1, page: { at: 2, value: { id: "b" } } }) }],
    ["a page with no id", { [key(2)]: pack({ version: 1, page: { at: 2, value: { draft: row("G-BBBB2") } } }) }],
    ["a log entry with no label", { [key(2)]: pack({ version: 1, log: { at: 1, value: { site: "Main OR" } } }) }],
    ["a Trash entry with no case", { [key(2)]: pack({ version: 1, deleted: [{ at: 1, value: { deletedAt: "2026-12-20T12:00:00.000Z" } }] }) }],
    ...[{ status: "nonsense" }, { status: "toString" }, {}, "x", null].map((state): [string, Map345] =>
      [`a receipt ${JSON.stringify(state)}`, { [key(2)]: pack({ version: 1, log: { at: 1, value: row("G-BBBB2") }, filing: { "G-BBBB2": state } }) }]),
    ["a moved record with no text", { [key(2)]: null }],
    ["a label that is in the log twice", { [key(2)]: pack({ version: 1, log: { at: 1, value: row("G-AAAA2") } }) }],
  ];
  for (const [what, more] of bad) {
    const map = records(more), was = { ...map }, s = seed(map);
    for (const call of [() => s.read("log"), () => s.readOr("pages", []), () => s.write("log", [])])
      assert.throws(call, /cannot be read: 2$/, what);
    assert.deepEqual(map, was, what);
    assert.deepEqual(s.summary().unread, [2], what);
    assert.equal(s.summary().filing["G-BBBB2"], undefined, what);
  }
  const only: Map345 = records({ [`${key(2)}:previous`]: pack({ version: 1 }) });
  delete only[key(2)];
  assert.throws(() => seed(only).read("log"), /cannot be read: 2$/, "only its previous copy");
  const named: Map345 = records({}, marker({ unread: [2] }));
  assert.equal(seed(named).read("log").length, 2, "named in the marker and readable again");
  delete named[key(2)];
  assert.throws(() => seed(named).read("log"), /cannot be read: 2$/, "named in the marker, its key gone");
});

test("S-347: the same damaged records: the script names exactly the cases the app names, and reads the same lists from the others", async () => {
  const moved = await made.oldPhone({
    pages: [made.page("a", "G-AAAA2"), made.page("b", "G-BBBB2", false)],
    log: [made.row("G-AAAA2"), made.row("G-CCCC2")],
    trash: [made.bin("G-DDDD2")],
    filing: { "G-AAAA2": made.filed(), "G-CCCC2": made.submitted },
  });
  await made.launch(moved);
  const n = (part: string, label: string) =>
    [1, 2, 3, 4].find((i) => JSON.stringify(JSON.parse(moved.text(key(i))!)[part] ?? "").includes(label))!;
  const [log, page_, bin_] = [n("log", "G-AAAA2"), n("page", "G-BBBB2"), n("deleted", "G-DDDD2")];
  const set = (i: number, path: string, value: unknown) => (d: Disk) => {
    const r = JSON.parse(d.text(key(i))!);
    const steps = path.split(".");
    const last = steps.pop()!;
    steps.reduce((o, k) => o[k], r)[last] = value;
    d.files.set(key(i), pack(r));
  };
  const twice = (d: Disk) => new IosStorage(d).setItem(key(9), pack({ version: 1, log: { at: 9, value: made.row("G-AAAA2") } }));
  const harms: [string, (d: Disk) => unknown][] = [
    ["none", () => {}],
    ["cut short", (d) => d.files.set(key(log), "{cut".padEnd(1300))],
    ["file gone", (d) => d.files.delete(key(log))],
    ["key gone, previous listed", (d) => { d.manifest[`${key(2)}:previous`] = null; d.files.set(`${key(2)}:previous`, d.text(key(2))!); delete d.manifest[key(2)]; }],
    ["version", set(log, "version", 2)],
    ["no place", set(log, "log.at", null)],
    ["label", set(log, "log.value.caseId", 5)],
    ["date", set(log, "log.value.date", 20261201)],
    ["year", set(log, "log.value.yearInProgram", "2")],
    ["site", set(log, "log.value.site", null)],
    ["anesthesia", set(log, "log.value.anesthesia", "General")],
    ["note", set(log, "log.value.note", {})],
    ["page id", set(page_, "page.value.id", 1)],
    ["page draft", set(page_, "page.value.draft.attending", 1)],
    ["page checklist", set(page_, "page.value.checklist", {})],
    ["page dates", set(page_, "page.value.updatedAt", 1)],
    ["Trash date", set(bin_, "deleted.0.value.deletedAt", 1)],
    ["Trash case", set(bin_, "deleted.0.value.case.site", 1)],
    ["Trash place", set(bin_, "deleted.0.value.place", "1")],
    ["receipt status", set(log, "filing", { "G-AAAA2": { status: "sent" } })],
    ["receipt number", set(log, "filing", { "G-AAAA2": { ...made.filed(), acgmeCaseNumber: 5 } })],
    ["receipts not a map", set(log, "filing", [])],
    ["one label twice", twice],
    ["an empty record", (d) => d.files.set(key(bin_), pack({ version: 1 }))],
  ];
  for (const [what, harm] of harms) {
    const d = moved.clone();
    await harm(d);
    const map = Object.fromEntries(d.keys().map((k) => [k, d.text(k) ?? null]));
    const script = seed(map).summary();
    const app = await made.launch(d);
    assert.deepEqual(script.unread, app.named(), what);
    assert.equal(script.unread.length > 0, !["none", "an empty record"].includes(what), what);
    if (what === "one label twice") continue; // the script refuses to read lists from such a phone
    assert.deepEqual([script.log, script.trash, script.pages.map((p: Data) => p.id), Object.keys(script.filing).sort()],
      [labels(app.lists().log), labels(app.lists().trash.map((x) => x.case)), app.lists().pages.map((p) => p.id), Object.keys(app.lists().filing).sort()], what);
  }
});

test("a removal cut short, and a new record of which nothing is left, are no cases", () => {
  const cut = seed(records({ [key(2)]: null, [`${key(2)}:previous`]: null, [key(3)]: pack({ version: 1 }) }));
  assert.deepEqual([labels(cut.read("log")), cut.read("trash")], [["G-AAAA2"], []]);
  const lost = seed(records({ [key(4)]: null }));
  assert.equal(lost.read("log").length, 2);
  assert.deepEqual([lost.summary().unread, lost.summary().notComplete], [[], [4]]);
  assert.throws(() => seed(records({ [key(4)]: null }, marker({ unread: [4] }))).read("log"), /cannot be read: 4$/);
});

test("state erasing, an unknown state or version, and a marker that is not JSON: every call is an error and nothing is written", () => {
  for (const mark of [marker({ state: "erasing" }), marker({ state: "new" }), marker({ version: 2 }), "{cut", null]) {
    const map = records({}, "x"), was = { ...map, [KEYS.marker]: mark };
    map[KEYS.marker] = mark;
    const s = seed(map);
    for (const call of [() => s.source(), () => s.read("log"), () => s.readOr("log", []), () => s.raw("log"), () => s.write("log", []), () => s.summary()])
      assert.throws(call, /marker not usable/, String(mark));
    assert.deepEqual(map, was);
  }
});

test("in a page: the same calls, sent as text", async () => {
  for (const [map, source, log] of [[old(), "old", ["G-OLD22"]], [records(), "records", ["G-AAAA2", "G-BBBB2"]]] as [Map345, string, string[]][]) {
    const { page } = fakePage(map);
    assert.equal(await storage.source(page), source);
    assert.deepEqual(labels(await storage.read(page, "log")), log);
    await storage.write(page, "log", [row("G-NEW22")]);
    assert.deepEqual(labels(await storage.readOr(page, "log", [])), ["G-NEW22"]);
  }
  const { page } = fakePage(records({}, marker({ state: "erasing" })));
  await assert.rejects(storage.readOr(page, "log", []), /marker not usable: state erasing/);
});

test("a refused write fires once, on its own part, and says so; one that never came says so too", async () => {
  // Old store: another key and the previous copy pass.
  {
    const { page, local } = fakePage(old()), fired = await storage.refuseNextWrite(page, "log");
    local.setItem(KEYS.old.pages, "p"); local.setItem(`${KEYS.old.log}:previous`, "x");
    assert.equal(await fired(), false, "not yet");
    assert.throws(() => local.setItem(KEYS.old.log, "y"), /Synthetic write failure/);
    assert.equal(await fired(), true);
    local.setItem(KEYS.old.log, "z");
    assert.equal(local[KEYS.old.log], "z", "the next write is saved");
  }
  // Records: the old key, the previous copy, and a write that leaves the log entry as it is pass.
  {
    const map = records(), { page, local } = fakePage(map), fired = await storage.refuseNextWrite(page, "log");
    local.setItem(KEYS.old.log, "x"); local.setItem(`${key(1)}:previous`, map[key(1)]!);
    local.setItem(key(1), pack({ ...rec(map, 1), filing: { "G-AAAA2": sent } }));
    assert.equal(await fired(), false);
    assert.throws(() => local.setItem(key(1), pack({ ...rec(map, 1), log: { at: 0, value: row("G-AAAA2", "Site B") } })), /Synthetic write failure/);
    assert.equal(await fired(), true);
  }
  // A new phone: the marker is written just before the first record.
  {
    const { page, local } = fakePage({}), fired = await storage.refuseNextWrite(page, "log");
    local.setItem(KEYS.marker, marker({ moved: undefined }));
    assert.throws(() => local.setItem(key(1), pack({ version: 1, log: { at: 0, value: row("G-AAAA2") } })), /Synthetic write failure/);
    assert.equal(await fired(), true);
  }
  // Two armed on one page: each says only whether its own fired.
  {
    const { page, local } = fakePage(old());
    const log = await storage.refuseNextWrite(page, "log"), pages = await storage.refuseNextWrite(page, "pages");
    assert.throws(() => local.setItem(KEYS.old.log, "y"), /Synthetic write failure/);
    assert.deepEqual([await log(), await pages()], [true, false]);
    assert.throws(() => local.setItem(KEYS.old.pages, "y"), /Synthetic write failure/);
    assert.deepEqual([await log(), await pages()], [true, true]);
  }
  // Loaded again before it was asked: not known, so an error.
  {
    const { page, world } = fakePage(old()), fired = await storage.refuseNextWrite(page, "log");
    vm.runInContext("delete window.gasRefused", world);
    await assert.rejects(fired(), /loaded again/);
  }
});

test("the four old keys are the app's own, and only case-storage.js names them in scripts/", () => {
  assert.deepEqual(KEYS.old, { pages: workspaceStore.key, log: acgmeCaseStore.key, trash: trashStore.key, filing: filingStore.key });
  assert.deepEqual([KEYS.old.pages, KEYS.old.log, KEYS.old.filing], [SCENE_KEYS.workspace, SCENE_KEYS.cases, SCENE_KEYS.filing]);
  const text = (f: string) => readFileSync(join(scripts, f), "utf8");
  const files = readdirSync(scripts).filter((f) => /\.(js|py|sh)$/.test(f));
  assert.deepEqual(files.filter((f) => Object.values(KEYS.old).some((k) => text(f).includes(k))), ["case-storage.js"]);
  assert.equal(files.filter((f) => text(f).includes('require("./case-storage")')).length >= 19, true);
});

test("the scene loader writes the four case stores in one place", () => {
  const loader = readFileSync(join(__dirname, "../features/dev/SeedLoader.tsx"), "utf8");
  assert.match(loader, /const CASE_STORES = new Set<unknown>\(\[workspaceStore, acgmeCaseStore, trashStore, filingStore\]\);/);
  assert.match(loader, /for \(const \{ store \} of allStores\) if \(CASE_STORES\.has\(store\)\) await seedStore\(store, values\[store\.key\]\);/);
  assert.match(loader, /appLockStore as unknown\) \|\| CASE_STORES\.has\(store\)\) continue;/);
});

// ---- kill-test.py ----
const md5 = (k: string) => createHash("md5").update(k).digest("hex");
/** A storage folder as AsyncStorage writes it on iOS: short values in the manifest, long ones in a file each. */
function folder(map: Map345) {
  const dir = mkdtempSync(join(tmpdir(), "gas-kill-"));
  const manifest: Map345 = {};
  for (const [k, v] of Object.entries(map)) {
    manifest[k] = v !== null && v.length <= 1024 ? v : null;
    if (v !== null && v.length > 1024) writeFileSync(join(dir, md5(k)), v);
  }
  writeFileSync(join(dir, "manifest.json"), JSON.stringify(manifest));
  return dir;
}
const python = (args: string[], input = "") => spawnSync("python3", ["-B", ...args], { encoding: "utf8", input });
const load = `import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("kill_test", ${JSON.stringify(join(scripts, "kill-test.py"))})
k = importlib.util.module_from_spec(spec); spec.loader.exec_module(k)
`;

test("kill-test.py state: what a storage folder holds, old stores and records; an unfinished erase is an error", () => {
  const run = (map: Map345) => {
    const dir = folder(map);
    try { return python([join(scripts, "kill-test.py"), "state", "--dir", dir]); } finally { rmSync(dir, { recursive: true }); }
  };
  assert.equal(run(old()).status, 0);
  assert.match(run(old()).stdout, /^stored: old; case pages: G-OLD22 planned; log 1 \(1 labels\); Trash 0; filings none; not readable 0$/m);
  assert.match(run(records()).stdout, /^stored: records; case pages: G-CCCC2 planned, G-AAAA2 planned; log 2 \(2 labels\); Trash 1; filings \{'filed': 1\}; not readable 0$/m);
  const lost = run(records({ [key(2)]: null }));
  assert.match(lost.stdout, /not readable 1 \(2\)$/m);
  assert.equal(lost.status, 1);
  // The two ways iOS loses an old store: its file is gone, or its key is, with the previous copy still listed.
  const gone = run({ ...old(), [KEYS.old.log]: null });
  assert.match(gone.stdout, /^stored: old; case pages: G-OLD22 planned; log 0 .* not readable 1 \(log\)$/m);
  assert.equal(gone.status, 1);
  const previous = run({ ...old(), [`${KEYS.old.filing}:previous`]: JSON.stringify({ version: 1, data: {} }) });
  assert.match(previous.stdout, /filings none; not readable 1 \(filing\)$/m);
  assert.equal(previous.status, 1);
  const erasing = run(records({}, marker({ state: "erasing" })));
  assert.equal(erasing.status, 1);
  assert.match(erasing.stderr, /marker not usable: state erasing/);
});

test("kill-test.py kills on the first write of the part it names, for a short old store and for a record", () => {
  const cases: [Map345, [string, string][], string][] = [
    [old(), [[KEYS.old.pages, "p"], [KEYS.old.log, '{"version":1,"data":[]}']], KEYS.old.log],
    [records(), [[key(3), pack({ version: 1, page: { at: 0, value: page("c", "G-CCCC2", { notes: "x" }) } })], [key(1), pack({ version: 1, log: { at: 0, value: row("G-AAAA2", "Site B") } })]], key(1)],
  ];
  for (const [map, writes, last] of cases) {
    const dir = folder(map);
    // The writes come from a thread, as the app's would. The first waits until the watch has read the folder, each next one
    // until the watch has looked again: fixed pauses (0.5 s, then 0.3 s) lost the first write on a busy Mac.
    const run = python(["-c", `${load}
import os, threading, time
folder, writes = sys.argv[1], json.loads(sys.argv[2])
looks, armed = [0], threading.Event()
class Watch(k.Watch):
    def changed(self):
        found = list(super().changed()); looks[0] += 1; armed.set(); return found
k.Watch = Watch
def write():
    armed.wait()
    for key, text in writes:
        if len(text) > 1024:
            with open(os.path.join(folder, "new"), "w") as f: f.write(text)
            os.replace(os.path.join(folder, "new"), os.path.join(folder, k.file_of(key)))
        else:
            m = json.load(open(os.path.join(folder, "manifest.json"))); m[key] = text
            with open(os.path.join(folder, "new"), "w") as f: json.dump(m, f)
            os.replace(os.path.join(folder, "new"), os.path.join(folder, "manifest.json"))
        # Two more looks: the one under way may have started before this write. None come after the kill.
        after = looks[0] + 2
        while looks[0] < after and not killed: time.sleep(0.001)
killed = []
threading.Thread(target=write, daemon=True).start()
seen = k.wait_for_write(folder, "log", 60, lambda: killed.append(1))
print(json.dumps([killed, [key for key, _ in seen]]))
print(json.dumps(k.wait_for_write(folder, "trash", 0.2, lambda: killed.append(2))))
`, dir, JSON.stringify(writes)]);
    rmSync(dir, { recursive: true });
    const lines = run.stdout.trim().split("\n");
    assert.deepEqual(JSON.parse(lines[1] ?? "null"), [[1], [writes[0][0], last]], run.stderr);
    assert.equal(lines.at(-1), "[]", "nothing written: nothing killed on");
  }
});

test("kill-test.py compares the state at the kill with the guide, and the S-252 repair on its own line", () => {
  const state = (log: string[], logged: boolean, filing = {}) => ({ source: "old", pages: [{ id: "c", label: "G-NEW22", logged }], log, trash: [], filing, unread: [], notComplete: [] });
  const judge = (...args: unknown[]) => {
    const run = python(["-c", `${load}
print(json.dumps(k.judge(*json.loads(sys.argv[1]))))`, JSON.stringify(args)]);
    assert.equal(run.status, 0, run.stderr);
    return (JSON.parse(run.stdout) as [boolean, string][]).filter(([ok]) => !ok).map(([, line]) => line);
  };
  const before = state(["G-A"], false), kill = state(["G-A", "G-NEW22"], false), after = state(["G-A", "G-NEW22"], true);
  assert.deepEqual(judge("log", before, kill, after, "G-NEW22"), []);
  assert.deepEqual(judge("log", before, after, after, "G-NEW22"), ["at the kill: its page still says Planned"]);
  assert.deepEqual(judge("log", before, kill, kill, "G-NEW22"), ["S-252 repair after reopening: its page is marked logged"]);
  assert.equal(judge("log", before, kill, state(["G-A", "G-NEW22", "G-NEW22"], true), "G-NEW22").length, 1, "a duplicate");
  // S-348: on the case records the row and its page are one write.
  const [was, whole, half] = [before, after, kill].map((s) => ({ ...s, source: "records" }));
  assert.deepEqual(judge("log", was, whole, whole, "G-NEW22"), []);
  assert.deepEqual(judge("log", was, half, whole, "G-NEW22"), ["at the kill: its page is marked logged too, in the same write"]);
  assert.deepEqual(judge("note", before, before, before), []);
  assert.equal(judge("note", before, before, kill).length, 1);
  const held = state(["G-A"], false, { "G-A": "submitted" });
  assert.deepEqual(judge("submit", before, held, held, "G-A", [4, 5, 5]), []);
  assert.equal(judge("submit", before, held, held, "G-A", [4, 5, 6]).length, 1, "a second submit");
  assert.equal(judge("submit", before, before, before, "G-A", [4, 5, 5]).length, 1, "sent but not saved");
});
