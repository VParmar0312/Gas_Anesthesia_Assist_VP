/**
 * D-86 (owner, 16 Dec 2026): every drug dose shows where it comes from in a few words, without clutter. The full
 * reference stays in the page's Sources list; this line only names it ("FDA label (Brevibloc) · Barash 9e ch 21").
 */
import { sources } from "./sources";
import type { DrugCheck } from "./drugChecks";

const BOOKS: [RegExp, string][] = [
  [/^mm7-ch(\d+)$/, "M&M 7e ch $1"],
  [/^barash9-ch(\d+)$/, "Barash 9e ch $1"],
  [/^stoelting6-ch(\d+)$/, "Stoelting 6e ch $1"],
  [/^millers8-ch(\d+)$/, "Miller's Basics 8e ch $1"],
  [/^jaffe6-/, "Jaffe 6e"],
  [/^gaba3/, "Gaba 3e"],
];

/** A few words naming one source: the registry's `short`, a book and chapter, or "Author year" for a paper. */
export function shortCite(id: string): string {
  const s = sources[id];
  if (s?.short) return s.short;
  for (const [re, label] of BOOKS)
    if (re.test(id)) return id.replace(re, label);
  const lit = /^lit-([a-z]+?)(\d{4})[a-z]?$/.exec(id);
  if (lit)
    return `${lit[1].charAt(0).toUpperCase()}${lit[1].slice(1)} ${lit[2]}`;
  if (id === "gas-v1") return "Gas v1.0.0";
  return s ? s.title.split(/ [•.(]/)[0] : id;
}

/** At most three names, joined by " · ". */
export function citeList(ids: string[], max = 3): string {
  const names = [...new Set(ids.map(shortCite))];
  return names.length > max
    ? `${names.slice(0, max).join(" · ")} +${names.length - max}`
    : names.join(" · ");
}

/**
 * The line under a drug's dose. A dose changed or confirmed from a named source says "Source:"; a v1 dose that was
 * only cross-checked against the textbooks says "Checked against:" so the line never claims more than was done.
 */
export function doseCiteLine(
  check: Pick<DrugCheck, "sources" | "doseSources"> | undefined,
): string | null {
  if (!check) return null;
  if (check.doseSources?.length)
    return `Source: ${citeList(check.doseSources)}`;
  const books = check.sources.filter((id) => !id.startsWith("lit-"));
  return books.length ? `Checked against: ${citeList(books, 2)}` : null;
}
