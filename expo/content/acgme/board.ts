/**
 * D-32: tonight's board. The resident pastes tomorrow's OR board; each line becomes one planned case. D-33: after the
 * cases, "Log all ready" saves every planned case for today that is complete.
 *
 * Privacy (ADR-002 §2, §4): the pasted text is class P0. It lives only in the screen's memory while the review is open
 * and is never stored. Each line keeps only what the log needs: an age band (never the age), a known attending, a
 * de-identified procedure label and the ACGME category and technique it suggests. Times, rooms and anything the
 * de-identifier finds are dropped. The resident reviews every line before anything is kept.
 *
 * Planned cases live in their own store and count toward nothing until they are logged.
 */
import { DIAGNOSIS_END, identifiersIn, keptOf, notStaff, notThisAttending, onlySaved, PATIENT_CUE, patientCueBefore, readPeople, type Reading, savedName } from "./savedName";
import {
  deidentify,
  findIdentifiers,
  Finding,
  nameIn,
  NAME_TOO,
  isKnown,
  NAME_WORD,
  oneSpelling,
  uncasedNames,
  plainLetters,
} from "../../utils/deidentify";
import { isClinical } from "../../utils/clinicalWords";
import { everydayWords } from "../../utils/everydayWords";
import { eponyms } from "../../utils/gasWords";
import { givenNames } from "../../utils/givenNames";
import { keepLast } from "../../utils/keepLast";
import { isProcedureWord } from "../../utils/procedureWords";
import {
  AcgmeCase,
  AgeBand,
  AnesthesiaType,
  ProcedureCategory,
  ProcedureCase,
  caseProblems,
  uniqueCaseId,
} from "./caseModel";
import { ageBandFromMonths } from "./migrate";
import { caseSetupIndex } from "../caseSetupIndex";
import {
  categoryIn,
  CESAREAN,
  CRANI_FOR_VESSEL,
  EPIDURAL,
  HERS,
  HX,
  LABOR,
  live,
  MAC_TECHNIQUE,
  MAX_AGE_YEARS,
  MAY_BE_CESAREAN,
  NO_BIRTH,
  OFF_PUMP,
  SPINAL,
  statedWords,
  withoutPast,
  type ParsedCase,
} from "./parseCaseText";
import {
  CAPS,
  INITIAL,
  inListsAsTyped,
  isCase,
  laterNames,
  LOWER,
  mayBeName,
  mayBeSurname,
  PARTICLE,
  setupPhrase,
  SUFFIX,
  surnameBeforeAge,
  TITLE,
  WEEKS_ALONG,
  newbornsOperation,
  wholePhrase,
} from "./laterNames";
import { findProcedure, findWeightKg, firstAge, firstLine, ofCase, ownAges, weightSaid, withoutKin } from "./parsePlan";

export { patientCueBefore } from "./savedName";

export type BoardLine = {
  label: string;
  ageBand?: AgeBand;
  /** S-808: the words of the patient's age, under 90: a band alone cannot tell the patient from somebody else in it. */
  age?: string;
  attending?: string;
  category?: ProcedureCategory;
  /** S-601: the line holds a "C/S" that may be a cesarean and no category was read, so the resident is asked. */
  askCategory?: true;
  anesthesia: AnesthesiaType[];
  findings: Finding[];
  /** S-695: the patient's weight in kg, and the words of the line that give it. */
  weight?: [number, string];
};

/** S-454: in "asa 3 F 70" and "asa 3 or 4 F 70" the number before the F is the ASA class. */
const NOT_ASA = String.raw`(?!(?<=\b[Aa][Ss][Aa]\s*(?:[Cc]lass\s*)?(?:[1-6]e?(?:,|[\s,(]*(?:or|vs\.?|versus|to|and|&|~|->|maybe|possibly|likely|prob(?:ably)?)\s*))?)[1-6](?!\d))`;
const SEXED = NOT_ASA + String.raw`(?<![\w./'-])(\d{1,3})\s*(?:[|,]\s*)?(?!m\.o\b|m\s*\|?\s*[MF]\b(?![&/]))[MFmf]\b(?![&/])`;

/**
 * S-546: "C/S 39 wks", "GA 32 wks" and "ectopic 7 wks" tell how far a pregnancy is, "28 wk preemie" when a baby was born
 * and "6 wks postop" a time since. Weeks are the patient's age only where the line says so, or below 12 with no such word
 * beside them; elsewhere the resident is asked.
 */
const PREGNANCY =
  /\bga:? ?\d|\b(?:c\/s|c[- ]?section|cesarean|csxn|[rp]?(?:ltcs|lstcs|lscs)|labou?r|n?svd|vbac|tolac|cerclage|pregnan\w*|gestation\w*|iup|g\d+(?: ?p\d+)?|previa|accreta|pre-?eclampsia|breech|twins|fet(?:al|us|oscop\w*)|d ?& ?[ce]|ecv|ectopic|missed|molar|miscarriage|abortion|[st]ab|top|post-?(?:op|partum)\w*|s\/p|after|since)\b/i;
const BORN = /\b(?:ex|former|born|pree?mie|preterm|premature|ex-?prem\w*|pca|pma|cga|post-?(?:concept|menst)\w*|corrected|newborn|neonate)\b/i;
/** S-600, S-628: the words that make months a pregnancy's ("8 months pregnant", "5 mo preg", "G1P0 8 mo") or count from the
 * birth ("3 mo PP", "8 mo post C/S"), and the weaker ones, which a baby's line may hold too ("OB 8 mo", "8 mo C/S"). */
const MONTHS_PREGNANT =
  /\b(?:preg|pregnan\w*|gravid\w*|iup|ega|trimester|pp(?! tubes?)|post[- ]?partum|g\d+(?: ?p\d+)?|(?:post|after|since|s\/p|following|from)[- ](?:(?:an?|her|the|last|recent|repeat|stat) )*(?:c\/?s|c[- ]?sect\w*|cesarean|csxn|[rp]?ltcs|birth|delivery|n?svd|vaginal|vbac|labou?r))\b/i;
const OF_A_BIRTH = new RegExp(String.raw`\b(?:gestation\w*|ob|fet(?:al(?! hydroneph)|us)|c\/s)\b|${CESAREAN.source}|${LABOR.source}`, "i");
const OF_A_BABY = /\b(?:infant|baby|born|birth(?! plan)|newborn|pree?mie|premature(?! (?:labou?r|rupture|rom|contraction))|ex[- ]?(?:prem\w*|\d+))\b/i;
/** The mother's pregnancy, the weeks a baby was born at and "since birth", beside the baby's own months. */
const BABYS_OWN = /(?<!\d ?(?:mos?|months?) )\b(?:since|from) birth\b|\bmom(?:'s)?(?: is)? (?:pregnan\w*|gravid|g\d+(?: ?p\d+)?)|(?:\bborn\b|\[DATE\]).*?\bgestation\w*/gi;
const gestational = (line: string, age: { text: string; at: number }) => {
  const [before, after] = [line.slice(0, age.at), line.slice(age.at + age.text.length)];
  // "8 m/o" and "11m M" are ages by themselves.
  if (/m[/.]o|m\s|mo[mf]$/i.test(age.text)) return false;
  if (/\dmo|\smo|month|mth/i.test(age.text)) {
    if (/\bold$/i.test(age.text) || /^\s*(?:M|male|boy|girl|infant|baby)\b/i.test(after) || /\b(?:infant|baby)\s*$/i.test(before)) return false;
    // "7 mo gestation premature labor", "mom pregnant 8 mo": the months themselves are the pregnancy's.
    if (/^\s*(?:pregnan\w*|preg|gravid\w*|gestation\w*|iup|ega)\b/i.test(after) || /\b(?:pregnan\w*|preg|gravid\w*|iup|g\d+(?: ?p\d+)?)[\s,:@-]*$/i.test(before)) return true;
    const own = line.replace(BABYS_OWN, " ");
    if (MONTHS_PREGNANT.test(own)) return true;
    return OF_A_BIRTH.test(own) && !/^\s*(?:F|female)\b/i.test(after) && !OF_A_BABY.test(line);
  }
  if (!/w(?:ee)?ks?/i.test(age.text)) return false;
  if (/\d ?\+ ?$/.test(before)) return true;
  if (/\bold$/i.test(age.text)) return false;
  if (PREGNANCY.test(line) && !/\b(?:infant|baby)\b/i.test(line)) return true;
  if (parseInt(age.text, 10) < 12) return /^\s*(?:pca|pma)\b/i.test(after);
  return BORN.test(line) || !(/^\s*(?:[MF]|male|female|boy|girl|infant|baby)\b/i.test(after) || /\b(?:infant|baby)\b/i.test(line));
};

/** The patient's age written on a board: "72M", "72 yo F", "72y", "6 mo", "3 wk", "2 d". Returns months and the matched text. */
export function boardAge(line: string, typed = line): { months: number; text: string } | null {
  const age = ageWords(ownAges(line, typed));
  return age && !gestational(line, age) ? { months: age.months, text: age.text } : null;
}

/** A word of the birth itself ("RLTCS", "TOLAC", "Previa"): the name before the weeks ends there. */
const BIRTH_WORD = new RegExp(`^(?:${PREGNANCY.source}|${CESAREAN.source}|${LABOR.source}|${HERS})$`, "i");

/** S-661: any other illness by its last word: the surname after it is the patient's ("BOWEL OBSTRUCTION WALKER 77F"). */
const ILLNESS_END = /(?:\p{L}{3}(?:itis|osis|oma|emia)|\b(?:cancer|obstruction|perforation|torsion|abscess))$/iu;
export const endsDiagnosis = (text: string) => DIAGNOSIS_END.test(text) || ILLNESS_END.test(text);

/** The words written as an age, a pregnancy's weeks too: a patient's name stands before either ("C/S Vos 39 wks", D-07). */
export function ageWords(line: string): { months: number; text: string; at: number } | null {
  const pre = String.raw`(?<![\w./-])(\d{1,3}(?:\.\d{1,2})?)\s*`;
  const forms: [RegExp, (n: number) => number][] = [
    // S-819: "11m M" is months: the M or F after it is the sex.
    [/(?<![\w./-])([1-3]?\d)\s?m\s*\|?\s*[MF]\b(?![&/])/, (n) => n],
    [
      new RegExp(
        pre +
          String.raw`(?:-\s?)?(?:y\.o\.?|y\/o|y-o|yo|yrs?|years?|y)(?=[MF]?(?![a-z]))(?:[\s-]*old)?(?:\s*[MF]\b)?`,
        "i",
      ),
      (n) => Math.floor(n * 12),
    ],
    // "37 f" in a lower-case row; "37 fr" (a catheter size) is not an age. "80 | F" and "33, F" in a column board
    // (D-32g).
    [new RegExp(SEXED), (n) => n * 12],
    [
      new RegExp(pre + String.raw`(?:m\/o\b|m\.o\b\.?|mths?\b|mos?\b|months?\b|(?<=\d)mo[mf]\b)(?:\s*old)?`, "i"),
      (n) => Math.floor(n),
    ],
    [
      new RegExp(pre + String.raw`(?:wks?|weeks?)\b(?:\s*old)?`, "i"),
      (n) => Math.floor((n * 7) / 30.44),
    ],
    // "3 do", "3 d/o"; not "room 3 do first".
    [new RegExp(pre + String.raw`(?:(?:d|days?)\b\s*old|d\/o\b|do\b(?=\s*(?:$|[,;.|\n]|[MF]\b|\d)))`, "i"), () => 0],
    // S-661: "age 45", "Age: 45".
    [/\bage[d:]?\s*(\d{1,3})(?![\w./-]|\s*(?:to|kg|min)\b)/i, (n) => n * 12],
  ];
  for (const [re, toMonths] of forms) {
    // S-454: "2y ago" is when something was done.
    const hit = new RegExp(`${re.source}(?!\\s+ago\\b)`, re.flags).exec(line);
    if (!hit) continue;
    const months = toMonths(Number(hit[1]));
    if (months > MAX_AGE_YEARS * 12) continue;
    return { months, text: hit[0], at: hit.index };
  }
  return null;
}

/** Every "62M" on a line, whichever number boardAge picks. "5 F" may be a catheter size, so these are only ever used to
 * take more away (the name before one, an age over 89) or to leave the age to the resident; never as the answer. */
export function sexedAges(
  line: string,
): { months: number; text: string; index: number }[] {
  return [
    ...line.matchAll(new RegExp(SEXED, "g")),
  ]
    .filter((m) => Number(m[1]) <= MAX_AGE_YEARS)
    .map((m) => ({
      months: Number(m[1]) * 12,
      text: m[0],
      index: m.index,
    }));
}

/** Every "92 y", "95 yrs" and "92yoF" on a line, whosever it is and whenever it was: an age over 89 is an identifier. */
export const agesOver89 = (line: string): { months: number; text: string; index: number }[] =>
  [...line.matchAll(/(?<![\w./-])(\d{2,3}(?:\.\d{1,2})?)[ -]?(?:y\.o\.?|y\/o|y-o|yoa|yo|yrs?|years?|y)(?=[MF]?(?![a-z]))(?:[ -]*old)?(?:[ ]?[MF]\b)?/gi)]
    .filter((m) => Number(m[1]) >= 90)
    .map((m) => ({ months: Math.floor(Number(m[1]) * 12), text: m[0], index: m.index }));

/** B03: the age only when the line gives one answer. "72F TKA spinal, smoker 40 y" is 72: the case follows the age and
 * sex at once, and no tube is 72 French. "2 M Jones 62 y" and "10 F chest tube 72 y" hold two numbers that could be
 * the age and fall in different bands, so neither is taken and the resident is asked.
 * S-341: "82F asa 4E, smoker 40 y" is 82 too. M after a number above 12 (a fall of "3 M" is metres) or F above 60 that is
 * no body temperature can only be the age and sex, unless the second number stands beside a case of its own, or the line
 * speaks of a fall, a height, a distance or a temperature ("fell 15 M, 72 y"): then the resident is asked. Those words
 * are looked for in `typed`, the text before any name was taken out of it. */
export function clearAge(
  line: string,
  typed = line,
): ReturnType<typeof boardAge> {
  const age = boardAge(line, typed);
  if (!age) return age;
  const bare = /\d\s*(?:yrs?|years?|y)$/i.test(age.text), own = ownAges(line, typed);
  // S-428: "24M asa 2 tubes, 2 y": the same time, so M may be months.
  if (sexedAges(own).some((s) => /m$/i.test(s.text) && s.months === age.months * 12)) return null;
  // S-752: "62 yo TKA, 55 yo": the age with its sex, or neither. A bare M or F beside "yo" may be a tube.
  const old = [...own.matchAll(SAID_OLD)].filter((m) => Number(m[1]) <= MAX_AGE_YEARS);
  if (new Set(old.map((m) => Math.floor(Number(m[1])))).size > 1) {
    const sexed = old.filter((m) => /[mf]$/i.test(m[0]));
    return sexed.length === 1 ? { months: Math.floor(Number(sexed[0][1]) * 12), text: sexed[0][0] } : null;
  }
  const band = ageBandFromMonths(age.months);
  const after = (s: { index: number; text: string }) =>
    line.slice(s.index + s.text.length);
  const others = sexedAges(own).filter(
    (s) =>
      // S-819: of one band too, for the calculators read the months. Beside "62 yo" only where the number can be no tube.
      s.months !== age.months &&
      (bare || (ageBandFromMonths(s.months) === band && !/[mf]$/i.test(age.text) && (/M$/.test(s.text) || s.months > 42 * 12))) &&
      !NOT_AGE_BEFORE.test(line.slice(0, s.index)) &&
      !/^\s*(?:foley|sheath)\b/i.test(after(s)),
  );
  if (!others.length) return age;
  const [first] = others;
  // "28F lap chole 70 kg, epilepsy 14 yrs": no tube, where the years stand after a word in a part of their own.
  const between = line.slice(first.index + first.text.length, Math.max(0, line.indexOf(age.text, first.index))).split(/[,;.\n]/);
  const lasted = /^\d+F$/.test(first.text) && between.length > 1 && /[a-z]{3}[ \t]+$/i.test(between.at(-1)!) && !ofCase(between.at(-1)!);
  const french = /f$/i.test(first.text) && first.months <= 42 * 12 && !lasted;
  const next = /^\s+(?:[LR]\s+)?([\w-]+(?:\s+[\w-]+)?)/.exec(after(first))?.[1];
  const years = first.months / 12;
  // Never -1: that would cut the last letter off the line.
  const typedBefore = typed.slice(0, Math.max(0, typed.indexOf(first.text)));
  const surely =
    !MEASURED_BEFORE.test(typedBefore) &&
    !MEASURED_AFTER.test(after(first)) &&
    !TEMPERATURE.test(typed) &&
    !ROOM_BEFORE.test(typedBefore) &&
    !initialAndName(typed, first.text) &&
    (/M$/.test(first.text) ? years > 12 : years > 60 && (years < 95 || years > 107));
  return others.length === 1 &&
    first.index < line.indexOf(age.text) &&
    /[MF]$/.test(first.text) &&
    !french &&
    ((lasted && years >= 18) || (next && namedCase(next)) ||
      (surely && !ownCase(line, first.index + first.text.length, age.text)))
    ? { months: first.months, text: first.text }
    : null;
}

/** An age that is said to be one: "62 yo", "62 yo F", "9 year old". */
const SAID_OLD = /(?<![\w./-])(\d{1,3}(?:\.\d{1,2})?)[- ]?(?:y\.o\.?|y\/o|yoa|yo|(?:years?|yrs?|y)[- ]?old)(?:\s?[MF])?(?![a-z])/gi;

/** S-641, S-690: the patient's age and weight for the case page's calculators ("4 yo, 17 kg"), read with the words as typed;
 * "" for neither. An age over 89 is an identifier, and an age of another band than the case's is somebody else's. */
export function measuresRead(line: string, typed: string, ageBand?: string): string {
  const age = ageSaid(line, typed);
  const own = age && ageBandFromMonths(clearAge(age)!.months) === ageBand;
  return [own && age, weightSaid(patientsOwn(typed, age))].filter(Boolean).join(", ");
}

/** S-818: a first line without a donor's, the next patient's and a relative's weight. `age`: the patient's. */
export function patientsOwn(typed: string, age = firstAge(typed)): string {
  const own = age ? clearAge(age)?.months : undefined;
  return firstLine(typed, (its) => own === undefined || Math.abs((clearAge(its)?.months ?? -99) - own) <= 12);
}

/** The words of the patient's age, under 90, as they read again on their own: "14 wk" alone could be a pregnancy's. */
export function ageSaid(line: string, typed = line): string | undefined {
  const age = clearAge(line, typed);
  if (!age || age.months >= 90 * 12) return undefined;
  return [age.text.trim(), `${age.text.trim()} old`].find((t) => clearAge(t)?.months === age.months);
}

/**
 * S-808: a board line's age for the calculators, only where no other number on the line could be it. A bare "4 yrs", "16F" or "3 F" may
 * be a duration, a tube or a room ("T&A 8M, snoring x 4 yrs", "3 | F | 66 | TKA"); the band alone is then kept, as before.
 */
function sureAge(line: string, whole: string): string | undefined {
  const age = ageSaid(line, whole);
  if (!age) return undefined;
  const own = clearAge(age)!.months, at = line.indexOf(age), before = line.slice(0, Math.max(at, 0));
  // "11m hernia" is months. "DDKT, donor 24M", "T&A, brother 9yo": somebody else's, unless the row begins so.
  if (/\d ?m$/.test(age) && parseInt(age, 10) <= 36) return undefined;
  // "foley 16F, TURP 74M": the band alone.
  if (/\b(?:foley|cath\w*|sheath|tube)\s*\d{1,2}\s?F\b/i.test(whole) && sexedAges(whole).length > 1) return undefined;
  // "C/S, mom 31F" is the patient.
  const beside = CESAREAN.test(line) || LABOR.test(line) ? before.replace(/\b(?:mom|mother)\b/i, "") : before;
  if (/\b(?:donor|recipient|next|following|to follow|f\/b|sib\w*|bro(?:ther)?|sis(?:ter)?|son|daughter|mom|dad|mother|father|wife|husband)\b/i.test(beside.split(/[,;\t|]/).at(-1)!) && !/^\s*(?:living\s+)?(?:donor|recipient|next|following)\b[^,;\t|]*$/i.test(before)) return undefined;
  if (/[mf]$/i.test(age) && at >= 0 && /^[\s|,]*(?:1[3-9]|[2-9]\d|1[01]\d)(?![\w./:-]|\s*(?:kg|lbs?|min|h|cm|mm|in|wks?|weeks?|w|mos?|months?|days?|d|g|%)(?![a-z]))/i.test(line.slice(at + age.length))) return undefined;
  const others = [...ownAges(line, whole).replace(age, (m) => " ".repeat(m.length)).matchAll(/(?<![\w./-])(\d{1,3})(?:[- ]?(?:y\.o\.?|y\/o|yoa|yo|(?:years?|yrs?|y)(?:[- ]?old)?)|\s?[MF])(?![a-z&/])/gi)];
  return others.some((m) => Number(m[1]) <= 119 && Math.floor(own / 12) !== Number(m[1])) ? undefined : age;
}

/** S-341: words that make a later "15 M" metres or a count. */
const MEASURED_BEFORE =
  /\b(?:fall|falls|fell|fallen|drop(?:ped)?|jump(?:ed)?|dove|div(?:e|ed|ing)|thrown|ejected|climb\w*|height|high|depth|deep|distance|walk\w*|run|runs|ran|swims?|swam|roof|ladder|cliff|bridge|balcony|scaffold\w*|tree|window|met(?:er|re)s?|feet|ft|wbc|rbc|plts?|platelets|cells|units)\b/i;
const MEASURED_AFTER =
  /^\s*(?:fall|drop|jump|dive|high|height|deep|off|from|up|down|above|below|away|distance|walk|run|swim)\b/i;
/** A body temperature anywhere on the line, or a room's right before the number ("OR 68 F"), or a bed's ("Bed 14 M"). */
const TEMPERATURE =
  /\b(?:t|temps?|temperature|tmax|tcurrent|hypotherm\w*|hypertherm\w*|normotherm\w*|febrile|afebrile|fevers?|core|cool\w*|cold|warm\w*|rewarm\w*|heat\w*|ambient|bair|degrees?|deg|fahrenheit)\b|°/i;
const ROOM_BEFORE =
  /\b(?:OR|rooms?|rm|suite|bed|bay|pod|slot|spot|chair|stretcher|gurney|cubicle|curtain|station|floor|unit|ward|holding|pre-?op|pacu|\w{0,2}icu|ed|er|case|table|number|no\.?)\s*#?\s*$|#\s*$/i;
/** "14 M Jones": the M apart from its number may be the first name's initial, so the number may be anything. */
function initialAndName(typed: string, text: string): boolean {
  const at = typed.indexOf(text);
  const name = /^\.?\s+(\p{L}[\p{L}'’-]*)/u.exec(at < 0 ? "" : typed.slice(at + text.length))?.[1];
  return /\s[MF]$/.test(text) && !!name && mayBeName(name);
}

/** True when the "40 y" after a first age stands with a case of its own ("82F asa 4E, lap chole 40 y"): a case word
 * right before it, or a case after it in the same part of the line. */
function ownCase(line: string, from: number, age: string): boolean {
  const at = line.indexOf(age, from);
  const before = line.slice(from, at).split(PART).at(-1)!;
  const after = line.slice(at + age.length).split(PART)[0];
  const last = /([\w&-]+)\W*$/.exec(before)?.[1] ?? "";
  return (
    !!namedCase(after) ||
    ((isClinical(last) || isProcedureWord(last)) && !!namedCase(before))
  );
}

/** Words right before a number that make it something other than this patient's age now: a temperature, an aspirin or ASA
 * figure, an age in the history, a relative's age. */
const NOT_AGE_BEFORE =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at|asa(?:\s*[1-6]e?\s+(?:or|vs\.?))?|since|until|age|x|foley|sheath|mother|father|mom|dad|sister|brother|wife|husband)\s*:?\s*$/i;
/** The same after a bare "8 mo" or "5 y": a time span ("8 mo ago", "3 mo postpartum"), not an age. */
const NOT_AGE_AFTER =
  /^\s*(?:ago|later|prior|before|after|post\w*|pregnan\w*|gest\w*|hx|history|of|f\/u|follow\w*)\b/i;
const AGES: [RegExp, number, boolean][] = [
  [
    /(?<![\w./-])(\d{1,3}(?:\.\d{1,2})?)[- ]?(?:y\.o\.|y\/o|yoa|yo|(?:years?|yrs?|y)[- ]?old)(?=[MF]?(?![a-z]))/gi,
    12,
    false,
  ],
  [
    /(?<![\w./-])(\d{1,3})\s*(?:[|,]\s*)?[MF]\b(?![&/]|\s*(?:foley|sheath)\b)/gi,
    12,
    false,
  ],
  [/(?<![\w./-])(\d{1,3})\s?y\b(?![/.]|[- ]?old)/gi, 12, true],
  [/(?<![\w./-])(\d{1,3})[- ]?(?:m\/o|months?|mths?|mos?)\b/gi, 1, true],
];

/** Residents' short forms that no setup lists, as the word findProcedure knows. */
const SHORT: Record<string, string> = {
  cysto: "cystoscopy",
  csection: "c-section",
  cesarean: "c-section",
  appy: "appendectomy",
  hyst: "hysterectomy",
  crani: "craniotomy",
  bronch: "bronchoscopy",
};

/** The setup a line names, as one key; undefined for a line that names none, or for a labelled or history line
 * ("Plan: …", "s/p appendectomy"), which is part of one patient's note. Bypass and laparotomy are steps of other cases. */
export function namedCase(line: string): string | undefined {
  if (
    /^\s*[A-Za-z][\w /-]*:(?!\d)|\b(?:hx|history|prior|previous(?:ly)?|status post|psh|pmh)\b|\bs\/p\b/i.test(
      line,
    )
  )
    return undefined;
  const ids = findProcedure(
    line.replace(/[a-z]+/gi, (w) => SHORT[w.toLowerCase()] ?? w),
  )?.setupIds.filter(
    (id) => id !== "setup-cpb" && id !== "setup-laparotomy",
  );
  return ids?.length ? ids.join() : undefined;
}

/** Where one part of a typed line ends and the next begins. */
const PART = /[,;\n]|\b(?:then|and)\b/gi;

/**
 * B03: true when the text gives two different patient ages or two ASA classes, so its facts may belong to two
 * patients. Nothing read from such text is put on one case: the resident is asked. Once the patient's age is known, a
 * bare "3 mo" or "40 y" is how long something has lasted ("stent 3 mo", "smoker 40 y"); it is a second patient's age
 * only in a part of the text that names its own case, beside another case ("lap chole 45M GA, cleft palate 8mo GA").
 */
export function mixesPatients(text: string): boolean {
  const line = text.replace(ROOM, " ").replace(TIME, " ");
  const ages = new Set<number>();
  const spans: { n: number; start: number; end: number }[] = [];
  const cuts = [0, line.length, ...[...line.matchAll(PART)].map((m) => m.index)];
  if (line.includes("[AGE>89]")) {
    ages.add(90 * 12);
    cuts.push(line.indexOf("[AGE>89]") + "[AGE>89]".length);
  }
  for (const [re, months, span] of AGES)
    for (const m of line.matchAll(re)) {
      const n = Number(m[1]) * months;
      const end = m.index + m[0].length;
      if (
        n > MAX_AGE_YEARS * 12 ||
        NOT_AGE_BEFORE.test(line.slice(0, m.index)) ||
        (span && NOT_AGE_AFTER.test(line.slice(end)))
      )
        continue;
      if (span) spans.push({ n, start: m.index, end });
      else {
        ages.add(n);
        cuts.push(end);
      }
    }
  spans.sort((a, b) => a.start - b.start);
  if (!ages.size && spans.length) {
    ages.add(spans[0].n);
    cuts.push(spans[0].end);
  }
  const technique = (s: string) => anesthesiaHints.some(([re]) => re.test(statedWords(s)));
  for (const { n, start, end } of spans) {
    if (ages.has(n)) continue;
    const from = Math.max(...cuts.filter((c) => c <= start));
    const to = Math.min(...cuts.filter((c) => c >= end));
    const part = line.slice(from, to);
    const rest = `${line.slice(0, from)} ${line.slice(to)}`;
    const own =
      namedCase(part) ||
      (part.split(/[^A-Za-z-]+/).some(isProcedureWord) &&
        technique(line.slice(end, to)));
    if (own && (namedCase(rest) || technique(rest))) ages.add(n);
  }
  const roman = ["", "i", "ii", "iii", "iv", "v", "vi"];
  const classes = new Set(
    [
      ...line.matchAll(
        /\basa\s*(?:class\s*)?([1-6](?!\d)|iv|vi?|i{1,3})e?\b/gi,
      ),
    ].map((m) => Number(m[1]) || roman.indexOf(m[1].toLowerCase())),
  );
  return ages.size > 1 || classes.size > 1;
}

/** S-454: the lower-case "or 4" of "asa 3 or 4" is no room. */
const ROOM =
  /\b(?:OR|[Rr][Mm]|[Rr]oom|ROOM|[Ss]uite|SUITE|(?<!\b[Aa][Ss][Aa]\s*(?:[Cc]lass\s*)?[1-6][Ee]?\s+)[Oo]r)\s*#?\s*\d{1,3}[A-Za-z]?\b/g;
/** S-695: not the "110 kg" of a weight, nor "900 g"; "0900 G tube" is one. */
const TIME =
  /\b(?:[01]?\d|2[0-3]):?[0-5]\d(?!\s*(?:[Kk][Gg]s?|[Kk]ilo(?:gram)?s?|[Ll][Bb]s?|[Pp]ounds?|(?<!\b0\d*\s*)g(?:ms?|rams?)?)\b(?![-/ ]?(?:J[- ]?)?(?:tubes?|button|poem)\b))\s*(?:(?:[AaPp][Mm]?)(?!\p{L}))?\b|\b(?:1[0-2]|0?[1-9])\s*[AaPp][Mm]\b/gu;

/** S-454: "hx preeclampsia c/s" is not a high-risk one. */
const HIGH_RISK_CESAREAN = new RegExp(
  String.raw`(?<=\b(?<!\b(?:h\/o|${HX}|hx of|prior|prev(?:ious)?|no) )(?:high[- ]risk|placenta (?:previa|accreta)|preeclampsia).*)\b(?:c[- ]?section|cesarean|csxn|c\/s)\b`,
  "i",
);

/** ACGME procedure categories the label suggests; the resident confirms. Order matters: the first match wins. */
const categoryHints: [RegExp, ProcedureCategory][] = [
  [HIGH_RISK_CESAREAN, "High-risk cesarean section"],
  [/\b(c[- ]?section|cesarean)\b/i, "Cesarean section"],
  [CESAREAN, "Cesarean section"],
  [LABOR, "Vaginal delivery"],
  [new RegExp(String.raw`\b(${OFF_PUMP})\b`, "i"), "Cardiac without CPB"],
  [
    /\b(cabg|avr|mvr|valve|aortic root|bentall|cpb|bypass graft|lvad|heart transplant|mitral (?:repair|replacement|surgery)|minimally invasive mitral)\b/i,
    "Cardiac with CPB",
  ],
  [
    /\b(evar|tevar|endovascular aneurysm|endograft)\b/i,
    "Major vessel, endovascular",
  ],
  [
    /\b(aaa|aortobifem|aorto-?bifemoral|open aneurysm|carotid endarterectomy|cea)\b/i,
    "Major vessel, open",
  ],
  [
    /\b(coiling|thrombectomy|embolization|neuro ?ir)\b/i,
    "Intracerebral, endovascular",
  ],
  [
    new RegExp(String.raw`\b(aneurysm clip\w*|avm resection|clipping|(?:ec-?ic|sta-?mca) bypass|${CRANI_FOR_VESSEL})\b`, "i"),
    "Intracerebral, open vascular",
  ],
  [
    /\b(craniotomy|crani|hemicraniectomy|decompressive craniectomy|tumou?r resection(?=.*brain)|evd|burr hole)\b/i,
    "Intracerebral, open nonvascular",
  ],
  [
    /\b(lobectomy|pneumonectomy|vats|thoracoscop\w*|thoracotomy|wedge resection|esophagectomy|mediastin\w*)\b/i,
    "Intrathoracic, non-cardiac",
  ],
];

/**
 * W-03c: a block named with "catheter" after it ("adductor canal catheter", "ISB catheter") is a continuous block. The
 * same block word does not also count as a single shot; another block on the line still does.
 */
const BLOCK_CATHETER =
  /\b(?:block|isb|acb|interscalene|supraclavicular|infraclavicular|adductor(?: canal)?|femoral(?: nerve)?|popliteal|sciatic|paravertebral|fascia iliaca|tap|esp)\s+(?:block\s+)?catheter\b/i;

/**
 * S-030d: "popliteal" also names procedures ("femoral-popliteal bypass"): a popliteal artery, aneurysm, bypass or
 * entrapment is vascular surgery, not a block.
 */
const POPLITEAL_BLOCK =
  "(?<!fem(?:oral)?[- ])popliteal(?![- ](?:artery|aneurysm|bypass|entrapment))";

/** S-379: "block" alone is a nerve block; not a heart's, or one that names another technique or a day's list. */
const NERVE_BLOCK =
  "(?<!\\b(?:heart|av|branch|bite|bier|saddle|beta|spinal|epidural|caudal|subarachnoid|celiac|celiac plexus|stellate|ganglion|sympathetic|or)[- ])block(?! time)";

/** B11: ACB is an adductor canal block (content/regional.ts); "ACB x3" counts grafts, an aortocoronary bypass. */
export const ACB = /\bacb\b(?!\s*x\s*\d)/gi;

const anesthesiaHints: [RegExp, AnesthesiaType][] = [
  // B02: closed at the end of the word, or "csection" reads as "cse".
  [/\b(c\.?s\.?e|combined spinal)(?![a-z])/i, "Combined spinal-epidural"],
  [new RegExp(SPINAL.source, "i"), "Spinal"],
  [new RegExp(EPIDURAL.source, "i"), "Epidural"],
  [
    /\b(catheter|continuous) (block|nerve (block|cath(eter)?))s?\b/i,
    "Peripheral nerve block, continuous",
  ],
  [BLOCK_CATHETER, "Peripheral nerve block, continuous"],
  [
    new RegExp(
      `\\b(${NERVE_BLOCK}|isb|${ACB.source}|interscalene|supraclavicular|adductor(?!s?[- ](?:release|tenotomy|transfer|tendon|longus|magnus|psoas))|femoral nerve|${POPLITEAL_BLOCK}|tap blocks?|esp blocks?)\\b`,
      "i",
    ),
    "Peripheral nerve block, single shot",
  ],
  [new RegExp(`\\b(${MAC_TECHNIQUE}|sedation)\\b`, "i"), "MAC / sedation"],
  [/\b(ga|geta|general(?! surg)|ett|lma|dlt)\b/i, "General"],
];

/** S-379: what may stand before the case's own operation: a room, a time, an attending, the patient, an anesthetic, a
 * line, or a word for how or why it is done. Any other word before it is another operation or the patient's past.
 * S-454: a condition or a "no" with its word may stand there too ("hx COPD crani", "no PMH c/s"). */
const BEFORE_OPERATION =
  /\[[^\]]*\](?:\s*(?:yo?|[mf])\b)?|\b(?:(?:h\/o|hx(?: of)?|history of|pmh|s\/p|status post|old|prior|prev(?:ious)?|no|not|without)[\s:]+(?:(?:emergent|lap|ex|open|total|vp)\s+)*[\w'-]+|[\w-]+\s+(?:19[5-9]\d|20[0-2]\d|'\d\d|\d+\s?\w+\s+ago)|htn|cad|copd|osa|a-?fib|dm2?|esrd|ckd|chf|asthma|gerd|obese|non|maybe|perhaps|possibl[ey]|prob(?:ably)?|likely|was|or|to|vs\.?|versus|failed(?!\s+(?:tolac|induction|iol))|held|cancell?ed|declined|refused|if \w+|(?:\w+ ){0,2}blocks?|isb|acb|[rl]?ij|high[- ]risk|rpt|tiva|sab|local|npo|healthy|\d+g(?: p?ivs?)?|placenta(?: previa| accreta)?|previa|accreta|\d+ (?:p?ivs?|units?|ml|cc|min)|ropi|bupi|x\s?\d|perf|nicu|standby|post op|w\/o|(?:or|rm|room|cat(?:egory)?|bed)\s*#?\d+|dr\.?\s+[\w'’-]+|asa\s*(?:class\s*)?\w+(?:\/[iv]+|\s?e\b)?|\d+\s*-?\s*(?:yo|y\/o|yrs?|years?(?: old)?|y|mos?|wks?|weeks?|w)?\s*[mf]?|g\d+(?:\s*p\d+)?|male|female|man|woman|[mf]|(?:first|second|1st|2nd) case|case|to follow|tf|add[- ]?on|stat|urgent|emergent|emergency|crash|elective|scheduled|unscheduled|planned|primary|repeat|redo|re-?do|awake|asleep|robotic|robot|minimally invasive|mis|open|lap(?:aroscopic)?|thoracoscopic|vats|transhiatal|ivor lewis|mckeown|cervical|stereotactic|endoscopic|pterional|retrosigmoid|suboccipital|decompressive|frontal|temporal|parietal|occipital|posterior fossa|left|right|bilat(?:eral)?|[lrb]|bronch(?:oscopy)?|ebus|low transverse|classical|twins?|breech|term|preterm|iup|severe|preeclampsia|failed (?:tolac|induction|iol)|failure to progress|ftp|arrest of (?:descent|dilation)|nrfht|acute|chronic|sdh|subdural|tumou?r|ga|geta|gett|general|ett|dlt|lma|mac|sedation|spinal|epidural|cse|rsi|a-?lines?|art(?:erial)? lines?|cvl|central lines?|pac|tee|and|with|for|the|a)\b|\bw\/(?!\w)/gi;
/** "c/s x2" counts the past ones. */
const NOT_THE_OPERATION = /^\s*[-,(]?\s*x\s*\d/i;
const ownOperation = (text: string, start: number, end: number) =>
  !/\b(?:if|or)\s*$/i.test(text.slice(0, start)) &&
  !/[a-z]/i.test(text.slice(0, start).replace(BEFORE_OPERATION, " ")) && !NOT_THE_OPERATION.test(text.slice(end));

/**
 * S-379: in one typed line "block" alone is a nerve block only beside the place it numbs, straight after an anesthetic,
 * or after a plus sign. Elsewhere it is a heart's, a muscle relaxant's, a spinal's own level or a time slot.
 */
const TYPED_BLOCK = [
  String.raw`\b(?:nerve|regional|single[- ]shot|supraclav|infraclav|interscalene|axillary|adductor|femoral|fem|popliteal|pop|sciatic|saphenous|ankle|wrist|brachial plexus|plexus|preop|pre-op|post-?op|post op|pacu|penile|scalp|intercostal|fi|ax|digital)[- ]blocks?\b`,
  String.raw`\b(?:ga|geta|gett|general|ett|lma|mac|sedation)\s*(?:\+|&|\/|,|and\b|with\b|w\/|plus\b|,?\s*then\b)?\s*blocks?\b`,
  String.raw`\b(?:spinal|epidural|cse)\s*(?:(?:\+|&|\/|and\b|with\b|w\/|plus\b|,?\s*then\b)\s*blocks?\b|,\s*blocks?\b(?=\s*(?:$|[,;.+&]|asa\b|\d|with\b|w\/|for\b|by\b)))`,
  String.raw`(?<!\/)\+\s*blocks?\b`,
].join("|");
/** Not a block given: a level ("block to T4"), a list ("block room", "block 4"). */
const NOT_A_BLOCK = String.raw`(?!\s*(?:(?:up )?to\b|at\b|level\b|height\b|room\b|time\b|list\b|[tl]\d|#?\d+\b(?!\s*-?\s*(?:yo|y\/o|yrs?|years?|y|mos?|[mf]|ml|cc|min|mg)\b)))`;
/**
 * S-379: the board's short forms that mean one thing on any line. Its looser words ("valve", "LVAD", "EVD",
 * "embolization", "popliteal", "supraclavicular", "femoral nerve") also name what the patient has or where the surgeon
 * cuts, so they count only beside the word that makes them this case's operation or block.
 */
const SURE_TECHNIQUES: [RegExp, AnesthesiaType][] = [
  [/\b(?:c\.s\.e|combined spinal)(?![a-z])/i, "Combined spinal-epidural"],
  [
    /\b(?:catheter|continuous) (?:block|nerve (?:block|cath(?:eter)?))s?\b/i,
    "Peripheral nerve block, continuous",
  ],
  [BLOCK_CATHETER, "Peripheral nerve block, continuous"],
  [
    new RegExp(
      `(?:\\bisb\\b|${ACB.source}|(?:${TYPED_BLOCK})${NOT_A_BLOCK})`,
      "i",
    ),
    "Peripheral nerve block, single shot",
  ],
];
const SURE_CATEGORIES: [RegExp, ProcedureCategory][] = [
  [HIGH_RISK_CESAREAN, "High-risk cesarean section"],
  [CESAREAN, "Cesarean section"],
  [
    /\b(?:bentall|coronary (?:artery )?bypass|aortic root (?:replacement|repair)|(?:tricuspid|heart|cardiac) valve (?:replacement|repair)|lvad (?:placement|implant\w*|insertion))\b/i,
    "Cardiac with CPB",
  ],
  [
    /\b(?:neuro ?ir|(?:stroke|cerebral|intracranial|brain|mca|mma|middle meningeal(?: artery)?)(?: avm| aneurysm)? (?:thrombectomy|embolization))\b/i,
    "Intracerebral, endovascular",
  ],
  [
    /\b(?:crani|burr hole|evd (?:placement|insertion))\b/i,
    "Intracerebral, open nonvascular",
  ],
  [
    /\b(?:esophagectomy|mediastinoscopy|(?:r[uml]l|l[ul]l|upper|middle|lower|robotic) lobectomy)\b/i,
    "Intrathoracic, non-cardiac",
  ],
];
/** A block that did not work is not this case's technique. */
const FAILED_BLOCK =
  /\bfailed (?:(?!then\b|and\b|so\b|now\b)[\w/-]+ ){0,2}(?:blocks?|isb)\b|\b(?:blocks?|isb)(?: catheter)?(?: x\s?\d)? (?:has |had |was )?(?:failed|unsuccessful|(?:did not|didn['’]?t|not) work\w*)\b/gi;

/** S-454: `text` without a block that failed or words that state no technique. */
const statedIn = (text: string) => statedWords(text).replace(FAILED_BLOCK, (m) => " ".repeat(m.length));

/** One spinal-epidural is one technique, not a spinal and an epidural too. */
const withoutParts = (types: AnesthesiaType[]) =>
  types.filter((t) => !types.includes("Combined spinal-epidural") || !/^(?:Spinal|Epidural)$/.test(t));

/**
 * S-379: what the board's short forms add to one typed case ("ISB", "csxn", "crani"), so "Start the case" and "Just
 * log it" save the same technique and category. A word the line rules out ("no block") or leaves open adds nothing.
 */
export function addBoardWords(
  p: Pick<ParsedCase, "clean" | "fields" | "evidence" | "missing">,
): void {
  const have = p.fields.anesthesia ?? [];
  const text = statedIn(p.clean);
  const found: [AnesthesiaType, string][] = [];
  for (const [re, type] of SURE_TECHNIQUES) {
    // A catheter is not also a single shot.
    const kind = type.split(",")[0];
    if ([...have, ...found.map(([t]) => t)].some((t) => t.startsWith(kind))) continue;
    const hit = live(re, text);
    if (hit) found.push([type, hit[0]]);
  }
  if (found.length) {
    p.fields.anesthesia = withoutParts([...have, ...found.map(([t]) => t)]);
    p.evidence.anesthesia = [p.evidence.anesthesia, ...found.map(([, w]) => w)]
      .filter(Boolean)
      .join(", ");
    p.missing = p.missing.filter((m) => m !== "Anesthesia type");
  }
  if (/high-risk|vaginal/i.test(p.fields.category ?? "")) return;
  const own = withoutPast([...categoryHints, ...SURE_CATEGORIES], p.clean);
  // The c/s that is this line's own operation wins over a heart or brain operation named after it.
  for (const [re, category] of p.fields.category ? SURE_CATEGORIES.slice(0, 2) : SURE_CATEGORIES) {
    const hit = categoryIn([[re, category]], own) && live(re, own);
    if (!hit || !ownOperation(own, hit.index, hit.index + hit[0].length)) continue;
    p.fields.category = category;
    p.evidence.category = hit[0];
    return;
  }
}

/** B08: whole phrases the name rule keeps: "dental rehab" and each setup alias written without a capital ("wisdom teeth").
 * An alias with a capital may hold a surname ("Ross procedure"), so it is left out. */
const casePhrases = new Set([
  "dental rehab",
  ...caseSetupIndex
    .flatMap((s) => s.aliases)
    .filter((a) => a === a.toLowerCase()),
]);
/** True when nothing in the words could be a name: each is a procedure word, or together they are a listed phrase. */
const isCaseName = (words: string[]) =>
  words.every(isProcedureWord) || casePhrases.has(words.join(" "));

/** S-599: a short form in capitals that Gas knows ends a name ("RLTCS Ormond 34F"). */
const endsRun = (w: string) => CAPS.test(w) && !isClinical(w) && !mayBeName(w) && !BIRTH_WORD.test(w);

/** S-629: a word of a body part, a disease or an operation ("Wedge", "Distal") that is no surname. An everyday word
 * ("With"), an eponym ("Slocum", "Paget") and a word like "Whiting" may be one. */
const ofTheCase = (word: string) => {
  const w = word.toLowerCase();
  if (w.length < 3 || mayBeSurname(word) || NAME_TOO.has(w) || eponyms.has(w) || !inListsAsTyped(word)) return false;
  return isProcedureWord(w) || !(everydayWords.has(w) || /(?<!iz)ing$/.test(w));
};

/**
 * S-599, S-629: true when words before an age or a pregnancy's weeks are the case and no name: "Fetal Distress", the "Distal
 * Radius" of "ORIF Distal Radius 45F", the "Stone" of "Kidney Stone", the "McDonald" of "Cerclage McDonald". "C/S Stone
 * 39w0d" is a patient, and so is "Appendicitis Stone 19M": before an ordinary age each word has to be ofTheCase or stand
 * beside the next in a setup's own text. `weeks` asks less.
 */
export function caseWords(words: string[], before: string, weeks = false): boolean {
  const last = /(\p{L}[\p{L}'’&-]*)\s*$/u.exec(before)?.[1] ?? "";
  if (words.length === 1 && last && setupPhrase(last, words[0])) return true;
  if (DIAGNOSIS_END.test(before + words.join(" ")) || (ILLNESS_END.test(words.join(" ")) && !words.some(mayBeSurname))) return true;
  if (wholePhrase(words) && words.some(ofTheCase)) return true;
  if (words.some(mayBeName)) return false;
  if (endsRun(last) && !endsDiagnosis(before.trimEnd())) return true;
  if (weeks) return words.length > 1 || !mayBeSurname(words[0]);
  return words.every((w, i) => ofTheCase(w) || (i > 0 && setupPhrase(words[i - 1], w)) || (i + 1 < words.length && setupPhrase(w, words[i + 1])));
}

/**
 * D-32b: the patient's name on a board sits just before the age ("Jane Doe 81 yo", "DOE, JANE 81F",
 * "| Ravi Tamsin | 54 yo", "Lena Vos DOB 03/14/1997 29F", "TKA (Otto Fenn, 67 M)"). Walk back from the age over
 * separators and labelled identifiers, then take up to four name-shaped words joined by spaces or one comma,
 * stopping at a clinical word. Title-case runs may be one word; ALL CAPS runs need two words; lower-case runs need two
 * words and must open the line. Returns the span in `before`, or null.
 * B08: a lower-case run that is wholly a procedure ("cleft palate", "wisdom teeth"; isCaseName) stays. One other word
 * in it can be a surname ("smith cleft palate"), so such a run still goes whole.
 * S-599: a short form in capitals that Gas knows ends the run too ("RLTCS Ormond 34F"). `weeks`: a pregnancy's weeks
 * follow, not an age. One surname in capitals goes there too ("C/S ORMOND 38w5d"), words that can be no surname stay
 * ("Fetal Distress 39 wks"), and a titled name is staff.
 * S-627: a surname in small letters goes wherever the line has it before the age, where no list knows it (unlistedBefore).
 */
export function nameBeforeAge(before: string, attendings: string[], weeks = false): { start: number; end: number } | null {
  const run = nameRun(before, attendings, weeks);
  const last = unlistedBefore(before, attendings, weeks);
  // "perforated ulcer hendrickson 66m": of a run in small letters, the words that can be no name stay.
  const rest = run && last && last.start > run.start ? (before.slice(run.start, last.start).match(/[\p{L}'’&-]+/gu) ?? []) : [];
  const name = rest.length && rest.every((w) => LOWER.test(w) && ofTheCase(w)) ? last : (run ?? last);
  // S-661: "Lap chole jane Whitcombe 45F".
  const first = name && /(?<![\p{L}\d'’-])(\p{Ll}[\p{L}'’-]+)\s+$/u.exec(before.slice(0, name.start));
  return first && givenNames.has(first[1]) && !isKnown(first[1]) ? { start: first.index, end: name.end } : name;
}

const FAMILY = /^(?:newborn|pree?mie|infant|mom|mum|mother|dad|father|parents?)$/i;
function nameRun(
  before: string,
  attendings: string[],
  weeks = false,
): { start: number; end: number } | null {
  // Labelled identifiers between the name and the age count as separators; positions are kept.
  let mask = before;
  for (const f of findIdentifiers(before, attendings))
    if (f.type !== "NAME")
      mask =
        mask.slice(0, f.start) +
        " ".repeat(f.end - f.start) +
        mask.slice(f.end);
  // A nickname in quotes ("Robert \"Bobby\" Kessler") reads as one more name word (D-32g).
  mask = mask.replace(/["“”]/g, " ");
  let end = /[\s|,;:()\[\]–—-]*$/.exec(mask)!.index;
  const words: { w: string; s: number }[] = [];
  let i = end;
  // S-627: "DOWN SYNDROME WALKER 14F": one word after a diagnosis is the patient, in capitals or small letters too.
  let diagnosed = false;
  while (words.length < 4) {
    const m = /(\p{L}[\p{L}'’&-]*\.?)$/u.exec(mask.slice(0, i));
    if (!m) break;
    const w = m[1];
    // The E of "asa 4E", the F of "72F" and the S of "C/S" are no initial.
    if (INITIAL.test(w) && /\d$|\bc\/$/i.test(mask.slice(0, i - w.length))) break;
    // "preemie, mom 31F" (S-670).
    if ((!LOWER.test(w) && BIRTH_WORD.test(w)) || FAMILY.test(w)) break;
    if (weeks && /^(?:dr|attending)\b/i.test(w)) return null;
    diagnosed = DIAGNOSIS_END.test(mask.slice(0, i)) || (words.length > 0 && ILLNESS_END.test(mask.slice(0, i)));
    if (diagnosed) break;
    // A small-letter word before a name in capitals or Title case is the case's ("C/S twins Ormond 36w").
    if (LOWER.test(w) && !PARTICLE.test(w) && words.length && words.every((x) => !LOWER.test(x.w))) break;
    // Not one that ends the run anyway ("TKA Burns 71M"): there a surname that is also a known word goes.
    if (endsRun(w) && words.length && words.every((x) => !CAPS.test(x.w))) break;
    const particle =
      PARTICLE.test(w) && words.length > 0 && TITLE.test(words[0].w);
    const suffix = SUFFIX.test(w) && words.length === 0;
    if (
      !particle &&
      !suffix &&
      (isClinical(w) ||
        !(TITLE.test(w) || CAPS.test(w) || INITIAL.test(w) || LOWER.test(w)))
    )
      break;
    const s = i - w.length;
    words.unshift({ w, s });
    const gap = /(?:\s*,\s*|\s+)$/.exec(mask.slice(0, s));
    if (!gap || gap.index === 0) {
      i = gap ? 0 : s;
      break;
    }
    i = gap.index;
  }
  // Also with a bar between: "DOWN SYNDROME | WALKER 14F".
  if (words.length) diagnosed ||= endsDiagnosis(mask.slice(0, words[0].s).replace(/\s*\|\s*$/, ""));
  // A run never starts on a particle ("lap chole de Vries" keeps "de" out of the name check below).
  while (words.length && PARTICLE.test(words[0].w)) words.shift();
  const core = words.filter((x) => !SUFFIX.test(x.w) || x !== words.at(-1));
  if (!core.length || core.every((x) => INITIAL.test(x.w))) return null;
  let start = words[0].s;
  const atLineStart = /^[\s|,;:()\[\]–—-]*$/.test(mask.slice(0, start));
  const lower = core.filter(
    (x) => LOWER.test(x.w) && !PARTICLE.test(x.w),
  ).length;
  const caps = core.filter((x) => CAPS.test(x.w)).length;
  const named = core.filter((x) => !INITIAL.test(x.w)).length;
  if (caseWords(core.map((x) => x.w), mask.slice(0, start), weeks)) return null;
  const surname = diagnosed && core.every(({ w }) => mayBeSurname(w) || !everydayWords.has(w.toLowerCase()) || NAME_TOO.has(w.toLowerCase()));
  if (lower && !surname && (lower !== core.length || core.length < 2 || !atLineStart))
    return null;
  // ALL CAPS names come as a run of two or more ("DOE, JANE"); one CAPS word, or CAPS mixed with Title-case words,
  // is an abbreviation beside a procedure ("AV Fistula", "Cataract Extraction OS", D-32d).
  if (caps && (caps !== named || (caps < 2 && !surname && !((weeks || diagnosed) && core.some((x) => x.w.length > 4))))) return null;
  // The name before it is already gone ("[NAME] MIS TLIF | 45F"), so capitals Gas knows are the case.
  if (
    caps &&
    /\[NAME\][\s|,;]*$/.test(before.slice(0, start)) &&
    core.every((x) => !mayBeName(x.w))
  )
    return null;
  // S-427, S-709: the case at either end is no part of the name: "Smith Sigmoid 62M", "Sleepy 45F".
  // After a title any word is a name: "Dr Example 45F".
  if (!weeks && !lower && !caps && !core.some((x) => /^(?:dr|mr|mrs|ms|miss|mx|prof)\.?$/i.test(x.w))) {
    const mine = nameIn(core.map((x) => x.w), " 45F", mask.slice(0, start));
    if (!mine) return null;
    if (mine[1] < core.length) end = core[mine[1] - 1].s + core[mine[1] - 1].w.length;
    start = core[mine[0]].s;
  }
  const text = before.slice(start, end);
  if (onlySaved(text, attendings)) return null;
  if (lower && isCaseName(core.map((x) => x.w))) return null;
  return { start, end };
}

/**
 * S-627: what nameRun leaves right before the age or the weeks: a surname in small letters ("c/s ormond 34F"), or one after
 * a word of the case ("MCDA twins Lindqvist 34F"). The first name and the small words that stand with it go too. A word in
 * capitals of three letters or fewer stays: it is a short form more often.
 */
function unlistedBefore(before: string, attendings: string[], weeks: boolean): { start: number; end: number } | null {
  // "lap chole ormond asa 3 71m", "C/S Ormond G2P1 34F", "lap chole ormond j 45f" (S-661).
  const end = before.replace(/(?:[\s|,;:()\[\]–—-]|(?<=\p{L}{3},? )[a-z]\.?(?=[\s|,;)]|$)|\basa\s*(?:class\s*)?(?:[1-6]|iv|vi?|i{1,3})\s*e?(?![^\s|,;)])|\bg\d+(?: ?p\d+)?(?![^\s|,;)]))*$/iu, "").length;
  let start = end;
  let found = false;
  for (let i = end, n = 0; n < 4; n++) {
    const w = /(?<![\p{L}\d/&'’-])\p{L}[\p{L}'’-]*$/u.exec(before.slice(0, i))?.[0];
    if (!w || BIRTH_WORD.test(w) || DIAGNOSIS_END.test(before.slice(0, i))) break;
    const name = !(CAPS.test(w) && w.length < 4) && surnameBeforeAge(w, before.slice(0, i - w.length));
    if (!name && !(found && (PARTICLE.test(w) || givenNames.has(w.toLowerCase())))) break;
    found ||= name;
    start = i - w.length;
    const gap = /(?:\s*,\s*|\s+)$/.exec(before.slice(0, start));
    if (!gap) break;
    i = gap.index;
  }
  if (!found || (weeks && /\b(?:dr\.?|attending:?)\s*$/i.test(before.slice(0, start)))) return null;
  const staff = attendings.some((a) => savedName(before, a, attendings).some((p) => p.start < end && p.end > start));
  // The initial after the surname goes with it; an "f" or "m" there may be the sex.
  return staff ? null : { start, end: end + (/^,?\s+[^mf\W\d]\.?(?=[\s|,;)]|$)/i.exec(before.slice(end))?.[0].length ?? 0) };
}

const COMMA_NAME = new RegExp(`^\\s*(${NAME_WORD},\\s*${NAME_WORD})\\b`);
/** W-03b: "Dr. Okafor", "Dr Ada Okafor", "attending: Okafor"; the name is one or two name words. S-034b: "Attending Dr.
 * Okafor" and "Attending: Dr Okafor" take the title with the cue, so the name is "Okafor", never "Dr". */
const STAFF_TITLE = new RegExp(
  `\\b(?:(?:[Aa]ttending:?\\s+)?Dr\\.?|[Aa]ttending:?)\\s+(${NAME_WORD}(?:\\s+${NAME_WORD})?)\\b`,
);
/** The names the board reader removes as the patient's before it looks for staff: a name right before an age and sex
 * ("Dr. Example 45M"), and "Lastname, Firstname" opening the line. Returns the line with them removed. */
function removePatientNames(
  line: string,
  attendings: string[],
): { rest: string; names: Finding[]; age: ReturnType<typeof ageWords> } {
  let rest = line;
  const boardNames: Finding[] = [];
  // S-455: read in plain letters, so "62 Márquez" is not 62 M; an age has none but plain letters itself.
  const age = ageWords(plainLetters(rest));
  const own = age && !gestational(plainLetters(rest), age) ? age : null;
  // The resident sees every removal in the review.
  const takeName = (at: number, text: string, weeks: boolean) => {
    const before = rest.slice(0, at);
    const n = newbornsOperation(before, text, rest.slice(at + text.length)) ? null : nameBeforeAge(before, attendings, weeks);
    if (n) {
      boardNames.push({
        type: "NAME",
        text: before.slice(n.start, n.end),
        start: n.start,
        end: n.end,
      });
      // S-455: "pt" goes with its name, or the de-identifier takes the case after the age for a second name. Before a
      // titled name it stays, so that name is not taken for staff.
      const titled = /^[\s,;:|-]*(?:dr|att|staff|anesth)/i.test(rest.slice(at + text.length));
      const cue = titled ? null : PATIENT_CUE.exec(before.slice(0, n.start));
      rest =
        before.slice(0, cue?.index ?? n.start) + " " + before.slice(n.end) + rest.slice(at);
    }
  };
  if (age) takeName(rest.indexOf(age.text), age.text, !own);
  // S-599: before the weeks of a pregnancy too, whether or not the line has an age.
  const weeks = WEEKS_ALONG.exec(plainLetters(rest));
  if (weeks && !(age && rest.indexOf(age.text) === weeks.index)) takeName(weeks.index, weeks[0], true);
  // Those weeks stay: without them the "GA" of "GA 32 wks" would read as a general anesthetic.
  // "Priya is a 42 yo F": the de-identifier knows the name by the age after it.
  if (own && !/\b(?:is|was)(?:\s+an?)?\s*$/i.test(rest.slice(0, rest.indexOf(own.text)))) rest = rest.replace(own.text, " ");
  // "Lastname, Firstname" opening a line is a name.
  const comma = COMMA_NAME.exec(plainLetters(rest));
  // S-455: the name as typed; the plain letters only show where it ends.
  const both = comma ? rest.slice(comma[0].length - comma[1].length, comma[0].length) : "";
  // S-427: "Osborne, Ex Lap" is Osborne and her operation, and "Sevo, Nitrous" nobody.
  const parts = both.split(/,\s*/);
  const mine = both && nameIn(parts, rest.slice(comma![0].length));
  const name = !mine ? "" : mine[1] - mine[0] === 2 ? both : parts[mine[0]];
  if (name && !parts.slice(...(mine as [number, number])).some(isClinical)) {
    boardNames.push({
      type: "NAME",
      text: name,
      start: 0,
      end: name.length,
    });
    rest = rest.replace(name, " ");
  }
  return { rest, names: boardNames, age };
}

/** D-07: the name before any "62M" the rules above left, taken last, so nothing they remove can come back. The name
 * starts after the age before it: "72F Mary Vos 45M" is Mary Vos, not "F Mary Vos". */
function removeMoreNames(
  text: string,
  attendings: string[],
): { rest: string; names: Finding[] } {
  const plain = plainLetters(text);
  const ages = sexedAges(plain);
  const names: Finding[] = [];
  let rest = text;
  // S-661: "lap chole ormond f 45": the sex first, only for a surname no list knows.
  for (const m of [...plain.matchAll(/(?<![^\s|,])[mf]\s?\d{1,3}(?=\s*(?:$|[|,;]))/gi)].reverse()) {
    const n = unlistedBefore(text.slice(0, m.index), attendings, false);
    if (!n) continue;
    names.push({ type: "NAME", text: text.slice(n.start, n.end), ...n });
    rest = rest.slice(0, n.start) + " " + rest.slice(n.end);
  }
  if (names.length) return { rest, names };
  for (const s of [...ages].reverse()) {
    const from = Math.max(
      0,
      ...ages.map((x) => x.index + x.text.length).filter((e) => e <= s.index),
    );
    const n = nameBeforeAge(text.slice(from, s.index), attendings);
    if (!n) continue;
    const [start, end] = [n.start + from, n.end + from];
    names.push({ type: "NAME", text: text.slice(start, end), start, end });
    rest = rest.slice(0, start) + " " + rest.slice(end);
  }
  return { rest, names };
}

/** S-338: the names after the age, after "for", in a row or alone, found in the line as written, so the spans are the
 * line's own. Rooms, times and labelled identifiers are blanked, not cut. */
export const namesAfterAge = (line: string, attendings: string[], inNote = false): Finding[] => lastAfterAge(line, attendings, inNote);
const lastAfterAge = keepLast((line: string, attendings: string[], inNote: boolean): Finding[] => {
  const blank = (x: string) => " ".repeat(x.length);
  let masked = line;
  for (const f of identifiersIn(line, attendings))
    // S-455: "asa 3 Zoe St Clair" is no street, and "TKA in Ellis, Louis" no town.
    if (f.type !== "NAME" && f.type !== "AGE>89" && !(f.type === "PLACE" && (/\bSt\.?$/.test(f.text) || /^(?:,\s*|\s+(?:\p{Lu}\.?\s+|ben\s+)?)\p{Lu}[\p{Ll}'’]/u.test(line.slice(f.end)))))
      masked =
        masked.slice(0, f.start) + blank(f.text) + masked.slice(f.end);
  // S-455: with "10 0730" blanked as a number, "OR     45M" is no room, and the age has to stay.
  masked = masked.replace(ROOM, (m) => (/\s{4}/.test(m) ? m : blank(m))).replace(TIME, blank);
  return laterNames(line, masked, attendings, inNote);
});

/** S-455: the small words inside a surname ("de la Cruz", "St. Clair"). They go with the name, never alone: "LA CLOT". */
const SMALL = /^(?:de|da|del|della|di|du|dos|das|van|von|der|den|la|los|las|le|bin|ibn|al|el|ter|ten|des|mc|st|ste|ó)$/i;
/** The words of those names still in `clean`, taken out last, so nothing the rules above remove can come back. */
function removeLaterNames(
  line: string,
  clean: string,
  attendings: string[],
  inNote: boolean,
): { rest: string; names: Finding[] } {
  const names = namesAfterAge(line, attendings, inNote);
  let rest = clean;
  const drop = (words: string, after: string) => {
    rest = rest.replace(new RegExp(`(?<![\\p{L}\\d])${words}${after}`, "gu"), " ");
  };
  // The whole name first, then its words: another rule may have taken part of it already.
  for (const f of names) {
    const words = f.text.match(/\p{L}[\p{L}'’-]*/gu) ?? [];
    for (const text of [f.text, ...words.filter((w, i) => w.length > 1 && (!SMALL.test(w) || i === words.length - 1))])
      drop(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "(?![\\p{L}\\d])");
    // What is left of "de la" stands before the tag or the gap where the rest of the name was.
    const small = words.filter((w) => SMALL.test(w)).join("|");
    if (small) drop(`(?:${small})\\.?(?:\\s+(?:${small})\\.?)*`, "(?=\\s*\\[NAME\\]|\\s{2}|\\s*[,;|]|\\s*$)");
  }
  return { rest, names };
}

/** S-034a: the names one line holds that the board reader reads as the patient's (rooms and times ignored). The
 * single-case review strip uses this so it never offers as attending a name the board reader would remove as the
 * patient's. Called only by local review code; the result never leaves the device. */
export function boardPatientNames(
  typed: string,
  staff: string[],
): string[] {
  const line = oneSpelling(typed);
  const attendings = staff.map(oneSpelling);
  const people = withoutPeople(line, readPeople(line, attendings));
  const text = people.rest.replace(ROOM, " ").replace(TIME, " ");
  return [
    ...new Set(
      [
        // S-780: a patient with a saved surname, by the whole name: the surname alone may be the attending's elsewhere. S-779: also by
        // the surname and one initial, "DIAZ J".
        ...people.names.filter((n) => /\p{L}[^\p{L}]+\p{L}/u.test(n.text) && /\p{L}{2}/u.test(n.text)),
        ...removePatientNames(text, attendings).names,
        ...removeMoreNames(text, attendings).names,
        ...namesAfterAge(line, attendings),
        // S-613: beside the age, which the message leaves out before its last check.
        ...uncasedNames(typed, []).map(([a, b]) => ({ text: typed.slice(a, b) })).filter((n) => !attendings.some((a) => a.split(/[\s,]+/).includes(n.text))),
      ].map((n) => n.text.replace(/ -$/, "")),
    ),
    // The longest first: of "John" and "John Zebra" the whole name has to go.
  ].sort((a, b) => b.length - a.length);
}

/** S-601: a "C/S" or "CS" that may be a cesarean: nothing shows a neck, a consult or a culture, and no other operation is named. */
export function mayBeCesarean(line: string): boolean {
  if (!/\bc\/?s\b/i.test(line)) return false;
  // An earlier one ("after C/S", "C/S scar") is not this case.
  const own = withoutPast([[/\bc\/?s\b/i, true], ...categoryHints], line.replace(ROOM, " ").replace(TIME, " "));
  const other = (w: string) => !!w && !/^conver/i.test(w) && !BIRTH_WORD.test(w) && isCase(w.toLowerCase());
  return MAY_BE_CESAREAN.test(own) && !NO_BIRTH.test(own) && !own.split(/[^\p{L}'’-]+/u).some(other);
}

/** "Mr." or "name:" before a patient's whole name, which goes with it. */
const NAME_CUE = /(?:\b(?:pt|patient|mr|mrs|ms|miss|mx)\b[\s:.,=-]*(?:name\b[\s:=-]*)?|\bname\b[\s:=-]*)$/i;

/** S-670: a line without the attending and without each patient who has a saved surname, letter for letter, so that nothing
 * else moves; and the names among those words. */
function withoutPeople(line: string, reading: Reading): { rest: string; names: Finding[] } {
  const names: Finding[] = [];
  let rest = line;
  for (const p of reading.people) {
    if (p.is === "kept" || (p.is === "attending" && p !== reading.attending)) continue;
    const whole = p.to > p.end || p.from < p.start;
    const cue = p.is === "gone" && NAME_CUE.exec(line.slice(0, p.from));
    // "pt Lee" is the de-identifier's own to take, unless Lee is the attending as well.
    if (cue && !whole && !reading.people.some((x) => x.i === p.i && x.is !== "gone")) continue;
    const from = whole && cue ? cue.index : p.from;
    rest = rest.slice(0, from) + " ".repeat(p.to - from) + rest.slice(p.to);
    for (const s of p.is === "gone" ? [{ start: from, end: p.to }] : notStaff([p])) names.push({ type: "NAME", text: line.slice(s.start, s.end), ...s });
  }
  return { rest, names };
}

/** `heading`: the board's row of column names, where it has one. `said`: the words before names were taken out of `typed`;
 * they say whose each age and weight is (S-690). */
export function parseBoardLine(
  typed: string,
  staff: string[],
  inNote = false,
  heading = "",
  said = typed,
): BoardLine | null {
  const line = oneSpelling(typed);
  const whole = oneSpelling(said);
  const spelled = staff.map(oneSpelling);
  const reading = readPeople(line, spelled, heading);
  const attendings = keptOf(reading, line, spelled);
  const { rest: own, names: boardNames } = withoutPeople(line, reading);
  const removed = removePatientNames(own.replace(ROOM, " ").replace(TIME, " "), attendings);
  let rest = removed.rest;
  boardNames.push(...removed.names);
  const aged = [line, whole].map((l) => l.replace(ROOM, " ").replace(TIME, " ")) as [string, string];
  const age = removed.age && clearAge(...aged);
  // The age that was cut out may be a relative's ("51M L4-5 fusion, FHx mother CAD 40 yo"): the patient's leaves the case's name too.
  if (age && age.text !== removed.age?.text) rest = rest.replace(age.text, (m) => " ".repeat(m.length));
  let attending: string | undefined = reading.attending && staff[reading.attending.i];
  // W-03b: a titled name ("Dr. Okafor", "attending Ada Okafor") is staff, not a patient (ADR-002 §4): it becomes the
  // attending. Not when a patient cue comes right before it ("patient Dr. Smith"); a titled name right before an age
  // and sex, or in "Lastname, Firstname" form, was already removed above as the patient's.
  if (!attending) {
    // With "Dr. Kim and Dr. Lee", both saved, neither is taken.
    const titled = STAFF_TITLE.exec(plainLetters(rest));
    const t = titled && reading.people.some((p) => p.is === "kept" && titled[0].endsWith(plainLetters(line.slice(p.start, p.end)))) ? null : titled;
    // "Dr. Okafor Lap chole": a clinical word after the surname is the case, not the name.
    const words = t ? rest.slice(0, t.index + t[0].length).slice(-t[1].length).split(/\s+/) : [];
    while (words.length && isClinical(words[words.length - 1])) words.pop();
    if (t && words.length && !patientCueBefore(rest.slice(0, t.index)) && !notThisAttending(rest.slice(0, t.index + t[0].length - t[1].length), rest.slice(t.index + t[0].length))) {
      const name = words.join(" ");
      attending = name;
      // The name is the match's last group, so it starts where the group starts (not at an earlier "Dr").
      const end = t.index + t[0].length - t[1].length + name.length;
      rest = rest.slice(0, t.index) + " " + rest.slice(end);
    }
  }
  // S-479: the line names an attending who may be two of the saved ones, or none: he is asked, never the usual one.
  if (!attending && reading.asked) attending = "";
  const { clean: first, findings: found } = deidentify(rest, attendings, !!removed.age);
  const { rest: kept, names: more } = removeMoreNames(first, attendings);
  const { rest: clean, names: later } = removeLaterNames(line, kept, attendings, inNote);
  // S-455: a name read across the age that was cut out ("mclaughlin   facial") is no text of the line: only what stood
  // before the age is the name.
  const old = [...boardNames, ...found, ...more].flatMap((f) =>
    f.type !== "NAME" || line.includes(f.text.trim())
      ? [f]
      : f.text.trim().split(/\s{2,}/).slice(0, 1).filter((p) => p.split(" ").some(mayBeName)).map((text) => ({ ...f, text })),
  );
  const findings = [
    ...old,
    ...later.filter((f) => !old.some((o) => o.text === f.text)),
  ];
  // S-454: the label joins the cells; the techniques are read cell by cell ("No | General").
  const [label, cells] = [" ", "; "].map((gap) => clean
    .replace(/\[[A-Z>0-9]+\]/g, " ")
    .replace(/(?:\b(?:dr\.?|with|w\/|for)\s*)+$/i, " ")
    .replace(/\s*[|·\t]\s*| {2,}/g, gap)
    .replace(/\(\s*[,;:-]?\s*\)/g, " ")
    .replace(/\s*[,;:-]\s*(?=[,;:-]|$)/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, gap === " " ? 120 : undefined)
    .trim());
  // With a name gone, here or in the capture sheet before this reader, a short form alone is still the case it stood
  // beside ("5 yo Okonkwo, T & A", "62M [NAME] CI"); the letters after a staff name ("[NAME] MD") are none.
  const letters = later.length || line.includes("[NAME]")
    ? /[a-z]{2}|\b[a-z]\s?[&/]\s?[a-z]\b|\by90\b/i
    : /[a-z]{3}|\b[a-z]&[a-z]\b/i;
  // S-546: "C/S" is a case in two letters, and "CS" where nothing else stands on the line (beside an age it may be initials;
  // the case list puts an "x" first).
  const alone = /\bc\/s\b/i.test(label) || /^\s*(?:x |ob:? )?cs\s*$/i.test(typed);
  if (!alone && !letters.test(label.replace(/^(?:MD|DO|RN|NP|PA|pt)$/i, ""))) return null;
  // B03: a line with two patients' facts gives none of them; the resident is asked.
  if (mixesPatients(line) && mixesPatients(withoutKin(whole))) {
    let words = label;
    for (let a = boardAge(words); a; a = boardAge(words))
      words = words.replace(a.text, " ").replace(/\s{2,}/g, " ");
    // S-630: nor a category, but a "C/S" on it is asked about ("C/S 32F spinal, donor 58F egg").
    const askCategory = mayBeCesarean(line) || undefined;
    return { label: words.trim(), attending, askCategory, anesthesia: [], findings };
  }
  // S-454: read on the line as written, whose years the label has lost to the times ("bentall 2019, hernia").
  const ofNow = withoutPast(categoryHints, line);
  let named = ofNow === line ? label : ofNow;
  // S-546: "CS 67M" is a man's initials, and the label has lost his age: the short form counts where the whole line reads so.
  if (!CESAREAN.test(line.replace(ROOM, " ").replace(TIME, " "))) named = named.replace(/\bc(?:\/s|s)\b/gi, " ");
  const category = categoryIn(categoryHints, named)?.[0];
  const stated = statedIn(withoutPast(categoryHints, cells));
  // S-758: whose each weight is, as on a typed line.
  const weight = findWeightKg(patientsOwn(whole, ageSaid(...aged))), years = age ? sureAge(...aged) : undefined;
  const anesthesia = withoutParts([
    ...new Set(
      anesthesiaHints
        .filter(([re, a]) =>
          live(
            re,
            a === "Peripheral nerve block, single shot"
              ? stated.replace(new RegExp(BLOCK_CATHETER, "gi"), " ")
              : stated,
          ),
        )
        .map(([, a]) => a),
    ),
  ]);
  return {
    label,
    ageBand: age ? ageBandFromMonths(age.months) : undefined,
    ...(years ? { age: years } : {}),
    attending,
    category,
    askCategory: !category && mayBeCesarean(line) ? true : undefined,
    anesthesia,
    findings,
    ...(weight ? { weight } : {}),
  };
}

/** A case's name without "wt 81.6 kg (180 lb)", given the "81.6 kg" that was read; as it was when nothing else is in it. */
function withoutWeight(name: string, words: string): string {
  const rest = name
    .replace(new RegExp(String.raw`(?:\b(?:weight|wt|weigh(?:s|ing))\b[\s:.]*)?(?<![\d.])${words.replace(".", "\\.").replace(/\s+/g, "\\s*")}(?:\s*\d{1,2}\s*oz\b)?(?:\s*[(/]\s*[\d.]+\s*(?:kg|lbs?)\)?)?`), " ")
    .replace(/\(\s*[,;:-]?\s*\)/g, " ")
    .replace(/\s*[,;:-]\s*(?=[,;:-]|$)|^[\s,;:-]+/g, " ")
    .replace(/\s+(?=,)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return /[a-z](?: ?[&+/] ?)?[a-z]/i.test(rest) ? rest : name;
}

/** S-378: the words of a board's column headings, and of the line that names its day or room. */
const HEADING_WORDS = new Set(
  (
    "room rooms or rm suite loc location bay bed floor unit site campus facility theater theatre " +
    "time times start starts started end ends finish stop in out arrival arrive begin sched scheduled schedule est " +
    "estimated actual duration dur length len min mins minutes hr hrs hours wheels turnover date day dos " +
    "procedure procedures proc procs operation operations surgery surgeries case cases description desc details " +
    "patient patients pt pts name last first middle initials mrn fin csn acct account number no num id dob birth of " +
    "age ages sex gender m f yr yrs years ht wt height weight bmi " +
    "asa class score status stat anes anesth anesthesia anaesthesia anesthetic anesthesiologist anesthesiologists " +
    "attending attendings att staff resident residents crna crnas crnp aa provider providers team assigned " +
    "assignment assignments surgeon surgeons surg primary assistant service svc specialty dept department " +
    "type types technique tech position pos side laterality lat dx diagnosis preop postop pre post op " +
    "allergies allergy notes note comments comment remarks info equipment equip needs special requests " +
    "dispo disposition destination inpatient outpatient inpt outpt ip add on add-on add-ons addon addons emergent " +
    "level priority order seq sequence slot code cpt codes interpreter language isolation precautions consent " +
    "npo labs h p pacu blood plan planned and for with by per anticipated panel daily my"
  ).split(" "),
);
/** S-378: columns that are also a case's own words ("Block room", "Emergent airway case"): headings only beside two of
 * the plain columns, and not as the answer after a label ("Procedure: block"). */
const CASE_COLUMN = /^(?:airway|access|lines?|monitors|blocks?|iv|icu|implants?)$/;
const PLAIN_COLUMN =
  /^(?:time|start|procedures?|proc|surgeons?|attendings?|residents?|crna|age|sex|asa|mrn|dob|name|dx|diagnosis|comments?|notes?)$/;
const LABELLED = /:\s*(?:airway|access|lines?|monitors|blocks?|iv|icu|implants?)\b/i;
const DAY_WORDS =
  /^(?:mon|tue|tues|wed|weds|thu|thur|thurs|fri|sat|sun|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|tonight|am|pm|board|list|main|s)$/;

/**
 * S-378: a line that carries no case: a board's column headings ("Room Time Procedure Age Sex ASA Anes"), its room or
 * its day ("OR 5", "Tomorrow OR 5:"). Every word on it must be a heading word; one other word in five may stand there,
 * or any on a row that opens with "Time", when none is a procedure or clinical word. A time, an age or any other number
 * makes it a line to read.
 */
export function isHeading(line: string): boolean {
  const text = line
    .replace(/\[[A-Z>0-9]+\]/g, " ")
    // A month counts only with its day: "APR" alone is an operation.
    .replace(
      /\b\d{1,2}[/.-]\d{1,2}(?:[/.-]\d{2,4})?\b|\b20\d\d-\d\d-\d\d\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?\b(?:,?\s*20\d\d\b)?/gi,
      " today ",
    )
    .replace(ROOM, " room ")
    // "ProcedureDescription" is two words.
    .replace(/([a-z])([A-Z])/g, "$1 $2");
  if (/\d/.test(text)) return false;
  const words = text.toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? [];
  const columns =
    !LABELLED.test(text) && words.filter((w) => PLAIN_COLUMN.test(w)).length > 1;
  const other = words.filter(
    (w) => !HEADING_WORDS.has(w) && !DAY_WORDS.test(w) && !(columns && CASE_COLUMN.test(w)),
  );
  if (!other.length) return words.length > 0;
  return (
    (other.length * 5 <= words.length || /^time\b.*\b(?:procedure|case)\b/i.test(text.trim())) &&
    !other.some((w) => isClinical(w) || isProcedureWord(w)) &&
    !namedCase(line)
  );
}

/** B01: a line that names a time, a room or an age but left no procedure to read. Never holds the line's own words. */
export type UnreadLine = { line: number; time?: string };

export function readBoard(
  text: string,
  attendings: string[],
  /** The row of column names above `text`, where it is read a line at a time. */
  above = "",
  /** The words of `text`, one line, before names were taken out of it. */
  said?: string,
): { lines: BoardLine[]; unread: UnreadLine[] } {
  const lines: BoardLine[] = [];
  const unread: UnreadLine[] = [];
  // S-338: a name alone on one line of several is no case ("Example" under "62M lap chole").
  const inNote = /\S.*\n\s*\S/.test(text);
  let columns = above;
  for (const [i, l] of text.split(/\r?\n/).entries()) {
    if (!l.trim()) continue;
    const heading = isHeading(l);
    if (heading) columns = l;
    if (heading && !l.includes("[NAME]")) continue;
    const row = parseBoardLine(l, attendings, inNote, columns, said);
    if (row && !heading) {
      lines.push(row);
      continue;
    }
    // "Surgeon: [NAME]" is no case, but it held more than a heading, so it is named below.
    if (!row && ![TIME, ROOM, /\[AGE>89\]/].some((re) => l.search(re) >= 0) && !boardAge(l))
      continue;
    // Only a time that opens the line is shown back: later digits could be part of an identifier.
    const rest = l.replace(ROOM, " ").trim();
    const time = rest.search(TIME) === 0 ? rest.match(TIME)?.[0].trim() : "";
    unread.push({ line: i + 1, ...(time ? { time } : {}) });
  }
  return { lines, unread };
}

export const parseBoard = (text: string, attendings: string[]): BoardLine[] =>
  readBoard(text, attendings).lines;

/** B01: "Not read as a case: line 2 (0900), line 4." */
export const unreadLine = (unread: readonly UnreadLine[]): string =>
  `Not read as a case: ${unread
    .map((u) => `line ${u.line}${u.time ? ` (${u.time})` : ""}`)
    .join(", ")}.`;

/**
 * D-33a (GAS2-28 (a)): fields the draft holds only as a placeholder because the board line did not give them. A planned
 * case with any of these is asked on its card and stays out of "Log all ready" until the resident answers. S-601: or a
 * category, where a "C/S" may be a cesarean.
 */
export type Unconfirmed = "asa" | "ageBand" | "category";
const UNCONFIRMED: Record<Unconfirmed, string> = {
  asa: "ASA class",
  ageBand: "Patient age band",
  category: "Procedure category",
};
export type PlannedCase = {
  draft: AcgmeCase;
  loggedAt?: string;
  unconfirmed?: Unconfirmed[];
  /** S-695, S-808: the age and the weight of the board's line ("70F, 82 kg"), for the case page's calculators (GasCase.typed). */
  typed?: string;
};

/** The unconfirmed fields in the words the case card uses for what is still to set. */
export const unconfirmedLabels = (p: {
  unconfirmed?: Unconfirmed[];
}): string[] =>
  (p.unconfirmed ?? []).map((f) => UNCONFIRMED[f]);

/** The planned case after the resident set some fields: those fields are confirmed. */
export function confirmPlanned(
  p: PlannedCase,
  patch: Partial<AcgmeCase>,
): PlannedCase {
  const left = (p.unconfirmed ?? []).filter((f) => !(f in patch));
  const next: PlannedCase = {
    ...p,
    draft: { ...p.draft, ...patch } as AcgmeCase,
  };
  if (left.length) next.unconfirmed = left;
  else delete next.unconfirmed;
  return next;
}

/** One planned case per reviewed line, for the board's date. Unknown fields stay blank for the resident. */
export function planFromLines(
  lines: BoardLine[],
  date: string,
  defaults: { yearInProgram: 1 | 2 | 3 | 4; site: string },
  random?: () => number,
): PlannedCase[] {
  const used = new Set<string>();
  return lines.map((l) => {
    const caseId = uniqueCaseId(used, random);
    used.add(caseId);
    const draft: ProcedureCase = {
      caseId,
      date,
      yearInProgram: defaults.yearInProgram,
      ageBand: l.ageBand ?? "12 to <65 years",
      site: defaults.site,
      attending: l.attending ?? "",
      kind: "procedure",
      asa: 2,
      emergency: false,
      anesthesia: l.anesthesia,
      category: l.category,
      lifeThreatening: "None",
      difficultAirway: "None",
      airwayTechniques: [],
      vascularAccess: [],
      monitoring: [],
      procedure: l.weight ? withoutWeight(l.label, l.weight[1]) : l.label,
      reconcile: [
        `Planned from tonight's board: confirm ASA${l.ageBand ? "" : ", age band"}${l.anesthesia.length ? "" : ", anesthesia type"} and the rest after the case`,
      ],
    };
    // ASA and an age band the line did not give are placeholders the form requires, never values to log (D-33a).
    const unconfirmed: Unconfirmed[] = l.ageBand ? ["asa"] : ["asa", "ageBand"];
    if (l.askCategory) unconfirmed.push("category");
    // The capture sheet may have taken the band back, or read another one.
    const age = l.age && ageBandFromMonths(clearAge(l.age)?.months ?? -1) === l.ageBand && l.age;
    const typed = [age, l.weight && `${l.weight[0]} kg`].filter(Boolean).join(", ");
    return { draft, unconfirmed, ...(typed ? { typed } : {}) };
  });
}

/** D-33: planned cases for today that are complete, confirmed and not yet logged. */
export function readyToLog(
  planned: PlannedCase[],
  today: string,
): PlannedCase[] {
  return planned.filter(
    (p) =>
      !p.loggedAt &&
      !p.unconfirmed?.length &&
      p.draft.date === today &&
      caseProblems(p.draft).length === 0,
  );
}

export function isPlanned(value: unknown): value is PlannedCase[] {
  return (
    Array.isArray(value) &&
    value.every(
      (p) =>
        p &&
        typeof p === "object" &&
        p.draft &&
        typeof p.draft.caseId === "string" &&
        typeof p.draft.date === "string" &&
        (p.loggedAt === undefined || typeof p.loggedAt === "string") &&
        (p.typed === undefined || typeof p.typed === "string") &&
        (p.unconfirmed === undefined ||
          (Array.isArray(p.unconfirmed) &&
            p.unconfirmed.every((f: unknown) => typeof f === "string" && Object.hasOwn(UNCONFIRMED, f)))),
    )
  );
}
