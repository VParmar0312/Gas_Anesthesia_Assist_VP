/**
 * U3.7 (S-083, S-010 follow-on): the welcome sample is a case like any other on the case page, but it is never real.
 * It carries `sample: true` on its ACGME draft, and every place that counts, lists, files, exports or recaps cases
 * applies the one predicate here at its data source, so the sample never counts toward Progress, never waits under To
 * finish or Ready to file, never goes into an export or a backup, and never lends its synthetic site or attending to a
 * real case. The first real case logged takes it out of the log and the workspace (services/data.ts); the resident can
 * also dismiss it. Pure: no React, no storage.
 */
import type { AcgmeCase } from "./acgme/caseModel";

/** The welcome sample's synthetic ACGME header values (no real place or person; D-07). */
export const SAMPLE_SITE = "Sample site";
export const SAMPLE_ATTENDING = "Sample attending";
/** "adult" in the sample note is not an ACGME band; the sample gets the band an adult case would have. */
export const SAMPLE_AGE_BAND = "12 to <65 years" as const;

export const isSample = (c: Pick<AcgmeCase, "sample"> | undefined | null): boolean =>
  c?.sample === true;

/** The list without the sample; the same array when it holds none, so a memoised reader does not re-render. */
export function withoutSamples<T extends Pick<AcgmeCase, "sample">>(list: readonly T[]): T[] {
  return list.some(isSample) ? list.filter((c) => !isSample(c)) : (list as T[]);
}

/** A copy of the case as if it were real, so the sample's count line shows what a real case would move. */
export function asReal(c: AcgmeCase): AcgmeCase {
  const copy = { ...c };
  delete copy.sample;
  return copy;
}

/**
 * The log after a write, with the sample gone once any real (non-sample) case is in it. `after` comes back unchanged
 * (the same array) when the write changed nothing, holds no sample, or holds only samples.
 */
export function dropSamplesOnRealLog<T extends Pick<AcgmeCase, "sample">>(
  before: readonly T[],
  after: T[],
): T[] {
  if (before === after || !after.some(isSample)) return after;
  return after.some((c) => !isSample(c)) ? withoutSamples(after) : after;
}

/**
 * U3.7 (S-083): whether this write to the log added a real (non-sample) case: a case ID in `after`, not a sample, that
 * `before` did not hold. The first real case logged also takes away a sample that was built and never logged (it sits
 * only in the cases, services/data.ts watchSamples).
 */
export function realLogged<T extends Pick<AcgmeCase, "sample" | "caseId">>(
  before: readonly T[],
  after: readonly T[],
): boolean {
  if (before === after) return false;
  const had = new Set(before.map((c) => c.caseId));
  return after.some((c) => !isSample(c) && !had.has(c.caseId));
}

/**
 * U3.7 (S-083): one wording for what the sample is, said once on its case page: the row under the title (SampleRow),
 * and the sample's row in the Log tab's list. Review fix (copy): the note once the sample is logged and the case page's
 * title line do not repeat it.
 */
export const SAMPLE_IS = "never counted, never filed";
export const SAMPLE_ROW = `Sample case: ${SAMPLE_IS}`;
export const SAMPLE_LOGGED = "Sample logged.";

/**
 * U3.7 (S-083): what the case page says once the sample is logged. The log sheet's own message speaks of filing, which
 * a sample never does. When the count line ("Sample: …", features/log/logView.ts) shows what a real case like it would
 * move, that part is kept after the note.
 */
export function sampleLoggedMessage(message: string): string {
  const i = message.indexOf("Sample: ");
  return i >= 0
    ? `${SAMPLE_LOGGED} A real case like it would move ${message.slice(i + "Sample: ".length)}`
    : SAMPLE_LOGGED;
}
