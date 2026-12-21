/**
 * S-007 (packet 007 spec: "Migration notice becomes a dismissible one-time banner"). Cases from the older v1 log can
 * move into the ACGME-shaped log. The offer shows once on the Log tab as a banner with "Not now"; after that it lives
 * behind ⋯, so moving the older cases stays available (D-12), only off the fold. Nothing is counted twice:
 * content/acgme/migrate.ts `unmigrated` leaves out a record already moved.
 */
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
