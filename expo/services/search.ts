import type { Entry } from "../content/catalog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { listDate } from "../content/acgme/caseDate";
import { searchAliases } from "../content/searchAliases";
import { dayTitle, monthTitle } from "../utils/dayTitle";
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/**
 * True when a and b are at most one edit apart: one letter inserted, deleted or changed, or two adjacent letters
 * swapped (optimal string alignment, the Damerau rule; S-087), so "porpofol" finds propofol.
 */
export function near(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1);
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}
/** S-396: a one-edit slip in a word of four letters or more. A number is never a slip for another: "2025" is not 2026. */
const slip = (typed: string, word: string) =>
  typed.length >= 4 && near(typed, word) && typed.replace(/\D/g, "") === word.replace(/\D/g, "");
/** S-396: the word starts with what was typed, and a typed number is all of the word's number: "2" is not 20 or 2025. */
const starts = (word: string, typed: string) =>
  word.startsWith(typed) && !/^\d\d/.test(typed.slice(-1) + word.slice(typed.length));
/**
 * How well a query matches one record: title, alternative names and all searchable text. 0 means no match.
 * B34: a query of one to three letters matches only at the start of a word, so "RSI" does not find "conversion".
 * B33: one edit from the whole title ("fentanil") beats a longer title that contains the query (Alfentanil).
 */
function score(q: string, title: string, aliases: string[], text: string) {
  if (!q) return 1;
  // Every query word must start, or be one edit from, some word of the field.
  const fuzzy = (field: string) =>
    q
      .split(" ")
      .every((token) =>
        field
          .split(" ")
          .some((word) => starts(word, token) || slip(token, word)),
      );
  // A number at either end of the query is a whole number of the field, as a short word is the start of a word.
  const lead = /^([a-z]{1,3}$|\d)/.test(q) ? " " : "";
  const phrase = q + (/\d$/.test(q) ? " " : "");
  const inside = (field: string) => ` ${field} `.includes(lead + phrase);
  // A typo that matches the title outranks one that only matches the summary or aliases (B-30a).
  return title === q || aliases.includes(q)
    ? 100
    : `${title} `.startsWith(phrase)
      ? 80
      : slip(q, title)
        ? 75
        : inside(title)
          ? 70
          : inside(text)
            ? 60
            : fuzzy(title)
              ? 40
              : fuzzy(text)
                ? 30
                : 0;
}
/** S-087: extra words per catalog id (content/searchAliases.ts, each with its source), merged at search time. */
const extraAliases = new Map<string, string[]>();
for (const row of searchAliases)
  for (const id of row.ids)
    extraAliases.set(id, [...(extraAliases.get(id) ?? []), row.alias]);

/** Every alias of a page, its own and the extra ones, as the search compares them. */
const aliasesOf = (e: Entry) => [...e.aliases, ...(extraAliases.get(e.id) ?? [])].map(normalize);

/** S-217: the drugs that have exactly this query as an alias, the catalog's class words ("opioid") included. */
export function drugsWithAlias(entries: Entry[], query: string): Entry[] {
  const q = normalize(query);
  return q ? entries.filter((e) => e.kind === "drug" && aliasesOf(e).includes(q)) : [];
}

/** S-217: the ids content/searchAliases.ts lists for exactly this query: brands and short names, no class words. */
export function shortNameIds(query: string): string[] {
  const q = normalize(query);
  return searchAliases.filter((row) => normalize(row.alias) === q).flatMap((row) => row.ids);
}

/**
 * S-087: among equal scores for a typed query, a crisis comes first, then a drug, then a tool, then
 * everything else. An empty query (the Library browse list) keeps plain title order.
 */
const KIND_RANK: Record<string, number> = { crisis: 0, drug: 1, tool: 2 };
const kindRank = (kind: string) => KIND_RANK[kind] ?? 3;

/** `notes` (B-31): the resident's own note text by entry id, searched with the summary. */
export function searchEntries(
  entries: Entry[],
  query: string,
  kind = "all",
  notes: Record<string, string> = {},
) {
  const q = normalize(query);
  return entries
    .filter((e) => kind === "all" || e.kind === kind)
    .map((e) => {
      const aliases = aliasesOf(e);
      return {
        e,
        score: score(
          q,
          normalize(e.title),
          aliases,
          normalize(
            `${e.title} ${e.summary} ${aliases.join(" ")} ${notes[e.id] ?? ""}`,
          ),
        ),
      };
    })
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (q ? kindRank(a.e.kind) - kindRank(b.e.kind) : 0) ||
        a.e.title.localeCompare(b.e.title),
    )
    .map((x) => x.e);
}

/** The words of a case the resident can search by (B-30): everything they typed or picked, all de-identified (D-07). */
export function caseWords(c: AcgmeCase): string {
  return [
    c.procedure,
    c.caseId,
    c.date,
    c.site,
    c.attending,
    c.ageBand,
    c.note,
    ...(c.tags ?? []),
    ...(c.complications ?? []),
    ...(c.kind === "pain"
      ? [c.pain]
      : [
          c.category,
          c.asa ? `ASA ${c.asa}${c.emergency ? "E" : ""}` : "",
          c.emergency ? "emergency" : "",
          ...c.anesthesia,
          ...c.airwayTechniques,
          ...c.vascularAccess,
          ...c.monitoring,
          c.difficultAirway === "None"
            ? ""
            : `${c.difficultAirway} difficult airway`,
        ]),
  ]
    .filter(Boolean)
    .join(" ");
}

const MONTH =
  "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY_TYPED = new RegExp(`\\b(?:(sun|mon|tue|wed|thu|fri|sat) )?(\\d{1,2}) ${MONTH}\\b(?: (\\d{4})\\b)?`);
const MONTH_TYPED = new RegExp(`\\b${MONTH} (\\d{4})\\b`);
/** "2026-03", and each key on the way from there to "2026-03-12". */
const ISO_TYPED = /\b(20[1-9]\d)[-/](0\d?|1[0-2]?|[2-9])(?:[-/](\d{0,2}))?(?!\d)/;
/** Not the year of a longer number ("2026 03"): taking it out would leave an 03 that any day or month matches. */
const YEAR_TYPED = /\b20[1-9]\d\b(?!\W\d)/;
const ASA_TYPED = /\basa ?([1-6])(e?)\b/i;

/**
 * S-310: the day or month in a case search, and the words left without it. A full date (2026-12-19, 12/19/2026) or a day
 * as the app writes it ("Sat 19 Dec", "19 Dec 2026") matches only that day, in any year when none is typed; "Dec 2026"
 * matches that month, and so does "2026-03". S-396: a month may be written in full, and a year alone matches the cases
 * of that year.
 */
function typedDate(query: string): { on?: (date: string) => boolean; words: string } {
  const q = query.toLowerCase().replace(/\s+/g, " ");
  const without = (found: string) => q.replace(found, " ");
  const full = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b/.exec(q);
  const date = listDate(full?.[0]);
  if (full && date) return { on: (d) => d === date, words: without(full[0]) };
  const day = DAY_TYPED.exec(q);
  if (day) {
    const [found, weekday, n, month, year] = day;
    const shown = `${Number(n)} ${month.slice(0, 3)}`;
    const on = (d: string) => {
      const [w, ...rest] = dayTitle(d).toLowerCase().split(" ");
      return rest.join(" ") === shown && (!weekday || w === weekday) && (!year || d.startsWith(year));
    };
    return { on, words: without(found) };
  }
  const month = MONTH_TYPED.exec(q);
  if (month) {
    const shown = `${month[1].slice(0, 3)} ${month[2]}`;
    return { on: (d) => monthTitle(d.slice(0, 7)).toLowerCase() === shown, words: without(month[0]) };
  }
  const iso = ISO_TYPED.exec(q);
  if (iso) {
    const [found, y, m, day = ""] = iso;
    const typed = (part: string, n: string) => part.startsWith(n) || part === n.padStart(2, "0");
    const on = (d: string) => d.startsWith(y) && typed(d.slice(5, 7), m) && typed(d.slice(8), day);
    return { on, words: without(found) };
  }
  const year = YEAR_TYPED.exec(q);
  if (year) return { on: (d) => d.startsWith(year[0]), words: without(year[0]) };
  return { words: query };
}

/** S-396: "asa 2" in a case search is the class the case was given ("asa 2e" the emergency ones), not a loose 2. */
function typedAsa(query: string): { given?: (c: AcgmeCase) => boolean; words: string } {
  const typed = ASA_TYPED.exec(query);
  if (!typed) return { words: query };
  const [found, n, e] = typed;
  return {
    given: (c) => c.kind !== "pain" && c.asa === Number(n) && (!e || c.emergency),
    words: query.replace(found, " "),
  };
}

/**
 * B-30: the resident's own cases that match a query, best first, newest first among equals. `title` is what the case
 * is called on screen (its procedure, or its summary when no procedure was typed); `more` adds text kept beside the
 * ACGME draft (a prepared case's notes and plan). Nothing leaves the device: this runs over the local stores.
 */
export function searchCases<T>(
  items: T[],
  query: string,
  read: (item: T) => { c: AcgmeCase; title: string; more?: string },
): T[] {
  if (!normalize(query)) return [];
  const { on, words: undated } = typedDate(query);
  const { given, words } = typedAsa(undated);
  const q = normalize(words);
  return items
    .filter((item) => (!on || on(read(item).c.date)) && (!given || given(read(item).c)))
    .map((item) => {
      const { c, title, more } = read(item);
      return {
        item,
        date: c.date,
        score: score(
          q,
          normalize(title),
          [normalize(c.caseId)],
          normalize(`${title} ${caseWords(c)} ${more ?? ""}`),
        ),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date))
    .map((x) => x.item);
}
