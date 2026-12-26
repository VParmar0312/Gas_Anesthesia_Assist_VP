import { textWidthEstimate, TITLE_EM } from "../content/toolLive";

/** The middle dot and a space, in ems: neither is in TITLE_EM, and the wide estimate of a dot is three times its width. */
const NARROW_EM = 0.3;
/** The drawn width (pt) of a short line at `size` pt: that of the 700 weight, so one drawn at 400 has a few points to spare. */
export const textWidth = (text: string, size: number): number =>
  [...text].reduce(
    (w, ch) => w + (/[·\s]/.test(ch) ? NARROW_EM * size : ch in TITLE_EM ? TITLE_EM[ch] * size : textWidthEstimate(ch, size)),
    0,
  );

/**
 * What a line of facts at weight 400 fills of textWidth's 700, by its drawn size (Chromium on macOS, canvas measureText).
 * From 15 px: 1,057 of 1,080 lines of four facts fill no more than 0.95 at 15 px and the rest 0.3% more, all less at 16 px
 * and up. The glyphs are spaced wider below that: "Mon 28 Dec · Dr. Montgomery" fills 0.98 at 13 px.
 * Without it "General · ASA 2 · 12 to <65 years · Attending B" (317 pt) took two lines in the 322 pt of an iPhone 17 Pro.
 */
export const lineShare = (drawn: number): number => (drawn < 15 ? 0.98 : 0.95);

/**
 * C2.R (S-860 item 2, S-863 item 10): a line of short facts ("General · ASA 2 · 12 to <65 years · Attending B") broken
 * for the room it is drawn in. A fact stays whole: where the next one does not fit, the line ends there and the middle dot
 * between the two is left out, so no line starts or ends with a dot and an age range is not split. A fact wider than the
 * room breaks at its own spaces. Display only: the facts, their words and their order are the caller's, and a line that
 * fits comes back as given.
 *
 * @example
 * factLines("General · ASA 2 · 12 to <65 years", 400, (s) => s.length * 8); // unchanged
 * factLines("General · ASA 2 · 12 to <65 years", 160, (s) => s.length * 8); // "General · ASA 2\n12 to <65 years"
 */
export function factLines(line: string, room: number, widthOf: (text: string) => number): string {
  const facts = line.split(FACT_DOT);
  if (facts.length < 2 || !(room > 0)) return line;
  // A fact that slashLines broke is measured line by line: its first line may stand beside the fact before it.
  const lines = facts[0].split("\n");
  for (const fact of facts.slice(1)) {
    const [first, ...rest] = fact.split("\n");
    const joined = lines[lines.length - 1] + FACT_DOT + first;
    if (widthOf(joined) <= room) lines[lines.length - 1] = joined;
    else lines.push(first);
    lines.push(...rest);
  }
  return lines.join("\n");
}

/** What stands between two facts on one line. */
const FACT_DOT = " · ";

/**
 * C2.P (papercuts-c2r 12): a slash between two words ("Induction / sedation") never ends a line. It stays with the word after
 * it where the two fit the room; where they do not, the line ends before it and the slash is left out, as the dot between two
 * facts is, so the word has the whole line and is not broken for the slash's sake. Display only, before factLines.
 *
 * The break is put in here where the fact is wider than the line: the iPhone ends a line after a slash even with a no-break
 * space behind it (seen on the SE simulator at the largest text; browsers do not).
 *
 * @example
 * slashLines("Induction / sedation", 200, (s) => s.length * 8); // "Induction /\u00a0sedation"
 * slashLines("Induction / sedation", 100, (s) => s.length * 8); // "Induction\n/\u00a0sedation"
 * slashLines("Induction / sedation", 70, (s) => s.length * 8); // "Induction\nsedation"
 */
export const slashLines = (line: string, room: number, widthOf: (text: string) => number): string =>
  room > 0
    ? line
        .split(FACT_DOT)
        .map((fact) => {
          const whole = widthOf(fact) <= room;
          return fact.replace(/ \/ (\S+)/g, (_, word: string) =>
            whole ? ` /\u00a0${word}` : widthOf(`/ ${word}`) <= room ? `\n/\u00a0${word}` : `\n${word}`,
          );
        })
        .join(FACT_DOT)
    : line;

/** A count in brackets keeps the word before it: "Ready to file (1)" never leaves "(1)" alone on a line. */
export const keepCount = (title: string): string => title.replace(/ (?=\([^()\s]*\)$)/, "\u00a0");

/**
 * C2.R: a card's facts where all of them do not fit one line: `fact` (the attending) goes to the end of the line above the
 * title, beside `when`, if it fits there. Undefined where the facts fit, the fact is not one of them or there is no room, so
 * the card stays as it is. The two breakers are factLines for each line's own room and size.
 */
export function liftFact(
  facts: readonly string[],
  fact: string | undefined,
  when: string | undefined,
  factsBreak: (line: string) => string,
  whenBreak: (line: string) => string,
): { when: string; line: string } | undefined {
  if (!fact || !when || facts.length < 2 || !facts.includes(fact)) return undefined;
  if (!factsBreak(facts.join(FACT_DOT)).includes("\n")) return undefined;
  const above = when + FACT_DOT + fact;
  if (whenBreak(above).includes("\n")) return undefined;
  return { when: above, line: facts.filter((f) => f !== fact).join(FACT_DOT) };
}
