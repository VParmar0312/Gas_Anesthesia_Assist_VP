/**
 * E-02: on-device de-identification (ADR-002 §4), pure TypeScript so it runs the same on iOS, Android and web.
 * Targets HIPAA Safe Harbor identifiers that can appear in typed or pasted clinical text. Recall comes first: a few
 * clinical tokens may be flagged and the resident can restore them on the review screen (E-04); a missed identifier
 * cannot be taken back. Measured on a golden set in E-03 before any network feature ships (D-09).
 *
 * Not covered here, by design: photos and biometrics (text only), and free-text names without a cue word (no title,
 * "patient", "name:") or a shape (an age and sex after it, a "Last, First" row); the native NLTagger person-name pass
 * (ADR-002 §4) adds those on device later.
 *
 * L-18 (P-07, high): names typed in capitals ("JOHN SMITH 45M"), in lower case after a cue ("pt john smith, 45 yo")
 * and as "Last, First" before an age ("Smith, John 45M") are found by a word-by-word pass after the patterns
 * (`extraNames`), measured on tests/fixtures/deid-l18.json written before the change.
 */
import { isClinical } from "./clinicalWords";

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
/** S-455: typed text with each accent on its letter, whichever keyboard wrote it, and one kind of apostrophe and hyphen
 * inside a word. The readers call it first, so a name has one spelling in all of them. S-460: a long run of blanks,
 * which is slow to read, becomes two spaces (the board reads those as a column gap) or one tab. */
export const oneSpelling = (typed: string): string =>
  spelled(typed.replace(/[^\S\r\n]{3,}/g, (run) => (run.includes("\t") ? "\t" : "  ")));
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
const PERSON_CUES =
  "[Ww]ith|[Bb]y|[Ii]s|[Ss]aw|[Ss]ee|[Ss]een|[Cc]alled|[Cc]all|[Vv]isited|[Ss]on|[Dd]aughter|[Ww]ife|[Hh]usband|[Mm]other|[Ff]ather|[Ss]ister|[Bb]rother|[Pp]artner|[Ff]riend";
const DATE_CUES =
  "[Oo]n|[Tt]o|[Ff]rom|[Ss]ince|[Uu]ntil|[Tt]ill|[Bb]y|[Ss]cheduled|[Ss]urgery|[Aa]dmitted|[Dd]ischarged|[Ee]xtubated|[Ii]ntubated|[Ss]een|[Dd]ated|[Dd]ate|[Dd]os|[Oo]p";

/** Ordered: earlier patterns win when matches overlap. */
/** W-03g: short-form ages over 89; see the pattern list. */
const SHORT_AGE =
  /\b(?:(?:9\d|1[0-4]\d)\s*(?:y(?:o|rs?)?\.?\s*)?(?:\|\s*)?[MF]\b|age\s*:?\s*(?:9\d|1[0-4]\d)\b)/gi;
/** A temperature cue just before a number: "T 99F", "Tmax 101 F", "febrile to 102F", "fever 103 F", "set to 104 F". */
const TEMP_CUE =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at)\s*:?\s*$/i;

const patterns: [IdentifierType, RegExp][] = [
  // Labelled identifiers and dates of birth. V-D52u (run 144): the cue must end its word, or the case-insensitive "DOB"
  // swallows any word that starts with it ("dobutamine" came back as a date of birth) and "born" swallows "borne".
  // E-03f review: a month name glued to the cue ("DOBJan 3, 1950") is still a date of birth.
  [
    "DATE",
    /\b(?:DOB|D\.O\.B\.|date of birth|born(?: on)?)(?:(?![A-Za-z])|(?=(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)))\s*[:#]?\s*[^\s,;]+(?:\s+\d{1,2},?\s+\d{2,4})?/gi,
  ],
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
  ["CONTACT", /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g],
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
  ],
  // "Delgado, 54F", "Brooks 72 M", "Kim Nguyen-Tran, 41 y/o": a name right before an age and sex.
  [
    "NAME",
    new RegExp(
      `\\b${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}(?=,?\\s+\\d{1,3}\\s?(?:M|F|yo|y\\/o|y\\.o\\.|years?[- ]old|-year-old)\\b)`,
      "g",
    ),
  ],
  // "with Henrik", "signed by Rosalind Achterberg", "son Benedikt", "Saw Ingrid Solberg": after a person cue.
  [
    "NAME",
    new RegExp(
      `(?<=\\b(?:${PERSON_CUES})\\s+)${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}\\b(?![\\d₀-₉])`,
      "g",
    ),
  ],
  // "Priya is a 45-year-old", "Kayleigh D'Angelo is a 34-year-old": a name (up to three words, E-03e) before an age
  // description (pronouns excluded).
  [
    "NAME",
    new RegExp(
      `\\b(?!(?:She|He|They|It|This|That|Patient|Pt|Who)\\b)${NW}(?:\\s+${NW}){0,2}(?=\\s+(?:is|was)\\s+an?\\s+\\d{1,3}[- ](?:years?|months?|weeks?|days?)[- ]old)`,
      "g",
    ),
  ],
  // "Mateusz Zielinski (DOB …": a name right before a labelled identifier.
  [
    "NAME",
    new RegExp(
      `\\b${NOT_TITLE}${NW}(?:\\s+${NW}){0,2}(?=\\s*\\((?:DOB|D\\.O\\.B|MRN))`,
      "g",
    ),
  ],
  // L-19: initials before an age and sex ("J.S. 45M", "pt K.M., 62F") or after a title or "pt" ("Mr. T. 80M",
  // "patient JS 45M"); "M.D." in a sentence stays.
  [
    "NAME",
    /\b(?:[A-Z]\.\s?){1,3}(?=,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o|years?[- ]old)\b)/g,
  ],
  [
    "NAME",
    /(?<=\b(?:[Pp]t|[Pp]atient|[Nn]ame|Mr|Mrs|Ms|Miss|Mx|Dr)\.?\s*[:=-]?\s*)(?:(?:[A-Z]\.\s?){1,3}|[A-Z]{2,3}(?=,?\s+\d{1,3}\s?(?:[MFmf]|yo|y\/o)\b))/g,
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
  ["ID", /\b\d(?:[\s-]?\d){5,}\b/g],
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
    "during under while so if when once quickly still most must becomes become follows follow sits sit speaks stays " +
    "stay movement moving moves factors little positioned positioning reporting breathing spontaneously " +
    "anesthetized supine prone lateral sitting standing lying awake asleep " +
    // Acronyms that appear in capitals next to an age or after "pt" in a plan.
    "asa geta tiva ponv ppx bis ett lma npo prn iv io art cvc picc ng og ekg ecg cxr ct mri echo tee tte copd chf " +
    "htn dm dm1 dm2 t1dm t2dm ckd esrd osa gerd cad afib pe dvt mi cva tia ards aki icu pacu or er ed bmi mg mcg ml " +
    "kg cm ns lr prbc ffp plt cryo inr ptt hgb hct bmp cbc abg vbg map sbp dbp hr rr gcs glp sglt2 ace arb ssri nsaid " +
    "pca tap esp ql peng ipack ra us hiv hcv hbv mrsa vre covid uri pna uti sepsis nsr stemi nstemi cabg pmh psh " +
    "dnr dni full code ssi sob cp lbp ivf ngt foley art-line a-line nerve opioid opioids"
  ).split(" "),
);
const TITLE = /^(?:mr|mrs|ms|miss|mx|dr)$/i;
type WordClass = "lower" | "upper";
const wordClass = (w: string): WordClass =>
  /^[a-z]/.test(w) ? "lower" : "upper";
/** A word that may be part of a name here: letters (with ' or -), two or more, not clinical, not a title. */
function nameCandidate(w: string): boolean {
  if (!/^[A-Za-z][A-Za-z'’-]*[A-Za-z]$/.test(w)) return false;
  const k = w.toLowerCase();
  if (NOT_NAME.has(k) || isClinical(k) || TITLE.test(k)) return false;
  // Capitals with no vowel are acronyms ("CHF", "HTN"), not names.
  if (w === w.toUpperCase() && !/[AEIOUY]/.test(w)) return false;
  return true;
}
const WORD = /[A-Za-z][A-Za-z'’-]*/y;
/** A title ("Mr.", "mrs", "MR.") takes an abbreviation point; "pt", "patient" and "name" take a colon or dash. */
const CUE_ANY =
  /\b(?:(?<title>mr|mrs|ms|miss|mx|dr)\b(?:\.\s*|\s+)|(?<cue>patient name|patient|pt|name)\b(?:\s*[:=-]\s*|\s+))/gi;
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
    if (!m || !nameCandidate(m[0])) break;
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

/** L-18: names in capitals, in lower case after a cue, and as "Last, First" before an age and sex. */
function extraNames(text: string, typed: string): Span[] {
  const out: Span[] = [];
  const add = (spans: Span[]) => {
    if (spans.length) out.push([spans[0][0], spans[spans.length - 1][1]]);
  };
  CUE_ANY.lastIndex = 0;
  for (let m = CUE_ANY.exec(text); m; m = CUE_ANY.exec(text)) {
    const { spans } = wordsForward(text, m.index + m[0].length);
    if (!spans.length) continue;
    const title = m.groups?.title;
    const cue = m.groups?.cue?.toLowerCase();
    const words = spans.map(([a, b]) => text.slice(a, b));
    const lower = wordClass(words[0]) === "lower";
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
      add(spans);
      continue;
    }
    if (!lower) {
      add(spans);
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
  /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|patient name|patient|pt|name)\.?\s*[:=-]?\s*/i;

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
 * (attendings, surgeons): staff are not patients, and Phase F needs them (ADR-002 §4).
 */
export function findIdentifiers(
  typed: string,
  keepNames: string[] = [],
): Finding[] {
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
    return findIdentifiers(short, keepNames).map((f) => {
      const start = f.start + before((at) => at <= f.start);
      const end = f.end + before((at) => at < f.end);
      return { ...f, start, end, text: typed.slice(start, end) };
    });
  }
  const text = plainLetters(typed);
  // Both apostrophes, so the saved "O'Brien" keeps a typed "O’Brien".
  const keep = keepNames
    .map((n) => oneApostrophe(plainLetters(n.trim()).toLowerCase()))
    .filter(Boolean)
    .flatMap((n) => [n, n.replace(/’/g, "'")]);
  const found: Finding[] = [];
  for (const [type, re] of patterns) {
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const start = m.index;
      const end = start + m[0].length;
      if (found.some((f) => start < f.end && end > f.start)) continue;
      if (
        re === SHORT_AGE &&
        TEMP_CUE.test(text.slice(Math.max(0, start - 16), start))
      )
        continue;
      if (type === "NAME") {
        // D-32c: a shape-rule match (no title or cue word) that holds a clinical word is a procedure, not a name
        // ("Hernia Repair, Bilateral 55 yo").
        if (!CUE.test(m[0]) && m[0].split(/[\s,]+/).some(isClinical)) continue;
        const bare = m[0]
          .replace(CUE, "")
          .trim()
          .toLowerCase()
          .replace(/['’]s$/, "");
        // Kept only on whole words of a staff name: the full name, its first name(s) or its surname ("Dr Okafor" or
        // "Dr Ada" for "Ada Okafor"); "Jon" never matches "Jonathan Smith".
        if (
          keep.some(
            (k) =>
              k === bare || k.startsWith(`${bare} `) || k.endsWith(` ${bare}`),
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
        const prefix = titled ? keptPrefix(bare, keep) : undefined;
        if (prefix) {
          const at = m[0].toLowerCase().indexOf(prefix, m[0].search(/\S/));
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
  // L-19a: places with no address; never over another finding, never a kept staff name ("Okafor, MD").
  for (const [start, end] of extraPlaces(text)) {
    if (found.some((f) => start < f.end && end > f.start)) continue;
    const bare = text.slice(start, end).trim().toLowerCase();
    if (
      keep.some(
        (k) => k === bare || k.endsWith(` ${bare}`) || k.startsWith(`${bare} `),
      )
    )
      continue;
    if (found.some((f) => f.start === start && f.end === end)) continue;
    found.push({ type: "PLACE", text: text.slice(start, end), start, end });
  }
  // L-18: join each extra name with any NAME finding it overlaps ("John" grows to "Smith, John"); never across
  // another kind of identifier.
  for (const [s0, e0] of extraNames(text, typed)) {
    let start = s0,
      end = e0;
    if (found.some((f) => f.type !== "NAME" && start < f.end && end > f.start))
      continue;
    const bare = text
      .slice(start, end)
      .trim()
      .toLowerCase()
      .replace(/['’]s$/, "");
    if (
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
      const at = span.toLowerCase().indexOf(prefix);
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
): { clean: string; findings: Finding[] } {
  const findings = findIdentifiers(text, keepNames);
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
