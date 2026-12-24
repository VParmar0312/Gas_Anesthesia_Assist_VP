/**
 * U4.4 (S-088): Library's facets over the one search engine (services/search.ts, S-087), which this file does not
 * change. Nerve blocks are topics in the catalog and a page type of their own (content/sectionState.ts), so the block
 * facet searches every kind and keeps the block pages; a drug class narrows the drug facet.
 */
import type { Entry } from "../content/catalog";
import { pageType } from "../content/sectionState";
import { calculatorRowFor } from "../content/toolGroups";
import { drugsWithAlias, searchEntries, shortNameIds } from "./search";
import { AX1, AX3 } from "../constants/theme";

/** The type chips under Library's search field, in order; "block" is the nerve-block facet. */
export const LIBRARY_KINDS = ["all", "procedure", "block", "drug", "lab", "topic", "tool", "crisis"];

/** The drug facet's "no class" choice. */
export const ALL_CLASSES = "All classes";

/** True when the entry sits in the facet (kind, and for drugs the class). */
export function inFacet(entry: Entry, kind: string, category: string = ALL_CLASSES): boolean {
  if (kind === "block") return pageType(entry) === "block";
  if (kind === "drug" && category !== ALL_CLASSES) return entry.summary === category;
  return true;
}

/** The facet's entries matching the query, best first (the ranking is searchEntries'). */
export function facetSearch(
  entries: Entry[],
  query: string,
  kind: string,
  category: string = ALL_CLASSES,
  notes: Record<string, string> = {},
): Entry[] {
  return searchEntries(entries, query, kind === "block" ? "all" : kind, notes)
    .filter((e) => inFacet(e, kind, category))
    .map((e) => calculatorRowFor(e, query));
}

/** The row at the top of Library's results: the best reference, else (no reference matches) the first of the resident's cases. */
export type TopRow<C> = { case: C; entry?: undefined } | { case?: undefined; entry: Entry };

/**
 * U4.4 (S-088): what the keyboard's Search key opens, the top row the list draws for this text. U4.4 fix (hierarchy):
 * the best reference leads the results and the resident's cases (under "Your cases") follow it, so a reference wins;
 * with no reference the first case; with neither, nothing.
 */
export function topRow<C>(cases: C[], entries: Entry[]): TopRow<C> | undefined {
  if (entries.length) return { entry: entries[0] };
  if (cases.length) return { case: cases[0] };
  return undefined;
}

/**
 * S-217: the drugs the Search key opens none of by itself: the query is exactly an alias of more than one drug, a short
 * name ("neo") or a class word of the catalog's own aliases ("opioid", "emergency"). Empty for any other query. This
 * decides the key alone; the layout goes by leadingDrugs.
 */
export function drugsSharing(entries: Entry[], query: string): Set<string> {
  const drugs = drugsWithAlias(entries, query);
  return new Set(drugs.length > 1 ? drugs.map((e) => e.id) : []);
}

/**
 * S-217: the drugs that lead the results together: the query is one short name of more than one drug ("neo" is
 * phenylephrine and neostigmine). A class word is not a short name, so "emergency" keeps one reference above the
 * resident's own emergency cases.
 */
export function leadingDrugs(query: string): Set<string> {
  const ids = shortNameIds(query);
  return new Set(ids.length > 1 ? ids : []);
}

/** S-570: "attending", "attending preferences", "Attending's prefs": every word begins one of these, small words aside. */
const PREFERENCE_WORDS = ["attendings", "attending's", "attending’s", "preferences", "prefers", "prefs"];
const BESIDE_THEM = new Set("my what dr doctor ask for setting settings switch".split(" "));

/** S-570: the search asks for the attendings' preferences, which are a page of Gas and no reference. */
export const asksForPreferences = (query: string): boolean => {
  const words = query.toLowerCase().trim().split(/\s+/).filter((w) => !BESIDE_THEM.has(w));
  return words.length > 0 && words.every((w) => w.length >= 4 && PREFERENCE_WORDS.some((p) => p.startsWith(w)));
};

/** U4.4 fix (hierarchy): how many of the resident's cases show before the rest are asked for (B-30). */
export const CASES_SHOWN = 2;

/** S-218: how many of the resident's cases each page adds once they are asked for (B-39; the Log tab's page too). */
export const CASES_PAGE = 30;

/** S-218: the last row of "Your cases": "Show all" only when one page holds them all. */
export function moreCasesTitle(shown: number, total: number): string {
  return total > CASES_PAGE ? `Show more cases (${shown} of ${total} shown)` : `Show all ${total} cases`;
}

/**
 * U4.4 fix (hierarchy): how Library's results are laid out while the field has text. The best reference comes first,
 * on its own; the resident's matching cases follow under "Your cases", CASES_SHOWN of them until the resident asks for
 * more, then a page at a time (S-218); then the other references on the page. With no case match the page's references
 * stay one list (`top`). S-217: the drugs of one short name (`leading`, leadingDrugs) stand together above the cases.
 */
export function resultLayout<C>(
  entries: Entry[],
  cases: C[],
  shown: number,
  casesShown = CASES_SHOWN,
  leading: Set<string> = new Set(),
): { top: Entry[]; cases: C[]; hiddenCases: number; more: Entry[] } {
  const page = entries.slice(0, shown);
  const rest = page.findIndex((e) => !leading.has(e.id));
  const split = cases.length && rest >= 0 ? Math.max(1, rest) : page.length;
  const visible = cases.slice(0, casesShown);
  return {
    top: page.slice(0, split),
    cases: visible,
    hiddenCases: cases.length - visible.length,
    more: page.slice(split),
  };
}

/**
 * U4.4 (lead decision, session 4): the text a Library list row shows under its title, the catalog summary whole, at
 * every text size: no preview, no cut and no line limit, as before U4.4. Every dose and every condition in a summary
 * stays on the row (D-86).
 */
export function rowSummary(entry: Pick<Entry, "summary">): string {
  return entry.summary;
}

/**
 * U4.4 fix 4 (hierarchy): below AX1 a Library list row's title takes three lines at most, so a long title does not
 * fill the screen; its summary is whole (rowSummary). A case row's title takes TITLE_LINES and its detail (date, label
 * and procedure, the resident's own case) SUMMARY_LINES.
 */
export const TITLE_LINES = 3;
export const SUMMARY_LINES = 2;

/**
 * U4.4 fix (large text): how many lines a list row's title may take (`max`: TITLE_LINES, or a case row's detail,
 * SUMMARY_LINES; a reference's summary takes no limit). Below AX1, `max`; at AX1 and up (font scale 1.786, as the cards' titles and facts wrap there) and on
 * a case row the resident has opened, no limit, so two long titles never end in the same few words and an opened row
 * reads to its end.
 */
export function resultLines(fontScale: number, open = false, max = TITLE_LINES): number | undefined {
  return open || fontScale >= AX1 ? undefined : max;
}

/**
 * U4.4 fix 4 (large text): from AX1 up a Library list row stacks: a small icon sits inline above the text and the
 * chevron goes, so the title and summary get the row's whole width and no word breaks in the middle.
 */
export function stackedRow(fontScale: number): boolean {
  return fontScale >= AX1;
}

/**
 * S-204: from AX1 (stackedRow) the Library root's four ways in are list rows. How many lines of detail a row shows: one
 * below AX3, none from AX3 up (font scale 2.643), so the four rows stay short and the Crisis row stays on the first
 * screen of an iPhone SE.
 */
export function wayDetailLines(fontScale: number): 0 | 1 {
  return fontScale >= AX3 ? 0 : 1;
}
