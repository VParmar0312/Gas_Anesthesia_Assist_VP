/**
 * D-34: import a case list the resident already keeps (a spreadsheet, another app's export) by pasting it as CSV or
 * tab-separated text. Every row is shown before anything is written; nothing is stored until the resident taps
 * "Add N". PDF and file picking need native modules (rows D-10a, D-34a).
 *
 * Privacy (ADR-002): the pasted text is class P0 and is never stored. Columns whose header names an identifier (name,
 * MRN, DOB, account, phone, address and similar) are dropped whole, without reading their values. Every other text
 * cell goes through the on-device de-identifier, and an exact age becomes the ACGME band.
 */
import { deidentify, Finding } from "../../utils/deidentify";
import {
  AcgmeCase,
  AgeBand,
  ageBands,
  AnesthesiaType,
  anesthesiaTypes,
  uniqueCaseId,
  ProcedureCategory,
  procedureCategories,
} from "./caseModel";
import { ageBandFromMonths } from "./migrate";
import { listDate } from "./reconcile";
import { boardAge, parseBoardLine } from "./board";

const identifierHeader =
  /\b(name|patient|pt|mrn|medical record|record( number| no)?|acct|account|fin|csn|encounter|dob|birth|ssn|social|phone|tel|email|address|street|zip|postcode|insurance|member|policy|room|bed)\b/i;

export type ImportColumn =
  | "date"
  | "age"
  | "procedure"
  | "anesthesia"
  | "asa"
  | "category"
  | "attending"
  | "site"
  | "year"
  | "dropped"
  | "ignored";

/** What each header becomes. Identifier headers are checked first, so "Patient age" is dropped, not read. */
export function classifyHeader(h: string): ImportColumn {
  const x = h.trim().toLowerCase();
  if (identifierHeader.test(x)) return "dropped";
  if (/\b(date|dos)\b/.test(x)) return "date";
  if (/\bage\b|age band/.test(x)) return "age";
  if (/\basa\b/.test(x)) return "asa";
  if (/(anesth|anaesth|technique|type)/.test(x)) return "anesthesia";
  if (/(category|acgme)/.test(x)) return "category";
  if (/(procedure|surgery|operation|case)/.test(x)) return "procedure";
  if (/(attending|staff|supervisor|faculty|anesthesiologist)/.test(x))
    return "attending";
  if (/(site|hospital|location|facility)/.test(x)) return "site";
  if (/(year|pgy|ca-?\d)/.test(x)) return "year";
  return "ignored";
}

/** Split CSV (quoted fields, doubled quotes) or tab-separated text into rows of cells. */
export function splitRows(text: string): string[][] {
  const tab = text.split("\n")[0]?.includes("\t");
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (tab) {
      rows.push(line.split("\t").map((c) => c.trim()));
      continue;
    }
    const cells: string[] = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') quoted = false;
        else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") {
        cells.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}

export type ImportRow = {
  /** The case Gas would add; never stored until "Add N". */
  draft: AcgmeCase;
  findings: Finding[];
  /** Why the row will not be added, if it will not. */
  skip?: "duplicate" | "no date";
};

function ageFrom(text: string): AgeBand | undefined {
  if ((ageBands as readonly string[]).includes(text)) return text as AgeBand;
  if (/^\d{1,3}$/.test(text.trim()))
    return ageBandFromMonths(Number(text.trim()) * 12);
  const a = boardAge(text);
  return a ? ageBandFromMonths(a.months) : undefined;
}

function anesthesiaFrom(text: string): AnesthesiaType[] {
  const exact = anesthesiaTypes.filter((a) =>
    text.toLowerCase().includes(a.toLowerCase()),
  );
  return exact.length
    ? exact
    : (parseBoardLine(`x ${text}`, [])?.anesthesia ?? []);
}

/** Same date, kind, age band, category and techniques: the same case (D-34: duplicates skipped). */
const shape = (c: AcgmeCase) =>
  c.kind === "pain"
    ? `${c.date}|pain|${c.pain}|${c.ageBand}`
    : `${c.date}|${c.ageBand}|${c.category ?? ""}|${[...c.anesthesia].sort().join("+")}|${c.procedure ?? ""}`.toLowerCase();

export function readCaseList(
  text: string,
  existing: AcgmeCase[],
  defaults: { yearInProgram: 1 | 2 | 3 | 4; site: string; attending: string },
  random?: () => number,
): { columns: { header: string; as: ImportColumn }[]; rows: ImportRow[] } {
  const [head = [], ...body] = splitRows(text);
  const columns = head.map((h) => ({ header: h, as: classifyHeader(h) }));
  const seen = new Set(existing.map(shape));
  const ids = new Set(existing.map((c) => c.caseId));
  const rows: ImportRow[] = body.map((cells) => {
    const get = (k: ImportColumn) => {
      const i = columns.findIndex((c) => c.as === k);
      return i >= 0 ? (cells[i] ?? "") : "";
    };
    const findings: Finding[] = [];
    const clean = (s: string) => {
      const r = deidentify(
        s,
        defaults.attending
          ? [defaults.attending, get("attending")]
          : [get("attending")],
      );
      findings.push(...r.findings);
      return r.clean
        .replace(/\[[A-Z>0-9]+\]/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();
    };
    const date = listDate(get("date").trim()) ?? "";
    const procedure = clean(get("procedure")).slice(0, 120);
    const categoryText = get("category");
    const category =
      (procedureCategories as readonly string[]).find(
        (c) => c.toLowerCase() === categoryText.toLowerCase(),
      ) ?? parseBoardLine(`x ${procedure} ${categoryText}`, [])?.category;
    const asa = Number(/([1-6])/.exec(get("asa"))?.[1] ?? 2) as
      1 | 2 | 3 | 4 | 5 | 6;
    const year = Number(
      /([1-4])/.exec(get("year"))?.[1] ?? defaults.yearInProgram,
    ) as 1 | 2 | 3 | 4;
    const caseId = uniqueCaseId(ids, random);
    ids.add(caseId);
    const draft: AcgmeCase = {
      caseId,
      date,
      yearInProgram: year,
      ageBand: ageFrom(get("age")) ?? "12 to <65 years",
      site: clean(get("site")) || defaults.site,
      attending: get("attending").trim() || defaults.attending,
      kind: "procedure",
      asa,
      emergency: /[1-6]\s*E\b/i.test(get("asa")),
      anesthesia: anesthesiaFrom(get("anesthesia")),
      category: category as ProcedureCategory | undefined,
      lifeThreatening: "None",
      difficultAirway: "None",
      airwayTechniques: [],
      vascularAccess: [],
      monitoring: [],
      procedure: procedure || undefined,
      reconcile: [
        `Imported from your case list: confirm ${get("age") ? "" : "age band, "}ASA and the rest`,
      ],
    };
    const key = shape(draft);
    const skip: ImportRow["skip"] = !date
      ? "no date"
      : seen.has(key)
        ? "duplicate"
        : undefined;
    if (!skip) seen.add(key);
    return { draft, findings, skip };
  });
  return { columns, rows };
}
