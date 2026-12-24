/**
 * D-03: bring the refurbishment's CaseRecord log (content/cases.ts) into ACGME-shaped cases. Non-destructive: the old
 * store is left untouched as a backup, each new case keeps `legacyId`, and progress stops counting an old record once
 * its copy exists (content/cases.ts deriveRequirements). Nothing the old record cannot prove is invented: unknowns go
 * into `reconcile`, and the confirm card asks the resident before the case counts as complete. Old aggregate counters
 * (procedureCounts) are not trusted as extra cases; they become a note to add the other procedures as cases.
 */
import type { CaseRecord, V1Fields } from "../cases";
import { deidentify, describeFindings } from "../../utils/deidentify";
import { type FilingState, isByWord, isHeld, isHeldWaiting, isSent, mayBeOffered, pressedMark } from "./filingStatus";
import { type CaseLists, legacyIn, type Unread } from "../storedCase";
import { sameOlder, type Trashed } from "./trash";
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

/**
 * S-258: v1.0.0's fixed values (content/appstore/acgmeRequirements.v1.ts) that say the same thing as exactly one value
 * of the current form. Every other value is asked in words: "Regional Block" and "Local" name no form value, a named
 * block could be single shot or continuous, and each v1.0.0 category fits several of the form's or none.
 */
const v1Types = new Map<string, AnesthesiaType>([
  ["General", "General"],
  ["MAC/Sedation", "MAC / sedation"],
  ["Spinal", "Spinal"],
  ["Epidural", "Epidural"],
  ["CSE", "Combined spinal-epidural"],
]);
/**
 * Asked in words, never put on the case: the form's own words for airway and access are not known yet (fieldmap.v1.json
 * `options: "page"`, D-31), so a label of ours could leave a finished case that never matches ACGME's page.
 */
const v1Airway = new Set([
  "Intubation (DL)",
  "Intubation (VL)",
  "Intubation (Fiberoptic)",
  "LMA Placement",
]);
const v1Lines = new Set([
  "Arterial Line",
  "Central Line (IJ)",
  "Central Line (Subclavian)",
  "Central Line (Femoral)",
]);
/** On the case already when its anesthesia type says so; otherwise asked, never credited. */
const v1Neuraxial = new Map<string, AnesthesiaType[]>([
  ["Epidural Placement", ["Epidural", "Combined spinal-epidural"]],
  ["Spinal Placement", ["Spinal", "Combined spinal-epidural"]],
]);
const v1Blocks = new Set([
  "Interscalene Block",
  "Supraclavicular Block",
  "Axillary Block",
  "Femoral Block",
  "Adductor Canal Block",
  "Popliteal Block",
  "TAP Block",
  "Erector Spinae Block",
]);

/** S-258: the v1.0.0 fields as form values, and in words (`ask`) wherever they have none. */
function fromV1(v1: V1Fields, recorded: AnesthesiaType[]) {
  const clean = (text: string) => deidentify(text).clean;
  // The v1.0.0 form opened with General chosen for both, so General may never have been a choice.
  const says = (text: string) =>
    `(your older log says ${clean(text)}${text === "General" ? ", which it preselected" : ""})`;
  const type = v1.anesthesiaType;
  const mapped = type ? v1Types.get(type) : undefined;
  // Techniques recorded in this app are the resident's later answer, so they win.
  const anesthesia = recorded.length ? recorded : mapped ? [mapped] : [];
  const ask: string[] = [];
  if (!recorded.length && (!mapped || mapped === "General"))
    ask.push(type ? `Anesthesia type ${says(type)}` : "Anesthesia type");
  if (v1.acgmeCategory)
    ask.push(`Procedure category ${says(v1.acgmeCategory)}`);
  const procedures = [...new Set(v1.procedures)];
  const askGroup = (what: string, group: Set<string>) => {
    const found = procedures.filter((p) => group.has(p));
    if (found.length) ask.push(`${what} ${says(found.join(", "))}`);
  };
  askGroup("Airway", v1Airway);
  askGroup("Lines", v1Lines);
  askGroup("Nerve block, single shot or continuous", v1Blocks);
  for (const p of procedures) {
    if (v1Airway.has(p) || v1Lines.has(p) || v1Blocks.has(p)) continue;
    const neuraxial = v1Neuraxial.get(p);
    if (!neuraxial) ask.push(`Procedure ${says(p)}`);
    else if (!neuraxial.some((a) => anesthesia.includes(a)))
      ask.push(`${p} (in your older log, not in its anesthesia type)`);
  }
  return { anesthesia, ask };
}

/**
 * S-322: the airway and lines that v1.0.0 saved for the older record of this case, in its words, while the case has none of
 * that kind itself. Its details to check go with the first save; these are still said.
 */
export function olderWords(c: AcgmeCase, records: readonly CaseRecord[]): string[] {
  if (!c.legacyId || c.kind !== "procedure") return [];
  const procedures = records.find((r) => r.id === c.legacyId)?.v1?.procedures ?? [];
  return [...new Set(procedures)].filter(
    (p) => (v1Airway.has(p) && !c.airwayTechniques.length) || (v1Lines.has(p) && !c.vascularAccess.length),
  );
}

/** What a case turned from an older record owes when that record has no day; its date is then the first of the month. */
export const NO_DAY = "Case date (the older log kept only the month)";

export function fromCaseRecord(
  r: CaseRecord,
  random?: () => number,
): AcgmeCase {
  const { v1 } = r;
  // S-258: v1.0.0 saved the day; it holds unless the record was moved to another month since.
  const day = v1?.date?.startsWith(r.month) ? v1.date : undefined;
  const reconcile = [
    ...(day ? [] : [NO_DAY]),
    "Site",
    "Attending",
    "Year in program",
  ];
  const credits = new Set(r.credits);
  const label = deidentify(r.procedure);
  const note = deidentify(r.note);
  const header = {
    caseId: newCaseId(random),
    date: day ?? `${r.month}-01`,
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
  // S-258: the v1.0.0 form opened with the age at 50.
  if (v1 && r.legacy && r.ageMonths === 600)
    reconcile.push(
      "Patient age (your older log says 50, which it preselected)",
    );
  if (credits.has("pain") && r.techniques.length === 0) {
    const said = [
      v1?.anesthesiaType,
      v1?.acgmeCategory,
      ...(v1?.procedures ?? []),
    ].flatMap((x) => (x ? [deidentify(x).clean] : []));
    if (said.length)
      reconcile.push(`Your older log also says: ${said.join(", ")}`);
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
  const anesthesia = r.techniques.map((t) => techniqueMap[t]).filter(Boolean);
  const old = v1 && fromV1(v1, anesthesia);
  if (old) reconcile.push(...old.ask);
  else if (!r.techniques.length) reconcile.push("Anesthesia type");
  for (const [k, n] of Object.entries(r.procedureCounts ?? {}))
    if ((n ?? 0) > 1)
      reconcile.push(
        `The older record counted ${n} ${k} procedures; this case counts once. Add the others as cases`,
      );
  return {
    ...header,
    kind: "procedure",
    asa: r.asa as 1 | 2 | 3 | 4 | 5 | 6,
    emergency: r.emergency,
    // With v1.0.0's own fields an unknown type stays empty, so the form asks for it (caseProblems).
    anesthesia: old?.anesthesia ?? (anesthesia.length ? anesthesia : ["General"]),
    category,
    lifeThreatening: credits.has("critical") ? "Non-trauma" : "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
    reconcile,
  };
}

/**
 * The older records that have no ACGME-shaped copy yet. S-488: a copy in Trash, or in a case that could not be read
 * (`unread`), is one too. While nothing of such a case is known, it could be any of them, so none is given.
 */
export function unmigrated(
  records: CaseRecord[],
  cases: readonly AcgmeCase[],
  trash: readonly Trashed[] = [],
  unread: readonly Unread[] = [],
): CaseRecord[] {
  const hidden = unread.map(legacyIn);
  if (hidden.includes(null)) return [];
  const done = new Set([...cases, ...trash.map((t) => t.case)].map((c) => c.legacyId).concat(...(hidden as string[][])));
  return records.filter((r) => !done.has(r.id));
}

/**
 * D-13: a case that is or may be on ACGME leaves only its receipt once it is purged from Trash, and the receipt does not
 * say which older record it was. While there is such a receipt, the cases brought in now are held, not offered for filing.
 * So is one of about the day of a case with a receipt that does not say it came from the older log: a copy pasted back
 * from Gas's own CSV does not. Its day may have been corrected; many older records kept only the month.
 */
export function heldAgain(brought: AcgmeCase[], { log, trash, pages, filing }: CaseLists, now: Date): Record<string, FilingState> {
  const rows = [...log, ...trash.map((t) => t.case)];
  const here = new Set(rows.map((c) => c.caseId));
  const planned = new Set(pages.map((c) => c.draft.caseId));
  const maySent = (s: FilingState | undefined) => isSent(s) || isByWord(s) || (isHeld(s) && !isHeldWaiting(s));
  const gone = Object.entries(filing).some(([id, s]) => !here.has(id) && maySent(s) && !(isHeld(s) && planned.has(id)));
  const days = rows.filter((c) => !c.legacyId && maySent(filing[c.caseId])).map((c) => c.date);
  const near = (a: string, b: string) => a.slice(0, 7) === b.slice(0, 7) || Math.abs(Date.parse(a) - Date.parse(b)) <= 7 * 86_400_000;
  const held: FilingState = { status: "held", heldAt: now.toISOString(), from: "older" };
  return Object.fromEntries(brought.filter((c) => gone || days.some((d) => near(d, c.date))).map((c) => [c.caseId, held]));
}

/** S-588: the log with each older record that the resident says is a case there (its label) as that case's: it is not offered or counted again. */
export const linkOlder = (log: readonly AcgmeCase[], same: ReadonlyMap<string, string>): AcgmeCase[] =>
  log.map((c) => (same.has(c.caseId) && !c.legacyId ? { ...c, legacyId: same.get(c.caseId) } : c));

/**
 * D-13: when an `arriving` row from a backup is or may be on ACGME, another copy of the same older case in the log or in
 * Trash is held, unless its own receipt says more.
 */
export function holdTwins({ log, trash, filing }: CaseLists, arriving: AcgmeCase[], now: Date): Record<string, FilingState> {
  const unsure = [...log, ...trash.map((t) => t.case)].filter(
    (x) => mayBeOffered(filing[x.caseId]) && arriving.some((r) => r.caseId !== x.caseId && sameOlder(r, x) && !mayBeOffered(filing[r.caseId])),
  );
  if (!unsure.length) return filing;
  const held = (x: AcgmeCase): FilingState => ({ status: "held", heldAt: now.toISOString(), from: "older", ...pressedMark(filing[x.caseId]) });
  return { ...filing, ...Object.fromEntries(unsure.map((x) => [x.caseId, held(x)])) };
}
