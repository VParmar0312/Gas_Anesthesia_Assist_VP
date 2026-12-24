/**
 * D-20: the ACGME case entry form as versioned data (ADR-001 §4). Each field says where it sits on the form (by visible
 * label), its type, the Gas case field it comes from, the transform, and the option labels expected. Filing (D-23),
 * the match card (D-24) and the mock pages (D-21) all read this map; nothing about the form lives in code.
 *
 * Version 1 is built from ops/ACGME-RULES.md §4 and is not yet confirmed on the live form (`verified: false`, row
 * D-31). A change to the form ships as a new version; old versions stay so a case filed under one can be audited.
 */
import v1 from "./fieldmap.v1.json";
import { rules } from "./rules";
import {
  AcgmeCase,
  ageBands,
  anesthesiaTypes,
  procedureCategories,
} from "./caseModel";

export type FieldType = "text" | "date" | "select" | "radio" | "checkbox";
export type Transform =
  "text" | "isoDate" | "body" | "noneIsEmpty" | "asaWithE" | "list" | "none";

export type MapField = {
  id: string;
  group: "header" | "flags" | "procedures" | "pain";
  /** The visible label that locates the field on the page (element ids are unknown until D-31). */
  label: string;
  type: FieldType;
  required: boolean;
  appliesTo: "both" | "procedure" | "pain";
  /** The Gas case field the value comes from; null when Gas does not record it. */
  from: string | null;
  transform: Transform;
  /**
   * The option labels expected. "program": the program's own list (sites, attendings), matched exactly as the
   * resident logged it (D-09). "page": not known before D-31; Gas's labels are matched against the page's options.
   */
  options?: string[] | "program" | "page";
  note?: string;
};

export type FieldMap = {
  id: string;
  version: number;
  rulesVersion: number;
  effectiveFrom: string;
  readOn: string;
  source: string;
  verified: boolean;
  verifiedNote: string;
  /** D-25: the columns of the resident's ACGME case list that confirm a filing (header labels). */
  list: { caseNumberColumn: string; caseIdColumn: string; dateColumn?: string };
  fields: MapField[];
};

export const fieldMaps: Record<number, FieldMap> = { 1: v1 as FieldMap };
export const fieldMap: FieldMap = fieldMaps[1];

const transforms: Transform[] = [
  "text",
  "isoDate",
  "body",
  "noneIsEmpty",
  "asaWithE",
  "list",
  "none",
];
const caseFields = new Set([
  "caseId",
  "date",
  "yearInProgram",
  "ageBand",
  "site",
  "attending",
  "kind",
  "asa",
  "emergency",
  "anesthesia",
  "category",
  "lifeThreatening",
  "difficultAirway",
  "airwayTechniques",
  "vascularAccess",
  "monitoring",
  "pain",
]);

/** Problems with a field map; empty when it is safe to fill with. */
export function validateFieldMap(m: FieldMap): string[] {
  const p: string[] = [];
  const ids = new Set<string>();
  const labels = new Set<string>();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.effectiveFrom))
    p.push("effectiveFrom must be YYYY-MM-DD");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.readOn))
    p.push("readOn must be YYYY-MM-DD");
  if (!m.source.trim()) p.push("source is empty");
  if (!m.list?.caseNumberColumn || !m.list?.caseIdColumn)
    p.push("list needs the case number and case ID columns");
  if (m.rulesVersion !== rules.version)
    p.push(`rulesVersion ${m.rulesVersion} is not the shipped rule set`);
  for (const f of m.fields) {
    if (ids.has(f.id)) p.push(`duplicate id ${f.id}`);
    if (labels.has(f.label)) p.push(`duplicate label ${f.label}`);
    ids.add(f.id);
    labels.add(f.label);
    if (!transforms.includes(f.transform))
      p.push(`${f.id}: unknown transform ${f.transform}`);
    if (f.from !== null && !caseFields.has(f.from))
      p.push(`${f.id}: unknown case field ${f.from}`);
    if (f.required && f.from === null)
      p.push(`${f.id}: required on the form but has no source`);
    if ((f.from === null) !== (f.transform === "none"))
      p.push(`${f.id}: transform "none" goes with no source, and only then`);
    const choice = ["select", "radio", "checkbox"].includes(f.type);
    if (choice && f.options === undefined) p.push(`${f.id}: options missing`);
    if (!choice && f.options !== undefined)
      p.push(`${f.id}: a ${f.type} field has no options`);
    if (Array.isArray(f.options)) {
      if (!f.options.length) p.push(`${f.id}: empty option list`);
      if (new Set(f.options).size !== f.options.length)
        p.push(`${f.id}: duplicate option`);
    }
  }
  return p;
}

/** A value Gas intends to put in one form field. `null` means leave the field empty. */
export type Intended = {
  id: string;
  label: string;
  type: FieldType;
  value: string | string[] | null;
  /**
   * "fill": Gas sets it. "empty": nothing to set (optional and blank, or optional and not recorded by Gas).
   * "resident": a required field with no value, or a value the form does not list; the resident sets it ("K to set" on
   * the match card, D-24). Gas never guesses.
   */
  action: "fill" | "empty" | "resident";
  /** Values the map does not list as options (checked against the page instead when options are "page"). */
  unlisted: string[];
};

function raw(c: AcgmeCase, from: string): unknown {
  return (c as unknown as Record<string, unknown>)[from];
}

function apply(f: MapField, c: AcgmeCase): string | string[] | null {
  const v = f.from === null ? undefined : raw(c, f.from);
  switch (f.transform) {
    case "none":
      return null;
    case "isoDate":
      // An HTML date input's value is always YYYY-MM-DD whatever it displays; a text date box is a D-31 finding.
      return typeof v === "string" && v ? v : null;
    case "body":
      return v === "pain" ? "Pain" : "Procedures";
    case "noneIsEmpty":
      return typeof v === "string" && v !== "None" ? v : null;
    case "asaWithE":
      return c.kind === "procedure"
        ? `${c.asa}${c.emergency ? "E" : ""}`
        : null;
    case "list":
      return Array.isArray(v) && v.length ? v.map(String) : null;
    case "text":
      return v === undefined || v === null || String(v).trim() === ""
        ? null
        : String(v);
  }
}

/** The fields that apply to this case, in form order, with the value Gas intends for each. */
export function intendedValues(
  c: AcgmeCase,
  m: FieldMap = fieldMap,
): Intended[] {
  return m.fields
    .filter((f) => f.appliesTo === "both" || f.appliesTo === c.kind)
    .map((f) => {
      const value = apply(f, c);
      const values =
        value === null ? [] : Array.isArray(value) ? value : [value];
      const unlisted = Array.isArray(f.options)
        ? values.filter((v) => !(f.options as string[]).includes(v))
        : [];
      const action: Intended["action"] =
        value !== null && !unlisted.length
          ? "fill"
          : f.required || unlisted.length
            ? "resident"
            : "empty";
      return {
        id: f.id,
        label: f.label,
        type: f.type,
        value,
        action,
        unlisted,
      };
    });
}

/**
 * S-496: the case with what the resident answered on ACGME's form in the fields where Gas has nothing (`answers`, by field
 * id). A value Gas already has never changes, and a word that is not one of the form's own choices is not taken.
 */
export function withAnswers(c: AcgmeCase, answers: Record<string, string | string[]>, m: FieldMap = fieldMap): AcgmeCase {
  return m.fields.reduce((now, f) => {
    const answer = answers[f.id];
    if (answer === undefined || f.from === null || apply(f, now) !== null) return now;
    if (Array.isArray(f.options) && ![answer].flat().every((v) => (f.options as string[]).includes(v))) return now;
    const next = { ...now, [f.from]: answer } as AcgmeCase;
    return JSON.stringify(apply(f, next)) === JSON.stringify(answer) ? next : now;
  }, c);
}

/**
 * Every value Gas can hold for a listed field, so a test can prove each maps to an option (ADR-001 §4). Program and
 * page lists are matched at fill time and are not enumerable here.
 */
export function gasValuesFor(f: MapField): string[] | undefined {
  switch (f.from) {
    case "yearInProgram":
      return ["1", "2", "3", "4"];
    case "ageBand":
      return [...ageBands];
    case "kind":
      return ["Procedures", "Pain"];
    case "lifeThreatening":
      return ["Trauma", "Non-trauma"];
    case "difficultAirway":
      return ["Anticipated", "Unanticipated"];
    case "asa":
      return [1, 2, 3, 4, 5, 6].flatMap((n) => [`${n}`, `${n}E`]);
    case "anesthesia":
      return [...anesthesiaTypes];
    case "category":
      return [...procedureCategories];
    case "pain":
      return [
        "New patient evaluation",
        "Post-operative evaluation",
        "Pain procedure",
      ];
    default:
      return undefined;
  }
}
