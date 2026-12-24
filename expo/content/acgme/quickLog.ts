import type { IdentifierType } from "../../utils/deidentify";
import { cleanKept } from "./maskNames";
/**
 * D-05 two-tap entry, D-07 starter templates, D-08 "same as last case". Pure logic; the screen is
 * features/QuickLog.tsx. Tap 1 picks a source (last case or template) and builds a draft; tap 2 saves it after the
 * confirm card. Templates hold ACGME form values only (categories, techniques, age band), never clinical advice; every
 * value is shown on the confirm card and can be changed before saving. A starter never gives an ASA class or an age
 * band: the card asks for them (S-436).
 */
import {
  AcgmeCase,
  FINISH,
  ageBands,
  asGiven,
  anesthesiaTypes,
  caseProblems,
  caseTags,
  complications,
  inSentence,
  newCaseId,
  notedFields,
  uniqueCaseId,
  UNSURE,
  withoutAnswers,
  procedureCategories,
  ProcedureCase,
  PainCase,
} from "./caseModel";
import { mayReuse } from "./listCells";
import { acgmeWord, isReplaced, type Pair } from "./spelling";
import { isSample, withoutSamples } from "../sample";
import { yearOn } from "./graduation";
import type { Residency } from "./pace";

type ProcedureBody = Omit<
  ProcedureCase,
  "caseId" | "date" | "yearInProgram" | "site" | "attending"
>;
type PainBody = Omit<
  PainCase,
  "caseId" | "date" | "yearInProgram" | "site" | "attending"
>;
export type Template = {
  id: string;
  title: string;
  detail: string;
  body: ProcedureBody | PainBody;
};

/**
 * S-436 (D-121): what a starter leaves to the resident. ACGME gets both, and nobody chose them, so every case from a
 * starter is asked for them; the values beside this note only satisfy the store's validator (asGiven drops them).
 */
const ASKED = { reconcile: [`${FINISH}ASA class, Patient age band`] };

const procedure = (b: Partial<ProcedureBody>): ProcedureBody => ({
  kind: "procedure",
  ageBand: "12 to <65 years",
  asa: 2,
  emergency: false,
  anesthesia: ["General"],
  lifeThreatening: "None",
  difficultAirway: "None",
  airwayTechniques: [],
  vascularAccess: [],
  monitoring: [],
  ...ASKED,
  ...b,
});

/** Starter templates (D-07 note): OB epidural, cesarean, peds, cardiac CPB, regional, GI, plus a pain evaluation. */
export const starterTemplates: Template[] = [
  {
    id: "labor-epidural",
    title: "Labor epidural",
    detail: "Vaginal delivery · epidural",
    body: procedure({ category: "Vaginal delivery", anesthesia: ["Epidural"] }),
  },
  {
    id: "cesarean-spinal",
    title: "Cesarean, spinal",
    detail: "Cesarean section · spinal",
    body: procedure({ category: "Cesarean section", anesthesia: ["Spinal"] }),
  },
  {
    id: "peds-ga",
    title: "Pediatric GA",
    detail: "Child · general",
    // The private label says it was a child until the age is answered (the under-12 minimums depend on it).
    body: procedure({ procedure: "Pediatric GA" }),
  },
  {
    id: "cardiac-cpb",
    title: "Cardiac on bypass",
    detail: "Cardiac with CPB · general",
    body: procedure({ category: "Cardiac with CPB" }),
  },
  {
    id: "ga-block",
    title: "GA + nerve block",
    detail: "General · single-shot block",
    body: procedure({
      anesthesia: ["General", "Peripheral nerve block, single shot"],
    }),
  },
  {
    id: "gi-mac",
    title: "GI endoscopy, MAC",
    detail: "MAC / sedation",
    body: procedure({ anesthesia: ["MAC / sedation"] }),
  },
  {
    id: "pain-new",
    title: "Pain clinic, new patient",
    detail: "Pain · new patient evaluation",
    body: {
      kind: "pain",
      ageBand: "12 to <65 years",
      pain: "New patient evaluation",
      reconcile: [`${FINISH}Patient age band`],
    },
  },
];

export type Context = {
  today: string;
  yearInProgram: 1 | 2 | 3 | 4;
  site: string;
  attending: string;
};

/**
 * Defaults for a new draft: the most recent case's year, site and attending (D-11 learned defaults start here). S-010
 * (W-12 rescoped): before the first case, the site typed at onboarding (Preferences homeSite) fills the site. S-239:
 * with a residency start (the first-run sheet's CA-year chip or the Log tab's residency form), the year in program is
 * the one `today` falls in, not the last case's; LogNotices compares with the same expectedYear.
 */
export function defaultsFrom(
  cases: AcgmeCase[],
  today: string,
  homeSite = "",
  /** K-35: the calendar's site for the day, already matched to a logged site (content/scheduleFeeds.ts daySite). */
  daySite = "",
  /** U3.7 (S-083): the usual attending typed at onboarding (Preferences homeAttending), until a case has one. */
  homeAttending = "",
  /** U3.7 (S-083): the residency the resident set (Preferences residencyStart and residencyYears), if any. */
  residency?: Residency,
): Context {
  // U3.7: mostRecent skips the welcome sample, so its synthetic site and attending never prefill a real case.
  const last = mostRecent(cases);
  // S-382: a case logged with its site or attending still blank never hides the last one that had it.
  const lastNamed = (key: "site" | "attending") => mostRecent(cases.filter((c) => c[key].trim() && mayReuse(key, c[key].trim())))?.[key];
  return {
    today,
    yearInProgram: yearOn(residency, today) ?? last?.yearInProgram ?? 1,
    site: daySite || lastNamed("site") || homeSite,
    attending: lastNamed("attending") || homeAttending,
  };
}

/**
 * Y-11c: the case a "repeat" request copies: "last" is the most recent case, any other value a case ID from the
 * history (a swipe or the Repeat button on a row). Unknown IDs copy nothing, and neither does the welcome sample.
 */
export function repeatSource(repeat: string | undefined, cases: AcgmeCase[]): AcgmeCase | undefined {
  if (!repeat) return undefined;
  // U3.7 (S-083): never the welcome sample; a copy of it would carry its synthetic site and attending into a real case.
  return repeat === "last"
    ? mostRecent(cases)
    : cases.find((c) => c.caseId === repeat && !isSample(c));
}

/**
 * S-312: the one order for "newest first": by case date, then by when it was logged (cases are stored in save order).
 * A new list; the stored one is not changed.
 */
export const newestFirst = (cases: readonly AcgmeCase[]): AcgmeCase[] =>
  [...cases].reverse().sort((a, b) => b.date.localeCompare(a.date));

/**
 * The latest case by date; on the same date, the one saved later (cases are stored in save order). U3.7 (S-083): the
 * welcome sample is never "the last case" (no defaults, no Repeat last from it).
 */
export function mostRecent(cases: AcgmeCase[]): AcgmeCase | undefined {
  let best: AcgmeCase | undefined;
  for (const c of cases)
    if (!isSample(c) && (!best || c.date >= best.date)) best = c;
  return best;
}

/**
 * Y-04a: the template shortcuts Today shows once a case is logged, so a routine case is 2 taps from Today (shortcut,
 * then Save case) as IA §4 budgets. The resident's own templates come first, newest first, then the starters with
 * today's rotation's first, as the quick log orders them; at most `max`, no id twice.
 */
export function todayTemplates(
  own: Template[],
  starters: Template[],
  rotationFirst: string[],
  max = 3,
): Template[] {
  const ordered = [
    ...[...own].reverse(),
    ...starters.filter((t) => rotationFirst.includes(t.id)),
    ...starters.filter((t) => !rotationFirst.includes(t.id)),
  ];
  const seen = new Set<string>();
  return ordered.filter((t) => !seen.has(t.id) && seen.add(t.id)).slice(0, max);
}

/** Y-04a: the template a shortcut names, among the resident's own and the starters. */
export const templateById = (own: Template[], id: string | undefined) =>
  id
    ? (own.find((t) => t.id === id) ??
      starterTemplates.find((t) => t.id === id))
    : undefined;

/** Tap 1: a draft from a template. */
export function draftFromTemplate(
  t: Template,
  ctx: Context,
  random?: () => number,
): AcgmeCase {
  // S-376, S-436: a starter, and a template kept from a case that owed its ASA class or age band, leave them to answer.
  const draft = asGiven({
    ...structuredCopy(t.body),
    caseId: newCaseId(random),
    date: ctx.today,
    yearInProgram: ctx.yearInProgram,
    site: ctx.site,
    attending: ctx.attending,
  } as AcgmeCase);
  delete draft.reconcile;
  return draft;
}

/** S-376: what a copy may start from: neither an answer still owed nor one noted as maybe never given (S-377). */
export const copyable = (c: AcgmeCase) => withoutAnswers(asGiven(c), notedFields(c.reconcile, UNSURE));

/** Tap 1: "same as last case" (D-08): everything copied except a new case ID and today's date. */
export function draftFromCase(
  c: AcgmeCase,
  today: string,
  random?: () => number,
): AcgmeCase {
  // The private note, the link to an older record and any unconfirmed items are never copied (D-08), nor is an ASA class
  // or age band nobody gave (S-376): the copy owes it, so it cannot be saved as complete.
  const copy = structuredCopy(copyable(c));
  delete copy.note;
  delete copy.legacyId;
  delete copy.reconcile;
  delete copy.respelled;
  delete copy.tags;
  delete copy.complications;
  delete copy.sample;
  // S-239: a year chosen by hand belongs to its own case.
  delete copy.yearByHand;
  return { ...copy, caseId: newCaseId(random), date: today };
}

/** Tap 2 is allowed only when nothing is missing. */
export const canSave = (draft: AcgmeCase) => caseProblems(draft).length === 0;

function structuredCopy<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Validator for the stored list (services/data.ts). Rejects anything not shaped like an AcgmeCase. */
export function isAcgmeCases(value: unknown): value is AcgmeCase[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((c) => {
    if (
      !c ||
      typeof c !== "object" ||
      typeof c.caseId !== "string" ||
      ids.has(c.caseId)
    )
      return false;
    ids.add(c.caseId);
    const header =
      typeof c.date === "string" &&
      [1, 2, 3, 4].includes(c.yearInProgram) &&
      (c.yearByHand === undefined || [1, 2, 3, 4].includes(c.yearByHand)) &&
      (ageBands as readonly string[]).includes(c.ageBand) &&
      typeof c.site === "string" &&
      typeof c.attending === "string";
    const optional =
      (c.procedure === undefined ||
        (typeof c.procedure === "string" && c.procedure.length <= 120)) &&
      (c.note === undefined ||
        (typeof c.note === "string" && c.note.length <= 1000)) &&
      (c.legacyId === undefined || typeof c.legacyId === "string") &&
      (c.tags === undefined ||
        (Array.isArray(c.tags) &&
          c.tags.every((x: string) =>
            (caseTags as readonly string[]).includes(x),
          ))) &&
      (c.complications === undefined ||
        (Array.isArray(c.complications) &&
          c.complications.every((x: string) =>
            (complications as readonly string[]).includes(x),
          ))) &&
      (c.reconcile === undefined ||
        (Array.isArray(c.reconcile) &&
          c.reconcile.every((x: unknown) => typeof x === "string"))) &&
      (c.respelled === undefined || isReplaced(c.respelled)) &&
      // U3.7 (S-083): the welcome sample's flag, only ever true.
      (c.sample === undefined || c.sample === true);
    if (!header || !optional) return false;
    if (c.kind === "pain")
      return [
        "New patient evaluation",
        "Post-operative evaluation",
        "Pain procedure",
      ].includes(c.pain);
    return (
      c.kind === "procedure" &&
      [1, 2, 3, 4, 5, 6].includes(c.asa) &&
      typeof c.emergency === "boolean" &&
      Array.isArray(c.anesthesia) &&
      c.anesthesia.every((a: string) =>
        (anesthesiaTypes as readonly string[]).includes(a),
      ) &&
      (c.category === undefined ||
        (procedureCategories as readonly string[]).includes(c.category)) &&
      ["None", "Trauma", "Non-trauma"].includes(c.lifeThreatening) &&
      ["None", "Anticipated", "Unanticipated"].includes(c.difficultAirway) &&
      ["airwayTechniques", "vascularAccess", "monitoring"].every((k) =>
        Array.isArray(c[k]),
      )
    );
  });
}

/**
 * D-07: the resident's own template, made from a saved case. Header fields (ID, date, year, site, attending), the
 * private note and migration flags are dropped; the form values and the private procedure label are kept.
 */
export function templateFromCase(saved: AcgmeCase): Template {
  const c = copyable(saved);
  const body = structuredCopy(c) as Partial<AcgmeCase> &
    Record<string, unknown>;
  for (const k of [
    "caseId",
    "date",
    "yearInProgram",
    "yearByHand",
    "site",
    "attending",
    "note",
    "legacyId",
    "reconcile",
    "respelled",
    "tags",
    "complications",
    "sample",
  ])
    delete body[k];
  // S-376: an ASA class or age band the case still owes is owed by the template too, never kept as its value.
  const open = caseProblems(c).filter((p) => p === "ASA class" || p === "Patient age band");
  if (open.length) Object.assign(body, placeholders(c), { reconcile: [FINISH + open.join(", ")] });
  const what =
    c.kind === "pain"
      ? c.pain
      : [c.category, c.anesthesia.join(" + ")].filter(Boolean).join(" · ");
  return {
    id: `own-${c.caseId}`,
    title: (c.procedure || what).slice(0, 40),
    detail: [what, c.ageBand].filter(Boolean).join(" · "),
    body: body as Template["body"],
  };
}

/** Validator for the stored list of the resident's templates. */
export function isTemplates(value: unknown): value is Template[] {
  if (!Array.isArray(value)) return false;
  const ids = new Set<string>();
  return value.every((t) => {
    if (
      !t ||
      typeof t.id !== "string" ||
      ids.has(t.id) ||
      typeof t.title !== "string" ||
      typeof t.detail !== "string"
    )
      return false;
    ids.add(t.id);
    const asCase = {
      ...t.body,
      caseId: "G-22222",
      date: "2000-01-01",
      yearInProgram: 1,
      site: "",
      attending: "",
    };
    return isAcgmeCases([asCase]);
  });
}

/**
 * D-06: save a case that is not finished yet. It is stored with what is missing in `reconcile`, appears under
 * "To confirm", and neither counts toward Progress (S-343) nor can be filed until the confirm card saves it complete.
 */
export function asUnfinished(draft: AcgmeCase): AcgmeCase {
  const missing = caseProblems(draft);
  const others = (draft.reconcile ?? []).filter((n) => !n.startsWith(FINISH));
  if (missing.length)
    return { ...draft, ...placeholders(draft), reconcile: [...others, FINISH + missing.join(", ")] } as AcgmeCase;
  return others.length === (draft.reconcile ?? []).length ? draft : { ...draft, reconcile: others.length ? others : undefined };
}

/** S-376: what the store's validator needs in place of an answer the case owes (asGiven leaves it empty again). */
export const placeholders = (c: AcgmeCase) => ({
  ...(c.kind === "procedure" && !c.asa ? { asa: 2 as const } : {}),
  ...(c.ageBand ? {} : { ageBand: "12 to <65 years" as const }),
});

/**
 * D-12: the private label and note never keep an identifier (ADR-002 §4, D-07). Each is run through the on-device
 * de-identifier before the case is stored; staff names the resident uses (attendings) are kept.
 */
export function cleanPrivateFields(
  c: AcgmeCase,
  keepNames: string[] = [],
): { case: AcgmeCase; findings: { type: IdentifierType }[] } {
  const findings: { type: IdentifierType }[] = [];
  const out = { ...c } as AcgmeCase;
  for (const key of ["procedure", "note"] as const) {
    const value = c[key];
    if (!value) continue;
    const r = cleanKept(value, keepNames);
    findings.push(...r.findings);
    out[key] = r.clean;
  }
  return { case: out, findings };
}

/** Staff names to keep: every attending the resident has logged (never the sample's, U3.7), plus the one on the draft. */
export const staffNames = (cases: AcgmeCase[], draft?: AcgmeCase) => [
  ...new Set(
    [...withoutSamples(cases).map((c) => c.attending), draft?.attending ?? ""]
      .map((n) => n.trim())
      .filter((n) => n && mayReuse("attending", n)),
  ),
];

/**
 * D-09: sites and attendings the resident has already used, most recent first, so the confirm card offers them as
 * one-tap choices with the exact spelling the ACGME form expects (no retyping, no near-duplicates).
 */
export function knownValues(
  cases: AcgmeCase[],
  key: "site" | "attending",
  pairs: readonly Pair[] = [],
  limit = 8,
): string[] {
  const seen = new Map<string, string>();
  // U3.7 (S-083): the welcome sample's synthetic site and attending are never offered as choices.
  for (const c of newestFirst(withoutSamples(cases))) {
    // S-359: a name paired with ACGME's is offered once, in ACGME's spelling.
    const value = acgmeWord(pairs, key, c[key]).trim();
    const k = value.toLowerCase();
    if (value && !seen.has(k)) seen.set(k, value);
  }
  return [...seen.values()].slice(0, limit);
}

/** S-359: the staff names a pasted OR board may print: those logged, and the old name of each pair. Never a picker's list. */
export const boardStaff = (cases: AcgmeCase[], pairs: readonly Pair[]) => [
  ...new Set([
    ...knownValues(cases, "attending", [], 50),
    ...pairs.filter((p) => p.field === "attending").map((p) => p.gas.trim()),
  ].filter((n) => mayReuse("attending", n))),
];

/**
 * W-09: press and hold "Repeat last" on Today logs a copy of the last case dated today at once (D-08: everything but
 * the case ID, the date and the private fields). Only when the copy is complete; otherwise the caller opens the
 * confirm card instead. The resident can undo it from the notice that follows.
 */
export function quickRepeat(
  cases: AcgmeCase[],
  today: string,
  random?: () => number,
): AcgmeCase | undefined {
  const last = mostRecent(cases);
  if (!last) return undefined;
  const copy = draftFromCase(last, today, random);
  copy.caseId = uniqueCaseId(new Set(cases.map((c) => c.caseId)), random);
  return canSave(copy) ? copy : undefined;
}

const REQUIRED: Record<AcgmeCase["kind"], number> = { procedure: 7, pain: 5 };

/** W-09: the confirm card's footer, Capnolog-style: "6 of 7 required fields set · attending still blank". */
export function requiredStatus(draft: AcgmeCase): string {
  const total = REQUIRED[draft.kind];
  const owed = caseProblems(draft).filter((p) => !p.startsWith("Case ID"));
  if (!owed.length) return `All ${total} required fields set`;
  return `${total - owed.length} of ${total} required fields set · ${inSentence(owed).join(", ")} still blank`;
}

/** Run inside the log writer queue. An unchanged row keeps its object identity
 * across unrelated appends. A replacement, restore or delete invalidates an
 * open confirmation, even if the label was reused. S-522: Gas's own note of
 * replaced words (services/respelled.ts) can change meanwhile, for the filing
 * screen writes it as it closes. That is no edit of the case, and the newer
 * note stays. */
export function confirmDraft(
  rows: AcgmeCase[],
  original: AcgmeCase,
  edited: AcgmeCase,
): AcgmeCase[] {
  const details = (c: AcgmeCase) => JSON.stringify({ ...c, respelled: undefined });
  const noted = (c: AcgmeCase) =>
    c.caseId === original.caseId && c.respelled !== original.respelled && details(c) === details(original);
  const row = rows.includes(original) ? original : rows.find(noted);
  if (original.caseId !== edited.caseId || !row)
    throw new Error(
      "This case changed or was removed. Cancel and reopen it from Log to review the latest details.",
    );
  const { respelled: _, ...own } = edited;
  const next = { ...own, reconcile: undefined, ...(row.respelled ? { respelled: row.respelled } : {}) } as AcgmeCase;
  return rows.map((c) => (c === row ? next : c));
}
