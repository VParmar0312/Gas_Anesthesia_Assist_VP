/**
 * S-007 (packet 007 spec: "Migration notice becomes a dismissible one-time banner"). Cases from the older v1 log can
 * move into the ACGME-shaped log. The offer shows once on the Log tab as a banner with "Not now"; after that it lives
 * behind ⋯, so moving the older cases stays available (D-12), only off the fold. Nothing is counted twice:
 * content/acgme/migrate.ts `unmigrated` leaves out a record already moved.
 */
import type { CaseRecord } from "../../content/cases";
import { dayTitle } from "../../utils/dayTitle";

export type OlderLogPlace = "banner" | "menu";

export type OlderLogOffer = {
  text: string | null;
  action: string;
  /** Only the banner can be put away; the ⋯ entry is where it goes. */
  dismiss: string | null;
};

/** What the offer shows in one place, or null when it belongs to the other place or nothing is left to move. */
export function olderLogOffer(
  count: number,
  hidden: boolean,
  place: OlderLogPlace,
): OlderLogOffer | null {
  if (count <= 0) return null;
  if ((place === "banner") === hidden) return null;
  const cases = `${count} older case${count === 1 ? "" : "s"}`;
  return place === "banner"
    ? {
        // U3.5 critic fix (rule 8): two short sentences; the verb is the button's, and "older log" is the Older log row
        // the cases sit under at the end of Cases.
        text: `Bring ${count} ${count === 1 ? "case" : "cases"} from your older log into Logged. Nothing counts twice.`,
        action: `Bring ${cases} in`,
        dismiss: "Not now",
      }
    : { text: null, action: `Bring ${cases} in`, dismiss: null };
}

/** S-323: v1.0.0's own words for a History chip, in what its card reads. A combined spinal-epidural is both. */
const V1_WORDS: Record<string, RegExp> = {
  general: /^general$/i,
  sedation: /sedation/i,
  spinal: /spinal|^cse$/i,
  epidural: /epidural|^cse$/i,
  block: /block/i,
};
/** Whether a History chip lists the record: by its techniques, else by the type and procedures v1.0.0 saved. */
export const hasTechnique = (c: CaseRecord, chip: string): boolean =>
  c.techniques.includes(chip) || [c.v1?.anesthesiaType, ...(c.v1?.procedures ?? [])].some((w) => !!w && !!V1_WORDS[chip]?.test(w));

/**
 * S-258: the day and what was logged for a v1.0.0 record, in its own words, as one line; "" when the record has none.
 * The day has no year: the card's line above shows the month and year. A word is not said twice ("General" as both type
 * and category, "Spinal" then "Spinal Placement").
 */
export function loggedInV1(c: CaseRecord): string {
  const { v1 } = c;
  if (!v1) return "";
  const words = new Set([
    v1.date?.startsWith(c.month) ? dayTitle(v1.date) : "",
    v1.anesthesiaType,
    v1.acgmeCategory,
    ...(v1.procedures ?? []).filter((p) => p !== `${v1.anesthesiaType} Placement`),
  ]);
  return [...words].filter(Boolean).join(" · ");
}
