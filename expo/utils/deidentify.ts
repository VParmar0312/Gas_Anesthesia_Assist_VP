/**
 * E-02: on-device de-identification (ADR-002 §4), pure TypeScript so it runs the same on iOS, Android and web.
 * Targets HIPAA Safe Harbor identifiers that can appear in typed or pasted clinical text. Recall comes first: a few
 * clinical tokens may be flagged and the resident can restore them on the review screen (E-04); a missed identifier
 * cannot be taken back. Measured on a golden set in E-03 before any network feature ships (D-09).
 *
 * Not covered here, by design: photos and biometrics (text only), and free-text names without a cue word (no title,
 * "patient", "name:"); the native NLTagger person-name pass (ADR-002 §4) adds those on device later.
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
const patterns: [IdentifierType, RegExp][] = [
  // Labelled identifiers and dates of birth
  [
    "DATE",
    /\b(?:DOB|D\.O\.B\.|date of birth|born(?: on)?)\s*[:#]?\s*[^\s,;]+(?:\s+\d{1,2},?\s+\d{2,4})?/gi,
  ],
  [
    "ID",
    // The cue must end its word: "finger" is not FIN, "encountered" is not Encounter; "MRN12345" still matches.
    /\b(?:MRN|MR#|FIN|CSN|Acct|Account|Encounter|SSN|Medicaid|Medicare|Policy|Member ID|NPI)(?![a-z])\s*(?:no\.?|number|#)?\s*[:#]?\s*[A-Z0-9-]{3,}/gi,
  ],
  // Contacts
  ["CONTACT", /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g],
  ["CONTACT", /\bhttps?:\/\/\S+|\bwww\.\S+/gi],
  ["CONTACT", /\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
  ["CONTACT", /(?:\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g],
  // Dates (every element except a year alone)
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
  // Places: street addresses, ZIP after a state or label
  [
    "PLACE",
    /\b\d{1,6}\s+(?:[A-Z][a-z]+\s+){1,3}(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Way|Ct|Court|Pl|Place|Hwy|Highway)\b\.?/g,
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

const CUE =
  /^(?:Mr|Mrs|Ms|Miss|Mx|Dr|patient name|patient|pt|name)\.?\s*[:=-]?\s*/i;

/**
 * Every identifier found, in text order, with overlaps removed. `keepNames` are staff names the resident entered
 * (attendings, surgeons): staff are not patients, and Phase F needs them (ADR-002 §4).
 */
export function findIdentifiers(
  text: string,
  keepNames: string[] = [],
): Finding[] {
  const keep = keepNames.map((n) => n.trim().toLowerCase()).filter(Boolean);
  const found: Finding[] = [];
  for (const [type, re] of patterns) {
    re.lastIndex = 0;
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const start = m.index;
      const end = start + m[0].length;
      if (found.some((f) => start < f.end && end > f.start)) continue;
      if (type === "NAME") {
        // D-32c: a shape-rule match (no title or cue word) that holds a clinical word is a procedure, not a name
        // ("Hernia Repair, Bilateral 55 yo").
        if (!CUE.test(m[0]) && m[0].split(/[\s,]+/).some(isClinical)) continue;
        const bare = m[0].replace(CUE, "").trim().toLowerCase();
        // Kept only on whole words of a staff name: the full name, its first name(s) or its surname ("Dr Okafor" or
        // "Dr Ada" for "Ada Okafor"); "Jon" never matches "Jonathan Smith".
        if (
          keep.some(
            (k) =>
              k === bare || k.startsWith(`${bare} `) || k.endsWith(` ${bare}`),
          )
        )
          continue;
      }
      found.push({ type, text: m[0], start, end });
    }
  }
  return found.sort((a, b) => a.start - b.start);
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
export function describeFindings(findings: Finding[]): string {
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
