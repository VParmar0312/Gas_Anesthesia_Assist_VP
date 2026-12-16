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
import {
  deidentify,
  findIdentifiers,
  Finding,
  NAME_WORD,
} from "../../utils/deidentify";
import { isClinical } from "../../utils/clinicalWords";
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
import { MAX_AGE_YEARS } from "./parseCaseText";

export type BoardLine = {
  label: string;
  ageBand?: AgeBand;
  attending?: string;
  category?: ProcedureCategory;
  anesthesia: AnesthesiaType[];
  findings: Finding[];
};

/** Age written on a board: "72M", "72 yo F", "72y", "6 mo", "3 wk", "2 d". Returns months and the matched text. */
export function boardAge(
  line: string,
): { months: number; text: string } | null {
  const pre = String.raw`(?<![\w./-])(\d{1,3})\s*`;
  const forms: [RegExp, (n: number) => number][] = [
    [
      new RegExp(
        pre +
          String.raw`(?:y\.o\.|y\/o|yo|yrs?|years?|y)(?![a-z])(?:\s*old)?(?:\s*[MF]\b)?`,
        "i",
      ),
      (n) => n * 12,
    ],
    // "37 f" in a lower-case row; "37 fr" (a catheter size) is not an age. "80 | F" and "33, F" in a column board
    // (D-32g).
    [new RegExp(pre + String.raw`(?:[|,]\s*)?[MFmf]\b(?![&/])`), (n) => n * 12],
    [
      new RegExp(pre + String.raw`(?:mos?|months?)\b(?:\s*old)?`, "i"),
      (n) => n,
    ],
    [
      new RegExp(pre + String.raw`(?:wks?|weeks?)\b(?:\s*old)?`, "i"),
      (n) => Math.floor((n * 7) / 30.44),
    ],
    [new RegExp(pre + String.raw`(?:d|days?)\b\s*old`, "i"), () => 0],
  ];
  for (const [re, toMonths] of forms) {
    const hit = re.exec(line);
    if (!hit) continue;
    const months = toMonths(Number(hit[1]));
    if (months > MAX_AGE_YEARS * 12) continue;
    return { months, text: hit[0] };
  }
  return null;
}

const ROOM = /\b(?:OR|Rm|Room|Suite)\s*#?\s*\d{1,3}[A-Z]?\b/gi;
const TIME =
  /\b(?:[01]?\d|2[0-3]):?[0-5]\d\s*(?:am|pm|a|p)?\b|\b(?:1[0-2]|0?[1-9])\s*(?:am|pm)\b/gi;

/** ACGME procedure categories the label suggests; the resident confirms. Order matters: the first match wins. */
const categoryHints: [RegExp, ProcedureCategory][] = [
  [
    /\b(high[- ]risk|placenta (previa|accreta)|preeclampsia).*(c-?section|cesarean|csxn|c\/s)\b/i,
    "High-risk cesarean section",
  ],
  [/\b(c-?section|cesarean|csxn|c\/s|lstcs)\b/i, "Cesarean section"],
  [/\b(labou?r epidural|vaginal delivery|nsvd|svd)\b/i, "Vaginal delivery"],
  [/\b(off[- ]pump|opcab)\b/i, "Cardiac without CPB"],
  [
    /\b(cabg|avr|mvr|valve|aortic root|bentall|cpb|bypass graft|lvad|heart transplant)\b/i,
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
    /\b(aneurysm clipping|avm resection|clipping)\b/i,
    "Intracerebral, open vascular",
  ],
  [
    /\b(craniotomy|crani|tumou?r resection.*brain|evd|burr hole)\b/i,
    "Intracerebral, open nonvascular",
  ],
  [
    /\b(lobectomy|pneumonectomy|vats|thoracotomy|wedge resection|esophagectomy|mediastin)/i,
    "Intrathoracic, non-cardiac",
  ],
];

/**
 * W-03c: a block named with "catheter" after it ("adductor canal catheter", "ISB catheter") is a continuous block. The
 * same block word does not also count as a single shot; another block on the line still does.
 */
const BLOCK_CATHETER =
  /\b(?:block|isb|interscalene|supraclavicular|infraclavicular|adductor(?: canal)?|femoral(?: nerve)?|popliteal|sciatic|paravertebral|fascia iliaca|tap|esp)\s+(?:block\s+)?catheter\b/i;

/**
 * S-030d: "spinal" and "popliteal" also name procedures ("posterior spinal fusion", "femoral-popliteal bypass"). The
 * spinal exclusions follow content/acgme/parseCaseText.ts SPINAL; a popliteal artery, aneurysm, bypass or entrapment
 * is vascular surgery, not a block.
 */
const SPINAL_TECHNIQUE =
  /\bspinal\b(?![- ](?:fusion|cord|stenosis|decompression|surgery|instrumentation|tumou?r|injury))/i;
const POPLITEAL_BLOCK =
  "(?<!fem(?:oral)?[- ])popliteal(?![- ](?:artery|aneurysm|bypass|entrapment))";

const anesthesiaHints: [RegExp, AnesthesiaType][] = [
  [/\b(cse|combined spinal)/i, "Combined spinal-epidural"],
  [SPINAL_TECHNIQUE, "Spinal"],
  [/\bepidural\b/i, "Epidural"],
  [
    /\b(catheter|continuous) (block|nerve)/i,
    "Peripheral nerve block, continuous",
  ],
  [BLOCK_CATHETER, "Peripheral nerve block, continuous"],
  [
    new RegExp(
      `\\b(block|isb|interscalene|supraclavicular|adductor|femoral nerve|${POPLITEAL_BLOCK}|tap block|esp block)\\b`,
      "i",
    ),
    "Peripheral nerve block, single shot",
  ],
  [/\b(mac|sedation)\b/i, "MAC / sedation"],
  [/\b(ga|general|ett|lma)\b/i, "General"],
];

/** Title-case name word: "Doe", "O'Neill", "Marsh-Ortega", "McDonald", "Mr.", "José" (D-32d; any letter, D-32g). */
const TITLE = /^\p{Lu}\p{Ll}*(?:['’-]?\p{Lu}\p{Ll}+)*(?:-\p{Ll}+)?\.?$/u;
const CAPS = /^\p{Lu}{2,}(?:[-'’]\p{Lu}+)*$/u;
const INITIAL = /^\p{Lu}\.?$/u;
const LOWER = /^\p{Ll}[\p{Ll}'’-]+$/u;
/** A generational suffix just before the age belongs to the name ("Ezekiel Moore III 59 M", D-32g). */
const SUFFIX = /^(?:Jr\.?|Sr\.?|II|III|IV)$/;
/** Surname particles inside a Title-case name ("Anouk de Vries", D-32d); never the first or last word. */
const PARTICLE =
  /^(?:de|da|del|della|di|du|dos|das|van|von|der|den|la|le|bin|ibn|al|el|ter|ten)$/;

/**
 * D-32b: the patient's name on a board sits just before the age ("Jane Doe 81 yo", "DOE, JANE 81F",
 * "| Ravi Tamsin | 54 yo", "Lena Vos DOB 03/14/1997 29F", "TKA (Otto Fenn, 67 M)"). Walk back from the age over
 * separators and labelled identifiers, then take up to four name-shaped words joined by spaces or one comma,
 * stopping at a clinical word. Title-case runs may be one word; ALL CAPS runs need two words; lower-case runs need two
 * words and must open the line. Returns the span in `before`, or null.
 */
export function nameBeforeAge(
  before: string,
  attendings: string[],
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
  const end = /[\s|,;:()\[\]–—-]*$/.exec(mask)!.index;
  const words: { w: string; s: number }[] = [];
  let i = end;
  while (words.length < 4) {
    const m = /(\p{L}[\p{L}'’&-]*\.?)$/u.exec(mask.slice(0, i));
    if (!m) break;
    const w = m[1];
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
  // A run never starts on a particle ("lap chole de Vries" keeps "de" out of the name check below).
  while (words.length && PARTICLE.test(words[0].w)) words.shift();
  const core = words.filter((x) => !SUFFIX.test(x.w) || x !== words.at(-1));
  if (!core.length || core.every((x) => INITIAL.test(x.w))) return null;
  const start = words[0].s;
  const atLineStart = /^[\s|,;:()\[\]–—-]*$/.test(mask.slice(0, start));
  const lower = core.filter(
    (x) => LOWER.test(x.w) && !PARTICLE.test(x.w),
  ).length;
  const caps = core.filter((x) => CAPS.test(x.w)).length;
  const named = core.filter((x) => !INITIAL.test(x.w)).length;
  if (lower && (lower !== core.length || core.length < 2 || !atLineStart))
    return null;
  // ALL CAPS names come as a run of two or more ("DOE, JANE"); one CAPS word, or CAPS mixed with Title-case words,
  // is an abbreviation beside a procedure ("AV Fistula", "Cataract Extraction OS", D-32d).
  if (caps && (caps !== named || caps < 2)) return null;
  const text = before.slice(start, end);
  if (
    attendings.some(
      (a) => a.trim() && text.toLowerCase().includes(a.toLowerCase()),
    )
  )
    return null;
  return { start, end };
}

const COMMA_NAME = new RegExp(`^\\s*(${NAME_WORD},\\s*${NAME_WORD})\\b`);
/** W-03b: "Dr. Okafor", "Dr Ada Okafor", "attending: Okafor"; the name is one or two name words. S-034b: "Attending Dr.
 * Okafor" and "Attending: Dr Okafor" take the title with the cue, so the name is "Okafor", never "Dr". */
const STAFF_TITLE = new RegExp(
  `\\b(?:(?:[Aa]ttending:?\\s+)?Dr\\.?|[Aa]ttending:?)\\s+(${NAME_WORD}(?:\\s+${NAME_WORD})?)\\b`,
);
/** S-034e: the separators allowed after a cue word, on the safe side: spaces and any punctuation a board puts there
 * ("Pt, attending", "pt (Att)", "pt / Att:", "pt Att.:"). */
const CUE_SEP = String.raw`[\s,;:=/().-]*`;
const PATIENT_CUE = new RegExp(
  String.raw`\b(?:patient|pt|name)${CUE_SEP}$`,
  "i",
);
/** S-034d: words that may sit between a patient cue and a titled name: staff words ("pt Att: Dr. Example", "patient:
 * Anesthesiologist Dr. Example") and a linking verb ("Patient is Dr. Example", "pt name is Dr Example"). */
const BETWEEN_CUE_AND_TITLE = new RegExp(
  String.raw`\b(?:attending|att|anesthesia|anesthesiologist|staff|is|was|named|called)${CUE_SEP}$`,
  "i",
);
/** S-034e: only the text this close to the title is searched for a cue, so a long prefix costs linear time. */
const CUE_WINDOW = 200;

/** S-034a: true when the text right before a titled name is a patient cue ("pt", "patient:", "name ="). Shared by the
 * board reader and the single-case review strip, so both read "pt Dr. Example" as the patient. S-034d: the cue is seen
 * through any staff words or linking verb between it and the title ("pt Staff: Dr. Example", "Patient is Dr. Example"),
 * so neither reader takes such a name as the attending (D-07). S-034e: any punctuation may separate the words
 * ("Pt, attending Dr. Example", "pt (Att) Dr. Example"), and only the last CUE_WINDOW characters are read (a word cut
 * at the window's start is dropped, so "accept" never reads as "pt"). */
export function patientCueBefore(before: string): boolean {
  let rest = before;
  if (rest.length > CUE_WINDOW) {
    const cutInWord = /\w/.test(rest[rest.length - CUE_WINDOW - 1]);
    rest = rest.slice(-CUE_WINDOW);
    if (cutInWord) rest = rest.replace(/^\w+/, "");
  }
  for (
    let m = BETWEEN_CUE_AND_TITLE.exec(rest);
    m;
    m = BETWEEN_CUE_AND_TITLE.exec(rest)
  ) {
    if (PATIENT_CUE.test(rest)) return true;
    rest = rest.slice(0, m.index);
  }
  return PATIENT_CUE.test(rest);
}

/** The names the board reader removes as the patient's before it looks for staff: a name right before an age and sex
 * ("Dr. Example 45M"), and "Lastname, Firstname" opening the line. Returns the line with them removed. */
function removePatientNames(
  line: string,
  attendings: string[],
): { rest: string; names: Finding[]; age: ReturnType<typeof boardAge> } {
  let rest = line;
  const boardNames: Finding[] = [];
  const age = boardAge(rest);
  if (age) {
    // The resident sees every removal in the review.
    const at = rest.indexOf(age.text);
    const before = rest.slice(0, at);
    const n = nameBeforeAge(before, attendings);
    if (n) {
      boardNames.push({
        type: "NAME",
        text: before.slice(n.start, n.end),
        start: n.start,
        end: n.end,
      });
      rest =
        before.slice(0, n.start) + " " + before.slice(n.end) + rest.slice(at);
    }
    rest = rest.replace(age.text, " ");
  }
  // "Lastname, Firstname" opening a line is a name.
  const comma = COMMA_NAME.exec(rest);
  if (comma && !comma[1].split(/,\s*/).some(isClinical)) {
    boardNames.push({
      type: "NAME",
      text: comma[1],
      start: 0,
      end: comma[1].length,
    });
    rest = rest.replace(comma[1], " ");
  }
  return { rest, names: boardNames, age };
}

/** S-034a: the names one line holds that the board reader reads as the patient's (rooms and times ignored). The
 * single-case review strip uses this so it never offers as attending a name the board reader would remove as the
 * patient's. Called only by local review code; the result never leaves the device. */
export function boardPatientNames(
  line: string,
  attendings: string[],
): string[] {
  return removePatientNames(
    line.replace(ROOM, " ").replace(TIME, " "),
    attendings,
  ).names.map((n) => n.text);
}

export function parseBoardLine(
  line: string,
  attendings: string[],
): BoardLine | null {
  const removed = removePatientNames(
    line.replace(ROOM, " ").replace(TIME, " "),
    attendings,
  );
  let rest = removed.rest;
  const boardNames = removed.names;
  const age = removed.age;
  let attending: string | undefined;
  for (const a of attendings) {
    const at = rest.toLowerCase().indexOf(a.toLowerCase());
    if (a.trim() && at >= 0) {
      attending = a;
      rest = rest.slice(0, at) + " " + rest.slice(at + a.length);
      break;
    }
  }
  // W-03b: a titled name ("Dr. Okafor", "attending Ada Okafor") is staff, not a patient (ADR-002 §4): it becomes the
  // attending. Not when a patient cue comes right before it ("patient Dr. Smith"); a titled name right before an age
  // and sex, or in "Lastname, Firstname" form, was already removed above as the patient's.
  if (!attending) {
    const t = STAFF_TITLE.exec(rest);
    // "Dr. Okafor Lap chole": a clinical word after the surname is the case, not the name.
    const words = t ? t[1].split(/\s+/) : [];
    while (words.length && isClinical(words[words.length - 1])) words.pop();
    if (t && words.length && !patientCueBefore(rest.slice(0, t.index))) {
      const name = words.join(" ");
      attending = name;
      // The name is the match's last group, so it starts where the group starts (not at an earlier "Dr").
      const end = t.index + t[0].length - t[1].length + name.length;
      rest = rest.slice(0, t.index) + " " + rest.slice(end);
    }
  }
  const { clean, findings: found } = deidentify(rest, attendings);
  const findings = [...boardNames, ...found];
  const label = clean
    .replace(/\[[A-Z>0-9]+\]/g, " ")
    .replace(/\b(dr\.?|with|w\/)\s*$/i, " ")
    .replace(/[|·\t]+/g, " ")
    .replace(/\(\s*[,;:-]?\s*\)/g, " ")
    .replace(/\s*[,;:-]\s*(?=[,;:-]|$)/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 120)
    .trim();
  if (!/[a-z]{3}/i.test(label) && !/\b[a-z]&[a-z]\b/i.test(label)) return null;
  const category = categoryHints.find(([re]) => re.test(label))?.[1];
  const anesthesia = [
    ...new Set(
      anesthesiaHints
        .filter(([re, a]) =>
          re.test(
            a === "Peripheral nerve block, single shot"
              ? label.replace(new RegExp(BLOCK_CATHETER, "gi"), " ")
              : label,
          ),
        )
        .map(([, a]) => a),
    ),
  ];
  // A labor epidural is an epidural for a vaginal delivery.
  if (category === "Vaginal delivery" && !anesthesia.includes("Epidural"))
    anesthesia.push("Epidural");
  return {
    label,
    ageBand: age ? ageBandFromMonths(age.months) : undefined,
    attending,
    category,
    anesthesia,
    findings,
  };
}

/** Board header lines ("OR 5", "Room 3:", "Time Procedure Surgeon") carry no case. */
const header =
  /^\s*((OR|Rm|Room|Suite)\s*#?\s*\d{1,3}[A-Z]?\s*:?|time\b.*\b(procedure|case)\b.*)\s*$/i;

export function parseBoard(text: string, attendings: string[]): BoardLine[] {
  return text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !header.test(l))
    .map((l) => parseBoardLine(l, attendings))
    .filter((x): x is BoardLine => x !== null);
}

/**
 * D-33a (GAS2-28 (a)): fields the draft holds only as a placeholder because the board line did not give them. A planned
 * case with any of these is asked on its card and stays out of "Log all ready" until the resident answers.
 */
export type Unconfirmed = "asa" | "ageBand";
export type PlannedCase = {
  draft: AcgmeCase;
  loggedAt?: string;
  unconfirmed?: Unconfirmed[];
};

/** The unconfirmed fields in the words the case card uses for what is still to set. */
export const unconfirmedLabels = (p: {
  unconfirmed?: Unconfirmed[];
}): string[] =>
  (p.unconfirmed ?? []).map((f) =>
    f === "asa" ? "ASA class" : "Patient age band",
  );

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
      procedure: l.label,
      reconcile: [
        `Planned from tonight's board: confirm ASA${l.ageBand ? "" : ", age band"}${l.anesthesia.length ? "" : ", anesthesia type"} and the rest after the case`,
      ],
    };
    // ASA and an age band the line did not give are placeholders the form requires, never values to log (D-33a).
    const unconfirmed: Unconfirmed[] = l.ageBand ? ["asa"] : ["asa", "ageBand"];
    return { draft, unconfirmed };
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
        (p.unconfirmed === undefined ||
          (Array.isArray(p.unconfirmed) &&
            p.unconfirmed.every(
              (f: unknown) => f === "asa" || f === "ageBand",
            ))),
    )
  );
}
