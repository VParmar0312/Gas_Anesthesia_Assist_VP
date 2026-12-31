/**
 * D-86 (owner, 16 Dec 2026): every drug dose shows where it comes from in a few words, without clutter. The full
 * reference stays in the page's Sources list; this line only names it ("FDA label (Brevibloc) · Barash 9e ch 21").
 */
import { sources } from "./sources";
import { allDrugs } from "./appstore/drugs.v1";
import type { DrugCheck } from "./drugChecks";

const BOOKS: [RegExp, string][] = [
  [/^mm7-ch(\d+)$/, "M&M 7e ch $1"],
  [/^barash9-ch(\d+)$/, "Barash 9e ch $1"],
  [/^stoelting6-ch(\d+)$/, "Stoelting 6e ch $1"],
  [/^millers8-ch(\d+)$/, "Miller's Basics 8e ch $1"],
  [/^jaffe6-(.+)$/, "Jaffe 6e $1"],
  [/^gaba3e?/, "Gaba 3e"],
  [/^ehrenwerth2-ch(\d+)$/, "Ehrenwerth 2e ch $1"],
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

/**
 * S-149: every name on a drug page's line, and on a tool's (S-676), none hidden behind a count; the chapters of one book
 * after its one name ("M&M 7e ch 11, 12").
 */
export function citeNames(ids: string[]): string {
  const names = new Map<string, number[]>();
  for (const name of new Set(ids.map(shortCite))) {
    const chapter = /^(.+ ch) (\d+)$/.exec(name);
    const key = chapter?.[1] ?? name;
    names.set(key, [...(names.get(key) ?? []), ...(chapter ? [Number(chapter[2])] : [])]);
  }
  return [...names]
    .map(([name, chapters]) => (chapters.length ? `${name} ${chapters.sort((a, b) => a - b).join(", ")}` : name))
    .join(" · ");
}

/** S-149: what the two line openings mean, once on a page that shows "Checked against:". */
export const CITE_KEY =
  "“Source” is where a dose comes from. “Checked against” is what a dose was compared with, or corrected to.";

/**
 * At most three names, joined by " · ": the tools' lines up to S-676. Nothing shows it now, but notes saved before then
 * hold these exact words, and Gas knows its own lines by them (gasToolLines), so they stay as they are.
 */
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
    return `Source: ${citeNames(check.doseSources)}`;
  return checkedAgainstLine(check);
}

/**
 * U2.8c (D-86): the line under a v1 dose no dose source is recorded for (drug-23, rx-ketamine-analgesic,
 * rx-pancuronium): the books, labels and guidelines the drug was cross-checked against (papers left out), never
 * "Source:", so the line claims no more than was done.
 */
export function checkedAgainstLine(
  check: Pick<DrugCheck, "sources"> | undefined,
): string | null {
  const books = check?.sources.filter((id) => !id.startsWith("lit-")) ?? [];
  return books.length ? `Checked against: ${citeNames(books)}` : null;
}

/**
 * S-155: the line under the notes or contraindications, where they hold a dose. The text there is Gas's own, so the line
 * says what its doses were checked against.
 */
export function fieldCiteLine(
  check: Pick<DrugCheck, "fieldSources"> | undefined,
  field: "notes" | "contraindications",
): string | null {
  const ids = check?.fieldSources?.[field];
  return ids ? `Checked against: ${citeNames(ids)}` : null;
}

/** A textbook chapter or a paper, as opposed to a label or a guideline. */
const isBookOrPaper = (id: string) =>
  id.startsWith("lit-") || BOOKS.some(([re]) => re.test(id));

/**
 * A dose line's segments, for comparing two lines: split on ";" and at a sentence end (". " before a capital), each
 * with its whitespace normalised, a closing full stop dropped and the case folded. U2.8c fix 5 (D-86, reviewer): the
 * corrected Sevoflurane line carries the v1 "good for mask induction" as a new sentence with a capital, which a
 * ";"-only, case-sensitive split missed.
 */
const segments = (line: string | undefined) =>
  (line ?? "")
    .split(/;|\.\s+(?=[A-Z])/)
    .map((x) => x.replace(/\s+/g, " ").trim().replace(/\.$/, "").toLowerCase())
    .filter(Boolean);

/**
 * U2.8c fix (D-86, reviewer must-fix 1): a corrected pediatric line that still carries a segment of the v1.0.0 line word
 * for word (content/appstore/drugs.v1.ts, split by segments()) is mixed: only part of it came from the correcting source
 * (drug-11 keeps the v1 "ACLS: 0.01 mg/kg IV"; drug-4 keeps the v1 oral premedication dose). Decided by the data, not
 * by a list of names. drug-20 (Sevoflurane) keeps the v1 "good for mask induction" (fix 5).
 */
// Used by tests only since the lead's fix: it records, as data, which corrected lines keep a v1 segment word for word.
export function pediatricLineIsMixed(
  check: Pick<DrugCheck, "name" | "corrections"> | undefined,
): boolean {
  const shown = check?.corrections.pediatricDose;
  if (!shown) return false;
  const v1 = segments(
    allDrugs.find((d) => d.name === check.name)?.pediatricDose,
  );
  return segments(shown).some((x) => v1.includes(x));
}

const isBook = (id: string) => BOOKS.some(([re]) => re.test(id));

/**
 * U2.8c (D-86): the line under a v1 pediatric dose. The record (the V-drug rows, the Corrections table) says each
 * pediatric dose was cross-checked against the textbooks, and a corrected one was rewritten from the label or
 * guideline its correction names. A corrected line often also keeps or restates a v1 dose (pediatricLineIsMixed, or
 * "the 0.2–0.3 mg/kg used in younger children is off-label") or names a book inside the line (meperidine, "(M&M)"),
 * so no pediatric line claims one sole source: it always says "Checked against:". A corrected line names the
 * correcting label or guideline first (where the correction says "label", its labels), then the textbook chapters
 * among the check's dose sources; an uncorrected line names the textbook chapters among the check's sources. Papers
 * and other guidelines or labels are left out on purpose: the record ties some of them to adult doses only
 * (meperidine's Kranke 2002 to shivering, scopolamine's PONV consensus to the adult patch), so a line may name fewer
 * sources than were checked (Epinephrine's Cardona 2020 is tied to the pediatric IM dose and is not named), never one
 * that was not. Lead's fixes after the U2.8c reviews (19 Dec 2026). S-150, S-155: where the pediatric dose has sources of
 * its own on record (fieldSources), the line names those.
 */
export function pediatricCiteLine(
  check:
    | Pick<DrugCheck, "name" | "sources" | "doseSources" | "fieldSources" | "corrections">
    | undefined,
): string | null {
  if (!check) return null;
  const own = check.fieldSources?.pediatricDose;
  if (own) return `Checked against: ${citeNames(own)}`;
  const corrected = check.corrections.pediatricDose;
  const named = corrected
    ? (check.doseSources ?? []).filter((id) => !isBookOrPaper(id))
    : [];
  const labels = named.filter((id) => id.startsWith("label-"));
  const from =
    corrected && /\blabel\b/i.test(corrected) && labels.length ? labels : named;
  const books = (
    from.length ? (check.doseSources ?? []) : check.sources
  ).filter(isBook);
  const names = [...from, ...books];
  return names.length ? `Checked against: ${citeNames(names)}` : null;
}
