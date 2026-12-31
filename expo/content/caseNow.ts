/**
 * D-55 (owner, 9 Dec 2026): the middle tab opens the case the resident is working now, and the case page carries what
 * the room needs. Pure functions over the stores, no clinical content of their own:
 * - W-17, S-241 which case is "now" (the one last worked in In room; else today's first, else tomorrow's);
 * - W-18 and W-20 logging one case, or every unlogged case through today, into the case log in one tap;
 * - W-19 case notes, de-identified on the device before they are kept (D-07);
 * - W-21 the drugs a case names and the library pages its setups link to (Gas's own pages only).
 */
import { AcgmeCase, inSentence } from "./acgme/caseModel";
import { cleanPrivateFields, staffNames } from "./acgme/quickLog";
import type { Entry } from "./catalog";
import { type FilingState, isSent, mayBeOffered } from "./acgme/filingStatus";
import {
  type GasCase,
  owed as caseOwed,
  deriveStatus,
  onCase,
  rowFromPage,
  withoutCategoryAsk,
} from "./caseWorkspace";
import { searchEntries } from "../services/search";
import { numberInput, typedNumber } from "../utils/calculations";
import { deidentify, Finding } from "../utils/deidentify";
import { cleanText, type Taken } from "./planCheck";
import { gasToolLines } from "./toolLive";
import { isSample } from "./sample";
import { addDays, localDate } from "./serviceDay";
import { isOpen, openNow } from "./todayCases";

/**
 * S-209, S-244: a case whose log row was deleted, or marked "Not my case", is not open (isOpen): it is left out of the current case, the batch and the
 * shift reminder; only its own page's Log case, Restore or Undo brings it back.
 */
const unlogged = (c: GasCase) => !c.loggedAt && !c.filedAt;

/**
 * W-17, S-241: the case the middle tab opens and a page's case buttons write to: the first of the open cases in Today's
 * order (openNow). `others` are the rest, for a one-tap switch.
 */
export function currentCase(
  cases: GasCase[],
  today: string,
): { current?: GasCase; others: GasCase[] } {
  const [current, ...others] = openNow(cases, today);
  return { current, others };
}

/**
 * S-948: the case in the room, or none: the current case, unless it is only tomorrow's. The bar over the tabs names it, and the OR
 * tab is its page, so its card on Today and on Plan opens that tab: one case has one page while it is worked.
 */
export function roomCase(cases: GasCase[], today: string): GasCase | undefined {
  const { current } = currentCase(cases, today);
  return current && current.draft.date <= today ? current : undefined;
}

/**
 * S-241: the resident worked on this case in In room, so it is the current case (openNow). Only an open case dated today
 * or yesterday: preparing tomorrow's case the evening before does not hold it. It takes the mark from the case before,
 * so that one does not come back when this one is logged or removed. The case's date, updatedAt and history stay as they were. The welcome sample is never held: it
 * would stand in front of the resident's first real case.
 */
export function markInRoom(cases: GasCase[], id: string, now: Date): GasCase[] {
  const today = localDate(now);
  const c = cases.find((x) => x.id === id);
  if (!c || !isOpen(c) || isSample(c.draft) || ![today, addDays(today, -1)].includes(c.draft.date)) return cases;
  return cases.map((x) => {
    if (x === c) return { ...x, roomAt: now.toISOString() };
    if (x.roomAt === undefined) return x;
    const { roomAt: _replaced, ...rest } = x;
    return rest;
  });
}

/**
 * S-241: work on a case from outside In room: a write from a drug or tool page, or its log sheet opened. It keeps the
 * current case current past midnight; it never makes another case current.
 */
export const markCurrent = (cases: GasCase[], id: string, now: Date): GasCase[] =>
  currentCase(cases, localDate(now)).current?.id === id ? markInRoom(cases, id, now) : cases;

/**
 * U4.6 fix 9: the case a page's case actions write to. A page opened from a case (caseId) acts on that case only,
 * even when another case is the current one; a case that is gone gives none (never a fallback to another case).
 * Without caseId, the current case (W-17).
 */
export function caseForPage(
  cases: GasCase[],
  today: string,
  caseId?: string,
): GasCase | undefined {
  return caseId
    ? cases.find((x) => x.id === caseId)
    : currentCase(cases, today).current;
}

/**
 * W-17: today's cases already in the case log and not yet filed, so the tab still shows them after "log it". S-418:
 * and tomorrow's case logged today, the evening before.
 */
export function loggedToday(cases: GasCase[], today: string): GasCase[] {
  const tomorrow = addDays(today, 1);
  return cases
    .filter(
      (c) =>
        c.loggedAt &&
        !c.filedAt &&
        (c.draft.date === today ||
          (c.draft.date === tomorrow && localDate(new Date(c.loggedAt)) === today)),
    )
    .sort((a, b) => (b.loggedAt ?? "").localeCompare(a.loggedAt ?? ""));
}

/**
 * W-20: cases dated today or earlier that are not in the case log yet, oldest first. U3.7 (S-083): never the welcome
 * sample, so it is not in "Log all of today's cases" or the end-of-shift "cases to log" (content/shiftReminder.ts).
 */
export function toLogThroughToday(cases: GasCase[], today: string): GasCase[] {
  return cases
    .filter((c) => isOpen(c) && !isSample(c.draft) && c.draft.date <= today)
    .sort(
      (a, b) =>
        a.draft.date.localeCompare(b.draft.date) ||
        a.createdAt.localeCompare(b.createdAt),
    );
}

export function logGroups(cases: GasCase[], today: string) {
  const due = toLogThroughToday(cases, today);
  return {
    today: due.filter((c) => c.draft.date === today),
    earlier: due.filter((c) => c.draft.date < today),
  };
}

/** Only a list read confirms filing. Keep the preparation's status separate from the filing record. */
export function displayStatus(c: GasCase, status?: FilingState["status"]) {
  const own = deriveStatus(c);
  if (!c.loggedAt || !status) return own;
  if (isSent({ status })) return status;
  // S-238, S-351: complete, but held (a backup or a reset) or on ACGME by the resident's word, so not ready to file.
  return own === "ready" && !mayBeOffered({ status }) ? status : own;
}

export interface LogResult {
  cases: GasCase[];
  log: AcgmeCase[];
  /** Cases added to the log by this call (a case already in the log by caseId is marked logged, not added twice). */
  logged: number;
  /** Logged cases that still owe ACGME fields, named in words (Capnolog's "To finish"). */
  owed: { id: string; title: string; owed: string[] }[];
}

/**
 * W-18, W-20: put cases into the case log. The private label and note are de-identified again (D-07, as the board
 * does), the case keeps its draft, and `loggedAt` marks it so it waits in the background for File all ready (W-10).
 * Incomplete cases are logged too, with what they owe, exactly as Save incomplete does on the quick log.
 */
export function logCases(
  cases: GasCase[],
  log: AcgmeCase[],
  ids: string[],
  now: Date,
  sent: (caseId: string) => boolean = () => false,
): LogResult {
  const want = new Set(ids);
  const at = now.toISOString();
  const nextLog = [...log];
  const owed: LogResult["owed"] = [];
  let logged = 0;
  const nextCases = cases.map((c) => {
    // S-209: a case removed from the log is logged again only when its id is named (its page's own Log case).
    if (!want.has(c.id) || !unlogged(c)) return c;
    const draft = { ...c.draft } as AcgmeCase;
    delete draft.reconcile;
    const clean = cleanPrivateFields(draft, staffNames(nextLog, draft)).case;
    const row = nextLog.findIndex((x) => x.caseId === clean.caseId);
    if (row < 0) {
      nextLog.push(clean);
      logged += 1;
      // S-456: left by a refused Log case; the page counts, unless the row is on ACGME by now (D-13).
    } else if (!sent(clean.caseId)) nextLog[row] = rowFromPage(nextLog[row], { ...c, draft: clean });
    // Use the confirmation card's exact rule, including inapplicable questions on older cases.
    const missing = caseOwed({ ...c, draft: clean });
    if (missing.length)
      owed.push({
        id: c.id,
        title: c.draft.procedure ?? "Case",
        owed: missing,
      });
    const { notMine: _, ...own } = withoutCategoryAsk(c); // S-244: logged from its own page, so it is the resident's
    return {
      ...own,
      draft: clean,
      loggedAt: at,
      updatedAt: at,
      history: [
        ...c.history,
        {
          at,
          input: "manual" as const,
          added: missing.length
            ? `logged; still owed: ${inSentence(missing).join(", ")}`
            : "logged", // S-238: without "ready to file": the line stays, and a held case is not ready.
        },
      ],
    };
  });
  return { cases: nextCases, log: nextLog, logged, owed };
}

/** Notes are kept short enough to read on the case page; longer text belongs in the plan. */
export const MAX_NOTES = 2000;

/**
 * S-212: the notes' de-identifier. As deidentify, except that a NAME finding lying wholly inside a line Gas's own tool
 * wrote, byte for byte (gasToolLines), is not a name: it is a tool's title, label or choice ("Adult", "Patient: Female").
 * Every other finding stays, in those lines too (a long decimal read as an ID), and a finding that starts or ends
 * outside such a line (a name across the join with the notes before it) stays. Anything the resident typed is read
 * as before.
 */
function deidentifyNotes(
  text: string,
  keepNames: string[],
  read: [number, number][] = [],
): { clean: string; findings: Finding[] } {
  const r = deidentify(text, keepNames);
  const spans = [...gasToolLines(text), ...read];
  if (!spans.length) return r;
  const findings = r.findings.filter(
    (f) =>
      !(
        f.type === "NAME" &&
        spans.some(([start, end]) => f.start >= start && f.end <= end)
      ),
  );
  if (findings.length === r.findings.length) return r;
  let clean = text;
  for (const f of [...findings].reverse())
    clean = clean.slice(0, f.start) + `[${f.type}]` + clean.slice(f.end);
  return { clean, findings };
}

/** S-773: the lines the resident typed through the plan's fuller check ("John Zebra", "OR 7"); then the whole as above, where a
 * name counts only across the join of a typed line and one of Gas's own. */
function cleanNotes(text: string, keepNames: string[]): { clean: string; removed: Taken[] } {
  const removed: Taken[] = [];
  let [clean, at] = ["", 0];
  const typed: [number, number][] = [];
  for (const [start, end] of [...gasToolLines(text), [text.length, text.length] as const]) {
    const part = text.slice(at, start);
    const words = part.trim();
    if (words) {
      const r = cleanText(words, keepNames);
      removed.push(...r.taken);
      const from = clean.length;
      clean += part.replace(words, () => r.text);
      typed.push([from, clean.length]);
    } else clean += part;
    clean += text.slice(start, end);
    at = end;
  }
  const r = deidentifyNotes(clean, keepNames, typed);
  return { clean: r.clean, removed: [...removed, ...r.findings] };
}

/** W-19: the resident's notes on the case, de-identified on the device before they are kept (D-07). */
export function setCaseNotes(
  c: GasCase,
  text: string,
  keepNames: string[],
  now: Date,
): { case: GasCase; removed: Taken[] } {
  const r = cleanNotes(text.slice(0, MAX_NOTES), keepNames);
  const notes = r.clean.trim();
  return {
    case: {
      ...c,
      notes: notes || undefined,
      updatedAt: now.toISOString(),
    },
    removed: r.removed,
  };
}

/**
 * S-054 (owner, run 137: "add a drug dose to the notes"): the drug page's dose text, word for word, as one line in the
 * case notes, named so it reads as copied from Gas. No clinical text is written here; the line is the page's own.
 */
export function doseNoteLine(drug: { name: string; dose: string }): string {
  return `${drug.name} (Gas drug page): ${drug.dose}`;
}

export function doseOnNotes(
  c: GasCase,
  drug: { name: string; dose: string },
): boolean {
  return lineOnNotes(c, doseNoteLine(drug));
}

/** The dose line through addLineToNotes: once only, never past MAX_NOTES, never changing the notes already there. */
export function addDoseToNotes(
  c: GasCase,
  drug: { name: string; dose: string },
  now: Date,
  keepNames: string[] = [],
): { case: GasCase; added: boolean; reason?: AddLineReason } {
  return addLineToNotes(c, doseNoteLine(drug), now, keepNames);
}

export function lineOnNotes(c: GasCase, line: string): boolean {
  return (c.notes ?? "").includes(line);
}

/**
 * Why a line did not go into the notes. "altered": the de-identifier would have changed the stored text (a name the
 * resident kept that is not in keepNames, a long decimal read as an ID number, a finding across the join), so nothing
 * was written. "missing": the named case is gone.
 */
export type AddLineReason = "already" | "full" | "missing" | "altered";

/**
 * One line onto the case notes, once only, never past MAX_NOTES. The joined text goes through the same de-identifier
 * as typed notes once had (deidentifyNotes, with keepNames as the notes field passes its staff names); it is kept only if the
 * stored notes are exactly the old notes, a newline and the line, byte for byte. Otherwise the case is returned as it
 * was ("altered"): adding a line never rewrites what the resident already kept (S-193).
 */
export function addLineToNotes(
  c: GasCase,
  line: string,
  now: Date,
  keepNames: string[] = [],
): { case: GasCase; added: boolean; reason?: AddLineReason } {
  if (lineOnNotes(c, line)) return { case: c, added: false, reason: "already" };
  const next = c.notes ? `${c.notes}\n${line}` : line;
  if (next.length > MAX_NOTES) return { case: c, added: false, reason: "full" };
  // The shorter check: a room that an older Gas left in the notes is no reason to refuse Gas's own line.
  if (deidentifyNotes(next, keepNames).clean.trim() !== next) return { case: c, added: false, reason: "altered" };
  return { case: { ...c, notes: next, updatedAt: now.toISOString() }, added: true };
}

/**
 * U4.6 review: whether the de-identifier keeps this line as it is on its own. A result with a long decimal
 * ("0.0266667 mcg/kg/min") reads to it as an ID number; the result button is not offered for such a line.
 */
export const lineKeptAsIs = (line: string): boolean =>
  deidentifyNotes(line, []).clean === line;

/**
 * U4.6 (S-090): one line onto one named case's notes (a calculator opened from that case), through addLineToNotes and
 * its byte-for-byte rule; every other case is returned as it was. A case that is gone changes nothing ("missing").
 */
export function addLineToCase(
  all: GasCase[],
  caseId: string,
  line: string,
  now: Date,
  keepNames: string[] = [],
): { cases: GasCase[]; added: boolean; reason?: AddLineReason } {
  let out: { added: boolean; reason?: AddLineReason } = {
    added: false,
    reason: "missing",
  };
  const cases = all.map((x) => {
    if (x.id !== caseId) return x;
    const r = addLineToNotes(x, line, now, keepNames);
    out = r.reason ? { added: r.added, reason: r.reason } : { added: r.added };
    return r.case;
  });
  return { cases, ...out };
}

/**
 * S-054 (owner, run 137: "add ... a lab reading"): the values the resident typed on the ABG worksheet, as typed, in
 * one line. Only the sample's own values: the worksheet's reference inputs (reference albumin, gap, bicarbonate) and
 * its arithmetic stay on the page, so the line carries no interpretation (D-05). Labels are the worksheet's quantities.
 */
export const ABG_NOTE_FIELDS: readonly (readonly [
  id: string,
  label: string,
  unit: string,
  min: number,
  max: number,
])[] = [
  // The worksheet's own input limits (utils/acidBase.ts read(id, min, max)); tests/abg-to-notes.test.ts keeps them equal.
  ["ph", "pH", "", 6.5, 8],
  ["paco2", "PaCO₂", " mmHg", 5, 200],
  ["hco3", "HCO₃", " mmol/L", 1, 80],
  ["pao2", "PaO₂", " mmHg", 1, 700],
  ["fio2", "FiO₂", "%", 21, 100],
  ["sodium", "Na", " mmol/L", 80, 200],
  ["chloride", "Cl", " mmol/L", 40, 160],
  ["serumCO2", "serum CO₂", " mmol/L", 1, 80],
  ["albumin", "albumin", " g/dL", 0.1, 7],
];

/**
 * null until at least one value is one the worksheet accepts (a plain number, decimal point, inside its limits).
 * Anything else typed (a letter, a sign, a decimal comma, FiO₂ as a fraction such as 0.5, a slipped decimal such as pH 74) is left off the line, as the worksheet
 * itself would refuse it; a value is never corrected, only copied or left off.
 */
export function abgNoteLine(values: Record<string, string>): string | null {
  const parts = ABG_NOTE_FIELDS.flatMap(([id, label, unit, min, max]) => {
    const v = (values[id] ?? "").trim();
    try {
      // The worksheet's own reader: the same format and limits it accepts before it computes anything.
      numberInput(v, id, min, max);
    } catch {
      return [];
    }
    return [`${label} ${typedNumber(v)}${unit}`];
  });
  return parts.length
    ? `ABG values (Gas worksheet): ${parts.join(", ")}`
    : null;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Drug names to look for: the title without its parenthesis, and brand or short names of four letters or more. */
function drugNames(e: Entry): string[] {
  const title = e.title.replace(/\s*\(.*\)\s*/g, " ").trim();
  return [title, ...e.aliases].filter((n) => n.length >= 4);
}

/**
 * W-21: the drugs this case's checklist, plan and notes name, matched as whole words against Gas's drug pages, in the
 * order they first appear. A drug with both a 2.0 card and a v1 monograph shows once (the first in the catalog).
 */
export function caseDrugs(c: GasCase, entries: Entry[], limit = 12): Entry[] {
  const text = [
    ...c.checklist.map((i) => i.text),
    c.planText ?? "",
    c.notes ?? "",
  ].join("\n");
  const found: { at: number; e: Entry; key: string }[] = [];
  const seen = new Set<string>();
  for (const e of entries) {
    if (e.kind !== "drug") continue;
    let at = -1;
    for (const n of drugNames(e)) {
      const m = new RegExp(`\\b${escape(n)}\\b`, "i").exec(text);
      if (m && (at < 0 || m.index < at)) at = m.index;
    }
    const key = e.title
      .replace(/\s*\(.*\)\s*/g, "")
      .trim()
      .toLowerCase();
    if (at >= 0 && !seen.has(key)) {
      seen.add(key);
      found.push({ at, e, key });
    }
  }
  return found
    .sort((a, b) => a.at - b.at)
    .slice(0, limit)
    .map((f) => f.e);
}

/**
 * W-21: pages the case's setups link to (blocks, tools, scores, physiology, other setups), in the setups' own order,
 * without drugs (caseDrugs lists those) and without the setups themselves.
 */
export function caseReading(
  c: GasCase,
  entries: Entry[],
  related: (setupId: string) => string[],
  limit = 10,
): Entry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const out: Entry[] = [];
  for (const s of c.setupIds)
    for (const id of related(s)) {
      const e = byId.get(id);
      if (
        e &&
        e.kind !== "drug" &&
        !c.setupIds.includes(id) &&
        !out.includes(e)
      )
        out.push(e);
    }
  return out.slice(0, limit);
}

/** Results shown at once in the case page's Library search: enough to choose from, few enough to stay on one screen. */
export const LIBRARY_PICKS = 6;

/**
 * S-054 (owner, run 137: add to the case "from the case page"): the Library search inside the case, so a page or a
 * calculator goes on the case without leaving it. The same ranking as the Library tab; nothing below two letters, so
 * the list does not flood on the first keystroke. Each pick says whether it is already on this case.
 */
export function libraryPicks(
  c: GasCase,
  query: string,
  entries: Entry[],
): { entry: Entry; on: boolean }[] {
  if (query.trim().length < 2) return [];
  return searchEntries(entries, query)
    .slice(0, LIBRARY_PICKS)
    .map((entry) => ({ entry, on: onCase(c, entry.id) }));
}
