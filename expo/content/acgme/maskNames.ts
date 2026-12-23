/**
 * What a typed line, a pasted note and an imported procedure cell keep of the text: every name and other identifier the
 * de-identifier, the board reader and the later-names rules find is masked. No I/O.
 */
import { boardAge, boardPatientNames, namesAfterAge, parseBoardLine, sexedAges } from "./board";
import { knownWord, mayBeName, setupPhrase } from "./laterNames";
import { findProcedure } from "./parsePlan";
import { deidentify, findIdentifiers, type Finding, oneApostrophe, oneSpelling, plainLetters } from "../../utils/deidentify";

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

/** Numbers in words, which Gas's lists leave out: without them a spoken age is lost ("Eighteen month old"). "Ninety" and
 * "hundred" are not here: an age over 89 is an identifier. */
const DIGIT = "zero|one|two|three|four|five|six|seven|eight|nine";
const TENS = "twenty|thirty|forty|fifty|sixty|seventy|eighty";
const TEENS = "ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen";
const NUMBER_WORDS = new Set(`${DIGIT}|${TENS}|${TEENS}`.split("|"));
const isNumber = (w: string) => w.toLowerCase().split("-").every((x) => NUMBER_WORDS.has(x));
const ORDINAL =
  `(?:(?:twenty|thirty)[\\s-]+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)|tenth|eleventh|twelfth|` +
  `(?:thir|four|fif|six|seven|eigh|nine)teenth|twentieth|thirtieth`;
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

/** Dates the de-identifier misses: a month in lower case or all capitals with its day or year ("march 4 1962",
 * "04-mar-62", "4th of march"), and figures with the day first or dots ("25/12/1962", "4.3.62"). "May" is also a verb, so
 * alone it needs a year, "4th", or the end of a phrase. Runs on the typed text, before a reader takes half of a date. */
const MON =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])";
const MAY = "may(?![a-z])";
const ORDINAL_DAY = `(?:\\d{1,2}(?:st|nd|rd|th)|(?:${ORDINAL}))(?![a-z])`;
const DAY = `(?:${ORDINAL_DAY}|\\d{1,2}(?!\\d)|(?:${TEENS}|${DIGIT})(?![a-z]))`;
const YEAR =
  `(?:(?:19|20)\\d{2}(?!\\d)|\\d{2}(?!\\d)|` +
  `(?:nineteen|twenty|two[ -]thousand(?:[ -]and)?)(?:[ -]+(?:oh|${DIGIT}|${TEENS}|${TENS}|ninety)(?![a-z])){1,2})`;
/** Not "march 4 62M", "dec 8 mg". */
const NO_UNIT = "(?!\\w|\\.\\d|[ -]?(?:mg|mcg|ml|cc|kg|g|units?|yo|y\\/?o?|yrs?|years?|mos?|months?|[mf])\\b)";
const FIRST = "(?<![\\w.]|\\b(?:asa|bmi|ef|or|rm|room|class) )(?:the )?";
const DATES = [
  `${FIRST}${DAY}[ ./-]*(?:of )?(?:${MON}|${MAY})[ ,./'’-]*${YEAR}${NO_UNIT}`,
  `\\b(?:${MON}|${MAY})[ ,./-]*(?:the )?${DAY}[ ,./'’-]*${YEAR}${NO_UNIT}`,
  `${FIRST}(?:${DAY}[ ./-]*(?:of )?${MON}|${ORDINAL_DAY} (?:of )?${MAY})`,
  `(?<!\\w)(?:(?:(?:19|20)\\d{2}[ ./-]+)?${MON}[ ,./'’-]*(?:the )?${DAY}|${MAY} (?:the )?(?:${ORDINAL_DAY}|\\d{1,2}(?=\\s*(?:[,.;\\n]|$))))${NO_UNIT}`,
  `\\b(?:${MON}|${MAY})[ ,./'’-]*(?:of )?(?:19|20)\\d{2}(?!\\d)`,
  "(?<![\\w./-])(?:\\d{1,2}([./-])\\d{1,2}\\1(?:19|20)?\\d{2}|(?:19|20)\\d{2}([./-])\\d{1,2}\\2\\d{1,2})(?![\\w/-]|\\.\\d)",
].map((re) => new RegExp(re, "gi"));
export const maskDates = (typed: string) => DATES.reduce((t, re) => t.replace(re, "[DATE]"), typed);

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
  const clean = spokenOut(raw);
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
