/**
 * S-358: ACGME's spelling of a word Gas has, learned when the resident chose ACGME's word on its form. Pure rules; the
 * write is `writeSpellings` in services/workspaceLog.ts. Only pairs the resident tapped are kept, never the program's list.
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

const TITLE = /^(dr|doctor|prof|professor|mr|mrs|ms|md|do|phd|mbbs|mbchb|crna)$/;
/** The words of a name, without its titles: "M.D." and "M. D." are one, "J.A." is two initials. */
const parts = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/\b(m|d|ph)\.\s+(?=[do]\b)/g, "$1.")
    .split(/[^\p{L}\p{N}.]+/u)
    .flatMap((x) => (TITLE.test(x.replace(/\./g, "")) ? [] : x.split(".")))
    .filter((x) => x && !TITLE.test(x));
const isInitial = (x: string) => x.length === 1;

/**
 * Every part of the shorter one is in the other, whole or as its beginning: "Dr J Smith" and "Smith, John A". One pair at
 * least is more than an initial, unless the shorter one has only initials: "Smith" is not "Jones, Ann S".
 */
function couldBe(a: string, b: string): boolean {
  const [few, many] = [parts(a), parts(b)].sort((x, y) => x.length - y.length);
  const left = [...many];
  let named = few.every(isInitial);
  const take = (x: string, fits: (y: string) => boolean) => {
    const at = left.findIndex(fits);
    if (at < 0) return false;
    const [y] = left.splice(at, 1);
    named ||= !isInitial(x) && !isInitial(y);
    return true;
  };
  // Whole parts first, so an initial never uses up a name.
  const rest = few.filter((x) => !take(x, (y) => y === x));
  return rest.every((x) => take(x, (y) => y.startsWith(x) || x.startsWith(y))) && named;
}

/** S-360: "Smith" can be two people. True when no word on the form but the chosen ones could be `gas`, nor two of those. */
function clear(field: SpellingField, gas: string, chosen: readonly string[], listed: readonly string[]): boolean {
  let could = listed.filter((w) => couldBe(gas, w));
  // "Smith (cardiac)" is nobody's whole name: then everyone who has one of its names could be it.
  if (!could.length && field === "attending") {
    const names = parts(gas).filter((x) => !isInitial(x));
    could = listed.filter((w) => parts(w).some((x) => names.includes(x)));
  }
  return could.length < 2 && could.every((w) => chosen.includes(w));
}
const once = (all: readonly string[], w: string) => all.filter((x) => x === w).length === 1;

/** `listed`: every label the form has for this field, from the structure check. */
export function spellingOffer(
  f: Intended,
  filled: Extract<FillMessage, { type: "filled" }>,
  listed: readonly string[],
): Offer | null {
  const field = f.id;
  if (!isField(field) || f.action !== "fill") return null;
  const read = filled.readBack[field];
  // The page is not trusted: a list for one name, or one name for a list, is not an answer.
  if (Array.isArray(read) !== Array.isArray(f.value)) return null;
  const mine = words(f.value);
  const onPage = words(read);
  const missing = mine.filter((w) => words(filled.notOffered[field]).includes(w));
  const kept = mine.filter((w) => !missing.includes(w));
  const chosen = onPage.filter((w) => !kept.includes(w));
  if (!missing.length || !chosen.length || !kept.every((w) => onPage.includes(w))) return null;
  // A name that is there twice says nothing about which one it is.
  if (!chosen.every((w) => once(listed, w) && once(onPage, w))) return null;
  if (!missing.every((w) => clear(field, w, chosen, listed))) return null;
  return {
    field,
    value: Array.isArray(f.value) ? [...kept, ...chosen] : chosen[0],
    ...(missing.length === 1 && chosen.length === 1
      ? { pair: { field, gas: missing[0], acgme: chosen[0] } }
      : {}),
  };
}

/** One word whatever its letter case and outer blanks: the one rule for keeping a pair and for reading it. */
const key = (v: string) => v.trim().toLowerCase();
const same = (a: string, b: string) => key(a) === key(b);

/** A newer pair replaces every older one that has either of its words, so a word never stands for two (S-359). */
export const remember = (pairs: Pair[], p: Pair): Pair[] => [
  ...pairs.filter((q) => q.field !== p.field || ![q.gas, q.acgme].some((w) => same(w, p.gas) || same(w, p.acgme))),
  p,
];

/** S-359: one name in any letter case, or the two sides of a remembered pair. */
export function sameName(pairs: readonly Pair[], field: SpellingField, a: string, b: string): boolean {
  const pair = (p: Pair, gas: string, acgme: string) => same(p.gas, gas) && same(p.acgme, acgme);
  return same(a, b) || pairs.some((p) => p.field === field && (pair(p, a, b) || pair(p, b, a)));
}

/**
 * S-360: the remembered words to put on a case before its first fill, one offer for each. Only where the form lacks Gas's
 * word and has ACGME's once, with no other that could be it; else the card stops at Gas's word. `listed` as above.
 */
export function rememberedOffers(pairs: readonly Pair[], intended: readonly Intended[], listed: (id: string) => readonly string[]): Offer[] {
  const offers: Offer[] = [];
  for (const { id, action, value } of intended) {
    if (!isField(id) || action !== "fill") continue;
    const form = listed(id);
    let now = words(value);
    for (const gas of now) {
      const acgme = acgmeWord(pairs, id, gas);
      if (form.includes(gas) || !once(form, acgme) || !clear(id, gas, [acgme], form)) continue;
      now = [...new Set(now.map((w) => (w === gas ? acgme : w)))];
      offers.push({ field: id, value: Array.isArray(value) ? now : acgme, pair: { field: id, gas, acgme } });
    }
  }
  return offers;
}

/**
 * S-360: what the match card says of a word that ACGME's took the place of. S-522: kept on the case (`respelled`) until it is
 * sent. `seen`: the resident has had it on the filing screen. `gas` is empty once the spellings were forgotten. `kept`, never
 * saved: false when the word could not be remembered.
 */
export type Replaced = { field: SpellingField; gas: string[]; acgme: string[]; seen?: true; kept?: false };

export function replacedBy(was: Intended["value"], o: Offer): Replaced {
  if (o.pair) return { field: o.field, gas: [o.pair.gas], acgme: [o.pair.acgme] };
  const [old, now] = [words(was), words(o.value)];
  return { field: o.field, gas: old.filter((w) => !now.includes(w)), acgme: now.filter((w) => !old.includes(w)) };
}

/** Those of `all` that the case has now, in the place of Gas's words. */
export const stillReplaced = (all: readonly Replaced[], intended: readonly Intended[]) =>
  all.filter((r) => {
    const now = words(intended.find((f) => f.id === r.field)?.value);
    return r.acgme.every((w) => now.includes(w)) && !r.gas.some((w) => now.includes(w));
  });

/** ACGME's word for a name with a pair, else the name as it is. */
export const acgmeWord = (pairs: readonly Pair[], field: SpellingField, name: string) =>
  pairs.find((p) => p.field === field && same(p.gas, name))?.acgme ?? name;

/**
 * S-516: false when a second logged name could be this word of the pair too: a calendar's "Dr Jones" is then nobody's for
 * certain (as in clear). A site is only ever its whole name.
 */
const itsOwn = (p: Pair, w: string, names: readonly string[]) =>
  p.field !== "attending" || !names.some((n) => !same(n, p.gas) && !same(n, p.acgme) && couldBe(w, n));

/** S-516: the logged `names`, and the other word of each that is one of a pair, so that a calendar finds a name by either. */
export const withBothWords = (pairs: readonly Pair[], field: SpellingField, names: readonly string[]): string[] => [
  ...names,
  ...pairs
    .filter((p) => p.field === field && names.some((n) => same(n, p.gas) || same(n, p.acgme)))
    .flatMap((p) => [p.gas, p.acgme].filter((w) => !names.some((n) => same(n, w)) && itsOwn(p, w, names))),
];

/** S-516: a word found so, as ACGME spells it. */
export const calendarWord = (pairs: readonly Pair[], field: SpellingField, names: readonly string[], found: string): string =>
  acgmeWord(pairs.filter((p) => itsOwn(p, p.gas, names)), field, found);

export const withSpelling = <T extends AcgmeCase>(c: T, o: Offer): T => ({ ...c, [FIELDS[o.field]]: o.value });

/** S-522: the same, and the case says what the word took the place of. */
export const respell = <T extends AcgmeCase>(c: T, o: Offer): T => {
  const now = replacedBy((c as unknown as Record<string, string | string[] | undefined>)[FIELDS[o.field]] ?? null, o);
  // An older note of the same ACGME word is of an earlier edit, or its Gas word was forgotten: one line for one word.
  const others = (c.respelled ?? []).filter((r) => r.field !== now.field || (r.gas.join() !== now.gas.join() && !r.acgme.every((w) => now.acgme.includes(w))));
  return { ...withSpelling(c, o), respelled: [...others, now] };
};

export const isReplaced = (v: unknown): v is Replaced[] =>
  Array.isArray(v) &&
  v.every((r) => r && isField(r.field) && [r.gas, r.acgme].every((w) => Array.isArray(w) && w.every(word)) && (r.seen === undefined || r.seen === true));

export const isPairs = (v: unknown): v is Pair[] =>
  Array.isArray(v) && v.every((p) => p && isField(p.field) && word(p.gas) && word(p.acgme));
