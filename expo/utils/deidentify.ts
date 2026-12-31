/**
 * E-02: on-device de-identification (ADR-002 §4), pure TypeScript so it runs the same on iOS, Android and web.
 * Targets HIPAA Safe Harbor identifiers that can appear in typed or pasted clinical text. Recall comes first: a few
 * clinical tokens may be flagged and the resident can restore them on the review screen (E-04); a missed identifier
 * cannot be taken back. Measured on a golden set in E-03 before any network feature ships (D-09).
 *
 * Not covered here, by design: photos and biometrics (text only), and free-text names without a cue word (no title,
 * "patient", "name:"; "for" only before a listed first name and a surname, S-640) or a shape (an age and sex after it, a
 * "Last, First" row); the native NLTagger person-name pass (ADR-002 §4) adds those on device later.
 *
 * L-18 (P-07, high): names typed in capitals ("JOHN SMITH 45M"), in lower case after a cue ("pt john smith, 45 yo")
 * and as "Last, First" before an age ("Smith, John 45M") are found by a word-by-word pass after the patterns
 * (`extraNames`), measured on tests/fixtures/deid-l18.json written before the change.
 */
import { clinicalShape, isClinical } from "./clinicalWords";
import { everydayWords } from "./everydayWords";
import { caseForms, eponyms, gasWords, signWords } from "./gasWords";
import { drugGiven, givenNames, givenWords, surnameWords } from "./givenNames";
import { namedPlace } from "./namedPlaces";
import { isProcedureWord } from "./procedureWords";
import { drugWords, setupWords } from "./setupWords";

export type IdentifierType =
  "NAME" | "ID" | "DATE" | "AGE>89" | "CONTACT" | "PLACE";
export type Finding = {
  type: IdentifierType;
  text: string;
  start: number;
  end: number;
};

const MONTHS =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
/**
 * One capitalised name word. E-03e: an inner capital counts when it follows a lowercase letter or an apostrophe
 * ("McDonald", "DeShawn", "O’Brien", "D'Angelo", "MacNeil-Ortiz"), so the whole surname is removed; one after a
 * capital does not, so "IVs" or "ETTs" are not names. Shared with the board's own name rules (content/acgme/board.ts).
 */
export const NAME_WORD =
  "[A-Z](?:[a-z]+|(?=['’][A-Za-z]))(?:['’][A-Z]?[a-z]+|(?<=[a-z])[A-Z][a-z]+)*(?:-[A-Z]?[a-z]+(?:['’][A-Z]?[a-z]+|(?<=[a-z])[A-Z][a-z]+)*)*";
/** S-455: the text as the name rules below read it, letter for letter the same length: an accented letter or a loose
 * accent becomes a plain "e", so "Muñoz" and "José" are whole words to rules that know A to Z. Not its own base letter:
 * "Colón" would read as "colon". The operations and diseases with an accent (Kienböck, Ménière, Sjögren) stay as typed. */
export function plainLetters(text: string): string {
  if (!/[^\x00-\x7f]/.test(text)) return text;
  return text
    .replace(/\p{L}+/gu, (word) =>
      /^(?:kienböck|ménière|sjögren|broström)$/i.test(word)
        ? word
        : word.replace(/[\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u02af\u1e00-\u1eff]/g, (c) => (c === c.toLowerCase() ? "e" : "E")),
    )
    .replace(/[\u0300-\u036f]+/g, (run, at: number, all: string) => {
      const before = all.slice(Math.max(0, at - 6), at);
      const next = all[at + run.length] ?? "";
      // A letter alone keeps its accent: "c̄" is "with".
      if (!/[A-Za-z]$/.test(before) || !/[A-Za-z][\u0300-\u036f]*[A-Za-z]$/.test(before) && !/[A-Za-z]/.test(next)) return run;
      const upper = /[A-Z]$/.test(before) && (/[A-Z]/.test(next) || /[A-Z][\u0300-\u036f]*[A-Z]$/.test(before));
      return (upper ? "E" : "e").repeat(run.length);
    })
    .replace(OTHER_APOSTROPHE, "’")
    .replace(/[\u2010\u2011]/g, "-");
}
const OTHER_APOSTROPHE = /[\u02bb\u02bc\u2018\u2032`´](?<=\p{L}\p{M}*.)(?=\p{L})/gu;
/** S-460: every kind of apostrophe as one, letter for letter, to compare a typed name with a saved staff name. */
export const oneApostrophe = (text: string): string => text.replace(OTHER_APOSTROPHE, "’").replace(/'/g, "’");
/** Each letter without its accent, letter for letter: "Muñoz" is typed "Munoz" too, and "Müller" is no "Meller" (S-480). */
export const baseLetters = (text: string): string =>
  oneApostrophe(text).replace(/[^\x00-\x7f’]/g, (c) => ({ ø: "o", Ø: "O", ł: "l", Ł: "L", đ: "d", Đ: "D" })[c] ?? c.normalize("NFD")[0]);
/** A saved staff name as it is looked for in a text: "Dr Lee x5521" is Lee (S-665). */
export const staffName = (name: string): string =>
  baseLetters(name.trim()).toLowerCase().replace(/^(?:dr|prof)\b\.?\s*(?=\p{L})/u, "").replace(/(?<=\p{L}{2}),?\s+(?:x|ext|pager|pgr|phone|cell)\b\W*\d.*$|(?<=\p{L}{2}),?\s+x?\d{3,}$/u, "");
/** S-455: typed text with each accent on its letter, whichever keyboard wrote it, and one kind of apostrophe and hyphen
 * inside a word. The readers call it first, so a name has one spelling in all of them. S-460: a long run of blanks,
 * which is slow to read, becomes two spaces (the board reads those as a column gap) or one tab. */
export const oneSpelling = (typed: string): string =>
  spelled(typed.replace(/[^\S\r\n]{3,}/g, (run) => (run.includes("\t") ? "\t" : "  ")))
    // "KIM-62M-TKA": one word that is not the case keeps a dash, which tells laterNames.ts that a name stands there.
    .replace(JOINED_AGE, (all, left: string, age: string, right: string, at: number, line: string) =>
      isSize(age) && (TUBE.test(left) || (TUBE.test(right) && (isCaseWord(left) || isClinical(left)))) ? all : `${left}${isCaseWord(left) || isClinical(left) || /\p{L}[^\n]*$/u.test(line.slice(Math.max(0, at - 40), at)) ? " " : " - "}${age} `)
    .replace(GLUED_NAME, (all, age: string, word: string, at: number, line: string) => (staysGlued(age, word, line.slice(0, at), line.slice(at + all.length + word.length)) ? all : `${age} `));
/** S-460: "TELLEZ-71F-CABG": hyphens that join the age and the sex to a word on both sides part them, as a blank does. S-771: "62MAli TKA"
 * and "62MSMITH TKA" too. */
const GLUED_NAME = /(?<![\p{L}\d./-])(\d{1,3}[MF])(?=(\p{L}{2,}))/gu;
const JOINED_AGE = /(?<![\p{L}\p{M}\d'’-])(\p{L}[\p{L}'’]+)-(\d{1,3} ?(?:[MF]|y\/?o ?[MF]?))-(?=(\p{L}[\p{L}'’&]*))/giu;
/** Tubes, sheaths, veins and sides with a French size: "Cordis-9F-RIJ", "14FSheath", "DLT-37F-left". No tube is over 40. */
const TUBE =
  /^(?:cordis|e?sheath\w*|introducer|dlt|ett|foley|coude|council|multi\w*|three|triport|silastic|silicone|latex|angio\w*|arrow|cath\w*|tube|chest|ct|drain|blake|swan|pigtail|picc|cvc|cvl|cvp|mac|trialysis|quinton|shiley|hickman|broviac|port|perm\w*|triple|double|single|lumen|ngt?|ogt?|ngtube|salem|dobhoff|peg|stent|ureteral|nephro\w*|impella|ecmo|cannula|dilator|vascath|quad|[rl]ij|[rl]sc|[rl]cfv|[rl]fv|[rl]fem\w*|ij|sc|fem\w*|ax\w*|radial|art\w*|vein|left|right|bilat\w*|[lr])$/i;
const isSize = (age: string): boolean => /f$/i.test(age) && parseInt(age, 10) <= 40;
/** A unit or the sex in letters: "5MLS", "62MALE", "10MIN", "16FR". The first letter was read as the sex. */
const UNIT = /^(?:m(?:ale?s?|an|cgs?|gs?|e?q|ls?|l\/.*|mol|mhg|ms?|ins?|inutes?|onths?|os?|hz|illion|eds?)|f(?:r|rench|t|eet|oot|emales?|em))$/i;
/** An age and its sex anywhere: beside one, "18F" is a size. */
const ANOTHER_AGE = /(?<![\w./-])\d{1,3}\s?-?(?:[MF]\b|y\/?o|yrs?\b|years?\b|mos?\b|months?\b)/i;
/** What stays joined to "62M": the rest of a unit, a catheter after its size, and any word after a size where the line gives an age.
 * Robinson and Jackson are a catheter and a drain too, but not where the number opens the line. */
const staysGlued = (age: string, word: string, before: string, after: string): boolean =>
  UNIT.test(age.slice(-1) + word) ||
  // "62MRI", "45FNB": one word, not a name. In one kind of letters a name has three or more.
  (!/^\p{Lu}\p{Ll}{2}/u.test(word) && (word.length < 3 || isKnown(age.slice(-1) + word))) ||
  (isSize(age) && (TUBE.test(word) || ANOTHER_AGE.test(before) || ANOTHER_AGE.test(after) || /^\s+(?:drain|cath\w*|tube|sheath)\b/i.test(after) || (/^(?:robinson|jackson)$/i.test(word) && /\p{L}/u.test(before))));
const spelled = (text: string): string =>
  /[^\x00-\x7f]|`/.test(text)
    ? text
        .normalize("NFC")
        .replace(/İ/g, "I")
        // An accent no single letter holds ("ọ̀").
        .replace(/(?<=\p{L}{2})\p{M}+|(?<=\p{L})\p{M}+(?=\p{L})/gu, "")
        .replace(OTHER_APOSTROPHE, "’")
        .replace(/[\u2010\u2011]/g, "-")
    : text;
const NAME = `${NAME_WORD}(?:\\s+${NAME_WORD}){0,2}`;
/** E-03b: one capitalised word ("Delgado", "Nguyen-Tran", "O’Brien"). */
const NW = NAME_WORD;
/** Titles are handled by the cue rule above; a shape rule must not start on one. */
const NOT_TITLE = "(?!(?:Mr|Mrs|Ms|Miss|Mx|Dr)\\b)";
/** "Priya is a 42 yo", "Kim is 45F": whoever this stands after is the patient. */
const IS_AGED = /^\s+(?:is|was)\s+(?:an?\s+\d{1,3}[- ](?:years?|yrs?|months?|mos?|weeks?|wks?|days?)[- ]old|(?:an?\s+)?\d{1,3}[- ]?(?:yo|y\/o|y\.o))(?:[MFmf]\b|\b)/;
/** The same words are said of a thing: "Foley is 16 F", "Headache is 3 days old". */
const MAY_BE_AGED = /^\s+(?:is|was)\s+(?:an?\s+)?(\d{1,3})[- ]?(?:(?:years?|yrs?|months?|mos?|weeks?|wks?|days?)[- ]old|[MFmf])\b/;
/** Names of catheters and drains, which are left out of Gas's words because each is a surname too. No list says that they
 * are things, and none is over 36 French. */
const CATHETER = /^(?:swan|blake|cook|hickman|shiley|argyle)$/i;
/** A word of the case or of every day, "Foley" and "Stone" among them; not "Lee". */
const isThing = (w: string) =>
  CATHETER.test(w) || (isKnown(w) && !((surnameWords.has(w) || WORD_SURNAME.has(w)) && ![NOT_NAME, everydayWords, gasWords, setupWords].some((list) => list.has(w)) && !isClinical(w) && !isProcedureWord(w)));
/** Whether `name` is a person of whom `after` gives the age. A thing is one only where it is a surname too and the number is
 * too large for a size: "Stone is 45F". */
export function isAged(name: string, after: string): boolean {
  if (IS_AGED.test(after)) return true;
  const size = MAY_BE_AGED.exec(after)?.[1];
  if (!size) return false;
  const words = name.toLowerCase().split(/[\s,.]+/).filter(Boolean);
  const last = words.at(-1) ?? "";
  return words.some((w) => !isThing(w)) || (Number(size) > 36 && (CATHETER.test(last) || surnameWords.has(last) || WORD_SURNAME.has(last)));
}
const PERSON_CUES =
  "[Ww]ith|[Bb]y|[Ii]s|[Ss]aw|[Ss]ee|[Ss]een|[Cc]alled|[Cc]all|[Vv]isited|[Ss]on|[Dd]aughter|[Ww]ife|[Hh]usband|[Mm]other|[Ff]ather|[Ss]ister|[Bb]rother|[Pp]artner|[Ff]riend|" +
  // S-817: the relative's own name goes and the word for the relative stays: "Niece Example will drive home".
  "(?:[Ss]tep|[Gg]rand|[Gg]od)-?(?:son|daughter|mother|father|mom|dad|sister|brother|ma|pa|niece|nephew)|[Nn]iece|[Nn]ephew|[Aa]unt(?:ie)?|[Uu]ncle|[Cc]ousin|[Ss]ibling|[Ss]pouse|[Ff]ianc[eé]e?";
const DATE_CUES =
  "[Oo]n|[Tt]o|[Ff]rom|[Ss]ince|[Uu]ntil|[Tt]ill|[Bb]y|[Ss]cheduled|[Ss]urgery|[Aa]dmitted|[Dd]ischarged|[Ee]xtubated|[Ii]ntubated|[Ss]een|[Dd]ated|[Dd]ate|[Dd]os|[Oo]p";

/** Numbers in words, for the dates below and for the kept note's spoken numbers (content/acgme/maskNames.ts). */
export const DIGIT = "zero|one|two|three|four|five|six|seven|eight|nine";
export const TENS = "twenty|thirty|forty|fifty|sixty|seventy|eighty";
export const TEENS = "ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen";
export const ORDINAL =
  `(?:(?:twenty|thirty)[\\s-]+)?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)|tenth|eleventh|twelfth|` +
  `(?:thir|four|fif|six|seven|eigh|nine)teenth|twentieth|thirtieth`;

/** S-498: dates in any letter case and order: a month with its day or year ("march 4 1962", "04-mar-62", "4th of march",
 * "July '62"), and figures with the day first, dots, or spaces and long dashes between ("25/12/1962", "4.3.62",
 * "03 / 14 / 1962"), also with the year first. "May" is also a verb, so alone it needs a year, "4th", or the end of a phrase. */
const MON =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?![a-z])";
const MAY = "may(?![a-z])";
const NTH = "\\d{1,2}(?:st|nd|rd|th)(?![a-z])";
const ORDINAL_DAY = `(?:${NTH}|(?:${ORDINAL})(?![a-z]))`;
const DAY = `(?:${ORDINAL_DAY}|\\d{1,2}(?!\\d)|(?:${TEENS}|${DIGIT})(?![a-z]))`;
/** Before the month a day is 1 to 31: not "HR 94 dec to 80". */
const DAY_FIRST = `(?:${ORDINAL_DAY}|(?:0?[1-9]|[12]\\d|3[01])(?!\\d)|(?:${TEENS}|${DIGIT})(?![a-z]))`;
const YEAR =
  `(?:(?:19|20)\\d{2}(?!\\d)|\\d{2}(?!\\d)|` +
  `(?:nineteen|twenty|two[ -]thousand(?:[ -]and)?)(?:[ -]+(?:oh|${DIGIT}|${TEENS}|${TENS}|ninety)(?![a-z])){1,2})`;
const DOSE = " ?(?:mg|mcg|ml|cc|l|kg|cm|mm|units?)\\b";
const SEX = "(?:(?:fe)?male|(?:wo)?man)";
/** Not "march 4 62M", "dec 8 mg". */
const NO_UNIT = "(?!\\w|\\.\\d|[ -]?(?:mg|mcg|ml|cc|kg|g|units?|yo|y\\/?o?|yrs?|years?|mos?|months?|[mf])\\b)";
/** Nor the time, pressure or age in "march 4 12:30", "march 4 90/60", "march 4 45 male". */
const SHORT_YEAR = `${YEAR}${NO_UNIT}(?![:/–-]\\d| ?%| ?(?:[ap]m|cm|mm|lbs?|gauge|min|bpm|${SEX})\\b)`;
/** "march 4 1962 F": a year in full is no age. */
const FULL_YEAR = `(?:19|20)\\d{2}(?!\\w|\\.\\d|${DOSE})`;
/** The first letters a day can have, so the slower look back runs only there. */
const FIRST = "(?=[\\dtfsen])(?<![\\w./]|\\b(?:asa|bmi|ef|or|rm|room|class) )(?:the )?";
const PHRASE_END = "(?=\\s*(?:[,.;\\n]|$))";
const DATES = [
  `${FIRST}${DAY_FIRST}[ ./-]*(?:of )?(?:${MON}|${MAY})[ ,./'’-]*(?:${FULL_YEAR}|${SHORT_YEAR})`,
  `\\b(?:${MON}|${MAY})[ ,./-]*(?:the )?${DAY}[ ,./'’-]*(?:${FULL_YEAR}|${SHORT_YEAR})`,
  // Not "zofran 4 dec 8 mg", "PEEP 5 dec to 3", nor "the second may be difficult".
  `${FIRST}(?:${DAY_FIRST}[ ./-]*(?:of )?${MON}(?! ?\\d+(?:\\.\\d+)?${DOSE}| to \\d)|${ORDINAL_DAY} of ${MAY}|${ORDINAL_DAY} ${MAY}${PHRASE_END})`,
  `(?<!\\w)(?:(?:(?:19|20)\\d{2}[ ./-]+)?${MON}[ ,./'’-]*(?:the )?${DAY}|${MAY} (?:the )?(?:${NTH}|(?:${ORDINAL}|\\d{1,2})${PHRASE_END}))${NO_UNIT}(?!:\\d)`,
  `\\b(?:${MON}|${MAY})[ ,./'’-]*(?:of )?(?:19|20)\\d{2}(?!\\d)`,
].map((re) => new RegExp(re, "gi"));
/** A day and a month in either order, so "20-30-40" is a range. Not from the minutes of "07:30 - 09 - 30". */
const DAY_MONTH =
  "(?<!\\d:)(?=(?:(?:0?[1-9]|[12]\\d|3[01])\\D{1,3}(?:0?[1-9]|1[0-2])|(?:0?[1-9]|1[0-2])\\D{1,3}(?:0?[1-9]|[12]\\d|3[01]))(?!\\d))";
const FIGURES = [
  `(?=\\d)(?<![\\w./-])${DAY_MONTH}\\d{1,2}([./-])\\d{1,2}\\1(?:19|20)?\\d{2}(?![\\w/%-]|\\.\\d)`,
  `(?<![\\w./-])(?:19|20)\\d{2}([./-])\\d{1,2}\\1\\d{1,2}(?![\\w/-]|\\.\\d)`,
  `(?=\\d)(?<![\\w./–—-])${DAY_MONTH}\\d{1,2} ?([/–—-]) ?\\d{1,2} ?\\1 ?(?:19|20)?\\d{2}(?! ?[/–—-]\\d|[\\w%]|\\.\\d|${DOSE})`,
  `(?<![\\w./–—-])(?:19|20)\\d{2} ?([/–—-]) ?${DAY_MONTH}\\d{1,2} ?\\1 ?\\d{1,2}(?! ?[/–—-]\\d|[\\w%]|\\.\\d|${DOSE})`,
].map((re) => new RegExp(re, "gi"));
const HAS_MONTH = new RegExp(`(?<![a-z])(?:${MON}|${MAY})`, "i");
const HAS_FIGURES = /\d ?[./–—-] ?\d{1,2} ?[./–—-] ?\d/;
const datePatterns = (text: string): RegExp[] => [
  ...(HAS_MONTH.test(text) ? DATES : []),
  ...(HAS_FIGURES.test(text) ? FIGURES : []),
];

const MEASURE =
  "hr|pulse|ox|map|cpp|icp|cvp|m?pap|pcwp|sats?|[sp][ap]?o2|o2|rr|[sd]?bp|nibp|systolic|diastolic|et ?co2|p?a?co2|glucose|sugar|bg|bs|fsbg|" +
  "na|sodium|cl|chloride|cr|crcl|e?gfr|bun|lactate|hgb|hb|hct|plts?|platelets|wbc|ldl|act|alt|ast|ebl|uop|tv|vt|flows?|peak|peep|rate|psv?|bis|" +
  "wt|weigh(?:s|t|ing)?|[it]bw|bmi|temp|tmax|tcurrent|temperature|fio2|fev1|[lr]?v?ef|tourniquet|" +
  "pip|pplat|plateau|svv|ppv|pvi|ci|svr|pvr|sc?vo2|pasp|rvsp|inr|ptt|bnp|qtc";
const VITAL = `${MEASURE}|heart rate|ht|height|t|pump|line|para|gravida|iv|heart|room|rm|bed|bay`;
const DRUG =
  "roc|sux|succ|vec|prop|propofol|fent|remi|precedex|dilaudid|morphine|methadone|ket|etomidate|versed|lido|bupi|ropi|mepi|exparel|" +
  "neo|epi|norepi|vaso\\w*|levo\\w*|mag|magnesium|suga|sugammadex|gent|vanc|ancef|cef\\w+|clinda|heparin|protamine|insulin|lantus|glargine|lispro|\\w+sone|" +
  "solumedrol|lasix|txa|toradol|tramadol|tylenol|gabapentin|celecoxib|celebrex|dex|dexamethasone|zofran|sevo|nitrous|" +
  "\\w+(?:caine|curium|curonium|choline|zolam|tanil|tanyl|lol|zolin|mycin|micin|cillin|setron|dipine|tropine|amine|phrine|drine|flurane|idine|" +
  "orphone|codone|mide|profen|stigmine|rolac|parin|minophen|pime|penem|floxacin|azole|zepam|pressin)";
/** What a number stands beside when it is a value. */
const VALUE = new RegExp(`^(?:${VITAL}|${DRUG})$`, "i");
/** Joining words that clinicalWords.ts lists, and the operating room. */
const JOINING = /^(?:or|of|for|with|and|the|to|in|on)$/i;
const procedureWord = (w: string | undefined) => !!w && isClinical(w) && !VALUE.test(w) && !JOINING.test(w);
const lastWord = (before: string) => /[a-z][a-z0-9&-]*$/i.exec(before)?.[0];
/** Where a new fact begins: the start of a line or phrase, an ASA class, or after a procedure word or one of `cues`.
 * Elsewhere the word before a number may be anything the number measures. */
function factStarts(text: string, at: number, cues: RegExp): boolean {
  const near = text.slice(Math.max(0, at - 40), at);
  const before = near.replace(/[\s–—-]+$/, "");
  return (
    !before ||
    /[,;.(|•]$/.test(before) ||
    near.slice(before.length).includes("\n") ||
    /\basa ?[1-6] ?e?$/i.test(before) ||
    cues.test(before) ||
    procedureWord(lastWord(before))
  );
}
const DATE_CUE =
  "\\b(?:on|since|until|till|scheduled|surgery|admitted|discharged|seen|done|dated?|dos|dob|born|b(?:irth ?)?da(?:y|te)|today|tomorrow|yesterday)";
const AFTER_CUE = new RegExp(`${DATE_CUE}$`, "i");
const DATE_AFTER = new RegExp(`(?:${DATE_CUE}|\\d ?(?:[mf]|yo)|\\[(?:DATE|ID|AGE>89)\\]|\uE000)$`, "i");

const VENT_WORDS =
  "bi-?pap|cpap|nip?pv|niv|avaps|aprv|asv|simv|prvc|cmv|hfjv|ac|[pv]cv?|psv?|(?:pressure|volume) (?:support|control)|vent(?:ilat(?:or|ed))?|" +
  "intubated|trach|spontaneous|peep|rate|rr|settings?|fio2|[ie]pap|trilogy";
/** "vent 14/6/44", "dilaudid PCA 20/10/30", "labetalol 5 - 10 - 20", "levels 10 - 11 - 12". */
const SETTING = new RegExp(`\\b(?:${VENT_WORDS}|pca|pcea|pieb|levels?|ribs?|doses?|glucose|${DRUG})(?:[ :=]|\\b(?:at|of|on|to|is|was|set|settings?|demand)\\b)*$`, "i");
/** `words` in the same phrase before the numbers, or closing the phrase before them ("bipap (15/5/40)"), or just after. */
const beside = (words: string): [RegExp, RegExp] => [
  new RegExp(`\\b(?:${words})\\b(?:[^,;(\\n]*|(?: [\\w-]+)? ?[,(] ?)$`, "i"),
  new RegExp(`^\\)?(?: [\\w-]+){0,2} (?:${words})\\b`, "i"),
];
const VENT = beside(VENT_WORDS);
const ON_SETTING = /(?<!\b(?:seen|done|dated?|admitted|discharged|scheduled|surgery) )\bon $/i;
const BIRTH = /\bb\. ?on $|\bturned \d+ on $|\b(?:born|birth\w*|b-?day|d\.? ?o\.? ?b)\b|\[DATE\][^,;.\n]*$/i;
/** "polio on 14/2/50 vent dependent since": the day something happened. */
const SINCE = /^,? ?(?:chronic\w* )?(?:vent\w*|trach\w*)[ -](?:dependent|since)/i;
const PRESSURE = beside("m?pap?s?|pasp|rvs?p|[lr][av]|[lr]hc|swan|pcwp|paop|wedge|pulm(?:onary)?|pressures?|abp|a-?line|art(?:erial)?(?: line)?|cvp");
/** Three numbers with a two-digit year may be a setting (inspiratory, expiratory, FiO2) or a pressure with its mean. */
function isFigureDate(text: string, start: number, match: string): boolean {
  const [a, b, c] = match.split(/\D+/).map(Number);
  if (/\d{4}/.test(match)) return true;
  const before = text.slice(Math.max(0, start - 40), start);
  const near = ([left, right]: [RegExp, RegExp]) => left.test(before) || right.test(text.slice(start + match.length, start + match.length + 40));
  // "ex lap on 15/5/40 vent": no month is over 12, and no recent year ends in 30 or more.
  const event = BIRTH.test(text.slice(Math.max(0, start - 120), start)) || SINCE.test(text.slice(start + match.length, start + match.length + 40));
  if (ON_SETTING.test(before) && !event && a > 12 && a > b && c >= 30 && c % 5 === 0 && near(VENT)) return false;
  if (AFTER_CUE.test(before.trimEnd())) return true;
  if ((c <= 60 || c % 5 === 0) && SETTING.test(before)) return false;
  if (a > b && ((c >= 20 && c % 5 === 0) || [21, 24, 28].includes(c)) && near(VENT)) return false;
  return !(a >= c && c >= b && near(PRESSURE));
}

/** "Dec" is also "decreased" ("PEEP 10 dec 5") and Decadron ("zofran 4 and dec 8"), and "APR" is an operation. Sure only
 * with a year in full, "25th", "of dec", "'62" or one separator ("25dec62"). */
const TWO_MEANINGS = /(?<![a-z])(?:dec|apr)(?![a-z])/i;
const SURE_MONTH = new RegExp(
  `(?:19|20)\\d\\d|\\d(?:st|nd|rd|th)|\\b(?:${ORDINAL})\\b|of (?:dec|apr)|(?:dec|apr) ?['’]|\\d([./-]?)(?:dec|apr)\\1\\d\\d$`,
  "i",
);
const doubtful = (match: string) => TWO_MEANINGS.test(match) && !SURE_MONTH.test(match);
/** "dec 4-8 mg", "dec 40%", "dec 8 IV", "12 dec from baseline". */
const NOT_DAY = new RegExp(
  `^(?: ?(?:[-–]|to) ?\\d+(?:\\.\\d+)?)?(?:${DOSE}| ?%| ?(?:milligrams?|micrograms?|mics?|percent|points?|fr|french|gauge|hours?|hrs?|min|ivp?|im|po)\\b)`,
  "i",
);
const VALUE_NEAR = new RegExp(`\\b(?:${MEASURE}|${DRUG}|gtts?|drips?|infusions?|settings?|dose|oxytocin|pit(?:ocin)?|milrinone|(?:func|frac|satura|ventila|sensa)tion|perfusion|tension|vision)(?![a-z])|\\d(?: ?%|${DOSE})`, "i");
const DRUG_NEAR = new RegExp(`\\b(?:${DRUG}|ponv|nausea|antiemetics?|scop\\w*|\\w+pitant|patch|induction|block)(?![a-z])`, "i");
/** "DOS: dec 8", not "done: dec 8, zofran 4". */
const DAY_LABEL = /\b(?:dos|dob|dated?|surgery|scheduled|admitted|discharged|seen) ?[:=]$/i;
/** After "scheduled: dec 4": a dose, not a day. */
const DOSE_TIMES = /^ ?(?:q ?\d|[bt]\.?i\.?d|qid|daily|at ind)/i;
/** After "surgery: APR 2": the operation and a count, not a day. */
const COUNTED = /^ ?(?:(?:large|small)(?: bore)? |art(?:erial)? |central )?(?:p?ivs?|a?-?lines?|ett|units?|u|h|of)\b/i;
/** A whole line of a drug list, with its dose, or its heading: "2. roc 50", "PONV ppx:", "adductor canal 20 mL 0.5% ropi". */
const DRUG_LINE = new RegExp(
  `^\\s*(?:[-–•*]\\s*|\\d{1,2}[.)]\\s*)?(?:(?:${DRUG}|scop(?:olamine)?|\\w+pitant)(?: patch|(?: patch)?[ :]*\\d+(?:\\.\\d+)?(?:${DOSE}| ?%)?)(?: (?:iv|im|po|sl|gtt|bolus))?|` +
    `(?:ponv|nausea|antiemetics?|induction|drugs|meds)(?: (?:ppx|prophylaxis|drugs|meds))? ?:|(?:[a-z]+ ){1,3}\\d+ ?ml (?:of )?(?:\\d*\\.?\\d+ ?% ?)?(?:${DRUG}))\\s*$`,
  "i",
);
/** "cool to 28, dec 26": a number that is no class, room or age. */
const NUMBER_LAST = /(?<![\w./-]|\b(?:asa|or|rm|room|class|age|aged) ?)\d{1,3}$/i;
/** After a day no month in short is: "sept 10 mm", "SEP 20%", "oct 2 L nc", "mar 2 doses". */
const MEASURED = /^(?: ?(?:[-–]|to) ?\d+)?(?: ?%| ?(?:mm|cm|mg|mcg|microns?|doses?|l(?:\/min| nc| o2| oxygen))\b)/i;
/** `kept`: the kept note, which no one reads first, loses the doubtful ones too, as before S-498. */
function isDate(text: string, start: number, match: string, kept: boolean): boolean {
  if (/^\d[^a-z]*$/i.test(match)) return isFigureDate(text, start, match);
  if (!doubtful(match)) {
    // "per MAR 10 oxycodone": the medication record.
    if (!kept && /^mar\b/i.test(match) && /\b(?:per|see) $/i.test(text.slice(Math.max(0, start - 5), start))) return false;
    return !(/^[a-z]+ \d{1,2}$/i.test(match) && MEASURED.test(text.slice(start + match.length, start + match.length + 20)));
  }
  const line = text.slice(Math.max(0, start - 200), start);
  const before = line.slice(line.lastIndexOf("\n") + 1).trimEnd();
  const after = /^[^\n]*/.exec(text.slice(start + match.length, start + match.length + 200))![0];
  const numbers = (match.match(/\d+/g) ?? ["0"]).map(Number);
  const last = numbers.at(-1)!;
  const monthLast = /(?:dec|apr)$/i.test(match);
  if (NOT_DAY.test(after) || (monthLast && /^ (?:from|by|to)\b/i.test(after))) return false;
  if (last > 31 && new RegExp(`^ ${SEX}\\b`, "i").test(after)) return false;
  const april = /apr/i.test(match);
  const day = Math.min(...numbers);
  // What a dose of Decadron, or a count of lines or hours after an APR, can be.
  const small = day <= 12 || day === 16 || day === 20;
  const phrase = before.slice(-80).replace(/[\s,;(]+$/, "").split(/[,;]/).at(-1)!;
  const value = !april && (VALUE_NEAR.test(phrase) || NUMBER_LAST.test(phrase) || VALUE.test(lastWord(before) ?? ""));
  // "dob 25 dec 12", "4 dec 62", "dec 4 62", not "EF dec 30-35".
  const label = DAY_LABEL.exec(before)?.[0];
  // "surgery: APR, 2 PIVs": the abdominoperineal resection. Under DOS, DOB or a date label it is April.
  const operation = april && !monthLast && numbers.length === 1 && !/^d/i.test(label ?? "") && (/,| [-–—] /.test(match) || COUNTED.test(after));
  if (AFTER_CUE.test(before) || (label && !operation && !DOSE_TIMES.test(after)) || (numbers.length > 1 && last > 31 && numbers[0] <= 31 && !(value && /^dec/i.test(match)))) return true;
  const alone = /^\s*(?:[,.;)|]|$)/.test(after);
  // A list with one drug on each line: "dec 8" under "roc 50". Under any other line, a blank one or none it can be
  // the day, and "8 dec" or "dec 8 12" is no dose anywhere.
  const above = line.split("\n").at(-2) ?? "";
  const listed = alone && /^dec ?\d{1,2}$/i.test(match) && /^\s*(?:[-–•*]|\d{1,2}[.)])?$/.test(before) && DRUG_LINE.test(above);
  const drug = !april && small && (listed || DRUG_NEAR.test(`${before}\n${after}`));
  if (kept) return !(drug || (value && (small || day > 31 || !/[,;(]$/.test(before))));
  if (value || drug || /\[NAME\]$/.test(before)) return false;
  if (small) return alone && /(?:^|[,;.(|•])$/.test(before);
  return (alone || !(monthLast ? /\s/ : /,/).test(match)) && factStarts(text, start, DATE_AFTER);
}
/** For the kept note, on the typed text, before a reader takes half of a date. */
export const maskDates = (typed: string) =>
  datePatterns(typed).reduce(
    (t, re) => t.replace(re, (m, ...rest) => (isDate(t, rest.find((x) => typeof x === "number")!, m, true) ? "[DATE]" : m)),
    typed,
  );

/** S-500: a record number after its label, with "is", "-", "=", "#" or ":" between. A label that is also an everyday
 * word (chart, visit, record) needs "number" or "#" before a short number, a year or a time: "last visit 2019". */
const ID_LINK = "(?:\\s*(?:numbers?\\b|num\\b|no\\b\\.?|id\\b|is\\b|was\\b|ends?\\b|ending\\b|in\\b|with\\b|[#:=–—-]))";
// S-572: a social security number is whole whatever follows it: "SSN 642-66-4583 G. Smith" is not in grams.
const ID_VALUE = `(?:\\d{3}-\\d\\d-\\d{4}(?!\\w)|(?=[A-Z]{0,4}-?\\d)(?:\\d{1,3}(?:[ -]\\d{2,4}${NO_UNIT}(?! ${SEX}))+|[A-Z0-9-]*\\d{3}[A-Z0-9-]*)${NO_UNIT})`;
const RECORD_NUMBERS = [
  `\\b(?:MRN?#|(?:MRN|SSN|FIN|CSN)(?![a-z])|(?:(?:medical |med |hospital )?rec(?:ord)?|chart|visit|account|acct|encounter|hosp(?:ital)?)(?:\\.?\\s*(?:numbers?|num|no|id)\\b\\.?|\\s*#)|(?:patient|pt)['’]?s? id\\b)${ID_LINK}{0,3}\\s*${ID_VALUE}`,
  // The label stays, as before: "chart [ID] reviewed".
  `(?=[A-Z]{0,3}-?\\d{4})(?<=\\b(?:record|chart|visit|account|acct|encounter|id)\\b${ID_LINK}{0,2}\\s*)(?!(?:(?:19|20)\\d{2}|(?:[01]\\d|2[0-3])[0-5]\\d)(?!\\d))[A-Z]{0,3}-?\\d{4,}${NO_UNIT}(?! (?:ebl|uop|urine|crystalloids?|colloid|fluids?|albumin|lr|ns)\\b)`,
  `\\blast (?:four|4)\\b(?: (?:digits|of|the|ssn|mrn|social)\\b)*${ID_LINK}?\\s*\\d{4}${NO_UNIT}`,
].map((re) => new RegExp(re, "gi"));

/** S-500: an age over 89 with hyphens or the sex as a word: "94-yo", "94-y-o", "94 y.o.", "94yowm", "94 y female". */
const OLD = "(?:9\\d|1[0-4]\\d)";
const OLD_BEFORE = "(?<![\\w.]|\\d ?[-–/] ?)";
const OLD_YO = new RegExp(
  `${OLD_BEFORE}${OLD}[^\\S\\n]*[–—-]?[^\\S\\n]*(?:y[ ./-]{0,2}o(?:[a-z]?[mf])?(?![a-z])\\.?|(?:years?|yrs?|y)[ -]*${SEX}\\b)`,
  "gi",
);
/** Beside the sex alone an age ends at 109: "110 male" is a weight or a room. */
const OLD_BARE = "(?:9\\d|10\\d)";
/** "94 female" and "female 94" look like a room, a weight or a vital beside the sex: isOldAge decides. */
const OLD_SEX = new RegExp(`${OLD_BEFORE}${OLD_BARE}(?:[^\\S\\n]*|-)${SEX}\\b(?! hours?\\b)`, "gi");
const SEX_THEN_OLD = new RegExp(`\\b${SEX} ${OLD_BARE}(?![\\w%/]|\\.\\d| ?[-–] ?\\d)`, "gi");
/** "F 92" as a fact of its own (S-772). */
const LETTER_THEN_OLD = new RegExp(`(?<![\\w/'’-])[MF] ${OLD_BARE}(?![\\w%/]|\\.\\d| ?[-–] ?\\d)`, "g");
/** The weight in "45 yo female 100", not "asa 3 female 94". */
const AGED = /(?<![\w./-]|\basa ?)\d{1,3} ?-?(?:yo|y\/o|y\.o\.|y|yrs?|years?|mos?|months?)?(?:[ -]old)?,? $/i;
const RELATIVE = "son|daughter|wife|husband|spouse|sister|brother|mother|father|partner";
const NOT_RELATIVE = `(?<!\\b(?:${RELATIVE})(?: is| aged?)?,? )`;
const YOUNG = "(?<![\\w./-])[1-8]?\\d(?:\\.\\d)?";
const IN_WORDS = `(?<![\\w-])(?:(?:${TENS})(?:[ -](?:${DIGIT}))?|${TEENS}|${DIGIT})`;
const LENGTH = "(?<!\\b(?:x|for|past|last|over|in|after|since|about|every|next|within|until|smok\\w*|hx|history|dm|t[12]dm|htn|copd|osa|a ?fib|cad|chf|esrd|dialysis|than) ?)";
const NOT_SINCE = "(?! ?(?:ago|hx|history|post|prior|pack|since|of|out|later|smok\\w*|s\\/p|old|x|with|on|dialysis|status)\\b)";
/** The patient's own age under 90, however short, which makes the other number a room, a weight or a value. Not a time ("3 mo
 * ago", "smoker 40 y", "2 week old fracture"), a size ("10 F chest tube"), a height ("fell 3 M") or a relative's age. */
const YOUNGER = new RegExp(
  [
    `${NOT_RELATIVE}(?:${YOUNG}|1\\/2|${IN_WORDS})[ -]?(?:y[ ./-]{0,2}o(?:[a-z]?[mf])?(?![a-z])|wo\\b|(?:years?|yrs?|y)[ -]old\\b)(?! (?:${RELATIVE})\\b)`,
    `${NOT_RELATIVE}(?:${YOUNG}|${IN_WORDS})[ -]?(?:months?|mos?|weeks?|wks?|days?)[ -]old\\b(?! (?:\\w+ )?(?:${RELATIVE}|fracture|fx|wound|injury|graft|implant)\\b)`,
    `${NOT_RELATIVE}${LENGTH}${YOUNG}[ -]?(?:y|yrs?|years?|mo|mos|mths?|months?|wks?|weeks?)(?:[mf])?(?![a-z])${NOT_SINCE}`,
    `${NOT_RELATIVE}(?<!\\b(?:at|since|from|until|before|after|by) )(?:${YOUNG}|${IN_WORDS})[ -]?(?:y|yrs?|years?|mos?|months?|wks?|weeks?|days?) of age\\b`,
    `${NOT_RELATIVE}\\bage[ds]?[ :=]*[1-8]?\\d(?![\\d%])`,
    `${NOT_RELATIVE}(?<!\\b(?:fell|fall|from|of|to|temp|t) ?)${YOUNG} ?[/|,]? ?(?:[mf]|${SEX})(?![a-z&/])(?! ?(?:foley|chest|ct|tube|sheath|cath\\w*|introducer|[no]gt?|drain|pigtail|dlt|ett|picc|cvc|swan|cordis|fall|high|height|${RELATIVE})\\b)`,
    `(?<![\\w./-])[mf] ?/? ?[1-8]\\d(?![\\d/%.]|${DOSE})`,
    // No one over 89 has these.
    "\\b(?:c-?section|cesarean|labor|cerclage|pregnant|gravida|g\\d ?p\\d|pyloromyotomy|gastroschisis)\\b",
    "\\b(?:newborn|neonat\\w*|infant|toddler|pre?emie|preterm|pa?ediatric|peds)\\b",
  ].join("|"),
  "i",
);
/** Right after the match: "101 male child", "101 male 3 d", "101 female 45 lap chole". */
const YOUNGER_NEXT = /^\s*,? ?(?:child|kid|boy|girl|baby|teen\w*|adolescent|dol\b|\d{1,2} ?(?:d|days?|w)\b(?! ?(?:ago|post|of|since|s\/p)\b))/i;
/** An age typed next to the match is the patient's, whatever follows it: "101 male 8y with OSA", "101 male, about 45 y".
 * Under 30, "5 years s/p CABG" is a time since. */
const LONG_AGO = "ago|since|prior|post|pack|out|later|smok\\w*|(?:hx|history) of|on (?:dialysis|hd)|of(?! age)";
const YOUNGER_BESIDE = new RegExp(
  `^[\\s,(]*(?:about |approx\\.? |~ ?)?(?:[3-8]\\d[ -]?(?:y|yrs?|years?)(?! ?(?:${LONG_AGO})\\b)|(?:${YOUNG}|${IN_WORDS})[ -]?(?:(?:y|yrs?|years?)(?! ?(?:${LONG_AGO}|s\\/p|status(?! (?:asthm|epilep)))\\b)|(?:mos?|mths?|months?|wks?|weeks?)(?![ -]?(?:${LONG_AGO}|old|on|hx|history|status|s\\/p)\\b)))(?![a-z])`,
  "i",
);
const AGE_NEXT = /^,? ?\(?[2-8]\d(?:(?=\s*(?:[,.;)\n]|$))| ([a-z][a-z0-9&-]*))/i;
/** The words that name an operation, not how or on whom it is done. */
const namesCase = (part: string) =>
  (part.match(/[a-z][a-z0-9&-]*/gi) ?? []).some((w) => procedureWord(w) && !/^(?:asa|osa|bmi|ga|mac|lma|ett|cse|geta|gett|spinal|epidural|general|sedation|left|right|lt|rt|pt|patient|case|dm|htn|cad|chf|copd|npo)$/i.test(w));
/** Also after a finished value or a date: "roc 50 mg 94 female", "HR 80 94 female", "march 4 94 female". */
const PERSON_BEFORE = new RegExp(
  `(?:\\b(?:pt|patient|an?|this|elderly|frail)|\\d(?:${DOSE}| ?%|\\/\\d+)|\\b(?:${MON}|${MAY}) \\d{1,2}|\\[(?:DATE|ID)\\]|\uE000|` +
    `\\b(?:room air|on ra)|\\b(?:hr|map|sats?|spo2|${DRUG}) \\d{1,3})$`,
  "i",
);
const LAST_NAME = new RegExp(`(?<![\\w'’-])(${NAME_WORD}),?\\s*$`);
const TITLED = /\b(?:mrs?|ms|miss)\.? [a-z'’-]+,? $/i;

function isOldAge(text: string, start: number, end: number, sexFirst: boolean, anyYounger: () => boolean): boolean {
  const near = text.slice(Math.max(0, start - 200), start);
  const far = text.slice(end, end + 200);
  // The case it stands in: its line, to a semicolon.
  const before = near.slice(Math.max(near.lastIndexOf("\n"), near.lastIndexOf(";")) + 1);
  const after = /^[^\n;]*/.exec(far)![0];
  if (!(sexFirst ? endsAge(after) : startsAge(text, start, end, before))) return false;
  if (sexFirst && AGED.test(before.slice(-20))) return false;
  if (/^[MF] /.test(text.slice(start)) && !factStarts(text, start, PERSON_BEFORE)) return false;
  const young = anyYounger();
  if ((young && (YOUNGER.test(before) || YOUNGER.test(after))) || YOUNGER_NEXT.test(far) || YOUNGER_BESIDE.test(far)) return false;
  const next = AGE_NEXT.exec(far);
  if (!sexFirst && next && (!next[1] || procedureWord(next[1]))) return false;
  if (!young) return true;
  // An age on another line is this patient's, unless each line names its own operation.
  const own = () => namesCase(before) || namesCase(after);
  return ![...near.slice(0, near.length - before.length).split(/[\n;]/), ...far.slice(after.length).split(/[\n;]/)].some(
    (part) => YOUNGER.test(part) && !(namesCase(part) && own()),
  );
}
const endsAge = (after: string) =>
  /^\s*(?:[,.)|]|$)/.test(after) ||
  /^ (?:for|with|w\/|s\/p|here|who|scheduled|presents|presenting|undergoing|having|fell|ex)(?![a-z])/i.test(after) ||
  procedureWord(/^ ([a-z][a-z0-9&-]*)/i.exec(after)?.[1]);
function startsAge(text: string, start: number, end: number, before: string): boolean {
  // "IR 101 male", "labor 101 female".
  if (/^1/.test(text.slice(start)) && /\b(?:cath|ir|ep|gi|endo|mri|ct|labor|l&d|[pn]?icu|pacu|preop|clinic|unit|floor|ward|suite) $/i.test(before)) return false;
  // "PONV: 94 female", not "HR: 94 female" (S-740).
  const label = /([a-z][a-z0-9&-]*)\s*:\s*$/i.exec(before)?.[1];
  if (label && !VALUE.test(label) && !/^(?:rm|room|bed|unit|case|time|vitals?|ga|goal)$/i.test(label)) return true;
  // "94-female" is no room.
  if (/^\d+-/.test(text.slice(start, end)) || TITLED.test(before.slice(-40))) return true;
  // "Ada Okafor 94 female": a name may stand between.
  for (let at = start, words = 0; words < 4; words++) {
    if (factStarts(text, at, PERSON_BEFORE)) return true;
    const name = LAST_NAME.exec(text.slice(Math.max(start - before.length, at - 60), at));
    if (!name || !nameCandidate(name[1]) || VALUE.test(name[1])) return false;
    at -= name[0].length;
  }
  return false;
}

/** Ordered: earlier patterns win when matches overlap. */
/** W-03g: short-form ages over 89; see the pattern list. */
const SHORT_AGE =
  /\b(?:(?:9\d|1[0-4]\d)\s*(?:y(?:o|rs?)?\.?\s*)?(?:\|\s*)?[MF]\b|age\s*:?\s*(?:9\d|1[0-4]\d)\b)/gi;
/** A temperature cue just before a number: "T 99F", "Tmax 101 F", "febrile to 102F", "fever 103 F", "set to 104 F". */
const TEMP_CUE =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at)\s*:?\s*$/i;

/** S-772: "walks 100 m", "MAP goal 90 m", "101 F overnight" and "92 f/u" are no age. */
export const isReading = (text: string, start: number, end: number): boolean =>
  (/m$/i.test(text.slice(start, end)) && /\b(?:walk(?:s|ed|ing)?|runs?|ran|swims?|distance|goal|target)(?:\s+(?:about|only|up to|under|over|of|~))?\s*[:<>~]?\s*$/i.test(text.slice(Math.max(0, start - 28), start))) ||
  (/^\d{2,3} ?F$/.test(text.slice(start, end)) && /^\s*(?:overnight(?! (?:obs|stay|adm))|last night|fever|temp)/i.test(text.slice(end, end + 20))) ||
  /^\/(?:u|s|h|hr|min)\b/i.test(text.slice(end, end + 5));

/** Six digits or more with no label, in groups or not. */
const BARE_NUMBER = /(?<!\b1:)\b\d(?:[\s-]?\d){5,}\b/g;
const AGE_FOLLOWS = /^[\s-]?(?:[MF]\b|(?:yo|y\/o|y\.o|yrs?|years?|y|mos?|months?|fe?male|male)(?![a-z]))/i;
/** "Priya is a 45-year-old", "Kayleigh D'Angelo is a 34 yo": a name (up to three words, E-03e) before an age description
 * (isAged; pronouns and "Next is a 42 yo F" excluded). */
const AGED_NAME = new RegExp(
  `\\b(?!(?:She|He|They|It|This|That|Patient|Pt|Who|Here|There|Next|Case|First|Second|Last|Baby|Infant|Newborn|Mother|Mom|Temp|Temperature|Age)\\b)${NW}(?:\\s+${NW}){0,2}(?=\\s+(?:is|was)\\s+(?:an?\\s+)?\\d{1,3}[- ]?[a-zA-Z])`,
  "g",
);
/** `shape`: the rule goes by the shape of the text alone, so words of the case at either end are no part of the name (S-427). */
const patterns: [type: IdentifierType, re: RegExp, shape?: true][] = [
  // Labelled identifiers and dates of birth. V-D52u (run 144): the cue must end its word, or the case-insensitive "DOB"
  // swallows any word that starts with it ("dobutamine" came back as a date of birth) and "born" swallows "borne".
  // E-03f review: a month name glued to the cue ("DOBJan 3, 1950") is still a date of birth.
  [
    "DATE",
    /\b(?:DOB|date of birth|birth ?date|born(?!\s+(?:(?:before|after|at)\s+\d{2}(?:\s?[+.\/]\s?\d)?[ -]?w|(?:by|via|with|preterm|premature\w*|term)\b))(?: on)?)(?:(?![A-Za-z])|(?=(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)))\s*(?:is\b|was\b|[:#=–—-])?\s*[^\s,;]+(?:\s+\d{1,2},?\s+\d{2,4})?/gi,
  ],
  // Spelled out only with dots or in capitals: "do b/l TAP blocks" is an order.
  [
    "DATE",
    /\b(?:[Dd]\. ?[Oo]\. ?[Bb]\b(?!\/ ?[LlRrSs]\b)\.?|D O B\b)\s*(?:is\b|was\b|[:#=–—-])?\s*[^\s,;]+(?:\s+\d{1,2},?\s+\d{2,4})?/g,
  ],
  ["DATE", /\bbirthday\s*(?:is|was|on|[:=–—-])?\s*\d{1,2} ?[/.–—-] ?\d{1,2}\b/gi],
  ...RECORD_NUMBERS.map((re): [IdentifierType, RegExp] => ["ID", re]),
  [
    "ID",
    // The cue must end its word: "finger" is not FIN, "encountered" is not Encounter; "MRN12345" still matches.
    /\b(?:MRN|MR#|FIN|CSN|Acct|Account|Encounter|SSN|Medicaid|Medicare|Policy|Member ID|NPI)(?![a-z])\s*(?:no\.?|number|#)?\s*[:#]?\s*[A-Z0-9-]{3,}/gi,
  ],
  // L-19: vehicle plates and device serial numbers after their label, which stays ("license plate [ID]", "SN: [ID]").
  [
    "ID",
    /(?<=\b(?:(?:licen[cs]e\s+)?plate|serial|S\/N|SN)(?:\s+(?:no\.?|number|#))?\s*[:#]?\s*)(?=[A-Z0-9-]*\d)[A-Z0-9][A-Z0-9-]{3,}\b/g,
  ],
  // Contacts
  ["CONTACT", /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g],
  ["CONTACT", /\bhttps?:\/\/\S+|\bwww\.\S+/gi],
  ["CONTACT", /\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
  // The 1 before an area code stands by itself: it is no last digit of a record number ("3344551 (555) 123-4567").
  ["CONTACT", /(?:(?<!\d)\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g],
  // Dates (every element except a year alone)
  // L-19: month and year ("12/2026", "03/2025", "Dec 2024", "March 2026"); a year alone stays.
  // Not the tail of a full date ("06/02/1977" is matched whole below).
  ["DATE", /(?<![\d/])\b(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}\b(?!\/)/g],
  ["DATE", new RegExp(`\\b${MONTHS}\\.?,?\\s+(?:19|20)\\d{2}\\b`, "g")],
  [
    "DATE",
    /\b(?:0?[1-9]|1[0-2])[/-](?:0?[1-9]|[12]\d|3[01])[/-](?:\d{4}|\d{2})\b/g,
  ],
  ["DATE", /\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g],
  [
    "DATE",
    new RegExp(
      `\\b${MONTHS}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b`,
      "g",
    ),
  ],
  [
    "DATE",
    new RegExp(
      `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS}\\.?(?:,?\\s+\\d{4})?\\b`,
      "g",
    ),
  ],
  // Ages over 89
  [
    "AGE>89",
    /\b(?:9\d|1[0-4]\d)\s*(?:-?\s*(?:years?|yrs?|y)\s*-?\s*old|y\/?o|yo)\b/gi,
  ],
  // W-03g: an age over 89 in a board's short forms ("94F", "pt 91 M", "95yoF", "94 y F", "93 | F", "Age 97"). A
  // whole-number Fahrenheit temperature looks the same ("Tmax 101 F"), so a match right after a temperature cue is
  // dropped in findIdentifiers (TEMP_CUE).
  ["AGE>89", SHORT_AGE],
  ["AGE>89", OLD_YO],
  // S-772: "ninety two year old", "one hundred and one yo".
  ["AGE>89", new RegExp(`\\b(?:ninety(?:[ -](?:${DIGIT}))?|(?:one|a)[ -]hundred(?:[ -](?:and[ -])?(?:${DIGIT}))?)[ -](?:(?:years?|yrs?|y)[ -]old|y\\/?o)\\b`, "gi")],
  // L-19: a named hospital or clinic ("Springfield General Hospital", "St. Agnes Hospital", "Lakeview Health Clinic");
  // the town in its name is a place smaller than a state.
  [
    "PLACE",
    /\b(?:St\.?\s+)?(?:[A-Z][a-z]+(?:['’]s)?\s+){1,4}(?:Hospital|Medical Cent(?:er|re)|Health Cent(?:er|re)|Clinic|Infirmary|Health System)\b/g,
  ],
  // Places: street addresses, ZIP after a state or label. S-034d: a board time before a staff word, "Dr" and a
  // capitalised name ("0730 Attending Dr. Example", "0730 Staff Dr Example") is not read as "... Drive". Only that
  // shape: a staff word is otherwise an ordinary street word ("123 Staff Rd", "1200 Anesthesia Dr, Springfield").
  [
    "PLACE",
    /\b\d{1,6}\s+(?:(?!(?:Attending|Att|Anesthesia|Anesthesiologist|Staff)\s+Dr\.?\s+[A-Z])[A-Z][a-z]+\s+){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Way|Ct|Court|Pl|Place|Hwy|Highway)\b\.?/g,
  ],
  [
    "PLACE",
    /\b(?:[A-Z]{2}\s+|ZIP\s*:?\s*|zip code\s*:?\s*)\d{5}(?:-\d{4})?\b/g,
  ],
  // Names after a cue
  ["NAME", new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Mx|Dr)\\.?\\s+${NAME}`, "g")],
  [
    "NAME",
    new RegExp(
      `\\b(?:[Pp]atient [Nn]ame|[Pp]atient|[Pp]t|[Nn]ame)\\s*[:=-]?\\s+${NAME}`,
      "g",
    ),
  ],
  // E-03b: names with no title or cue word, by the shape of the text around them (recall first; a flagged clinical
  // word can be restored on the review screen). NW is one capitalised word, hyphenated surnames included.
  // "Whitaker, Ellen -", "Adeyemi, Tolu |", "Lopez Hernandez, Maria, 88F": a case-list or schedule row.
  [
    "NAME",
    new RegExp(
      `\\b${NW}(?:\\s+${NW})?,\\s+${NW}\\b(?=\\s+[-–—]\\s|\\s*[|;(]|,\\s*\\d|\\s*$)`,
      "g",
    ),
    true,
  ],
  // "Delgado, 54F", "Brooks 72 M", "Kim Nguyen-Tran, 41 y/o": a name right before an age and sex.
  [
    "NAME",
    new RegExp(
      `\\b${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}(?=,?\\s+\\d{1,3}\\s?(?:M|F|yo|y\\/o|y\\.o\\.|years?[- ]old|-year-old)\\b)`,
      "g",
    ),
    true,
  ],
  // "with Henrik", "signed by Rosalind Achterberg", "son Benedikt", "Saw Ingrid Solberg": after a person cue.
  [
    "NAME",
    new RegExp(
      `(?<=\\b(?:${PERSON_CUES})\\s+)${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}\\b(?![\\d₀-₉])`,
      "g",
    ),
    true,
  ],
  ["NAME", AGED_NAME, true],
  // "Mateusz Zielinski (DOB …": a name right before a labelled identifier.
  [
    "NAME",
    new RegExp(
      `\\b${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}(?=\\s*\\((?:DOB|D\\.O\\.B|MRN))`,
      "g",
    ),
    true,
  ],
  // L-19: initials before an age and sex ("J.S. 45M", "pt K.M., 62F", "patient JS 45M"); "M.D." in a sentence stays.
  // Those after a title or "pt" are in extraNames (CUED_INITIALS), with the surname after them.
  [
    "NAME",
    /\b(?:[A-Z]\.\s?){1,3}(?=,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o|years?[- ]old)\b)/g,
  ],
  [
    "NAME",
    /(?<=\b(?:[Pp]t|[Pp]atient|[Nn]ame|Mr|Mrs|Ms|Miss|Mx|Dr)\.?\s*[:=-]?\s*)[A-Z]{2,3}(?=,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o)\b)/g,
  ],
  // L-19: the date words in any letter case ("DOS 3/4", "Surgery date 6/9").
  [
    "DATE",
    /(?<=\b(?:dos|date of surgery|surgery date|date|surgery|op|scheduled|admitted|discharged|seen)\s*:?\s+)(?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])\b(?!\/)/gi,
  ],
  // Month/day without a year after an event word ("on 3/14", "moved to 4/15", "Admitted 10/02"); a bare "4/4" or "1/2"
  // stays, since those are usually clinical (train-of-four, half-normal saline).
  [
    "DATE",
    new RegExp(
      `(?<=\\b(?:${DATE_CUES})\\s+)(?:0?[1-9]|1[0-2])\\/(?:0?[1-9]|[12]\\d|3[01])\\b(?!\\/)`,
      "g",
    ),
  ],
  // Long numbers and codes (record, account, device, serial numbers)
  // Not "epi 1:200000".
  ["ID", BARE_NUMBER],
  [
    "ID",
    /\b(?=[A-Z0-9]*\d[A-Z0-9]*\d[A-Z0-9]*\d[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{8,}\b/g,
  ],
];

/**
 * L-18: words that are never part of a name in these shapes: everyday and clinical words that follow "pt" ("pt denies",
 * "pt has osa") and common anaesthesia acronyms written in capitals ("COPD CHF 70 M", "GETA, BIS"). With isClinical
 * (procedures and sites) they keep the capital and lower-case rules off ordinary clinical text.
 */
const NOT_NAME = new Set(
  (
    "a an the and or of for with without w/o to in on at by from as is was are were has had have be been being " +
    "denies denied reports reported states stated says said presents presented complains here there this that these " +
    "those now no not none yes wants needs needed takes taking took scheduled underwent status post who which will " +
    "would should can could may might also very well alert awake anxious stable unstable obese morbidly female male " +
    "woman man boy girl infant child baby neonate pregnant elderly young old healthy sick sedated intubated extubated " +
    "comfortable pain nausea vomiting uses using used on off due after before since until today tonight tomorrow " +
    "yesterday morning evening night midnight days day weeks week months month years year hours hour mins minutes " +
    "procedure surgery operation plan type date number history hx allergies allergy nka nkda meds medications weight " +
    "height age sex airway difficult easy first last next same other unknown none redacted private room bed " +
    "floor unit ward clinic hospital service team attending resident fellow crna surgeon anesthesia anesthesiologist " +
    "held hold continue continued stopped start started given give gets got received receive " +
    "often usually sometimes always about during under while so if when once quickly still most must becomes become follows follow sits sit speaks stays " +
    "stay movement moving moves factors little positioned positioning reporting breathing spontaneously " +
    "anesthetized supine prone lateral sitting standing lying awake asleep " +
    // Acronyms that appear in capitals next to an age or after "pt" in a plan.
    "asa geta tiva ponv ppx bis ett lma npo prn iv io art cvc picc ng og ekg ecg cxr ct mri echo tee tte copd chf " +
    "htn dm dm1 dm2 t1dm t2dm ckd esrd osa gerd cad afib pe dvt mi cva tia ards aki icu pacu or er ed bmi mg mcg ml " +
    "kg cm ns lr prbc ffp plt cryo inr ptt hgb hct bmp cbc abg vbg map sbp dbp hr rr gcs glp sglt2 ace arb ssri nsaid " +
    "pca tap esp ql peng ipack ra us hiv hcv hbv mrsa vre covid uri pna uti sepsis nsr stemi nstemi cabg pmh psh " +
    "mom mum dad mother father parent parents preemie preemies newborn " +
    "dnr dni full code ssi sob cp lbp ivf ngt foley art-line a-line nerve opioid opioids"
  ).split(" "),
);
const TITLE = /^(?:mr|mrs|ms|miss|mx|dr)$/i;
/** S-817: a relative, also "stepson" and "grand-niece", is said of a person and names none. In capitals or Title case only the
 * joined ones: "Son" is a surname too. */
const KIN = new RegExp(`^(?:(?:step|grand|half|foster|god|great)-?(?:${RELATIVE}|mom|mum|dad|child|niece|nephew|aunt|uncle|ma|pa)|aunt|auntie|uncle|niece|nephew|cousin|twin|fianc[eé]e?|sibling)$`, "i");
const isKin = (w: string) => KIN.test(w) || new RegExp(`^(?:${RELATIVE})$`).test(w);
/** S-817: the unit of "70yo," is no word of a name. */
const AGE_UNIT = /^(?:y|yo|yrs?|years?|mos?|months?|wks?|weeks?|d|days?|old)$/i;
type WordClass = "lower" | "upper";
const wordClass = (w: string): WordClass =>
  /^[a-z]/.test(w) ? "lower" : "upper";
/** A word that may be part of a name here: letters (with ' or -), two or more, not clinical, not a title. */
function nameCandidate(w: string): boolean {
  if (!/^[A-Za-z][A-Za-z'’-]*[A-Za-z]$/.test(w)) return false;
  const k = w.toLowerCase();
  if (NOT_NAME.has(k) || isClinical(k) || TITLE.test(k) || isKin(w)) return false;
  // Capitals with no vowel are acronyms ("CHF", "HTN"), not names.
  if (w === w.toUpperCase() && !/[AEIOUY]/.test(w)) return false;
  return true;
}
const WORD = /[A-Za-z][A-Za-z'’-]*/y;
/** A title ("Mr.", "mrs", "MR.") takes an abbreviation point; "pt", "patient" and "name" take a colon or dash. */
const CUE_ANY =
  /\b(?:(?<title>mr|mrs|ms|miss|mx|dr)\b(?:\.\s*|\s+)|(?<cue>patient name|patient|pt|name)\b(?:\s*[:=-]\s*|\s+))/gi;
/** L-19: initials with their points after a title or "pt": "Mr. T. 80M", "pt. J. Smith", "Mr. - J.". */
const CUED_INITIALS =
  /(?=[A-Z]\.)(?<=\b(?:[Pp]t|[Pp]atient|[Nn]ame|Mr|Mrs|Ms|Miss|Mx|Dr)\.?\s*[:=-]?\s*)(?:[A-Z]\.\s?){1,3}/g;
const AGE_SEX =
  /,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o|y\.o\.|years?[- ]old|-year-old)\b/g;

type Span = [number, number];

/** Words forward from `at`: up to three of one class, with at most one comma after the first ("Lindgren, Sofia"). */
function wordsForward(
  text: string,
  at: number,
): { spans: Span[]; comma: boolean } {
  const spans: Span[] = [];
  let i = at;
  let cls: WordClass | null = null;
  let comma = false;
  while (spans.length < 3) {
    WORD.lastIndex = i;
    const m = WORD.exec(text);
    if (!m || !nameCandidate(m[0])) break;
    const c = wordClass(m[0]);
    if (cls && c !== cls) break;
    cls = c;
    spans.push([m.index, m.index + m[0].length]);
    const gap = /^(\s*,\s*|\s+)/.exec(text.slice(m.index + m[0].length));
    if (!gap) break;
    if (gap[0].includes(",")) {
      if (comma || spans.length !== 1) break;
      comma = true;
    }
    i = m.index + m[0].length + gap[0].length;
  }
  // A trailing comma that led to no second word does not count.
  if (comma && spans.length < 2) comma = false;
  return { spans, comma };
}

/** Words backward from `end`: the same shapes as wordsForward, read right to left. */
function wordsBackward(
  text: string,
  end: number,
): { spans: Span[]; comma: boolean } {
  const spans: Span[] = [];
  let j = end;
  let cls: WordClass | null = null;
  let comma = false;
  while (spans.length < 3) {
    const m = /[A-Za-z][A-Za-z'’-]*$/.exec(text.slice(0, j));
    if (!m || !nameCandidate(m[0]) || (AGE_UNIT.test(m[0]) && /\d[\s-]?$/.test(text.slice(0, m.index)))) break;
    const c = wordClass(m[0]);
    if (cls && c !== cls) break;
    cls = c;
    spans.unshift([m.index, m.index + m[0].length]);
    const gap = /(\s*,\s*|\s+)$/.exec(text.slice(0, m.index));
    if (!gap) break;
    if (gap[0].includes(",")) {
      if (comma || spans.length !== 1) break;
      comma = true;
    }
    j = m.index - gap[0].length;
  }
  if (comma && spans.length < 2) comma = false;
  return { spans, comma };
}

/**
 * S-572: a name beside a record number, phone, e-mail or labelled birth date ("MRN 1234567 J. Smith", "SMITH, JOHN / 555-
 * 123-4567"), and the surname after an initial ("Mr. J. Smith"). Here one word can be a name with no other cue, so a word
 * counts only when no list of Gas's knows it; a word that is also a surname ("Stone") or a first name ("Grace") counts
 * beside another part of the name. Measured on invented lines, part of them in tests/fixtures/names-beside-s572.json.
 */
const NAME_PART =
  /(?<![\p{L}\p{M}\d_])(?:[A-Za-z]\.|(?:Jr|Sr|St)\.|[A-Za-z](?:[A-Za-z'’-]*[A-Za-z])?(?![\p{L}\p{M}\d_₀-₉]))/giu;
const NAME_PARTICLE = /^(?:de|da|del|della|di|du|dos|das|los|las|van|von|der|den|la|le|bin|ibn|al|el|ter|ten|st\.?)$/i;
const NAME_SUFFIX = /^(?:jr\.?|sr\.?|i{2,3}|iv)$/i;
/** Surnames that the lists hold as words, beside those of givenNames.ts. */
export const WORD_SURNAME = new Set(
  (
    "abbott barrett baxter becker bird bolt bond brady buck cash chamber champion church clay coach cotton court craft " +
    "creek day diamond driver duke english field flower flowers fogarty fountain fowler french gate gay glass guest hope horn " +
    "house journey kite lake land law leaf little loan long lord luck marble marine mark market master mayor mcbride " +
    "mccoy merchant moon mount oak olive page park pepper pine pond pool pratt priest queen rain reader rich river " +
    "royal salmon sand seal shell silver singer snow spring stokes storm strange street sweet sword temple trail usher " +
    "gupta caine mccaine lauria luria dauria renaldi " +
    "valley walker washington weather west wheat white wild wind winter wonder young zimmer"
  ).split(" "),
);
let known: Set<string> | undefined;
/** A word one of Gas's lists holds, or with a clinical or, in lower case, an everyday ending. */
export const isKnown = (part: string): boolean => {
  const w = part.toLowerCase().replace("’", "'");
  known ??= new Set(
    [NOT_NAME, everydayWords, gasWords, setupWords, surnameWords, WORD_SURNAME, givenWords, PLACE_STOP, LANGUAGES].flatMap((list) => [...list.keys()]),
  );
  return (
    known.has(w) ||
    isClinical(w) ||
    isProcedureWord(w) ||
    clinicalShape(w) ||
    (part === w && !givenNames.has(w) && /[a-z]{4}(?:ing|ed|[^l]ly)$/.test(w))
  );
};
/** A listed word with a plain ending ("refuses", "facilities"): a word when alone, a surname beside a first name ("Winters"). */
function hasKnownStem(w: string): boolean {
  const stem = /^([a-z]{3,}?)(?:i?es|s|i?ed|ing|ly)$/.exec(w)?.[1];
  return !!stem && !givenNames.has(w) && !givenNames.has(stem) && [stem, `${stem}e`, `${stem}y`].some((x) => known?.has(x));
}
type NamePart = "initial" | "particle" | "suffix" | "name" | "maybe";
function namePart(part: string): NamePart | undefined {
  if (/^[A-Za-z]\.?$/.test(part)) return /^[aixIX]$/.test(part) ? undefined : "initial";
  if (NAME_PARTICLE.test(part)) return "particle";
  if (NAME_SUFFIX.test(part)) return "suffix";
  const word = part.replace(/['’]s$/i, "");
  const w = word.toLowerCase();
  const caps = word === word.toUpperCase();
  // A label of the next identifier, "B-Lynch", "T-tube", "DOACs", "CHF".
  if (/^(?:dob|id|acct)$/.test(w) || TITLE.test(w) || /^[a-z]-/.test(w) || /^[A-Z]{2,}s$/.test(word) || !/[aeiouy]/i.test(word)) return undefined;
  const long = word.split("-").filter((x) => x.length > 2);
  if (isKnown(word) || (w.includes("-") && long.length > 0 && long.every(isKnown)))
    return givenNames.has(w) || surnameWords.has(w) || WORD_SURNAME.has(w) ? "maybe" : undefined;
  return (caps && w.length < 4 && !givenNames.has(w)) || hasKnownStem(w) ? "maybe" : "name";
}
/** What may stand between the name and the identifier, and a label there ("J. Smith cell 555-...", "J. Smith chart 4452"). */
const TOUCHES = /^[\s,;:|/()[\].–—-]*$/;
const LABEL = /(?:\b(?:cell|phone|tel|mobile|home|work|e-?mail|at|chart|record|visit|account|acct|encounter|id)\b[.:]?\s*){1,2}$/i;

/** The words of a name, first name first, without accents, apostrophes, title or degree: "Peñaloza-Rowe, Ada MD" is "ada",
 * "penaloza-rowe". "Do" is a degree only in capitals after a comma, or with points. */
function nameWords(name: string): string[] {
  const words = name
    .replace(/(?:,\s*(?:[Mm]\.?\s?[Dd]|D\.?O|MBBS|P[Hh]\.?\s?D|CRNA|FACS)|\s(?:[Mm]\.[Dd]|D\.O|P[Hh]\.D))\.?(?!\p{L}).*$/u, "")
    .replace(/^([^,]+),(.+)$/, "$2 $1")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
  const all: string[] = oneApostrophe(words).replace(/’s(?!\p{L})|’/gu, "").match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) ?? [];
  while (all.length > 1 && /^(?:dr|doctor)$/.test(all[0])) all.shift();
  while (all.length > 1 && /^(?:md|mbbs|phd|crna|facs)$/.test(all.at(-1)!)) all.pop();
  return all;
}
/** The text as typed, and the kept staff names in words, read only when a name is found. */
type Staff = { typed: string; names: () => string[][] };
/** A kept staff name: its first name, its surname, both in either order, or an initial and the surname: with "Dr." before it,
 * or where the initial is that of the staff name's own first name. "J. Okafor" is not "Ada Okafor". Several staff together
 * ("Okafor, Ngo") stay too, but not a surname alone that is also a first name: "James, Thomas" may be the patient. */
function isStaff([start, end]: Span, { typed, names }: Staff): boolean {
  const parts = (words: string[]) => words.flatMap((w) => w.split("-"));
  const run = parts(nameWords(typed.slice(start, end)));
  const initials = run.filter((w) => w.length === 1);
  const long = run.filter((w) => w.length > 1);
  if (!long.length) return false;
  const holds = (name: string) => name.split("-").every((w) => long.includes(w));
  const doctor = /\b(?:dr|doctor)\.?\s*$/i.test(typed.slice(Math.max(0, start - 8), start));
  const one = names().some((name) => {
    if (!name.some(holds)) return false;
    const all = parts(name);
    if (!long.every((w) => all.includes(w))) return false;
    if (name.length === 1) return holds(name[0]) && (!initials.length || doctor);
    if (holds(name[0])) return holds(name.at(-1)!) || initials.every((i) => name.slice(1).some((w) => w[0] === i));
    return holds(name.at(-1)!) && (!initials.length || initials[0] === name[0][0]);
  });
  if (one) return true;
  const several = names().filter((name) => holds(name.at(-1)!) && (holds(name[0]) || !givenNames.has(name.at(-1)!)));
  const all = parts(several.flat());
  return several.length > 1 && long.every((w) => all.includes(w)) && initials.every((i) => several.some((name) => name[0][0] === i));
}

/** Operations, signs, diseases and devices named after someone, with the words that tell them from a patient with that
 * surname: "Ross procedure", "Miller 2 easy", not "Ross TKA" or "Miller 2 level ACDF". */
export const EPONYM = new RegExp(
  `^(?:${[
    ["ross|norwood|konno|glenn|cox|david|warren", "procedure|operation"],
    ["glenn|warren", "shunt"],
    ["cox|barnes", "maze"],
    ["brooks|gallie", "fusion"],
    ["swanson", "implant"],
    ["horner|turner|hunter|williams|noonan|hurler|pfeiffer|conn", "syndrome"],
    ["conn", "adenoma"],
    ["lambert", "eaton"],
    ["pierre", "robin"],
    ["prader", "willi"],
    ["smith", "(?:(?:and|&) )?nephew"],
    ["graves|addison|wilson", "disease(?![ \\t]+of)"],
    ["addison", "crisis"],
    ["bell", "palsy"],
    ["cantrell", "pentalogy"],
    ["baker", "cyst"],
    ["morton", "neuroma"],
    ["berry", "aneurysms?"],
    ["ewing", "sarcoma"],
    ["mcdonald", "cerclage"],
    ["jones|bennett", "fracture"],
    ["weber", "[abc](?=[ \\t]*(?:$|[\\n,;.)]|ankle|fib|fracture|fx|distal|orif|left|right|[lr]\\b))"],
    ["murphy|moses", "sign(?![ \\t]+out)"],
    ["allen|lachman", "test"],
    ["miller", "blade|[0-4](?=[ \\t]*(?:$|[\\n,;)]|\\.(?!\\d)|easy|grade|view|blade))"],
    ["murphy", "eye"],
    ["cook|hickman", "catheter(?![ \\t]+ablation)"],
    ["swan", "ganz|catheter|floated"],
    ["allen|jackson|wilson", "table|frame|stirrups"],
    ["jackson", "pratt|rees"],
    ["taylor", "spatial"],
    ["hudson", "mask"],
    ["kelly|allis|allen|babcock", "clamps?"],
    ["simpson|elliot", "forceps"],
    ["richardson|thompson", "retractors?"],
    ["harrington", "rods?"],
    ["graham", "patch"],
    ["cooper", "ligament"],
    ["edwards", "sapien"],
    ["blake", "drains?"],
    ["bard", "port"],
    ["austin", "bunionectomy"],
    ["moore|austin moore|thompson", "hemi"],
    ["brooke", "ileostomy(?![ \\t]+(?:takedown|reversal|revision|closure))"],
    ["barnett", "pouch"],
    ["ahmed", "valve(?![ \\t]+(?:re|surgery|leak|thromb))"],
    ["syed", "template"],
    ["craig", "needle[ \\t]+biopsy"],
    ["wise", "pattern"],
    ["millard", "rotation"],
    ["kelly", "plication"],
    ["johnson", "maneuver"],
    ["pena", "procedure"],
    ["ray", "amputations?"],
    ["nancy", "nail(?:s|ing)?"],
    ["von", "langenbeck"],
    ["henry|thompson|gibson|watson[ -]jones", "approach"],
  ]
    .map(([name, after]) => `(?:${name.replace(" ", "[ \\t]+")})(?:['’]s?)?[ \\t]+(?:${after})`)
    .join("|")})(?![\\w:])`,
  "i",
);
/** A germ by the initial of its first word, and short forms written the same way: "Pt E. coli", "T. bili 3", "A. fib". */
const NOT_INITIAL =
  /^(?:e\.[ \t]?(?:coli|faecalis)|c\.[ \t]?(?:diff|difficile|albicans)|s\.[ \t]?(?:aureus|epidermidis|pneumoniae|pyogenes)|k\.[ \t]?pneumoniae|h\.[ \t]?pylori|p\.[ \t]?aeruginosa|[td]\.[ \t]?bili|a\.[ \t]?fib)(?!\w)/i;
/** The same with no point, and a rhythm, a blood type or a test: "Pt V tach arrest", "pt O neg", "Pt E coli UTI". With a
 * point it is still an initial ("Pt V. Tach"). */
const NO_INITIAL =
  /^(?:e[ \t](?:coli|faecalis|faecium|cloacae)|c[ \t](?:diff?|difficile|albicans|perfringens)|[ns][ \t](?:aureus|epidermidis|pneumo(?:niae)?|pyogenes|meningitidis)|k[ \t]pneumo(?:niae)?|h[ \t](?:pylori|flu|influenzae)|p[ \t](?:aerug(?:inosa)?|mirabilis|mitrale)|m[ \t](?:spike|chesti)|[td][ \t]bili|v[ \t](?:tach|fib)|a[ \t](?:fib|flutter)|[abo][ \t](?:pos|neg)|d[ \t]dimer|b[ \t](?:natriuretic|lynch(?=[ \t]+(?:sutures?|stitch)))|n[ \t]acetylcysteine)(?![\w'’-])/i;
/** After "Mr." or "name:" it is a person: "Mr. E Coli". Not after "MR" or "MS" in capitals, a valve or a disease. */
const TITLE_BEFORE = /\b(?:M(?:rs?|s|iss|x)|mrs|name)\b[.\s:=-]*$/;
const noInitial = (text: string, at: number): boolean =>
  NO_INITIAL.test(text.slice(at, at + 24)) && !TITLE_BEFORE.test(text.slice(Math.max(0, at - 12), at));
/** Operations named after someone that have a word before the name: "Ivor Lewis", "bidirectional Glenn". */
const EPONYM_BEFORE = /(?:\bivor[ \t]+(?=lewis\b)|\bbidirectional[ \t]+(?=glenn\b)|\bpentalogy of[ \t]+(?=cantrell\b)|\bcollett (?:and|&)[ \t]+(?=edwards\b)|\bmodified[ \t]+(?=dunn\b))/;

/** The name that starts at `at`, or with `back` ends there: up to three words with their initials, on one line. */
function nameBeside(text: string, at: number, back: boolean, staff: Staff): Span | null {
  const from = back ? Math.max(0, at - 90) : at;
  const near = back ? text.slice(from, at).replace(LABEL, "") : text.slice(at, at + 90);
  const parts = back ? [...near.matchAll(NAME_PART)].reverse() : near.matchAll(NAME_PART);
  const run: { w: string; start: number; end: number; kind: NamePart }[] = [];
  let edge = back ? near.length : 0;
  let comma = false;
  const words = () => run.filter((p) => p.kind === "name" || p.kind === "maybe");
  for (const m of parts) {
    const [start, end] = [m.index, m.index + m[0].length];
    const gap = back ? near.slice(end, edge) : near.slice(edge, start);
    if (!(run.length ? /^,?[ \t]*$/ : TOUCHES).test(gap)) break;
    const kind = namePart(m[0]);
    if (!kind) break;
    const p = { w: m[0], start, end, kind };
    if (run.length && gap.startsWith(",") && p.kind !== "suffix") {
      if (comma || words().length > (back ? 2 : 1)) break;
      comma = true;
    }
    if (p.kind === "name" || p.kind === "maybe") {
      const [first] = words();
      if (first && wordClass(first.w) !== wordClass(p.w)) break;
      const count = words().length;
      if (count === 3) break;
      if (count > 1 && staff.names().length) {
        const [surname] = nameWords(staff.typed.slice(from + start, from + end));
        if (staff.names().some((name) => name.at(-1) === surname)) break;
      }
    }
    run.push(p);
    edge = back ? p.start : p.end;
  }
  if (back) run.reverse();
  // A word Gas knows needs the rest of a name beside it: two of a word no list has, a listed first name and a capital, or
  // an initial. "R Long finger" has a side, not an initial.
  const isName = (all: typeof run): boolean => {
    if (all.every((p) => p.kind === "name")) return true;
    const capital = wordClass(all[0].w) === "upper";
    if (all.length === 1) return capital && run.some((p) => p.kind === "initial" && !/^[LR]$/.test(p.w));
    return [all.some((p) => p.kind === "name"), all.some((p) => givenNames.has(p.w.toLowerCase())), capital].filter(Boolean).length > 1;
  };
  // "Stone removal" after a whole name, "to" before a surname, "R TKA" after one, and a particle with no surname are not
  // the name.
  for (let was = -1; was !== run.length; ) {
    was = run.length;
    const outer = back ? run[0] : run.at(-1);
    const last = run.at(-1);
    const all = words();
    if (outer?.kind === "maybe" && (all.length > 2 || (all.length > 1 && !isName(all)))) run.splice(run.indexOf(outer), 1);
    else if (run[0]?.kind === "suffix") run.shift();
    else if (last && ((last.kind === "particle" && !(all.length && /^[A-Z][a-z]/.test(last.w))) || (/^[A-Za-z]$/.test(last.w) && !comma))) run.pop();
  }
  if (!words().length || !isName(words())) return null;
  const span: Span = [from + run[0].start, from + run.at(-1)!.end];
  const typed = text.slice(span[0], span[1] + 30);
  if (EPONYM.test(typed) || NOT_INITIAL.test(typed) || noInitial(text, span[0])) return null;
  const line = text.slice(Math.max(0, span[0] - 16), span[1]);
  return new RegExp(`(?:${EPONYM_BEFORE.source})[a-z]+$`, "i").test(line) ? null : span;
}

/** S-626, S-631: the name after one of these is the patient's, also when it is a saved attending's ("patient Lee for TKA"). */
export const PATIENT_CUE = /\b(?:pt|patient|mr|mrs|ms|miss|mx)\b[\s:.,=-]*(?:name\b[\s:=-]*)?$/i;
/** Not where "patient" ends its own clause: "talked to patient. Lee to place it", "discussed with patient: Lee agrees";
 * "seen with patient - Lee for TKA" is still the patient. */
const CLAUSE_ENDED = /(?:\p{L}[ \t]+patient[ \t]*\.|\bwith[ \t]+(?:the[ \t]+)?(?:pt|patient)[ \t]*[:–—-])\s*$/iu;
export const patientBefore = (before: string, after: string): boolean =>
  PATIENT_CUE.test(before) && (!CLAUSE_ENDED.test(before) || /^[ \t]+for\b/i.test(after));
/** S-640: after these words a first name and a surname are the patient's with no age beside them ("TKA for Maria Gomez",
 * "re Gomez, Maria"). Whom someone covers, relieves or takes a call for is staff. */
const NAME_AFTER = /(?<![\p{L}\p{N}’'-])(?:for|on|of|re|about)(?:[ \t]*:)?[ \t]+(?=\p{L})/giu;
export const STAFF_DUTY = /\b(?:cover(?:s|ed|ing|age)?|relie(?:f|ves?|ved|ving)|calls?|swap(?:s|ped|ping)?|shifts?|breaks?|lunch|pag(?:e[sd]?|ing)|sub(?:s|bing)?|(?:fill|stand)(?:s|ing)? in)[ \t]+for:?[ \t]+$/i;
/** "Maria Gomez, CRNA", not "Maria Gomez, RN Kim to help"; "DO" and "PA" only where the phrase ends or a small word follows: "GOMEZ, DO NOT WAKE". */
export const DEGREE_AFTER = /^,?[ \t]*\(?(?:(?:M\.?D|C?RNA|SRNA|RN|NP|md|c?rna|srna|rn|np)\b(?!-|[ \t]+\p{Lu}\p{Ll})|(?:M\.?D\.?,?[ \t]*Ph\.?D|PA-C|AA-C|APRN|DNP|MBBS)\b|(?:D\.?O|PA)\.?(?=[ \t]*(?:$|[\n,;:)]|(?:to|at|will|wants|asks)\b)))/u;
/** Signs, operations, dyes and makers that read as a first name and a surname. */
export const NOT_A_PATIENT = new RegExp(
  "^(?:austin (?:flint|moore (?:hemi(?:arthroplasty)?|prosthes[ie]s|stem))|bernard soulier|mason allen (?:sutures?|stitch(?:es)?|repair)|lance adams (?:myoclonus|syndrome)|roy camille (?:plates?|screws?)|marcus gunn|rose bengal|frank starling|charles bonnet|tommy john|lou gehrig|kirby bauer|russell (?:viper|silver)|dawn phenomenon|" +
    "morgan mikhail|marshall marchetti|lloyd davies|joel cohen (?:incision|technique)|denis browne? (?:pouch|splint)|ross konno|glenn kawashima|eden lange|" +
    "watson jones|palmer point|ellis van creveld|carl zeiss|henry schein|marie strumpell|hans rudolph (?:valve|mask)|martin gruber anastomos[ie]s)\\b",
  "i",
);
/** What such a name belongs to: "Grant Hopkins syndrome", "Ruth Paul Tower". */
const NAMED_NOUN =
  /^[ \t]+(?:(?:syndrome|disease|leads|sign|murmur|pupil|technique|maneuver|classification|criteria|blade|clamp|retractor|forceps|stirrups|equation|curve)\b|(?:Pavilion|Tower|Building|Campus|Wing|Cent(?:er|re)|Children[’']?s|Memorial|University)\b)/;
const NO_NAME = /^(?:the|an?|left|right|this|that|two|three|review|her|his|my)[ \t]/i;
function namesAfterWord(text: string, staff: Staff): Span[] {
  const out: Span[] = [];
  for (const m of text.matchAll(NAME_AFTER)) {
    const at = m.index + m[0].length;
    // Most of these words open no name, so a first name is looked for before the slower reading.
    if (NO_NAME.test(text.slice(at, at + 8)) || !staff.typed.slice(at, at + 60).split(/[^\p{L}'’-]+/u, 5).some(isGiven)) continue;
    const span = nameBeside(text, at, false, staff);
    if (!span || span[0] !== at) continue;
    // "for Maria Gomez EVAR": a short form after a name in small letters.
    if (/\p{Ll}/u.test(text[at + 1])) span[1] -= /[ \t]+\p{Lu}{2,}$/u.exec(text.slice(...span))?.[0].length ?? 0;
    const after = text.slice(span[1], span[1] + 24);
    if (DEGREE_AFTER.test(after) || NAMED_NOUN.test(after) || NOT_A_PATIENT.test(text.slice(at, at + 40).replace(/[ \t-]+/g, " "))) continue;
    const before = text.slice(Math.max(0, m.index - 24), m.index);
    // "transfer for Henry Ford" is a hospital, "TKA for Henry Ford" a patient.
    if (namedPlace(text.slice(...span).toLowerCase().split(/[ \t]+/)) && !procedureWord(lastWord(before.trimEnd()))) continue;
    if (STAFF_DUTY.test(before + m[0]) || isStaff(span, staff)) continue;
    if (isWholeName(text.slice(...span), staff.typed.slice(...span), after)) out.push(span);
  }
  return out;
}
/** A listed first name, also with its accents: "María"; and two of one or two short words with a hyphen: "Jean-Luc", "Min-Jun". */
const isGiven = (w: string): boolean =>
  givenNames.has(w.toLowerCase()) ||
  (/[^\x00-\x7f]/.test(w) && givenNames.has(w.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase())) ||
  (w.includes("-") && /^\p{L}{2,}-\p{L}{2,}$/u.test(w) && ((w.length < 11 && !isKnown(w)) || w.split("-").some((x) => givenNames.has(x.toLowerCase()))));
/** A listed first name and a surname, in either order. `typed`: the same letters with their accents. */
function isWholeName(name: string, typed: string, after: string): boolean {
  const parts = [...name.matchAll(NAME_PART)].filter((m) => /^(?:name|maybe)$/.test(namePart(m[0]) ?? ""));
  if (parts.length < 2) return false;
  const [first, last] = name.includes(",") ? [parts[1], parts[0]] : [parts[0], parts.at(-1)!];
  const [given, surname] = [first[0], last[0]];
  if (!isGiven(typed.slice(first.index, first.index + given.length))) return false;
  const kind = namePart(surname);
  // "Will", "June" and "Art" are words too, so the surname has to be none.
  if (kind === "name") return true;
  if (isKnown(given)) return false;
  // "for Jane Burns GETA" is a name in Title case, and "for jane young geta" in any; "FOR JANE TO FOLLOW" is none.
  const w = surname.toLowerCase();
  if (/^\p{Lu}\p{Ll}/u.test(surname) || givenNames.has(w) || /^[ \t]*(?:$|[\n,;:.|()/])/.test(after)) return true;
  return !surnameWords.has(w) && procedureWord(/^[ \t]+([a-z][a-z0-9&-]*)/i.exec(after)?.[1]);
}

/** S-613: a word in letters that have no capitals, so no rule above sees one: Han, Hangul, Arabic, Hebrew, Thai, Devanagari. */
const UNCASED = "[\\p{Script=Han}\\p{Script=Hangul}\\p{Script=Arabic}\\p{Script=Hebrew}\\p{Script=Thai}\\p{Script=Devanagari}]";
const UNCASED_NAME = new RegExp(`${UNCASED}(?:${UNCASED}|\\p{M}|[-’'\u00b7](?=${UNCASED})){0,29}(?:,? (?:${UNCASED}|\\p{M}){1,20}){0,3}`, "gu");
const AGE_BESIDE = /^[\s,;|/(-]*(?:\d{1,3}\s?-?(?:[MFmf]|yo|y\/o|y\.o\.?|years?|yrs?|y|mos?|months?|wks?|weeks?|days?)(?![a-z])|\[AGE>89\])/i;
const AGE_BACK = /(?:\d{1,3}\s?-?(?:[MF]|yo|y\/o|y\.o\.?|years?(?:[ -]old)?|yrs?|y|mos?|months?|wks?|weeks?|days?)(?:\s?(?:[MF]|male|female))?|\[AGE>89\])[\s,;|/)-]*$/i;
/** S-613: such a word is a name beside a personal number or an age, after "for", "with", "pt" or a title, or in a cell of its
 * own. In a sentence it stays. */
export function uncasedNames(text: string, found: Finding[]): Span[] {
  if (!/[^\x00-\u052f]/.test(text)) return [];
  const personal = found.filter((f) => isPersonal(f, text));
  return [...text.matchAll(UNCASED_NAME)]
    .map((m): Span => [m.index, m.index + m[0].length])
    .filter(([start, end]) => {
      const [before, after] = [text.slice(Math.max(0, start - 40), start), text.slice(end, end + 24)];
      return (
        AGE_BESIDE.test(after) ||
        AGE_BACK.test(before) ||
        /(?:^|[\s(])(?:for|with|pt|patient|name|mrs?|ms|miss)\b[\s.:=-]*$/i.test(before) ||
        (/(?:^|[\n|;\t]|\s[/–—-]\s)\s*$/.test(before) && /^\s*(?:$|[\n|;\t]|[/–—-]\s)/.test(after)) ||
        personal.some((f) => TOUCHES.test(f.end <= start ? text.slice(f.end, start) : f.start >= end ? text.slice(end, f.start) : "x"))
      );
    });
}

/** A label before a number that is no person's: a device, a lot, a room. */
const THING_NUMBER = /\b(?:lot|batch|serial|s\/?n|ref\.?|model|udi|plate|room|rm)(?:\s+(?:no\.?|number))?[\s:#]*$/i;
/** True for a record number, phone, e-mail or labelled birth date: not a web address, a device, or spaced values. */
function isPersonal(f: Finding, text: string): boolean {
  if (f.type === "CONTACT") return !/^(?:https?:|www\.|(?:\d+\.){3}\d+$)/i.test(f.text);
  if (f.type === "DATE") return /^(?:d\.? ?o\.? ?b|date of birth|birth|born)/i.test(f.text);
  return f.type === "ID" && /[a-z]{2}|\d{5}|\d{3}-\d\d-|^[a-z]?-?\d{4}$/i.test(f.text) && !THING_NUMBER.test(text.slice(Math.max(0, f.start - 20), f.start));
}
const namesBeside = (text: string, found: Finding[], staff: Staff): Span[] =>
  found
    .filter((f) => isPersonal(f, text))
    .flatMap((f) => [nameBeside(text, f.start, true, staff), nameBeside(text, f.end, false, staff)])
    .filter((span) => span !== null)
    .filter((span) => !isStaff(span, staff));

/** L-18: names in capitals, in lower case after a cue, and as "Last, First" before an age and sex. */
function extraNames(text: string, typed: string, staff: Staff): Span[] {
  const out: Span[] = [];
  const add = (spans: Span[], titled = false) => {
    const drugs = drugsAmong(text, spans, titled);
    const kept = spans.filter((_, i) => !drugs[i]);
    if (!kept.length) return;
    const [from, to] = (titled ? undefined : nameIn(kept.map((x) => text.slice(...x)), text.slice(kept.at(-1)![1], kept.at(-1)![1] + 24))) ?? [0, titled ? kept.length : 0];
    if (to > from) out.push([kept[from][0], kept[to - 1][1]]);
  };
  // S-572: the surname after them goes too, unless that is another identifier's text ("Mr. J. DOB 3/4/1960").
  for (const { index: at, 0: initials } of text.matchAll(CUED_INITIALS)) {
    if (NOT_INITIAL.test(text.slice(at, at + 20))) continue;
    const alone: Span = [at, at + initials.trimEnd().length];
    const whole = nameBeside(text, at, false, staff) ?? alone;
    // "Pt A. Okafor" is a patient, whoever is on the staff.
    const patient = /(?:pt|patient|name)\.?\s*[:=-]?\s*$/i.test(text.slice(Math.max(0, at - 14), at));
    if (patient || !isStaff(whole, staff)) out.push(alone, whole);
  }
  CUE_ANY.lastIndex = 0;
  for (let m = CUE_ANY.exec(text); m; m = CUE_ANY.exec(text)) {
    const at = m.index + m[0].length;
    const title = m.groups?.title;
    // S-572: "Mr. J. Smith", "Pt: J Smith": the initials go with the surname after them, or alone ("Mr. T. 80M").
    const [initials] = /^(?:(?:[A-Z]\.[ \t]?)+|[A-Z][ \t]+(?=[A-Za-z]))/.exec(text.slice(at, at + 12)) ?? [];
    if (NOT_INITIAL.test(text.slice(at, at + 20))) continue;
    if (initials && !noInitial(text, at)) {
      const alone: Span | null = initials.includes(".") ? [at, at + initials.trimEnd().length] : null;
      const whole = nameBeside(text, at, false, staff);
      // In capitals a title needs a surname in capitals, as below: "MS J. flare", "MR. J. OYELARAN".
      const span = title && title === title.toUpperCase() ? (whole && !/[a-z]/.test(text.slice(...whole)) ? whole : null) : (whole ?? alone);
      if (span) {
        if (!isStaff(span, staff)) out.push(span);
        continue;
      }
    }
    const { spans } = wordsForward(text, at);
    if (!spans.length) continue;
    const cue = m.groups?.cue?.toLowerCase();
    const words = spans.map(([a, b]) => text.slice(a, b));
    const lower = wordClass(words[0]) === "lower";
    // S-664: "Patient Okafor, Will for TKA": a first name that is a word too, where nothing of a sentence follows.
    const first = spans.length === 1 && !lower && /^,\s+(\p{Lu}\p{L}+)(?=\s*(?:$|[|\n,;/\d]|for\b))/u.exec(text.slice(spans[0][1]));
    if (first && givenNames.has(first[1].toLowerCase())) spans.push([spans[0][1] + 1, spans[0][1] + first[0].length]);
    if (title) {
      // "MS: keep the rate slow", "MR guidance": in capitals a title is a valve lesion or a scan unless the name after
      // it is in capitals too ("MR. OYELARAN").
      if (title === title.toUpperCase() && words[0] !== words[0].toUpperCase())
        continue;
      // "ms" and "mr" in lower case need their point ("ms. ingrid solberg"): bare, they are multiple sclerosis and mitral
      // regurgitation ("hx ms flare"). "mrs okafor" needs none.
      if (/^m[rs]$/.test(title) && !/\./.test(m[0])) continue;
      // L-31: "miss" in lower case is also the verb ("the spinal may miss sacral roots", "tetanus miss residual block").
      // Before lower-case words it counts as a title only where a name would stand: opening the text, a line or a
      // sentence, or with the words ending at a comma or an age ("miss okafor, 34f").
      if (title === "miss" && lower) {
        const before = text.slice(0, m.index);
        const opens = /(?:^|[\n.;:!?]\s*)$/.test(before);
        const after = text.slice(spans[spans.length - 1][1]);
        const ends =
          /^\s*,/.test(after) ||
          /^,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o)\b/.test(after);
        if (!opens && !ends) continue;
      }
      add(spans, true);
      continue;
    }
    if (!lower) {
      add(spans, cue?.endsWith("name"));
      continue;
    }
    // Lower case after "pt", "patient" or "name": two words at least ("pt anxious" is not a name).
    if (spans.length < 2) continue;
    // After the full word "patient" in prose the words are nearly always a verb phrase ("the patient sits up during",
    // "patient kept covered until"): count them only when what follows ends a name (a comma, an age or number, the end
    // of the line, or a procedure word), as in "patient maria garcia c-section".
    if (cue === "patient") {
      if (/,/.test(text.slice(spans[0][0], spans[spans.length - 1][1])))
        continue;
      const after = text.slice(spans[spans.length - 1][1]);
      const next = /^\s*([A-Za-z][A-Za-z&-]*)/.exec(after)?.[1]?.toLowerCase();
      const ends =
        /^\s*(?:$|,|\d)/.test(after) ||
        (next !== undefined && isClinical(next) && !NOT_NAME.has(next));
      if (!ends) continue;
    }
    add(spans);
  }
  AGE_SEX.lastIndex = 0;
  for (let m = AGE_SEX.exec(text); m; m = AGE_SEX.exec(text)) {
    const { spans, comma } = wordsBackward(text, m.index);
    if (!spans.length) continue;
    const words = spans.map(([a, b]) => text.slice(a, b));
    const lower = wordClass(words[0]) === "lower";
    // S-455: "José GARCIA LOPEZ 62M": the first name with an accent does not hide the surnames in capitals.
    const led = words.length > 2 && /[^\x00-\x7f]/.test(typed.slice(...spans[0]));
    const allCaps = (led ? words.slice(1) : words).every((w) => w === w.toUpperCase());
    // "Smith, John" before an age, or two or more words in capitals ("JOHN SMITH 45M"). In lower case only the
    // schedule shape "smith, john 45m" (one word each side, then a sex letter): "high risk, preeclampsia, 35 year
    // old" is a history, not a name.
    if (lower) {
      if (comma && words.length === 2 && /\d\s?[MFmf]$/.test(m[0])) add(spans);
    } else if (comma || (allCaps && words.length >= 2)) add(spans);
  }
  for (const span of proseNames(text)) out.push(span);
  return out;
}

/**
 * L-19c: an untitled first-and-last name opening a sentence and followed by what only a person does ("John Smith is the
 * patient", "Ellen Whitaker presents for", "Ravi Menon reports"), or after a case-list cue ("first case: Grace
 * Holloway"). Title Case clinical phrases open sentences the same way ("Code Blue was called", "Cell Saver is set up"),
 * so "is" and "was" count only before a person's state (scheduled, seen, NPO, intubated, the patient), and every word
 * must pass nameCandidate. Measured on tests/fixtures/deid-l19c.json, written before the change.
 */
const PROSE_START = /(?:^|[.!?;:]\s+|\n\s*|[-•*]\s+)$/;
const CASE_CUE =
  /\b(?:first|second|third|next|last|add-on|addon)\s+case\s*[:-]\s*$/i;
const PERSON_VERB =
  /^\s+(?:presents|presented|here|has|had|reports|reported|needs|states|stated|will|would like|denies|denied|arrived|arrives|takes|took|wants|underwent|refuses|refused|prefers|agrees|agreed|requests|requested|consented|endorses|endorsed|complains|uses)\b/;
const PERSON_STATE =
  /^\s+(?:is|was)\s+(?:the patient|a patient|scheduled|seen|admitted|transferred|intubated|extubated|NPO|npo|allergic|pregnant|diabetic|anxious|consented|sedated|post-?op|s\/p|status post|in preop|in pre-op|ready|here|on (?:the )?(?:schedule|list|board)|a \d|an \d|\d{1,3}[- ]?(?:yo|y\/o|years?))\b/;
const FOR_CASE = /^\s+for\s+(?!(?:(?:a|the|my)\s+)?(?:breaks?|lunch|relief|calls?|cover(?:age)?|questions?)\b)/i;
function proseNames(text: string): Span[] {
  const out: Span[] = [];
  const re = new RegExp(`${NW}(?:[ \\t]+${NW}){1,2}`, "g");
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const before = text.slice(0, m.index);
    // Never on a title's name ("Dr. Patel Okafor is"): titles have their own rules and kept staff names.
    if (/\b(?:Mr|Mrs|Ms|Miss|Mx|Dr|Doctor)\.?\s*$/i.test(before)) continue;
    const words = m[0].split(/[ \t]+/);
    if (!words.every(nameCandidate)) continue;
    const after = text.slice(m.index + m[0].length);
    const cue = CASE_CUE.test(before);
    // S-664: "Maria Gomez for TKA", not "Grant Hopkins for lunch".
    if (PROSE_START.test(before) && FOR_CASE.test(after) && isGiven(words[0]) && !isKnown(words.at(-1)!) && !NOT_A_PATIENT.test(m[0])) {
      out.push([m.index, m.index + m[0].length]);
      continue;
    }
    if (!cue && !PROSE_START.test(before)) continue;
    if (!cue && !PERSON_VERB.test(after) && !PERSON_STATE.test(after)) continue;
    out.push([m.index, m.index + m[0].length]);
  }
  return out;
}

/**
 * L-19a: towns, counties and townships named with no "Hospital" or street address, which Safe Harbor removes as places
 * smaller than a state. Found by a cue before them ("lives in", "drove in from", "near", "town of"), a place word after
 * them ("Harlan County", "Garrison Township") or a state code after a comma ("Elkton, MD", whose state stays). Bare "in"
 * and "from" are not cues: they precede units, services, books and drugs ("in PACU", "from Miller's"). Measured on
 * tests/fixtures/deid-l19a.json, written before the change.
 */
const PLACE_STOP = new Set(
  (
    "cardiology pediatrics medicine surgery oncology neurology neurosurgery urology orthopedics ortho radiology " +
    "obstetrics gynecology psychiatry nephrology pulmonology anesthesiology emergency trauma interventional " +
    "regional general local lab laboratory delivery recovery preop postop holding endoscopy dialysis rehab hospice home " +
    "trendelenburg fowler lithotomy beach chair mallampati cormack lehane " +
    "january february march april may june july august september october november december " +
    "monday tuesday wednesday thursday friday saturday sunday " +
    "alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii idaho illinois " +
    "indiana iowa kansas kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri " +
    "montana nebraska nevada ohio oklahoma oregon pennsylvania tennessee texas utah vermont virginia washington " +
    "wisconsin wyoming new york jersey hampshire mexico north south carolina dakota west rhode island columbia"
  ).split(" "),
);
const STATE_CODES =
  "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC";
const PLACE_CUE =
  /\b(?:(?:lives?|living|lived|resides?|residing|home|grew up|born and raised)\s+(?:in|near|outside(?:\s+of)?)|(?:drove|flew|came|walked|traveled|travelled|commuted|transferred|transported|moved|relocated|visiting|visited|airlifted|flown|EMS|ambulance)(?:\s+(?:in|down|up|over|here|back))?\s+from|near|outside(?:\s+of)?|(?:town|city|village|township|borough)\s+of)\s+(?:(?:rural|downtown|the\s+(?:town|city|village)\s+of)\s+)?/gi;
const PLACE_AFTER = /\s+(?:County|Township|Parish|Borough)\b/y;
/**
 * A state code after a comma. Codes that are also clinical abbreviations ("Regional, GA or both", "Smith, MD"; OR, IN, CO,
 * LA, MS) count only when punctuation, the line end or a ZIP follows them.
 */
const AMBIGUOUS_CODES =
  /^(?:GA|OR|IN|MD|PA|CO|LA|MS|ME|DE|MA|HI|OK|ID|SC|ND|AL|NE|MO|MT|VA)$/;
const CITY_STATE = new RegExp(
  `^,\\s+(${STATE_CODES})\\b(?![a-z])(\\s*(?:[,.;)]|$|\\d{5}))?`,
);
/** A capitalised word that may be part of a place name: not clinical, a service, a position, a month or a state. */
function placeCandidate(w: string): boolean {
  if (!/^[A-Z][a-z]/.test(w)) return false;
  const k = w.toLowerCase().replace(/['’]s$/, "");
  return !(
    NOT_NAME.has(k) ||
    isClinical(k) ||
    PLACE_STOP.has(k) ||
    TITLE.test(k)
  );
}
/** "Port Calder", "West Haven": a word that starts a place name only when a place word follows it. */
const PLACE_PREFIX =
  /^(?:Port|Mount|Mt|Fort|Ft|Lake|Glen|East|West|North|South|New)$/;
/** Up to three place words forward from `at` (one run of spaces between them), as a span. */
function placeWords(text: string, at: number): Span | null {
  const re = /[A-Za-z][A-Za-z'’.-]*/y;
  let end = -1;
  let i = at;
  for (let n = 0; n < 3; n++) {
    re.lastIndex = i;
    const m = re.exec(text);
    if (!m) break;
    if (n === 0 && PLACE_PREFIX.test(m[0])) {
      const next = /^ +([A-Za-z][A-Za-z'’.-]*)/.exec(
        text.slice(m.index + m[0].length),
      );
      if (!next || !placeCandidate(next[1])) break;
    } else if (!placeCandidate(m[0])) break;
    end = m.index + m[0].length;
    const gap = /^ +/.exec(text.slice(end));
    if (!gap) break;
    i = end + gap[0].length;
  }
  return end < 0 ? null : [at, end];
}
/** Up to three place words ending at `end`, read right to left. */
function placeWordsBack(text: string, end: number): Span | null {
  let start = -1;
  let j = end;
  for (let n = 0; n < 3; n++) {
    const m = /[A-Za-z][A-Za-z'’.-]*$/.exec(text.slice(0, j));
    if (!m || !placeCandidate(m[0])) break;
    start = m.index;
    const gap = / +$/.exec(text.slice(0, m.index));
    if (!gap) break;
    j = m.index - gap[0].length;
  }
  return start < 0 ? null : [start, end];
}
/**
 * L-19b: a town after a bare, lower-case "in" or "from" ("they farm in Elsmere", "referred from Dorrance"). These
 * words also precede Gas's own capitalised terms, so the place words are left alone when they are possessive (a book:
 * "from Stoelting's"), when a number, Roman numeral or capitalised abbreviation follows ("Bay 3", "Phase II", "Main
 * OR"), when "to" follows ("from Toradol to acetaminophen"), when a word for a non-place follows ("Sims position",
 * "Sinus rhythm", "Pitocin infusion"), or when the word is a language. Measured on tests/fixtures/deid-l19b.json,
 * written before the change (first run 0 of 20).
 */
const BARE_PLACE_CUE = /(?<![A-Za-z'’-])(?:in|from)\s+/g;
const BARE_PLACE_NOT_AFTER =
  /^(?:\s+(?:to|position|positions|rhythm|infusion|drip|block|test|sign|maneuver|manoeuvre|chapter|edition|ed|protocol|score|scale|criteria|classification|regimen|technique|approach|view|blade|mask|tube|catheter|needle|pump|unit|ward|wing|bay|room|floor|suite|lab|clinic|service|team|rotation|syndrome|disease|stirrups|pins|fascia|surgery|frame|holder|headrest|dressing|&)(?![A-Za-z])|['’]s\b)/i;
/** A number, Roman numeral or capitalised abbreviation right after: "Bay 3", "Phase II", "Main OR" (case-sensitive). */
const BARE_PLACE_NOT_BEFORE_CODE = /^\s+(?:\d|[IVX]+\b|[A-Z]{2,}\b)/;
/**
 * Words Gas's own text puts after "in" or "from" (books and their authors, the app and its tabs, eponyms, positioning
 * devices, population descriptors), found by running the rule over the library text (111th run).
 */
const BARE_PLACE_STOP = new Set(
  (
    "gas tools today plan log library jaffe barash miller morgan mikhail butterworth stoelting chestnut hadzic hines " +
    "williams smith cote coté davis gregory motoyama nelson harriet lane basics " +
    "allen mayfield kees gerota webril mohs marfan charcot marie tooth ehlers danlos down turner noonan pierre robin " +
    "asian black white hispanic latino latina caucasian african european indigenous"
  ).split(" "),
);
const LANGUAGES = new Set(
  (
    "english spanish french portuguese mandarin cantonese chinese arabic russian vietnamese korean japanese haitian " +
    "creole tagalog hindi urdu bengali punjabi somali amharic swahili polish italian german greek farsi persian " +
    "hmong khmer nepali burmese ukrainian asl sign"
  ).split(" "),
);
function barePlaces(text: string): Span[] {
  const out: Span[] = [];
  BARE_PLACE_CUE.lastIndex = 0;
  for (let m = BARE_PLACE_CUE.exec(text); m; m = BARE_PLACE_CUE.exec(text)) {
    const s = placeWords(text, m.index + m[0].length);
    if (!s) continue;
    const words = text.slice(s[0], s[1]).split(/ +/);
    if (words.some((w) => /['’]s$/.test(w))) continue;
    const rest = text.slice(s[1]);
    if (
      BARE_PLACE_NOT_AFTER.test(rest) ||
      BARE_PLACE_NOT_BEFORE_CODE.test(rest)
    )
      continue;
    // "Pre-op" is checked joined ("preop") and in parts ("Charcot-Marie-Tooth": charcot, marie, tooth).
    const plain = words.flatMap((w) => {
      const k = w.toLowerCase();
      return [k.replace(/[-.]/g, ""), ...k.split(/[-.]/)].filter(Boolean);
    });
    if (
      plain.some(
        (w) =>
          LANGUAGES.has(w) ||
          BARE_PLACE_STOP.has(w) ||
          PLACE_STOP.has(w) ||
          isClinical(w),
      )
    )
      continue;
    out.push(s);
  }
  return out;
}
function extraPlaces(text: string): Span[] {
  const out: Span[] = [...barePlaces(text)];
  PLACE_CUE.lastIndex = 0;
  for (let m = PLACE_CUE.exec(text); m; m = PLACE_CUE.exec(text)) {
    const s = placeWords(text, m.index + m[0].length);
    if (!s) continue;
    // "Harlan County": the place word joins the name.
    PLACE_AFTER.lastIndex = s[1];
    const after = PLACE_AFTER.exec(text);
    out.push([s[0], after ? s[1] + after[0].length : s[1]]);
  }
  for (const m of text.matchAll(/\s+(?:County|Township|Parish|Borough)\b/g)) {
    const s = placeWordsBack(text, m.index);
    if (s) out.push([s[0], m.index + m[0].length]);
  }
  for (const m of text.matchAll(
    new RegExp(`,\\s+(?:${STATE_CODES})\\b(?![a-z])`, "g"),
  )) {
    const cs = CITY_STATE.exec(text.slice(m.index));
    if (!cs || (AMBIGUOUS_CODES.test(cs[1]) && cs[2] === undefined)) continue;
    const s = placeWordsBack(text, m.index);
    if (s) out.push(s);
  }
  return out;
}

const CUE =
  /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|patient name|patient|pt|name)\b\.?\s*[:=-]?\s*/i;

/** Words of a drug's name or class that may be a surname, so they are the drug's only right after another of its words:
 * "Tranexamic Acid", not "Mrs. Blocker" or "Helen Patch, Propofol". The Library writes both kinds alike. */
export const DRUG_CLASS = /^(?:blocker|patch|gas|acid)$/i;
export const isDrug = (w: string) => drugWords.has(w.toLowerCase()) && !DRUG_CLASS.test(w);
/** Which words of a possible name are a drug's. `titled`: the first follows "Mr." or "name:" and is a person's in any case. */
const drugsAmong = (text: string, words: Span[], titled: boolean): boolean[] =>
  words.map(([start, end], i) => {
    if (titled && !i) return false;
    const w = text.slice(start, end);
    return isDrug(w) || (DRUG_CLASS.test(w) && i > 0 && isDrug(text.slice(...words[i - 1])) && !text.slice(words[i - 1][1], start).trim());
  });
/** "daughter Remi", "Spoke with Remi", not "TIVA with Remi". */
const SAID_OF_PERSON = new RegExp(`\\b(?:${RELATIVE}|(?:step|grand|god)-?(?:son|daughter|mother|father|mom|dad|sister|brother|ma|pa|niece|nephew)|niece|nephew|aunt(?:ie)?|uncle|cousin|sibling|spouse|fianc[eé]e?|friend|(?:spoke|spoken|speaking|talked|met) (?:with|to)|visited(?: by)?|called by)\\s+$`, "i");
/** What is left of a shape rule's match without the case at either end of it, or null. */
function withoutCase(m: RegExpExecArray, text: string): RegExpExecArray | null {
  const words = [...m[0].matchAll(/[^\s,]+/g)];
  const span = nameIn(words.map((w) => w[0]), text.slice(m.index + m[0].length, m.index + m[0].length + 24), text.slice(Math.max(0, m.index - 24), m.index));
  if (!span) return null;
  const [start, end] = [words[span[0]].index, words[span[1] - 1].index + words[span[1] - 1][0].length];
  if (end - start === m[0].length) return m;
  // "Down Syndrome 6F", "Kidney Stone 62M": a word of Gas's beside the case is a surname only to the board's reader, which knows the
  // phrases of the setups.
  if (words.slice(...span).every((w) => isKnown(w[0]) && !givenNames.has(w[0].toLowerCase()) && !drugGiven.has(w[0].toLowerCase()) && !soundsOnly(w[0].toLowerCase()))) return null;
  // "TIVA with Remi", and "Vitamin K" on the next line: the cue was the drug's. A word Gas does not know there is still a name.
  const first = words[span[0]][0].toLowerCase();
  if (m[0].slice(0, start).includes("\n") && isKnown(first) && !givenNames.has(first)) return null;
  // "Ross Procedure, Bilateral", "Ivor Lewis Esophagectomy 62M".
  if (new RegExp(`^(?:${EPONYM_BEFORE.source})[a-z]+$`, "i").test(m[0].slice(start, end))) return null;
  const at = m.index + start;
  const before = text.slice(Math.max(0, at - 24), at);
  if ([...(before + text.slice(at, at + 24)).matchAll(new RegExp(EPONYM_BEFORE.source, "gi"))].some((e) => e.index + e[0].length === before.length)) return null;
  return Object.assign([m[0].slice(start, end)] as unknown as RegExpExecArray, { index: at });
}
const NAMES_PERSON = /^(?:Mr|Mrs|Ms|Miss|Mx|patient name|name)\b/i;
/** S-629: words of Gas's setups and lists that are names as well, though the lists of surnames do not hold them. */
export const NAME_TOO = new Set(
  (
    "large blue hands clamp plate cone joint blood burn cutter patch screws lobe legg shoulders nurse rector wax wisdom " +
    "nail nails pin rod cheek cord brace cast bridge canal crown mallet button buttons lash falls fell gore still main fine " +
    "broad comfort eagle lemon march noon spikes down parkinson paget pott colles syme magill leiden akin mumford quinton " +
    "blakemore lichtenstein ganz bier codman fogarty frey salter stamm turco wada yount ober kirschner " +
    "sheehan beckwith binder osler osgood baer belmont raney kawasaki tuohy epley gent ponte bascom cormack bland meek kind moro"
  ).split(" "),
);

/** S-427: surnames among the words of Gas's lists, which the lists of surnames do not hold. Each is the patient in a name's
 * place: "Bland 45F". A body part, a device or an operation is not here: "Finger 45F". */
const LONE_SURNAME = new Set(
  (
    "ng bland dye caines meek sheehan beckwith osler osgood penrose baer belmont kind moro raney kawasaki macintosh tuohy hasson epley stryker gent " +
    "orth ponte bascom cormack berne candy chamberlain collis cushing dandy galen goldberg hopkins janetta senning " +
    "stamm weil wattson whitlow wick wicks yacoub hood hoke clay minor sam king queen price power light early last " +
    "white black brown gray grey green may will art ace blood cutter legg nurse rector rod cheek bridge crown lash fell gore still main fine broad comfort " +
    "eagle lemon march noon down parkinson paget pott colles syme magill akin mumford quinton blakemore lichtenstein ganz bier codman fogarty frey salter " +
    "turco wada yount ober kirschner"
  ).split(" "),
);
/** S-427: words of the case that are a rare surname: they go only with a listed first name beside them ("Mary Finger 45F"). */
const CASE_SURNAME = new Set(
  (
    "tongue finger fingers skin skull scalp leg legs limb arm arms toe thumb disc cleft access packing mapping laser tube tubes " +
    "buckle wedge wire wires moles blade seed seeds bay sling slings bump cold bent dark cough coil coils shield mask leech binder call toy toys reason " +
    "lapidus arch bars bartholin battery bead beads billroth boxer boxers bullet bullets canker chests coins corner corns cones dog dor drum glue harness harvest horse " +
    "lift lunch lump maze mini nuck pig pill pouches radar rib ribs rug scald shave shark ski slide sleeve " +
    "spider spot spots spacer springs stain staples swallow tailors tapping tar tap tram trigger trunk tug twin twins washer watchman wine " +
    "mouth nails manta mako hinge cast cone chip full floor service well easy belsey ivor kaposi monarch studer sugiura tarlov wilms dinner"
  ).split(" "),
);
const surnameAlone = (k: string) => surnameWords.has(k) || WORD_SURNAME.has(k) || LONE_SURNAME.has(k);
/** A surname or a first name among the words of Gas's lists that stand for a thing, a drug or an operation. */
export const isSurnameToo = (w: string): boolean => surnameAlone(w.toLowerCase()) || drugGiven.has(w.toLowerCase());
/** S-427: known only by its sound: "Lauria" ends as a disease does and "Caine" as a drug, and each is a surname too. */
const soundsOnly = (k: string) =>
  clinicalShape(k) && !(isClinical(k) || drugWords.has(k) || caseForms.has(k) || gasWords.has(k) || setupWords.has(k) || isProcedureWord(k)) && /(?:caine|emi?as?|urias?|ator|[aeio])$/.test(k);
/** S-427: a word that is the case (an operation, a technique, a drug, a device, a diagnosis, a position, a sign) in any letters, and
 * that is nobody's first name or surname. `besideGiven`: a listed first name stands next to it, where a rare surname goes with it.
 * `afterCase`: the case stands before it, so a word of NAME_TOO right before the age is the patient: "Lap chole Brace 45F". */
export const isCaseWord = (w: string, besideGiven = false, afterCase = false): boolean => {
  const k = w.toLowerCase();
  // "PCNL Child 62M".
  if (!besideGiven && k === "child") return true;
  if (DRUG_CLASS.test(k) || givenNames.has(k) || givenWords.has(k) || surnameAlone(k) || (besideGiven && CASE_SURNAME.has(k)) || ((besideGiven || afterCase) && NAME_TOO.has(k))) return false;
  if (isClinical(k) || clinicalShape(k) || drugWords.has(k) || caseForms.has(k) || signWords.has(k) || NOT_NAME.has(k)) return !eponyms.has(k) || (!besideGiven && isProcedureWord(k));
  return !besideGiven && (isProcedureWord(k) || gasWords.has(k) || setupWords.has(k));
};
/** "Propofol, Miller 2" and "Ross Procedure, Bilateral": what is left without the case is a blade or an operation. */
const cutsEponym = (rest: string, cut: boolean) => cut && EPONYM.test(rest);
/** An age after the words: "Smith 45F". */
const AGE_AFTER = /^[\s,(|]*\d/;
/** S-427, S-709: the shape rules take a run of words, and the case at either end of it is no part of the name: "Smith Sigmoid
 * 62M" is Smith, "Osborne, Ex Lap" Osborne, "Wheezy 45F" nobody. The words left, or none. `after`: what follows the run.
 * `before`: what stands before it, for "daughter Remi" and "Remi 45F" that opens its line, not "TIVA Remi 45F". */
export function nameIn(words: string[], after = "", before = "x"): [from: number, to: number] | null {
  const next = /^\s+(\p{L}+)/u.exec(after)?.[1] ?? "";
  const ofPerson = SAID_OF_PERSON.test(before);
  const opens = !/[\p{L}\d][^\n]*$/u.test(before);
  // Not "Femoral IM Nail": a short form belongs to the word after it.
  const afterCase = /\p{L}{3}[\s|,]*$/u.test(before) && AGE_AFTER.test(after);
  const key = (i: number) => (words[i] ?? "").toLowerCase().replace(/\.$/, "");
  const given = (i: number) => givenNames.has(key(i));
  const initial = (i: number) => /^\p{L}\.?$/u.test(words[i] ?? "");
  // "Mary J. Example": an initial between does not part them.
  const near = (i: number, test: (at: number) => boolean) => test(i - 1) || test(i + 1) || (initial(i - 1) && test(i - 2)) || (initial(i + 1) && test(i + 2));
  const inCaps = (w: string) => w.length > 1 && w === w.toUpperCase();
  const somebody = (i: number) => !!words[i] && !initial(i) && (given(i) || surnameAlone(key(i)) || !isKnown(key(i)));
  const ofCase = (i: number) => {
    // "Remi Quillen", "daughter Remi", "Allegra 45F", but "TIVA with Remi"; "Lauria, Mary".
    if (drugGiven.has(key(i))) return !(ofPerson || near(i, somebody) || (words.length === 1 && opens && AGE_AFTER.test(after)));
    if (soundsOnly(key(i)) && (ofPerson || near(i, somebody))) return false;
    return (
      isCaseWord(words[i], near(i, given), afterCase && words.length === 1) ||
      // "ACB Sims": a short form in capitals beside a name that is not.
      (inCaps(words[i]) && !initial(i) && words[i].length < 5 && !given(i) && words.some((w) => w.length > 1 && !inCaps(w))) ||
      // "Bronchial Blocker", "Tranexamic Acid".
      (DRUG_CLASS.test(words[i]) && i > 0 && isCaseWord(words[i - 1])) || /^ex-fix$/i.test(words[i]) || (words[i].includes("-") && key(i).split("-").every((x) => isCaseWord(x))) || (/^ex$/i.test(words[i]) && /^(?:lap|fix)$/i.test(words[i + 1] ?? next))
    );
  };
  let [from, to] = [0, words.length];
  while (from < to && ofCase(from)) from++;
  while (from < to && ofCase(to - 1)) to--;
  const [left, cut] = [words.slice(from, to), [...words.slice(0, from), ...words.slice(to)]];
  // "Meckel's Diverticulectomy".
  if (!left.length || (cut.length && left.length === 1 && /['’]s$/i.test(left[0]))) return null;
  // "Von Willebrand": a small word is nobody by itself, nor is "Tee,No" or "Block". "Le is a 45 yo" is.
  if (cut.length && left.every((w) => /^(?:van|von|de|del|della|der|den|di|da|dos|du|la|le|el|al|bin|st\.?)$/i.test(w) || (!AGE_AFTER.test(after) && !givenNames.has(w.toLowerCase()) && surnameWords.get(w.toLowerCase()) === "given")))
    return null;
  // "Whipple, Bilateral": what is left beside a clinical word has to be a name itself.
  if (cutsEponym(words.slice(from).join(" ") + after, cut.length > 0)) return null;
  // "declined regional", "Vitamin" after "Remi": words that Gas knows and that are no surname.
  const word = (w: string) => {
    const k = w.toLowerCase();
    return (isKnown(k) || (k.includes("-") && k.split("-").every(isKnown))) && !givenNames.has(k) && !givenWords.has(k) && !surnameAlone(k) && !eponyms.has(k) && !soundsOnly(k);
  };
  return words.length > 1 && left.every(word) ? null : [from, to];
}

/** S-700: "with Remifentanil" and "Fentanyl, Rocuronium" are no person. The drugs are cut off either end, so "with Maria
 * Fentanyl" still loses Maria. */
function withoutDrugs(m: RegExpExecArray): RegExpExecArray | null {
  const cue = CUE.exec(m[0])?.[0].length ?? 0;
  const words = [...m[0].slice(cue).matchAll(/[^\s,]+/g)].map((w) => ({ w: w[0], start: cue + w.index, end: cue + w.index + w[0].length }));
  const drugs = drugsAmong(m[0], words.map((x): Span => [x.start, x.end]), NAMES_PERSON.test(m[0]));
  const kept = words.filter((_, i) => !drugs[i]);
  if (kept.length === words.length) return m;
  if (!kept.some((x) => namePart(x.w))) return null;
  // The cue goes with the name, as before.
  const [start, end] = [cue && kept[0] === words[0] ? 0 : kept[0].start, kept.at(-1)!.end];
  return Object.assign([m[0].slice(start, end)] as unknown as RegExpExecArray, { index: m.index + start });
}

/** A staff name (whole, its surname or its first name) that the matched words start with, followed by more words. */
function keptPrefix(bare: string, keep: string[]): string | undefined {
  for (const k of keep) {
    const parts = k.split(/\s+/);
    const options = [k, parts[parts.length - 1], parts[0]];
    const hit = options.find((o) => o && bare.startsWith(`${o} `));
    if (hit) return hit;
  }
  return undefined;
}

/**
 * Every identifier found, in text order, with overlaps removed. `keepNames` are staff names the resident entered
 * (attendings, surgeons): staff are not patients, and Phase F needs them (ADR-002 §4). `ageTaken`: the caller took the
 * patient's age out of the text, so a number left beside the sex is none.
 * S-703: the text is read again with its tags in place until nothing more is found, so a later check of the cleaned text
 * finds nothing new: a date hides the town in "from Boston 12/3/26" and the name in "Mr. Hollis Dec 4".
 */
export function findIdentifiers(
  typed: string,
  keepNames: string[] = [],
  ageTaken = false,
): Finding[] {
  let found = findOnce(typed, keepNames, ageTaken);
  for (let more = found; more.length; ) {
    const tagged = found.map((f) => ({ f, start: 0, end: 0 }));
    let clean = "";
    let at = 0;
    for (const t of tagged) {
      clean += typed.slice(at, t.f.start);
      t.start = clean.length;
      clean += `[${t.f.type}]`;
      t.end = clean.length;
      at = t.f.end;
    }
    clean += typed.slice(at);
    more = findOnce(clean, keepNames, ageTaken).filter((n) => !tagged.some((t) => t.start <= n.start && n.end <= t.end));
    if (!more.length) break;
    // Its place in the typed text. One that takes in a tag takes in what the tag stands for.
    const place = (pos: number) => pos + tagged.filter((t) => t.end <= pos).reduce((n, { f, start, end }) => n + (f.end - f.start) - (end - start), 0);
    for (const n of more) {
      const over = tagged.filter((t) => t.start < n.end && t.end > n.start);
      const start = Math.min(place(n.start), ...over.map((t) => t.f.start));
      const end = Math.max(over.length && over.at(-1)!.end >= n.end ? 0 : place(n.end), ...over.map((t) => t.f.end));
      found = [...found.filter((f) => !over.some((t) => t.f === f)), { type: n.type, start, end, text: typed.slice(start, end) }];
    }
    found.sort((a, b) => a.start - b.start);
  }
  return found;
}

function findOnce(typed: string, keepNames: string[], ageTaken: boolean): Finding[] {
  // S-460: long runs of white space are slow to read, so they are read short and each finding gets its own place back.
  const cuts: { at: number; by: number }[] = [];
  let by = 0;
  const short = typed.replace(/\s{4,}/g, (run, at: number) => {
    by += run.length - 2;
    cuts.push({ at: at + run.length - by, by });
    return run.includes("\n") ? "\n\n" : "  ";
  });
  if (cuts.length) {
    const before = (test: (at: number) => boolean) => cuts.findLast((c) => test(c.at))?.by ?? 0;
    return findOnce(short, keepNames, ageTaken).map((f) => {
      const start = f.start + before((at) => at <= f.start);
      const end = f.end + before((at) => at < f.end);
      return { ...f, start, end, text: typed.slice(start, end) };
    });
  }
  const text = plainLetters(typed);
  // S-480: compared letter by letter without the accents, so "Dr. Munoz" is the saved "Muñoz", and "Meller" is not "Müller".
  const base = baseLetters(typed);
  const keep = keepNames
    .map(staffName)
    // "Dr. Okafor" is the saved "Okafor, Ada" too.
    .flatMap((n) => [n, n.replace(/^([^,]+),\s*(.+)$/, "$2 $1")])
    .filter(Boolean);
  // "Ms. Lee, RN" is staff.
  const isPatient = (start: number, end: number) =>
    isAged(text.slice(start, end), text.slice(end, end + 24)) || (patientBefore(text.slice(Math.max(0, start - 40), start), text.slice(end, end + 24)) && !DEGREE_AFTER.test(text.slice(end, end + 24)));
  const found: Finding[] = [];
  for (const [type, re, shape] of patterns) {
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const whole = m[0].length;
      if (re === AGED_NAME && !isAged(m[0], text.slice(m.index + whole, m.index + whole + 24))) continue;
      if (type === "NAME" && !(m = withoutDrugs(m))) continue;
      if (shape && !(m = withoutCase(m, text))) continue;
      const start = m.index;
      const end = start + m[0].length;
      if (found.some((f) => start < f.end && end > f.start)) {
        // S-631: "Mr. Lee, Art |": the first name of the surname found after a title goes with it, also one that is a word.
        const first = type === "NAME" && /,\s+(\p{L}+)$/u.exec(m[0])?.[1];
        const surname = first && givenNames.has(first.toLowerCase()) && found.find((f) => f.type === "NAME" && start < f.end && end > f.end);
        if (surname) surname.end = end;
        // "3344556 3/4/1960" reads on into the date, already found: the record number before it goes by itself.
        if (re === BARE_NUMBER)
          for (const run of m[0].matchAll(/(?<!\d)\d{6,}(?!\d)/g)) {
            const [a, b] = [start + run.index, start + run.index + run[0].length];
            if (!found.some((f) => a < f.end && b > f.start)) found.push({ type, text: run[0], start: a, end: b });
          }
        continue;
      }
      // S-460: "OR 10 0730 45 yo M": a room, a time and an age.
      if (re === BARE_NUMBER && /^(?:\d{1,2}\s+)?(?:[01]\d|2[0-3])[0-5]\d\s+(?:\d{1,2}|1[01]\d|120)$/.test(m[0]) && AGE_FOLLOWS.test(text.slice(end, end + 12))) continue;
      // "BP 3/4/1960 120 80 72", read again with its date gone: short numbers with spaces are values.
      if (re === BARE_NUMBER && /\[DATE\]\s$/.test(text.slice(Math.max(0, start - 7), start)) && !/\d{6}|-/.test(m[0])) continue;
      if (re === SHORT_AGE && (TEMP_CUE.test(text.slice(Math.max(0, start - 16), start)) || isReading(text, start, end))) continue;
      if (type === "NAME") {
        // D-32c: a shape-rule match (no title or cue word) that holds a clinical word is a procedure, not a name
        // ("Hernia Repair, Bilateral 55 yo").
        if (!CUE.test(m[0]) && m[0].split(/[\s,]+/).some(isClinical)) continue;
        if (/^temp(?:erature)?$/i.test(m[0])) continue;
        const bare = base.slice(start, end)
          .replace(CUE, "")
          .trim()
          .toLowerCase()
          .replace(/['’]s$/, "");
        // Kept only on whole words of a staff name: the full name, its first name(s) or its surname ("Dr Okafor" or
        // "Dr Ada" for "Ada Okafor"); "Jon" never matches "Jonathan Smith". Beside a drug a first name alone is no staff:
        // "Priya, Propofol" goes, as before S-700.
        const patient = isPatient(start + (CUE.exec(m[0])?.[0].length ?? 0), end);
        if (
          !patient &&
          keep.some(
            (k) =>
              k === bare || (k.startsWith(`${bare} `) && m![0].length === whole) || k.endsWith(` ${bare}`),
          )
        )
          continue;
        // E-11a: a titled staff name followed by a capitalised word ("Dr. Patel Ignore …", "Dr Okafor Plan: …")
        // matched as one first-and-last name and hid the staff name too. Keep the staff name; hide only the rest.
        const titled =
          CUE.test(m[0]) ||
          /\b(?:dr|doctor)\.?\s*$/i.test(
            text.slice(Math.max(0, start - 8), start),
          );
        const prefix = titled && !patient ? keptPrefix(bare, keep) : undefined;
        if (prefix) {
          const at = base.slice(start, end).toLowerCase().indexOf(prefix, m[0].search(/\S/));
          const restStart = start + at + prefix.length;
          const rest = text.slice(restStart, end);
          const lead = rest.length - rest.trimStart().length;
          if (rest.trim()) {
            found.push({
              type,
              text: rest.trim(),
              start: restStart + lead,
              end,
            });
            continue;
          }
        }
      }
      found.push({ type, text: m[0], start, end });
    }
  }
  // S-498: a date that overlaps another finding joins it: "dob 4" and "4 march 1962" are one.
  const joinDate = (start: number, end: number) => {
    let type: IdentifierType = "DATE";
    for (let i = found.length - 1; i >= 0; i--) {
      const f = found[i];
      if (start >= f.end || end <= f.start) continue;
      start = Math.min(start, f.start);
      end = Math.max(end, f.end);
      type = f.type;
      found.splice(i, 1);
    }
    found.push({ type, text: text.slice(start, end), start, end });
  };
  const unsure: { re: RegExp; at: number; match: string }[] = [];
  for (const re of [...datePatterns(text), ...(ageTaken ? [] : [OLD_SEX, SEX_THEN_OLD, LETTER_THEN_OLD])])
    for (const m of text.matchAll(re)) {
      if (re === OLD_SEX || re === SEX_THEN_OLD || re === LETTER_THEN_OLD || doubtful(m[0])) unsure.push({ re, at: m.index, match: m[0] });
      else if (isDate(text, m.index, m[0], false)) joinDate(m.index, m.index + m[0].length);
    }
  if (unsure.length) {
    // What is found is blanked first, letter for letter, so this reading sees what a second one will: the server reads the
    // cleaned text again and refuses it if anything is left.
    let left = text;
    // Once for the whole text, and only if asked: most texts hold no other age.
    let younger: boolean | undefined;
    const anyYounger = () => (younger ??= YOUNGER.test(text));
    const blank = (start: number, end: number) => (left = left.slice(0, start) + "\uE000".repeat(end - start) + left.slice(end));
    for (const f of found) if (f.type !== "NAME" && f.type !== "PLACE") blank(f.start, f.end);
    for (const { re, at, match } of unsure.sort((a, b) => a.at - b.at)) {
      const end = at + match.length;
      if (re === OLD_SEX || re === SEX_THEN_OLD || re === LETTER_THEN_OLD) {
        if (found.some((f) => at < f.end && end > f.start) || !isOldAge(left, at, end, re !== OLD_SEX, anyYounger)) continue;
        found.push({ type: "AGE>89", text: match, start: at, end });
      } else if (isDate(left, at, match, false)) joinDate(at, end);
      else continue;
      blank(at, end);
    }
  }
  // L-19a: places with no address; never over another finding, never a kept staff name ("Okafor, MD").
  for (const [start, end] of extraPlaces(text)) {
    if (found.some((f) => start < f.end && end > f.start)) continue;
    const bare = base.slice(start, end).trim().toLowerCase();
    if (
      keep.some(
        (k) => k === bare || k.endsWith(` ${bare}`) || k.startsWith(`${bare} `),
      )
    )
      continue;
    if (found.some((f) => f.start === start && f.end === end)) continue;
    found.push({ type: "PLACE", text: text.slice(start, end), start, end });
  }
  let names: string[][] | undefined;
  const staff: Staff = { typed, names: () => (names ??= keepNames.map(nameWords).filter((name) => name.length)) };
  // L-18: join each extra name with any NAME finding it overlaps ("John" grows to "Smith, John"); never across
  // another kind of identifier.
  for (const [s0, e0] of [...extraNames(text, typed, staff), ...namesBeside(text, found, staff), ...uncasedNames(typed, found), ...namesAfterWord(text, staff)]) {
    let start = s0,
      end = e0;
    if (found.some((f) => f.type !== "NAME" && start < f.end && end > f.start))
      continue;
    const bare = base
      .slice(start, end)
      .trim()
      .toLowerCase()
      .replace(/['’]s$/, "");
    if (
      !isPatient(start, end) &&
      keep.some(
        (k) => k === bare || k.startsWith(`${bare} `) || k.endsWith(` ${bare}`),
      )
    )
      continue;
    // E-11a: after a title, a staff name at the start of the span stays ("Dr. Patel Ignore" hides only "Ignore").
    const titled = /\b(?:dr|doctor)\.?\s*$/i.test(
      text.slice(Math.max(0, start - 8), start),
    );
    const prefix = titled ? keptPrefix(bare, keep) : undefined;
    if (prefix) {
      const span = text.slice(start, end);
      const at = base.slice(start, end).toLowerCase().indexOf(prefix);
      const rest = span.slice(at + prefix.length);
      start += at + prefix.length + (rest.length - rest.trimStart().length);
      if (start >= end) continue;
    }
    for (let i = found.length - 1; i >= 0; i--) {
      const f = found[i];
      if (f.type === "NAME" && start < f.end && end > f.start) {
        start = Math.min(start, f.start);
        end = Math.max(end, f.end);
        found.splice(i, 1);
      }
    }
    found.push({ type: "NAME", text: text.slice(start, end), start, end });
  }
  return found
    .sort((a, b) => a.start - b.start)
    .map((f) => ({ ...f, text: typed.slice(f.start, f.end) }));
}

/** The text with each identifier replaced by its tag, e.g. "[NAME]". */
export function deidentify(
  text: string,
  keepNames: string[] = [],
  ageTaken = false,
): { clean: string; findings: Finding[] } {
  const findings = findIdentifiers(text, keepNames, ageTaken);
  let clean = text;
  for (const f of [...findings].reverse())
    clean = clean.slice(0, f.start) + `[${f.type}]` + clean.slice(f.end);
  return { clean, findings };
}

/** "2 names, 1 date" style count for the review screen and notices. */
export function describeFindings(findings: Pick<Finding, "type">[]): string {
  const labels: Record<IdentifierType, [string, string]> = {
    NAME: ["name", "names"],
    ID: ["record or ID number", "record or ID numbers"],
    DATE: ["date", "dates"],
    "AGE>89": ["age over 89", "ages over 89"],
    CONTACT: ["contact detail", "contact details"],
    PLACE: ["address or ZIP", "addresses or ZIPs"],
  };
  const counts = new Map<IdentifierType, number>();
  for (const f of findings) counts.set(f.type, (counts.get(f.type) ?? 0) + 1);
  return [...counts]
    .map(([t, n]) => `${n} ${labels[t][n === 1 ? 0 : 1]}`)
    .join(", ");
}
