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
  const lines = [facts[0]];
  for (const fact of facts.slice(1)) {
    const joined = lines[lines.length - 1] + FACT_DOT + fact;
    if (widthOf(joined) <= room) lines[lines.length - 1] = joined;
    else lines.push(fact);
  }
  return lines.join("\n");
}

/** What stands between two facts on one line. */
const FACT_DOT = " · ";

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
