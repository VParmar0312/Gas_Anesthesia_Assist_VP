import { rules } from "./acgme/rules";
import { AcgmeCase, caseProblems, minimumsCountedBy } from "./acgme/caseModel";
import { isSample } from "./sample";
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
 */
export const countsTowardProgress = (c: AcgmeCase): boolean =>
  // U3.7 (S-083): the welcome sample never counts, however complete it is.
  !isSample(c) && (Boolean(c.legacyId) || caseProblems(c).length === 0);

/** D-88: the saved cases Progress leaves out until they are finished, and what they owe. The sample is not one. */
export function notCountedYet(acgmeCases: readonly AcgmeCase[]) {
  const waiting = acgmeCases.filter(
    (c) => !isSample(c) && !countsTowardProgress(c),
  );
  const owes = (field: string) =>
    waiting.filter((c) => caseProblems(c).includes(field)).length;
  return {
    count: waiting.length,
    site: owes("Site"),
    attending: owes("Attending"),
    /** Cases that owe something other than a site or an attending (ASA, anesthesia type, date, …). */
    other: waiting.filter((c) =>
      caseProblems(c).some((p) => p !== "Site" && p !== "Attending"),
    ).length,
  };
}

/** D-88: "2 saved cases don't count yet: they need a site or an attending. …" Empty when every case counts. */
export function notCountedLine(n: ReturnType<typeof notCountedYet>): string {
  if (!n.count) return "";
  const one = n.count === 1;
  const owed =
    n.other > 0
      ? "details the ACGME form requires"
      : n.site && n.attending
        ? "a site or an attending"
        : n.site
          ? "a site"
          : "an attending";
  return `${one ? "1 saved case doesn't" : `${n.count} saved cases don't`} count yet: ${one ? "it needs" : "they need"} ${owed}. Finish ${one ? "it" : "them"} under To finish.`;
}

export function deriveRequirements(
  cases: CaseRecord[],
  acgmeCases: AcgmeCase[] = [],
) {
  // D-05: cases saved in the ACGME form's shape count through the rule set (minimumsCountedBy).
  // D-88 (GAS2-R12-1 (a)): only a case that could be filed counts, so Progress matches what ACGME shows after filing.
  const counted = acgmeCases
    .filter(countsTowardProgress)
    .map(minimumsCountedBy);
  // D-03: an older record stops counting once its ACGME-shaped copy exists, so nothing counts twice.
  const migrated = new Set(acgmeCases.map((c) => c.legacyId).filter(Boolean));
  const own = cases.filter((c) => !migrated.has(c.id));
  return requirements.map(([id, title, minimum, ruleId]) => ({
    id,
    ruleId,
    title,
    minimum,
    completed:
      own.reduce(
        (sum, c) =>
          sum +
          (caseCredits(c).has(id)
            ? ["epidural", "spinal", "block"].includes(id)
              ? (c.procedureCounts?.[id as "epidural" | "spinal" | "block"] ??
                1)
              : 1
            : 0),
        0,
      ) + counted.filter((ids) => ids.includes(ruleId)).length,
  }));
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
    };
  });
}
export function mergeCases(
  current: CaseRecord[],
  incoming: unknown,
): CaseRecord[] {
  if (!isCases(incoming)) throw new Error("Backup contains invalid records.");
  const map = new Map(current.map((c) => [c.id, c]));
  for (const c of incoming) {
    const prior = map.get(c.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(c))
      throw new Error(
        `Conflicting case ${c.id}. Nothing imported; reconcile the records first.`,
      );
    map.set(c.id, c);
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
