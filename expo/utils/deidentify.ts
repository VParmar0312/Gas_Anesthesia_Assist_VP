/**
 * E-02: on-device de-identification (ADR-002 §4), pure TypeScript so it runs the same on iOS, Android and web.
 * Targets HIPAA Safe Harbor identifiers that can appear in typed or pasted clinical text. Recall comes first: a few
 * clinical tokens may be flagged and the resident can restore them on the review screen (E-04); a missed identifier
 * cannot be taken back. Measured on a golden set in E-03 before any network feature ships (D-09).
 *
 * Not covered here, by design: photos and biometrics (text only), and free-text names without a cue word (no title,
 * "patient", "name:"); the native NLTagger person-name pass (ADR-002 §4) adds those on device later.
 */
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
const NAME = "[A-Z][a-z'’-]+(?:\\s+[A-Z][a-z'’-]+){0,2}";

/** Ordered: earlier patterns win when matches overlap. */
const patterns: [IdentifierType, RegExp][] = [
  // Labelled identifiers and dates of birth
  [
    "DATE",
    /\b(?:DOB|D\.O\.B\.|date of birth|born(?: on)?)\s*[:#]?\s*[^\s,;]+(?:\s+\d{1,2},?\s+\d{2,4})?/gi,
  ],
  [
    "ID",
    /\b(?:MRN|MR#|FIN|CSN|Acct|Account|Encounter|SSN|Medicaid|Medicare|Policy|Member ID|NPI)\s*(?:no\.?|number|#)?\s*[:#]?\s*[A-Z0-9-]{3,}/gi,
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
