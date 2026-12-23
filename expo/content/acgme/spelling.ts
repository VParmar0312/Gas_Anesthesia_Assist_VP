/**
 * S-358: ACGME's spelling of a word Gas has, learned when the resident chose ACGME's word on its form. Pure rules; the
 * write is `takeSpelling` in services/workspaceLog.ts. Only pairs the resident tapped are kept, never the program's list.
 */
import type { AcgmeCase } from "./caseModel";
import type { Intended } from "./fieldmap";
import type { FillMessage } from "./fillScript";

/** Form field id to the case field it comes from. Never the case ID, a date or a field with fixed options (D-07). */
const FIELDS = {
  site: "site",
  attending: "attending",
  airwayTechnique: "airwayTechniques",
  vascularAccess: "vascularAccess",
  monitoring: "monitoring",
} as const;
export type SpellingField = keyof typeof FIELDS;
const isField = (id: unknown): id is SpellingField => typeof id === "string" && Object.hasOwn(FIELDS, id);

export type Pair = { field: SpellingField; gas: string; acgme: string };
/** `value`: what the case would hold. `pair` only when one word stands for one word; else it is for this case only. */
export type Offer = { field: SpellingField; value: string | string[]; pair?: Pair };

const word = (v: unknown): v is string => typeof v === "string" && !!v.trim();
const words = (v: unknown) => (Array.isArray(v) ? v : [v]).filter(word);

/** `listed`: every label the form has for this field, from the structure check. */
export function spellingOffer(
  f: Intended,
  filled: Extract<FillMessage, { type: "filled" }>,
  listed: readonly string[],
): Offer | null {
  if (!isField(f.id) || f.action !== "fill") return null;
  const read = filled.readBack[f.id];
  // The page is not trusted: a list for one name, or one name for a list, is not an answer.
  if (Array.isArray(read) !== Array.isArray(f.value)) return null;
  const mine = words(f.value);
  const onPage = words(read);
  const missing = mine.filter((w) => words(filled.notOffered[f.id]).includes(w));
  const kept = mine.filter((w) => !missing.includes(w));
  const chosen = onPage.filter((w) => !kept.includes(w));
  if (!missing.length || !chosen.length || !kept.every((w) => onPage.includes(w))) return null;
  // A name that is there twice says nothing about which one it is.
  const once = (all: readonly string[], w: string) => all.filter((x) => x === w).length === 1;
  if (!chosen.every((w) => once(listed, w) && once(onPage, w))) return null;
  return {
    field: f.id,
    value: Array.isArray(f.value) ? [...kept, ...chosen] : chosen[0],
    ...(missing.length === 1 && chosen.length === 1
      ? { pair: { field: f.id, gas: missing[0], acgme: chosen[0] } }
      : {}),
  };
}

/** A newer pair replaces an older one from the same word or to the same word, and one to a word the form now lacks. */
export const remember = (pairs: Pair[], p: Pair): Pair[] => [
  ...pairs.filter((q) => q.field !== p.field || (q.gas !== p.gas && q.acgme !== p.acgme && q.acgme !== p.gas)),
  p,
];

export const withSpelling = <T extends AcgmeCase>(c: T, o: Offer): T => ({ ...c, [FIELDS[o.field]]: o.value });

export const isPairs = (v: unknown): v is Pair[] =>
  Array.isArray(v) && v.every((p) => p && isField(p.field) && word(p.gas) && word(p.acgme));
