/**
 * ADR-007 §5, §6.1 and §8 (S-347): the move from the four old stores to one record per case. It copies: the old stores
 * are read once, never written, and removed 30 days later. The marker is written last.
 */
import {
  afterRemoval,
  emptyLists,
  isStoredCase,
  listsOf,
  MARKER,
  pack,
  pairLists,
  parseText,
  recordKey,
  recordNumber,
  textMark,
  type CaseLists,
  type Marker,
  type Part,
  type StoredCase,
} from "../content/storedCase";
import { readMany, type RawStorage } from "./gasStorage";
import type { Read, Store } from "./store";

export type OldStores = { [P in Part]: Store<CaseLists[P]> };
export type Moved =
  | { to: "records"; marker: Marker | null }
  | { to: "old"; why: "full" | "unreadable"; owesOld: boolean };

const PARTS: Part[] = ["pages", "log", "trash", "filing"];
const PROBE = `${MARKER}:probe`;
const GROUP = 100;
const DAYS_30 = 30 * 86_400_000;

/** Gas works on the old stores. */
export const saveOldMarker = (raw: Pick<RawStorage, "setItem">) =>
  raw.setItem(MARKER, JSON.stringify({ version: 1, state: "old" } satisfies Marker));
const dropRecords = async (raw: RawStorage) => {
  const mine = (await raw.getAllKeys()).filter((k) => recordNumber(k) || k === PROBE);
  if (mine.length) await raw.multiRemove(mine);
};
/**
 * §5.3: the refused `done` marker is still in the phone's memory, and any store's next write would save it. So `old` is
 * saved first, then the records go. False when `old` was refused; then nothing is removed.
 */
export async function backToOld(raw: RawStorage): Promise<boolean> {
  try {
    await saveOldMarker(raw);
  } catch {
    return false;
  }
  await dropRecords(raw).catch(() => {});
  return true;
}

/** §5.1 step 1: records without a marker that no unfinished move explains. They are never moved over. */
async function lostMarker(raw: RawStorage, keys: readonly string[], anyOld: boolean, now: Date): Promise<Marker | null> {
  const numbers = [...new Set(keys.flatMap((k) => recordNumber(k)?.n ?? []))];
  // No move writes a previous copy or a recovery copy, so they prove a finished one also when no record can be read.
  const after = keys.some((k) => recordNumber(k)?.previous || (k.startsWith(`${MARKER}:`) && k !== PROBE));
  if (!numbers.length && !after) return null;
  const got = await readMany(raw, numbers.map(recordKey));
  const records = new Map<number, StoredCase>();
  const unread: number[] = [];
  for (const n of numbers) {
    const read = got.get(recordKey(n))!;
    const r = "text" in read ? parseText(read.text) : null;
    if (isStoredCase(r)) records.set(n, r);
    // Named here, because a second read of it gives nothing and no error.
    if ("error" in read) unread.push(n);
  }
  if (anyOld && !after && ![...records.values()].some((r) => r.savedAt)) return null;
  const marker = afterRemoval(
    { version: 1, state: "done", moved: Math.max(0, ...numbers), unread },
    true,
    records,
    now,
  );
  await raw.setItem(MARKER, JSON.stringify(marker)).catch(() => {});
  return marker;
}

const sameLists = (a: CaseLists, b: CaseLists) =>
  (["pages", "log", "trash"] as const).every((p) => JSON.stringify(a[p]) === JSON.stringify(b[p])) &&
  Object.keys(a.filing).length === Object.keys(b.filing).length &&
  Object.keys(a.filing).every((label) => JSON.stringify(a.filing[label]) === JSON.stringify(b.filing[label]));

/** `keys`: as listed at this launch. `marker`: null or `old`. */
export async function moveCases(
  raw: RawStorage,
  old: OldStores,
  keys: readonly string[],
  marker: Marker | null,
  now: Date,
): Promise<Moved> {
  const listed = new Set(keys);
  const hasOld = (p: Part) => listed.has(old[p].key) || listed.has(`${old[p].key}:previous`);
  const anyOld = PARTS.some(hasOld);
  const lost = marker ? null : await lostMarker(raw, keys, anyOld, now);
  if (lost || !anyOld) return { to: "records", marker: lost };

  const got = await readMany(raw, PARTS.map((p) => old[p].key).filter((k) => listed.has(k)));
  const lists = emptyLists();
  const texts = {} as Record<Part, string | null>;
  const reads = {} as Record<Part, Read>;
  let sound = true;
  for (const p of PARTS) {
    const read = got.get(old[p].key) ?? { text: null };
    const text = "text" in read ? read.text : null;
    texts[p] = text;
    reads[p] = read;
    if (text === null && hasOld(p)) {
      // Listed, or only its previous copy is: the text is lost, not empty.
      if (!("error" in read)) reads[p] = { error: "The saved data could not be read." };
      sound = false;
    } else if (text !== null) {
      if (old[p].reads(text)) (lists as Record<Part, unknown>)[p] = JSON.parse(text).data;
      else sound = false;
    }
  }
  const stay = async (why: "full" | "unreadable", owesOld: boolean): Promise<Moved> => {
    await Promise.all(PARTS.map((p) => old[p].loadFrom(reads[p])));
    return { to: "old", why, owesOld };
  };
  if (!sound) return stay("unreadable", false);

  let marked = false;
  try {
    await dropRecords(raw);
    const pairs = [...pairLists(lists)].map(([n, r]): [string, string] => [recordKey(n), pack(r)]);
    if (pairs.length) {
      // Room for the records and their previous copies.
      await raw.setItem(PROBE, " ".repeat(2 * pairs.reduce((sum, [, text]) => sum + text.length, 0)));
      await raw.multiRemove([PROBE]);
    }
    for (let i = 0; i < pairs.length; i += GROUP) await raw.multiSet(pairs.slice(i, i + GROUP));
    const back = await readMany(raw, pairs.map(([k]) => k));
    const records = new Map<number, StoredCase>();
    for (const [k, text] of pairs) {
      const read = back.get(k)!;
      const r = "text" in read && read.text === text ? parseText(text) : null;
      if (!isStoredCase(r)) throw new Error("A record did not read back.");
      records.set(recordNumber(k)!.n, r);
    }
    const again = listsOf(records);
    if (again.twice.length || !sameLists(again.lists, lists)) throw new Error("The records do not match.");
    const done: Marker = {
      version: 1,
      state: "done",
      movedAt: now.toISOString(),
      moved: pairs.length,
      old: Object.fromEntries(PARTS.map((p) => [p, texts[p] === null ? null : textMark(texts[p])])) as Marker["old"],
    };
    marked = true;
    await raw.setItem(MARKER, JSON.stringify(done));
    return { to: "records", marker: done };
  } catch {
    if (marked) return stay("full", !(await backToOld(raw)));
    await dropRecords(raw).catch(() => {});
    return stay("full", false);
  }
}

/** §8. "early": not yet, or an old store gave a read error. "kept": an older build changed one, so all stay. */
export async function removeOldStores(raw: RawStorage, old: OldStores, marker: Marker, now: Date): Promise<"early" | "removed" | "kept"> {
  const movedAt = Date.parse(marker.movedAt ?? "");
  if (!(now.getTime() - movedAt >= DAYS_30)) return "early";
  const names = PARTS.map((p) => old[p].key);
  const gone = (await raw.getAllKeys()).filter((k) =>
    names.some((name) => {
      if (k === name || k === `${name}:previous`) return true;
      // A recovery copy made since the move holds a list of the records.
      return k.startsWith(`${name}:recovery:`) && Number(k.slice(name.length + 10)) < movedAt;
    }),
  );
  if (!gone.length) return "removed";
  const got = await readMany(raw, names);
  for (const p of PARTS) {
    const read = got.get(old[p].key)!;
    if ("error" in read) return "early";
    if (read.text !== null && textMark(read.text) !== marker.old?.[p]) return "kept";
  }
  await raw.multiRemove(gone);
  return "removed";
}
