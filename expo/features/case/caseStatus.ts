import type { FilingState } from "../../content/acgme/filingStatus";
import { displayStatus } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";

export const CASE_STATUS: Record<string, string> = {
  planned: "Planned",
  prepared: "Prepared",
  done: "Done · fields owed",
  ready: "Ready to file",
  filed: "Filed",
  submitted: "Check your ACGME list",
  changed: "Changed since filing",
};

/** "Today · Planned · Dr A" under the case title. */
export function caseSubtitle(
  c: GasCase,
  status?: FilingState["status"],
  acgme = true,
): string {
  const attending = c.draft.attending.trim();
  return `${c.draft.date} · ${!acgme && c.loggedAt ? "Logged" : CASE_STATUS[displayStatus(c, status)]}${attending ? ` · ${attending}` : ""}`;
}
