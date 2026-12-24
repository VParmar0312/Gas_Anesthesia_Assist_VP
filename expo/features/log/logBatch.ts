import { asksCategory, suggestedFields, type GasCase } from "../../content/caseWorkspace";
import { setAside } from "../../content/logFlow";
import { wrapUpFinishHref, wrapUpOpen } from "./wrapUpModel";

/**
 * S-185 (session 4 pick-up review, D-51): Today's and OR's batch buttons ("Log all of today's cases (n)", "Log earlier
 * cases (n)", LogTodayButton.tsx) log many cases with one tap and show none of their values. A case still holding a
 * value Gas suggested (suggestedFields: a case build's anesthesia, airway, lines, monitoring, attending, category or
 * procedure) would be logged unseen, so the batch never takes it: it is left for a look (batchCheckHref). A case with no
 * suggestion is logged as before. Both places it goes show every suggested value, marked: the Log tab's Wrap up
 * (S-189) and the case's own log sheet (features/LogFlow.tsx, logSheetRows in wrapUpValues.ts: a suggested procedure,
 * airway, lines or monitoring as display-only rows first, then the confirmation rows, S-191).
 */

/**
 * Whether the batch may log a case: it holds no value Gas suggested, and (S-601) Gas does not ask whether its "C/S" was a
 * cesarean, which the check asks. Asked again under saveToLog's queue (`keep`).
 * S-209, S-244: never a case removed from the log or marked not theirs, so a list drawn before that cannot log it.
 */
export const batchKeep = (c: GasCase): boolean => !suggestedFields(c).length && !asksCategory(c) && !setAside(c);

/** The group split in two: `log`, the cases the batch logs; `check`, the cases with a suggestion it leaves for a look. */
export function batchSplit<T extends GasCase>(rows: readonly T[]): { log: T[]; check: T[] } {
  return { log: rows.filter(batchKeep), check: rows.filter((c) => !batchKeep(c)) };
}

/**
 * Where a case left for a look is checked: the wrap-up (/log, its sheet opened by a new `wrap` value, WrapUp.tsx) when
 * the resident logs for ACGME and every such case is one the wrap-up lists (the last seven days, not logged); otherwise
 * the first case's own page with its log sheet open (wrapUpFinishHref; that sheet marks every suggested value too,
 * S-191). `nonce` makes each tap a new `wrap` value, so a Log tab already mounted opens its sheet again.
 */
export function batchCheckHref(
  check: readonly GasCase[],
  all: readonly GasCase[],
  today: string,
  acgme: boolean,
  nonce: string,
) {
  const listed = new Set(wrapUpOpen(all, today).map((c) => c.id));
  if (acgme && check.length && check.every((c) => listed.has(c.id)))
    return { pathname: "/log" as const, params: { wrap: nonce } };
  return wrapUpFinishHref(check[0]?.id ?? "");
}

/** Where the receipt says the cases left for a look are: the wrap-up, or their case pages. */
export const batchCheckWhere = (toWrapUp: boolean, n: number): string =>
  toWrapUp
    ? `Check ${n === 1 ? "it" : "them"} in Wrap up on the Log tab.`
    : `Check ${n === 1 ? "it" : "each"} on its case page before logging.`;

/**
 * S-086 (critic, OR at 375 pt): the batch button's title in its two drawn parts. `head` is the button's one-line title;
 * `detail` ("Finish later for 1") is the caption drawn under it, set only when the batch logs every case of the group
 * (none left for a look) and some of them are logged to finish later. batchTitle joins the two, as it always did.
 */
export function batchParts(
  group: "today" | "earlier",
  total: number,
  log: number,
  check: number,
  later: number,
): { head: string; detail?: string } {
  if (!log) return { head: group === "today" ? `Check today's cases (${total})` : `Check earlier cases (${total})` };
  if (check)
    return {
      head:
        group === "today"
          ? `Log ${log} of today's cases · ${check} to check`
          : `Log ${log} earlier ${log === 1 ? "case" : "cases"} · ${check} to check`,
    };
  const head = group === "today" ? `Log all of today's cases (${total})` : `Log earlier cases (${total})`;
  return later ? { head, detail: `Finish later for ${later}` } : { head };
}

/**
 * The batch button's title, its spoken name. With nothing left for a look it is the title it always was ("Log all of
 * today's cases (2) · Finish later for 1"). Fix pass (design review): with some left, it names only the count it logs
 * and the count left, on one line ("Log 1 of today's cases · 1 to check"; "all" and the group's count are dropped,
 * since the tap logs fewer), and Finish later moves to the receipt (batchSaid). With none to log it only opens the
 * check. Built from batchParts: the drawn title is its head, with the Finish later clause as a caption under it.
 */
export function batchTitle(group: "today" | "earlier", total: number, log: number, check: number, later: number): string {
  const { head, detail } = batchParts(group, total, log, check, later);
  return detail ? `${head} · ${detail}` : head;
}

/**
 * The batch's receipt head. With nothing left for a look it is the line it always was ("Added 3 to your case log.");
 * otherwise it names both counts ("Logged 3 · 1 to check."), the cases logged to finish later (the clause the title
 * no longer carries) and where those left are checked.
 */
export function batchSaid(logged: number, check: number, toWrapUp: boolean, later = 0): string {
  if (!check) return `Added ${logged} to your case log.`;
  const finish = later ? ` · Finish later for ${later}` : "";
  return `Logged ${logged} · ${check} to check${finish}. ${batchCheckWhere(toWrapUp, check)}`;
}
