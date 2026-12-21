/**
 * S-010 (packet 010; 03 §6 rule 1, "screen one is the product"): on a clean phone, Today offers a sample note that
 * Capture opens already typed in; one tap on Build makes the case page assemble from it. The note is synthetic and
 * fixed here (no patient, no real name), and a build from it never goes to the case builder (no network call): the
 * on-device reading does all of it (features/capture/CaptureSheet.tsx).
 */
import type { Preferences } from "../services/data";
import type { PlannedCase } from "./acgme/board";
import { SAMPLE_AGE_BAND, SAMPLE_ATTENDING, SAMPLE_SITE } from "./sample";

export const SAMPLE_NOTE =
  "Laparoscopic cholecystectomy tomorrow, adult, ASA 2, general endotracheal, history of PONV";

/** Shown once, on a phone with nothing on it yet, until the sample is tried or put away. */
export function showWelcomeDemo(
  p: Pick<Preferences, "demoSeen">,
  counts: { cases: number; logged: number },
): boolean {
  return !p.demoSeen && counts.cases === 0 && counts.logged === 0;
}

/** Capture opened from the card with the sample untouched: build it on the phone only. */
export function isSampleBuild(
  sample: string | undefined,
  text: string,
): boolean {
  return sample === "1" && text.trim() === SAMPLE_NOTE;
}

/**
 * U3.7 (S-083): the sample's planned draft, marked as the sample and given a synthetic site, attending and the ACGME age
 * band of an adult, so logging it asks nothing ("adult" in the note is not an ACGME band; the band is no longer left to
 * confirm). Only the sample build calls it; any other build is the resident's own.
 */
export function asSamplePlan(p: PlannedCase): PlannedCase {
  const draft = {
    ...p.draft,
    sample: true as const,
    site: SAMPLE_SITE,
    attending: SAMPLE_ATTENDING,
    ageBand: SAMPLE_AGE_BAND,
  };
  const next: PlannedCase = { ...p, draft };
  const unconfirmed = p.unconfirmed?.filter((f) => f !== "ageBand");
  if (unconfirmed?.length) next.unconfirmed = unconfirmed;
  else delete next.unconfirmed;
  return next;
}
