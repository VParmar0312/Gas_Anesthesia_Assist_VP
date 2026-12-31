import { validCaseDate } from "./caseDate";
/**
 * D-02: a case shaped like the ACGME anesthesiology Case Log entry form (ops/ACGME-RULES.md §4), plus the minimums
 * it counts toward (content/acgme/rules.v1.json). The field list comes from Capnolog's guide to the live form (July
 * 2026); the ACGME publishes no public field guide, so the exact option lists are confirmed by the field map and
 * health check (D-20, ADR-001 §5) before any filing. No field holds a patient identifier (D-07): the case ID is a
 * random label and the age is an ACGME band, never a date of birth.
 */
import { rules } from "./rules";
import type { Replaced } from "./spelling";

export const caseTags = ["M&M", "Research", "Case report", "Teaching"] as const;
export type CaseTag = (typeof caseTags)[number];
export const complications = [
  "Airway (unexpected difficulty, aspiration, dental)",
  "Hemodynamic (hypotension or arrhythmia needing treatment, arrest)",
  "Respiratory (hypoxemia, bronchospasm, laryngospasm)",
  "Regional or neuraxial (failed block, PDPH, nerve injury, LAST)",
  "Medication (error, allergy or anaphylaxis)",
  "Unplanned ICU admission or reintubation",
  "Awareness",
  "Hyperthermia or hypothermia",
  "Equipment",
  "Other",
] as const;
export type Complication = (typeof complications)[number];

export const ageBands = [
  "<3 months",
  "3 months to <3 years",
  "3 to <12 years",
  "12 to <65 years",
  "≥65 years",
] as const;
export type AgeBand = (typeof ageBands)[number];

export const anesthesiaTypes = [
  "General",
  "MAC / sedation",
  "Spinal",
  "Epidural",
  "Combined spinal-epidural",
  "Peripheral nerve block, single shot",
  "Peripheral nerve block, continuous",
] as const;
export type AnesthesiaType = (typeof anesthesiaTypes)[number];

export const procedureCategories = [
  "Cardiac with CPB",
  "Cardiac without CPB",
  "Cesarean section",
  "High-risk cesarean section",
  "Vaginal delivery",
  "High-risk vaginal delivery",
  "Intracerebral, endovascular",
  "Intracerebral, open vascular",
  "Intracerebral, open nonvascular",
  "Intrathoracic, non-cardiac",
  "Major vessel, open",
  "Major vessel, endovascular",
] as const;
export type ProcedureCategory = (typeof procedureCategories)[number];

export type LifeThreatening = "None" | "Trauma" | "Non-trauma";
export type DifficultAirway = "None" | "Anticipated" | "Unanticipated";
export type PainEntry =
  "New patient evaluation" | "Post-operative evaluation" | "Pain procedure";

type Header = {
  /** Random label, never derived from an MRN, name or date of birth (ACGME-RULES §5). */
  caseId: string;
  /** Date of service, YYYY-MM-DD; kept in the private log only (ADR-002 §3). */
  date: string;
  /** "Year in Program" as the ACGME form asks it (1–4; FCSE year is 1). */
  yearInProgram: 1 | 2 | 3 | 4;
  /** S-239: the year the resident chose themselves. It holds only while it is also the case's year (graduation.ts). */
  yearByHand?: 1 | 2 | 3 | 4;
  ageBand: AgeBand;
  /** Exactly as the program's ACGME site and attending lists spell them (ledger row D-09). */
  site: string;
  attending: string;
  /** Private, never sent to ACGME: a short procedure label and a note (ADR-002: no identifiers; D-12 check later). */
  procedure?: string;
  note?: string;
  /** D-13: private tags and complication groups. Never sent to ACGME; labels are Gas's own groupings for personal review,
   * not a standard adverse-event taxonomy. */
  tags?: CaseTag[];
  complications?: Complication[];
  /** D-03: the older CaseRecord this case came from, and what the resident still has to confirm. */
  legacyId?: string;
  reconcile?: string[];
  /** S-522: words that ACGME's took the place of. Submit all stops at the case until the resident has seen them. */
  respelled?: Replaced[];
  /** U3.7 (S-083): the welcome sample (content/sample.ts). Never counted, listed to finish or file, filed or exported. */
  sample?: true;
};

export type ProcedureCase = Header & {
  kind: "procedure";
  asa: 1 | 2 | 3 | 4 | 5 | 6;
  emergency: boolean;
  anesthesia: AnesthesiaType[];
  category?: ProcedureCategory;
  lifeThreatening: LifeThreatening;
  difficultAirway: DifficultAirway;
  /** Option lists for these three come from the field map (D-20); free labels until then. */
  airwayTechniques: string[];
  vascularAccess: string[];
  monitoring: string[];
};

export type PainCase = Header & { kind: "pain"; pain: PainEntry };

export type AcgmeCase = ProcedureCase | PainCase;

/** A new random case label such as "G-7K3Q9". Uses the platform's crypto when present. */
export function newCaseId(random: () => number = Math.random): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O or 1/I, so it reads aloud cleanly
  let id = "G-";
  for (let i = 0; i < 5; i++)
    id += alphabet[Math.floor(random() * alphabet.length)];
  return id;
}

/**
 * A new label not in `taken`. The given random source is tried first (tests pass a fixed one); after 20 collisions the
 * platform's Math.random takes over, so a fixed or poor source can never loop forever.
 */
export function uniqueCaseId(
  taken: Set<string>,
  random: () => number = Math.random,
): string {
  let id = newCaseId(random);
  for (let i = 0; taken.has(id); i++)
    id = newCaseId(i < 20 ? random : Math.random);
  return id;
}

/** D-03: items a migrated case still needs the resident to confirm (shown on the confirm card). */
export const needsConfirming = (c: AcgmeCase): string[] => c.reconcile ?? [];

/** A case saved unfinished says what it owes in one `reconcile` note: "Finish: Site, ASA class" (asUnfinished). */
export const FINISH = "Finish: ";

/** S-377: exported while the case pages could not be read: these stored values may be answers or placeholders. */
export const UNSURE = "May not have been answered: ";

/** S-518: added from a list on a day before its own, so it cannot have been on ACGME then. */
export const LATER = "Dated after the day it was added: check the date";

/** S-518: a note that says a stored answer may be nobody's. */
export const isDoubt = (note: string): boolean => note === LATER || note.startsWith(UNSURE);
/**
 * S-518: a case from a list with such a note is to finish and adds 0, also on ACGME by word. In a backup made while the
 * pages could not be read, most cases of the log carry UNSURE; those keep counting (S-343).
 */
export const hasDoubt = (c: AcgmeCase): boolean =>
  !!c.reconcile?.some((n) => n === LATER || (isDoubt(n) && c.reconcile!.some((x) => x.startsWith("Imported from"))));

/** The fields a case's notes name after `prefix`: "Finish: Site, ASA class" gives Site and ASA class. */
export const notedFields = (notes: readonly string[] = [], prefix: string): string[] =>
  notes.filter((n) => n.startsWith(prefix)).flatMap((n) => n.slice(prefix.length).split(", "));

/**
 * S-376: a stored case must hold an ASA class and an age band, so one saved without them holds ASA 2 and the adult band
 * as placeholders. This is the case with the named answers ("ASA class", "Patient age band", as openRequiredAsks and
 * caseProblems name them) left empty, for showing, exporting and copying; caseProblems then owes them. The same row
 * when nothing is named. Never stored: asUnfinished puts the placeholders back.
 */
export function withoutAnswers(c: AcgmeCase, open: readonly string[]): AcgmeCase {
  const asa = c.kind === "procedure" && open.includes("ASA class");
  const age = open.includes("Patient age band");
  if (!asa && !age) return c;
  return {
    ...c,
    ...(asa ? { asa: undefined } : {}),
    ...(age ? { ageBand: "" } : {}),
  } as unknown as AcgmeCase;
}

/** The note a case added from a list carries until it is confirmed. */
export const LIST_NOTE = /^Imported from your (ACGME|case) list/;

/** S-535: said in that note once the resident answered on the case's page; the note stays, for the rest of the form. */
const answered = (field: string) => `; ${inSentence([field])[0]} answered`;
export const withListAnswers = (notes: readonly string[], fields: readonly string[]): string[] =>
  notes.map((n) => (LIST_NOTE.test(n) ? fields.reduce((said, f) => (said.includes(answered(f)) ? said : said + answered(f)), n) : n));
/** Whether that note says this field was answered since. */
export const listAnswered = (c: AcgmeCase, field: string): boolean =>
  !!c.reconcile?.some((n) => LIST_NOTE.test(n) && n.includes(answered(field)));

/**
 * S-376: the case with only the answers it was given, by its own notes: a "Finish: …" note names what it owes, and one
 * added from a list says when the list gave no ASA class or age band (an ACGME list never gives the class).
 */
export function asGiven(c: AcgmeCase): AcgmeCase {
  const notes = c.reconcile ?? [];
  const list = notes.find((n) => LIST_NOTE.test(n)) ?? "";
  const open = notedFields(notes, FINISH);
  const asks = (field: string) => !listAnswered(c, field);
  if (/ASA|ACGME list/.test(list) && asks("ASA class") && c.kind === "procedure" && c.asa === 2) open.push("ASA class");
  if (list.includes("age band") && asks("Patient age band") && c.ageBand === "12 to <65 years") open.push("Patient age band");
  return withoutAnswers(c, open);
}

/** S-389: owed fields inside a sentence: "site, ASA class". Only the first letter is lowered, and never ASA's. */
export const inSentence = (fields: readonly string[]): string[] =>
  fields.map((f) => (f.startsWith("ASA") ? f : f.charAt(0).toLowerCase() + f.slice(1)));

/** What is missing or invalid before the case can be filed; empty when complete. */
export function caseProblems(c: AcgmeCase): string[] {
  const p: string[] = [];
  if (!/^G-[2-9A-HJ-NP-Z]{5}$/.test(c.caseId))
    p.push("Case ID must be a Gas label (G- and five characters)");
  if (!validCaseDate(c.date)) p.push("Case date");
  if (![1, 2, 3, 4].includes(c.yearInProgram)) p.push("Year in program");
  if (!ageBands.includes(c.ageBand)) p.push("Patient age band");
  if (!c.site.trim()) p.push("Site");
  if (!c.attending.trim()) p.push("Attending");
  if (c.kind === "procedure") {
    if (![1, 2, 3, 4, 5, 6].includes(c.asa)) p.push("ASA class");
    if (!c.anesthesia.length) p.push("Anesthesia type");
  }
  return p;
}

/**
 * The rule-set minimums (rules.v1.json ids) this case counts toward. One case can count toward several (ACGME FAQ:
 * two major techniques in one case count twice). Combined spinal-epidural counts as both spinal and epidural here;
 * that is how the techniques map, and it is listed for confirmation against the ACGME's own guidance (row D-02a).
 */
export function minimumsCountedBy(c: AcgmeCase): string[] {
  const ids = new Set<string>();
  const peds: Record<AgeBand, string[]> = {
    "<3 months": ["peds-under-12y", "peds-under-3y", "peds-under-3mo"],
    "3 months to <3 years": ["peds-under-12y", "peds-under-3y"],
    "3 to <12 years": ["peds-under-12y"],
    "12 to <65 years": [],
    "≥65 years": [],
  };
  if (c.kind === "pain") {
    if (c.pain === "New patient evaluation") ids.add("pain-initial-evaluation");
    return [...ids];
  }
  peds[c.ageBand]?.forEach((id) => ids.add(id));
  const byCategory: Partial<Record<ProcedureCategory, string[]>> = {
    "Cardiac with CPB": ["cardiac", "cardiac-cpb"],
    "Cardiac without CPB": ["cardiac"],
    "Cesarean section": ["cesarean"],
    "High-risk cesarean section": ["cesarean"],
    "Vaginal delivery": ["vaginal-delivery"],
    "High-risk vaginal delivery": ["vaginal-delivery"],
    "Intracerebral, endovascular": ["intracerebral"],
    "Intracerebral, open vascular": ["intracerebral"],
    "Intracerebral, open nonvascular": ["intracerebral"],
    "Intrathoracic, non-cardiac": ["intrathoracic-noncardiac"],
    "Major vessel, open": ["major-vessel"],
    "Major vessel, endovascular": ["major-vessel"],
  };
  if (c.category) byCategory[c.category]?.forEach((id) => ids.add(id));
  for (const a of c.anesthesia) {
    if (a === "Epidural" || a === "Combined spinal-epidural")
      ids.add("epidural");
    if (a === "Spinal" || a === "Combined spinal-epidural") ids.add("spinal");
    if (a.startsWith("Peripheral nerve block"))
      ids.add("peripheral-nerve-block");
  }
  if (c.lifeThreatening !== "None") ids.add("life-threatening");
  // Keep only ids the current rule set defines, in its order, so a new rule version cannot be miscounted silently.
  return rules.minimums.map((m) => m.id).filter((id) => ids.has(id));
}
