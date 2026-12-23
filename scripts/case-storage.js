/**
 * S-345: how the check scripts read and write stored cases. The only file in scripts/ that names the four old case
 * keys. The storage rules are ops/adr/ADR-007-one-record-per-case.md, sections 3 to 5.
 *
 * The marker alone decides where the cases are: state "done" means one record per case; state "old", or no marker, means
 * the four old stores. Any other marker throws, and so does a record or an old store that cannot be read. Nothing falls
 * back. Of a part's value the label or the receipt's status is checked, and the type of each field in TYPES that is
 * there; a field that is missing, or a wrong word in it, is not noticed, as the app's validators would
 * (expo/tests/case-storage-s345.test.ts compares the two).
 *
 * Parts: "pages" (preparations), "log", "trash", "filing".
 *
 *   const storage = require("./case-storage");
 *   await storage.read(page, "log")                     the list; throws when the old store was never written
 *   await storage.readOr(page, "log", [])               the same, with a value for a store never written
 *   await storage.write(page, "pages", list)            replaces the whole list; reload the app to show it
 *   await storage.raw(page, "pages")                    the stored text, to tell whether anything was written
 *   await storage.source(page)                          "records" or "old"
 *   await storage.evaluate(page, (s, n) => s.read("log").length === n, 2)    the same calls inside the page
 *   await storage.waitFor(page, (s, n) => s.readOr("log", []).length === n, 2, { timeout: 10000 })
 *   const refused = await storage.refuseNextWrite(page, "log"); ... await refused()   whether the refusal fired
 *   storage.seed(map).write("log", list)                the same calls on a {key: text} map, changed in place
 *
 * For scripts/kill-test.py:  node scripts/case-storage.js keys
 *                            node scripts/case-storage.js summary < map.json   ({key: text, or null when it has none})
 */
const KEYS = {
  marker: "gas:case-store:v1",
  record: "gas:case:v1:",
  /** Where each part sits in a record. */
  fields: { pages: "page", log: "log", trash: "deleted", filing: "filing" },
  old: {
    pages: "gas:cases-workspace:v1",
    log: "gas:acgme-cases:v1",
    trash: "gas:acgme-trash:v1",
    filing: "gas:acgme-filing:v1",
  },
};

/**
 * The store over any {getItem, setItem, removeItem, keys}. It is sent to the page as text, so it uses nothing from
 * outside itself.
 */
function caseStore(kv, KEYS) {
  const FIELDS = Object.values(KEYS.fields);
  const keyOf = (n) => KEYS.record + String(n).padStart(6, "0");
  /** The number in a record's key or its :previous key. */
  const numberOf = (key) => {
    const m = key.startsWith(KEYS.record) && /^(\d{6})(:previous)?$/.exec(key.slice(KEYS.record.length));
    return m ? { n: Number(m[1]), previous: !!m[2] } : null;
  };
  const pack = (value) => JSON.stringify(value).padEnd(1200, " ");
  const parse = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const oldKey = (part) => { if (!KEYS.old[part]) throw Error(`unknown case part: ${part}`); return KEYS.old[part]; };

  const marker = () => {
    if (!kv.keys().includes(KEYS.marker)) return null;
    const m = parse(kv.getItem(KEYS.marker));
    if (m?.version !== 1 || !["done", "old"].includes(m.state)) throw Error(`case store marker not usable: state ${m?.state}, version ${m?.version}`);
    return m;
  };
  const source = () => (marker()?.state === "done" ? "records" : "old");

  const labelOf = { pages: (v) => v.draft.caseId, log: (v) => v.caseId, trash: (v) => v.case.caseId };
  const RANK = { draft: 0, ready: 0, held: 1, byWord: 2, submitted: 3, filed: 4, changed: 5 };
  const isText = (v) => typeof v === "string";
  const TYPES = {
    pages: { id: "string", createdAt: "string", updatedAt: "string", setupIds: "array", checklist: "array", history: "array", status: "string", loggedAt: "string", filedAt: "string", roomAt: "string", notMine: "boolean", planText: "string", notes: "string", asks: "array", builds: "array" },
    log: { caseId: "string", date: "string", yearInProgram: "number", ageBand: "string", site: "string", attending: "string", procedure: "string", note: "string", legacyId: "string", asa: "number", emergency: "boolean", anesthesia: "array", airwayTechniques: "array", vascularAccess: "array", monitoring: "array", tags: "array", complications: "array", reconcile: "array" },
    trash: { deletedAt: "string", loggedAt: "string", pageMark: "string", pageId: "string", place: "number" },
    filing: { status: "string", heldAt: "string", from: "string", saidAt: "string", submittedAt: "string", caseDate: "string", acgmeCaseNumber: "string", filedAt: "string", mapVersion: "number", fingerprint: "string" },
  };
  const typed = (part, v) => Object.entries(TYPES[part]).every(([k, type]) => v[k] === undefined || (Array.isArray(v[k]) ? "array" : typeof v[k]) === type);
  /** Whether one value of a part can be used: a page, log or Trash entry has its label, a receipt a known status. */
  const usable = {
    pages: (v) => isText(v?.id) && typed("pages", v) && usable.log(v.draft),
    log: (v) => isText(v?.caseId) && typed("log", v),
    trash: (v) => typed("trash", v ?? {}) && usable.log(v?.case),
    filing: (v) => isText(v?.status) && Object.hasOwn(RANK, v.status) && typed("filing", v),
  };
  const usableReceipts = (f) => !!f && typeof f === "object" && !Array.isArray(f) && Object.values(f).every(usable.filing);

  // ---- the old stores ----
  /** The text of an old store, null when it was never written. Listed without a text, or only its :previous listed: lost (section 6.1). */
  const oldText = (part) => {
    const key = oldKey(part), text = kv.getItem(key), keys = text === null ? kv.keys() : [];
    if (keys.includes(key) || keys.includes(`${key}:previous`)) throw Error(`stored ${part} cannot be read: its text is gone`);
    return text;
  };

  // ---- records ----
  const placed = (part) => (e) => Number.isFinite(e?.at) && usable[part](e.value);
  /** A record passes or fails whole (section 3). */
  const sound = (r) => r?.version === 1 && ["pages", "log"].every((p) => r[KEYS.fields[p]] === undefined || placed(p)(r[KEYS.fields[p]])) &&
    (r.deleted === undefined || (Array.isArray(r.deleted) && r.deleted.every(placed("trash")) && new Set(r.deleted.map((e) => labelOf.trash(e.value))).size === r.deleted.length)) &&
    (r.filing === undefined || usableReceipts(r.filing));
  const placesOf = (r, part) => (part === "trash" ? r.deleted ?? [] : [r[KEYS.fields[part]]].filter(Boolean));
  const holds = (r, part, label) => (part === "filing" ? !!r.filing && label in r.filing : placesOf(r, part).some((e) => labelOf[part](e.value) === label));
  const isEmpty = (r) => !r.page && !r.log && !r.deleted?.length && !Object.keys(r.filing ?? {}).length;

  /** Every record, and the numbers that cannot be read (section 4.1, "What the next launch finds"; section 6.3). */
  const load = () => {
    const { moved = 0, unread: named = [] } = marker(), keys = new Set(kv.keys());
    const numbers = [...new Set([...named, ...[...keys].flatMap((k) => numberOf(k)?.n ?? [])])].sort((a, b) => a - b);
    const recs = new Map(), unread = [], notComplete = [], seen = new Set();
    for (const n of numbers) {
      const key = keyOf(n), before = `${key}:previous`, text = keys.has(key) ? kv.getItem(key) : null, r = parse(text);
      if (text === null && keys.has(key) && keys.has(before) && kv.getItem(before) === null) continue; // a removal cut short
      if (text === null && keys.has(key) && !keys.has(before) && n > moved && !named.includes(n)) { notComplete.push(n); continue; }
      if (!sound(r)) { unread.push(n); continue; }
      if (isEmpty(r)) continue; // the same, one step earlier
      // Two live entries, or two deleted ones, with one label: the higher number cannot be trusted.
      const labels = ["log", "trash"].flatMap((p) => placesOf(r, p).map((e) => `${p} ${labelOf[p](e.value)}`));
      if (labels.some((l) => seen.has(l))) unread.push(n);
      labels.forEach((l) => seen.add(l));
      recs.set(n, r);
    }
    return { recs, unread, notComplete, last: Math.max(0, moved, ...numbers) };
  };
  const loadAll = () => {
    const all = load();
    if (all.unread.length) throw Error(`case records that cannot be read: ${all.unread.join(", ")}`);
    return all;
  };
  const entries = (recs, part) => [...recs].flatMap(([n, r]) => placesOf(r, part).map((e) => ({ n, ...e }))).sort((a, b) => a.at - b.at || a.n - b.n);
  /** The receipts of all records; of two copies the more advanced one counts (section 3.1). */
  const receipts = (recs) => {
    const out = {};
    for (const r of recs.values()) for (const [label, s] of Object.entries(r.filing ?? {})) if (!(label in out) || RANK[s.status] > RANK[out[label].status]) out[label] = s;
    return out;
  };
  const listOf = (recs, part) => (part === "filing" ? receipts(recs) : entries(recs, part).map((e) => e.value));

  const writeRecords = (part, data) => {
    const all = loadAll(), recs = all.recs, field = KEYS.fields[part];
    let last = all.last;
    const next = new Map([...recs].map(([n, r]) => [n, JSON.parse(JSON.stringify(r))]));
    /** The first record that holds the label in one of these parts and has room, else a new one (section 3.1). */
    const home = (label, parts, fits = () => true, named = () => false) => {
      if (part === "trash") for (const [n, r] of recs) if (named(n, r)) return n;
      for (const p of parts) for (const [n, r] of recs) if (holds(r, p, label) && fits(next.get(n))) return n;
      for (const [n, r] of recs) if (named(n, r)) return n;
      next.set(++last, { version: 1 });
      return last;
    };
    const setReceipt = (n, label, state) => {
      for (const r of next.values()) if (r.filing) delete r.filing[label];
      if (state) (next.get(n).filing ??= {})[label] = state;
    };
    if (part === "filing") {
      for (const label of Object.keys(receipts(recs))) if (!(label in data)) setReceipt(0, label);
      const was = receipts(recs);
      for (const [label, state] of Object.entries(data)) if (!same(was[label], state)) setReceipt(home(label, ["log", "filing", "pages", "trash"]), label, state);
    } else {
      const was = entries(recs, part), used = new Set(), id = part === "pages" ? (v) => v.id : labelOf[part];
      // Section 2.1: the same id or label, repeats in list order; then the same place, when the length is the same.
      const kept = data.map((v) => { const j = was.findIndex((e, k) => !used.has(k) && id(e.value) === id(v)); if (j >= 0) used.add(j); return j; });
      if (was.length === data.length) kept.forEach((j, i) => { if (j < 0 && !used.has(i)) { used.add(i); kept[i] = i; } });
      // Section 3.2: kept rows keep their place, unless the order changed.
      const order = kept.filter((j) => j >= 0), moved = order.some((j, i) => i && j < order[i - 1]);
      const ats = kept.map((j, i) => (moved ? i : was[j]?.at));
      for (let i = 0; i < ats.length; i++) if (ats[i] === undefined) {
        const above = ats[i - 1], below = ats.slice(i).find((at) => at !== undefined);
        ats[i] = above === undefined ? (below ?? 1) - 1 : below === undefined ? above + 1 : (above + below) / 2;
      }
      for (const r of next.values()) delete r[field];
      const put = (n, i) => { const e = { at: ats[i], value: data[i] }, r = next.get(n); r[field] = part === "trash" ? [...(r.deleted ?? []), e] : e; };
      kept.forEach((j, i) => { if (j >= 0) put(was[j].n, i); });
      data.forEach((v, i) => {
        if (kept[i] >= 0) return;
        const label = labelOf[part](v);
        // Section 3.1. A page also fits the Trash entry that names it, and a Trash entry goes to the page it names.
        const named = (n, r) => (part === "pages" ? !next.get(n).page && !!r.deleted?.some((e) => e.value.pageId === v.id)
          : part === "trash" && !!v.pageId && r.page?.value.id === v.pageId);
        const fits = (r) => part === "trash" || !r[field];
        const order = { pages: ["log", "trash", "filing"], log: ["filing", "pages", "trash"], trash: ["log", "pages", "trash", "filing"] }[part];
        put(home(label, order, fits, named), i);
      });
      // Section 3.1: a log entry always has its receipt beside it.
      if (part === "log") for (const [n, r] of next) { const label = r.log?.value.caseId, state = receipts(recs)[label]; if (state && !holds(r, "filing", label)) setReceipt(n, label, state); }
    }
    const live = (label) => [...next.values()].some((r) => holds(r, "log", label) || holds(r, "trash", label));
    for (const [n, r] of next) {
      const key = keyOf(n), old = recs.get(n);
      if (r.filing && !Object.keys(r.filing).length) delete r.filing;
      if (old && FIELDS.every((f) => same(old[f], r[f]))) continue;
      if (isEmpty(r)) { kv.removeItem(`${key}:previous`); kv.removeItem(key); continue; }
      // Section 4.1: what leaves Trash for good does not stay in the previous copy.
      const purged = placesOf(old ?? {}, "trash").some((e) => !live(e.value.case.caseId));
      if (purged) kv.removeItem(`${key}:previous`);
      else if (old) kv.setItem(`${key}:previous`, pack(old));
      kv.setItem(key, pack({ ...r, savedAt: new Date().toISOString() }));
    }
  };

  // ---- the calls ----
  const readOr = (part, none) => {
    oldKey(part);
    if (source() === "records") return listOf(loadAll().recs, part);
    const text = oldText(part);
    return text === null ? none : JSON.parse(text).data;
  };
  return {
    source,
    readOr,
    read(part) {
      const data = readOr(part, undefined);
      if (data === undefined) throw Error(`no stored ${part}`);
      return data;
    },
    raw(part) {
      oldKey(part);
      return source() === "old" ? oldText(part) : JSON.stringify(kv.keys().filter(numberOf).sort().map((k) => [k, kv.getItem(k)]));
    },
    write(part, data) {
      const key = oldKey(part);
      if (source() === "records") return writeRecords(part, data);
      const text = oldText(part);
      kv.setItem(key, JSON.stringify({ ...(text === null ? { version: 1 } : JSON.parse(text)), data }));
    },
    /** Whether storing `text` under `key` changes this part: its old store, or a record in which it differs. Never a :previous. */
    changes(part, key, text) {
      const record = numberOf(key), field = KEYS.fields[part];
      if (key !== oldKey(part) && (!record || record.previous)) return false;
      if ((source() === "records") !== !!record) return false;
      return !record || !same(parse(text)?.[field], parse(kv.getItem(key))?.[field]);
    },
    /** What kill-test.py prints and compares. `unread` names what cannot be read: record numbers, or old stores by part. */
    summary() {
      const all = source() === "records" ? load() : null, unread = all?.unread ?? [];
      const list = (part, none) => {
        if (all) return listOf(all.recs, part);
        try {
          const data = readOr(part, none);
          if (part === "filing" ? usableReceipts(data) : data.every(usable[part])) return data;
        } catch { /* named below */ }
        unread.push(part);
        return none;
      };
      return {
        source: source(),
        pages: list("pages", []).map((c) => ({ id: c.id, label: c.draft.caseId, logged: !!c.loggedAt })),
        log: list("log", []).map(labelOf.log),
        trash: list("trash", []).map(labelOf.trash),
        filing: Object.fromEntries(Object.entries(list("filing", {})).map(([label, s]) => [label, s.status])),
        unread,
        notComplete: all?.notComplete ?? [],
      };
    },
  };
}

/** The store over a {key: text} map, changed in place. Null: the key is listed, with no text (a file that is gone). */
const seed = (map) => caseStore({
  getItem: (k) => map[k] ?? null,
  setItem: (k, v) => { map[k] = v; },
  removeItem: (k) => { delete map[k]; },
  keys: () => Object.keys(map),
}, KEYS);

/** `fn(store, arg)` as text for the page. Playwright runs a text again at each poll, so nothing is left on the page. */
const inPage = (fn, arg) => `(${fn})((${caseStore})({
  getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: (k) => localStorage.removeItem(k), keys: () => Object.keys(localStorage),
}, ${JSON.stringify(KEYS)}), ${JSON.stringify(arg)})`;
const evaluate = (page, fn, arg) => page.evaluate(inPage(fn, arg));

/**
 * The next write of this part is refused, once, as a full phone would. Where the cases are is looked up at each write,
 * because the first case on a new phone writes the marker just before its record. Returns a call that says whether the
 * refusal fired; ask it before the page is loaded again.
 */
async function refuseNextWrite(page, part) {
  const flag = await evaluate(page, (s, part) => {
    const original = Storage.prototype.setItem;
    const refused = (window.gasRefused ??= []); // one flag per call: two can be armed at once
    const mine = refused.push(false) - 1;
    Storage.prototype.setItem = function (k, v) {
      let hit = false;
      try { hit = s.changes(part, k, v); } catch { /* a marker nobody knows: not refused, so the caller's check fails */ }
      if (!hit) return original.call(this, k, v);
      if (refused[mine]) return original.call(this, k, v);
      refused[mine] = true;
      throw new Error("Synthetic write failure");
    };
    return mine;
  }, part);
  return async () => {
    const fired = await page.evaluate(`window.gasRefused && window.gasRefused[${flag}]`);
    if (typeof fired !== "boolean") throw Error("the page was loaded again, so it is not known whether the refusal fired");
    return fired;
  };
}

module.exports = {
  KEYS,
  seed,
  evaluate,
  waitFor: (page, fn, arg, options) => page.waitForFunction(inPage(fn, arg), undefined, options),
  source: (page) => evaluate(page, (s) => s.source()),
  read: (page, part) => evaluate(page, (s, part) => s.read(part), part),
  readOr: (page, part, none) => evaluate(page, (s, [part, none]) => s.readOr(part, none), [part, none]),
  raw: (page, part) => evaluate(page, (s, part) => s.raw(part), part),
  write: (page, part, data) => evaluate(page, (s, [part, data]) => s.write(part, data), [part, data]),
  refuseNextWrite,
};

if (require.main === module) {
  const command = process.argv[2];
  if (command === "keys") console.log(JSON.stringify(KEYS));
  else if (command === "summary") console.log(JSON.stringify(seed(JSON.parse(require("fs").readFileSync(0, "utf8"))).summary()));
  else {
    console.error("usage: node scripts/case-storage.js keys | summary < map.json");
    process.exit(2);
  }
}
