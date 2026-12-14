/**
 * S-010 (packet 010; 03 §6 rule 1, "screen one is the product"): on a clean phone, Today offers a sample note that
 * Capture opens already typed in; one tap on Build makes the case page assemble from it. The note is synthetic and
 * fixed here (no patient, no real name), and a build from it never goes to the case builder (no network call): the
 * on-device reading does all of it (features/capture/CaptureSheet.tsx).
 */
import type { Preferences } from "../services/data";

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
