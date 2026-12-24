import type { Entry } from "../content/catalog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { listDate } from "../content/acgme/caseDate";
import { academicYear } from "../content/acgme/pace";
import { searchAliases } from "../content/searchAliases";
import { dayTitle } from "../utils/dayTitle";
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

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** S-678: a month in full or cut short, as it is typed: "december", "decem", "dec". "Dr. June" is a name. */
const MONTH = `(?<!\\bdr\\.? ?)(?<month>${MONTHS.flatMap((m) => Array.from({ length: m.length - 2 }, (_, i) => m.slice(0, m.length - i))).join("|")})`;
/** "OR 12", "room 20": the number is the room's, not a day or the start of a year. */
const NOT_ROOM = "(?<!\\b(?:or|room) )";
const DAY = `${NOT_ROOM}(?<day>0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?`;
const WEEKDAY = "(?:(?<weekday>sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs|ur)?(?:day)?[ ,.-]+)?";
/** A year at the end, whole or on the way there ("202"). */
const THEN_YEAR = "(?:[ ,.-]+(?<year>20\\d{0,2}))?(?!\\d)";
const DAY_MONTH = new RegExp(`\\b${WEEKDAY}${DAY}[ ,.-]+${MONTH}\\b${THEN_YEAR}`);
const MONTH_DAY = new RegExp(`\\b${WEEKDAY}${MONTH}[ ,.-]+${DAY}\\b${THEN_YEAR}`);
const MONTH_ALONE = new RegExp(`\\b${MONTH}\\b${THEN_YEAR}`);
/** "2026-03", and each key on the way from there to "2026-03-12". */
const ISO_TYPED = /\b(20[1-9]\d)[-/](0\d?|1[0-2]?|[2-9])(?:[-/](\d{0,2}))?(?!\d)/;
/** "2025-2026", "2025-26" and the keys on the way there. */
const TWO_YEARS = /\b(20[1-9]\d) ?[-–/] ?(\d{2,4})\b/;
/** Not the year of a longer number ("2026 03"): taking it out would leave an 03 that any day or month matches. */
const YEAR_TYPED = new RegExp(`\\b20[1-9]\\d\\b(?!\\W\\d)|${NOT_ROOM}\\b20[1-9]?$`);
const ASA_TYPED = /\basa[ -]?(?:class |ps )?([1-6]|vi|iv|v|i{1,3})(e?)\b/i;

/** `rest`: the search without the date. `sure`: only a date; a month alone or half a year may also be a word or a number. */
type TypedDate = { on: (date: string) => boolean; found: string; rest: string; sure: boolean };

/**
 * S-310: the day, month or year in a case search. A full date (2026-12-19, 12/19/2026) or a day ("Sat 19 Dec", "Dec 19",
 * "December 19, 2026") matches only that day, in any year when none is typed; "Dec 2026" and "2026-03" match that month,
 * "december" that month of any year, "2025" that year. S-678: "2025-2026" is the academic year ACGME counts, 1 July to
 * 30 June, and a year half typed ("202") matches the years it can still become.
 */
function typedDate(q: string): TypedDate | undefined {
  const read = (m: RegExpExecArray, on: TypedDate["on"], sure = true): TypedDate => ({
    on, found: m[0], rest: `${q.slice(0, m.index)} ${q.slice(m.index + m[0].length)}`, sure,
  });
  const full = /\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b/.exec(q);
  const date = listDate(full?.[0]);
  if (full && date) return read(full, (d) => d === date);
  const word = DAY_MONTH.exec(q) ?? MONTH_DAY.exec(q) ?? MONTH_ALONE.exec(q);
  if (word?.groups) {
    const { weekday, day, month, year } = word.groups;
    const mm = String(MONTHS.findIndex((m) => m.startsWith(month)) + 1).padStart(2, "0");
    const on = (d: string) =>
      d.slice(5, 7) === mm &&
      (!day || Number(d.slice(8)) === Number(day)) &&
      (!year || d.startsWith(year)) &&
      (!weekday || dayTitle(d).toLowerCase().startsWith(weekday));
    return read(word, on, !!(day || year));
  }
  const iso = ISO_TYPED.exec(q);
  if (iso) {
    const [, y, m, day = ""] = iso;
    const typed = (part: string, n: string) => part.startsWith(n) || part === n.padStart(2, "0");
    return read(iso, (d) => d.startsWith(y) && typed(d.slice(5, 7), m) && typed(d.slice(8), day));
  }
  const years = TWO_YEARS.exec(q);
  const next = years ? String(Number(years[1]) + 1) : "";
  if (years && (next.startsWith(years[2]) || next.slice(2) === years[2])) {
    const { start, end } = academicYear(`${next}-01-01`);
    return read(years, (d) => d >= start && d <= end);
  }
  const year = YEAR_TYPED.exec(q);
  return year ? read(year, (d) => d.startsWith(year[0]), year[0].length === 4) : undefined;
}

/** S-396, S-678: the ASA class a text names: "asa 2", "ASA III", "asa 2e". */
function asaIn(text: string): { asa: number; e: boolean; found: string } | undefined {
  const typed = ASA_TYPED.exec(text);
  if (!typed) return undefined;
  const roman = ["i", "ii", "iii", "iv", "v", "vi"].indexOf(typed[1].toLowerCase()) + 1;
  return { asa: roman || Number(typed[1]), e: !!typed[2], found: typed[0] };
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
  const typed = query.toLowerCase().replace(/\s+/g, " ").trim();
  // The class first: "asa 2 dec" is a class and a month, not the 2nd of December.
  const asa = asaIn(typed);
  const rest = asa ? typed.replace(asa.found, " ").trim() : typed;
  const date = typedDate(rest);
  return items
    .map((item) => {
      const { c, title, more } = read(item);
      const own = normalize(`${title} ${caseWords({ ...c, date: "" })} ${more ?? ""}`);
      const match = (words: string, text: string) =>
        score(normalize(words), normalize(title), [normalize(c.caseId)], text);
      const dated = `${own} ${normalize(c.date)}`;
      // The class the case was given, or one its own words name; the given ones come first.
      const isClass = (x?: { asa: number; e: boolean }) => !asa || (x?.asa === asa.asa && (!asa.e || x.e));
      const given = isClass(c.kind !== "pain" && c.asa ? { asa: c.asa, e: c.emergency } : undefined);
      // S-678: typed as a date, it finds the cases of that date, and those whose own words hold it: a note with "2025",
      // an operation that starts with "dec". What is surely a date lists its cases first; what may be a word lists the
      // cases that hold the search as typed first.
      const onDate = !date ? match(rest, dated) : date.on(c.date) ? match(date.rest, dated) : 0;
      const inWords = date && ` ${own}`.includes(` ${normalize(date.found)}`) ? match(rest, own) : 0;
      const found = Math.max(onDate && date?.sure ? onDate + 100 : onDate, inWords >= 60 && !date?.sure ? inWords + 100 : inWords);
      return { item, date: c.date, score: found && (given ? found + 200 : isClass(asaIn(own)) ? found : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date))
    .map((x) => x.item);
}
