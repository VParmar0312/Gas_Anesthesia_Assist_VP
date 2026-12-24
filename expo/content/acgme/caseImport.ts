/**
 * D-34: import a case list the resident already keeps (a spreadsheet, another app's export) by pasting it as CSV or
 * tab-separated text. Every row is shown before anything is written; nothing is stored until the resident taps
 * "Add N". PDF and file picking need native modules (rows D-10a, D-34a).
 *
 * Privacy (ADR-002): the pasted text is class P0 and is never stored. Columns whose header names an identifier (name,
 * MRN, DOB, account, phone, address and similar) are dropped whole, without reading their values. Every other text
 * cell goes through the on-device de-identifier, and an exact age becomes the ACGME band.
 */
import { deidentify, type Finding, type IdentifierType, oneSpelling } from "../../utils/deidentify";
import {
  AcgmeCase,
  AgeBand,
  ageBands,
  AnesthesiaType,
  anesthesiaTypes,
  caseTags,
  complications,
  FINISH,
  LATER,
  notedFields,
  uniqueCaseId,
  UNSURE,
  ProcedureCategory,
  procedureCategories,
} from "./caseModel";
import { ageBandFromMonths } from "./migrate";
import { yearOn } from "./graduation";
import type { Residency } from "./pace";
import { isSample, withoutSamples } from "../sample";
import { type Pair, sameName } from "./spelling";
import { csvColumns } from "./exportCases";
import { listDate } from "./reconcile";
import { clearAge, parseBoardLine } from "./board";
import { maskNames } from "./maskNames";
import { painEntries } from "../logQuestions";

const identifierHeader =
  /\b(name|patient|pt|mrn|medical record|record( number| no)?|acct|account|fin|csn|encounter|dob|birth|ssn|social|phone|tel|email|address|street|zip|postcode|insurance|member|policy|room|bed)\b/i;

/**
 * S-369 (D-07): a patient's number under a place's or a chart's name ("Hospital number", "Hospital No", "Site ID"), and
 * identifiers written as one word ("casemrn", "patientname"). "Hospital" alone is still the site.
 */
const numberedHeader =
  /\b(hospital|site|facility|location|unit|chart|visit|admission|accession|health card|nhs)\s*(#|(no|num|nr|number|id|identifier|code)\b)|mrn|\b(patient|pt|first|last|full|sur|maiden|middle)name|\bpatient(id|no|number)\b|\bdateofbirth\b|\b(initials|surname|next of kin|guardian)\b/;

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
  /** S-299: a column of Gas's own CSV export, read as it was written (readGasExport). */
  | "gas"
  | "dropped"
  | "ignored";

/**
 * What each header becomes. Identifier headers are checked first, so "Patient age" is dropped, not read. S-299: an
 * underscore reads as a space, so "case_mrn" is dropped as "Case MRN" is; "procedure_name" is still the procedure.
 */
export function classifyHeader(h: string): ImportColumn {
  // S-369: "CaseMRN" and "PatientName" read as two words, as "case_mrn" does.
  const apart = h.trim().replace(/([a-z])([A-Z])/g, "$1_$2");
  const x = apart.toLowerCase().replace(/_/g, " ");
  const named = /_/.test(apart) ? x.replace(/\b(procedure|surgery|operation|attending|staff|site|hospital|facility) name\b/, "$1") : x;
  if (identifierHeader.test(named) || numberedHeader.test(x)) return "dropped";
  if (/\b(date|dos)\b/.test(x)) return "date";
  if (/\bage\b|age band/.test(x)) return "age";
  if (/\basa\b/.test(x)) return "asa";
  if (/(anesth|anaesth|technique|type)/.test(x)) return "anesthesia";
  if (/(category|acgme)/.test(x)) return "category";
  // S-306: a case label is not a procedure ("Case ID", "Case No.", "Case #"); "Case notes" still is one, as before.
  if (/\bcase\s*(id\b|no\b|num\b|number\b|#)/.test(x)) return "ignored";
  if (/(procedure|surgery|operation|case)/.test(x)) return "procedure";
  if (/(attending|staff|supervisor|faculty|anesthesiologist)/.test(x))
    return "attending";
  if (/(site|hospital|location|facility)/.test(x)) return "site";
  if (/(year|pgy|ca-?\d)/.test(x)) return "year";
  return "ignored";
}

type ListRow = {
  /** The cells as written, not trimmed. */
  cells: string[];
  /** The line of the text the row starts on, from 1. */
  line: number;
  /** A quote stood inside a cell instead of around it, so where the cells end is a guess. */
  loose: boolean;
  /** A quote was never closed. */
  open: boolean;
  /** Some cells after the first start with a space outside quotes and some do not. */
  uneven: boolean;
};

/** One row's cells. A quote opens or closes wherever it stands, a doubled one inside quotes is a quote. */
function readRow(text: string, tab: boolean) {
  const cells: string[] = [];
  let cur = "";
  let open = false;
  let openedAt = 0;
  let loose = false;
  let spaced = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!open && cells.length && !cur && /\s/.test(ch) && text[i - 1] === ",") spaced++;
    if (open && ch === '"' && text[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (!tab && ch === '"') {
      if (open ? !/^\s*(,|$)/.test(text.slice(i + 1)) : cur.trim()) loose = true;
      open = !open;
      if (open) openedAt = i;
    } else if (!open && ch === (tab ? "\t" : ",")) {
      cells.push(cur);
      cur = "";
    } else cur += ch;
  }
  cells.push(cur);
  return { cells, loose, open, openedAt, uneven: !tab && spaced > 0 && spaced < cells.length - 1 };
}

const GAS_ID = /^G-[2-9A-HJ-NP-Z]{5}$/;
const isGasHeader = (head: string[]) => ["case_id", "date", "kind", "age_band"].every((h) => head.includes(h));
const isDate = (cell: string | undefined) => !!listDate((cell ?? "").trim());

/** A whole quoted cell: its closing quote stands before a comma, a line end or the end of the text. */
const quotedCell = /"[^"]*(?:""[^"]*)*"(?=[^\S\n]*(?:,|\n|$))/y;

/** Two cells or more, one of them a date: what is left of a row of its own, not a line of a note. */
const datedLine = (l: string) => l.includes(",") && l.replace(/"/g, "").split(",").some(isDate);

const isRead = (as: ImportColumn) => as !== "dropped" && as !== "ignored";

/**
 * CSV (quoted fields, doubled quotes) or tab-separated text as rows. S-299: a quoted cell may hold line breaks (a private
 * note in Gas's own export does), but only when its quotes are well formed, the row it makes is as wide as the header, and
 * no line inside it looks like a row of its own; otherwise a stray quote ends with its line, so it never hides the rows
 * after it. In any list but Gas's own, a line inside the quotes with a date among its cells is a row, and so are the first
 * and last lines when both are as wide as the header without the quotes. In one with a column not read, a cell Gas reads
 * may not hide both a line break and a comma (it could hold a neighbour's name).
 */
function listRows(input: string): ListRow[] {
  const text = input.replace(/\r\n/g, "\n");
  const tab = /\S.*/.exec(text)?.[0].includes("\t") ?? false;
  const lineEnd = (from: number) => {
    const at = text.indexOf("\n", from);
    return at < 0 ? text.length : at;
  };
  const rows: ListRow[] = [];
  let gas = false;
  /** For a list with a column not read, which cells are read; empty for any other and for Gas's own. */
  let read: boolean[] = [];
  let refused = 0;
  for (let start = 0, line = 1; start < text.length; ) {
    let end = lineEnd(start);
    let row = readRow(text.slice(start, end), tab);
    const alone = { end, row };
    while (row.open && !row.loose) {
      const quote = start + row.openedAt;
      quotedCell.lastIndex = quote;
      if (!quotedCell.test(text)) break;
      const close = quotedCell.lastIndex - 1;
      const to = lineEnd(close);
      const whole = readRow(text.slice(start, to), tab);
      const width = (rows[0] ?? whole).cells.length;
      const dated = row.cells.findIndex(isDate);
      const isRow = ({ cells }: { cells: string[] }) =>
        gas
          ? cells.length >= width && cells.some((c) => GAS_ID.test(c.trim()))
          : cells.length === width || (cells.length > 1 && isDate(cells[dated]));
      const inside = (text.slice(end + 1, close) + text.slice(close + 1, to)).split("\n").map((l) => readRow(l, tab));
      const opening = readRow(text.slice(start, quote) + text.slice(quote + 1, end), tab);
      const wide = [opening, ...inside.slice(-1)].every((r) => r.cells.length >= width);
      if (
        inside.some(isRow) ||
        (!gas && (wide || text.slice(quote + 1, close).split("\n").some(datedLine))) ||
        (!whole.open && whole.cells.length !== width) ||
        whole.cells.some((c, i) => read[i] && c.includes("\n") && c.includes(","))
      ) {
        refused = Math.max(refused, to);
        break;
      }
      end = to;
      row = whole;
    }
    // Lines joined to a row that still does not close are given back, each to be read or named by itself.
    if (end > alone.end && (row.open || row.loose)) {
      refused = Math.max(refused, end);
      ({ end, row } = alone);
    }
    const { cells, loose, uneven } = row;
    if (!rows.length) {
      const head = cells.map((c) => c.trim());
      gas = isGasHeader(head);
      const reads = head.map((h) => isRead(classifyHeader(h)));
      if (!gas && reads.includes(false)) read = reads;
    }
    if (cells.some((c) => c.trim())) rows.push({ cells, line, loose, open: row.open || start < refused, uneven });
    line += text.slice(start, end).split("\n").length;
    start = end + 1;
  }
  return rows;
}

export const splitRows = (text: string): string[][] => listRows(text).map((r) => r.cells.map((c) => c.trim()));

/**
 * S-299: the rows whose cells can be trusted to stand under their own headers. A row with more cells than the header is
 * never one. In a list with a column Gas does not read (a name, an MRN), a comma or a quote out of place could put part
 * of that cell under a header Gas does read, and so could a cell left out, wherever the column stands. There a row must
 * also close its quotes, have every cell, and have a space after all of its commas or after none ("Testname, Jane" without
 * quotes, in a row with no other space after a comma, is a name split in two). A row with a quote inside a cell is kept
 * only when the one column not read is the only place a comma was hidden.
 * Not detectable: a name split at a comma that looks like the row's other commas, in a row that also lacks one cell.
 */
function trustedRows(rows: ListRow[], columns: { as: ImportColumn }[]): boolean[] {
  const read = columns.map((c) => isRead(c.as));
  const unread = read.filter((r) => !r).length;
  let before = true;
  return rows.map(({ cells, loose, open, uneven }) => {
    const last = before;
    const ok = () => {
      if (cells.length > columns.length) return false;
      if (!unread) return true;
      if (open || uneven || cells.length < columns.length) return false;
      return !loose || (unread === 1 && last && !cells.some((c, i) => read[i] && c.includes(",")));
    };
    return (before = ok());
  });
}

/** A case in the log that a row is or may be, by label; `could` has every one it could be, that one included. */
export type InLog = { is: string; could: readonly string[] };

export type ImportRow = {
  /** The case Gas would add; never stored until "Add N". */
  draft: AcgmeCase;
  findings: Finding[];
  /**
   * Why the row will not be added, if it will not. S-299: "in log" is a case whose Gas ID is already in the log, "in
   * trash" one the resident deleted, which Restore puts back; "not read" is a row whose cells do not line up with the
   * header (trustedRows): its draft holds none of them. S-390: "duplicate" matches one case already in the log or,
   * with `sameAs`, says what the earlier row on that line says; the resident can add either one anyway.
   */
  skip?: "in log" | "in trash" | "duplicate" | "no date" | "not read";
  /** S-353: the site and attending the list did not give, left empty; the draft has the last case's there, a guess. */
  blank?: { site?: ""; attending?: "" };
  sameAs?: number;
  /** S-516: the case in the log that this row is taken for. */
  logged?: InLog;
  /** The line of the text the row starts on, from 1. */
  line: number;
};

/**
 * S-353 (D-119): the case with only what the list gave. One said to be on ACGME is not confirmed again once it has every
 * field, so a guessed site or attending would count as if the resident had given it.
 */
export const asListed = (r: ImportRow): AcgmeCase => ({ ...r.draft, ...r.blank });

function ageFrom(text: string): AgeBand | undefined {
  if ((ageBands as readonly string[]).includes(text)) return text as AgeBand;
  if (/^\d{1,3}$/.test(text.trim()))
    return ageBandFromMonths(Number(text.trim()) * 12);
  const a = clearAge(text);
  return a ? ageBandFromMonths(a.months) : undefined;
}

/** S-454: the one class a cell gives; "3-4", "2 or 3" and "3?" leave it open, so the row asks for it. */
function asaFrom(text: string) {
  const [asa, ...more] = new Set(text.match(/(?<!\d|\d\.)[1-6](?!\d)/g));
  if (!asa || more.length || /[?~]|\b(?:maybe|poss\w*|prob\w*|likely|not|prior|was)\b/i.test(text)) return undefined;
  return Number(asa) as 1 | 2 | 3 | 4 | 5 | 6;
}

function anesthesiaFrom(text: string): AnesthesiaType[] {
  // S-306: a combined spinal-epidural is one technique; its words are taken out before Spinal and Epidural are looked for.
  const rest = text.toLowerCase().replace(/combined spinal[\s/-]*epidural/g, "\n");
  const exact = anesthesiaTypes.filter((a) =>
    a === "Combined spinal-epidural"
      ? rest.includes("\n")
      : rest.includes(a.toLowerCase()),
  );
  return exact.length
    ? exact
    : (parseBoardLine(`x ${text}`, [])?.anesthesia ?? []);
}

/** Same date, kind, age band, category and techniques: maybe the same case (D-34: duplicates skipped). */
const shape = (c: AcgmeCase) =>
  c.kind === "pain"
    ? `${c.date}|pain|${c.pain}|${c.ageBand}`
    : `${c.date}|${c.ageBand}|${c.category ?? ""}|${[...c.anesthesia].sort().join("+")}|${c.procedure ?? ""}`.toLowerCase();

/** One person, however the list and the log spell them: "Dr. A. Okafor", "Okafor, Ada MD" and "Okafor". */
function sameStaff(a: string, b: string): boolean {
  const [short, long] = [a, b]
    .map((s) => (s.toLowerCase().match(/[\p{L}\d'’-]+/gu) ?? []).filter((w) => !/^(?:dr|md|do|phd|attending)$/.test(w)))
    .sort((x, y) => x.length - y.length);
  const isWord = (w: string, v: string) =>
    w === v || (Math.min(w.length, v.length) === 1 && w[0] === v[0]);
  return short.every((w) => long.some((v) => isWord(w, v)));
}

/** S-390: what a row wrote. A cell left empty is unknown, so it never tells two patients apart. */
type Given = { draft: AcgmeCase; asa: boolean; attending: string; site: string; repeats?: boolean };

/** The row can be this logged case of the same shape: no ASA class or attending that says it is another patient. */
function canBe({ draft, asa, attending }: Given, logged: AcgmeCase, pairs: readonly Pair[]): boolean {
  if (asa && draft.kind === "procedure" && logged.kind === "procedure" && (draft.asa !== logged.asa || draft.emergency !== logged.emergency))
    return false;
  // S-360: the logged case can have taken ACGME's spelling since, so the row is held against both words of a pair: "Dr. Mike
  // Jones" is "Jones, Michael" once that and "Mike Jones" are one.
  const isLogged = (name: string) => sameName([], "attending", name, logged.attending);
  return (
    sameStaff(attending, logged.attending) ||
    pairs.some((p) => p.field === "attending" && ((isLogged(p.acgme) && sameStaff(attending, p.gas)) || (isLogged(p.gas) && sameStaff(attending, p.acgme))))
  );
}

/**
 * S-390: the rows that are cases already in the log, each logged case standing for one row only: three epidurals on one
 * day are three rows, and one in the log holds back one of them. Rows that say more are paired first and repeats of an
 * earlier row last, and a pair is moved when that lets another row pair too, so a list read twice adds nothing the
 * second time. A site is no proof (two lists can name one place in two ways), but of alike cases a row takes the one at
 * its own site first.
 */
function rowsInLog(rows: (Given | undefined)[], log: AcgmeCase[], pairs: readonly Pair[]): Map<number, InLog> {
  const byShape = new Map<string, number[]>();
  log.forEach((c, i) => {
    const same = byShape.get(shape(c));
    if (same) same.push(i);
    else byShape.set(shape(c), [i]);
  });
  const here = (r: Given, c: number) => !!r.site && sameName(pairs, "site", r.site, log[c].site);
  const could = rows.map((r) => {
    const all = r ? (byShape.get(shape(r.draft)) ?? []).filter((c) => canBe(r, log[c], pairs)) : [];
    return r ? [...all.filter((c) => here(r, c)), ...all.filter((c) => !here(r, c))] : all;
  });
  const taken = new Map<number, number>();
  const pair = (row: number, tried: Set<number>): boolean => {
    const free = could[row].find((c) => !taken.has(c));
    if (free !== undefined) return !!taken.set(free, row);
    return could[row].some((c) => {
      if (tried.has(c)) return false;
      tried.add(c);
      if (!pair(taken.get(c)!, tried)) return false;
      taken.set(c, row);
      return true;
    });
  };
  const says = (r: Given, i: number) =>
    (r.repeats ? 0 : 1) * 3 + Number(r.asa) + Number(!!r.attending) + (could[i].length && here(r, could[i][0]) ? 0.5 : 0);
  rows
    .flatMap((r, i) => (r ? [{ i, n: says(r, i) }] : []))
    .sort((a, b) => b.n - a.n)
    .forEach(({ i }) => pair(i, new Set()));
  return new Map([...taken].map(([c, row]) => [row, { is: log[c].caseId, could: could[row].map((x) => log[x].caseId) }]));
}

/**
 * S-516: of the rows that are cases in the log, those that can be no other case there: every case one could be is a row of
 * its own too. One of two alike cannot be marked, for the list does not say which. Ask it of the rows chosen, not of the
 * whole list: with one of two alike chosen, the case Gas took for it may be the other's.
 */
export function certain<T extends { logged: InLog }>(rows: readonly T[]): T[] {
  for (let sure = [...rows]; ; ) {
    const is = new Set(sure.map((r) => r.logged.is));
    const next = sure.filter((r) => r.logged.could.every((l) => is.has(l)));
    if (next.length === sure.length) return sure;
    sure = next;
  }
}

/**
 * S-434: for each row to add, a logged case that it may be too, though an ASA class, an age band or a name keeps them
 * apart: one of the same day and operation; with no operation on one of them (Gas's own list leaves it out unless asked),
 * of the same day, age band, category and techniques. The one that differs least, each case on one row first; `could` holds
 * the others that differ as little. The row is still added unless the resident leaves it out. A case another row is taken
 * for is not named, unless the resident said that row is `another` patient: then the case is free again.
 */
export function similarCases(rows: readonly ImportRow[], log: readonly AcgmeCase[], another: readonly ImportRow[] = []): Map<ImportRow, InLog> {
  const about = (c: AcgmeCase) => ({
    label: c.caseId,
    op: c.procedure?.trim().toLowerCase(),
    rest: shape({ ...c, procedure: undefined }),
    all: [shape(c), c.attending.trim().toLowerCase(), c.site.trim().toLowerCase(), ...(c.kind === "procedure" ? [c.asa, c.emergency] : [])],
  });
  const taken = new Set(rows.map((r) => (another.includes(r) ? undefined : r.logged?.is)));
  const byDay = new Map<string, ReturnType<typeof about>[]>();
  for (const c of log) if (!taken.has(c.caseId) && !isSample(c)) byDay.set(c.date, [...(byDay.get(c.date) ?? []), about(c)]);
  const named = new Set<string>();
  const similar = new Map<ImportRow, InLog>();
  for (const r of rows) {
    const that = r.skip ? undefined : byDay.get(r.draft.date);
    if (!that) continue;
    // A site or an attending the list did not give is as far from every case.
    const mine = about(asListed(r));
    const alike = that
      .filter((c) => (mine.op && c.op ? mine.op === c.op : mine.rest === c.rest))
      .map((c) => ({ label: c.label, off: c.all.filter((x, i) => x !== mine.all[i]).length }));
    const least = Math.min(...alike.map((c) => c.off));
    const could = alike.filter((c) => c.off === least).map((c) => c.label);
    if (!could.length) continue;
    const is = could.find((l) => !named.has(l)) ?? could[0];
    similar.set(r, { is, could });
    named.add(is);
  }
  return similar;
}

/** `today`: a row dated after it says so (LATER); without it none does. */
type Defaults = { yearInProgram: 1 | 2 | 3 | 4; site: string; attending: string; today?: string };
export type CaseList = { columns: { header: string; as: ImportColumn }[]; rows: ImportRow[] };

/** A row not read: nothing written in it is kept, not even for the screen, because Gas cannot tell which cell is which. */
const notRead = (line: number, { today: _, ...defaults }: Defaults): ImportRow => ({
  draft: {
    kind: "procedure",
    caseId: "",
    date: "",
    ageBand: "12 to <65 years",
    ...defaults,
    asa: 2,
    emergency: false,
    anesthesia: [],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  },
  findings: [],
  skip: "not read",
  line,
});

/** `trashed`: the labels of the cases in the Trash, which no added case may take (Delete and Restore go by label). */
export function readCaseList(
  text: string,
  existing: AcgmeCase[],
  defaults: Defaults,
  random?: () => number,
  trashed: readonly string[] = [],
  /** S-239: a row with no year of its own takes the year its date falls in. */
  residency?: Residency,
  /** The remembered ACGME spellings. */
  pairs: readonly Pair[] = [],
): CaseList {
  const [top, ...listed] = listRows(text);
  if (!top) return { columns: [], rows: [] };
  // S-370: every row ends in a comma the header lacks: that empty last cell is no column, in all of them or in none.
  const wide = top.cells.length + 1;
  const comma = listed.length > 0 && listed.every((r) => r.cells.length === wide && !r.cells[wide - 1].trim() && !r.loose && !r.open);
  const body = comma ? listed.map((r) => ({ ...r, cells: r.cells.slice(0, -1) })) : listed;
  const head = top.cells.map((h) => h.trim());
  if (isGasHeader(head))
    return readGasExport(head, body, existing, defaults, random, trashed, residency);
  const columns = head.map((h) => ({ header: h, as: classifyHeader(h) }));
  const ids = new Set([...existing.map((c) => c.caseId), ...trashed]);
  const trusted = trustedRows(body, columns);
  const given: (Given | undefined)[] = [];
  const rows = body.map(({ cells, line }, at): ImportRow => {
    if (!trusted[at]) return notRead(line, defaults);
    const get = (k: ImportColumn) => {
      const i = columns.findIndex((c) => c.as === k);
      return i >= 0 ? (cells[i] ?? "").trim() : "";
    };
    const findings: Finding[] = [];
    const staff = [defaults.attending, get("attending")].filter((x) => x);
    const untagged = (s: string) => s.replace(/\[[A-Z>0-9]+\]/g, "").replace(/\s{2,}/g, " ").trim();
    const clean = (s: string) => {
      const r = deidentify(s, staff);
      findings.push(...r.findings);
      return untagged(r.clean);
    };
    // S-458: the procedure is read for names as a typed line is ("62F Jane Example TKA").
    const cleanProcedure = (s: string) => {
      const masked = maskNames(oneSpelling(s), staff);
      for (const [text, type] of masked.matchAll(/\[(NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]/g))
        findings.push({ type: type as IdentifierType, text, start: 0, end: 0 });
      // "TKA for [NAME]" leaves "TKA", not "TKA for".
      return untagged(masked.replace(/\s+(?:for|of|on|pt|patient)\s+(?=\[NAME\]\s*$)/i, " "));
    };
    const date = listDate(get("date").trim()) ?? "";
    const procedure = cleanProcedure(get("procedure")).slice(0, 120);
    const categoryText = get("category");
    const category =
      (procedureCategories as readonly string[]).find(
        (c) => c.toLowerCase() === categoryText.toLowerCase(),
      ) ?? parseBoardLine(`x ${procedure} ${categoryText}`, [])?.category;
    const asa = asaFrom(get("asa"));
    const year = Number(
      /([1-4])/.exec(get("year"))?.[1] ?? yearOn(residency, date) ?? defaults.yearInProgram,
    ) as 1 | 2 | 3 | 4;
    const caseId = uniqueCaseId(ids, random);
    ids.add(caseId);
    const missing = [
      ageFrom(get("age")) ? "" : "age band",
      asa ? "" : "ASA",
    ].filter(Boolean);
    const site = clean(get("site"));
    const attending = get("attending").trim();
    const draft: AcgmeCase = {
      caseId,
      date,
      yearInProgram: year,
      ageBand: ageFrom(get("age")) ?? "12 to <65 years",
      site: site || defaults.site,
      attending: attending || defaults.attending,
      kind: "procedure",
      asa: asa ?? 2,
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
        // S-376: asGiven reads this note, so it names the age band and the ASA class only when the list gave neither.
        `Imported from your case list: ${missing.length ? `confirm ${missing.join(", ")} and the rest` : "check the rest of the form"}`,
        ...(defaults.today && date > defaults.today ? [LATER] : []),
      ],
    };
    if (!date) return { draft, findings, skip: "no date", line };
    given[at] = { draft, asa: !!asa, attending, site };
    const blank = { ...(site ? {} : { site: "" as const }), ...(attending ? {} : { attending: "" as const }) };
    return { draft, findings, line, blank };
  });
  // S-390: cells are compared as written ("31" and "27" are one age band), in memory only. A dropped column is not looked
  // at, even here, and a note is no sign of another patient.
  const compared = columns.map((c) => c.as !== "dropped" && !(c.as === "ignored" && /note|comment|remark/i.test(c.header)));
  const seen = new Map<string, number>();
  rows.forEach((row, at) => {
    const g = given[at];
    if (!g) return;
    const key = JSON.stringify(
      compared.map((yes, i) => (yes ? (body[at].cells[i] ?? "").trim().toLowerCase() : "")),
    );
    const sameAs = seen.get(key);
    if (sameAs) {
      Object.assign(row, { skip: "duplicate", sameAs });
      g.repeats = true;
    } else seen.set(key, row.line);
  });
  // The welcome sample is nobody's case, so no row is it.
  for (const [at, logged] of rowsInLog(given, withoutSamples(existing), pairs)) {
    Object.assign(rows[at], { skip: "duplicate", logged });
    delete rows[at].sameAs;
  }
  return { columns, rows };
}

/** What an added case still needs: the CSV holds no filing record, so a filed case must not be filed a second time. */
const GAS_IMPORTED = "Imported from a Gas export: check that it is not already on ACGME";
const GAS_UNCONFIRMED = "Still to confirm when it was exported: check the date, age band, ASA and the rest";

/**
 * S-299: Gas's own CSV export, known by its header and read by Gas's column names, the case ID first. A case whose ID is
 * already in the log is skipped whatever its other cells say, and one whose ID stands earlier in the file is a
 * "duplicate" (added anyway, it takes a new ID); any other keeps its ID, so the same file read twice adds nothing. A
 * case in the Trash is skipped too. Text cells go through the de-identifier as in any other list. `to_confirm` is never kept (D-07): it goes into every export, and the de-identifier misses a bare name
 * and reads Gas's own "Site, Attending" as one; Gas's own note stands in for it.
 */
function readGasExport(
  head: string[],
  body: ListRow[],
  existing: AcgmeCase[],
  defaults: Defaults,
  random: (() => number) | undefined,
  trashed: readonly string[],
  residency: Residency | undefined,
): CaseList {
  const names = new Set(csvColumns(true));
  const columns = head.map((header) => {
    const as: ImportColumn = names.has(header)
      ? "gas"
      : classifyHeader(header) === "dropped"
        ? "dropped"
        : "ignored";
    return { header, as };
  });
  const ids = new Set(existing.map((c) => c.caseId));
  const bin = new Set(trashed.filter((id) => !ids.has(id)));
  /** The line each label of this file was first on. */
  const lines = new Map<string, number>();
  // `to_confirm` is never kept, so it is a column not read when a row's cells do not line up.
  const trusted = trustedRows(
    body,
    columns.map((c) => (c.header === "to_confirm" ? { as: "dropped" } : c)),
  );
  const rows = body.map(({ cells, line }, at): ImportRow => {
    if (!trusted[at]) return notRead(line, defaults);
    // csvCell puts a ' before a cell a spreadsheet would run as a formula; it is not part of the value.
    const get = (name: string) =>
      (cells[head.indexOf(name)] ?? "").trim().replace(/^'(?=[=+@-])/, "");
    const list = (name: string) => get(name).split("; ").filter(Boolean);
    const known = <T extends string>(all: readonly T[], name: string) =>
      all.filter((v) => list(name).includes(v));
    const findings: Finding[] = [];
    const clean = (name: string) => {
      const r = deidentify(get(name), [get("attending")]);
      findings.push(...r.findings);
      return r.clean;
    };
    const label = get("case_id");
    const sameAs = lines.get(label);
    const here = bin.has(label) ? "in trash" : sameAs ? "duplicate" : ids.has(label) ? "in log" : undefined;
    const caseId =
      !sameAs && (here || GAS_ID.test(label)) ? label : uniqueCaseId(new Set([...ids, ...bin]), random);
    if (!here && GAS_ID.test(label)) lines.set(label, line);
    ids.add(caseId);
    const year = Number(get("year_in_program"));
    const blank = [
      get("kind") === "pain" || /^[1-6]$/.test(get("asa")) ? "" : "ASA class",
      ageFrom(get("age_band")) ? "" : "Patient age band",
    ].filter(Boolean);
    // S-377: which of the two may never have been answered; only these two names are read, never the cell's own text.
    const noted = notedFields(list("to_confirm"), UNSURE);
    const unsure = ["ASA class", "Patient age band"].filter((f) => noted.includes(f));
    const procedure = clean("private_label").slice(0, 120);
    const note = clean("private_note").slice(0, 1000);
    const tags = known(caseTags, "tags");
    const problems = known(complications, "complications");
    const date = listDate(get("date")) ?? "";
    const later = (defaults.today && date > defaults.today) || list("to_confirm").includes(LATER);
    const header = {
      caseId,
      date,
      yearInProgram: ([1, 2, 3, 4].includes(year) ? year : (yearOn(residency, date) ?? defaults.yearInProgram)) as 1 | 2 | 3 | 4,
      ageBand: ageFrom(get("age_band")) ?? ("12 to <65 years" as const),
      // S-370: a blank one is still owed; filled from the last case it read as if it had been written.
      site: clean("site"),
      attending: get("attending"),
      ...(procedure ? { procedure } : {}),
      ...(note ? { note } : {}),
      ...(tags.length ? { tags } : {}),
      ...(problems.length ? { complications: problems } : {}),
      // S-376: a blank ASA class or age band is still owed, so the copy keeps the note that says so.
      reconcile: [GAS_IMPORTED, ...(get("to_confirm") ? [GAS_UNCONFIRMED] : []), ...(blank.length ? [FINISH + blank.join(", ")] : []), ...(unsure.length ? [UNSURE + unsure.join(", ")] : []), ...(later ? [LATER] : [])],
    };
    const draft: AcgmeCase =
      get("kind") === "pain"
        ? { ...header, kind: "pain", pain: known(painEntries, "pain_entry")[0] ?? "Pain procedure" }
        : {
            ...header,
            kind: "procedure",
            asa: Number(/^[1-6]$/.exec(get("asa"))?.[0] ?? 2) as 1 | 2 | 3 | 4 | 5 | 6,
            emergency: get("emergency") === "E",
            anesthesia: known(anesthesiaTypes, "anesthesia"),
            category: known(procedureCategories, "category")[0],
            lifeThreatening: known(["Trauma", "Non-trauma"] as const, "life_threatening")[0] ?? "None",
            difficultAirway: known(["Anticipated", "Unanticipated"] as const, "difficult_airway")[0] ?? "None",
            airwayTechniques: [],
            vascularAccess: [],
            monitoring: [],
          };
    return {
      draft,
      findings,
      skip: !draft.date && (!here || sameAs) ? "no date" : here,
      ...(sameAs ? { sameAs } : {}),
      ...(here === "in log" ? { logged: { is: label, could: [label] } } : {}),
      line,
    };
  });
  return { columns, rows };
}
