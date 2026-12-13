/**
 * Z-02b (packet 001): a typed attending or site on the case page is kept without its own Save tap. The field saves
 * when it loses focus or on Return, and whatever is still in a field is saved before "Case done · log it" runs.
 * Pure helpers so the rule has a test; the screen is features/CaseWorkspace.tsx (FinishCase, TypedField).
 */
export type TypedKey = "attending" | "site";
export const TYPED_MAX = 120;
const WORD: Record<TypedKey, string> = { attending: "Attending", site: "Site" };

/** The value a typed field would save: trimmed and capped; undefined when there is nothing to keep. */
export function typedValue(raw: string | undefined): string | undefined {
  const v = (raw ?? "").trim().slice(0, TYPED_MAX);
  return v || undefined;
}

/** What is still sitting in the typed fields, as a patch for the ACGME draft. Empty fields are left out. */
export function typedPatch(
  pending: Partial<Record<TypedKey, string>>,
): Partial<Record<TypedKey, string>> {
  const out: Partial<Record<TypedKey, string>> = {};
  for (const k of ["attending", "site"] as const) {
    const v = typedValue(pending[k]);
    if (v) out[k] = v;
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
