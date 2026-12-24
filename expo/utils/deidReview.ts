/**
 * E-04 (ADR-002 §4): the resident's review of what de-identification did, as pure functions so the screen and tests
 * share them. The resident can restore a flagged span that is not an identifier (a word Gas flagged by mistake) and
 * hide anything the check missed. Only the reviewed clean text leaves the review.
 */
import { deidentify, Finding, IdentifierType } from "./deidentify";

export type ReviewChoices = {
  /** Flagged spans the resident says are not identifiers, by their exact text (restored everywhere they occur). */
  restored: string[];
  /** Words or phrases the check missed, hidden everywhere they occur (case-insensitive). */
  extra: { text: string; type: IdentifierType }[];
};

export const noChoices: ReviewChoices = { restored: [], extra: [] };

export type Segment =
  | { kind: "plain"; text: string }
  | { kind: "hidden"; text: string; type: IdentifierType; byResident: boolean }
  | { kind: "restored"; text: string; type: IdentifierType };

export type Review = {
  /** The text that may be kept or sent. */
  clean: string;
  /**
   * S-760: the original without the numbers the resident hid, only to tell whose age and weight each one left is; never
   * kept. Other hidden words stay in it, for "mom" is what says that a weight is hers.
   */
  typed: string;
  /** Spans hidden in the clean text, in order. */
  hidden: Finding[];
  /** The original text cut into segments for highlighting. */
  segments: Segment[];
  restoredCount: number;
  addedCount: number;
};

const escape = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function applyReview(
  text: string,
  keepNames: string[],
  choices: ReviewChoices,
): Review {
  const detected = deidentify(text, keepNames).findings;
  const restoredSet = new Set(choices.restored);
  const kept = detected.filter((f) => !restoredSet.has(f.text));
  const restoredSpans = detected.filter((f) => restoredSet.has(f.text));
  const added: (Finding & { byResident: true })[] = [];
  for (const e of choices.extra) {
    const word = e.text.trim();
    if (word.length < 2) continue;
    // S-455: any letter, so hiding "Jos" leaves "José" whole and "Muñoz" is found at its last letter.
    const re = new RegExp(`(?<![\\p{L}\\p{M}\\d_])${escape(word)}(?![\\p{L}\\p{M}\\d_])`, "giu");
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const start = m.index;
      const end = start + m[0].length;
      const overlaps = [...kept, ...added].some(
        (f) => start < f.end && end > f.start,
      );
      if (!overlaps)
        added.push({ type: e.type, text: m[0], start, end, byResident: true });
    }
  }
  const hidden = [...kept, ...added].sort((a, b) => a.start - b.start);
  const marks: (Finding & {
    mark: "hidden" | "restored";
    byResident?: boolean;
  })[] = [
    ...hidden.map((f) => ({ ...f, mark: "hidden" as const })),
    ...restoredSpans
      .filter((r) => !hidden.some((h) => r.start < h.end && r.end > h.start))
      .map((f) => ({ ...f, mark: "restored" as const })),
  ].sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let pos = 0;
  for (const m of marks) {
    if (m.start > pos)
      segments.push({ kind: "plain", text: text.slice(pos, m.start) });
    segments.push(
      m.mark === "hidden"
        ? {
            kind: "hidden",
            text: m.text,
            type: m.type,
            byResident: !!m.byResident,
          }
        : { kind: "restored", text: m.text, type: m.type },
    );
    pos = m.end;
  }
  if (pos < text.length)
    segments.push({ kind: "plain", text: text.slice(pos) });
  const without = (gone: Finding[]) => {
    let rest = text;
    for (const f of [...gone].reverse())
      rest = rest.slice(0, f.start) + `[${f.type}]` + rest.slice(f.end);
    return rest;
  };
  return {
    clean: without(hidden),
    typed: without(hidden.filter((f) => "byResident" in f && /\d/.test(f.text))),
    hidden,
    segments,
    restoredCount: restoredSpans.length,
    addedCount: added.length,
  };
}
