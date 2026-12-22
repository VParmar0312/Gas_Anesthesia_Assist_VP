/**
 * What a typed line, a pasted note and an imported procedure cell keep of the text: every name and other identifier the
 * de-identifier, the board reader and the later-names rules find is masked. No I/O.
 */
import { boardAge, boardPatientNames, namesAfterAge, parseBoardLine, sexedAges } from "./board";
import { mayBeName } from "./laterNames";
import { findProcedure } from "./parsePlan";
import { deidentify, findIdentifiers, type Finding, plainLetters } from "../../utils/deidentify";

const temperature =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at)\s*:?\s*$/i;
/** The age a line gives, unless it is a temperature. */
export function ageOf(line: string) {
  const age = boardAge(plainLetters(line));
  if (!age || temperature.test(line.slice(0, line.indexOf(age.text))))
    return null;
  return age;
}

// Board findings can be relative to a line with room and time already stripped.
// As in firstDetailBuildText, mask those spans before the note reader splits a name.
function maskInput(raw: string, staff: string[]) {
  const spans = findIdentifiers(raw, staff);
  let offset = 0;
  const lines = raw.split("\n");
  for (const line of lines) {
    // B01: a line that is only a name and an age is no case, so its name comes from the name rule itself. A setup's own
    // name taken for a person's ("acoustic neuroma 45M") is kept.
    const names =
      parseBoardLine(line, staff)?.findings ??
      boardPatientNames(line, staff)
        .filter(
          (text) =>
            findProcedure(text)?.text.toLowerCase() !==
            text.trim().toLowerCase(),
        )
        .map((text) => ({ text, type: "NAME" as const }));
    for (const f of names) {
      const word = f.text.trim();
      if (!word) continue;
      // Whole words only: the surname Cho is not part of "Chole", nor Tran of "Transplant".
      const inWord = (at: number) =>
        /^\p{L}{2}$/u.test(line.slice(at - 1, at + 1)) ||
        /^\p{L}{2}$/u.test(line.slice(at + word.length - 1, at + word.length + 1));
      for (
        let at = line.indexOf(word);
        at >= 0;
        at = line.indexOf(word, at + word.length)
      )
        if (f.type !== "NAME" || !inWord(at)) spans.push({
          ...f,
          start: offset + at,
          end: offset + at + word.length,
        });
    }
    // S-338: by position, and one capitalised word alone on a line of a longer note is a name too.
    for (const f of namesAfterAge(line, staff, lines.length > 1))
      spans.push({ ...f, start: offset + f.start, end: offset + f.end });
    const age = ageOf(line);
    const ages = sexedAges(plainLetters(line));
    if (age) ages.push({ ...age, index: line.indexOf(age.text) });
    for (const a of ages)
      if (
        a.months >= 90 * 12 &&
        !temperature.test(line.slice(0, a.index))
      )
        spans.push({
          start: offset + a.index,
          end: offset + a.index + a.text.length,
          text: a.text,
          type: "AGE>89",
        });
    offset += line.length + 1;
  }
  // Use the union. Masking a fragment first can otherwise expose the rest of a
  // longer finding from the other reader. Neither wording nor offsets are kept.
  const merged: Finding[] = [];
  for (const f of spans.sort((a, b) => a.start - b.start)) {
    const prev = merged.at(-1);
    if (!prev || prev.end <= f.start) merged.push(f);
    else prev.end = Math.max(prev.end, f.end);
  }
  let masked = raw;
  for (const f of merged.reverse())
    masked =
      masked.slice(0, f.start) + "[" + f.type + "]" + masked.slice(f.end);
  return deidentify(partCase(masked), staff).clean;
}

/** S-338: the de-identifier takes two words in capitals right before an age for a name. Where the name before them is
 * already gone and Gas knows each word, they are the case, so a bar parts them from the age: "[NAME] MIS TLIF | 45F". */
const partCase = (text: string) =>
  text.replace(
    /(\[NAME\][\s,;]+)([A-Z][A-Z&-]+(?:\s+[A-Z][A-Z&-]+)+),?\s+(?=\d{1,3}\s?(?:[MF]|yo|y\/o|y\.o\.|years?[- ]old|-year-old)\b)/gi,
    (all, name: string, words: string) =>
      words === words.toUpperCase() &&
      words.split(/\s+/).every((w) => !mayBeName(w))
        ? `${name}${words} | `
        : all,
  );

/** `raw` in one spelling (oneSpelling). S-455: the age hides a name joined to it ("Example-92F-TKA"), so a text with that
 * tag is read once more. */
export function maskNames(raw: string, staff: string[]): string {
  const once = maskInput(raw, staff);
  return once.includes("[AGE>89]") ? maskInput(once, staff) : once;
}
