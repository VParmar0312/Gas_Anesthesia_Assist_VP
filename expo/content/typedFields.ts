/**
 * Z-02b (packet 001): a typed attending or site on the case page is kept without its own Save tap. The field saves
 * when it loses focus or on Return, and whatever is still in a field is saved before "Case done · log it" runs.
 * Pure helpers for the log sheet. See features/LogFlow.tsx and components/flow/QuestionCard.tsx.
 */
import { type Finding, findIdentifiers } from "../utils/deidentify";

export type TypedKey = "attending" | "site";
export const TYPED_MAX = 120;
const WORD: Record<TypedKey, string> = { attending: "Attending", site: "Site" };

/** The value a typed field would save: trimmed and capped; undefined when there is nothing to keep. */
export function typedValue(raw: string | undefined): string | undefined {
  const v = (raw ?? "").trim().slice(0, TYPED_MAX);
  return v || undefined;
}

const HARD = new Set(["ID", "DATE", "CONTACT", "AGE>89"]);
const PATIENT_CUE =
  /\b(?:pt|patient|mr|mrs|ms|miss)\b\.?|\b\d{1,3}\s?(?:yo|y\/o|yr|yrs|years?|[MF])\b/i;

/** S-841: what cannot belong in a typed staff, hospital or rotation name. A name or a place counts only beside patient wording. */
export function misplaced(text: string): Finding[] {
  const found = findIdentifiers(text);
  return PATIENT_CUE.test(text) ? found : found.filter((f) => HARD.has(f.type));
}
/** True for text that may not be kept in such a field: any of the above, or patient wording alone. */
export const looksLikePatient = (text: string): boolean => PATIENT_CUE.test(text) || misplaced(text).length > 0;

/**
 * S-025 (D-07): why a typed attending or site may not be kept, or undefined when it may. These two fields hold a
 * staff name or a hospital name, which the de-identifier would otherwise read as a person or a place, so only what
 * can never belong there is refused: a record number, a date, contact details, or wording about a patient.
 */
export function typedProblem(raw: string | undefined): string | undefined {
  const v = typedValue(raw);
  if (!v) return undefined;
  if (looksLikePatient(v))
    return "That looks like patient information. Type only the name as it is on your ACGME list.";
  return undefined;
}

/** What is still sitting in the typed fields, as a patch for the ACGME draft. Empty fields and text that may not be kept
 * (typedProblem) are left out, so that field stays owed. */
export function typedPatch(
  pending: Partial<Record<TypedKey, string>>,
): Partial<Record<TypedKey, string>> {
  const out: Partial<Record<TypedKey, string>> = {};
  for (const k of ["attending", "site"] as const) {
    const v = typedValue(pending[k]);
    if (v && !typedProblem(v)) out[k] = v;
  }
  return out;
}

/** The owed words once that patch is saved (the words are those of `owed()` in content/caseWorkspace.ts). */
export function owedAfter(
  missing: readonly string[],
  patch: Partial<Record<TypedKey, string>>,
): string[] {
  return missing.filter(
    (w) => !(Object.keys(patch) as TypedKey[]).some((k) => WORD[k] === w),
  );
}
