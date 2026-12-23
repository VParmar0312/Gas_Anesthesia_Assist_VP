/**
 * D-24: the match card (ADR-001 §3.6). After the fill script reads every field back, Gas compares what the page holds
 * with what it intended and sorts each field into one of three groups:
 *   match: the page holds exactly the intended value;
 *   set:   Gas had no value the form accepts (required and blank, an option the page does not offer or lists more than
 *          once, or the field was not found); the resident sets it on ACGME's page;
 *   check: the page holds something other than what Gas intended (including a value in a field Gas left empty).
 * A field in "set" that the resident then fills on ACGME's page counts as a match on the next read-back.
 * The resident can submit only when nothing is in "set" or "check" (D-39).
 */
import { Intended } from "./fieldmap";
import { FillMessage } from "./fillScript";

export type MatchStatus = "match" | "set" | "check";
export type MatchRow = {
  id: string;
  label: string;
  status: MatchStatus;
  intended: string | string[] | null;
  onPage: string | string[] | null;
  why?: string;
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

const show = (v: string | string[] | null) =>
  v === null ? "blank" : Array.isArray(v) ? v.join(", ") : v;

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
    if (f.action === "fill") {
      const missing = filled.notOffered[f.id];
      // Before the match: a page that puts one of the same names back by itself is not the resident's pick.
      if (filled.twice?.includes(f.id))
        rows.push({
          ...base,
          status: "set",
          why: `Listed more than once on the form: ${show(f.value)}. Pick the right one on ACGME's page.`,
        });
      else if (same(f.value, onPage)) rows.push({ ...base, status: "match" });
      else if (missing?.length && onPage === null)
        rows.push({
          ...base,
          status: "set",
          why: `Not offered on the form: ${missing.join(", ")}`,
        });
      else
        rows.push({
          ...base,
          status: "check",
          why: missing?.length
            ? `Not offered on the form: ${missing.join(", ")} · page: ${show(onPage)}`
            : `Gas: ${show(f.value)} · page: ${show(onPage)}`,
        });
    } else if (f.action === "resident") {
      if (onPage === null)
        rows.push({
          ...base,
          status: "set",
          why: f.unlisted.length
            ? `Not an option on the form: ${f.unlisted.join(", ")}`
            : "No value in Gas",
        });
      // The resident set it on ACGME's page, which is what "to set" asks for.
      else
        rows.push({
          ...base,
          status: "match",
          why: `Set on ACGME's page: ${show(onPage)}`,
        });
    } else if (onPage !== null) {
      rows.push({
        ...base,
        status: "check",
        why: `Gas left it blank · page: ${show(onPage)}`,
      });
    }
  }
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
