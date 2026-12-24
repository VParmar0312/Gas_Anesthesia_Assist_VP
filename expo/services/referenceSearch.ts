/**
 * S-407: the search of the older Drug reference (app/appstore/references.tsx). v1's own match (the words typed, in a
 * drug's name, category, notes or mechanism) stays; brand and short names (content/drugs.ts, content/searchAliases.ts,
 * content/anticoagulation.ts) and a one-letter slip find a drug too, as in the Library search (services/search.ts).
 */
import { antithrombotics } from "../content/anticoagulation";
import type { AnticoagulantRow } from "../content/anticoagulants";
import { agentKey, slug, v1AnticoagRowsFor } from "../content/appstore/library";
import type { Drug } from "../content/appstore/types";
import { drugReferences } from "../content/drugs";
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
 * S-430: a brand whose drug has no card of its own, by its generic name: Robinul is glycopyrrolate (Drugs@FDA, NDA
 * 017558, read 24 Dec 2026), which neostigmine's card names. The screen says which name was searched.
 */
const UNLISTED_BRANDS = [{ brand: "Robinul", generic: "glycopyrrolate" }];
export const unlistedBrand = (query: string) => {
  const q = query.toLowerCase().trim();
  return UNLISTED_BRANDS.find((b) => isName(q, [b.brand.toLowerCase()]));
};

/** The drugs a search finds: those it names first, then those whose name starts so, then the rest, each in table order. */
export function searchReferenceDrugs(drugs: Drug[], query: string): Drug[] {
  const q = unlistedBrand(query)?.generic ?? query.toLowerCase().trim();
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
