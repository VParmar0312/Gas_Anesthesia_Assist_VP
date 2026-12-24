/**
 * W-05 (attending part, local first): the resident's own notes on what each attending asks for ("sux for RSI", "art
 * line before induction"). Kept on this phone only, one short list per attending; the shared, moderated knowledge base
 * is phase F (F-03, F-09). Staff names are kept as ADR-002 §4 allows; every item passes the on-device de-identifier,
 * with the resident's staff names kept, so a patient name or number never reaches the list (D-07).
 */
import { sameName, type Pair } from "./acgme/spelling";
import { deidentify, Finding } from "../utils/deidentify";

export interface AttendingPrefs {
  /** The attending as the resident's case log spells them. */
  name: string;
  items: string[];
  updatedAt: string;
}

export const MAX_PREFS = 100;
export const MAX_PREF_TEXT = 200;

const key = (name: string) => name.trim().toLowerCase();

/** The stored lists of one attending: the name's own spelling first, then the paired one (S-359). */
export function listsFor(all: AttendingPrefs[], name: string | undefined, pairs: readonly Pair[]): AttendingPrefs[] {
  if (!name?.trim()) return [];
  const own = all.find((p) => key(p.name) === key(name));
  const other = all.filter((p) => key(p.name) !== key(name) && sameName(pairs, "attending", p.name, name));
  return own ? [own, ...other] : other;
}

export function prefsFor(
  all: AttendingPrefs[],
  name: string | undefined,
  pairs: readonly Pair[] = [],
): AttendingPrefs | undefined {
  const lists = listsFor(all, name, pairs);
  const [first] = lists;
  if (!name || !first) return undefined;
  if (lists.length === 1 && key(first.name) === key(name)) return first;
  // S-359: both spellings read as one list; the stored lists stay as they are, so Forget parts them again.
  const items = lists.flatMap((p) => p.items);
  return {
    ...first,
    name: key(first.name) === key(name) ? first.name : name.trim(),
    items: items.filter((i, k) => items.findIndex((x) => x.toLowerCase() === i.toLowerCase()) === k),
  };
}

/**
 * S-359: the stored lists not on the case yet, each under its own name. A list is on the case when an item came from it;
 * the other spelling's list then keeps only the items that neither the case nor the added list has. With every item on
 * the case by another way (typed there as "Every Dr A case"), nothing is left to add.
 */
export function prefsToAdd(
  all: AttendingPrefs[],
  name: string | undefined,
  checklist: readonly { text: string; source?: string }[],
  pairs: readonly Pair[] = [],
): AttendingPrefs[] {
  const lists = listsFor(all, name, pairs);
  const added = lists.filter((p) => checklist.some((i) => i.source === `attending:${p.name.toLowerCase()}`));
  const have = new Set(
    added.length ? [...checklist.map((i) => i.text), ...added.flatMap((p) => p.items)].map((t) => t.toLowerCase()) : [],
  );
  const fresh = (t: string) => !have.has(t.toLowerCase()) && !!have.add(t.toLowerCase());
  const there = new Set(checklist.map((i) => i.text.toLowerCase()));
  if (lists.every((p) => p.items.every((t) => there.has(t.toLowerCase())))) return [];
  return lists.map((p) => ({ ...p, items: p.items.filter(fresh) })).filter((p) => p.items.length);
}

/** Why a preference was not added: nothing left after the identifier check, on the list already, or the list is full. */
export type NotAdded = "empty" | "have" | "full";

/**
 * Adds one preference for an attending (de-identified first). Duplicates, empty text and text with nothing left but what
 * was taken out add nothing, and `why` says which. `pairs`: an item under the other spelling is on the list already.
 */
export function savePref(
  all: AttendingPrefs[],
  name: string,
  text: string,
  staff: string[],
  now: Date,
  pairs: readonly Pair[] = [],
): { all: AttendingPrefs[]; added: boolean; removed: Finding[]; why?: NotAdded } {
  const r = deidentify(text.trim().slice(0, MAX_PREF_TEXT), [...staff, name]);
  const clean = r.clean.trim();
  const have = prefsFor(all, name);
  const why = !name.trim() || !hasWords(clean)
    ? "empty"
    : prefsFor(all, name, pairs)?.items.some((i) => i.toLowerCase() === clean.toLowerCase())
      ? "have"
      : (have?.items.length ?? 0) >= MAX_PREFS
        ? "full"
        : undefined;
  if (why) return { all, added: false, removed: r.findings, why };
  const next: AttendingPrefs = {
    name: have?.name ?? name.trim(),
    items: [...(have?.items ?? []), clean],
    updatedAt: now.toISOString(),
  };
  return {
    all: have ? all.map((p) => (p === have ? next : p)) : [...all, next],
    added: true,
    removed: r.findings,
  };
}

/** False when only the marks of what was taken out are left ("[NAME] [DATE]"). */
export const hasWords = (clean: string) => /[\p{L}\p{N}]/u.test(clean.replace(/\[[A-Z>\d]+\]/g, ""));

export function removePref(
  all: AttendingPrefs[],
  name: string,
  index: number,
  now: Date,
): AttendingPrefs[] {
  return all
    .map((p) =>
      key(p.name) !== key(name)
        ? p
        : {
            ...p,
            items: p.items.filter((_, i) => i !== index),
            updatedAt: now.toISOString(),
          },
    )
    .filter((p) => p.items.length > 0);
}

export function isAttendingPrefs(v: unknown): v is AttendingPrefs[] {
  return (
    Array.isArray(v) &&
    v.every(
      (p) =>
        p &&
        typeof p.name === "string" &&
        typeof p.updatedAt === "string" &&
        Array.isArray(p.items) &&
        p.items.every((i: unknown) => typeof i === "string"),
    )
  );
}
