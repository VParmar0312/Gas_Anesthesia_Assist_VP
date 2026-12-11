import type { Entry } from "../content/catalog";
import type { AcgmeCase } from "../content/acgme/caseModel";
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0,
    j = 0,
    edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
/** How well a query matches one record: title, alternative names and all searchable text. 0 means no match. */
function score(q: string, title: string, aliases: string[], text: string) {
  if (!q) return 1;
  // Every query word must start, or be one edit from, some word of the field.
  const fuzzy = (field: string) =>
    q
      .split(" ")
      .every((token) =>
        field
          .split(" ")
          .some(
            (word) =>
              word.startsWith(token) ||
              (token.length >= 4 && near(token, word)),
          ),
      );
  // A typo that matches the title outranks one that only matches the summary or aliases (B-30a).
  return title === q || aliases.includes(q)
    ? 100
    : title.startsWith(q)
      ? 80
      : title.includes(q)
        ? 70
        : text.includes(q)
          ? 60
          : fuzzy(title)
            ? 40
            : fuzzy(text)
              ? 30
              : 0;
}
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
    .map((e) => ({
      e,
      score: score(
        q,
        normalize(e.title),
        e.aliases.map(normalize),
        normalize(
          `${e.title} ${e.summary} ${e.aliases.join(" ")} ${notes[e.id] ?? ""}`,
        ),
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.e.title.localeCompare(b.e.title))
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
          `ASA ${c.asa}${c.emergency ? "E" : ""}`,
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
  const q = normalize(query);
  if (!q) return [];
  return items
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
