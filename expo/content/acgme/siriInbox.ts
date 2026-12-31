/**
 * B-29k (D-39): the Siri inbox. A spoken case description arrives from the native Siri intent (B-29c/B-29d) as a raw
 * entry; Gas turns it into an inbox item at once (de-identify, then parse: parseCaseText.ts) and keeps only the item.
 * The raw text is never stored by Gas (ops/design/SIRI.md §3). The review queue (B-29l) turns an item into a case
 * when the resident taps Yes, which is that case's Submit in Gas (D-13).
 */
import { describeFindings } from "../../utils/deidentify";
import {
  AgeBand,
  AnesthesiaType,
  caseProblems,
  ProcedureCase,
  ProcedureCategory,
  uniqueCaseId,
} from "./caseModel";
import { addCompactAge } from "./compactAge";
import { cleanKept } from "./maskNames";
import { parseCaseText, ParsedCase, ParsedFields } from "./parseCaseText";
import { Context } from "./quickLog";

/** What the native intent hands over. `capturedOn` is the phone's local date, YYYY-MM-DD. */
export type SpokenEntry = {
  id: string;
  text: string;
  capturedAt: string;
  capturedOn: string;
};

/** What Gas keeps: de-identified text and parsed fields only. */
export type InboxItem = {
  id: string;
  capturedAt: string;
  capturedOn: string;
  clean: string;
  /** "1 name, 1 record or ID number" style note of what was removed; empty when nothing was. */
  removed: string;
  fields: ParsedFields;
  evidence: ParsedCase["evidence"];
  missing: ParsedCase["missing"];
  /** S-097: given by a restore, so the case it becomes is held until the resident checks ACGME (S-238). */
  caseId?: string;
};

/**
 * L-24 (P-07): how long a raw spoken entry may wait in the App Group container before it is deleted unread. The native
 * intent (B-29c) deletes older entries each time it writes; Gas drops any it still finds when it takes them, so raw
 * text never waits longer than this whether or not Gas is opened.
 */
export const SPOKEN_ENTRY_MAX_DAYS = 7;

/** Whether a raw entry is past the limit (or has no readable time, which is treated as expired). */
export function spokenEntryExpired(e: SpokenEntry, now: Date): boolean {
  const t = Date.parse(e.capturedAt);
  if (!Number.isFinite(t)) return true;
  return now.getTime() - t > SPOKEN_ENTRY_MAX_DAYS * 24 * 60 * 60 * 1000;
}

/** The private note on the case: the de-identified description, cut to a readable length. */
export const NOTE_LIMIT = 280;

/** New inbox items from raw entries; empty texts and entries already in the inbox are skipped. */
export function toInboxItems(
  entries: SpokenEntry[],
  existingIds: Set<string>,
  keepNames: string[] = [],
): InboxItem[] {
  const seen = new Set(existingIds);
  const items: InboxItem[] = [];
  for (const e of entries) {
    if (seen.has(e.id) || !e.text.trim()) continue;
    seen.add(e.id);
    const { clean, findings } = cleanKept(e.text, keepNames);
    // The words as spoken tell whose each age is; they are not kept.
    const p = parseCaseText(clean, keepNames, e.text);
    addCompactAge(p, e.text);
    items.push({
      id: e.id,
      capturedAt: e.capturedAt,
      capturedOn: e.capturedOn,
      clean: clean.trim(),
      removed: findings.length ? describeFindings(findings) : "",
      fields: p.fields,
      evidence: p.evidence,
      missing: p.missing,
    });
  }
  return items;
}

/** The resident's answers for fields the description did not give (asked on the review card). */
export type InboxAnswers = {
  anesthesia?: AnesthesiaType[];
  ageBand?: AgeBand;
  asa?: ProcedureCase["asa"];
  /** null clears a category the parser found ("No listed category"). */
  category?: ProcedureCategory | null;
  emergency?: boolean;
};

/**
 * The case an item becomes when the resident taps Yes, or what still stops it. Year, site and attending come from the
 * resident's usual defaults (quickLog.defaultsFrom), exactly as for two-tap entry; the date is the day it was spoken.
 */
export function caseFromInboxItem(
  item: InboxItem,
  ctx: Context,
  answers: InboxAnswers,
  takenIds: Set<string>,
): { case: ProcedureCase } | { problems: string[] } {
  const anesthesia = answers.anesthesia ?? item.fields.anesthesia;
  const ageBand = answers.ageBand ?? item.fields.ageBand;
  const asa = answers.asa ?? item.fields.asa;
  const problems: string[] = [];
  if (!anesthesia?.length) problems.push("Anesthesia type");
  if (!ageBand) problems.push("Patient age band");
  if (!asa) problems.push("ASA class");
  if (problems.length) return { problems };
  const c: ProcedureCase = {
    kind: "procedure",
    caseId: item.caseId && !takenIds.has(item.caseId) ? item.caseId : uniqueCaseId(takenIds),
    date: item.capturedOn,
    yearInProgram: ctx.yearInProgram,
    site: ctx.site,
    attending: ctx.attending,
    ageBand: ageBand!,
    asa: asa!,
    emergency: answers.emergency ?? item.fields.emergency ?? false,
    anesthesia: anesthesia!,
    category:
      answers.category === null
        ? undefined
        : (answers.category ?? item.fields.category),
    lifeThreatening: "None",
    difficultAirway: item.fields.difficultAirway ?? "None",
    airwayTechniques: item.fields.airwayTechniques ?? [],
    vascularAccess: item.fields.vascularAccess ?? [],
    monitoring: item.fields.monitoring ?? [],
    note: item.clean.slice(0, NOTE_LIMIT),
  };
  if (c.category === undefined) delete c.category;
  const left = caseProblems(c);
  return left.length ? { problems: left } : { case: c };
}

const isStringArray = (v: unknown) =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

export function isInbox(value: unknown): value is InboxItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (i) =>
        i &&
        typeof i.id === "string" &&
        typeof i.capturedAt === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(i.capturedOn) &&
        typeof i.clean === "string" &&
        typeof i.removed === "string" &&
        (i.caseId === undefined || typeof i.caseId === "string") &&
        i.fields &&
        typeof i.fields === "object" &&
        i.evidence &&
        typeof i.evidence === "object" &&
        isStringArray(i.missing),
    )
  );
}
