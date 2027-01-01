/**
 * ADR-007 (S-347, S-348): the cases, one record each, and the four lists the screens use as views over them. There is
 * one queue for all four: a view's `update`, or a `change` to several lists at once, is applied to the records as they
 * are at that moment. After the load no case record is read from storage again (§7).
 */
import { isSent } from "../content/acgme/filingStatus";
import { LIVE_AGAIN, NO_ENTRY, sameOlder, WITHOUT_ENTRY } from "../content/acgme/trash";
import { removedFromLog } from "../content/logFlow";
import {
  afterRemoval,
  changeRecords,
  emptyLists,
  hasRow,
  heldUnsent,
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
import { casesOver, changedParts, inStep, NotSaved, VALID, type Cases, type CasesNow, type Change } from "./caseChange";
import { backToOld, moveCases, removeOldStores, saveOldMarker, type OldStores } from "./caseRecordsMigrate";
import { readMany, type GasStorage } from "./gasStorage";
import { markLogged, owedOnRows } from "./logTrash";
import { RecoveryCopies, readsAs } from "./recoveryCopies";
import { IN_MANIFEST, NOT_SAVED, Store, type KeyValue, type Read, type Snapshot, type StoreView } from "./store";
import { finishLogged } from "./workspaceLog";

const PARTS: { [P in Part]: { key: string; validate: (v: unknown) => v is CaseLists[P] } } = {
  /** W-02: case pages (one per case, from the first detail to filed; de-identified text only). */
  pages: { key: "gas:cases-workspace:v1", validate: VALID.pages },
  /** D-05: log entries in the ACGME form's shape (content/acgme/caseModel.ts). */
  log: { key: "gas:acgme-cases:v1", validate: VALID.log },
  /** D-14: deleted cases, kept 30 days. */
  trash: { key: "gas:acgme-trash:v1", validate: VALID.trash },
  /** D-25: filing status per Gas label; `filed` is set only from a read of the resident's ACGME list. */
  filing: { key: "gas:acgme-filing:v1", validate: VALID.filing },
};
const NAMES = Object.keys(PARTS) as Part[];
const GROUP = 100;
const NONE: ReadonlySet<Part> = new Set();
const DAY = 86_400_000;
const UNREADABLE = "Gas could not read your cases.";
/**
 * S-962 (D-13): one random value in two places. The first has a file of its own, which the phone's backups leave out, and the
 * second is in them. The second alone says that this phone was set up from a backup, older than what Gas did since.
 */
const THIS_PHONE = "gas:this-phone:v1";
const PHONE_MARK = "gas:phone-mark:v1";
const PAGE_AGAIN =
  "This case's page is in Gas again, so this copy was not restored. To restore this copy, delete that page first.";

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

export class CaseRecords implements Cases {
  /** The cases that could be read, by number. The rows of the lists are the objects in here. */
  private cases = new Map<number, StoredCase>();
  private lists = emptyLists();
  private unread: Unread[] = [];
  /** §6.3: read well, but its log or Trash label is live in a lower record: named, and its receipts still count. */
  private repeated: Unread[] = [];
  private twice: number[] = [];
  private both: string[] = [];
  private marker: Marker | null = null;
  private next = 1;
  private error: string | null = null;
  private notComplete = 0;
  private notMoved?: "full" | "unreadable";
  private olderBuild = false;
  private owesOld = false;
  /** THIS_PHONE and PHONE_MARK are there. Erase takes them. */
  private marked = false;
  /** Gas works on the four old stores: they could not be moved. */
  onOld = false;
  private loading?: Promise<void>;
  private queue: Promise<unknown> = Promise.resolve();
  private views: { [P in Part]: CaseView<P> };
  private oldCases: Cases;
  private shown: CaseProblems = { unread: [], notComplete: 0, tooMany: false, closed: false, notMoved: undefined, olderBuild: false };
  private listeners = new Set<() => void>();

  constructor(
    private storage: GasStorage,
    private old: OldStores,
    private now: () => Date = () => new Date(),
  ) {
    const view = <P extends Part>(p: P) => new CaseView(this, p, old[p], storage);
    this.views = { pages: view("pages"), log: view("log"), trash: view("trash"), filing: view("filing") };
    this.oldCases = casesOver(old, () => saveOldMarker(storage));
    storage.loaded = false;
    storage.caseLoad = this.load;
  }
  view = <P extends Part>(part: P): StoreView<CaseLists[P]> => this.views[part] as unknown as StoreView<CaseLists[P]>;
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
      if (this.storage.lock === "open") {
        await this.read();
        await this.fromPhoneBackup();
      }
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
  /** S-962: before any case is shown, so that none is ever offered on a phone set up from an older backup. */
  private async fromPhoneBackup() {
    if (!this.storage.leaveOut || this.error) return;
    const got = await readMany(this.storage.inner, [THIS_PHONE, PHONE_MARK]);
    const [mine, mark] = [THIS_PHONE, PHONE_MARK].map((k) => {
      const read = got.get(k)!;
      if (!("error" in read)) return read.text?.trim();
      // Only the mark that is in the backups leaves it open whose phone this is. This phone's own, unreadable, matches nothing: the
      // cases are shown, and held.
      if (k === PHONE_MARK) throw new Error(UNREADABLE);
      return undefined;
    });
    this.marked = !!mark && mark === mine;
    // Not all held, or not saved: the next launch does it again.
    if (this.marked || (mark && !(await this.holdUnsent()))) return;
    await this.markPhone();
  }
  private async markPhone() {
    const { inner, leaveOut } = this.storage;
    if (!leaveOut || this.marked) return;
    const mark = `${this.now().getTime()}-${Math.random().toString(36).slice(2)}`;
    try {
      if (this.onOld) await this.settleOld();
      await inner.setItem(THIS_PHONE, mark.padEnd(IN_MANIFEST + 1));
      // The second comes last: cut short before it, this phone is not taken for a new one.
      if (leaveOut(THIS_PHONE)) await inner.setItem(PHONE_MARK, mark);
      else await inner.multiRemove([THIS_PHONE, PHONE_MARK]);
      this.marked = true;
    } catch {
      // The next launch tries again.
    }
  }
  /** Every case that may have been sent since the backup, and each one logged again up to tomorrow (§6.4). True once saved. */
  private async holdUnsent(): Promise<boolean> {
    if (this.onOld) {
      // All that the load reads is read, so this write does not wait for its end.
      this.storage.caseLoad = async () => {};
      return this.oldCases
        .change((now) => ({ next: { ...now, filing: heldUnsent(now, this.now()) }, result: now.whole, quiet: true }))
        .catch(() => false);
    }
    const { lists, twice } = listsOf(this.cases);
    const seen = new Map([...this.cases].filter(([n]) => !twice.includes(n)));
    const change = changeRecords(seen, lists, { ...lists, filing: heldUnsent(lists, this.now()) }, this.next, () => undefined);
    this.marker = afterRemoval(this.marker ?? { version: 1, state: "done" }, true, new Map(), this.now());
    try {
      await this.storage.inner.setItem(MARKER, JSON.stringify(this.marker));
      await this.save(change);
      return true;
    } catch {
      // Refused: held all the same while Gas is open.
      for (const n of change.order) this.cases.set(n, change.next.get(n)!);
      return false;
    }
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

  /** The one queue. A job in it must not wait for another one. */
  enqueue<R>(job: () => Promise<R>): Promise<R> {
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
  change = <R>(fn: (now: CasesNow) => Change<R>): Promise<R> => this.enqueue(() => this.apply(fn));
  /** `change`, for a job that is in the queue already. */
  async apply<R>(fn: (now: CasesNow) => Change<R>): Promise<R> {
    await this.load();
    if (this.onOld) return this.oldCases.change(fn);
    this.mustRead();
    const base = this.lists;
    const now = { ...base, unreadable: NONE, whole: !this.unread.length && !this.twice.length && !this.notComplete, both: this.both };
    const { next: asked, result, quiet } = fn(now);
    const next = inStep(now, asked, this.now(), this.hides);
    const parts = changedParts(base, next);
    if (!parts.length) return result;
    await this.storage.mayWrite();
    this.mustRead();
    const seen = this.twice.length ? new Map([...this.cases].filter(([n]) => !this.twice.includes(n))) : this.cases;
    const heldAt = this.now().toISOString();
    const change = changeRecords(seen, base, next, this.next, (row) =>
      mayBeHidden(row, this.unread, this.marker?.removed) ? { status: "held", heldAt, from: "restore" } : undefined,
    );
    const was = new Map(this.cases);
    try {
      await this.save(change);
    } catch {
      const e = new NotSaved(change.order.filter((n) => this.cases.get(n) !== was.get(n)).length, change.order.length);
      this.publish();
      if (!quiet) parts.forEach((p) => this.views[p].refuse(e.message));
      throw e;
    }
    this.publish(parts, change.order.length ? next : {});
    return result;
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
      // After Erase the two values are gone too, and a backup may be made before the next launch.
      await this.markPhone();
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
  /** Replaces every list that changed, then tells the listeners. `written`: the lists whose last change was saved. */
  private publish(written: Part[] = [], hint: Partial<CaseLists> = {}) {
    const { lists, twice, both } = this.error ? { lists: emptyLists(), twice: [], both: [] } : listsOf(this.cases, { ...this.lists, ...hint });
    this.lists = lists;
    this.twice = twice;
    this.both = both;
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
    const changed = NAMES.filter((p) => this.views[p].show(lists[p] as never, this.error, written.includes(p)));
    changed.forEach((p) => this.views[p].tell());
    this.listeners.forEach((f) => f());
  }

  // ---- Recovery (§7) ----

  /**
   * S-552: what a recovery brought back, or left behind, is matched as at launch (finishLogged), in the same job, so no
   * edit comes between: after Reset case log a page no longer says that it is logged.
   * The recovery is saved by then: a match the phone refuses is left for the next launch.
   */
  rejoin = (): Promise<void> => finishLogged({ load: this.load, change: (fn) => this.apply(fn) }, this.now()).catch(() => {});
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
  /**
   * S-487: while a case could not be read, a page with its label stays marked logged when its row is deleted (D-13). The
   * records, as they are once `gone` is restored or removed, whose page then has no row, was not sent, and has to read
   * Removed from log. So does a page whose history says that a backup brought it without its row (S-536): the row may have
   * come and been deleted since, or be lost with the damaged text, and with Trash emptied nothing here tells which.
   */
  private unlogged(after: Map<number, StoredCase>, gone: readonly Unread[], unread: readonly Unread[]): Map<number, StoredCase> {
    const { log, filing } = listsOf(after).lists;
    const freed = new Set(gone.flatMap((u) => u.labels ?? []));
    for (const l of [...log.map((c) => c.caseId), ...unread.flatMap((u) => u.labels ?? [])]) freed.delete(l);
    const out = new Map<number, StoredCase>();
    for (const [n, r] of after) {
      const page = r.page?.value;
      const logged = page?.loggedAt || page?.history.some((h) => h.added === WITHOUT_ENTRY || h.added === NO_ENTRY);
      if (page && logged && !removedFromLog(page) && !page.filedAt && freed.has(page.draft.caseId) && !isSent(filing[page.draft.caseId]))
        out.set(n, { ...r, page: { ...r.page!, value: markLogged(page, undefined, this.now()) } });
    }
    return out;
  }
  /** Saved before the restore or removal itself: Gas closed in between leaves the case named, so it can run again. */
  private saveUnlogged = (next: Map<number, StoredCase>) => this.save({ next, order: [...next.keys()], purged: new Set() });
  /** A case that could not be read, as it was before its last change; held when it is not known to be sent (D-13). */
  restore = (n: number): Promise<void> =>
    this.enqueue(async () => {
      await this.storage.mayWrite();
      this.mustRead();
      const u = this.unread.find((x) => x.n === n && x.restorable);
      if (!u) throw new Error("No previous backup is available.");
      let r: StoredCase = { ...restoredCase(u, this.now()), savedAt: this.now().toISOString() };
      const { pages, log, trash } = this.lists;
      // S-488, S-489: in the log or in Trash, under its label or as a second copy of the same older case.
      const live = [...log, ...trash.map((t) => t.case)];
      const mine = [...(r.log ? [r.log.value] : []), ...(r.deleted ?? []).map((d) => d.value.case)];
      if (mine.some((c) => live.some((x) => x.caseId === c.caseId || sameOlder(x, c))))
        throw new Error(`${LIVE_AGAIN} Remove it instead.`);
      if (pages.some((c) => c.id === r.page?.value.id)) throw new Error(PAGE_AGAIN);
      // D-13: a copy with no row does not bring back the row the damaged text may have had. As after Remove (§6.4), that
      // case from the older log or a list is held when it is added again.
      const held = hasRow(r) ? this.marker! : this.afterRemoving([]);
      const unread = this.unread.filter((x) => x !== u);
      const pagesNow = this.unlogged(new Map(this.cases).set(n, r), [u], unread);
      r = pagesNow.get(n) ?? r;
      pagesNow.delete(n);
      try {
        await this.saveUnlogged(pagesNow);
        const first = this.copyOf("recovery", { [recordKey(n)]: u.text });
        if (held !== this.marker) first.push([MARKER, JSON.stringify(held)]);
        for (const [k, text] of first) await this.storage.inner.setItem(k, text);
        // Kept now: when a later write is refused, the next Restore or Remove writes the marker from this one.
        this.marker = held;
        await this.storage.inner.setItem(recordKey(n), pack(r));
        // Its own write, after the record's: it makes iOS save its manifest, without which a record written again after a
        // refusal is on no list, and every later change to it would only seem to be saved.
        const marker = { ...held, unread: unreadNumbers(unread) };
        await this.storage.inner.setItem(MARKER, JSON.stringify(marker));
        this.marker = marker;
      } catch {
        this.publish();
        throw new Error(NOT_SAVED);
      }
      this.cases.set(n, r);
      this.unread = unread;
      await this.settleCopies().catch(() => {});
      this.publish();
      await this.rejoin();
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
      const pagesNow = this.unlogged(new Map([...this.cases, ...left]), gone, unread);
      try {
        await this.saveUnlogged(pagesNow);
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
        this.publish();
        throw new Error(NOT_SAVED);
      }
      this.marker = last;
      this.unread = unread;
      this.repeated = this.repeated.filter((u) => !numbers.includes(u.n));
      for (const [n, r] of left)
        if (isEmptyCase(r)) this.cases.delete(n);
        else this.cases.set(n, r);
      if (this.storage.lock === "many" && unread.length <= UNREAD_LIMIT) {
        this.error = null;
        // S-962: the load stopped before it asked whose phone this is. Before any case is shown as ready.
        await this.fromPhoneBackup().catch(() => void (this.error = UNREADABLE));
        // An Erase that began meanwhile keeps its own lock.
        if ((this.storage.lock as string) === "many") this.storage.lock = "open";
        void this.storage.saveHeld();
      }
      await this.settleCopies().catch(() => {});
      this.publish();
      await this.rejoin();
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
      this.marked = false;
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
  get sound() {
    return this.records.onOld ? this.old.sound : !this.current.error;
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
  /** The last change to this list was not saved. */
  refuse(message: string) {
    if (this.records.onOld) return this.old.refuse(message);
    if (this.current.writeError === message) return;
    this.current = { ...this.current, writeError: message };
    this.tell();
  }
  private run(job: () => Promise<void>): Promise<void> {
    const run = this.records.enqueue(job);
    run.catch((e) => this.refuse(e instanceof Error ? e.message : NOT_SAVED));
    return run;
  }
  update = (change: (current: CaseLists[P]) => CaseLists[P]) =>
    this.run(async () => {
      await this.load();
      await this.records.apply((now) => ({ next: { ...now, [this.part]: change(now[this.part]) }, result: undefined }));
    });
  private text = () => JSON.stringify({ version: 1, data: this.current.data });
  raw = async () => {
    await this.load();
    if (this.records.onOld) return this.old.raw();
    return Object.keys(this.current.data).length ? this.text() : null;
  };
  previousRaw = async () => (this.records.onOld ? this.old.previousRaw() : null);
  reads = (text: string) => readsAs(text, this.validate);
  recoverWith = (to: CaseLists[P] | ((current: CaseLists[P]) => CaseLists[P])) =>
    this.run(async () => {
      await this.load();
      // A page takes its open questions with it, so its row first says what nobody has answered.
      if (this.part === "pages" && !this.snapshot().error) {
        const next = (typeof to === "function" ? to(this.snapshot().data) : to) as CaseLists["pages"];
        if (this.validate(next))
          await this.records.apply((now) => ({
            next: owedOnRows(now, next, (id) => now.unreadable.has("filing") || isSent(now.filing[id]) || this.records.hides(id)),
            result: undefined,
          }));
      }
      if (this.records.onOld) {
        await this.old.recoverWith(to);
        return this.records.rejoin();
      }
      this.records.mustRead();
      const next = typeof to === "function" ? to(this.current.data) : to;
      if (!this.validate(next)) throw new Error("Replacement data is invalid.");
      const raw = await this.raw();
      const copies = raw === null ? [] : await this.copies.keep(raw);
      this.own++;
      await this.records.apply((now) => ({ next: { ...now, [this.part]: next }, result: undefined }));
      await this.copies.removeOld(copies, raw, async () => true);
      await this.records.rejoin();
    });
  startFresh = () => this.recoverWith(this.initial);
  recoverPrevious = () =>
    this.run(async () => {
      await this.load();
      if (!this.records.onOld) throw new Error("No previous backup is available.");
      await this.old.recoverPrevious();
      await this.records.rejoin();
    });
  forget = async () => {
    await this.records.forget();
    this.own++;
  };
}
