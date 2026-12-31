/**
 * What a typed line, a pasted note and an imported procedure cell keep of the text: every name and other identifier the
 * de-identifier, the board reader and the later-names rules find is masked. No I/O.
 */
import { agesOver89, boardAge, boardPatientNames, caseWords, endsDiagnosis, namesAfterAge, parseBoardLine, sexedAges } from "./board";
import { isCase, knownWord, mayBeName, setupPhrase } from "./laterNames";
import { findProcedure } from "./parsePlan";
import { identifiersIn, joinNames, readPeople } from "./savedName";
import { givenNames, surnameWords } from "../../utils/givenNames";
import {
  deidentify,
  DIGIT,
  type IdentifierType,
  DRUG_CLASS,
  isKnown,
  isSurnameToo,
  oneApostrophe,
  oneSpelling,
  ORDINAL,
  plainLetters,
  TEENS,
  TENS,
} from "../../utils/deidentify";

export { maskDates } from "../../utils/deidentify";

/** The kinds of what was taken out of a text, one for each tag in it. */
export const tagsIn = (clean: string): IdentifierType[] =>
  Array.from(clean.matchAll(/\[(NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]/g), (m) => m[1] as IdentifierType);

const temperature =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at)\s*:?\s*$/i;
/** S-709: "afebrile 45F" is a patient: no fever is read under 90 F. */
const FEVER = /\b(?:a?febrile|fever)\s*:?\s*$/i;
/** The age a line gives, unless it is a temperature. */
export function ageOf(line: string) {
  const age = boardAge(plainLetters(line));
  const before = age ? line.slice(0, line.indexOf(age.text)) : "";
  if (!age || (temperature.test(before) && !(FEVER.test(before) && parseInt(/\d+/.exec(age.text)?.[0] ?? "90", 10) < 90)))
    return null;
  return age;
}

/** S-707: whether a case, an age or the end of a cell follows: "dr. lee petrakis tka", not "Dr. Lee likes ketamine 20 mg". */
const opensCase = (after: string): boolean => {
  const next = after.split(/[|\t,;.]|\s[/–—-]\s|\sfor\s/)[0];
  if (!next.trim() || SMALL_ANESTHETIC.test(next) || AN_AGE.test(next)) return true;
  // Up to a number: "ketamine 4 before induction" is no case.
  const words = next.split(/\d/)[0];
  return !!findProcedure(words) || words.split(/[^\p{L}'’&-]+/u).some((w) => w && isCase(w.toLowerCase()));
};
const SMALL_ANESTHETIC = /^\s+(?:geta|gett|ga|mac|lma|general|spinal|epidural|cse)\b/;
const AN_AGE = /(?<![\w.])\d{1,3}\s*-?\s*(?:y|y\/?o|y\.o\.?|years?|yrs?|[mf]|male|female|mos?|months?|wks?|weeks?|days?|do)(?![a-z])/i;

/** Whether a small-letter word that stands after the attending is no name: a word Gas knows, or what he does ("likes"). */
const isNoName = (w: string, after: string): boolean =>
  /^\p{Ll}+$/u.test(w) &&
  (!mayBeName(w) || (!givenNames.has(w) && !surnameWords.has(w) && (isKnown(w) || (/[^s]s$/.test(w) && !opensCase(after)))));

// Board findings can be relative to a line with room and time already stripped.
// As in firstDetailBuildText, mask those spans before the note reader splits a name.
function maskInput(raw: string, staff: string[]) {
  const spans = [...identifiersIn(raw, staff)];
  const { people } = readPeople(raw, staff);
  let offset = 0;
  const lines = raw.split("\n");
  for (const line of lines) {
    // The board reader takes "Lee" out of "Dr. Lee asked for 15 mg", and "asked" is then the word after "Dr.". So is "ex" in
    // "Dr. Lee  Novak, P  21M  ex lap", with the patient and the age gone too.
    const saidOf = (at: number, word: string) => {
      const words = [...word.matchAll(/\S+/g)];
      const rest = line.slice(at + word.length);
      if (!words.every((m) => isNoName(m[0], line.slice(at + m.index + m[0].length)))) return false;
      if (!words.some((m) => mayBeName(m[0])) && setupPhrase(words.at(-1)![0], /^\s+(\p{L}+)/u.exec(rest)?.[1] ?? "")) return true;
      return people.some((p) => p.is === "attending" && p.to <= offset + at && !raw.slice(p.to, offset + at).trim());
    };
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
        if (f.type !== "NAME" || !(inWord(at) || saidOf(at, word))) spans.push({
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
    // K1: a relative's too, which ageOf does not give ("father died at 92 y").
    for (const a of agesOver89(plainLetters(line))) spans.push({ start: offset + a.index, end: offset + a.index + a.text.length, text: a.text, type: "AGE>89" });
    offset += line.length + 1;
  }
  const merged = joinNames(raw, spans, people);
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

/** S-629: the de-identifier takes the last words of "ORIF Distal Radius 45F" for a name, and the server's copy of it does too.
 * Where they are the case, a bar parts them from the age, as above. */
function partTitle(raw: string, staff: string[]): string {
  let text = raw;
  for (const f of [...identifiersIn(raw, staff)].reverse()) {
    if (f.type !== "NAME" || !/^[^\S\n]+\d/.test(raw.slice(f.end))) continue;
    // S-700: "EGD Blocker 59F" is the patient, "Bronchial Blocker 45M" is not.
    if (DRUG_CLASS.test(f.text)) continue;
    // S-427: "Dye 62M TKA": a surname that is a word too, and no operation by itself. After other words of the case it is one
    // of them: "VATS Wedge 60M".
    const opens = !/\p{L}/u.test(raw.slice(raw.lastIndexOf("\n", f.start - 1) + 1, f.start));
    if (opens && isSurnameToo(f.text) && !findProcedure(f.text)?.setupIds.length) continue;
    // S-661: of "RECTAL CANCER WALKER 61F" only the last word is the patient.
    const diagnosis = [...f.text.matchAll(/\s+/g)].map((m) => f.start + m.index).findLast((at) => endsDiagnosis(raw.slice(0, at)));
    const at = caseWords(f.text.split(/\s+/), raw.slice(0, f.start)) ? f.end : diagnosis;
    if (at) text = `${text.slice(0, at)} |${text.slice(at)}`;
  }
  return text;
}

/** `raw` in one spelling (oneSpelling). S-455: the age hides a name joined to it ("Example-92F-TKA"), so a text with that
 * tag is read once more. */
export function maskNames(raw: string, staff: string[]): string {
  const once = maskInput(partTitle(raw, staff), staff);
  return once.includes("[AGE>89]") ? maskInput(once, staff) : once;
}

/**
 * S-707: a text that is kept, read by every rule above, and what was taken out of it by its kind. With nothing taken out it
 * stays as it was typed.
 */
export function cleanKept(typed: string, staff: string[]): { clean: string; findings: { type: IdentifierType }[] } {
  const raw = oneSpelling(typed);
  const clean = maskNames(raw, staff);
  const letters = (t: string) => t.replace(/[\s|]/g, "");
  if (letters(clean) === letters(raw)) return { clean: typed, findings: [] };
  // A tag that was there already is no finding.
  const before = tagsIn(raw);
  const findings = tagsIn(clean).filter((type) => {
    const at = before.indexOf(type);
    if (at >= 0) before.splice(at, 1);
    return at < 0;
  });
  return { clean, findings: (findings.length ? findings : ["NAME" as const]).map((type) => ({ type })) };
}

/** Numbers in words, which Gas's lists leave out: without them a spoken age is lost ("Eighteen month old"). "Ninety" and
 * "hundred" are not here: an age over 89 is an identifier. */
const NUMBER_WORDS = new Set(`${DIGIT}|${TENS}|${TEENS}`.split("|"));
const isNumber = (w: string) => w.toLowerCase().split("-").every((x) => NUMBER_WORDS.has(x));
const MONTH = "january|february|march|april|may|june|july|august|september|october|november|december";
/** Identifiers spoken in words, which the de-identifier reads only in figures: an age over 89 ("ninety four year old"), a
 * day, a year ("nineteen sixty two"), and a number read out digit by digit. */
const SPOKEN: [RegExp, string][] = [
  [
    new RegExp(
      `\\b(?:ninety(?:[\\s-]+(?:${DIGIT}|\\d))?|(?:(?:an?|one)[\\s-]+)?hundred(?:[\\s-]+(?:and[\\s-]+)?(?:${DIGIT}|${TEENS}))?)` +
        `[\\s-]*(?:years?(?:[\\s-]*old)?|yrs?|y\\/?o|y\\.o\\.?|(?:fe)?male|(?:wo)?man|lady|gentleman)(?![a-z])`,
      "gi",
    ),
    "[AGE>89]",
  ],
  [new RegExp(`\\b(?:(?:${MONTH})[\\s,]+(?:the\\s+)?(?:${ORDINAL})|(?:${ORDINAL})\\s+of\\s+(?:${MONTH}))\\b`, "gi"), "[DATE]"],
  [new RegExp(`\\bnineteen[\\s-]+(?:${TENS}|ninety|oh)(?:[\\s-]+(?:${DIGIT}))?\\b`, "gi"), "[DATE]"],
  [new RegExp(`\\b(?:${DIGIT}|oh)(?:[\\s,-]+(?:${DIGIT}|oh)){3,}\\b`, "gi"), "[ID]"],
];
/** The rest of a date the de-identifier cut short: "[DATE] fourth sixty two", but not the age in "[DATE] sixty two year old"
 * nor the "two" of "[DATE] two IVs". */
const DATE_REST = new RegExp(
  `(\\[DATE\\](?:[\\s,]+(?:(?:of|the)\\s+)?(?:${ORDINAL}|\\[DATE\\])(?![a-z]))*)((?:[\\s,-]+(?:${DIGIT}|${TENS}|${TEENS}|ninety)(?![a-z]))*)`,
  "gi",
);
const MEASURE = /^[\s-]*(?:y|mo|w(?:ee)?k|day|g(?:a|auge)?\b|kg|m[cg]|ml|[fr]\b|(?:fe)?male|(?:wo)?man)/i;
const spokenOut = (raw: string) =>
  SPOKEN.reduce((t, [re, tag]) => t.replace(re, tag), raw).replace(
    DATE_REST,
    (all, date: string, rest: string, at: number, text: string) =>
      rest && (MEASURE.test(text.slice(at + all.length)) || (date === "[DATE]" && rest.trim().split(/[\s,-]+/).length < 2))
        ? `[DATE]${rest}`
        : "[DATE]",
  );

/** "heparin 30000", "platelets 85000": thousands beside one of these are a dose or a count. */
const THOUSANDS = /\b(?:heparin|bicarb(?:onate)?|wbcs?|platelets?|plts?)(?: (?:of|was|is|count))*[ :=]*$/i;
/** S-500: five digits or more with no unit beside them may be a record number or a ZIP. Not "1:200000". */
const LONG_NUMBER = /(?<![\d.,/]|\d:)\d{5,}(?![\d/]|[.,]\d| ?(?:units?|u|iu|m?l|mcg|mg|g|k|cells|per)\b| ?%)/gi;

/** Where the staff names stand in `clean`, whichever apostrophe either was typed with. */
function staffIn(clean: string, staff: string[]) {
  const text = oneApostrophe(plainLetters(clean).toLowerCase());
  return staff.flatMap((name) => {
    const n = oneApostrophe(plainLetters(oneSpelling(name.trim())).toLowerCase()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return n ? [...text.matchAll(new RegExp(`(?<!\\p{L})${n}(?!\\p{L})`, "gu"))] : [];
  });
}

/** Units and short forms that stand against a digit and are in none of Gas's lists ("30yom", "HCO3", "ket50"). */
const BESIDE_DIGIT = new Set(
  "yof yom yf ym y/o hrs min mins gm lbs ft cc hz ket paco hco a&ox wko wga ega dm na plt cr".split(" "),
);

/**
 * S-346: the second pass over text that is kept with nobody having read it (services/captureNote.ts). `raw` is what
 * readCapture kept. Every word that none of Gas's lists knows becomes [NAME], and so does a listed first name or
 * eponym that does not stand in a setup's own phrase. Tags, staff names, single letters and the units beside a digit
 * stay; in "62MAli" the M stays with the age. A surname that is also a word ("Stone") stays too:
 * tests/capture-note-s5-1.test.ts counts those.
 */
export function maskUnknownWords(raw: string, staff: string[]): string {
  const clean = spokenOut(raw).replace(LONG_NUMBER, (n, at: number, all: string) => (/000$/.test(n) && THOUSANDS.test(all.slice(Math.max(0, at - 30), at)) ? n : "[ID]"));
  const held = staffIn(clean, staff);
  const words = [
    ...clean.matchAll(
      /\[(?:NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]|(?<=\d)[MF](?=-\p{Lu})|\p{L}(?:[\p{L}\p{M}'’&-]*[\p{L}\p{M}&])?/gu,
    ),
  ];
  const phrase = (i: number) =>
    !!words[i] && !!words[i + 1] && setupPhrase(words[i][0], words[i + 1][0]);
  const cut = words.filter((m, i) => {
    const [w] = m;
    const [start, end] = [m.index, m.index + w.length];
    const digit = /\d/.test(clean[start - 1] ?? "") || /\d/.test(clean[end] ?? "");
    // One Chinese or Korean character is a whole surname.
    if (w[0] === "[" || (w.length < 2 && !/[\p{Script=Han}\p{Script=Hangul}]/u.test(w))) return false;
    if (isNumber(w) || (digit && BESIDE_DIGIT.has(w.toLowerCase()))) return false;
    // "3 day old", not the patient Day.
    if (w === "day" && /\d[\s-]$/.test(clean.slice(0, start))) return false;
    if (held.some((h) => start < h.index + h[0].length && end > h.index)) return false;
    // "Ward-TKA": each part is a word Gas knows, but one is a listed name. Not "x-ray" and "post-op".
    const parts = /^(?:\p{L}|post)-/iu.test(w) ? [] : w.split("-");
    const joined = parts.some(
      (p, n) => p.length > 1 && mayBeName(p) && !setupPhrase(parts[n - 1] ?? "", p) && !setupPhrase(p, parts[n + 1] ?? ""),
    );
    return (mayBeName(w) || joined) && !(knownWord(w) && (phrase(i - 1) || phrase(i)));
  });
  let out = clean;
  for (const m of cut.reverse()) {
    // The sex of "62MAli".
    const sex = /\d/.test(clean[m.index - 1] ?? "") ? (/^[MF](?=\p{Lu})/u.exec(m[0])?.[0].length ?? 0) : 0;
    out = `${out.slice(0, m.index + sex)}[NAME]${out.slice(m.index + m[0].length)}`;
  }
  return out;
}
