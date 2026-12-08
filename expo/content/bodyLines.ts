/**
 * W-14a: how a section body is shown as lines. A body written with line breaks keeps its lines. A one-paragraph body
 * longer than WORD_LIMIT words is shown as its own sentences, one bullet each, word for word: nothing is added,
 * dropped or reworded (tests/body-lines.test.ts joins the lines back and compares with the original on every page).
 * A sentence of SHORT words or fewer stays on the line before it.
 * A sentence ends at . ! or ? followed by a space and a capital letter, a digit or an opening bracket, outside
 * brackets, and not after a known abbreviation or a single capital initial ("J. Smith"; a unit such as "6 h." ends a
 * sentence). A body written with its own lines keeps them, and a line over WORD_LIMIT words is split into its
 * sentences the same way (a bulleted line gives bullets).
 */
export const WORD_LIMIT = 40;
/** A sentence of this many words or fewer joins the line before it when both fit in WORD_LIMIT. */
export const SHORT = 8;

export const words = (s: string): number =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const ABBREVIATIONS =
  /(?:^|[\s(])(?:e\.g|i\.e|vs|approx|cf|fig|figs|al|st|dr|mr|ms|mrs|no|nos|ch|chs|p|pp|ed|eds|vol|ref|refs|inc|ltd|co|etc)\.$/i;
/** A single capital initial ("J. Smith"); a lone lower-case letter is a unit ("6 h.", "1 g.") and can end a sentence. */
const INITIAL = /(?:^|[\s(])[A-Z]\.$/;

/** The sentences of one paragraph, each trimmed; joined with single spaces they give the paragraph back. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[") depth++;
    else if ((ch === ")" || ch === "]") && depth > 0) depth--;
    if (depth > 0 || !".!?".includes(ch)) continue;
    // Allow a closing quote right after the stop.
    let end = i + 1;
    while (end < text.length && "'\"’”".includes(text[end])) end++;
    if (end >= text.length || !/\s/.test(text[end])) continue;
    let next = end;
    while (next < text.length && /\s/.test(text[next])) next++;
    if (next >= text.length || !/[A-Z0-9(['"‘“]/.test(text[next])) continue;
    const piece = text.slice(start, end);
    if (ch === "." && (ABBREVIATIONS.test(piece) || INITIAL.test(piece)))
      continue;
    out.push(piece.trim());
    start = next;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** The lines a section body is drawn as. Sentence lines get a bullet; a body's own lines are kept as written. */
export function bodyLines(body: string): string[] {
  if (body.includes("\n"))
    return body
      .split("\n")
      .filter((l) => l.trim())
      .flatMap((line) => {
        if (words(line) <= WORD_LIMIT) return [line];
        const bullet = line.startsWith("• ");
        const parts = sentenceLines(bullet ? line.slice(2) : line);
        if (parts.length < 2) return [line];
        return bullet ? parts.map((l) => `• ${l}`) : parts;
      });
  if (words(body) <= WORD_LIMIT) return [body];
  const lines = sentenceLines(body);
  return lines.length < 2 ? [body] : lines.map((l) => `• ${l}`);
}

/**
 * A paragraph as lines of whole sentences. A short sentence stays with the one before it ("Hold: High dose: at least
 * 72 hours. Low dose: at least 36 hours."), so a bullet never strands a fragment away from what it qualifies, while the
 * line stays in the limit.
 */
function sentenceLines(text: string): string[] {
  const lines: string[] = [];
  for (const s of sentences(text)) {
    const prev = lines.at(-1);
    if (prev && words(s) <= SHORT && words(prev) + words(s) <= WORD_LIMIT)
      lines[lines.length - 1] = `${prev} ${s}`;
    else lines.push(s);
  }
  return lines;
}

/** Split at semicolons outside brackets; joined with "; " the parts give the text back. */
export function clauses(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(" || ch === "[") depth++;
    else if ((ch === ")" || ch === "]") && depth > 0) depth--;
    else if (ch === ";" && depth === 0) {
      out.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(text.slice(start).trim());
  return out.filter(Boolean);
}

/**
 * W-14a: a page summary over WORD_LIMIT words is shown as key points instead of a long subtitle: its sentences and,
 * within them, its semicolon clauses, one bullet each, word for word (a clause of SHORT_CLAUSE words or fewer stays with the one before it,
 * joined by "; " as written). Returns null when the summary is short enough to stay a subtitle.
 */
/** Key points keep each clause as its own bullet unless it is a fragment of this many words or fewer. */
export const SHORT_CLAUSE = 3;

export function keyPoints(summary: string): string[] | null {
  if (words(summary) <= WORD_LIMIT) return null;
  const lines: string[] = [];
  for (const sentence of sentences(summary))
    for (const [i, c] of clauses(sentence).entries()) {
      const prev = lines.at(-1);
      if (
        i > 0 &&
        prev &&
        words(c) <= SHORT_CLAUSE &&
        words(prev) + words(c) <= WORD_LIMIT
      )
        lines[lines.length - 1] = `${prev}; ${c}`;
      else lines.push(c);
    }
  return lines.length < 2 ? null : lines;
}

/**
 * A key point as shown: its first letter capitalized when its first word is all lower case ("large-bore access" →
 * "Large-bore access"), so a clause reads as a bullet; mixed-case words such as "pH" or "iPACK" stay as written.
 */
export function asPoint(clause: string): string {
  return /^[a-z]+(?=[\s,:;()–-]|$)/.test(clause)
    ? clause.charAt(0).toUpperCase() + clause.slice(1)
    : clause;
}
