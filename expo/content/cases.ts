import { validCaseDate } from "./acgme/caseDate";
import type { RequirementRow } from "./acgme/pace";
import { rules } from "./acgme/rules";
import { AcgmeCase, asGiven, caseProblems, FINISH, hasDoubt, isDoubt, LIST_NOTE, minimumsCountedBy } from "./acgme/caseModel";
import { type FilingState, isSent } from "./acgme/filingStatus";
import { addsToTotals, joinsWhenFiled, type Start } from "./acgme/startingTotals";
import { type GasCase, givenCases } from "./caseWorkspace";
import { isSample } from "./sample";
import { deidentify, describeFindings, type Finding } from "../utils/deidentify";
/** S-258: what the v1.0.0 app saved that this record has no field for, in v1.0.0's own words. */
export interface V1Fields {
  /** YYYY-MM-DD */
  date?: string;
  anesthesiaType?: string;
  acgmeCategory?: string;
  procedures?: string[];
}
export interface CaseRecord {
  id: string;
  month: string;
  ageMonths: number;
  asa: number;
  emergency: boolean;
  procedure: string;
  techniques: string[];
  credits: string[];
  note: string;
  legacy?: boolean;
  procedureCounts?: Partial<Record<"epidural" | "spinal" | "block", number>>;
  intracerebralOpen?: boolean;
  v1?: V1Fields;
}
/**
 * D-04 / D-42: the case log's requirement rows. The ids are stored in residents' saved cases (credits), so they never
 * change; the minimum for each now comes from the versioned ACGME rule set (content/acgme/rules.v1.json, D-01).
 */
const ruleIdFor = {
  p12: "peds-under-12y",
  p3: "peds-under-3y",
  p3m: "peds-under-3mo",
  vaginal: "vaginal-delivery",
  cesarean: "cesarean",
  cardiac: "cardiac",
  bypass: "cardiac-cpb",
  vascular: "major-vessel",
  thoracic: "intrathoracic-noncardiac",
  brain: "intracerebral",
  epidural: "epidural",
  spinal: "spinal",
  block: "peripheral-nerve-block",
  critical: "life-threatening",
  pain: "pain-initial-evaluation",
} as const;
export type RequirementId = keyof typeof ruleIdFor;
const minimumFor = (id: RequirementId): number => {
  const rule = rules.minimums.find((m) => m.id === ruleIdFor[id]);
  if (!rule) throw Error(`No ACGME minimum for ${id}`);
  return rule.minimum;
};
const row = <T extends RequirementId>(id: T, title: string) =>
  [id, title, minimumFor(id), ruleIdFor[id]] as const;
export const requirements = [
  row("p12", "Children under 12 years"),
  row("p3", "Children under 3 years"),
  row("p3m", "Infants under 3 months"),
  row("vaginal", "Vaginal deliveries"),
  row("cesarean", "Cesarean deliveries"),
  row("cardiac", "Cardiac surgery"),
  row("bypass", "Cardiopulmonary bypass"),
  row("vascular", "Major vascular (excluding access)"),
  row("thoracic", "Noncardiac thoracic"),
  row("brain", "Intracerebral procedures"),
  row("epidural", "Epidural anesthesia"),
  row("spinal", "Spinal anesthesia"),
  row("block", "Peripheral nerve blocks"),
  row("critical", "Life-threatening pathology"),
  row("pain", "Initial pain evaluations"),
] as const;
export const creditOptions = requirements.filter(
  ([id]) => !["p12", "p3", "p3m", "epidural", "spinal", "block"].includes(id),
);
/** S-258: bounds for the v1.0.0 fields; that app wrote only its own short lists (18 procedures). */
const V1_TEXT = 120;
const V1_PROCEDURES = 40;
const isV1Text = (x: unknown): x is string =>
  typeof x === "string" && x.trim().length > 0 && x.length <= V1_TEXT;
const isV1Fields = (v: any): v is V1Fields =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  (v.date === undefined ||
    (typeof v.date === "string" && validCaseDate(v.date))) &&
  (v.anesthesiaType === undefined || isV1Text(v.anesthesiaType)) &&
  (v.acgmeCategory === undefined || isV1Text(v.acgmeCategory)) &&
  (v.procedures === undefined ||
    (Array.isArray(v.procedures) &&
      v.procedures.length <= V1_PROCEDURES &&
      v.procedures.every(isV1Text)));
export function isCases(value: unknown): value is CaseRecord[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((c) => {
    if (!c || typeof c.id !== "string" || !c.id || ids.has(c.id)) return false;
    ids.add(c.id);
    return (
      typeof c.month === "string" &&
      /^\d{4}-(0[1-9]|1[0-2])$/.test(c.month) &&
      Number.isInteger(c.ageMonths) &&
      c.ageMonths >= 0 &&
      c.ageMonths <= 1440 &&
      Number.isInteger(c.asa) &&
      c.asa >= 1 &&
      c.asa <= 6 &&
      typeof c.emergency === "boolean" &&
      typeof c.procedure === "string" &&
      c.procedure.trim().length > 0 &&
      c.procedure.length <= 120 &&
      typeof c.note === "string" &&
      c.note.length <= 1000 &&
      Array.isArray(c.techniques) &&
      c.techniques.every(
        (t: unknown) =>
          typeof t === "string" &&
          ["general", "sedation", "epidural", "spinal", "block"].includes(t),
      ) &&
      (c.legacy === undefined || typeof c.legacy === "boolean") &&
      (c.intracerebralOpen === undefined ||
        typeof c.intracerebralOpen === "boolean") &&
      (c.v1 === undefined || isV1Fields(c.v1)) &&
      (c.procedureCounts === undefined ||
        (c.procedureCounts &&
          typeof c.procedureCounts === "object" &&
          !Array.isArray(c.procedureCounts) &&
          Object.entries(c.procedureCounts).every(
            ([k, n]) =>
              ["epidural", "spinal", "block"].includes(k) &&
              Number.isInteger(n) &&
              (n as number) >= 0 &&
              (n as number) <= 20 &&
              c.techniques.includes(k),
          ))) &&
      Array.isArray(c.credits) &&
      c.credits.every((t: unknown) => creditOptions.some(([id]) => id === t))
    );
  });
}
export function caseCredits(c: CaseRecord): Set<string> {
  const credits = new Set(c.credits);
  // Legacy ages may have been defaulted by the old form; require reconciliation.
  if (!c.legacy) {
    if (c.ageMonths < 144) credits.add("p12");
    if (c.ageMonths < 36) credits.add("p3");
    if (c.ageMonths < 3) credits.add("p3m");
  }
  for (const t of c.techniques)
    if (["epidural", "spinal", "block"].includes(t)) credits.add(t);
  if (credits.has("bypass")) credits.add("cardiac");
  return credits;
}
/**
 * D-88 (GAS2-R12-1 (a), R-2026-12a): a case counts toward the minimums and pace only once it holds everything the
 * ACGME form requires (caseProblems is empty: above all a site and an attending). A copy carried over from the older
 * log (legacyId) keeps counting as its old record did, because that case may already be on ACGME and migrating it must
 * not lower a count.
 * S-343: an ASA class or age band nobody gave is owed too. The case's own notes say so here; the questions open on its
 * page are blanked in the list the caller passes (progressLog). S-518: so is one that may never have been given, and a
 * date that was still to come when the case was added.
 */
export const countsTowardProgress = (c: AcgmeCase): boolean =>
  // U3.7 (S-083): the welcome sample never counts, however complete it is.
  !isSample(c) && (Boolean(c.legacyId) || isFinished(c));
const isFinished = (c: AcgmeCase): boolean => caseProblems(asGiven(c)).length === 0 && !hasDoubt(c);

type Read<T> = { data: T; loaded: boolean; error: string | null };
/**
 * S-470: `sent` marks a case sent to ACGME, which To finish leaves out: "page" when its logged case page can still add
 * what is missing, "row" when nothing in Gas can. Never stored.
 */
type ProgressCase = AcgmeCase & { sent?: "page" | "row" };
/**
 * S-343: the log as Progress counts it: each case with only the answers it was given. A case sent to ACGME asks for
 * nothing more, whatever its page or its notes say: Progress matches ACGME, and To finish leaves it out. A copy of an
 * older record stays as stored (countsTowardProgress). While the pages or the filing record cannot be read, the rows
 * stay as stored too; only what a row's own notes still ask is owed then.
 */
export function progressLog(
  log: readonly AcgmeCase[],
  pages: Read<GasCase[]>,
  filings: Read<Record<string, FilingState>>,
): ProgressCase[] {
  if (![pages, filings].every((s) => s.loaded && !s.error)) return [...log];
  const given = givenCases(log, pages.data);
  const paged = new Set(pages.data.filter((p) => p.loggedAt && !p.filedAt).map((p) => p.draft.caseId));
  return log.map((c, i) =>
    isSent(filings.data[c.caseId])
      ? { ...c, sent: paged.has(c.caseId) ? "page" : "row", reconcile: c.reconcile?.filter((n) => !n.startsWith(FINISH) && !LIST_NOTE.test(n) && !isDoubt(n)) }
      : c.legacyId
        ? c
        : given[i],
  );
}

/**
 * The one place that decides which cases Progress counts: the bars, the header and the intracerebral line all use it.
 * D-88: only a case that could be filed counts, so Progress matches what ACGME shows after filing. D-03: an older record
 * stops counting once its ACGME-shaped copy exists, so nothing counts twice.
 */
export function countedCases(cases: readonly CaseRecord[], acgmeCases: readonly AcgmeCase[]) {
  const migrated = new Set(acgmeCases.map((c) => c.legacyId).filter(Boolean));
  return {
    older: cases.filter((c) => !migrated.has(c.id)),
    counted: acgmeCases.filter(countsTowardProgress),
  };
}

type Counted = ReturnType<typeof countedCases>;
/** The day of an older record: v1.0.0's own while it is in the record's month, else the first of that month, as migrate.ts dates its copy. */
const olderDay = (c: CaseRecord) => (c.v1?.date?.startsWith(c.month) ? c.v1.date : `${c.month}-01`);
/**
 * S-354: the counted cases that ACGME's number, typed by the resident, cannot include. A minimum with such a number is that
 * number plus these; every other minimum counts them all.
 */
const besideTotals = ({ older, counted }: Counted, totals: NonNullable<Start["totals"]>, filings: Start["filings"]): Counted => ({
  older: older.filter((c) => addsToTotals(totals, olderDay(c))),
  counted: counted.filter((c) => addsToTotals(totals, c.date, filings[c.caseId])),
});

/**
 * S-354: the finished cases that a minimum with a starting total will add once Gas files them. A copy from the older log
 * counts before it is finished (countsTowardProgress), but it may be on ACGME already, so it is not named until it is.
 */
export const joiningCases = (acgmeCases: readonly AcgmeCase[], { totals, filings }: Start): AcgmeCase[] =>
  totals
    ? countedCases([], acgmeCases).counted.filter(
        (c) =>
          isFinished(c) &&
          joinsWhenFiled(totals, c.date, filings[c.caseId]) &&
          minimumsCountedBy(c).some((id) => id in totals.counts),
      )
    : [];

/** S-240: the counted intracerebral cases, how many were open, and how many older ones do not say. */
export function intracerebralSplit({ older, counted }: Counted) {
  const old = older.filter((c) => caseCredits(c).has("brain"));
  const own = counted.filter((c) => minimumsCountedBy(c).includes(ruleIdFor.brain));
  const category = (c: AcgmeCase) => (c.kind === "procedure" ? (c.category ?? "") : "");
  return {
    total: old.length + own.length,
    open:
      old.filter((c) => c.intracerebralOpen).length +
      own.filter((c) => category(c).startsWith("Intracerebral, open")).length,
    unclassified:
      old.filter((c) => c.intracerebralOpen === undefined).length +
      // A copy of an older record says endovascular when the record had no value too; its note still asks (migrate.ts).
      own.filter(
        (c) =>
          c.legacyId &&
          category(c) === "Intracerebral, endovascular" &&
          c.reconcile?.some((n) => n.startsWith("Intracerebral:")),
      ).length,
  };
}

/** D-88: the saved cases Progress leaves out until they are finished, and what they owe. The sample is not one. */
export function notCountedYet(acgmeCases: readonly ProgressCase[]) {
  const left = acgmeCases.filter((c) => !isSample(c) && !countsTowardProgress(c));
  // S-470: To finish holds the first ones only; one sent to ACGME is named apart.
  const sent = left.filter((c) => c.sent);
  return { ...owedBy(left.filter((c) => !c.sent)), sent: { ...owedBy(sent), final: sent.every((c) => c.sent === "row") } };
}

function owedBy(cases: readonly AcgmeCase[]) {
  const waiting = cases.map(asGiven);
  const owes = (field: string) =>
    waiting.filter((c) => caseProblems(c).includes(field)).length;
  return {
    count: waiting.length,
    site: owes("Site"),
    attending: owes("Attending"),
    /** Cases that owe something other than a site or an attending (ASA, anesthesia type, date, …), a doubt included. */
    other: waiting.filter(
      (c) => hasDoubt(c) || caseProblems(c).some((p) => p !== "Site" && p !== "Attending"),
    ).length,
  };
}

/** D-88: "2 saved cases don't count yet: they need a site or an attending. …" Empty when every case counts. */
export function notCountedLine(n: ReturnType<typeof notCountedYet>): string {
  return [toFinishLine(n), sentLine(n.sent)].filter(Boolean).join(" ");
}

const owedWords = (n: ReturnType<typeof owedBy>): string =>
  n.other > 0
    ? "details the ACGME form requires"
    : n.site && n.attending
      ? "a site or an attending"
      : n.site
        ? "a site"
        : "an attending";

/** S-470: a case sent to ACGME is not under To finish, so this says why it is left out, and never "yet" (ADR-001). */
function sentLine(n: ReturnType<typeof notCountedYet>["sent"]): string {
  if (!n.count) return "";
  const one = n.count === 1;
  const ends = n.final ? ` and cannot add ${n.other ? "them" : "one"}` : "";
  return `${one ? "1 case sent to ACGME is" : `${n.count} cases sent to ACGME are`} not counted here: Gas lacks ${owedWords(n)} for ${one ? "it" : "them"}${ends}.`;
}

function toFinishLine(n: ReturnType<typeof owedBy>): string {
  if (!n.count) return "";
  const one = n.count === 1;
  const owed = owedWords(n);
  return `${one ? "1 saved case doesn't" : `${n.count} saved cases don't`} count yet: ${one ? "it needs" : "they need"} ${owed}. Finish ${one ? "it" : "them"} under To finish.`;
}

/** S-240, S-556: ACGME's number, if there is one, does not say how many were open. */
function openOf(cases: Counted, fromAcgme = 0) {
  const { open, unclassified } = intracerebralSplit(cases);
  return { open, unclassified: unclassified + fromAcgme };
}

/** How many of these cases count toward one minimum. */
function tally({ older, counted }: Counted) {
  // D-05: cases saved in the ACGME form's shape count through the rule set (minimumsCountedBy).
  const toward = counted.map(minimumsCountedBy);
  return (id: RequirementId, ruleId: string): number =>
    older.reduce(
      (sum, c) =>
        sum +
        (caseCredits(c).has(id)
          ? ["epidural", "spinal", "block"].includes(id)
            ? (c.procedureCounts?.[id as "epidural" | "spinal" | "block"] ?? 1)
            : 1
          : 0),
      0,
    ) + toward.filter((ids) => ids.includes(ruleId)).length;
}

export function deriveRequirements(
  cases: CaseRecord[],
  acgmeCases: AcgmeCase[] = [],
  /** S-497: with the day the pace starts (paceStart), each row also says how many cases came before it. */
  paceFrom?: string,
  /** S-354: each minimum with a starting total counts from it. Left out: Gas's own cases only (the printed summary). */
  { totals, filings }: Start = { totals: null, filings: {} },
): RequirementRow[] {
  const which = countedCases(cases, acgmeCases);
  const count = (w: Counted) => ({
    all: tally(w),
    early: paceFrom
      ? tally({
          older: w.older.filter((c) => c.month < paceFrom.slice(0, 7)),
          counted: w.counted.filter((c) => c.date < paceFrom),
        })
      : undefined,
  });
  const every = count(which);
  const joined = totals ? besideTotals(which, totals, filings) : which;
  const beside = totals ? count(joined) : every;
  return requirements.map(([id, title, minimum, ruleId]) => {
    const start = totals?.counts[ruleId];
    const { all, early } = start === undefined ? every : beside;
    return {
      id,
      ruleId,
      title,
      minimum,
      completed: (start ?? 0) + all(id, ruleId),
      ...(early ? { early: early(id, ruleId) } : {}),
      ...(totals && start !== undefined ? { fromAcgme: { count: start, asOf: totals.asOf } } : {}),
      ...(id === "brain" ? openOf(start === undefined ? which : joined, start) : {}),
    };
  });
}
/** S-258: the v1.0.0 fields of one raw case, always within isV1Fields. */
function v1Fields(c: any): V1Fields {
  const text = (x: unknown) =>
    typeof x === "string" ? x.trim().slice(0, V1_TEXT) : "";
  const day = c.date.slice(0, 10);
  const anesthesiaType = text(c.anesthesiaType);
  const acgmeCategory = text(c.acgmeCategory);
  const procedures = (Array.isArray(c.procedures) ? c.procedures : [])
    .map(text)
    .filter(Boolean)
    .slice(0, V1_PROCEDURES);
  return {
    ...(validCaseDate(day) ? { date: day } : {}),
    ...(anesthesiaType ? { anesthesiaType } : {}),
    ...(acgmeCategory ? { acgmeCategory } : {}),
    ...(procedures.length ? { procedures } : {}),
  };
}
export function migrateCases(raw: string | null): CaseRecord[] {
  if (!raw) return [];
  const old = JSON.parse(raw);
  if (!Array.isArray(old))
    throw new Error("Legacy case log is invalid; original data preserved.");
  return old.map((c) => {
    if (
      !c ||
      typeof c.id !== "string" ||
      !Number.isFinite(c.patientAge) ||
      !Number.isFinite(Date.parse(c.date))
    )
      throw new Error("Legacy case needs manual recovery.");
    return {
      id: c.id,
      month: c.date.slice(0, 7),
      ageMonths: Math.round(c.patientAge * 12),
      asa: c.asaClass,
      emergency: Boolean(c.isEmergency),
      procedure: c.procedureType || "Legacy case",
      techniques: [],
      credits: [],
      note: typeof c.notes === "string" ? c.notes : "",
      legacy: true,
      v1: v1Fields(c),
    };
  });
}
/**
 * S-841: the older log as it goes into a file. v1.0.0 kept a label and a note as typed, and no identifier check ever read
 * them (migrate.ts reads a copy); so the file gets them checked, and `left` says what was replaced. The phone's own stay.
 */
export function olderToShare(cases: readonly CaseRecord[]): { cases: CaseRecord[]; left: string } {
  const found: Finding[] = [];
  // A tag can be longer than the name it stands for; a file with a longer text could not be read back.
  const clean = (text: string, most: number) => {
    const r = deidentify(text);
    found.push(...r.findings);
    return r.findings.length ? r.clean.slice(0, most) : text;
  };
  const checked = cases.map((c) => {
    const { v1 } = c;
    return {
      ...c,
      procedure: clean(c.procedure, 120),
      note: clean(c.note, 1000),
      ...(v1 && {
        v1: {
          ...v1,
          ...(v1.anesthesiaType && { anesthesiaType: clean(v1.anesthesiaType, V1_TEXT) }),
          ...(v1.acgmeCategory && { acgmeCategory: clean(v1.acgmeCategory, V1_TEXT) }),
          ...(v1.procedures && { procedures: v1.procedures.map((p) => clean(p, V1_TEXT)) }),
        },
      }),
    };
  });
  return {
    cases: checked,
    left: found.length ? `Possible patient identifiers in your older log (${describeFindings(found)}) are replaced in the file, not on this phone.` : "",
  };
}

export function mergeCases(
  current: CaseRecord[],
  incoming: unknown,
): CaseRecord[] {
  if (!isCases(incoming)) throw new Error("Backup contains invalid records.");
  const map = new Map(current.map((c) => [c.id, c]));
  for (const c of incoming) {
    const prior = map.get(c.id);
    // S-258: a backup written before `v1` existed is the same record; the copy that has it is kept.
    const same = (a: CaseRecord, b: CaseRecord) =>
      JSON.stringify({ ...a, v1: b.v1 && a.v1 });
    const alike = (a: CaseRecord, b: CaseRecord) => same(a, b) === same(b, a);
    // S-841: a file has the record with its identifiers replaced; it is the same record.
    if (prior && !alike(prior, c) && !alike(olderToShare([prior]).cases[0], olderToShare([c]).cases[0]))
      throw new Error(
        "Conflicting case. Nothing imported; reconcile the records first.",
      );
    // The phone's text stays, whichever of the two is the checked copy; the file adds only a `v1` the phone lacks.
    map.set(c.id, !prior ? c : prior.v1 || !c.v1 ? prior : { ...prior, v1: c.v1 });
  }
  return [...map.values()].sort((a, b) => b.month.localeCompare(a.month));
}
export function casesCsv(cases: CaseRecord[]) {
  const quote = (value: unknown) => {
    const str = String(value);
    return (
      '"' +
      (/^[=+@\-\t\r]/.test(str) ? "'" : "") +
      str.replace(/"/g, '""') +
      '"'
    );
  };
  return [
    [
      "id",
      "month",
      "age_months",
      "asa",
      "emergency",
      "procedure",
      "techniques",
      "credits",
      "note",
      "needs_reconciliation",
      "procedure_counts",
      "intracerebral_open",
    ],
    ...cases.map((c) => [
      c.id,
      c.month,
      c.ageMonths,
      c.asa,
      c.emergency,
      c.procedure,
      c.techniques.join(";"),
      [...caseCredits(c)].join(";"),
      c.note,
      !!c.legacy,
      JSON.stringify(c.procedureCounts ?? {}),
      c.intracerebralOpen ?? "",
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}
