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
import { deidentify, Finding } from "../../utils/deidentify";
import {
  AcgmeCase,
  AgeBand,
  AnesthesiaType,
  ProcedureCategory,
  ProcedureCase,
  caseProblems,
  newCaseId,
} from "./caseModel";
import { ageBandFromMonths } from "./migrate";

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
        pre + String.raw`(?:y\/o|yo|yrs?|years?|y)\b(?:\s*old)?(?:\s*[MF]\b)?`,
        "i",
      ),
      (n) => n * 12,
    ],
    [new RegExp(pre + String.raw`[MF]\b`), (n) => n * 12],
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
    if (months > 120 * 12) continue;
    return { months, text: hit[0] };
  }
  return null;
}

const ROOM = /\b(?:OR|Rm|Room|Suite)\s*#?\s*\d{1,3}[A-Z]?\b/gi;
const TIME =
  /\b(?:[01]?\d|2[0-3]):?[0-5]\d\s*(?:am|pm)?\b|\b(?:1[0-2]|0?[1-9])\s*(?:am|pm)\b/gi;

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

const anesthesiaHints: [RegExp, AnesthesiaType][] = [
  [/\b(cse|combined spinal)/i, "Combined spinal-epidural"],
  [/\bspinal\b/i, "Spinal"],
  [/\bepidural\b/i, "Epidural"],
  [
    /\b(catheter|continuous) (block|nerve)/i,
    "Peripheral nerve block, continuous",
  ],
  [
    /\b(block|isb|interscalene|supraclavicular|adductor|femoral nerve|popliteal|tap block|esp block)\b/i,
    "Peripheral nerve block, single shot",
  ],
  [/\b(mac|sedation)\b/i, "MAC / sedation"],
  [/\b(ga|general|ett|lma)\b/i, "General"],
];

export function parseBoardLine(
  line: string,
  attendings: string[],
): BoardLine | null {
  let rest = line.replace(ROOM, " ").replace(TIME, " ");
  const boardNames: Finding[] = [];
  const age = boardAge(rest);
  if (age) {
    // Boards put the patient's name just before the age ("Jane Doe 81 yo M ..."): capitalized words that open the
    // line and run up to the age are taken as a name and dropped. The resident sees every removal in the review.
    const at = rest.indexOf(age.text);
    const before = rest.slice(0, at);
    const m = /^[\s|,;:-]*((?:[A-Z][a-z'’-]+[\s,]+){1,3})$/.exec(before);
    if (m && !attendings.some((a) => m[1].includes(a))) {
      const text = m[1].replace(/[\s,]+$/, "");
      boardNames.push({
        type: "NAME",
        text,
        start: before.indexOf(text),
        end: before.indexOf(text) + text.length,
      });
      rest = " " + rest.slice(at);
    }
    rest = rest.replace(age.text, " ");
  }
  // "Lastname, Firstname" opening a line is a name.
  const comma = /^\s*([A-Z][a-z'’-]+,\s*[A-Z][a-z'’-]+)\b/.exec(rest);
  if (comma) {
    boardNames.push({
      type: "NAME",
      text: comma[1],
      start: 0,
      end: comma[1].length,
    });
    rest = rest.replace(comma[1], " ");
  }
  let attending: string | undefined;
  for (const a of attendings) {
    const at = rest.toLowerCase().indexOf(a.toLowerCase());
    if (a.trim() && at >= 0) {
      attending = a;
      rest = rest.slice(0, at) + " " + rest.slice(at + a.length);
      break;
    }
  }
  const { clean, findings: found } = deidentify(rest, attendings);
  const findings = [...boardNames, ...found];
  const label = clean
    .replace(/\[[A-Z>0-9]+\]/g, " ")
    .replace(/\b(dr\.?|with|w\/)\s*$/i, " ")
    .replace(/[|·\t]+/g, " ")
    .replace(/\s*[,;:-]\s*(?=[,;:-]|$)/g, " ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, 120)
    .trim();
  if (!/[a-z]{3}/i.test(label)) return null;
  const category = categoryHints.find(([re]) => re.test(label))?.[1];
  const anesthesia = [
    ...new Set(
      anesthesiaHints.filter(([re]) => re.test(label)).map(([, a]) => a),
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

export type PlannedCase = { draft: AcgmeCase; loggedAt?: string };

/** One planned case per reviewed line, for the board's date. Unknown fields stay blank for the resident. */
export function planFromLines(
  lines: BoardLine[],
  date: string,
  defaults: { yearInProgram: 1 | 2 | 3 | 4; site: string },
  random?: () => number,
): PlannedCase[] {
  const used = new Set<string>();
  return lines.map((l) => {
    let caseId = newCaseId(random);
    while (used.has(caseId)) caseId = newCaseId(random);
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
    return { draft };
  });
}

/** D-33: planned cases for today that are complete and not yet logged. */
export function readyToLog(
  planned: PlannedCase[],
  today: string,
): PlannedCase[] {
  return planned.filter(
    (p) =>
      !p.loggedAt &&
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
        (p.loggedAt === undefined || typeof p.loggedAt === "string"),
    )
  );
}
