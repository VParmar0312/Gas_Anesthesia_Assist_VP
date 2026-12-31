/**
 * D-24: the match card (ADR-001 §3.6). After the fill script reads every field back, Gas compares what the page holds
 * with what it intended and sorts each field into one of three groups:
 *   match: the page holds exactly the intended value;
 *   set:   Gas had no value the form accepts (required and blank, an option the page does not offer or lists more than
 *          once, or the field was not found), or ACGME's form needs a field Gas does not fill (S-494); the resident sets it
 *          on ACGME's page;
 *   check: the page holds something other than what Gas intended (including a value in a field Gas left empty).
 * A field in "set" that the resident then fills on ACGME's page counts as a match on the next read-back. S-329: so does an
 * airway, line or monitor word the form lacks once the resident has ticked a box there for it, and only their own tick.
 * The resident can submit only when nothing is in "set" or "check" (D-39).
 */
import { wordFieldOf } from "./caseWords";
import { Intended } from "./fieldmap";
import { FillMessage } from "./fillScript";
import { type Offer, spellingOffer } from "./spelling";

export type MatchStatus = "match" | "set" | "check";
export type MatchRow = {
  id: string;
  label: string;
  status: MatchStatus;
  intended: string | string[] | null;
  onPage: string | string[] | null;
  why?: string;
  /** S-360: ACGME's word the resident chose for one of Gas's that the form lacks. A site or attending matches only once it is taken. */
  offer?: Offer;
  /** What to do about such a word while there is nothing to take. */
  next?: string;
  /**
   * A match that Gas did not make, so the card always shows it: a box the resident ticked for a word the form lacks (S-329),
   * or a value of the page's own in a field that is switched off there (S-658).
   */
  by?: "resident" | "page";
};
export type MatchCard = {
  /** In-memory snapshot, including optional fields omitted from the visible rows. */
  reviewed: Intended[];
  mapVersion: number;
  rows: MatchRow[];
  matched: number;
  toSet: number;
  toCheck: number;
  /** "All 12 match", or "10 match · 1 to set · 1 to check". */
  summary: string;
  ready: boolean;
};

const asList = (v: string | string[] | null | undefined) =>
  v === null || v === undefined ? [] : Array.isArray(v) ? v : [v];
const same = (a: string | string[] | null, b: string | string[] | null) => {
  const x = [...asList(a)].sort();
  const y = [...asList(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

// A resident can edit a case with its filing screen still mounted. Comparing
// only a field count or a short hash could authorize a different case.
export function cardMatches(
  card: MatchCard,
  intended: Intended[],
  version: number,
): boolean {
  return (
    card.mapVersion === version &&
    card.reviewed.length === intended.length &&
    card.reviewed.every((before, index) => {
      const now = intended[index];
      return (
        now.id === before.id &&
        now.label === before.label &&
        now.action === before.action &&
        now.type === before.type &&
        same(now.value, before.value)
      );
    })
  );
}

/**
 * S-529: Gas reads the page by itself after a pick or a tick there. S-523: an airway, line or monitor word is changed or
 * taken off on the card itself, a site or attending where the case is edited. `unasked`: the page holds a value for the word
 * that the resident was not seen to choose.
 */
const nextFor = (f: Intended, unasked: boolean) =>
  wordFieldOf(f.id)
    ? `Tick ACGME's word for it on ACGME's page.${unasked ? " If it is already ticked there, untick it and tick it again." : ""} If that does not settle it, tap Change in Gas to change this word or take it off the case.`
    : `Pick ACGME's word for it on ACGME's page.${unasked ? " If the one there now is right, pick another one and then this one again." : ""} If that does not settle it, tap Edit this case and write it as ACGME does.`;

/** S-329: the boxes the resident ticked for a word the form lacks. `onPage` has no tick of anyone else's (`answered`). */
function tickedFor(f: Intended, onPage: MatchRow["onPage"], missing: string[]): string[] {
  const offered = asList(f.value).filter((w) => !missing.includes(w));
  const there = asList(onPage);
  return offered.every((w) => there.includes(w)) ? there.filter((w) => !offered.includes(w)) : [];
}

/**
 * S-483: a value in a field only the resident can answer that Gas did not see them choose. For boxes and buttons it still
 * stands there; a list was cleared, unless Gas read the page by itself. S-658: one that is switched off is left as it is.
 */
const unseenBy = (f: Intended, v?: string | string[], off = false) =>
  v === undefined
    ? ""
    : off
      ? `. ACGME's page has ${show(v)} and does not let you change it. If that is right, tap Edit this case and enter it there.`
      : `. ACGME's page had ${show(v)}, and Gas did not see you choose it. ${
        f.type === "checkbox"
          ? "If that is right, untick it and tick it again."
          : f.type === "radio"
            ? "If that is right, tap it there once."
            : "Pick the right one there. If it is there already, pick another one first."
      }`;

/** S-698: ACGME's page has the field switched off, so the form would be sent without its value. */
const shutOff = (f: Intended, onPage: MatchRow["onPage"]) =>
  onPage !== null && f.value !== null && !same(f.value, onPage)
    ? {
        why: `Gas: ${show(f.value)} · page: ${show(onPage)}. ACGME's page does not let this be changed.`,
        next: "If ACGME's page is right, change it in Gas too. If another field there has to be set first, set it, then tap Read the page again.",
      }
    : {
        why: `ACGME's page has this switched off, so ACGME would not get ${show(f.value ?? onPage)}.`,
        next: "If another field there has to be set first, set it, then tap Read the page again.",
      };

/** S-762: the form would be sent without this value. Gas cannot mend that, so it says the resident's own way. */
const leftBehind = (onPage: MatchRow["onPage"]) => ({
  why: `ACGME's form does not send this field, so ACGME would not get ${asList(onPage).length > 1 ? "all of " : ""}${show(onPage)}.`,
  next: "Gas does not press Submit without it. Tap Submit on ACGME's page yourself, then open your case list there: Gas looks for the case on it. Check that the entry has this field.",
});

const show = (v: string | string[] | null) =>
  v === null ? "blank" : Array.isArray(v) ? v.join(", ") : v;

/** S-496: what the resident set on ACGME's page in the fields Gas had no value for, by field id. Never the page's own value. */
export const setThere = (card: MatchCard): Record<string, string | string[]> =>
  Object.fromEntries(
    card.rows.flatMap((r) => (r.status === "match" && r.intended === null && r.onPage !== null && r.by !== "page" ? [[r.id, r.onPage]] : [])),
  );

/** S-529: what a screen reader says when Gas has read the page by itself. */
export function cardSaid(card: MatchCard): string {
  const offered = card.rows.filter((r) => r.offer).map((r) => r.label);
  return `Gas read ACGME's page. ${card.summary}.${offered.length ? ` You can use ACGME's spelling for ${offered.join(", ")}.` : ""}`;
}

export function matchCard(
  intended: Intended[],
  filled: Extract<FillMessage, { type: "filled" }>,
): MatchCard {
  const rows: MatchRow[] = [];
  for (const f of intended) {
    const onPage = filled.readBack[f.id] ?? null;
    const base = { id: f.id, label: f.label, intended: f.value, onPage };
    if (filled.notFound.includes(f.id)) {
      // Optional fields Gas leaves blank do not need the resident when the page does not show them.
      if (f.action !== "empty")
        rows.push({ ...base, status: "set", why: "Not found on the page" });
      continue;
    }
    if (filled.shut?.includes(f.id)) {
      rows.push({ ...base, status: "check", ...shutOff(f, onPage) });
      continue;
    }
    if (f.action === "fill") {
      const missing = filled.notOffered[f.id];
      const listed = filled.answered?.[f.id];
      const offer = listed && spellingOffer(f, filled, listed);
      const way = offer ? { offer } : { next: nextFor(f, !listed && onPage !== null) };
      const ticked = missing?.length && listed && wordFieldOf(f.id) ? tickedFor(f, onPage, missing) : [];
      // Before the match: a page that puts one of the same names back by itself is not the resident's pick.
      if (filled.twice?.includes(f.id)) {
        const open = asList(f.value).filter((w) => !asList(onPage).includes(w) && !missing?.includes(w));
        rows.push({
          ...base,
          status: "set",
          why: `Listed more than once on the form: ${show(open.length ? open : f.value)}. Pick the right one on ACGME's page.`,
        });
      }
      else if (same(f.value, onPage)) rows.push({ ...base, status: "match" });
      else if (ticked.length)
        rows.push({
          ...base,
          status: "match",
          by: "resident",
          why: `Not offered on the form: ${missing.join(", ")}. You ticked ${ticked.join(", ")} there instead.`,
          ...(offer ? { offer } : {}),
        });
      else if (missing?.length && onPage === null)
        rows.push({
          ...base,
          status: "set",
          why: `Not offered on the form: ${missing.join(", ")}`,
          ...way,
        });
      else
        rows.push({
          ...base,
          status: "check",
          why: missing?.length
            ? `Not offered on the form: ${missing.join(", ")} · page: ${show(onPage)}`
            : `Gas: ${show(f.value)} · page: ${show(onPage)}`,
          ...(missing?.length ? way : {}),
        });
    } else if (f.action === "resident" || filled.theirs?.includes(f.id)) {
      if (onPage === null)
        rows.push({
          ...base,
          status: "set",
          why: `${
            f.unlisted.length
              ? `Not an option on the form: ${f.unlisted.join(", ")}`
              : f.action === "resident"
                ? "No value in Gas"
                : "ACGME's page needs this, and Gas has no value for it"
          }${unseenBy(f, filled.unseen?.[f.id], filled.off?.includes(f.id))}`,
        });
      // The resident set it on ACGME's page, which is what "to set" asks for.
      else
        rows.push({
          ...base,
          status: "match",
          why: `Set on ACGME's page: ${show(onPage)}`,
        });
    } else if (onPage !== null && filled.off?.includes(f.id)) {
      rows.push({ ...base, status: "match", by: "page", why: `Gas left it blank. ACGME's page has ${show(onPage)} and does not let you change it.` });
    } else if (onPage !== null) {
      rows.push({
        ...base,
        status: "check",
        why: `Gas left it blank · page: ${show(onPage)}`,
      });
    }
  }
  // S-494: what ACGME's form would refuse. A field Gas does not know is the resident's to set there.
  for (const label of filled.refused ?? []) {
    const row = rows.find((r) => r.label === label);
    if (!row)
      rows.push({
        id: `page:${label}`,
        label,
        status: "set",
        intended: null,
        onPage: null,
        why: "ACGME's page needs this, and Gas does not fill it in.",
      });
    else if (row.status === "match") {
      row.status = "check";
      row.why = `ACGME's page does not take ${show(row.onPage)}`;
    }
  }
  // S-762: last, as nothing the resident sets there settles it.
  for (const row of rows)
    if (row.status === "match" && filled.unsent?.includes(row.id))
      Object.assign(row, { status: "check", by: undefined, offer: undefined, ...leftBehind(row.onPage) });
  const count = (s: MatchStatus) => rows.filter((r) => r.status === s).length;
  const matched = count("match");
  const toSet = count("set");
  const toCheck = count("check");
  const parts = [`${matched} match`];
  if (toSet) parts.push(`${toSet} to set`);
  if (toCheck) parts.push(`${toCheck} to check`);
  return {
    reviewed: intended.map((f) => ({
      ...f,
      value: Array.isArray(f.value) ? [...f.value] : f.value,
      unlisted: [...f.unlisted],
    })),
    mapVersion: filled.mapVersion,
    rows,
    matched,
    toSet,
    toCheck,
    summary: toSet || toCheck ? parts.join(" · ") : `All ${matched} match`,
    ready: toSet === 0 && toCheck === 0 && matched > 0,
  };
}
