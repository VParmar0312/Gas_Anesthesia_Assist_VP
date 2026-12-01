/**
 * D-28: reconciliation with the resident's ACGME list (ADR-001 §6.1). Each list row is matched to a Gas case by its
 * Case ID label, then by date plus every other column the list shows. Three groups, as the resident sees them:
 *   inLog:           the row and a Gas case agree;
 *   newFromAcgme:    no Gas case matches; it can be imported as a filed Gas case to complete;
 *   needsResolution: a likely match whose values differ, shown side by side.
 *
 * Privacy (D-07, ADR-002): ACGME's Case ID is free text the resident may have typed elsewhere, and could hold an
 * identifier. Gas never imports it unless it is a Gas label (G- and five characters); otherwise the imported case
 * gets a new Gas label and keeps only the ACGME case number as the link. No other free text is imported.
 */
import {
  AcgmeCase,
  ageBands,
  AgeBand,
  newCaseId,
  uniqueCaseId,
} from "./caseModel";
import { FieldMap, intendedValues } from "./fieldmap";
import { ListRow } from "./fillScript";
import { FilingState } from "./filingStatus";

export type Difference = { label: string; gas: string; acgme: string };
export type Reconciliation = {
  inLog: { caseId: string; caseNumber: string }[];
  newFromAcgme: ListRow[];
  needsResolution: {
    caseId: string;
    caseNumber: string;
    differences: Difference[];
  }[];
};

const GAS_LABEL = /^G-[2-9A-HJ-NP-Z]{5}$/;

/** A list date as YYYY-MM-DD: ISO as is, US MM/DD/YYYY converted; anything else is not compared. */
export function listDate(text: string | undefined): string | null {
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
}

const asText = (v: string | string[] | null) =>
  v === null ? "" : Array.isArray(v) ? [...v].sort().join(", ") : v;
const cellText = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .sort()
    .join(", ");

/** Columns the list shows that the map knows, with the Gas value and the list value for one case. */
function differences(c: AcgmeCase, row: ListRow, map: FieldMap): Difference[] {
  const out: Difference[] = [];
  for (const v of intendedValues(c, map)) {
    const cell = row.cells[v.label];
    if (cell === undefined || v.id === "caseId") continue;
    if (v.id === "caseDate") {
      const d = listDate(cell);
      if (d && d !== c.date)
        out.push({ label: v.label, gas: c.date, acgme: cell });
      continue;
    }
    if (cellText(cell) !== asText(v.value))
      out.push({
        label: v.label,
        gas: asText(v.value) || "blank",
        acgme: cell || "blank",
      });
  }
  return out;
}

export function reconcile(
  cases: AcgmeCase[],
  rows: ListRow[],
  map: FieldMap,
): Reconciliation {
  const r: Reconciliation = {
    inLog: [],
    newFromAcgme: [],
    needsResolution: [],
  };
  const used = new Set<string>();
  const byId = new Map(cases.map((c) => [c.caseId, c]));
  const later: ListRow[] = [];
  for (const row of rows) {
    const c = byId.get(row.cells[map.list.caseIdColumn] ?? "");
    if (!c || used.has(c.caseId)) {
      later.push(row);
      continue;
    }
    used.add(c.caseId);
    const d = differences(c, row, map);
    if (d.length)
      r.needsResolution.push({
        caseId: c.caseId,
        caseNumber: row.caseNumber,
        differences: d,
      });
    else r.inLog.push({ caseId: c.caseId, caseNumber: row.caseNumber });
  }
  for (const row of later) {
    // Second pass: same date and every other shown column equal, but a different label.
    const date = listDate(
      map.list.dateColumn ? row.cells[map.list.dateColumn] : undefined,
    );
    const candidates = cases.filter(
      (c) =>
        !used.has(c.caseId) &&
        date === c.date &&
        differences(c, row, map).length === 0,
    );
    if (candidates.length === 1) {
      used.add(candidates[0].caseId);
      r.needsResolution.push({
        caseId: candidates[0].caseId,
        caseNumber: row.caseNumber,
        differences: [
          {
            label: map.list.caseIdColumn,
            gas: candidates[0].caseId,
            acgme: GAS_LABEL.test(row.cells[map.list.caseIdColumn] ?? "")
              ? row.cells[map.list.caseIdColumn]
              : "a different label",
          },
        ],
      });
    } else r.newFromAcgme.push(row);
  }
  return r;
}

/**
 * Import one "new from ACGME" row as a Gas case marked filed. Only the date, age band and body are taken from the
 * list; everything else is left for the resident to complete, listed in `reconcile`. The filing state carries the
 * fingerprint "imported", so the resident's first save records the completed values without marking it changed.
 */
export function importRow(
  row: ListRow,
  map: FieldMap,
  existingIds: Set<string>,
  at: string,
  random?: () => number,
): { case: AcgmeCase; state: FilingState } | null {
  const date = listDate(
    map.list.dateColumn ? row.cells[map.list.dateColumn] : undefined,
  );
  if (!date || !row.caseNumber) return null;
  const label = row.cells[map.list.caseIdColumn] ?? "";
  let caseId =
    GAS_LABEL.test(label) && !existingIds.has(label)
      ? label
      : newCaseId(random);
  if (existingIds.has(caseId)) caseId = uniqueCaseId(existingIds, random);
  const age = row.cells["Patient Age"];
  const ageBand: AgeBand = (ageBands as readonly string[]).includes(age ?? "")
    ? (age as AgeBand)
    : "12 to <65 years";
  const toConfirm = [
    `Imported from your ACGME list (case ${row.caseNumber}): confirm year in program, site, attending${ageBand === age ? "" : ", age band"} and the rest of the form`,
  ];
  const header = {
    caseId,
    date,
    yearInProgram: 1 as const,
    ageBand,
    site: "",
    attending: "",
    reconcile: toConfirm,
  };
  const c: AcgmeCase =
    row.cells.Body === "Pain"
      ? { ...header, kind: "pain", pain: "New patient evaluation" }
      : {
          ...header,
          kind: "procedure",
          asa: 2,
          emergency: false,
          anesthesia: [],
          lifeThreatening: "None",
          difficultAirway: "None",
          airwayTechniques: [],
          vascularAccess: [],
          monitoring: [],
        };
  return {
    case: c,
    state: {
      status: "filed",
      acgmeCaseNumber: row.caseNumber,
      filedAt: at,
      mapVersion: map.version,
      fingerprint: "imported",
    },
  };
}
