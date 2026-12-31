/**
 * D-10a, D-34a: which picked files Gas will read. Pure, so it is unit tested (tests/pick-text.test.ts); the picker
 * itself is services/pickText.ts.
 */

/** 2 MB: at about 200 bytes per CSV row this is roughly 10,000 cases, more than a residency log. */
export const MAX_PICK_BYTES = 2_000_000;

/** S-097: a backup of 1,000 cases with their pages is about 7 MB. */
const LIMIT: Record<PickKind, number> = { calendar: MAX_PICK_BYTES, caseList: MAX_PICK_BYTES, backup: 50_000_000 };

export type PickKind = "calendar" | "caseList" | "backup";

/** MIME types offered per kind; "text/*" keeps files that iOS labels loosely (an .ics saved as plain text). */
export const PICK_TYPES: Record<PickKind, string[]> = {
  calendar: ["text/calendar", "text/*"],
  caseList: [
    "text/csv",
    "text/comma-separated-values",
    "text/tab-separated-values",
    "text/*",
  ],
  backup: ["application/json", "text/*"],
};

const EXTENSIONS: Record<PickKind, RegExp> = {
  calendar: /\.(ics|ical|ifb|txt)$/i,
  caseList: /\.(csv|tsv|txt|tab)$/i,
  backup: /\.(json|txt)$/i,
};

/** Why a picked file is refused, or null if it can be read. Pure, so it is unit tested. */
export function refusePicked(
  kind: PickKind,
  name: string,
  size: number | undefined,
): string | null {
  if (!EXTENSIONS[kind].test(name))
    return kind === "backup"
      ? "That file is not a Gas backup. Choose the .json file Gas made."
      : kind === "calendar"
      ? "That file is not a calendar file. Choose an .ics export of your schedule."
      : /\.pdf$/i.test(name)
        ? "PDF case lists cannot be read yet. Export the list as CSV, or open the PDF, copy the table and paste it."
        : /\.xlsx?$/i.test(name)
          ? "Excel files cannot be read directly. In Excel or Numbers, export as CSV, then choose that file."
          : "That file is not a CSV or tab-separated file.";
  if (size !== undefined && size > LIMIT[kind])
    return `That file is ${(size / 1e6).toFixed(1)} MB; the limit is ${LIMIT[kind] / 1e6} MB.`;
  return null;
}
