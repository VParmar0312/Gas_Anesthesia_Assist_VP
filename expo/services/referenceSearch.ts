/**
 * S-407: the search of the older Drug reference (app/appstore/references.tsx). v1's own match (the words typed, in a
 * drug's name, category, notes or mechanism) stays; brand and short names (content/drugs.ts, content/searchAliases.ts,
 * content/anticoagulation.ts) and a one-letter slip find a drug too, as in the Library search (services/search.ts).
 */
import { antithrombotics } from "../content/anticoagulation";
import type { AnticoagulantRow } from "../content/anticoagulants";
import { agentKey, slug, v1AnticoagRowsFor } from "../content/appstore/library";
import type { Drug } from "../content/appstore/types";
import { allDrugs } from "../content/appstore/drugs.v1";
import { drugReferences, type DrugReference } from "../content/drugs";
import { searchAliases } from "../content/searchAliases";
import { near } from "./search";

/** The words of a name and the whole of it, in lower case. */
const wordsOf = (name: string) => [name.toLowerCase(), ...name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)];

/** This name exactly, or from four letters on one edit away from it (the Library's rule). */
const isName = (q: string, names: string[]) =>
  names.some((n) => n === q || (q.length >= 4 && near(q, n)));

const startsName = (q: string, names: string[]) => names.some((n) => n.startsWith(q));

function drugNames(d: Drug): string[] {
  const refs = drugReferences.filter((r) => agentKey(r.name) === agentKey(d.name));
  const ids = [`rx-${slug(d.name)}`, ...refs.map((r) => `drug-${r.id}`)];
  return [
    d.name,
    ...refs.flatMap((r) => r.aliases),
    ...searchAliases.filter((row) => row.ids.some((id) => ids.includes(id))).map((row) => row.alias),
  ].flatMap(wordsOf);
}

/**
 * S-430, S-679: a drug with a library page and no card here (glycopyrrolate, aprepitant), by its name, its brand or the
 * start of either. The screen lists that page first.
 */
const pageOnly = drugReferences.filter((r) => !allDrugs.some((d) => agentKey(d.name) === agentKey(r.name)));
export const drugPageFor = (query: string) => {
  const q = query.toLowerCase().trim();
  if (!q) return undefined;
  const names = (r: DrugReference) => [r.name, ...r.aliases].flatMap(wordsOf);
  return pageOnly.find((r) => isName(q, names(r))) ?? pageOnly.find((r) => q.length >= 3 && startsName(q, names(r)));
};

/** The drugs a search finds: those it names first, then those whose name starts so, then the rest, each in table order. */
export function searchReferenceDrugs(drugs: Drug[], query: string): Drug[] {
  // The cards that name such a drug stay under its page, by brand too: neostigmine's names glycopyrrolate.
  const q = (drugPageFor(query)?.name ?? query).toLowerCase().trim();
  if (!q) return drugs;
  const named: Drug[] = [];
  const starts: Drug[] = [];
  const rest: Drug[] = [];
  for (const d of drugs) {
    const names = drugNames(d);
    if (isName(q, names)) named.push(d);
    else if (startsName(q, names)) starts.push(d);
    else if ([d.name, d.category, d.notes, d.mechanism ?? ""].some((text) => text.toLowerCase().includes(q)))
      rest.push(d);
  }
  return [...named, ...starts, ...rest];
}

/** The rows of the anticoagulant table a search finds, in the table's order. */
export function searchReferenceAnticoagulants(rows: AnticoagulantRow[], query: string): AnticoagulantRow[] {
  const q = query.toLowerCase().trim();
  if (!q) return rows;
  const named = new Set(
    antithrombotics
      .filter((a) => {
        const names = [a.name, ...a.aliases.split(", ")].flatMap(wordsOf);
        return isName(q, names) || startsName(q, names);
      })
      .flatMap((a) => v1AnticoagRowsFor(a.name)),
  );
  return rows.filter((a) => a.name.toLowerCase().includes(q) || named.has(a));
}
