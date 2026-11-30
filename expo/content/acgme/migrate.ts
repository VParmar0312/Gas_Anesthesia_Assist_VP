/**
 * D-03: bring the refurbishment's CaseRecord log (content/cases.ts) into ACGME-shaped cases. Non-destructive: the old
 * store is left untouched as a backup, each new case keeps `legacyId`, and progress stops counting an old record once
 * its copy exists (content/cases.ts deriveRequirements). Nothing the old record cannot prove is invented: unknowns go
 * into `reconcile`, and the confirm card asks the resident before the case counts as complete. Old aggregate counters
 * (procedureCounts) are not trusted as extra cases; they become a note to add the other procedures as cases.
 */
import type { CaseRecord } from "../cases";
import { deidentify, describeFindings } from "../../utils/deidentify";
import {
  AcgmeCase,
  AgeBand,
  AnesthesiaType,
  ProcedureCategory,
  newCaseId,
} from "./caseModel";

export function ageBandFromMonths(m: number): AgeBand {
  if (m < 3) return "<3 months";
  if (m < 36) return "3 months to <3 years";
  if (m < 144) return "3 to <12 years";
  if (m < 780) return "12 to <65 years";
  return "≥65 years";
}

const techniqueMap: Record<string, AnesthesiaType> = {
  general: "General",
  sedation: "MAC / sedation",
  spinal: "Spinal",
  epidural: "Epidural",
  block: "Peripheral nerve block, single shot",
};

export function fromCaseRecord(
  r: CaseRecord,
  random?: () => number,
): AcgmeCase {
  const reconcile = [
    "Case date (the older log kept only the month)",
    "Site",
    "Attending",
    "Year in program",
  ];
  const credits = new Set(r.credits);
  const label = deidentify(r.procedure);
  const note = deidentify(r.note);
  const header = {
    caseId: newCaseId(random),
    date: `${r.month}-01`,
    yearInProgram: 1 as const,
    ageBand: ageBandFromMonths(r.ageMonths),
    site: "",
    attending: "",
    procedure: label.clean.slice(0, 120),
    note: note.clean,
    legacyId: r.id,
  };
  // D-12: older notes were never checked; identifiers are replaced on the way in, and the resident is told.
  const removed = [...label.findings, ...note.findings];
  if (removed.length)
    reconcile.push(
      `Removed from the label or note: ${describeFindings(removed)}`,
    );
  if (credits.has("pain") && r.techniques.length === 0) {
    return {
      ...header,
      kind: "pain",
      pain: "New patient evaluation",
      reconcile: [...reconcile, "Pain entry type"],
    };
  }
  // The ACGME form takes one procedure category per case; pick the most specific credit and list the rest.
  const order: [string, ProcedureCategory][] = [
    ["bypass", "Cardiac with CPB"],
    ["cardiac", "Cardiac without CPB"],
    ["cesarean", "Cesarean section"],
    ["vaginal", "Vaginal delivery"],
    [
      "brain",
      r.intracerebralOpen
        ? "Intracerebral, open nonvascular"
        : "Intracerebral, endovascular",
    ],
    ["thoracic", "Intrathoracic, non-cardiac"],
    ["vascular", "Major vessel, open"],
  ];
  const matches = order.filter(
    ([credit]) =>
      credits.has(credit) && !(credit === "cardiac" && credits.has("bypass")),
  );
  const category = matches[0]?.[1];
  if (matches.length > 1)
    reconcile.push(
      `More than one category in the older record (${matches.map(([, c]) => c).join(", ")}): log the others as separate cases`,
    );
  if (credits.has("brain"))
    reconcile.push(
      "Intracerebral: open vascular, open nonvascular or endovascular",
    );
  if (credits.has("vascular"))
    reconcile.push("Major vessel: open or endovascular");
  if (credits.has("critical"))
    reconcile.push("Life-threatening pathology: trauma or non-trauma");
  if (!r.techniques.length) reconcile.push("Anesthesia type");
  for (const [k, n] of Object.entries(r.procedureCounts ?? {}))
    if ((n ?? 0) > 1)
      reconcile.push(
        `The older record counted ${n} ${k} procedures; this case counts once. Add the others as cases`,
      );
  const anesthesia = r.techniques.map((t) => techniqueMap[t]).filter(Boolean);
  return {
    ...header,
    kind: "procedure",
    asa: r.asa as 1 | 2 | 3 | 4 | 5 | 6,
    emergency: r.emergency,
    anesthesia: anesthesia.length ? anesthesia : ["General"],
    category,
    lifeThreatening: credits.has("critical") ? "Non-trauma" : "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
    reconcile,
  };
}

/** The older records that have no ACGME-shaped copy yet. */
export function unmigrated(
  records: CaseRecord[],
  cases: AcgmeCase[],
): CaseRecord[] {
  const done = new Set(cases.map((c) => c.legacyId).filter(Boolean));
  return records.filter((r) => !done.has(r.id));
}
