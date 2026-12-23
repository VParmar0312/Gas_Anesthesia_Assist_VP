/**
 * ADR-007 (S-347): the cases, one record each, and the four lists the screens use as views over them. A view keeps its
 * own queue, as a Store does; below them one writer applies each change to the records as they are at that moment, so
 * two views writing one case never undo each other. After the load no case record is read from storage again (§7).
 */
import { isFilingStates } from "../content/acgme/filingStatus";
import { isAcgmeCases } from "../content/acgme/quickLog";
import { isTrash } from "../content/acgme/trash";
import { isGasCases } from "../content/caseWorkspace";
import {
  afterRemoval,
  changeRecords,
  emptyLists,
  isEmptyCase,
  isMarker,
  isStoredCase,
  leftOf,
  listsOf,
  MARKER,
  mayBeHidden,
  onlyReceipts,
  pack,
  parseText,
  previousKey,
  recordKey,
  recordNumber,
  restoredCase,
  UNREAD_LIMIT,
  unreadCase,
  unreadNumbers,
  type CaseLists,
  type Marker,
  type Part,
  type StoredCase,
  type Unread,
} from "../content/storedCase";
import { backToOld, moveCases, removeOldStores, type OldStores } from "./caseRecordsMigrate";
import { readMany, type GasStorage } from "./gasStorage";
import { RecoveryCopies, readsAs } from "./recoveryCopies";
import { NOT_SAVED, Store, type KeyValue, type Read, type Snapshot, type StoreView } from "./store";

const PARTS: { [P in Part]: { key: string; validate: (v: unknown) => v is CaseLists[P] } } = {
  /** W-02: case pages (one per case, from the first detail to filed; de-identified text only). */
  pages: { key: "gas:cases-workspace:v1", validate: isGasCases },
  /** D-05: log entries in the ACGME form's shape (content/acgme/caseModel.ts). */
  log: { key: "gas:acgme-cases:v1", validate: isAcgmeCases },
  /** D-14: deleted cases, kept 30 days. */
  trash: { key: "gas:acgme-trash:v1", validate: isTrash },
  /** D-25: filing status per Gas label; `filed` is set only from a read of the resident's ACGME list. */
  filing: { key: "gas:acgme-filing:v1", validate: isFilingStates },
};
const NAMES = Object.keys(PARTS) as Part[];
const GROUP = 100;
const DAY = 86_400_000;
const UNREADABLE = "Gas could not read your cases.";
const LIVE_AGAIN = "This case is in your case log or Trash again, so this copy was not restored. Remove it instead.";

export type CaseProblems = {
  unread: readonly Unread[];
  /** Listed, with nothing left of them (§4.1); said in this launch only. */
  notComplete: number;
  tooMany: boolean;
  /** The marker or the key list could not be read, or the marker is not one this build knows (§6.2): no case is shown. */
  closed: boolean;
  notMoved?: "full" | "unreadable";
  olderBuild: boolean;
};

/** The case records, with the four old stores they move from or work on. */
export function openCases(storage: GasStorage, now?: () => Date): CaseRecords {
  const kv: KeyValue = {
    getItem: storage.getItem,
    setItem: async (k, v) => {
      await records.settleOld();
      return storage.setItem(k, v);
    },
    getAllKeys: storage.getAllKeys,
    multiRemove: storage.multiRemove,
  };
  const old = Object.fromEntries(
    NAMES.map((p) => [p, new Store<unknown>(kv, PARTS[p].key, emptyLists()[p], PARTS[p].validate as (v: unknown) => v is unknown)]),
  ) as unknown as OldStores;
  const records = new CaseRecords(storage, old, now);
  return records;
}

export class CaseRecords {
  /** The cases that could be read, by number. The rows of the lists are the objects in here. */
  private cases = new Map<number, StoredCase>();
  private lists = emptyLists();
  private unread: Unread[] = [];
  /** §6.3: read well, but its log or Trash label is live in a lower record: named, and its receipts still count. */
  private repeated: Unread[] = [];
  private twice: number[] = [];
  private marker: Marker | null = null;
  private next = 1;
  private error: string | null = null;
  private notComplete = 0;
  private notMoved?: "full" | "unreadable";
  private olderBuild = false;
  private owesOld = false;
  /** Gas works on the four old stores: they could not be moved. */
  onOld = false;
  private loading?: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private views: { [P in Part]: CaseView<P> };
  private shown: CaseProblems = { unread: [], notComplete: 0, tooMany: false, closed: false, notMoved: undefined, olderBuild: false };
  private listeners = new Set<() => void>();

  constructor(
    private storage: GasStorage,
    private old: OldStores,
    private now: () => Date = () => new Date(),
  ) {
    const view = <P extends Part>(p: P) => new CaseView(this, p, old[p], storage);
    this.views = { pages: view("pages"), log: view("log"), trash: view("trash"), filing: view("filing") };
    storage.loaded = false;
    storage.caseLoad = this.load;
  }
  view = <P extends Part>(part: P): StoreView<CaseLists[P]> => this.views[part] as unknown as StoreView<CaseLists[P]>;
  list = <P extends Part>(part: P): CaseLists[P] => this.lists[part];
  problems = () => this.shown;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  /** A known label of a case that could not be read: it may be on ACGME (D-13). */
  hides = (label: string): boolean => this.unread.some((u) => u.labels?.includes(label));

  // ---- The load ----

  load = (): Promise<void> => (this.loading ??= this.open());
  private async open() {
    try {
      await this.storage.ready();
      // An erase that was refused again: nothing to show, and the next write finishes it.
      if (this.storage.lock === "open") await this.read();
    } catch {
      this.error = UNREADABLE;
    }
    this.publish();
    await this.tidy().catch(() => {});
    this.storage.loaded = true;
    void this.storage.saveHeld();
  }
  private async read() {
    const raw = this.storage.inner;
    let keys = await raw.getAllKeys();
    const text = await raw.getItem(MARKER);
    let marker: Marker | null = null;
    if (text !== null) {
      marker = parseText(text);
      if (!isMarker(marker) || marker.state === "erasing") throw new Error(UNREADABLE);
    }
    if (marker?.state !== "done") {
      const moved = await moveCases(raw, this.old, keys, marker, this.now());
      if (moved.to === "old") {
        this.onOld = true;
        this.owesOld = moved.owesOld;
        this.notMoved = moved.why;
        return;
      }
      marker = moved.marker;
      if (marker) keys = await raw.getAllKeys();
    }
    this.marker = marker;
    await this.readRecords(new Set(keys.filter(recordNumber)));
  }
  /** §4.1, "What the next launch finds". */
  private async readRecords(listed: ReadonlySet<string>) {
    const raw = this.storage.inner;
    const { moved = 0, unread: named = [] } = this.marker ?? {};
    const numbers = [...new Set([...named, ...[...listed].map((k) => recordNumber(k)!.n)])].sort((a, b) => a - b);
    const got = await readMany(raw, numbers.map(recordKey));
    const textOf = (from: Map<string, Read>, key: string) => {
      const read = from.get(key);
      return read && "text" in read ? read.text : null;
    };
    const unsound: number[] = [];
    const drop: string[] = [];
    for (const n of numbers) {
      const r = parseText(textOf(got, recordKey(n)));
      if (!isStoredCase(r)) unsound.push(n);
      else if (isEmptyCase(r)) drop.push(previousKey(n), recordKey(n));
      else {
        this.cases.set(n, r);
        if (onlyReceipts(r) && listed.has(previousKey(n))) drop.push(previousKey(n));
      }
    }
    const { twice } = listsOf(this.cases);
    const before = await readMany(raw, [...unsound, ...twice].map(previousKey).filter((k) => listed.has(k)));
    for (const n of unsound) {
      const reads = [got.get(recordKey(n)), before.get(previousKey(n))];
      const nothing = reads.every((read) => !read || ("text" in read && read.text === null));
      if (nothing && !named.includes(n) && listed.has(recordKey(n))) {
        if (listed.has(previousKey(n))) {
          drop.push(previousKey(n), recordKey(n)); // a removal was cut short
          continue;
        }
        if (n > moved) {
          this.notComplete++;
          continue;
        }
      }
      this.unread.push(unreadCase(n, textOf(got, recordKey(n)), textOf(before, previousKey(n))));
    }
    this.repeated = twice.map((n) => ({
      ...unreadCase(n, textOf(got, recordKey(n)), textOf(before, previousKey(n))),
      restorable: false,
    }));
    this.next = Math.max(moved, ...numbers) + 1;
    if (this.unread.length > UNREAD_LIMIT) {
      this.error = UNREADABLE;
      this.storage.lock = "many";
      return;
    }
    // Before any other store writes: the first manifest write makes a dropped key final (§6.3).
    if (this.marker && String(unreadNumbers(this.unread)) !== String(named)) await this.nameUnread().catch(() => {});
    if (drop.length) await raw.multiRemove(drop).catch(() => {});
  }
  private nameUnread() {
    this.marker = { ...this.marker!, unread: unreadNumbers(this.unread) };
    return this.storage.inner.setItem(MARKER, JSON.stringify(this.marker));
  }
  /** §8: the old stores go at a launch 30 days after the move, when every case was read. */
  private async tidy() {
    if (!this.marker?.movedAt || this.error || this.shown.unread.length || this.notComplete) return;
    this.olderBuild = (await removeOldStores(this.storage.inner, this.old, this.marker, this.now())) === "kept";
    if (this.olderBuild) this.publish();
  }

  // ---- Writing ----

  private enqueue<R>(job: () => Promise<R>): Promise<R> {
    const run = this.queue.then(job);
    this.queue = run.catch(() => {});
    return run;
  }
  /** Rejects while the whole store cannot be read. */
  mustRead() {
    if (this.error) throw new Error(`${UNREADABLE} Nothing was saved.`);
  }
  /** §5.3: the marker `old` was refused at the move; no case is saved in the old stores before it is there. */
  async settleOld() {
    if (!this.owesOld) return;
    if (!(await backToOld(this.storage.inner))) throw new Error(NOT_SAVED);
    this.owesOld = false;
  }
  /** Saves the difference between two versions of one list. */
  write<P extends Part>(part: P, base: CaseLists[P], next: CaseLists[P]): Promise<void> {
    return this.enqueue(async () => {
      await this.storage.mayWrite();
      this.mustRead();
      const seen = this.twice.length ? new Map([...this.cases].filter(([n]) => !this.twice.includes(n))) : this.cases;
      const heldAt = this.now().toISOString();
      const change = changeRecords(
        seen,
        { ...this.lists, [part]: base },
        { ...this.lists, [part]: next },
        this.next,
        (row) => (mayBeHidden(row, this.unread, this.marker?.removed) ? { status: "held", heldAt, from: "restore" } : undefined),
      );
      try {
        await this.save(change);
      } catch {
        this.publish();
        throw new Error(NOT_SAVED);
      }
      this.publish(part, change.order.length ? { [part]: next } : {});
    });
  }
  /** §4, §4.1, §10: new records in groups, then the changed ones, each after its previous copy. `cases` follows the phone. */
  private async save({ next, order, purged }: ReturnType<typeof changeRecords>) {
    if (!order.length) return;
    const raw = this.storage.inner;
    const savedAt = this.now().toISOString();
    const fresh = order.filter((n) => !this.cases.has(n));
    const changed = order.filter((n) => this.cases.has(n));
    const stamped = (n: number): StoredCase => ({ ...next.get(n)!, savedAt });
    for (const n of fresh) this.next = Math.max(this.next, n + 1);
    if (!this.marker) {
      const marker: Marker = { version: 1, state: "done" };
      await raw.setItem(MARKER, JSON.stringify(marker));
      this.marker = marker;
    }
    for (let i = 0; i < fresh.length; i += GROUP) {
      const group = fresh.slice(i, i + GROUP).map((n) => [n, stamped(n)] as const);
      try {
        await raw.multiSet(group.map(([n, r]) => [recordKey(n), pack(r)]));
      } catch (e) {
        // Taken back whole, or a case reported as not saved could appear at a later launch.
        await raw.multiRemove(group.map(([n]) => recordKey(n))).catch(() => {});
        throw e;
      }
      for (const [n, r] of group) this.cases.set(n, r);
    }
    if (purged.size) await raw.multiRemove([...purged].map(previousKey));
    const kept = changed.filter((n) => !purged.has(n));
    for (let i = 0; i < kept.length; i += GROUP) {
      const group = kept.slice(i, i + GROUP);
      try {
        await raw.multiSet(group.map((n) => [previousKey(n), pack(this.cases.get(n))]));
      } catch (e) {
        // Taken back too: a key left in the phone's memory would not be listed by the next try, and a removal cut short
        // could then not be told from a lost case (§4.1).
        await raw.multiRemove(group.map(previousKey)).catch(() => {});
        throw e;
      }
    }
    const empty: number[] = [];
    for (const n of changed) {
      const gone = isEmptyCase(next.get(n)!);
      const r = gone ? next.get(n)! : stamped(n);
      await raw.setItem(recordKey(n), pack(r));
      if (gone) empty.push(n);
      if (gone) this.cases.delete(n);
      else this.cases.set(n, r);
    }
    // Cut short or refused: the next launch finds an empty record and finishes.
    if (empty.length) await raw.multiRemove(empty.flatMap((n) => [previousKey(n), recordKey(n)])).catch(() => {});
  }
  /** Replaces every list that changed, then tells the listeners. `written`: that view's last change was saved. */
  private publish(written?: Part, hint: Partial<CaseLists> = {}) {
    const { lists, twice } = this.error ? { lists: emptyLists(), twice: [] } : listsOf(this.cases, { ...this.lists, ...hint });
    this.lists = lists;
    this.twice = twice;
    const shown: CaseProblems = {
      unread: [...this.unread, ...this.repeated.filter((u) => twice.includes(u.n))].sort((a, b) => a.n - b.n),
      notComplete: this.notComplete,
      tooMany: this.unread.length > UNREAD_LIMIT,
      closed: !!this.error && this.unread.length <= UNREAD_LIMIT,
      notMoved: this.notMoved,
      olderBuild: this.olderBuild,
    };
    const { unread: was, ...flags } = this.shown;
    const same = was.length === shown.unread.length && was.every((u, i) => u === shown.unread[i]);
    if (!same || Object.entries(flags).some(([k, v]) => shown[k as keyof CaseProblems] !== v)) this.shown = shown;
    const changed = NAMES.filter((p) => this.views[p].show(lists[p] as never, this.error, p === written));
    changed.forEach((p) => this.views[p].tell());
    this.listeners.forEach((f) => f());
  }

  // ---- Recovery (§7) ----

  /** One copy of everything an action replaces or removes. The clock can stand still, so never the same key twice. */
  private copyAt = 0;
  private copyOf(kind: "recovery" | "removed", texts: Record<string, string | null>): [string, string][] {
    const read = Object.entries(texts).filter(([, text]) => text !== null);
    this.copyAt = Math.max(this.now().getTime(), this.copyAt + 1);
    return read.length ? [[`${MARKER}:${kind}:${this.copyAt}`, pack({ version: 1, texts: Object.fromEntries(read) })]] : [];
  }
  /** §4.2: every removal's copy for 30 days, and the newest three of the rest. */
  private async settleCopies() {
    const at = (k: string) => Number(k.slice(k.lastIndexOf(":") + 1));
    const now = this.now().getTime();
    const rest = (await this.storage.inner.getAllKeys())
      .filter((k) => k.startsWith(`${MARKER}:recovery:`) || (k.startsWith(`${MARKER}:removed:`) && now - at(k) >= 30 * DAY))
      .sort((a, b) => at(b) - at(a));
    if (rest.length > 3) await this.storage.inner.multiRemove(rest.slice(3));
  }
  /** A case that could not be read, as it was before its last change; held when it is not known to be sent (D-13). */
  restore = (n: number): Promise<void> =>
    this.enqueue(async () => {
      await this.storage.mayWrite();
      this.mustRead();
      const u = this.unread.find((x) => x.n === n && x.restorable);
      if (!u) throw new Error("No previous backup is available.");
      const r: StoredCase = { ...restoredCase(u, this.now()), savedAt: this.now().toISOString() };
      const { log, trash } = this.lists;
      if (
        log.some((c) => c.caseId === r.log?.value.caseId) ||
        trash.some((t) => r.deleted?.some((d) => d.value.case.caseId === t.case.caseId))
      )
        throw new Error(LIVE_AGAIN);
      try {
        for (const [k, text] of this.copyOf("recovery", { [recordKey(n)]: u.text })) await this.storage.inner.setItem(k, text);
        await this.storage.inner.setItem(recordKey(n), pack(r));
        // Its own write, after the record's: it makes iOS save its manifest, without which a record written again after a
        // refusal is on no list, and every later change to it would only seem to be saved.
        const marker = { ...this.marker!, unread: unreadNumbers(this.unread.filter((x) => x !== u)) };
        await this.storage.inner.setItem(MARKER, JSON.stringify(marker));
        this.marker = marker;
      } catch {
        throw new Error(NOT_SAVED);
      }
      this.cases.set(n, r);
      this.unread = this.unread.filter((x) => x !== u);
      await this.settleCopies().catch(() => {});
      this.publish();
    });
  /** What the marker says after these cases are removed (§6.4). */
  private afterRemoving(numbers: readonly number[]): Marker {
    const kept = unreadNumbers(this.unread);
    const all =
      this.unread.some((u) => numbers.includes(u.n) && !u.labels) ||
      this.unread.some((u) => !u.labels && u.text === null && !kept.includes(u.n));
    return { ...afterRemoval(this.marker ?? { version: 1, state: "done" }, all, this.cases, this.now()), unread: kept };
  }
  /** The day up to which every new case will be held after this removal; undefined when only imported ones are. */
  holdsAllUntil = (numbers: readonly number[]): string | undefined => {
    const { removed } = this.afterRemoving(numbers);
    return removed?.all && removed.day;
  };
  remove = (numbers: readonly number[]): Promise<void> =>
    this.enqueue(async () => {
      await this.load();
      if (this.storage.lock === "running" || this.storage.lock === "erasing") throw new Error(NOT_SAVED);
      const raw = this.storage.inner;
      const gone = this.shown.unread.filter((u) => numbers.includes(u.n));
      if (!gone.length) return;
      const left = new Map(gone.map((u) => [u.n, leftOf(u, this.now())]));
      const marker = this.afterRemoving(numbers);
      const texts = Object.fromEntries(gone.flatMap((u) => [[recordKey(u.n), u.text], [previousKey(u.n), u.previous]]));
      const unread = this.unread.filter((u) => !numbers.includes(u.n));
      const last: Marker = { ...marker, unread: unreadNumbers(unread) };
      try {
        await raw.multiSet([[MARKER, JSON.stringify(marker)], ...this.copyOf("removed", texts)]);
        this.marker = marker;
        // Written over first: iOS reports a refused write, but not a refused delete.
        for (let i = 0; i < gone.length; i += GROUP)
          await raw.multiSet(
            gone.slice(i, i + GROUP).flatMap(({ n }): [string, string][] => {
              const text = pack(left.get(n));
              return isEmptyCase(left.get(n)!) ? [[previousKey(n), text], [recordKey(n), text]] : [[recordKey(n), text]];
            }),
          );
        await raw.multiRemove(gone.flatMap(({ n }) => (isEmptyCase(left.get(n)!) ? [previousKey(n), recordKey(n)] : [previousKey(n)])));
        await raw.setItem(MARKER, JSON.stringify(last));
      } catch {
        throw new Error(NOT_SAVED);
      }
      this.marker = last;
      this.unread = unread;
      this.repeated = this.repeated.filter((u) => !numbers.includes(u.n));
      for (const [n, r] of left)
        if (isEmptyCase(r)) this.cases.delete(n);
        else this.cases.set(n, r);
      if (this.storage.lock === "many" && unread.length <= UNREAD_LIMIT) {
        this.storage.lock = "open";
        this.error = null;
        void this.storage.saveHeld();
      }
      await this.settleCopies().catch(() => {});
      this.publish();
    });
  /**
   * For the raw export, by key: the records from memory, unreadable ones as they were read at launch. Only when the load
   * read none are they read here; no store writes meanwhile, nor afterwards if a read failed (§7).
   */
  texts = async (): Promise<Map<string, Read>> => {
    await this.load();
    const out = new Map<string, Read>();
    if (this.onOld) return out;
    if (this.error && !this.shown.tooMany) {
      const keys = (await this.storage.inner.getAllKeys()).filter(recordNumber);
      const lock = this.storage.lock;
      this.storage.lock = "many";
      const got = await readMany(this.storage.inner, keys);
      if (![...got.values()].some((read) => "error" in read)) this.storage.lock = lock;
      void this.storage.saveHeld();
      return got;
    }
    for (const [n, r] of this.cases) out.set(recordKey(n), { text: JSON.stringify(r) });
    for (const u of this.unread) {
      out.set(recordKey(u.n), u.text === null ? { error: UNREADABLE } : { text: u.text });
      if (u.previous !== null) out.set(previousKey(u.n), { text: u.previous });
    }
    return out;
  };
  /** Erase: memory only. A number is not used again while Gas is open. */
  forget = (): Promise<void> =>
    this.enqueue(async () => {
      await this.load();
      this.cases = new Map();
      this.lists = emptyLists();
      this.unread = [];
      this.repeated = [];
      this.marker = null;
      this.error = null;
      this.notComplete = 0;
      this.notMoved = undefined;
      this.olderBuild = false;
      this.owesOld = false;
      this.onOld = false;
      this.publish();
    });
}

/** The raw export: the cases as Gas read them at launch (§7), and every other key of `keys` as the phone gives it. */
export async function rawExport(storage: GasStorage, records: CaseRecords, keys: readonly string[]): Promise<Record<string, string | null>> {
  const cases = await records.texts();
  const others = await readMany(storage, keys.filter((k) => !recordNumber(k)));
  return Object.fromEntries([...cases, ...others].map(([k, read]) => [k, "text" in read ? read.text : "could not be read"]));
}

/** One of the four lists, with the members of a Store. While Gas works on the old stores each one calls the old Store. */
class CaseView<P extends Part> implements StoreView<CaseLists[P]> {
  readonly key: string;
  readonly initial: CaseLists[P];
  readonly validate: (v: unknown) => v is CaseLists[P];
  readonly launchFields: readonly string[] = [];
  private own = 0;
  private current: Snapshot<CaseLists[P]>;
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private copies: RecoveryCopies<CaseLists[P]>;

  constructor(
    private records: CaseRecords,
    private part: P,
    private old: Store<CaseLists[P]>,
    kv: KeyValue,
  ) {
    this.key = PARTS[part].key;
    this.initial = emptyLists()[part];
    this.validate = PARTS[part].validate;
    this.current = { data: this.initial, loaded: false, error: null };
    this.copies = new RecoveryCopies(kv, this.key, this.initial, this.validate, this.launchFields);
    old.subscribe(() => {
      if (records.onOld) this.tell();
    });
  }
  get recoveries() {
    return this.own + this.old.recoveries;
  }
  snapshot = () => (this.records.onOld ? this.old.snapshot() : this.current);
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  tell = () => this.listeners.forEach((f) => f());
  /** Takes the list; true when a screen has something new to draw. */
  show(data: CaseLists[P], error: string | null, written: boolean): boolean {
    const was = this.current;
    if (this.records.onOld) return true;
    if (was.loaded && was.data === data && was.error === error && !(written && was.writeError)) return false;
    this.current = { data, loaded: true, error, writeError: written ? null : was.writeError ?? null };
    return true;
  }
  load = () => this.records.load();
  private run(job: () => Promise<void>): Promise<void> {
    const run = this.queue.then(job);
    this.queue = run.catch((e) => {
      if (this.records.onOld) return;
      this.current = { ...this.current, writeError: e instanceof Error ? e.message : NOT_SAVED };
      this.tell();
    });
    return run;
  }
  update = (change: (current: CaseLists[P]) => CaseLists[P]) => this.updateAfter(change);
  /** Wait inside this list's queue. A dependent write must never wait on this same list. */
  updateAfter = (change: (current: CaseLists[P]) => CaseLists[P] | Promise<CaseLists[P]>) =>
    this.run(async () => {
      await this.load();
      if (this.records.onOld) return this.old.updateAfter(change);
      this.records.mustRead();
      const base = this.records.list(this.part);
      const next = await change(base);
      if (!this.validate(next)) throw new Error("Invalid data; nothing was saved.");
      await this.records.write(this.part, base, next);
    });
  private text = () => JSON.stringify({ version: 1, data: this.current.data });
  raw = async () => {
    await this.load();
    if (this.records.onOld) return this.old.raw();
    return Object.keys(this.current.data).length ? this.text() : null;
  };
  previousRaw = async () => (this.records.onOld ? this.old.previousRaw() : null);
  reads = (text: string) => readsAs(text, this.validate);
  recoverWith = (next: CaseLists[P]) =>
    this.run(async () => {
      await this.load();
      if (this.records.onOld) return this.old.recoverWith(next);
      this.records.mustRead();
      if (!this.validate(next)) throw new Error("Replacement data is invalid.");
      const raw = await this.raw();
      const copies = raw === null ? [] : await this.copies.keep(raw);
      this.own++;
      await this.records.write(this.part, this.records.list(this.part), next);
      await this.copies.removeOld(copies, raw, async () => true);
    });
  startFresh = () => this.recoverWith(this.initial);
  recoverPrevious = () =>
    this.run(async () => {
      await this.load();
      if (this.records.onOld) return this.old.recoverPrevious();
      throw new Error("No previous backup is available.");
    });
  forget = () =>
    this.run(async () => {
      await this.records.forget();
      this.own++;
    });
}
