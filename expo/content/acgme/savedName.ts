import { isKnown, oneApostrophe } from "../../utils/deidentify";

/**
 * S-626: where a saved attending's name stands by itself in a typed line or note. Never a part of a word or of a longer
 * name: with Lee saved, "gastric sleeve" is no case of Lee's, and Dr. Leeds and Dr. Lee-Park are other people. A name
 * that is a word too ("Stone", "Long") needs a title or "with" before it, or a capital at the end of its cell: "kidney
 * stone removal", "long arm cast".
 */
export function savedName(text: string, saved: string): RegExpExecArray[] {
  const name = oneApostrophe(saved.trim());
  if (!name) return [];
  const alone = new RegExp(`(?<![\\p{L}\\p{N}]|\\p{L}[’-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:’s)?(?![\\p{L}\\p{N}]|[’-]\\p{L})`, "giu");
  const line = oneApostrophe(text);
  return [...line.matchAll(alone)].filter((m) => {
    if (!isKnown(name)) return true;
    const before = line.slice(0, m.index);
    if (/(?:\b(?:dr|with|att|attending|staff|anesth\w*)\b[.:]?|w\/)\s*$/i.test(before)) return true;
    const after = line.slice(m.index + m[0].length);
    // First on the line it needs a column mark after it: "White | CABG", not "Burns, 30% TBSA".
    return /^\p{Lu}\p{Ll}/u.test(m[0]) && (before.trim() ? /^\s*(?:$|[^\s\p{L}])/u : /^\s*[|/\t·]/u).test(after);
  });
}
