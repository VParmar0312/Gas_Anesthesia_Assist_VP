/**
 * ADR-007 (S-347): one record per case. Pure rules: what a record and the marker hold, which record a new part goes to
 * (§3.1), the order of a list (§3.2), the difference a write makes (§2.1, §10), and what is held back while a case is
 * hidden or after it was removed (§6.4). Storage: services/caseRecords.ts and services/caseRecordsMigrate.ts.
 */
import { minimumsCountedBy, type AcgmeCase } from "./acgme/caseModel";
import { isByWord, isFilingStates, isRead, isSent, mayBeOffered, moreAdvanced, pressedMark, sentAt, type FilingState } from "./acgme/filingStatus";
import { isAcgmeCases } from "./acgme/quickLog";
import { isTrash, type Trashed } from "./acgme/trash";
import { isGasCases, type GasCase } from "./caseWorkspace";
import { isSample } from "./sample";
import { addDays, localDate } from "./serviceDay";

/** `at`: the place in its list, compared as a number; a tie goes to the lower record number. */
type Placed<T> = { at: number; value: T };
/** `CaseRecord` is the v1.0.0 type (content/cases.ts), so this one is StoredCase. */
export type StoredCase = {
  version: 1;
  /** ISO time of the last ordinary write. Absent on a record only the move has written. */
  savedAt?: string;
  page?: Placed<GasCase>;
  log?: Placed<AcgmeCase>;
  /** Copies in Trash. May hold the same label as `log`. */
  deleted?: Placed<Trashed>[];
  /** Receipts by Gas label. A log entry always has its receipt beside it, so they are hidden together (D-13). */
  filing?: Record<string, FilingState>;
};
export type Part = "pages" | "log" | "trash" | "filing";
export type CaseLists = { pages: GasCase[]; log: AcgmeCase[]; trash: Trashed[]; filing: Record<string, FilingState> };
export type Records = ReadonlyMap<number, StoredCase>;
/** Where the cases are. `moved`: the highest number the move wrote. `old`: length and hash of each old store (§8). */
export type Marker = {
  version: 1;
  state: "done" | "old" | "erasing";
  movedAt?: string;
  moved?: number;
  old?: Record<Part, string | null>;
  unread?: number[];
  /** §6.4: a case was removed unread; entries dated up to `day` are held, all of them or those from outside. */
  removed?: { day: string; all?: true };
};
/**
 * A case that could not be read. `text`, `previous`: as read at launch, also when damaged. `restorable`: `previous`
 * passes the check and is not empty. `labels`: null when not known.
 */
export type Unread = {
  n: number;
  text: string | null;
  previous: string | null;
  restorable: boolean;
  labels: string[] | null;
  receipts: Record<string, FilingState>;
};

export const MARKER = "gas:case-store:v1";
/** More unreadable cases than this look like a build that refuses sound records (§6.2). */
export const UNREAD_LIMIT = 40;
export const recordKey = (n: number) => `gas:case:v1:${String(n).padStart(6, "0")}`;
export const previousKey = (n: number) => `${recordKey(n)}:previous`;
export function recordNumber(key: string): { n: number; previous: boolean } | null {
  const m = /^gas:case:v1:(\d{6})(:previous)?$/.exec(key);
  return m && { n: Number(m[1]), previous: !!m[2] };
}
/** Padded, so that no record is ever kept inside the iOS manifest (1,024 characters or fewer), where a shrink can lose it. */
export const pack = (value: unknown) => JSON.stringify(value).padEnd(1200, " ");
/** Length and hash (FNV-1a) of an old store's text, to see on day 30 whether an older build changed it. */
export function textMark(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return `${text.length}:${h}`;
}
export const parseText = (text: string | null): any => {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
};

const placed = (v: any, check: (v: unknown) => boolean) => v === undefined || (Number.isFinite(v?.at) && check([v.value]));
/** Passes or fails whole, so a case whose receipt is damaged is never shown as ready. */
export function isStoredCase(v: any): v is StoredCase {
  return (
    v?.version === 1 &&
    placed(v.page, isGasCases) &&
    placed(v.log, isAcgmeCases) &&
    (v.deleted === undefined ||
      (Array.isArray(v.deleted) &&
        v.deleted.every((t: any) => Number.isFinite(t?.at)) &&
        isTrash(v.deleted.map((t: any) => t.value)))) &&
    (v.filing === undefined || isFilingStates(v.filing))
  );
}
export function isMarker(v: any): v is Marker {
  const number = (x: unknown) => x === undefined || Number.isInteger(x);
  return (
    v?.version === 1 &&
    ["done", "old", "erasing"].includes(v.state) &&
    number(v.moved) &&
    (v.unread === undefined || (Array.isArray(v.unread) && v.unread.every(Number.isInteger))) &&
    (v.removed === undefined || typeof v.removed?.day === "string")
  );
}
export const isEmptyCase = (r: StoredCase) => onlyReceipts(r) && !Object.keys(r.filing ?? {}).length;
export const hasRow = (r: StoredCase) => !!r.log || !!r.deleted?.length;
export const onlyReceipts = (r: StoredCase) => !r.page && !hasRow(r);

/** Every label a record names, log entry first; null when a part of a damaged one does not say its label, or none does. */
function labelsIn(v: any): string[] | null {
  if (!v || typeof v !== "object") return null;
  const found: unknown[] = [
    ...(v.log === undefined ? [] : [v.log?.value?.caseId]),
    ...(v.page === undefined ? [] : [v.page?.value?.draft?.caseId]),
    ...(v.deleted === undefined ? [] : Array.isArray(v.deleted) ? v.deleted.map((t: any) => t?.value?.case?.caseId) : [null]),
    ...Object.keys(v.filing ?? {}),
  ];
  return found.length && found.every((x) => typeof x === "string") ? [...new Set(found as string[])] : null;
}
export const labelsOf = (r: StoredCase): string[] => labelsIn(r) ?? [];

/**
 * S-488: the older log's ids that a case which could not be read holds; null when that is not known. A previous copy with
 * no log or Trash entry (receipts first, the row in the next write) does not say what the row was.
 */
export function legacyIn(u: Unread): string[] | null {
  const now = parseText(u.text);
  const before = parseText(u.previous);
  if (!u.labels || !(labelsIn(now) || hasRow(before))) return null;
  const found = [now, before].flatMap((v) => [
    v?.log?.value?.legacyId,
    ...(Array.isArray(v?.deleted) ? v.deleted.map((t: any) => t?.value?.case?.legacyId) : []),
  ]);
  return found.filter((x) => typeof x === "string");
}

/** §6.3: what is known of a case that could not be read. */
export function unreadCase(n: number, text: string | null, previous: string | null): Unread {
  const now = parseText(text);
  const before = parseText(previous);
  const restorable = isStoredCase(before) && !isEmptyCase(before);
  const known = [labelsIn(now), restorable ? labelsOf(before) : null].filter((x) => x !== null);
  const receipts: Record<string, FilingState> = {};
  for (const v of [now, restorable ? before : null])
    for (const [label, s] of Object.entries(v?.filing ?? {}))
      if (isFilingStates({ [label]: s })) receipts[label] = moreAdvanced(receipts[label], s as FilingState);
  return { n, text, previous, restorable, labels: known.length ? [...new Set(known.flat())] : null, receipts };
}
/** What is known of an unread case: its record when that reads (it is named for a label another record has, §6.3), else its previous copy. */
function knownOf(u: Unread): StoredCase | undefined {
  return [parseText(u.text), parseText(u.previous)].find((v): v is StoredCase => isStoredCase(v) && !isEmptyCase(v));
}
const rowsOf = (r: StoredCase): AcgmeCase[] => [...(r.log ? [r.log.value] : []), ...(r.deleted ?? []).map((t) => t.value.case)];
/**
 * S-791: the unread cases that a count leaves out: not one whose every entry is counted in the log already, by its label and
 * date, or is in Trash here as there. A damaged record is known from its copy before the last change, and that change can
 * have put a deleted case back or found a sent one on ACGME: so its deleted entry must be in the log here, and its receipt,
 * unless the case could still be offered, is one that was read on ACGME's list and is here too. A record that reads (it is
 * named for a label another record has) shares its receipts with the lists. One whose copy has no entry can have been logged since.
 */
export function missingFrom(unread: readonly Unread[], { log, trash, filing }: Pick<CaseLists, "log" | "trash" | "filing">): Unread[] {
  if (!unread.length) return [];
  const key = (c: AcgmeCase) => `${c.caseId} ${c.date}`;
  const logged = new Map(log.map((c) => [key(c), c]));
  const deleted = new Set(trash.map((t) => key(t.case)));
  return unread.filter((u) => {
    const known = knownOf(u);
    if (!known) return true;
    const reads = isStoredCase(parseText(u.text));
    if (!hasRow(known)) return !reads;
    const told = (label: string) => {
      const [there, here] = [u.receipts[label], filing[label]];
      return reads || mayBeOffered(there) || (isRead(there) && isRead(here) && there.filedAt === here.filedAt && sentAt(there) === sentAt(here));
    };
    const counted = (c: AcgmeCase) => {
      const shown = logged.get(key(c));
      const counts = shown && minimumsCountedBy(shown);
      return !!counts && minimumsCountedBy(c).every((id) => counts.includes(id)) && told(c.caseId);
    };
    const gone = (known.deleted ?? []).map((t) => t.value.case);
    return (!!known.log && !counted(known.log.value)) || gone.some((c) => !counted(c) && !(reads && deleted.has(key(c))));
  });
}
/** S-791: whether an unread case can be dated from `from` to `to`: not when its dates are known and none is. */
export function mayBeDated(u: Unread, from: string, to: string): boolean {
  const known = knownOf(u);
  const dates = known ? [...rowsOf(known), ...(known.page ? [known.page.value.draft] : [])].map((c) => c.date) : [];
  return !dates.length || dates.some((d) => !d || (d >= from && d <= to));
}
/** S-791: whether Gas can have found it on the ACGME list on `day` or later: not when it was found there before. */
export function mayBeFiledSince(u: Unread, day: string): boolean {
  const states = Object.values(u.receipts);
  return !states.length || states.some((s) => !isRead(s) || !(localDate(new Date(s.filedAt)) < day));
}
/** The numbers the marker keeps: those with no text first, because the others stay listed. */
export function unreadNumbers(unread: readonly Unread[]): number[] {
  const first = [...unread.filter((u) => u.text === null), ...unread.filter((u) => u.text !== null)];
  return first.slice(0, UNREAD_LIMIT).map((u) => u.n).sort((a, b) => a - b);
}

// ---- The four lists ----

type ListPart = Exclude<Part, "filing">;
type Item = GasCase | AcgmeCase | Trashed;
const LISTS: ListPart[] = ["log", "pages", "trash"];
const labelIn = (part: ListPart, v: Item): string =>
  part === "pages" ? (v as GasCase).draft.caseId : part === "log" ? (v as AcgmeCase).caseId : (v as Trashed).case.caseId;
const idIn = (part: ListPart, v: Item) => (part === "pages" ? (v as GasCase).id : labelIn(part, v));
function entriesOf(r: StoredCase, part: ListPart): Placed<Item>[] {
  if (part === "trash") return r.deleted ?? [];
  const one = part === "pages" ? r.page : r.log;
  return one ? [one] : [];
}
const withEntries = (part: ListPart, entries: Placed<Item>[]): Partial<StoredCase> =>
  part === "trash"
    ? { deleted: entries.length ? (entries as Placed<Trashed>[]) : undefined }
    : { [part === "pages" ? "page" : "log"]: entries[0] };

export const emptyLists = (): CaseLists => ({ pages: [], log: [], trash: [], filing: {} });
/**
 * The lists in their order; the rows are the objects in the records. `before`: a list in which nothing changed is
 * returned as the same array. `twice` (§6.3): a record whose log or Trash label is live in a lower one is left out.
 * `both` (S-687): the labels in the log of one record and in the Trash of another.
 */
export function listsOf(records: Records, before: CaseLists = emptyLists()): { lists: CaseLists; twice: number[]; both: string[] } {
  const all = { pages: [], log: [], trash: [] } as Record<ListPart, (Placed<Item> & { n: number })[]>;
  const filing: Record<string, FilingState> = {};
  const seen = new Set<string>();
  const twice: number[] = [];
  for (const n of [...records.keys()].sort((a, b) => a - b)) {
    const r = records.get(n)!;
    for (const [label, s] of Object.entries(r.filing ?? {})) filing[label] = moreAdvanced(filing[label], s);
    const live = (["log", "trash"] as const).flatMap((p) => entriesOf(r, p).map((e) => `${p} ${labelIn(p, e.value)}`));
    if (live.some((l) => seen.has(l))) {
      twice.push(n);
      continue;
    }
    live.forEach((l) => seen.add(l));
    for (const p of LISTS) for (const e of entriesOf(r, p)) all[p].push({ ...e, n });
  }
  const list = <T extends Item>(p: ListPart, was: T[]): T[] => {
    const now = all[p].sort((a, b) => a.at - b.at || a.n - b.n).map((e) => e.value as T);
    return now.length === was.length && now.every((v, i) => v === was[i]) ? was : now;
  };
  const inLog = new Map(all.log.map((e) => [labelIn("log", e.value), e.n]));
  const both = all.trash.filter((e) => (inLog.get(labelIn("trash", e.value)) ?? e.n) !== e.n).map((e) => labelIn("trash", e.value));
  const labels = Object.keys(filing);
  const same = labels.length === Object.keys(before.filing).length && labels.every((l) => filing[l] === before.filing[l]);
  return {
    lists: {
      pages: list("pages", before.pages),
      log: list("log", before.log),
      trash: list("trash", before.trash),
      filing: same ? before.filing : filing,
    },
    twice,
    both,
  };
}

/** §2.1: for each new row the index of its old one, or -1: the same object, then the same id, then the same place. */
function match(part: ListPart, old: Item[], list: Item[]): number[] {
  const from = list.map(() => -1);
  const used = new Set<number>();
  const take = (i: number, j: number | undefined) => {
    if (j === undefined || from[i] >= 0 || used.has(j)) return;
    from[i] = j;
    used.add(j);
  };
  const index = new Map(old.map((v, j) => [v, j]));
  list.forEach((v, i) => take(i, index.get(v)));
  const waiting = new Map<string, number[]>();
  old.forEach((v, j) => {
    if (!used.has(j)) waiting.set(idIn(part, v), [...(waiting.get(idIn(part, v)) ?? []), j]);
  });
  list.forEach((v, i) => {
    if (from[i] < 0) take(i, waiting.get(idIn(part, v))?.shift());
  });
  if (old.length === list.length) list.forEach((_, i) => take(i, i));
  return from;
}
/** §3.2: kept rows keep their place; new ones go before, between or after them. Another order numbers the list again. */
function places(from: number[], was: number[]): number[] {
  const kept = from.filter((j) => j >= 0);
  if (kept.some((j, i) => i > 0 && j < kept[i - 1])) return from.map((_, i) => i);
  const at: (number | undefined)[] = from.map((j) => was[j]);
  for (let i = 0; i < at.length; i++) {
    if (at[i] !== undefined) continue;
    let end = i;
    while (end < at.length && at[end] === undefined) end++;
    const above = at[i - 1];
    const below = at[end];
    const start = above ?? (below === undefined ? -1 : below - (end - i) - 1);
    const step = above === undefined || below === undefined ? 1 : (below - above) / (end - i + 1);
    for (let k = 1; i < end; k++, i++) at[i] = start + k * step;
  }
  return at as number[];
}
/** §3.1: a new part goes to the first record that holds its label in one of these parts, in this order. */
const HOMES: Record<Part, Part[]> = {
  pages: ["log", "trash", "filing"],
  log: ["filing", "pages", "trash"],
  trash: ["log", "pages", "trash", "filing"],
  filing: ["log", "filing", "pages", "trash"],
};

/**
 * The next records and the order to write them (§10): those that gain a part first. `base`: the lists `next` was made
 * from; only their difference is applied. `free`: the next number. `held`: the receipt for a new log entry, or none.
 * `purged`: the records in `order` whose `:previous` goes first, so a purged case is not kept there (§4.1).
 */
export function changeRecords(
  records: Records,
  base: CaseLists,
  next: CaseLists,
  free: number,
  held: (row: AcgmeCase) => FilingState | undefined,
): { next: Map<number, StoredCase>; order: number[]; purged: ReadonlySet<number> } {
  const out = new Map(records);
  const touched = new Set<number>();
  const gained = new Set<number>();
  const purged = new Set<number>();
  const edit = (n: number, change: Partial<StoredCase>) => {
    touched.add(n);
    out.set(n, { ...(out.get(n) ?? { version: 1 }), ...change });
  };
  // Who holds a label, or a page id. A part that this change removes still counts, so the index only grows.
  let index: Map<string, number[]> | undefined;
  const note = (what: string, n: number) => index!.set(what, [...(index!.get(what) ?? []), n]);
  const noteItem = (part: ListPart, v: Item, n: number) => {
    note(`${part} ${labelIn(part, v)}`, n);
    if (part === "pages") note(`page ${(v as GasCase).id}`, n);
    if (part === "trash" && (v as Trashed).pageId) note(`page of ${(v as Trashed).pageId}`, n);
  };
  const holders = (what: string): number[] => {
    if (!index) {
      index = new Map();
      for (const n of [...records.keys()].sort((a, b) => a - b)) {
        for (const p of LISTS) for (const e of entriesOf(records.get(n)!, p)) noteItem(p, e.value, n);
        for (const label of Object.keys(records.get(n)!.filing ?? {})) note(`filing ${label}`, n);
      }
    }
    return index.get(what) ?? [];
  };
  const home = (part: Part, label: string, v?: Item): number => {
    const fits = (n: number) => (part === "pages" ? !out.get(n)!.page : part === "log" ? !out.get(n)!.log : true);
    const named = part === "trash" ? holders(`page ${(v as Trashed).pageId}`) : [];
    const last = part === "pages" ? holders(`page of ${(v as GasCase).id}`) : [];
    const n = [...named, ...HOMES[part].flatMap((p) => holders(`${p} ${label}`)), ...last].find(fits);
    return n ?? free++;
  };
  /** A receipt sits beside its log entry; every other copy goes, after it. */
  const setReceipt = (label: string, state: FilingState | undefined, beside?: number) => {
    const copies = holders(`filing ${label}`);
    const logged = holders(`log ${label}`).find((n) => out.get(n)!.log?.value.caseId === label);
    const to = state && (beside ?? logged ?? home("filing", label));
    if (to !== undefined && out.get(to)?.filing?.[label] !== state) {
      edit(to, { filing: { ...out.get(to)?.filing, [label]: state! } });
      gained.add(to);
      note(`filing ${label}`, to);
    }
    for (const n of copies) {
      if (n === to || !out.get(n)!.filing?.[label]) continue;
      const { [label]: _, ...rest } = out.get(n)!.filing!;
      edit(n, { filing: Object.keys(rest).length ? rest : undefined });
    }
  };

  /** Log entries that are new, or have a new label. */
  const entered: [number, AcgmeCase][] = [];
  for (const part of LISTS) {
    const old: Item[] = base[part];
    const list: Item[] = next[part];
    if (old === list) continue;
    const spot = new Map<Item, { n: number; at: number }>();
    for (const [n, r] of records) for (const e of entriesOf(r, part)) spot.set(e.value, { n, at: e.at });
    const from = match(part, old, list);
    const at = places(from, old.map((v) => spot.get(v)!.at));
    const stays = new Set(from);
    old.forEach((v, j) => {
      if (stays.has(j)) return;
      const { n } = spot.get(v)!;
      edit(n, withEntries(part, entriesOf(out.get(n)!, part).filter((e) => e.value !== v)));
      const label = labelIn(part, v);
      if (part === "trash" && !next.log.some((c) => c.caseId === label) && !next.trash.some((t) => t.case.caseId === label))
        purged.add(n);
    });
    const added: { v: Item; at: number }[] = [];
    list.forEach((v, i) => {
      if (from[i] < 0) return void added.push({ v, at: at[i] });
      const was = old[from[i]];
      const { n, at: before } = spot.get(was)!;
      if (was === v && before === at[i]) return;
      edit(n, withEntries(part, entriesOf(out.get(n)!, part).map((e) => (e.value === was ? { at: at[i], value: v } : e))));
      if (part === "log" && labelIn(part, was) !== labelIn(part, v)) entered.push([n, v as AcgmeCase]);
    });
    // Two pages with one label: the log entry stays with the one marked logged.
    if (part === "pages") added.sort((a, b) => Number(!(a.v as GasCase).loggedAt) - Number(!(b.v as GasCase).loggedAt));
    for (const { v, at: place } of added) {
      const n = home(part, labelIn(part, v), v);
      edit(n, withEntries(part, [...(part === "trash" ? entriesOf(out.get(n) ?? { version: 1 }, part) : []), { at: place, value: v }]));
      noteItem(part, v, n);
      gained.add(n);
      if (part === "log") entered.push([n, v as AcgmeCase]);
    }
  }
  for (const [n, row] of entered) {
    const state = next.filing[row.caseId] ?? held(row);
    if (state) setReceipt(row.caseId, state, n);
  }
  if (base.filing !== next.filing) {
    for (const label of Object.keys(base.filing)) if (!(label in next.filing)) setReceipt(label, undefined);
    for (const [label, state] of Object.entries(next.filing)) if (base.filing[label] !== state) setReceipt(label, state);
  }
  for (const n of touched)
    if (isEmptyCase(out.get(n)!)) {
      out.set(n, { version: 1 });
      purged.delete(n);
    }
  const order = [...touched].sort((a, b) => Number(!gained.has(a)) - Number(!gained.has(b)));
  return { next: out, order, purged };
}
/** The move (§5.1 step 3): the four old lists as records. */
export const pairLists = (lists: CaseLists): Map<number, StoredCase> =>
  changeRecords(new Map(), emptyLists(), lists, 1, () => undefined).next;

// ---- A hidden or removed case (§6.4, §7) ----

/** From the older log, a case list or a Gas CSV (content/acgme/caseImport.ts): it can be a case Gas already had. */
const outside = (row: AcgmeCase) => row.legacyId !== undefined || !!row.reconcile?.some((note) => note.startsWith("Imported from"));
/** D-13: may this new log entry be a case that is hidden, or was removed? Then it is held, never ready. */
export function mayBeHidden(row: AcgmeCase, unread: readonly Unread[], removed: Marker["removed"]): boolean {
  if (isSample(row)) return false;
  return (
    unread.some((u) => !u.labels || u.labels.includes(row.caseId) || outside(row)) ||
    (!!removed && row.date <= removed.day && (!!removed.all || outside(row)))
  );
}
/** Sets `removed`, never narrower than it was: up to tomorrow, or the latest date of any case Gas can read. */
export function afterRemoval(marker: Marker, all: boolean, records: Records, now: Date): Marker {
  const days = [marker.removed?.day ?? "", addDays(localDate(now), 1)];
  for (const r of records.values())
    for (const p of LISTS)
      for (const { value } of entriesOf(r, p))
        days.push((p === "pages" ? (value as GasCase).draft : p === "log" ? (value as AcgmeCase) : (value as Trashed).case).date);
  const day = days.reduce((a, b) => (b > a ? b : a));
  return { ...marker, removed: { day, ...(all || marker.removed?.all ? { all: true } : {}) } };
}
/** Each label's receipt when it says the case was sent, else held: the write that was lost may have been the Submit. */
const receiptsLeft = (u: Unread, labels: string[], now: Date) =>
  Object.fromEntries(
    labels.map((l): [string, FilingState] => {
      const s = u.receipts[l];
      const sent = isSent(s) || isByWord(s);
      return [l, sent ? s : { status: "held", heldAt: now.toISOString(), from: "restore", ...pressedMark(s) }];
    }),
  );
/** Restore: the case as it was before its last change. */
export function restoredCase(u: Unread, now: Date): StoredCase {
  const before = parseText(u.previous) as StoredCase;
  return { ...before, filing: receiptsLeft(u, [...new Set([...labelsOf(before), ...Object.keys(u.receipts)])], now) };
}
/** Remove: the receipts of its labels, or an empty record when none is known. */
export const leftOf = (u: Unread, now: Date): StoredCase =>
  u.labels ? { version: 1, filing: receiptsLeft(u, u.labels, now) } : { version: 1 };
