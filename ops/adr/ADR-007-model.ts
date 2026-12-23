// The rules of ADR-007 over the same iOS storage model as kill-model.ts (a model, not app code). The lead's decisions of 22 December 2026 are run by decisions(), the rules before them by changedRules(), eraseThenRelaunch() and rawExport(). Synthetic data. From expo/:
//   TMPDIR=<scratchpad> node_modules/.bin/tsx ../ops/adr/ADR-007-model.ts
import assert from "node:assert/strict";
import { purgeTrash } from "../../expo/content/acgme/trash";
type Any = any;
class Dead extends Error {}
class Disk { manifest: Record<string, string | null> = {}; files = new Map<string, string>(); bad = new Set<string>(); locked = false;
  clone() { const d = new Disk(); d.manifest = { ...this.manifest }; d.files = new Map(this.files); d.bad = new Set(this.bad); return d; } }
type Kind = "file" | "delete" | "manifest";
class Kv {
  m: Record<string, string | null> | null = null; cache = new Map<string, string>(); steps = 0; dead = false; manifests = 0; opened = 0; caseReads: string[] = []; hook?: (k: string) => Promise<void>; early?: () => Promise<void>;
  constructor(readonly d: Disk, public killAt = Infinity, public refuse: (kind: Kind, n: number) => boolean = () => false) {}
  setup() { if (this.m) return; if (this.d.locked) throw Error("manifest unreadable"); this.m = { ...this.d.manifest }; }
  step(kind: Kind) { if (this.dead || this.steps >= this.killAt) { this.dead = true; throw new Dead(); } const n = this.steps++; return !this.refuse(kind, n); }
  man() { this.manifests++; if (!this.step("manifest")) return Error("manifest"); this.d.manifest = { ...this.m! }; return null; }
  async getAllKeys() { this.setup(); return Object.keys(this.m!); }
  async multiGet(ks: string[]) { this.setup(); this.caseReads.push(...ks.filter((k) => RE.test(k))); const err: string[] = []; const out = ks.map((k) => { const v = this.m![k]; if (v === undefined) return [k, null]; if (v !== null) return [k, v];
      if (this.cache.has(k)) return [k, this.cache.get(k)!]; if (this.d.bad.has(k)) { err.push(k); delete this.m![k]; return [k, null]; }
      this.opened++; const f = this.d.files.get(k); if (f === undefined) { delete this.m![k]; return [k, null]; } this.cache.set(k, f); return [k, f]; }); if (err.length) throw Object.assign(Error("read"), { keys: err }); return new Map(out as [string, string | null][]); }
  async multiSet(kvs: [string, string][]) { this.setup(); let c = false; const errs: Any[] = []; for (const [k, v] of kvs) { if (v.length <= 1024) { if (this.m![k] === null) { this.step("delete"); this.d.files.delete(k); this.cache.delete(k); } this.m![k] = v; c = true; continue; }
      const ok = this.step("file"); this.cache.set(k, v); if (!ok) { errs.push(Error("file")); continue; } this.d.files.set(k, v); this.d.bad.delete(k); if (this.m![k] !== null) { this.m![k] = null; c = true; } }
    if (c) { const e = this.man(); if (e) errs.push(e); } if (errs.length) throw errs[0]; }
  setItem = (k: string, v: string) => this.multiSet([[k, v]]);
  async multiRemove(ks: string[]) { this.setup(); let c = false; for (const k of ks) { if (this.m![k] === null) { this.step("delete"); this.d.files.delete(k); this.d.bad.delete(k); this.cache.delete(k); } if (k in this.m!) { delete this.m![k]; c = true; } } if (c) { const e = this.man(); if (e) throw e; } }
}
const alive = (e: Any) => { if (e instanceof Dead) throw e; };
const quiet = async <T>(p: Promise<T>) => p.then((v) => ({ v, died: false, error: undefined as Any }), (e) => ({ v: undefined as T | undefined, died: e instanceof Dead, error: e }));
const OLD: Record<string, string> = { page: "gas:cases-workspace:v1", log: "gas:acgme-cases:v1", deleted: "gas:acgme-trash:v1", filing: "gas:acgme-filing:v1" };
const MARK = "gas:case-store:v1", PROBE = MARK + ":probe", RE = /^gas:case:v1:(\d{6})(:previous)?$/, key = (n: number) => `gas:case:v1:${String(n).padStart(6, "0")}`, prev = (n: number) => key(n) + ":previous";
const pack = (r: Any) => JSON.stringify(r).padEnd(1200, " "), store = (data: Any) => JSON.stringify({ version: 1, data }).padEnd(1200, " ");
const rank: Record<string, number> = { draft: 0, ready: 0, held: 1, byWord: 2, submitted: 3, filed: 4, changed: 5 }, r0 = (s: Any) => (s ? rank[s.status] : -1), SENT = (s: Any) => r0(s) >= 2;
type Rec = { page?: Any; log?: Any; deleted?: Any[]; filing?: Any; savedAt?: string };
const has = { log: (r: Rec, l: string) => r.log?.value.caseId === l, page: (r: Rec, l: string) => r.page?.value.draft.caseId === l, trash: (r: Rec, l: string) => !!r.deleted?.some((t) => t.value.case.caseId === l), rcpt: (r: Rec, l: string) => !!r.filing && l in r.filing };
/** §3.1 revised. `was`: the records before this change, so a part it removes still counts as holding the label. */
function home(recs: Map<number, Rec>, was: Map<number, Rec>, part: "page" | "log" | "deleted" | "filing", v: Any, label: string): Rec {
  const order = { page: ["log", "trash", "rcpt"], log: ["rcpt", "page", "trash"], deleted: ["log", "page", "trash", "rcpt"], filing: ["log", "page", "trash"] }[part] as (keyof typeof has)[];
  const free = (r: Rec) => (part === "page" ? !r.page : part === "log" ? !r.log : true), all = [...recs.keys()].sort((a, b) => a - b);
  if (part === "deleted" && v.pageId) for (const n of all) if (recs.get(n)!.page?.value.id === v.pageId) return recs.get(n)!;
  for (const o of order) for (const n of all) if (free(recs.get(n)!) && (has[o](recs.get(n)!, label) || (was.has(n) && has[o](was.get(n)!, label)))) return recs.get(n)!;
  if (part === "page") for (const n of all) if (!recs.get(n)!.page && recs.get(n)!.deleted?.some((t) => t.value.pageId === v.id)) return recs.get(n)!;
  const r: Rec = {}; recs.set(Math.max(0, ...all) + 1, r); return r;
}
function pair(o: Any) { const recs = new Map<number, Rec>(), none = new Map<number, Rec>(); o.log.forEach((value: Any, at: number) => recs.set(at + 1, { log: { at, value } }));
  const pages = o.page.map((value: Any, at: number) => ({ at, value })); for (const p of [...pages.filter((x: Any) => x.value.loggedAt), ...pages.filter((x: Any) => !x.value.loggedAt)]) home(recs, none, "page", p.value, p.value.draft.caseId).page = p;
  o.deleted.forEach((value: Any, at: number) => (home(recs, none, "deleted", value, value.case.caseId).deleted ??= []).push({ at, value })); for (const [l, s] of Object.entries(o.filing)) (home(recs, none, "filing", s, l).filing ??= {})[l] = s; return recs; }
/** Views; a second live log entry or Trash entry of one label hides the higher record, but its receipts still count. */
function views(recs: Map<number, Rec>) { const logs = new Set<string>(), bins = new Set<string>(), named: number[] = [], out: Any = { page: [], log: [], deleted: [], filing: {} };
  for (const n of [...recs.keys()].sort((a, b) => a - b)) { const r = recs.get(n)!; for (const [l, s] of Object.entries(r.filing ?? {})) if (r0(s) > r0(out.filing[l])) out.filing[l] = s;
    const ls = r.log ? [r.log.value.caseId] : [], bs = (r.deleted ?? []).map((t) => t.value.case.caseId); if (ls.some((l) => logs.has(l)) || bs.some((l) => bins.has(l))) { named.push(n); continue; } ls.forEach((l) => logs.add(l)); bs.forEach((l) => bins.add(l));
    if (r.page) out.page.push({ ...r.page, n }); if (r.log) out.log.push({ ...r.log, n }); for (const t of r.deleted ?? []) out.deleted.push({ ...t, n }); }
  for (const k of ["page", "log", "deleted"]) out[k] = out[k].sort((a: Any, b: Any) => a.at - b.at || a.n - b.n).map((x: Any) => x.value); return { ...out, named }; }
const canon = (v: Any) => JSON.stringify([v.page, v.log, v.deleted, Object.entries(v.filing).sort(([a], [b]) => (a < b ? -1 : 1))]);
/** Rules that can be switched off, to show what each one guards. */
const RULES = { oldFirst: true, hold: true, oneCopy: true, day: "rule" as "rule" | "local" | "none", imported: true, moved: true, above: true, purge: true, emptyPrev: true };
/** The phone's own local day, right or wrong. Rows with no `date` count as dated before every day. */
const clock = { day: "2026-12-22" }, latest = (...xs: (string | undefined)[]) => xs.reduce<string>((a, b) => (b && b > a ? b : a), "");
/** §6.4: the dates of a record's log entry, page and Trash copies. */
const datesOf = (r: Rec): string[] => [r.log?.value, r.page?.value.draft, ...(r.deleted ?? []).map((t) => t.value.case)].filter(Boolean).map((x) => x.date), nextDay = (d: string) => new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10);
/** A record that could not be read. `labels`: known when its text parses, or its previous copy reads; else null. `prevText`: the previous copy's text, also when it is damaged; `prev` only when it can be restored. */
type Unread = { n: number; text: string | null; prev: string | null; prevText: string | null; labels: string[] | null; receipts: Any };
/** `many`: more than 40 cannot be read; every write but Erase and Remove is refused. `missing`: listed, no text, no error. */
type Run = { mode: "records" | "old" | "error"; recs: Map<number, Rec>; unread: Unread[]; many?: boolean; missing: number; next: number; old?: Any; oldError?: string[]; mark: Any; owes?: boolean };
const see = (r: Run) => (r.mode === "old" ? r.old : views(r.recs));
/** `bad`: the keys that gave an error (multiGet's callback names each one). Everything else is read again, one by one. */
const readEach = async (kv: Kv, ks: string[]) => {
  const got = new Map<string, string | null>(), bad = new Set<string>();
  try { for (const [k, v] of await kv.multiGet(ks)) got.set(k, v); }
  catch (e: Any) { alive(e); for (const k of e.keys ?? ks) bad.add(k); for (const k of ks) if (bad.has(k)) got.set(k, null); else try { got.set(k, (await kv.multiGet([k])).get(k)!); } catch (x) { alive(x); got.set(k, null); bad.add(k); } }
  return { got, bad };
};
const erase = async (kv: Kv) => { await kv.setItem(MARK, JSON.stringify({ state: "erasing" })); const ks = (await kv.getAllKeys()).filter((k) => k.startsWith("gas:") && k !== MARK); if (ks.length) await kv.multiRemove(ks); await kv.multiRemove([MARK]); };
/** §5.3: no record is removed until `old` is saved. True while it is still owed. */
async function backToOld(kv: Kv): Promise<boolean> {
  let owes = false;
  try { await kv.setItem(MARK, JSON.stringify({ state: "old" })); } catch (e) { alive(e); owes = true; }
  if (owes && RULES.oldFirst) return true;
  await dropRecords(kv); return owes;
}
const dropRecords = async (kv: Kv) => { const w = (await kv.getAllKeys()).filter((k) => RE.test(k) || k === PROBE); if (w.length) await kv.multiRemove(w).catch(alive); };
const parse = (t: string | null): Any => { try { return t === null ? null : JSON.parse(t); } catch { return null; } };
const isRec = (r: Any) => !!r && !r.damaged, partless = (r: Rec) => !r.page && !r.log && !r.deleted?.length, empty = (r: Rec) => partless(r) && !Object.keys(r.filing ?? {}).length;
const labelsOf = (r: Any): string[] => [r.page?.value.draft.caseId, r.log?.value.caseId, ...(r.deleted ?? []).map((t: Any) => t.value.case.caseId), ...Object.keys(r.filing ?? {})].filter(Boolean);
const LIMIT = 40;
/** The numbers the marker keeps: at most 40, those whose read gave an error first (the others stay listed). */
const numbers = (u: Unread[]) => [...u.filter((x) => x.text === null), ...u.filter((x) => x.text !== null)].slice(0, LIMIT).map((x) => x.n).sort((a, b) => a - b);
let longest = 0;
const setMark = async (kv: Kv, m: Any) => { longest = Math.max(longest, JSON.stringify(m).length); await kv.setItem(MARK, JSON.stringify(m)); };
async function launch(kv: Kv, months = 0): Promise<Run> {
  const blank = { recs: new Map<number, Rec>(), unread: [] as Unread[], missing: 0, next: 1, mark: null as Any }; let keys: string[], raw: string | null;
  try { keys = await kv.getAllKeys(); raw = (await kv.multiGet([MARK])).get(MARK)!; } catch (e) { alive(e); return { ...blank, mode: "error" }; }
  let mark: Any = raw && JSON.parse(raw);
  if (mark?.state === "erasing") { try { await erase(kv); return { ...blank, mode: "records" }; } catch (e) { alive(e); return { ...blank, mode: "records", mark }; } }
  const mineNow = keys.filter((k) => RE.test(k) && !k.endsWith(":previous"));
  if (!mark && mineNow.length) { // the marker was lost: a record with savedAt, or records and no old store
    const { got, bad } = await readEach(kv, mineNow), rs = [...got.values()].map(parse).filter(isRec), num = (k: string) => Number(RE.exec(k)![1]);
    if (rs.some((r) => r.savedAt) || !Object.values(OLD).some((k) => keys.includes(k))) { const day = latest(nextDay(clock.day), ...rs.flatMap(datesOf)); mark = { state: "done", old: {}, moved: Math.max(...mineNow.map(num)), removed: { day, all: true }, unread: [...bad].map(num) }; await setMark(kv, mark).catch(alive); }
  }
  if (!mark || mark.state === "old") {
    const { got, bad } = await readEach(kv, Object.values(OLD)), o: Any = {}, wrong: string[] = [];
    for (const p of Object.keys(OLD)) { const t = got.get(OLD[p])!; if (t === null) { if (bad.has(OLD[p]) || keys.includes(OLD[p]) || keys.includes(OLD[p] + ":previous")) wrong.push(p); o[p] = p === "filing" ? {} : []; } else o[p] = JSON.parse(t).data; }
    if (wrong.length) return { ...blank, mode: "old", old: o, oldError: wrong, mark };
    let marked = false;
    try {
      const mine = keys.filter((k) => RE.test(k) || k === PROBE); if (mine.length) await kv.multiRemove(mine);
      const recs = pair(o), kvs = [...recs].map(([n, r]) => [key(n), pack(r)] as [string, string]);
      await kv.setItem(PROBE, " ".repeat(Math.max(1200, 2 * kvs.reduce((s, x) => s + x[1].length, 0)))); await kv.multiRemove([PROBE]);
      for (let i = 0; i < kvs.length; i += 4) await kv.multiSet(kvs.slice(i, i + 4));
      const back = kvs.length ? await kv.multiGet(kvs.map(([k]) => k)) : new Map(), re = views(new Map(kvs.map(([k]) => [Number(RE.exec(k)![1]), JSON.parse(back.get(k)!)])));
      assert.equal(canon(re), canon(o)); assert.equal(re.named.length, 0);
      marked = true; mark = { state: "done", moved: Math.max(0, ...recs.keys()), old: hash(Object.fromEntries(Object.entries(OLD).map(([p, k]) => [p, got.get(k) ?? null]))) }; await setMark(kv, mark);
    } catch (e) {
      alive(e); if (kv.hook) await kv.hook("between");
      let owes = false; if (marked) owes = await backToOld(kv); else await dropRecords(kv);
      return { ...blank, mode: "old", old: o, mark: null, owes };
    }
  }
  if (mark.state !== "done") return { ...blank, mode: "error" };
  const listed = new Set((await kv.getAllKeys()).filter((k) => RE.test(k))), kept: number[] = mark.unread ?? [], moved: number = mark.moved ?? 0;
  const nums = [...new Set([...[...listed].map((k) => Number(RE.exec(k)![1])), ...kept])].sort((a, b) => a - b), { got, bad } = await readEach(kv, nums.map(key));
  const recs = new Map<number, Rec>(), unread: Unread[] = [], drop: string[] = []; let missing = 0;
  for (const n of nums) {
    const text = got.get(key(n)) ?? null, r = parse(text);
    if (isRec(r)) { if (empty(r)) drop.push(prev(n), key(n)); else { recs.set(n, r); if (partless(r) && listed.has(prev(n))) drop.push(prev(n)); } continue; }
    const old = listed.has(prev(n)) ? await readEach(kv, [prev(n)]) : null, p = old?.got.get(prev(n)) ?? null, pp = parse(p), pr = isRec(pp) && RULES.emptyPrev && empty(pp) ? null : pp;
    if (text === null && !bad.has(key(n)) && !kept.includes(n) && p === null && !old?.bad.size) { if (old) { drop.push(prev(n), key(n)); continue; } if (n > moved || !RULES.moved) { missing++; continue; } }
    const from = [r, isRec(pr) ? pr : null].filter(Boolean);
    const receipts: Any = {}; for (const x of from) for (const [l, s] of Object.entries(x.filing ?? {})) if (r0(s) > r0(receipts[l])) receipts[l] = s;
    unread.push({ n, text, prev: isRec(pr) ? p : null, prevText: p, labels: from.length ? [...new Set(from.flatMap(labelsOf))] : null, receipts });
  }
  const next = Math.max(0, RULES.above ? moved : 0, ...nums) + 1;
  if (kv.early) await kv.early(); // a write of another store that did not wait for the case load
  if (unread.length > LIMIT) return { mode: "error", many: true, recs, unread, missing, next, mark };
  if (JSON.stringify(numbers(unread)) !== JSON.stringify(kept)) { mark = { ...mark, unread: numbers(unread) }; await setMark(kv, mark).catch(alive); }
  if (drop.length) await kv.multiRemove(drop).catch(alive);
  if (months && !unread.length && !missing) { const ks = (await kv.getAllKeys()).filter((k) => Object.values(OLD).some((o) => k.startsWith(o))); const o = await readEach(kv, Object.values(OLD)); if (ks.length && !o.bad.size && Object.entries(OLD).every(([p, k]) => o.got.get(k) === null || h1(o.got.get(k)!) === mark.old[p])) await kv.multiRemove(ks).catch(alive); }
  return { mode: "records", recs, unread, missing, next, mark };
}
const h1 = (t: string) => { let h = 0; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0; return `${t.length}:${h}`; }, hash = (o: Any) => Object.fromEntries(Object.entries(o).map(([p, t]) => [p, t === null ? null : h1(t as string)]));
/** Any case write: finishes an erase or a failed clean-up first, and is refused when that is. */
async function put(kv: Kv, run: Run, n: number, next: Rec, purge = false) { if (run.mode === "error") throw Error("NOT_SAVED"); if (run.mark?.state === "erasing") { await erase(kv); run.mark = null; } if (!run.mark) { const m = { state: "done", old: {} }; await kv.setItem(MARK, JSON.stringify(m)); run.mark = m; }
  const now = run.recs.get(n); if (purge) await kv.multiRemove([prev(n)]); else if (now) await kv.setItem(prev(n), pack(now)); await kv.setItem(key(n), pack({ ...next, savedAt: "s" })); run.recs.set(n, next); }
async function putOld(kv: Kv, run: Run, p: string, data: Any) { if (run.oldError?.includes(p)) throw Error("Storage is unavailable."); if (run.owes) { if (await backToOld(kv)) throw Error("NOT_SAVED"); run.owes = false; } const was = (await kv.multiGet([OLD[p]])).get(OLD[p]); if (was) await kv.setItem(OLD[p] + ":previous", was); await kv.setItem(OLD[p], store(data)); run.old = { ...run.old, [p]: data }; }
const nn = (r: Run) => r.unread.map((u) => u.n).join();
const row = (l: string, x = 0) => ({ caseId: l, x }), page = (id: string, l: string, x = 0, loggedAt?: string) => ({ id, draft: row(l, x), ...(loggedAt ? { loggedAt } : {}) }), bin = (l: string, x = 0, pageId?: string) => ({ case: row(l, x), deletedAt: "t", ...(pageId ? { pageId } : {}) });
const seed = async (o: Any) => { const d = new Disk(), kv = new Kv(d); for (const p of Object.keys(OLD)) { await kv.setItem(OLD[p] + ":previous", store(o[p])); await kv.setItem(OLD[p], store(o[p])); } return d; };
const oldText = (d: Disk) => JSON.stringify(Object.values(OLD).map((k) => d.files.get(k))), filed = { status: "filed" }, say = (t: string) => console.log(t);
(async () => {
  { const P = [[], [page("p1", "A", 0, "t")], [page("p1", "A"), page("p2", "A", 1, "t")], [page("p1", "A", 0, "t"), page("p2", "B")], [page("p1", "B", 0), page("p1", "C", 1)]], G = [[], ["A"], ["B", "A"], ["A", "C", "D"]].map((x) => x.map((l) => row(l))), T = [[], [bin("A")], [bin("A", 9)], [bin("Z", 0, "p1"), bin("B")]], F: Any[] = [{}, { A: filed }, { A: { status: "submitted" }, Q: filed }, { B: { status: "held" }, Z: { status: "byWord" } }];
    let stores = 0, kills = 0, refusals = 0, bad = 0, lost = 0, tries = 0;
    for (const pg of P) for (const lg of G) for (const tr of T) for (const fl of F) { stores++; const o = { page: pg, log: lg, deleted: tr, filing: fl }, base = await seed(o), text = oldText(base), want = canon(o), free = new Kv(base.clone()); await launch(free);
      const check = async (d: Disk) => { for (const twice of [0, 1]) { const r = await quiet(launch(new Kv(d))); if (r.error || r.v!.mode !== "records" || r.v!.unread.length || r.v!.missing || see(r.v!).named?.length || canon(see(r.v!)) !== want || oldText(d) !== text) bad++; } };
      for (let s = 0; s <= free.steps; s++) { const d = base.clone(); await quiet(launch(new Kv(d, s))); for (let s2 = 0; ; s2++) { const d2 = d.clone(), r = await quiet(launch(new Kv(d2, s2))); kills++; await check(d2); if (!r.died) break; }
        for (const refuse of [(_: Kind, n: number) => n === s, (k: Kind, n: number) => n >= s && k !== "delete"]) { const e = base.clone(), r = await quiet(launch(new Kv(e, Infinity, refuse))); refusals++; if (r.error || canon(see(r.v!)) !== want) bad++; await check(e); }
        // Another store's write lands between the refused marker and the clean-up, the clean-up is refused n times, then a case is saved.
        for (const more of [1, 2, 3]) { const e = base.clone(), kv = new Kv(e); let left = 1 + more; kv.refuse = (k, n) => n >= s && k === "manifest" && left > 0 && !!left--; kv.hook = async () => { const l = left; left = 0; await kv.setItem("gas:preferences:v1", "{}"); left = l - 0; }; const r = await quiet(launch(kv)); if (r.v?.mode !== "old") continue; tries++; let saved = false; for (let i = 0; i < 6 && !saved; i++) saved = !(await quiet(putOld(kv, r.v!, "log", [...lg, row("NEW")]))).error; const again = await launch(new Kv(e)); if (!saved || !see(again).log.some((x: Any) => x.caseId === "NEW")) lost++; } } }
    say(`move: ${stores} stores, ${kills} double kills, ${refusals} refusals: ${bad} faults; ${tries} refused clean-ups then a saved case: ${lost} lost`); }
  { let bad = 0; for (const p of ["page", "log", "deleted", "filing"]) { const o: Any = { page: [page("p", "A")], log: [row("A"), row("B")], deleted: [bin("Z")], filing: { A: filed } }, d = await seed(o); d.bad.add(OLD[p]); const kv = new Kv(d), r = await launch(kv); if (r.mode !== "old" || r.oldError!.join() !== p) bad++; if (!(await quiet(putOld(kv, r, p, []))).error) bad++; await kv.setItem("gas:preferences:v1", "{}"); const r2 = await launch(new Kv(d)); if (r2.mode !== "old" || r2.oldError!.join() !== p) bad++; } say(`unreadable old store: ${bad} of 12 checks wrong`); }
  { const o = { page: [page("p", "A")], log: [row("A")], deleted: [], filing: {} }, base = await seed(o); await launch(new Kv(base)); const first = new Kv(base.clone()); await launch(first, 1); let bad = 0, n = 0; for (let s = 0; s <= first.steps; s++) { const d = base.clone(); await quiet(launch(new Kv(d, s), 1)); const r = await launch(new Kv(d), 1); n++; if ([...d.files.keys()].some((k) => Object.values(OLD).some((x) => k.startsWith(x))) || canon(see(r)) !== canon(o)) bad++; } const e = base.clone(); await new Kv(e).setItem(OLD.log, store([row("A"), row("OLDER")])); await launch(new Kv(e), 1); say(`30-day removal: ${n} kill points, ${bad} left something; changed by an older build: ${e.files.has(OLD.log) && e.files.has(OLD.page) ? "all kept" : "FAULT"}`); }
  { let bad = 0, n = 0; for (const times of [1, 2, 3, 4]) { const d = await seed({ page: [], log: [row("A")], deleted: [], filing: {} }); await launch(new Kv(d)); const kv = new Kv(d), run = await launch(kv); let left = 0; kv.refuse = (k) => k === "manifest" && left > 0 && !!left--; await kv.setItem(MARK, JSON.stringify({ state: "erasing" })); left = times; await quiet(erase(kv)); run.recs = new Map(); run.mark = { state: "erasing" }; let saved = false; for (let i = 0; i < 6 && !saved; i++) saved = !(await quiet(put(kv, run, 1, { log: { at: 0, value: row("NEW") } }))).error; const v = see(await launch(new Kv(d))); n++; if (!saved || v.log.length !== 1 || v.log[0].caseId !== "NEW") bad++; } let left2 = 0, m = 0; for (let s = 0; ; s++) { const d = await seed({ page: [], log: [row("A")], deleted: [], filing: {} }); await launch(new Kv(d)); const x = await quiet(erase(new Kv(d, s))); if (s > 0) { await launch(new Kv(d)); m++; if (d.files.size) left2++; } if (!x.died) break; } say(`erase refused 1-4 times, then a case: ${bad} of ${n} lost; erase killed after its flag: ${left2} of ${m} left a file after the relaunch`); }
  { const d = await seed({ page: [], log: [row("A"), row("B")], deleted: [], filing: { A: filed } }); await launch(new Kv(d)); d.locked = true; const kv = new Kv(d), r = await launch(kv); d.locked = false; const w = await quiet(put(kv, r, r.next, { log: { at: 0, value: row("N") } })); const v = see(await launch(new Kv(d))); say(`key list unreadable once: write refused ${!!w.error}; next launch ${v.log.map((x: Any) => x.caseId)}, receipts ${Object.keys(v.filing)}`); }
  { let bad = 0, n = 0; for (const withPrev of [true, false]) for (const again of [true, false]) { const d = new Disk(), k0 = new Kv(d); await k0.setItem(MARK, JSON.stringify({ state: "done", old: {} })); const r = await launch(k0); await put(k0, r, 1, { log: { at: 0, value: row("A") } }); if (withPrev) await put(k0, r, 2, { log: { at: 1, value: row("B") } }); await put(k0, r, 2, { log: { at: 1, value: row("B") }, filing: { B: filed } }); d.bad.add(key(2)); const k1 = new Kv(d), r1 = await launch(k1); await k1.setItem("gas:preferences:v1", "{}"); if (again) d.bad.delete(key(2)); const k2 = new Kv(d), r2 = await launch(k2); await put(k2, r2, r2.next, { log: { at: 2, value: row("N") } }); const r3 = await launch(new Kv(d)); n++; if (nn(r1) !== "2" || nn(r2) !== "2" || nn(r3) !== "2" || r2.next !== 3 || JSON.parse(d.files.get(key(2))!).log.value.caseId !== "B") bad++; } say(`unreadable record, small write, relaunch, new case: ${bad} of ${n} wrong`); }
  { let left = 0, n = 0; for (let s = 0; ; s++) { const d = new Disk(), k0 = new Kv(d); await k0.setItem(MARK, JSON.stringify({ state: "done", old: {} })); const r = await launch(k0), full = { page: { at: 0, value: page("p", "B") }, deleted: [{ at: 0, value: bin("GONE", 0, "p") }] }; await put(k0, r, 1, full); await put(k0, r, 1, full); const once = async (kv: Kv) => { const run = await launch(kv); if (see(run).deleted.length) { await kv.multiRemove([prev(1)]); await kv.setItem(key(1), pack({ page: full.page, savedAt: "s" })); } }; const x = await quiet(once(new Kv(d, s))); await once(new Kv(d)); const v = see(await launch(new Kv(d))); n++; if ([...d.files.values()].some((t) => t.includes("GONE")) || v.page.length !== 1) left++; if (!x.died) break; } say(`purge: ${n} stops then one more launch: ${left} keep the purged case or lose the page`); }
  { const now = new Date("2026-12-22T00:00:00Z"), t = (l: string, old: boolean, pl: number) => ({ case: row(l), deletedAt: old ? "2026-11-01T00:00:00Z" : "2026-12-20T00:00:00Z", place: pl }), start: Any[] = [t("a", true, 0), t("b", true, 1), t("c", false, 5), t("d", false, 7)], full = purgeTrash(start, now) as Any[]; let worst = 0, early = 0; for (let s = 0; s <= 4; s++) { let disk = start; ["a", "b", "c", "d"].slice(0, s).forEach((l) => (disk = disk.flatMap((x) => (x.case.caseId !== l ? [x] : full.filter((f) => f.case.caseId === l))))); for (const x of purgeTrash(disk, now) as Any[]) { const diff = x.place - full.find((f) => f.case.caseId === x.case.caseId).place; worst = Math.max(worst, diff); early = Math.min(early, diff); } } say(`purge, expired entries first, run again: a place is at most ${worst} too late and ${-early} too early (2 purged)`); }
  { // Receipts beside log entries: random actions on pages that may share a label, killed between the record writes, then any one record hidden.
    let seedN = 7; const rnd = (n: number) => (seedN = (Math.imul(seedN, 1103515245) + 12345) >>> 0, (seedN >>> 8) % n); let acts = 0, two = 0, apart = 0, lostSent = 0, lostCase = 0, copies = 0;
    for (let g = 0; g < 4000; g++) { let recs = pair({ page: [page("p1", "A"), page("p2", rnd(2) ? "A" : "B"), page("p3", "C")], log: [], deleted: [], filing: {} }), fresh = 0;
      for (let a = 0; a < 14; a++) { const v = views(recs), nx: Any = { page: [...v.page], log: [...v.log], deleted: [...v.deleted], filing: { ...v.filing } }, op = rnd(8), rel = new Map<string, string>(), pick = (xs: Any[]) => xs[rnd(xs.length)];
        if (op === 0 && nx.page.length) { const p = pick(nx.page), l = p.draft.caseId; if (!nx.log.some((x: Any) => x.caseId === l)) nx.log.push(row(l, a)); nx.deleted = nx.deleted.filter((t: Any) => t.case.caseId !== l); }
        else if (op === 1 && nx.log.length) { const x = pick(nx.log), p = nx.page.find((q: Any) => q.draft.caseId === x.caseId); nx.log = nx.log.filter((y: Any) => y !== x); nx.deleted = [{ ...bin(x.caseId, x.x, p?.id), case: x }, ...nx.deleted.filter((t: Any) => t.case.caseId !== x.caseId)]; }
        else if (op === 2 && nx.deleted.length) { const t = pick(nx.deleted); if (!nx.log.some((x: Any) => x.caseId === t.case.caseId)) { nx.log.push(t.case); nx.deleted = nx.deleted.filter((y: Any) => y !== t); } }
        else if (op === 3 && nx.page.length) { const p = pick(nx.page); nx.page = nx.page.filter((q: Any) => q !== p); }
        else if (op === 4 && nx.log.length) { const x = pick(nx.log); nx.filing[x.caseId] = { status: "submitted", a }; }
        else if (op === 5 && nx.page.length) { const i = rnd(nx.page.length), p = nx.page[i], l = `N${g}-${fresh++}`; nx.page[i] = { ...p, draft: { ...p.draft, caseId: l } }; if (!SENT(nx.filing[p.draft.caseId])) nx.log = nx.log.map((x: Any) => (x.caseId === p.draft.caseId ? { ...x, caseId: l } : x)); }
        else if (op === 6) { const l = pick(["A", "B", "C"]); if (!nx.log.some((x: Any) => x.caseId === l)) nx.log.push(row(l, 100 + a)); } // an older backup brings a label back
        else if (op === 7 && nx.page.length < 4) nx.page.unshift(page(`q${g}-${a}`, pick(["A", "B", "C"]))); else continue;
        acts++; const { next, order } = apply(recs, nx); if (order.length > 1) two++; assert.equal(canon(views(next)), canon(nx), JSON.stringify([nx, [...next]]));
        for (let k = 0; k <= order.length; k++) { const mid = new Map(recs); order.slice(0, k).forEach((n) => mid.set(n, next.get(n)!)); const m = views(mid), labels = (x: Any) => new Set([...x.log.map((y: Any) => y.caseId), ...x.deleted.map((y: Any) => y.case.caseId)]);
          for (const l of labels(v)) if (labels(nx).has(l) && !labels(m).has(l)) lostCase++; for (const [l, s] of Object.entries(v.filing)) if (SENT(s) && !SENT(m.filing[l])) lostSent++; if (m.named.length) lostCase++;
          if ([...mid.values()].flatMap((r) => Object.keys(r.filing ?? {})).length > Object.keys(m.filing).length) copies++;
          for (const h of mid.keys()) { const rest = new Map(mid); rest.delete(h); const w = views(rest); for (const x of w.log) if (SENT(m.filing[x.caseId]) && !SENT(w.filing[x.caseId])) apart++; } }
        recs = next; } }
    say(`receipts: ${acts} actions, ${two} touched two or more records; stops where a sent receipt was lost ${lostSent}, a case lost or hidden ${lostCase}, a log entry shown without its sent receipt when one record is hidden ${apart}; two copies of a receipt at ${copies} stops`); }
  await changedRules();
})();
/** §2 match order and §10 order rule: the next records and the order of their writes (gain first, then lose). */
function apply(was: Map<number, Rec>, nx: Any) { const next = new Map([...was].map(([n, r]) => [n, { ...r, deleted: r.deleted && [...r.deleted], filing: r.filing && { ...r.filing } } as Rec])); const gain = new Set<number>();
  const id = { page: (x: Any) => x.id, log: (x: Any) => x.caseId, deleted: (x: Any) => x.case.caseId }, added: [string, Any, number][] = [];
  for (const part of ["page", "log", "deleted"] as const) { const now: Any[] = []; for (const [n, r] of next) for (const p of part === "deleted" ? (r.deleted ?? []) : r[part] ? [r[part]] : []) now.push({ n, p }); now.sort((a, b) => a.p.at - b.p.at || a.n - b.n); const list = nx[part] as Any[], from = new Map<Any, Any>(), used = new Set<Any>();
    const take = (x: Any, o: Any) => { if (o && !used.has(o) && !from.has(x)) { from.set(x, o); used.add(o); } }; list.forEach((x) => take(x, now.find((o) => o.p.value === x))); list.forEach((x) => take(x, now.find((o) => !used.has(o) && id[part](o.p.value) === id[part](x)))); if (list.length === now.length) list.forEach((x, i) => take(x, now[i]));
    for (const o of now) if (!used.has(o)) { const r = next.get(o.n)!; if (part === "deleted") r.deleted = r.deleted!.filter((t) => t !== o.p); else delete r[part]; }
    list.forEach((x, i) => { const o = from.get(x); if (!o) return void added.push([part, x, i]); if (o.p.value !== x || o.p.at !== i) { const r = next.get(o.n)!, v = { at: i, value: x }; if (part === "deleted") r.deleted = r.deleted!.map((t) => (t === o.p ? v : t)); else r[part] = v; } }); }
  const num = (r: Rec) => [...next].find(([, x]) => x === r)![0]; for (const [part, value, at] of added) { const r = home(next, was, part as Any, value, part === "page" ? value.draft.caseId : part === "log" ? value.caseId : value.case.caseId); gain.add(num(r)); if (part === "deleted") (r.deleted ??= []).push({ at, value }); else (r as Any)[part] = { at, value }; }
  for (const [l, s] of Object.entries(nx.filing)) { const holders = [...next].filter(([, r]) => r.filing && l in r.filing), withLog = [...next].find(([, r]) => r.log?.value.caseId === l); const to = withLog ?? holders[0] ?? (() => { const r = home(next, was, "filing", s, l); return [num(r), r] as [number, Rec]; })(); if (to[1].filing?.[l] !== s) { (to[1].filing ??= {})[l] = s; gain.add(to[0]); } for (const [n, r] of holders) if (n !== to[0]) delete r.filing![l]; }
  const same = (n: number) => { const f = (r?: Rec) => r && JSON.stringify([r.page?.value, r.log?.value, (r.deleted ?? []).map((t) => t.value), Object.entries(r.filing ?? {}).sort()]); return f(was.get(n)) === f(next.get(n)); }; const ch = [...next.keys()].filter((n) => !same(n)); return { next, order: [...ch.filter((n) => gain.has(n)), ...ch.filter((n) => !gain.has(n))] }; }

// ---- Rules changed on 22 December 2026 after the fourth review (§4, §5.3, §6, §7), each one run ----
const COPY = MARK + ":recovery:", GONE = MARK + ":removed:", DAY = 86_400_000, NOW = Date.parse("2026-12-22T12:00:00Z");
const held = { status: "held", heldAt: "2026-12-22T12:00:00.000Z", from: "restore" };
/** §6.3, D-13: may this new log entry be a case that is hidden, or was removed? One check, in the store's own write. */
const outside = (x: Any) => x.legacyId !== undefined || (RULES.imported && !!x.reconcile?.some((n: string) => n.startsWith("Imported from")));
const mayBeHidden = (run: Run, x: Any) => run.unread.some((u) => !u.labels || u.labels.includes(x.caseId) || outside(x)) ||
  (!!run.mark?.removed && (RULES.day === "none" || (x.date ?? "") <= run.mark.removed.day) && (run.mark.removed.all || outside(x)));
/** §6.4: what the marker says after a removal. The day only moves forward, and `all` is never taken back. */
const removal = (run: Run, all: boolean) => { const was = run.mark.removed, day = RULES.day === "local" ? latest(was?.day, clock.day) : latest(was?.day, nextDay(clock.day), ...[...run.recs.values()].flatMap(datesOf)); return { ...run.mark, removed: { day, ...(all || was?.all ? { all: true } : {}) } }; };
/** Any change to the four lists: a log entry that is new, or has a new label, and has no receipt gets `held` in the same record write. */
async function save(kv: Kv, run: Run, nx: Any) {
  const had = new Set(views(run.recs).log.map((x: Any) => x.caseId)), filing = { ...nx.filing };
  if (RULES.hold) for (const x of nx.log) if (!had.has(x.caseId) && !filing[x.caseId] && mayBeHidden(run, x)) filing[x.caseId] = held;
  const known = new Set(run.recs.keys()), fresh = (n: number) => !known.has(n), { next, order } = apply(run.recs, { ...nx, filing });
  // A new record takes the next free number, never one an unreadable case holds.
  for (const n of order) {
    const r = next.get(n)!, at = run.recs.has(n) && !fresh(n) ? n : run.next++, was = run.recs.get(at);
    await put(kv, run, at, r, !!was && !empty(r) && RULES.purge && purges(was, nx)); if (empty(r)) { await kv.multiRemove([prev(at), key(at)]); run.recs.delete(at); }
  }
}
/** §4.1: a write is a purge when a Trash entry goes and its label is in neither the log nor Trash afterwards. */
const purges = (was: Rec, nx: Any) => (was.deleted ?? []).some((t) => { const l = t.value.case.caseId; return !nx.log.some((x: Any) => x.caseId === l) && !nx.deleted.some((x: Any) => x.case.caseId === l); });
/** One copy per action; the newest three stay, and every copy of removed cases until it is 30 days old. */
async function capCopies(kv: Kv, now: number) {
  const at = (k: string) => Number(k.slice(k.lastIndexOf(":") + 1)), all = (await kv.getAllKeys()).filter((k) => k.startsWith(COPY) || (k.startsWith(GONE) && now - at(k) >= 30 * DAY)).sort((a, b) => at(b) - at(a));
  if (all.length > 3) await kv.multiRemove(all.slice(3)).catch(alive);
}
/** §7: Remove, for one case or all. Texts are the ones read at launch, so a second try copies the same. */
async function remove(kv: Kv, run: Run, ns: number[], now = NOW) {
  const gone = run.unread.filter((u) => ns.includes(u.n)), left = run.unread.filter((u) => !ns.includes(u.n)), texts: Any = {};
  for (const u of gone) { if (u.text !== null) texts[key(u.n)] = u.text; if (u.prevText !== null) texts[prev(u.n)] = u.prevText; }
  const first = { ...removal(run, gone.some((u) => !u.labels) || run.unread.some((u) => !u.labels && u.text === null && !numbers(run.unread).includes(u.n))), unread: numbers(run.unread) }; longest = Math.max(longest, JSON.stringify(first).length);
  await kv.multiSet([[MARK, JSON.stringify(first)], ...(Object.keys(texts).length ? [[GONE + now, JSON.stringify({ version: 1, texts }).padEnd(1200, " ")] as [string, string]] : [])]); run.mark = first;
  // Written over first: iOS reports a refused write, but not a refused delete.
  const rest = (u: Unread): Rec => (u.labels?.length ? { filing: Object.fromEntries(u.labels.map((l) => [l, SENT(u.receipts[l]) ? u.receipts[l] : held])) } : {});
  // An empty record is written with an empty previous copy, so that a stop inside step 3 reads as a removal (§4.1).
  for (let i = 0; i < gone.length; i += 100) await kv.multiSet(gone.slice(i, i + 100).flatMap((u) => { const r = rest(u); return (empty(r) ? [[prev(u.n), pack(r)], [key(u.n), pack(r)]] : [[key(u.n), pack(r)]]) as [string, string][]; }));
  await kv.multiRemove(gone.flatMap((u) => [prev(u.n), ...(empty(rest(u)) ? [key(u.n)] : [])]));
  const last = { ...first, unread: numbers(left) }; await setMark(kv, last); run.mark = last;
  for (const u of gone) if (!empty(rest(u))) run.recs.set(u.n, rest(u));
  run.unread = left; if (run.many && left.length <= LIMIT) { run.many = false; run.mode = "records"; }
  await capCopies(kv, now);
}
/** §7: Restore previous, for one unreadable case. */
async function restore(kv: Kv, run: Run, n: number, now = NOW) {
  const u = run.unread.find((x) => x.n === n)!, r = JSON.parse(u.prev!) as Rec, v = views(run.recs), texts: Any = {};
  // Only a log entry against the log, and a Trash entry against Trash, count as live elsewhere; a page does not.
  if ((r.log && v.log.some((x: Any) => x.caseId === r.log.value.caseId)) || r.deleted?.some((t) => v.deleted.some((x: Any) => x.case.caseId === t.value.case.caseId))) throw Error("live elsewhere");
  if (u.text !== null) texts[key(n)] = u.text;
  if (u.text !== null) await kv.setItem(COPY + now, JSON.stringify({ version: 1, texts }).padEnd(1200, " "));
  r.filing = { ...r.filing }; for (const l of labelsOf(r)) if (!SENT(r.filing[l])) r.filing[l] = held;
  await kv.setItem(key(n), pack({ ...r, savedAt: "s" })); run.recs.set(n, r); run.unread = run.unread.filter((x) => x !== u); run.mark = { ...run.mark, unread: numbers(run.unread) }; await setMark(kv, run.mark); await capCopies(kv, now);
}
/** §4: new records in groups of 100; a refused group is taken back whole. */
async function addNew(kv: Kv, run: Run, rows: Any[]) {
  const have = new Set(views(run.recs).log.map((x: Any) => x.caseId)), fresh = rows.filter((x) => !have.has(x.caseId)), kvs = fresh.map((value, i) => [key(run.next + i), pack({ log: { at: run.next + i, value }, savedAt: "s" })] as [string, string]);
  for (let i = 0; i < kvs.length; i += 100) { const group = kvs.slice(i, i + 100); try { await kv.multiSet(group); } catch (e) { alive(e); await kv.multiRemove(group.map(([k]) => k)).catch(alive); throw Error("NOT_SAVED"); } }
}
const newPhone = async (d = new Disk()) => { const kv = new Kv(d); await setMark(kv, { state: "done", old: hash({ page: "x", log: "x", deleted: "x", filing: "x" }) }); return { d, kv, run: await launch(kv) }; };
const damage = (d: Disk, n: number, how: "error" | "field" | "cut") => { if (how === "error") d.bad.add(key(n)); else { const t = d.files.get(key(n))!; d.files.set(key(n), how === "field" ? JSON.stringify({ ...JSON.parse(t), damaged: true }).padEnd(1200, " ") : t.slice(0, 30).padEnd(1200, "~")); } };

async function changedRules() {
  // 1. The refused marker (§5.3): `done` refused, another store's write saves it, `old` refused 0 to 2 times, killed at every step after.
  const refused = async () => {
    const o = { page: [page("p1", "A", 0, "t"), page("p2", "D")], log: [row("A"), row("B"), row("C")], deleted: [bin("Z")], filing: { A: filed } }, base = await seed(o), free = new Kv(base.clone()); await launch(free); let n = 0, wrong = 0, lost = 0;
    for (const times of [0, 1, 2]) for (let k = free.steps; ; k++) {
      const d = base.clone(), at = free.steps - 1, kv = new Kv(d, k); let left = 1 + times; kv.refuse = (kind, i) => i >= at && kind === "manifest" && left > 0 && !!left--;
      kv.hook = async () => { const l = left; left = 0; await kv.setItem("gas:preferences:v1", "{}"); left = l; };
      const r = await quiet(launch(kv)); let saved = false, died = r.died;
      if (r.v?.mode === "old") for (let i = 0; i < 5 && !saved && !died; i++) { const w = await quiet(putOld(kv, r.v, "log", [...o.log, row("NEW")])); saved = !w.error; died = w.died; }
      const text = oldText(d), a = await launch(new Kv(d)), v = see(a), log = v.log.map((x: Any) => x.caseId).join(); n++;
      if (a.unread.length || a.missing || !["A,B,C", "A,B,C,NEW"].includes(log) || v.page.length !== 2 || v.deleted.length !== 1 || v.filing.A?.status !== "filed" || oldText(d) !== text) wrong++;
      if (saved && log !== "A,B,C,NEW") lost++; if (!died) break;
    }
    return `${n} kill points, ${wrong} with a case missing or named, ${lost} saved cases lost`;
  };
  say(`refused marker, then killed at every step: ${await refused()}`); RULES.oldFirst = false; say(`  the same without waiting for 'old': ${await refused()}`); RULES.oldFirst = true;

  // 1b. Every Gas write waits for the case load (§6.3): one record with no previous copy gives a read error while another store saves.
  { const trace = async (waits: boolean) => { let n = 0, silent = 0; for (let s = 0; ; s++) { const { d, kv: k0, run } = await newPhone(); await put(k0, run, 1, { log: { at: 0, value: row("A") } }); d.bad.add(key(1)); const kv = new Kv(d, s), other = () => kv.setItem("gas:preferences:v1", "{}"); if (!waits) kv.early = other; const x = await quiet(launch(kv).then(() => (waits ? other() : undefined))); const a = await launch(new Kv(d)); n++; if (nn(a) !== "1") silent++; if (!x.died) break; } return `${silent} of ${n} stops leave no trace of it`; };
    say(`unreadable case while another store saves: writes wait for the case load: ${await trace(true)}; writes that do not wait: ${await trace(false)}`); }

  // 2. Remove (§4, §7): one by one or all at once, three kinds of damage, killed at every step, then tried again.
  { let n = 0, lostText = 0, unnamed = 0, sound = 0, again = 0, file = 0, count = 0;
    for (const [bad, how, withPrev, all] of [[3, "field", false, false], [4, "field", false, false], [4, "cut", false, false], [4, "error", false, false], [4, "error", true, false], [4, "cut", true, true], [4, "error", false, true], [45, "field", false, true], [45, "error", false, true], [45, "error", true, true], [42, "error", false, false], [45, "error", 1, false]] as [number, "error" | "field" | "cut", boolean | 1, boolean][]) {
      const { d: base, kv: k0, run: r0_ } = await newPhone(); await put(k0, r0_, 100, { log: { at: 500, value: row("SOUND") }, filing: { SOUND: filed } });
      for (let i = 1; i <= bad; i++) { const rec = { log: { at: i, value: row("CASE" + i) } }; if (withPrev === true || withPrev === i) await put(k0, r0_, i, rec); await put(k0, r0_, i, { ...rec, filing: { ["CASE" + i]: filed } }); }
      for (let i = 1; i <= bad; i++) damage(base, i, how);
      const act = async (kv: Kv) => { const run = await launch(kv); const ns = run.unread.map((u) => u.n); if (all) await remove(kv, run, ns); else for (const [i, x] of ns.entries()) await remove(kv, run, [x], NOW + i); return run; };
      const free = new Kv(base.clone()); await act(free); const step = Math.max(1, Math.floor(free.steps / 150));
      for (let s = 0; s <= free.steps; s += s + step > free.steps && s < free.steps ? free.steps - s : step) {
        const d = base.clone(), was = new Map(base.files); await quiet(act(new Kv(d, s))); n++;
        const all_ = [...d.files.values()].join("\n"); if (how !== "error") for (let i = 1; i <= bad; i++) if (!all_.includes(JSON.stringify(was.get(key(i))!).slice(1, 60)) && !all_.includes(was.get(key(i))!.slice(0, 28))) lostText++;
        const a = await launch(new Kv(d)), shown = views(a.recs); if (!shown.log.some((x: Any) => x.caseId === "SOUND") || shown.filing.SOUND?.status !== "filed") sound++;
        // Every damaged case is still named, or its receipts stay under its label, or the marker says one was removed.
        for (let i = 1; i <= bad; i++) if (!a.unread.some((u) => u.n === i) && !shown.filing["CASE" + i] && !a.mark.removed?.all) unnamed++;
        const kv2 = new Kv(d), r2 = await launch(kv2); await remove(kv2, r2, r2.unread.map((u) => u.n), NOW + 100); const r3 = await launch(new Kv(d)); if (r3.unread.length || r3.many || r3.mode !== "records") again++;
        if (s === free.steps) { count++; for (let i = 1; i <= bad; i++) if (d.files.has(key(i)) && d.files.get(key(i)) === was.get(key(i))) file++; }
      }
    }
    say(`remove: ${n} stops over 12 set-ups; text lost ${lostText}, sound case or receipt lost ${sound}, case gone without a trace ${unnamed}, not finished by a second try ${again}; run to the end (${count}): ${file} damaged files left`); }

  { let n = 0, wrong = 0; for (const how of ["error", "field", "cut"] as const) for (let s = 0; ; s++) { const { d, kv: k0, run: r } = await newPhone(), log = { at: 0, value: row("A") }; await put(k0, r, 1, { log }); await put(k0, r, 1, { log, filing: { A: { status: "submitted" } } }); damage(d, 1, how); const text = d.files.get(key(1))!; const act = async (kv: Kv) => restore(kv, await launch(kv), 1); const x = await quiet(act(new Kv(d, s))); const a = await launch(new Kv(d)); n++;
      const back = views(a.recs).filing.A?.status === "held" && !a.unread.length, still = nn(a) === "1" && !!a.unread[0].prev; if (!(back || still) || (how !== "error" && back && ![...d.files.values()].some((t) => t.includes(JSON.stringify(text).slice(1, 28))))) wrong++; if (!x.died) { if (!back) wrong++; break; } }
    say(`restore previous after a lost Submit receipt: ${n} stops, ${wrong} neither named nor held, or without its copy`); }

  // 3. More than 40 (§6.2): other stores wait; Remove one brings it to 40 and opens the store; the cap on copies.
  { const { d, kv: k0, run: r } = await newPhone(); for (let i = 1; i <= 43; i++) await put(k0, r, i, { log: { at: i, value: row("CASE" + i) } }); for (let i = 1; i <= 41; i++) damage(d, i, "error");
    const kv = new Kv(d), run = await launch(kv), shut = run.many && !!(await quiet(put(kv, run, run.next, { log: { at: 99, value: row("N") } }))).error; await remove(kv, run, [1]); const open = run.mode === "records" && run.unread.length === 40; await put(kv, run, run.next, { log: { at: 99, value: row("N") } }); const a = await launch(new Kv(d));
    say(`41 unreadable: case write refused ${shut}; after Remove one: open ${open}, next launch names ${a.unread.length}, sound and new cases ${views(a.recs).log.length} of 3, longest marker here ${longest} characters`);
    say(`a marker with everything in it: ${JSON.stringify({ version: 1, state: "done", movedAt: "2026-12-22T12:00:00.000Z", old: Object.fromEntries(Object.keys(OLD).map((p) => [p, "99999999:4294967295"])), moved: 999999, removed: { day: "2026-12-22", all: true }, unread: Array.from({ length: LIMIT }, (_, i) => 999900 + i) }).length} characters of 1,024`);
    const c = new Kv(new Disk()), put_ = (k: string) => c.setItem(k, "x".repeat(1200)), left = async (at: number) => { await capCopies(c, at); const ks = await c.getAllKeys(); return [ks.filter((k) => k.startsWith(COPY)).length, ks.filter((k) => k.startsWith(GONE)).length].join("+"); };
    for (let i = 0; i < 5; i++) { await put_(COPY + (NOW + i)); await put_(GONE + (NOW + 10 + i)); } say(`copies after 5 restores and 5 removals (restores+removals): that day ${await left(NOW + 20)}, 30 days later ${await left(NOW + 31 * DAY)}`); }

  // 4. A refused group taken back, killed inside the take-back (§4).
  { let n = 0, named = 0, shutOut = 0, wrong = 0, worst = 0, later = 0, again = 0, mixed = 0; const rows = Array.from({ length: 100 }, (_, i) => row("R" + i));
    for (const from of [0, 1, 30, 60, 99]) for (let k = 100; k <= 100 + from + 1; k++) {
      const { d, kv: k0, run: r } = await newPhone(); await put(k0, r, 1, { log: { at: 0, value: row("A") }, filing: { A: filed } }); const e = d.clone(), kv = new Kv(e), run = await launch(kv), s0 = kv.steps; kv.killAt = s0 + k; kv.refuse = (kind, i) => kind === "file" && i >= s0 + from; await quiet(addNew(kv, run, rows));
      const k2 = new Kv(e), a = await launch(k2), v = views(a.recs); n++; worst = Math.max(worst, a.missing); if (a.unread.length) named++; if (a.many || a.mode !== "records") shutOut++; if (v.filing.A?.status !== "filed" || v.log.some((x: Any) => x.caseId !== "A" && !rows.some((y) => y.caseId === x.caseId))) wrong++;
      await k2.setItem("gas:preferences:v1", "{}"); const k3 = new Kv(e), b = await launch(k3); if (b.missing || b.unread.length) later++; await addNew(k3, b, rows); const c = views((await launch(new Kv(e))).recs); if (c.log.length !== 101 || new Set(c.log.map((x: Any) => x.caseId)).size !== 101) again++;
      if (a.missing > 40) { const f = d.clone(), kf = new Kv(f), rf = await launch(kf), s1 = kf.steps; kf.killAt = s1 + k; kf.refuse = (kind, i) => kind === "file" && i >= s1 + from; await quiet(addNew(kf, rf, rows)); f.bad.add(key(1)); const g = await launch(new Kv(f)); if (nn(g) !== "1" || g.missing !== a.missing) mixed++; }
    }
    say(`take-back killed at ${n} points: up to ${worst} listed with no text, counted as unreadable ${named}, whole store refused ${shutOut}, other cases wrong ${wrong}, still listed after another write and a relaunch ${later}, not completed by adding the file again ${again}; with one read error beside them, told apart wrongly ${mixed}`); }

  // 5. D-13 while a case is hidden or after it was removed (§6.3): random stores, one or two records hidden, then every path that adds a log entry.
  const hide = async (seeds = [11, 5, 99]) => {
    let seedN = 0; const rnd = (n: number) => (seedN = (Math.imul(seedN, 1103515245) + 12345) >>> 0, (seedN >>> 8) % n), pick = <T>(xs: T[]) => xs[rnd(xs.length)]; let games = 0, added = 0, offered = 0, heldRows = 0;
    for (const from of seeds) for (let g = ((seedN = from), 0); g < 3000; g++) {
      const L = ["A", "B", "C"], sentL = L.filter(() => rnd(2)), logL = L.filter((l) => sentL.includes(l) || rnd(2)), o: Any = { page: [page("p1", "A", 0, "t"), page("p2", pick(L)), page("p3", pick(L))], log: logL.map((l) => ({ ...row(l), legacyId: "old-" + l })), deleted: rnd(2) ? [bin(pick(L), 5)] : [], filing: Object.fromEntries(sentL.map((l) => [l, { status: rnd(2) ? "submitted" : "filed" }])) };
      const d = await seed(o); let kv = new Kv(d), run = await launch(kv); if (rnd(2)) for (const n of [...run.recs.keys()]) if (rnd(2)) await put(kv, run, n, run.recs.get(n)!); // some records have a previous copy
      const ns = [...run.recs.keys()], n1 = pick(ns); damage(d, n1, pick(["error", "field", "cut"] as const)); if (rnd(4) === 0) d.bad.add(prev(n1)); if (rnd(3) === 0) { const n2 = pick(ns); if (n2 !== n1) damage(d, n2, pick(["error", "field", "cut"] as const)); }
      games++; kv = new Kv(d); run = await launch(kv); const sentOld = new Set(sentL.map((l) => "old-" + l));
      for (let a = 0; a < 8; a++) { const v = views(run.recs), nx: Any = { page: [...v.page], log: [...v.log], deleted: [...v.deleted], filing: { ...v.filing } }, op = rnd(8), has_ = (l: string) => nx.log.some((x: Any) => x.caseId === l);
        if (op === 0 && nx.page.length) { const l = pick(nx.page as Any[]).draft.caseId; if (!has_(l)) { nx.log.push(row(l)); nx.deleted = nx.deleted.filter((t: Any) => t.case.caseId !== l); } } // Log case
        else if (op === 1) { const l = pick(L); if (!has_(l)) nx.log.push(row(l, 7)); } // Gas's CSV or an older backup
        else if (op === 2) { const l = pick(logL.length ? logL : L), id = "old-" + l; if (rnd(2)) { if (!nx.log.some((x: Any) => x.legacyId === id)) nx.log.push({ ...row(`M${g}-${a}`), legacyId: id }); } // the older log, under a new label
          else if (!has_(l) && !nx.log.some((x: Any) => x.of === l)) nx.log.push({ ...row(`M${g}-${a}`), of: l, reconcile: ["Imported from your case list: check the rest of the form"] }); } // the resident's own list, always a new label
        else if (op === 3 && nx.deleted.length) { const t = pick(nx.deleted as Any[]); if (!has_(t.case.caseId)) { nx.log.push(t.case); nx.deleted = nx.deleted.filter((y: Any) => y !== t); } } // Restore from Trash
        else if (op === 4 && run.unread.length) { await remove(kv, run, [pick(run.unread).n], NOW + a); continue; }
        else if (op === 5 && run.unread.some((u) => u.prev)) { await quiet(restore(kv, run, run.unread.find((u) => u.prev)!.n, NOW + a)); continue; }
        else if (op === 6) { kv = new Kv(d); run = await launch(kv); continue; } else continue;
        added += nx.log.length - v.log.length; await save(kv, run, nx); }
      const end = views((await launch(new Kv(d))).recs); for (const x of end.log) { const s = end.filing[x.caseId]; if (s?.status === "held") heldRows++; if ((sentL.includes(x.caseId) || sentL.includes(x.of) || sentOld.has(x.legacyId)) && r0(s) < 1) offered++; }
    }
    return `${games} stores, ${added} log entries added, ${heldRows} held at the end, ${offered} cases already sent offered for filing again`;
  };
  say(`hidden case: ${await hide()}`); RULES.imported = false; say(`  the same without the rule for imported rows: ${await hide()}`); RULES.imported = true; RULES.hold = false; say(`  the same without the held rule: ${await hide()}`); RULES.hold = true;
  { const { d, kv, run } = await newPhone(); await put(kv, run, 1, { log: { at: 0, value: row("A") } }); d.bad.add(key(1)); const k = new Kv(d), r = await launch(k), names: string[] = []; d.bad.clear(); for (let i = 0; i < 3; i++) names.push(nn(await launch(new Kv(d)))); const k2 = new Kv(d), r2 = await launch(k2); await remove(k2, r2, [1]); const end = await launch(new Kv(d));
    say(`one failed read, the file sound afterwards: named at the next launches ${names.join(", ")}; after Remove: named ${end.unread.length}, file on the phone ${d.files.has(key(1))}, marker removed ${JSON.stringify(end.mark.removed)} (${r.unread.length})`); }

  // 6. Two views at once: a log write adds a held receipt while a filing change waits (§2.1). The writer applies only what the change changed.
  { const now: Any = { A: { status: "ready" }, N: held }, base: Any = { A: now.A }, next: Any = { A: { status: "submitted" } }, diff = { ...now }; for (const l of new Set([...Object.keys(base), ...Object.keys(next)])) if (base[l] !== next[l]) { if (l in next) diff[l] = next[l]; else delete diff[l]; } say(`filing change made on an older list: held receipt kept ${diff.N === held} (whole list written instead: ${"N" in next}), change saved ${diff.A.status === "submitted"}`); }
  await eraseWithRealStore();
  await eraseThenRelaunch();
  await rawExport();
  await decisions();
}

/**
 * §7.2: the shared storage object, as S-347 should build it. `gate`: what a read waits for. "marker" is the rule: the
 * marker is known and an unfinished erase has ended. "none" is the text before the fifth review, "load" the whole case
 * load, "once" a marker read that is not tried again after an error.
 */
class GasStorage {
  lock: "open" | "running" | "erasing" | "many" = "open"; run?: Run; private finishing?: Promise<void>; private known?: Promise<void>; private loading?: Promise<void>;
  constructor(readonly inner: Kv, readonly gate: "marker" | "none" | "load" | "once" = "marker") {}
  finishErase = () => (this.finishing ??= erase(this.inner).then(() => void (this.lock = "open")).finally(() => (this.finishing = undefined)));
  /** The first call of a launch. An erase that is refused here leaves the lock at `erasing`; a failed marker read is tried again by the next call. */
  ready = () => (this.known ??= (async () => {
    const m = parse((await this.inner.multiGet([MARK])).get(MARK) ?? null);
    if (m?.state === "erasing" && this.lock === "open") { this.lock = "erasing"; await this.finishErase().catch(alive); }
  })().catch((e) => { alive(e); if (this.gate === "once") return; this.known = undefined; throw e; }));
  caseLoad = () => (this.loading ??= (async () => { await this.ready().catch(alive); if (this.lock === "open") { this.run = await launch(this.inner); if (this.run.many) this.lock = "many"; } })());
  private async pass() { await this.ready(); await this.caseLoad(); if (this.lock === "running" || this.lock === "many") throw Error("NOT_SAVED"); if (this.lock === "erasing") await this.finishErase().catch((e) => { alive(e); throw Error("NOT_SAVED"); }); }
  private own(k: string) { if (RE.test(k)) throw Error("a case key is not given through gasStorage"); }
  async getItem(k: string) { this.own(k); await tick(); if (this.gate === "load") await this.caseLoad(); else if (this.gate !== "none") await this.ready(); return this.lock === "running" || this.lock === "erasing" ? null : (await this.inner.multiGet([k])).get(k) ?? null; }
  async setItem(k: string, v: string) { this.own(k); await tick(); await this.pass(); await this.inner.setItem(k, v); await tick(); }
}
const tick = () => new Promise<void>((r) => setImmediate(r));
/** The real `Store` with the new `forget`; `wait` off shows why it waits for its own queue. */
async function forgetful() {
  const { Store } = await import("../../expo/services/store");
  return class Forgets extends Store<string[]> {
    constructor(kv: Any, k: string) { super(kv, k, [], (v): v is string[] => Array.isArray(v)); }
    forget(wait: boolean) {
      const s = this as Any, now = () => { s.loading = Promise.resolve(); s.valid = true; s.recoveries++; s.publish([]); };
      if (!wait) { now(); return Promise.resolve(); }
      const run = s.queue.then(now); s.queue = run; return run as Promise<void>;
    }
  };
}
async function eraseWithRealStore() {
  const Forgets = await forgetful();
  const K = "gas:board:v1", long = "OLD".padEnd(1300, "o");
  const runs = async (safe: boolean) => { let n = 0, back = 0, lost = 0, shown = 0;
    for (let at = 0; at < 12; at++) for (const fail of [0, 1, 2]) { const d = new Disk(), g = new GasStorage(new Kv(d)), s = new Forgets(g, K); await s.update(() => [long]); const busy = s.update((v) => [...v, "LATE"]).catch(() => {}); for (let i = 0; i < at; i++) await tick(); let left = fail; g.inner.refuse = (k) => k === "manifest" && left > 0 && !!left--;
      if (safe) g.lock = "running"; else g.lock = "erasing"; const ok = await (async () => { await g.inner.setItem(MARK, JSON.stringify({ state: "erasing" })).catch(alive); await s.forget(safe); await tick(); await erase(g.inner); })().then(() => true, () => false); g.lock = ok ? "open" : "erasing"; await busy; await tick(); n++;
      if (s.snapshot().data.length) shown++; if ([...d.files.values()].some((t) => t.includes("OLD")) && ok) back++;
      let saved = false; for (let i = 0; i < 4 && !saved; i++) saved = await s.update((v) => [...v, "NEW"]).then(() => true, () => false); const text = (await new Kv(d).multiGet([K])).get(K) ?? ""; if (!saved || !text.includes("NEW")) lost++; if (saved && (text.includes("OLD") || text.includes("LATE"))) back++; }
    return `${n} erases with a write under way: old data back ${back}, still shown ${shown}, the next save lost ${lost}`; };
  say(`forget waits for its queue, writes refused meanwhile: ${await runs(true)}`); say(`  forget at once: ${await runs(false)}`);
  const slot = async (through: boolean, lock: "erasing" | "many") => { const d = new Disk(), inner = new Kv(d), g = new GasStorage(inner); await inner.setItem("gas:board:v1", long); await inner.setItem(MARK, JSON.stringify({ state: lock === "many" ? "done" : "erasing" })); g.lock = lock; const w = await quiet((through ? g : inner).setItem("gas:capture-note:v1", "note")); if (lock === "erasing") await launch(new Kv(d)); return w.error ? "refused" : "gas:capture-note:v1" in d.manifest ? "kept" : "erased after it was saved"; };
  say(`note slot (S-346) through the shared storage: during an unfinished erase ${await slot(true, "erasing")}, with more than 40 unreadable ${await slot(true, "many")}; with plain setItem: ${await slot(false, "erasing")}, ${await slot(false, "many")}`);
}

/** Every native call takes a turn, and calls run in the order they were made, as on the storage queue of iOS. */
class Slow extends Kv {
  calls = 0; notOpened = 0; ahead: Record<string, string> = {};
  private async turn() { await tick(); this.calls++; if (this.notOpened > 0) { this.notOpened--; throw Error("manifest unreadable"); } }
  async getAllKeys() { await this.turn(); return super.getAllKeys(); }
  async multiGet(ks: string[]) { await this.turn(); for (const k of ks) this.ahead[k] ??= `${this.calls - 1} and ${this.opened}`; return super.multiGet(ks); }
  async multiSet(kvs: [string, string][]) { await this.turn(); return super.multiSet(kvs); }
  async multiRemove(ks: string[]) { await this.turn(); return super.multiRemove(ks); }
}

/** §7.1, §7.2: an erase cut short, then a relaunch in which every store loads as useStore and StoreHealth do, then one edit in each. */
async function eraseThenRelaunch() {
  const Forgets = await forgetful(); type S = InstanceType<typeof Forgets>;
  const PREFS = "gas:preferences:v1", KEYS = ["gas:board:v1", "gas:attending-prefs:v1", "gas:case-templates:v1", "gas:my-checklists:v1", PREFS], NOTE = "gas:capture-note:v1";
  // Preferences stay under 1,024 characters, so their text lives in the manifest; the others have a file each.
  const old = (k: string) => (k === PREFS ? "OLD" : "OLD".padEnd(1300, "o")), hasOld = (d: Disk) => Object.entries(d.manifest).some(([k, v]) => k.startsWith("gas:") && (v === null ? d.files.get(k) ?? "" : v).includes("OLD")) || [...d.files.values()].some((t) => t.includes("OLD"));
  const filled = async () => { const d = new Disk(), kv = new Kv(d); await setMark(kv, { state: "done", old: {} }); const run = await launch(kv); for (const n of [1, 2, 3]) await put(kv, run, n, { log: { at: n, value: row("OLD" + n) }, filing: { ["OLD" + n]: filed } }); for (const k of KEYS) { await kv.setItem(k + ":previous", store([old(k)])); await kv.setItem(k, store([old(k)])); } await kv.setItem(NOTE, old(NOTE)); return d; };
  /** The app's own Erase, §7.1 steps 1 to 4, in a session where everything was loaded. */
  const eraseNow = async (kv: Kv) => { const g = new GasStorage(kv), ss = KEYS.map((k) => new Forgets(g, k)); await Promise.all(ss.map((s) => s.load())); await g.caseLoad(); g.lock = "running"; await kv.setItem(MARK, JSON.stringify({ state: "erasing" })).catch(alive); for (const s of ss) await s.forget(true); await erase(kv); g.lock = "open"; };
  type Order = "before" | "after" | "late"; type Gate = GasStorage["gate"];
  /** One launch: load all, then edit all. `shown`: anything from before the erase reached a listener. */
  const session = async (kv: Slow, gate: Gate, order: Order) => {
    const g = new GasStorage(kv, gate), ss = KEYS.map((k) => new Forgets(g, k)); let shown = false, note: string | null = null; ss.forEach((s) => s.subscribe(() => { if (JSON.stringify(s.snapshot().data).includes("OLD")) shown = true; }));
    const loads = () => [...ss.map((s) => s.load()), g.getItem(NOTE).then((t) => { note = t; if (t?.includes("OLD")) shown = true; }, alive)];
    if (order === "before") { const l = loads(); await Promise.all([...l, g.caseLoad()]); } else { const c = g.caseLoad(); if (order === "late") await c; await Promise.all([c, ...loads()]); }
    if (g.run && views(g.run.recs).log.length) shown = true;
    let saved = 0; for (const s of ss) for (let i = 0; i < 5; i++) if (await s.update((v) => [...v, "NEW"]).then(() => true, (e) => { alive(e); return false; })) { saved++; break; }
    if (!kv.dead) for (let i = 0; i < 5; i++) if (!(await quiet(g.setItem(NOTE, (note ?? "") + "NEW"))).error) { saved++; break; }
    if (kv.dead) throw new Dead(); return { shown, saved, g };
  };
  const seedDisk = await filled(), free = new Kv(seedDisk.clone()); await eraseNow(free);
  const erasing = (d: Disk) => parse(d.manifest[MARK] ?? null)?.state === "erasing";
  // Every disk an unfinished erase can leave: killed at each step, or refused once at each step and then closed.
  const cut: Disk[] = []; for (let s = 0; s <= free.steps; s++) { const d = seedDisk.clone(); await quiet(eraseNow(new Kv(d, s))); if (erasing(d)) cut.push(d); } const kills = cut.length;
  for (let s = 0; s <= free.steps; s++) { const d = seedDisk.clone(); await quiet(eraseNow(new Kv(d, Infinity, (_, n) => n !== s))); if (erasing(d)) cut.push(d); }
  const relaunch = async (gate: Gate, again: boolean) => {
    let n = 0, shown = 0, back = 0, unsaved = 0;
    const one = async (d: Disk, order: Order, kv: Slow) => { const r = await quiet(session(kv, gate, order)); n++; if (r.v?.shown) shown++; if (r.v && hasOld(d)) back++; if (r.v && r.v.saved !== KEYS.length + 1) unsaved++; return r; };
    for (const from of cut) for (const order of ["before", "after", "late"] as Order[]) {
      const d = from.clone(), kv = new Slow(d); await one(d, order, kv);
      if (!again) continue;
      for (let s = 0; s <= kv.steps; s++) { const e = from.clone(); await quiet(session(new Slow(e, s), gate, order)); await one(e, order, new Slow(e)); } // killed again, then a third launch
      for (const times of [1, 2, 3]) { const e = from.clone(), k = new Slow(e); let left = times; k.refuse = (kind) => kind === "manifest" && left > 0 && !!left--; await one(e, order, k); await one(e, order, new Slow(e)); } // the finishing refused too
      for (const times of [1, 2, 4]) { const e = from.clone(), k = new Slow(e); k.notOpened = times; const r = await quiet(session(k, gate, order)); n++; if (r.v?.shown) shown++; await one(e, order, new Slow(e)); } // the manifest cannot be opened at first
    }
    return `${n} launches: erased data shown ${shown}, on the phone after one edit in each store ${back}, an edit not saved ${unsaved}`;
  };
  say(`erase cut short (${kills} by a kill, ${cut.length - kills} refused), relaunch, stores loading before, just after and well after the case load starts, then one edit in each store:`);
  say(`  reads wait for the marker and the erase: ${await relaunch("marker", false)}`); say(`  reads do not wait: ${await relaunch("none", false)}`);
  say(`  reads wait, and that launch is killed at each step, refused 1-3 times, or cannot open the key list 1, 2 or 4 times: ${await relaunch("marker", true)}`);
  { const tries = async (gate: Gate) => { let shown = 0, back = 0, n = 0; for (const from of cut) for (const order of ["before", "after"] as Order[]) { const d = from.clone(), k = new Slow(d); k.notOpened = 1; const r = await quiet(session(k, gate, order)); n++; if (r.v?.shown) shown++; if (hasOld(d)) back++; } return `shown ${shown} and saved ${back} of ${n}`; };
    say(`  key list not opened at the first call: marker read tried again ${await tries("marker")}; not tried again ${await tries("once")}`); }
  // The first frame waits for preferences: what the phone does before their text is there, with 1,000 cases.
  { const d = new Disk(), k0 = new Kv(d); await setMark(k0, { state: "done", old: {} }); await k0.multiSet(Array.from({ length: 1000 }, (_, i) => [key(i + 1), pack({ log: { at: i, value: row("C" + i) } })] as [string, string])); await k0.setItem(PREFS, store(["p"]).trimEnd());
    const ahead = async (gate: Gate, order: "before" | "after") => { const kv = new Slow(d.clone()), g = new GasStorage(kv, gate), s = new Forgets(g, PREFS); if (order === "before") { const l = s.load(); await Promise.all([l, g.caseLoad()]); } else { const c = g.caseLoad(); await Promise.all([c, s.load()]); } return kv.ahead[PREFS]; };
    say(`first frame, 1,000 cases, storage calls and opened files ahead of the read of preferences (their load before / just after the case load starts): reads wait for the marker: ${await ahead("marker", "before")} / ${await ahead("marker", "after")}; for the whole case load: ${await ahead("load", "before")} / ${await ahead("load", "after")}`); }
  // Erase while a store's first read is still under way.
  { let n = 0, shown = 0, back = 0; for (let at = 0; at < 10; at++) { const d = seedDisk.clone(), kv = new Slow(d), g = new GasStorage(kv), s: S = new Forgets(g, KEYS[0]); await g.caseLoad(); const l = s.load(); for (let i = 0; i < at; i++) await tick(); g.lock = "running"; await kv.setItem(MARK, JSON.stringify({ state: "erasing" })); await s.forget(true); await erase(kv); g.lock = "open"; await l; n++; if (s.snapshot().data.length) shown++; await s.update((v) => [...v, "NEW"]); if (hasOld(d)) back++; }
    say(`erase started while a store's first read is under way: ${n} erases, still shown ${shown}, saved again ${back}`); }
}

/** §7, raw export: case records from memory, unreadable ones from the texts kept at launch. `storage`: the rule before the fifth review. */
async function exportRaw(kv: Kv, run: Run, how: "memory" | "storage") {
  const out: Record<string, string> = {}, failed: string[] = [], all = (await kv.getAllKeys()).filter((k) => k.startsWith("gas:"));
  const { got, bad } = await readEach(kv, how === "storage" ? all : all.filter((k) => !RE.test(k))); for (const [k, t] of got) if (bad.has(k)) failed.push(k); else if (t !== null) out[k] = t;
  if (how === "memory") { for (const [n, r] of run.recs) out[key(n)] = JSON.stringify(r); for (const u of run.unread) { if (u.text !== null) out[key(u.n)] = u.text; else failed.push(key(u.n)); if (u.prevText !== null) out[prev(u.n)] = u.prevText; } }
  return { out, failed };
}
async function rawExport() {
  // 1. A sound case, one failed read during the export, a small write or a new case, a relaunch; then its label is added again from a CSV.
  const failing = async (how: "memory" | "storage") => {
    let n = 0, gone = 0, silent = 0, offered = 0, missing = 0;
    for (const changed of [false, true]) for (const which of [key, prev]) for (const at of [1, 2, 3]) for (const then of ["a new case", "another store"]) {
      if (which === prev && !changed) continue; // the move writes no previous copy
      const L = ["A", "B", "C"], d = await seed({ page: [page("p1", "A", 0, "t")], log: L.map((l) => row(l)), deleted: [], filing: { A: filed, B: { status: "submitted" }, C: filed } }); await launch(new Kv(d));
      if (changed) { const k0 = new Kv(d), r0_ = await launch(k0); for (const [x, r] of [...r0_.recs]) await put(k0, r0_, x, r); }
      const kv = new Kv(d), run = await launch(kv); d.bad.add(which(at)); kv.cache.clear(); kv.caseReads = []; const { out } = await exportRaw(kv, run, how); d.bad.clear(); n++;
      if (how === "memory") assert.equal(kv.caseReads.length, 0); if (!L.every((l) => Object.entries(out).some(([k, t]) => RE.test(k) && t.includes(`"log":{"at":${L.indexOf(l)},"value":{"caseId":"${l}"`)))) missing++;
      if (then === "a new case") await save(kv, run, { ...views(run.recs), log: [...views(run.recs).log, row("NEW")] }); else await kv.setItem("gas:preferences:v1", "{}");
      const k2 = new Kv(d), r2 = await launch(k2), v = views(r2.recs); if (L.some((l) => !v.log.some((x: Any) => x.caseId === l))) { gone++; if (!r2.unread.length && !r2.missing) silent++; }
      await save(k2, r2, { ...v, log: [...v.log, ...L.filter((l) => !v.log.some((x: Any) => x.caseId === l)).map((l) => row(l, 7))] }); const e = views((await launch(new Kv(d))).recs); if (e.log.some((x: Any) => L.includes(x.caseId) && r0(e.filing[x.caseId]) < 1)) offered++;
    }
    return `${n} exports: a case not in the file ${missing}, gone at the next launch ${gone}, of these not named ${silent}, a sent case offered for filing ${offered}`;
  };
  say(`raw export with one failed read: case records from memory: ${await failing("memory")}`); say(`  read from storage: ${await failing("storage")}`);
  // 2. After the load no code reads a case key: random saves, removals, restores and exports, counted at the storage.
  { let seedN = 3; const rnd = (n: number) => (seedN = (Math.imul(seedN, 1103515245) + 12345) >>> 0, (seedN >>> 8) % n); let acts = 0, reads = 0, through = 0, left = 0;
    for (let g = 0; g < 1000; g++) { const L = ["A", "B", "C", "D"], d = await seed({ page: [page("p1", "A", 0, "t"), page("p2", "D")], log: L.slice(0, 3).map((l) => row(l)), deleted: [bin("Z")], filing: { A: filed } }); const k0 = new Kv(d), first = await launch(k0); for (const x of [...first.recs.keys()]) if (rnd(2)) await put(k0, first, x, first.recs.get(x)!);
      for (const x of first.recs.keys()) if (rnd(3) === 0) { damage(d, x, (["error", "field", "cut"] as const)[rnd(3)]); if (d.files.has(prev(x)) && rnd(2)) d.files.set(prev(x), "PREV-DAMAGED".padEnd(1200, "~")); }
      const kv = new Kv(d), run = await launch(kv); kv.caseReads = [];
      for (let a = 0; a < 6; a++) { const v = views(run.recs), op = rnd(5); acts++;
        if (op === 0) await save(kv, run, { ...v, log: [...v.log, row(`N${g}-${a}`)] }); else if (op === 1 && v.log.length) await save(kv, run, { ...v, log: v.log.slice(1) });
        else if (op === 2 && run.unread.length) { const u = run.unread[rnd(run.unread.length)]; await remove(kv, run, [u.n], NOW + a); const copy = d.files.get(GONE + (NOW + a)) ?? ""; for (const t of [u.text, u.prevText]) if (t !== null && !copy.includes(JSON.stringify(t).slice(1, 40))) left++; }
        else if (op === 3 && run.unread.some((u) => u.prev)) await quiet(restore(kv, run, run.unread.find((u) => u.prev)!.n, NOW + a));
        else { const { out, failed } = await exportRaw(kv, run, "memory"); for (const u of run.unread) if (u.text === null ? !failed.includes(key(u.n)) : out[key(u.n)] !== u.text) left++; for (const u of run.unread) if (u.prevText !== null && out[prev(u.n)] !== u.prevText) left++; for (const n of run.recs.keys()) if (!out[key(n)]) left++; } }
      reads += kv.caseReads.length; const s = new GasStorage(kv); if (!(await quiet(s.getItem(key(1)))).error) through++; }
    say(`after the load: ${acts} saves, removals, restores and exports: case keys read from storage ${reads}, given through the shared object ${through}; a record or a kept text missing from an export or a removal copy ${left}`); }
  // 3. The load did not read the records (a marker this build does not know): the export has to. Writes are refused first, and stay refused if a read fails.
  { const unknown = async (locked: boolean) => { let n = 0, lost = 0, missing = 0, shut = 0; for (const fails of [0, 1]) for (const at of [1, 2, 3]) { const d = await seed({ page: [], log: ["A", "B", "C"].map((l) => row(l)), deleted: [], filing: { A: filed } }); await launch(new Kv(d)); const done = d.manifest[MARK]!; d.manifest[MARK] = JSON.stringify({ state: "later" });
        const kv = new Kv(d), g = new GasStorage(kv); await g.caseLoad(); if (g.run!.mode !== "error" || g.run!.recs.size) missing++; if (fails) d.bad.add(key(at)); if (locked) g.lock = "many"; const { failed } = await exportRaw(kv, g.run!, "storage"); if (locked && !failed.length) g.lock = "open"; d.bad.clear(); if (failed.length !== fails) missing++;
        if ((await quiet(g.setItem("gas:preferences:v1", "{}"))).error) shut++; n++; d.manifest[MARK] = done; const v = views((await launch(new Kv(d))).recs); if (v.log.length !== 3) lost++; } return `${n} exports, another store's write refused ${shut}, a case lost for the build that knows the marker ${lost}`; };
    say(`marker of an unknown state: writes refused while the export reads: ${await unknown(true)}; not refused: ${await unknown(false)}`); }
}

// ---- The lead's decisions of 22 December 2026 (§4.1, §6.4, §7, §8), each run with the rule and without it ----
const dayAt = (n: number) => new Date(Date.UTC(2026, 11, 1 + n)).toISOString().slice(0, 10), dated = (l: string, date: string, x = 0) => ({ caseId: l, x, date });
const random = (from: number) => { let s = from; return (n: number) => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % n); };
const REMOVED_IDS = async (d: Disk) => (await launch(new Kv(d))).unread.length;
async function decisions() {
  const today = clock.day;
  // 1. The day of a removal. A phone whose clock can be right, moved by time zones or wrong; a case is sent only when its date is not after the phone's day (S-163).
  type Clock = "right" | "zones" | "wrong"; type Act = { sentLater?: boolean; copyLater?: boolean };
  const games = async (how: Clock, o: Act = {}) => {
    let removed = 0, sentGone = 0, offered = 0, after = 0, heldAfter = 0, marks = 0, writes = 0;
    for (let g = 0; g < 1500; g++) { const rnd = random(g * 7919 + 13); let t = 20, off = 0, hours = 480; const { d, kv: k0, run: r0_ } = await newPhone(); let kv = k0, run = r0_; const sent = new Set<string>(), csv: Any[] = [], fresh = new Set<string>(); let gone = false; clock.day = dayAt(t); let id = 0;
      const turn = () => { t += rnd(2); if (how === "zones") { hours += rnd(30); t = Math.floor((hours + [-10, -5, 0, 9, 13][rnd(5)]) / 24); } if (how === "wrong" && rnd(4) === 0) off = [0, 0, -40, 25][rnd(4)]; clock.day = dayAt(t + off); };
      for (let a = 0; a < 24; a++) { turn(); const v = views(run.recs), op = rnd(7), open = v.log.filter((x: Any) => r0(v.filing[x.caseId]) < 1);
        if (op <= 1) { const l = `C${id++}`; await save(kv, run, { ...v, log: [...v.log, dated(l, dayAt(t + off - rnd(3)))] }); if (gone) fresh.add(l); }
        else if (op <= 3 && open.length) { const x = open[rnd(open.length)]; if (x.date <= clock.day) { sent.add(x.caseId); await save(kv, run, { ...v, filing: { ...v.filing, [x.caseId]: { status: "submitted" } } }); } }
        else if (op === 4 && o.sentLater && sent.size) { const x = v.log.find((y: Any) => sent.has(y.caseId)); if (x) await save(kv, run, { ...v, log: v.log.map((y: Any) => (y === x ? { ...x, date: dayAt(t + off + 1 + rnd(6)) } : y)), filing: { ...v.filing, [x.caseId]: { status: "changed" } } }); }
        else if (op === 5 && run.recs.size) { // one record gives a read error, with its previous copy; it is removed at the next launch
          const n = [...run.recs.keys()][rnd(run.recs.size)], r = run.recs.get(n)!; if (!r.log) continue; d.bad.add(key(n)); if (d.files.has(prev(n))) d.bad.add(prev(n)); csv.push(o.copyLater ? { ...r.log.value, date: dayAt(t + off + 3) } : r.log.value); if (sent.has(r.log.value.caseId)) sentGone++;
          marks += kv.manifests; kv = new Kv(d); run = await launch(kv); turn(); await remove(kv, run, run.unread.map((u) => u.n), NOW + a); gone = true; removed++; }
        else if (op === 6 && csv.length) { const x = csv.splice(rnd(csv.length), 1)[0]; if (!v.log.some((y: Any) => y.caseId === x.caseId)) await save(kv, run, { ...v, log: [...v.log, x] }); }
        writes++; }
      const v = views((await launch(new Kv(d))).recs); await save(kv, run, { ...views(run.recs), log: [...views(run.recs).log, ...csv.filter((x) => !v.log.some((y: Any) => y.caseId === x.caseId))] });
      if (gone) for (let i = 0; i < 10; i++) { t += 1; clock.day = dayAt(t); const l = `Z${i}`; await save(kv, run, { ...views(run.recs), log: [...views(run.recs).log, dated(l, clock.day)] }); fresh.add(l); }
      const e = views((await launch(new Kv(d))).recs); for (const x of e.log) { if (sent.has(x.caseId) && r0(e.filing[x.caseId]) < 1) offered++; if (/^Z/.test(x.caseId)) { after++; if (e.filing[x.caseId]?.status === "held") heldAfter++; } } }
    clock.day = today; return `${removed} removals, ${sentGone} of a sent case: offered for filing again ${offered}; cases logged on the 10 days after: held ${heldAfter} of ${after}`; };
  say("the hold after a removal, no label known:");
  for (const how of ["right", "zones", "wrong"] as Clock[]) for (const rule of ["rule", "local", "none"] as const) { RULES.day = rule; say(`  clock ${how}; ${{ rule: "tomorrow or the latest date Gas can read", local: "only the local day of the removal", none: "no day" }[rule]}: ${await games(how)}`); } RULES.day = "rule";
  say(`  LIMIT, a sent case given a later date and then lost: ${await games("right", { sentLater: true })}`);
  say(`  LIMIT, the copy added again has a later date than the case had: ${await games("right", { copyLater: true })}`);
  { const { d, kv, run } = await newPhone(); for (const l of ["A", "B", "C"]) await save(kv, run, { ...views(run.recs), log: [...views(run.recs).log, row(l)] }); const days: string[] = []; await put(kv, run, 2, run.recs.get(2)!); // B has a previous copy, so its label is known
    for (const [n, day] of [[1, "2026-12-22"], [2, "2026-12-24"], [3, "2026-12-20"]] as [number, string][]) { clock.day = day; d.bad.add(key(n)); const k = new Kv(d), r = await launch(k); await remove(k, r, [n]); days.push(`${day} -> ${JSON.stringify(r.mark.removed)}`); } clock.day = today; say(`  three removals, the second with a known label, the third with the clock back: ${days.join("; ")}`); }

  // 2. A moved record whose file is gone with no read error.
  const L = ["A", "B", "C"], start = async (filing: Any = { A: filed, B: { status: "submitted" }, C: filed }) => { const d = await seed({ page: [page("p1", "A", 0, "t")], log: L.map((l) => row(l)), deleted: [], filing }); await launch(new Kv(d)); return d; };
  const lostFile = async () => { let n = 0, named = 0, offered = 0, oldGone = 0;
    for (const at of [1, 2, 3]) for (const others of [false, true]) for (const then of ["add again", "day 30"]) { const d = await start(); if (others) { const k = new Kv(d), r = await launch(k); for (const x of [1, 2, 3]) if (x !== at) await put(k, r, x, r.recs.get(x)!); } d.files.delete(key(at)); n++;
      const k1 = new Kv(d), r1 = await launch(k1, 1); if (r1.unread.length) named++; await k1.setItem("gas:preferences:v1", "{}"); const k2 = new Kv(d), r2 = await launch(k2, 1); if (!d.files.has(OLD.log)) oldGone++;
      if (then === "add again") { const v = views(r2.recs); await save(k2, r2, { ...v, log: [...v.log, ...L.filter((l) => !v.log.some((x: Any) => x.caseId === l)).map((l) => row(l, 7))] }); const e = views((await launch(new Kv(d))).recs); if (e.log.some((x: Any) => r0(e.filing[x.caseId]) < 1)) offered++; } }
    return `${n} losses: named ${named}, old stores removed on day 30 ${oldGone}, a sent case offered for filing ${offered} of ${n / 2}`; };
  say(`moved record, file gone, no error: with the highest number in the marker: ${await lostFile()}`); RULES.moved = false; say(`  without it: ${await lostFile()}`); RULES.moved = true;
  // Gas's own removals, cut short once and the clean-up cut short again, are never named.
  { const cut = async () => { let n = 0, named = 0, stillNamed = 0; for (const how of ["delete", "remove"]) for (let s = 0; ; s++) { const base = await start({ A: filed }); if (how === "remove") { base.bad.add(key(3)); for (const k of Object.values(OLD)) base.files.delete(k); }
        const act = async (kv: Kv) => { const r = await launch(kv); if (how === "remove") return remove(kv, r, r.unread.map((u) => u.n)); const v = views(r.recs); await save(kv, r, { page: v.page, log: v.log.filter((x: Any) => x.caseId !== "B"), deleted: [], filing: v.filing }); };
        const x = await quiet(act(new Kv(base, s))), clean = await REMOVED_IDS(base.clone()); if (clean) { stillNamed++; continue; } // stopped before step 2 of Remove was done
        for (let s2 = 0; ; s2++) { const d = base.clone(), y = await quiet(launch(new Kv(d, s2))); n++; if (await REMOVED_IDS(d)) named++; if (!y.died) break; } if (!x.died) break; } return `${n} double stops, ${named} named as unreadable though the first stop was past the empty record; ${stillNamed} first stops before it, still named`; };
    say(`a removal by Gas cut short twice: ${await cut()}`); }
  // The last moved case is deleted, then a take-back is cut short: with numbers above the highest one, nothing is named.
  { const reuse = async () => { let n = 0, named = 0; const rows = Array.from({ length: 100 }, (_, i) => row("R" + i)); for (let k = 100; k <= 161; k++) { const d = await start({ A: filed }), kv = new Kv(d), r = await launch(kv), v = views(r.recs); await save(kv, r, { ...v, log: v.log.filter((x: Any) => x.caseId === "A") }); const k1 = new Kv(d), r1 = await launch(k1), s0 = k1.steps; k1.killAt = s0 + k; k1.refuse = (kind, i) => kind === "file" && i >= s0 + 60; await quiet(addNew(k1, r1, rows)); n++; if ((await launch(new Kv(d))).unread.length) named++; } return `${named} of ${n}`; };
    const w = await reuse(); RULES.above = false; say(`new numbers above the highest moved one: a take-back cut short named as unreadable ${w}; numbers used again: ${await reuse()}`); RULES.above = true; }

  // 3. Remove stopped after its empty previous copy: that copy is not one to restore.
  { const empties = async () => { let n = 0, bad = 0; for (let s = 0; ; s++) { const d = await start(), k0 = new Kv(d), r0_ = await launch(k0); await put(k0, r0_, 2, r0_.recs.get(2)!); d.files.set(key(2), "#".repeat(1200)); d.files.set(prev(2), "#".repeat(1200)); const x = await quiet((async (kv: Kv) => { const r = await launch(kv); await remove(kv, r, [2]); })(new Kv(d, s))); const a = await launch(new Kv(d)); n++; if (a.unread.some((u) => u.prev !== null || u.labels !== null)) bad++; if (!x.died) break; } return `${bad} of ${n}`; };
    const w = await empties(); RULES.emptyPrev = false; say(`remove stopped: an empty previous copy offered for Restore ${w}; when it counts as readable ${await empties()}`); RULES.emptyPrev = true; }
  { const { kv, run } = await newPhone(); const both = { page: { at: 0, value: page("p1", "A") } }; await put(kv, run, 1, { ...both, log: { at: 0, value: row("A") } }); await put(kv, run, 2, { page: { at: 1, value: page("p2", "A") } }); await put(kv, run, 2, { page: { at: 1, value: page("p2", "A", 1) } }); const d = kv.d; damage(d, 2, "error"); const k = new Kv(d), r = await launch(k); const ok = !(await quiet(restore(k, r, 2))).error; const k2 = new Kv(d), r2 = await launch(k2); await put(k2, r2, 3, { log: { at: 2, value: row("Q") } }); await put(k2, r2, 3, { log: { at: 2, value: row("Q", 1) } }); damage(d, 3, "error"); const k3 = new Kv(d), r3 = await launch(k3); await save(k3, r3, { ...views(r3.recs), log: [...views(r3.recs).log, row("Q", 5)] }); const no = !!(await quiet(restore(k3, r3, 3))).error; say(`restore previous: allowed when only a page has the label ${ok}; refused when a log entry has it ${no}`); }

  // 4. A purge is told from the second write of a Restore; a lost marker is written again.
  { const purge = async () => { const d = await seed({ page: [page("p1", "GONE"), page("p2", "BACK")], log: [], deleted: [bin("GONE", 0, "p1"), bin("BACK", 0, "p2")], filing: {} }); await launch(new Kv(d)); const kv = new Kv(d), r = await launch(kv); for (const n of [1, 2]) await put(kv, r, n, r.recs.get(n)!); let v = views(r.recs); await save(kv, r, { ...v, deleted: v.deleted.filter((t: Any) => t.case.caseId !== "GONE") }); v = views(r.recs); await save(kv, r, { ...v, log: [row("BACK")] }); v = views(r.recs); await save(kv, r, { ...v, deleted: [] }); return `purged entry still in a previous copy ${(d.files.get(prev(1)) ?? "").includes('"deleted":[{')}, Restore keeps its previous copy ${d.files.has(prev(2))}`; };
    say(`purge known by its label: ${await purge()}`); RULES.purge = false; say(`  not told: ${await purge()}`); RULES.purge = true; }
  { const d = await start(), kv = new Kv(d), r = await launch(kv); await put(kv, r, 1, r.recs.get(1)!); delete d.manifest[MARK]; d.bad.add(key(2)); const k = new Kv(d), a = await launch(k); await save(k, a, { ...views(a.recs), log: [...views(a.recs).log, row("B", 7)] }); const b = await launch(new Kv(d)), v = views(b.recs); say(`marker lost, one record unreadable: moved again ${!b.mark.removed}, named ${nn(b)}, B added again ${v.filing.B?.status}, old stores there after day 30 ${await launch(new Kv(d), 1).then(() => d.files.has(OLD.log))}`); }
}
