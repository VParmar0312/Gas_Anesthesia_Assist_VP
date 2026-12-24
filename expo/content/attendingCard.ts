/**
 * F-09 (U7.3): one attending's preferences as a page: read, edit, remove with Undo, rename, and (K-24) the few that
 * matter most on top. Pure rules over the stored lists (content/attendingPrefs.ts); a person with two spellings (S-359)
 * has one page, and a change reaches both lists. Nothing here leaves the phone.
 */
import { sameName, type Pair } from "./acgme/spelling";
import { listsFor, hasWords, MAX_PREFS, prefsFor, removePref, type AttendingPrefs, type NotAdded } from "./attendingPrefs";
import type { GasCase } from "./caseWorkspace";
import { isSample } from "./sample";
import { deidentify, type Finding } from "../utils/deidentify";

const key = (v: string) => v.trim().toLowerCase();
const same = (a: string, b: string) => key(a) === key(b);

/**
 * What the page's address holds instead of the name (FNV-1a, 32 bits): the web keeps addresses in its history. It is
 * looked up among the names the phone knows, never turned back into one.
 */
export function cardId(name: string): string {
  let h = 0x811c9dc5;
  for (const ch of key(name)) h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

/** Each person once, as first spelled in `names`. */
export function people(names: readonly string[], pairs: readonly Pair[]): string[] {
  const out: string[] = [];
  for (const n of names.map((x) => x.trim()).filter(Boolean)) if (!out.some((o) => sameName(pairs, "attending", o, n))) out.push(n);
  return out;
}

/** The person's items, each once. */
export function itemsOf(all: AttendingPrefs[], name: string, pairs: readonly Pair[]): string[] {
  const seen = new Set<string>();
  return (prefsFor(all, name, pairs)?.items ?? []).filter((t) => !seen.has(key(t)) && !!seen.add(key(t)));
}

/** K-24: with more items than this the page opens with a digest of as many. */
export const DIGEST = 3;

/**
 * K-24: at most three items: those ticked on the most cases, then the newest. Counted from the cases on the phone; no
 * model writes or orders it. [] when the list is short enough to read whole.
 */
export function digest(all: AttendingPrefs[], name: string, pairs: readonly Pair[], cases: readonly GasCase[]): string[] {
  const items = itemsOf(all, name, pairs);
  if (items.length <= DIGEST) return [];
  const sources = new Set(listsFor(all, name, pairs).map((p) => `attending:${p.name.toLowerCase()}`));
  const ticked = cases
    .filter((c) => !isSample(c.draft))
    .map((c) => new Set(c.checklist.flatMap((i) => (i.done && sources.has(i.source ?? "") ? [key(i.text)] : []))));
  const uses = (t: string) => ticked.filter((s) => s.has(key(t))).length;
  return items
    .map((t, at) => ({ t, at, n: uses(t) }))
    .sort((a, b) => b.n - a.n || b.at - a.at)
    .slice(0, DIGEST)
    .map((x) => x.t);
}

/** An item that was taken out: which list, and where in it. */
export type Gone = { name: string; at: number; text: string };

/** Takes one item out of every list of the person. */
export function takeOut(all: AttendingPrefs[], name: string, text: string, pairs: readonly Pair[], now: Date): { all: AttendingPrefs[]; gone: Gone[] } {
  const gone: Gone[] = [];
  let next = all;
  for (const p of listsFor(all, name, pairs)) {
    const at = p.items.findIndex((t) => same(t, text));
    if (at < 0) continue;
    gone.push({ name: p.name, at, text: p.items[at] });
    next = removePref(next, p.name, at, now);
  }
  return { all: next, gone };
}

/** Undo: each item back in its place, in a list that may have gone with it or changed since. */
export function putBack(all: AttendingPrefs[], gone: readonly Gone[], now: Date): AttendingPrefs[] {
  return gone.reduce((lists, g) => {
    const mine = lists.find((p) => same(p.name, g.name));
    if (!mine) return [...lists, { name: g.name, items: [g.text], updatedAt: now.toISOString() }];
    if (mine.items.some((t) => same(t, g.text))) return lists;
    return lists.map((p) => (p === mine ? { ...p, items: [...p.items.slice(0, g.at), g.text, ...p.items.slice(g.at)], updatedAt: now.toISOString() } : p));
  }, all);
}

/** Rewrites one item in its place, through the same identifier check as a new one. */
export function editPref(
  all: AttendingPrefs[],
  name: string,
  from: string,
  to: string,
  staff: string[],
  pairs: readonly Pair[],
  now: Date,
): { all: AttendingPrefs[]; removed: Finding[]; why?: NotAdded } {
  const r = deidentify(to.trim(), [...staff, name]);
  const clean = r.clean.trim();
  if (!hasWords(clean)) return { all, removed: r.findings, why: "empty" };
  if (itemsOf(all, name, pairs).some((t) => same(t, clean) && !same(t, from))) return { all, removed: r.findings, why: "have" };
  const lists = listsFor(all, name, pairs);
  return {
    all: all.map((p) =>
      lists.includes(p) && p.items.some((t) => same(t, from))
        ? { ...p, items: p.items.map((t) => (same(t, from) ? clean : t)), updatedAt: now.toISOString() }
        : p,
    ),
    removed: r.findings,
  };
}

/** The person's lists under a new name, as one list; joined with that name's own when there is one. null: joining makes a list that is too long. */
export function renameList(all: AttendingPrefs[], from: string, to: string, pairs: readonly Pair[], now: Date): AttendingPrefs[] | null {
  const moved = [...listsFor(all, from, pairs), ...all.filter((p) => same(p.name, to))].filter((p, i, a) => a.indexOf(p) === i);
  const items = itemsOf([{ name: to, items: moved.flatMap((p) => p.items), updatedAt: "" }], to, []);
  if (items.length > Math.max(MAX_PREFS, ...moved.map((p) => p.items.length))) return null;
  const next = { name: to.trim(), items, updatedAt: now.toISOString() };
  return all.flatMap((p) => (p === moved[0] ? [next] : moved.includes(p) ? [] : [p]));
}
