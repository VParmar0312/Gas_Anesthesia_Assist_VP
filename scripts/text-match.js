/**
 * S-868 (6, 8): how the picture and line scripts read words, apart from the browser so expo/tests/script-words-s868.test.ts
 * can run it.
 *
 *   insideText(text, key)   key is part of the longer text as whole words: "5 mg" is not inside "15 mg", "0.5 mg",
 *                           "1–5 mg" or "0.1/5 mg"
 *   inPieces(texts, key)    key is drawn as several texts one after another, by the same rule. Spaces, bullets and
 *                           semicolons do not count: a dose sentence is cut into rows at its semicolons, not drawn
 *   text.split(BREAKS)      the runs a line may not break: a no-break space holds its two words together
 *   screenFirst(broken)     a page's broken words, those on its first screen before those below it, eight at most
 */
const WORD = /[\p{L}\p{N}]/u;
/** What stands right before or after a match belongs to the same word or number. A point that ends a sentence does not. */
const joinsBefore = (c) => /[\p{L}\p{N}.,]/u.test(c);
const joinsAfter = (c, next) => WORD.test(c) || (/[.,]/.test(c) && WORD.test(next));

/** A range or a ratio: a dash or a slash with a digit on each side ("1–5", "0.1/5"), not one after a word ("COVID-19"). */
const DIGIT = /[0-9]/;
const RANGE = /[-\u2010-\u2015\u2212/\u2044]/;
const isRange = (left, mark, right) => DIGIT.test(left) && RANGE.test(mark) && DIGIT.test(right);

/** `cut(i)`: a space or the start of a text comes before character i. */
function wholeMatch(text, key, cut) {
  if (!key) return false;
  for (let i = text.indexOf(key); i >= 0; i = text.indexOf(key, i + 1)) {
    const end = i + key.length;
    const before = i && !cut(i) ? text[i - 1] : "";
    const after = end < text.length && !cut(end) ? text[end] : "";
    const next = after && end + 1 < text.length && !cut(end + 1) ? text[end + 1] : "";
    const previous = before && i > 1 && !cut(i - 1) ? text[i - 2] : "";
    if (isRange(previous, before, key[0]) || isRange(key[key.length - 1], after, next)) continue;
    if (!(WORD.test(key[0]) && joinsBefore(before)) && !(WORD.test(key[key.length - 1]) && joinsAfter(after, next))) return true;
  }
  return false;
}

const insideText = (text, key) => wholeMatch(text, key, () => false);

const GAP = /[\s•;]+/;
function inPieces(texts, key) {
  const starts = new Set();
  let run = "";
  for (const part of texts.flatMap((t) => t.split(GAP)).filter(Boolean)) {
    starts.add(run.length);
    run += part;
  }
  return wholeMatch(run, key.split(GAP).join(""), (i) => starts.has(i));
}

/**
 * Where a line may break: a space that is not a no-break one (U+00A0, U+2007, U+202F, U+FEFF), and the zero-width space
 * the app puts into a long unit ("mcg/kg/min"). Its source runs in the browser.
 */
const BREAKS = /(?:[^\S\u00A0\u2007\u202F\uFEFF]|\u200B)+/;

/** A list cut at eight must not lose what the picture shows: the tab bar comes last in the document. */
const screenFirst = (broken) => [...broken.filter((b) => !b.below), ...broken.filter((b) => b.below)].slice(0, 8);

module.exports = { insideText, inPieces, BREAKS, screenFirst };
