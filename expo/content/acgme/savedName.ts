import { EPONYM, isKnown, oneApostrophe } from "../../utils/deidentify";

/** Surnames that are words on an OR line and in none of Gas's lists: "ICG green angiography", "visual fields", "Black male". */
const ALSO_WORD = /^(?:black|brown|gr[ae]y|green|rose|hill|fields|banks|grant|marks|graves|swan|lance|waters)$/i;
/** A name as whole words, not inside a longer or a hyphenated one. */
const whole = (name: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}]|\\p{L}[’-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:’s)?(?![\\p{L}\\p{N}]|[’-]\\p{L})`, "giu");

/**
 * S-626: where a saved attending's name stands by itself in a typed line or note. Never a part of a word or of a longer
 * name: with Lee saved, "gastric sleeve" is no case of Lee's, and Dr. Leeds and Dr. Lee-Park are other people. A name
 * that is a word too ("Stone", "Long") needs a title or "with" before it, a capital at the end of its cell, or a cell
 * of its own, also in capitals: "kidney stone removal", "long arm cast", but "TKA | BURNS | spinal".
 */
export function savedName(text: string, saved: string): RegExpExecArray[] {
  const name = oneApostrophe(saved.trim());
  if (!name) return [];
  const line = oneApostrophe(text);
  return [...line.matchAll(whole(name))].filter((m) => {
    const before = line.slice(0, m.index);
    const after = line.slice(m.index + m[0].length);
    if (/\b(?:pt|patient|mr|mrs|ms|miss|mx)\b[\s:.,=-]*(?:name\b[\s:=-]*)?$/i.test(before)) return false;
    if (/\b(?:dr|att|attending|staff|anesth\w*)\b[.:]?\s*$/i.test(before)) return true;
    // "Miller 2", "Graves disease", "Hill-Sachs".
    if (EPONYM.test(line.slice(m.index, m.index + 40))) return false;
    if (!isKnown(name) && !ALSO_WORD.test(name)) return true;
    // "with Long GETA", not "with stone extraction", "with NG tube", "With Long Stem".
    if (/(?:\bwith|w\/)\s*$/i.test(before)) return /^\p{Lu}\p{Ll}/u.test(m[0]) ? !/^\s+\p{L}*\p{Ll}/u.test(after) : !/^\p{Lu}/u.test(m[0]) && !after.trim();
    // A cell of its own: a board in capitals, or one pasted with tabs or double spaces.
    if (/^\p{Lu}/u.test(m[0]) && m[0].length > 2 && /(?:[|\t·]\s*| {2,})$/.test(before) && /^\s*(?:$|[|·])|^ *\t| {2,}/.test(after.slice(0, 1 + after.search(/\S|$/)))) return true;
    // First on the line it needs a column mark after it: "White | CABG", not "Burns, 30% TBSA".
    return /^\p{Lu}\p{Ll}/u.test(m[0]) && (before.trim() ? /[^\s\p{L}\p{N}]\s*$/u.test(before) && /^\s*(?:$|[^\s\p{L}])/u.test(after) : /^\s*[|/\t·]/u.test(after));
  });
}

/**
 * The saved names a line may keep. One that is a word too and stands nowhere on it as an attending's is not kept: the
 * line may hold a patient with that surname ("Emma Stone 45F lap chole"), who is taken out as if it were not saved.
 */
export const keptOn = (text: string, saved: string[]): string[] =>
  saved.filter((name) => savedName(text, name).length > 0 || !whole(oneApostrophe(name.trim())).test(oneApostrophe(text)));

/** True when saved names are all the words of `run`: "Lee", "Dr. Lee", not "Bruce Lee", nor "Handley" with An saved. */
export function onlySaved(run: string, saved: string[]): boolean {
  const was = oneApostrophe(run);
  const left = saved.map((n) => oneApostrophe(n.trim())).filter(Boolean).reduce((t, n) => t.replace(whole(n), " "), was);
  return left !== was && !/\p{L}{2}/u.test(left.replace(/\b(?:dr|md)\b/gi, " "));
}
