/**
 * W-05 (attending part, local first): the resident's own notes on what each attending asks for ("sux for RSI", "art
 * line before induction"). Kept on this phone only, one short list per attending; the shared, moderated knowledge base
 * is phase F (F-03, F-09). Staff names are kept as ADR-002 §4 allows; every item passes the on-device de-identifier,
 * with the resident's staff names kept, so a patient name or number never reaches the list (D-07).
 */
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

export function prefsFor(
  all: AttendingPrefs[],
  name: string | undefined,
): AttendingPrefs | undefined {
  if (!name?.trim()) return undefined;
  return all.find((p) => key(p.name) === key(name));
}

/** Adds one preference for an attending (de-identified first). Duplicates and empty text add nothing. */
export function savePref(
  all: AttendingPrefs[],
  name: string,
  text: string,
  staff: string[],
  now: Date,
): { all: AttendingPrefs[]; added: boolean; removed: Finding[] } {
  const r = deidentify(text.trim().slice(0, MAX_PREF_TEXT), [...staff, name]);
  const clean = r.clean.trim();
  const have = prefsFor(all, name);
  if (
    !name.trim() ||
    !clean ||
    have?.items.some((i) => i.toLowerCase() === clean.toLowerCase()) ||
    (have?.items.length ?? 0) >= MAX_PREFS
  )
    return { all, added: false, removed: r.findings };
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
