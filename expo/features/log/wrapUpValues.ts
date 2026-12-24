import { suggestedFields, type EnrichField, type GasCase } from "../../content/caseWorkspace";
import { confirmRows, type ConfirmRow } from "../../content/logFlow";
import type { EntryField, ReopenField } from "../../content/logQuestions";
import { isWordField, WORD_FIELDS } from "../../content/acgme/caseWords";
import type { Residency } from "../../content/acgme/pace";

/**
 * S-179 (stranger review of a346f7c): the values a wrap-up case that owes nothing would be filed with, drawn under its
 * include check (IncludeValues.tsx) so no value is logged unseen. Kept apart from wrapUpModel.ts, which re-exports
 * them, so both files stay under the features/log 400-line cap.
 */

/** The fields an include row shows, the technique first. */
const VALUE_FIELDS = ["anesthesia", "asa", "ageBand", "attending", "site", "category"] as const;

/**
 * Reused from the log sheet's confirmation rows (content/logFlow.ts confirmRows), so a value is marked suggested exactly
 * where that card marks it (SUGGESTABLE_FIELDS: the site never is, D-51). A field the case does not carry (no category,
 * or a pain case's ASA and anesthesia) is left out.
 */
export function wrapUpValues(c: GasCase): WrapValue[] {
  const set = c.draft.kind === "procedure" && !!c.draft.category;
  const rows = confirmRows(c).filter((r) => r.field !== "category" || set);
  return [...VALUE_FIELDS.flatMap((f) => rows.filter((r) => r.field === f)), ...suggestedExtras(c)];
}

/**
 * S-189 (session 4 pick-up review, D-51): a wrap-up value row. Besides the confirmation card's rows (`ReopenField`, which
 * LogConfirmCard reopens by, so ConfirmRow.field is not widened), a row can name a field a case build fills as a
 * suggestion and the Log files with the case (the procedure, airway, lines, monitoring: applyCaseBuild in
 * content/caseWorkspace.ts).
 */
export type WrapValue = Omit<ConfirmRow, "field"> & { field: ReopenField | EnrichField };

/**
 * S-189: the fields outside VALUE_FIELDS that a build can fill as a suggestion, with the short label the row names them
 * by (FIELD_WORDS' words, capitalised). The procedure is private (never sent to ACGME) but is the case's title.
 */
const EXTRA_FIELDS = [
  ["procedure", "Procedure"],
  ["airwayTechniques", WORD_FIELDS.airwayTechniques],
  ["vascularAccess", WORD_FIELDS.vascularAccess],
  ["monitoring", WORD_FIELDS.monitoring],
] as const;

/**
 * S-189: one row per extra field that still holds a suggestion (suggestedFields) with a value, marked Suggested, so a
 * line the Log files is never logged unseen. A field the resident set or changed is not a suggestion and is not added.
 */
function suggestedExtras(c: GasCase): WrapValue[] {
  const suggested = new Set<string>(suggestedFields(c));
  return extraValues(c).flatMap((r) => (suggested.has(r.field) ? [{ ...r, suggested: true as const }] : []));
}

/** Every extra field that has a value, suggested or not. */
function extraValues(c: GasCase): WrapValue[] {
  const d = c.draft as unknown as Record<string, unknown>;
  return EXTRA_FIELDS.flatMap(([field, label]) => {
    const value = [d[field] ?? []].flat().map((v) => String(v).trim()).filter(Boolean).join(", ");
    return value ? [{ field, label, value }] : [];
  });
}

/**
 * S-326: the airway, lines and monitoring read from what the resident typed ("a-line"), which the Log also files. Not
 * suggestions, so they follow the confirmation rows without a mark. The procedure is left out: it is the card's title.
 */
function typedExtras(c: GasCase): WrapValue[] {
  const suggested = new Set<string>(suggestedFields(c));
  return extraValues(c).filter((r) => r.field !== "procedure" && !suggested.has(r.field));
}

/**
 * S-191 (D-51): a row of the case's own log sheet (features/LogFlow.tsx, LogConfirmCard). A confirmation row keeps its
 * `field` and reopens its question. S-523: so do airway, lines and monitoring while the case may be changed (`open`); on
 * one that is, or may be, on ACGME they are display only, as the procedure always is (no chevron, no button).
 */
export type LogSheetRow = Omit<ConfirmRow, "field"> & { field?: EntryField };

/**
 * S-191 (D-51): the log sheet's rows: each extra field that still holds a suggestion (suggestedExtras: the procedure,
 * airway, lines, monitoring), marked Suggested, then the confirmation rows unchanged, so the sheet's Log button never
 * logs one of them unseen. The extras come first so their Suggested marks are in the first view on the smallest phone
 * (SE), above the pinned Log button, not below the fold (fix pass, design review). The same rows the wrap-up adds
 * (S-189). What the resident typed for airway, lines and monitoring comes last (S-326).
 */
export function logSheetRows(c: GasCase, residency?: Residency, open = false): LogSheetRow[] {
  const its = (f: WrapValue["field"]) => (open && isWordField(f) ? { field: f } : {});
  const extras = suggestedExtras(c).map(({ field, label, value, suggested }) => ({ ...its(field), label, value, suggested }));
  const typed = typedExtras(c).map(({ field, label, value }) => ({ ...its(field), label, value }));
  return [...extras, ...confirmRows(c, residency), ...typed];
}

/** S-189: whether a row is one of the extra rows (a build's suggested procedure, airway, lines or monitoring). */
export const wrapUpExtra = (r: Pick<WrapValue, "field">): boolean => EXTRA_FIELDS.some(([f]) => f === r.field);

/**
 * How a value reads on an include row: a bare ASA number names its field ("ASA 2"); an S-189 extra row names its field
 * ("Lines: Arterial line").
 */
export const wrapUpValueText = (r: Pick<WrapValue, "field" | "value" | "label">): string =>
  r.field === "asa" ? `ASA ${r.value}` : wrapUpExtra(r) ? `${r.label}: ${r.value}` : r.value;

/** The values as VoiceOver reads them, in the confirmation card's spoken form ("Anesthesia, General, suggested"). */
export const wrapUpValuesSpoken = (values: readonly WrapValue[]): string =>
  values.map((r) => `${r.label}, ${r.value}${r.suggested ? ", suggested" : ""}`).join(". ");

/**
 * Fix pass (design review): "Owes nothing." alone hid that a value is still a suggestion the check would log. The
 * include row's status line adds one active clause, short enough to stay on one SE line ("Owes nothing. Check logs 2
 * suggestions."); once checked, that the Log will include them. "" when none is suggested, so a row without suggestions
 * keeps "Owes nothing." alone. The purple marks show which values; the line only says what the check does with them.
 * S-179 fix pass 4 (lead review): nothing records that a suggestion was accepted (saveToLog leaves suggestedFields as
 * they are), so no line claims it: the check logs them, they are included.
 */
export function wrapUpSuggestedHint(values: readonly Pick<ConfirmRow, "suggested">[], checked: boolean): string {
  const n = values.filter((v) => v.suggested).length;
  if (!n) return "";
  const count = n === 1 ? "1 suggestion" : `${n} suggestions`;
  return checked ? ` ${count} included.` : ` Check logs ${count}.`;
}

/**
 * S-179 fix pass 3 (lead review): a case with questions is logged by its answers through the footer, so a value still
 * suggested on it would be filed unseen (a case owing only ASA, its technique and attending suggested). Such a card
 * shows the same values line under its title, before and after it is answered and folded, read from the case with the
 * answers applied (wrapUpPlan's `cases`), so an answered field shows its answer. A field still owed is left out (its
 * question is right below). [] when no value is suggested: the card stays as it was.
 */
export function wrapUpShownValues(c: GasCase | undefined): WrapValue[] {
  const rows = c ? wrapUpValues(c) : [];
  return rows.some((r) => r.suggested) ? rows.filter((r) => !r.missing) : [];
}

/**
 * S-178 fix pass 2 (lead review): the clause the after-log line adds for the cases the Log left out because they changed
 * after the sheet was drawn (saveToLog's `left`, wrapUpKeep). Such a case owes nothing new, so it is not counted with the
 * cases that still need a detail: it needs a second look. "" when none changed.
 */
export function wrapUpChangedSaid(n: number): string {
  if (!n) return "";
  return n === 1
    ? " 1 case changed before it was logged; check it again in Wrap up."
    : ` ${n} cases changed before they were logged; check them again in Wrap up.`;
}
