/**
 * U3.5 (S-007): the Log tab's three lists as a pure model. To finish holds every case still owing a field or carrying
 * a check from the older log; Ready to file is the filing queue (readyToFile, D-26, D-49); Logged is every case,
 * newest first. Each case is drawn with the Flowline case card (components/flow/CaseCard.tsx), which takes display
 * strings only: when, a title, up to four facts and what the case still owes or what is next.
 */
import { caseProblems, type AcgmeCase } from "../../content/acgme/caseModel";
import type { FilingState } from "../../content/acgme/filingStatus";
import { notYetFileable, readyToFile, type Reviews } from "../../content/acgme/batch";
import { fileFromLine } from "../../content/acgme/filingScreen";
import { localDate } from "../../content/serviceDay";
import type { CaseStage } from "../../components/flow/model";
import { dayTitle } from "../../utils/dayTitle";
import { isSample, SAMPLE_ROW } from "../../content/sample";
import { unbreakable } from "../../utils/highlight";

/** The one queue name, on the Log tab, Weekly review and the case page (U3.5 microcopy). */
export const READY_TO_FILE = "Ready to file";

export type CaseCardText = {
  caseId: string;
  title: string;
  when: string;
  facts: string[];
  stage: CaseStage;
  owed: string[];
  next?: string;
};

/** The card's title: the private label when there is one, else the category, the technique or the pain entry. */
export function cardTitle(c: AcgmeCase): string {
  if (c.procedure?.trim()) return c.procedure.trim();
  if (c.kind === "pain") return c.pain || "Pain entry";
  return c.category || c.anesthesia.join(" + ") || "Case";
}

/** Up to three facts the title does not already say, then the case ID (the ID is always the last fact). */
export function cardFacts(c: AcgmeCase): string[] {
  const title = cardTitle(c);
  const core =
    c.kind === "pain"
      ? [c.ageBand]
      : [c.anesthesia.join(" + "), c.ageBand, `ASA ${c.asa}${c.emergency ? "E" : ""}`];
  return [...core.filter((f) => f && f !== title).slice(0, 3), c.caseId];
}

function card(c: AcgmeCase, stage: CaseStage, next?: string): CaseCardText {
  return {
    caseId: c.caseId,
    title: cardTitle(c),
    when: dayTitle(c.date),
    facts: cardFacts(c),
    stage,
    owed: stage === "toFinish" ? caseProblems(c) : [],
    next,
  };
}

/** To finish: a case saved with fields owed, or carried over from the older log to check (D-03). Oldest first. */
export function toFinishCases(cases: readonly AcgmeCase[]): AcgmeCase[] {
  return cases.filter((c) => (c.reconcile ?? []).length > 0);
}

export function toFinishCard(c: AcgmeCase): CaseCardText {
  // A carried-over case owes nothing the form needs; its card says what the tap does instead of a "Needs" line.
  return card(c, "toFinish", "check the details carried over, then save");
}

/** Ready to file: empty until the filing receipts and the review list are both known (reviews null while loading). */
export function readyCases(
  cases: AcgmeCase[],
  states: Record<string, FilingState>,
  reviews: Reviews | null | undefined,
): AcgmeCase[] {
  return reviews ? readyToFile(cases, states, reviews) : [];
}

/** S-253: the heading over cases sent to ACGME and not read back yet; only the resident can settle one, so it says
 * what to do. Short words, so none breaks at AX5 on an SE. */
export const WAITING = "Confirm on ACGME";

/** S-253: submitted and not yet seen on the ACGME list (D-13), oldest first. Never in Ready to file or Submit all. */
export function waitingCases(
  cases: readonly AcgmeCase[],
  states: Record<string, FilingState>,
): AcgmeCase[] {
  return cases
    .filter((c) => !isSample(c) && states[c.caseId]?.status === "submitted")
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The Logged card, saying the case was already sent, with its case ID kept on one line when its facts wrap (S-253). */
export function waitingCard(c: AcgmeCase): CaseCardText {
  const sent = loggedCard(c, "submitted", false, true);
  return {
    ...sent,
    next: "check that ACGME received it",
    facts: sent.facts.map((f) => (f === c.caseId ? unbreakable(f) : f)),
  };
}

export function readyCard(c: AcgmeCase): CaseCardText {
  // The queue's card keeps to what the resident matches on ACGME's form; the case ID is on the filing screen.
  const ready = card(c, "ready", "file on ACGME");
  return { ...ready, facts: ready.facts.filter((f) => f !== c.caseId) };
}

/**
 * A Logged card: what the case's filing state says next. Gas never edits, deletes or re-submits an ACGME entry
 * (ADR-001): a changed case says how to review the existing entry and never goes back to filing. S-163: a complete case
 * dated after `today` (the phone's clock unless given) is not in Ready to file, so its card has the neutral rail and
 * says when it can be filed, in the filing screen's words.
 */
export function loggedCard(
  c: AcgmeCase,
  status: FilingState["status"] | undefined,
  inPreparation: boolean,
  acgme: boolean,
  today: string = localDate(),
): CaseCardText {
  // The welcome sample is never filed: no filing rail, and its next line is the sample's one wording (U3.7, S-083).
  if (isSample(c)) return card(c, "planned", acgme ? SAMPLE_ROW : undefined);
  if (!acgme) return card(c, "planned");
  if (status === "changed")
    // Neutral, not the filed (success) rail: the entry on ACGME no longer matches this case.
    return card(c, "planned", "changed since filing. Review the existing entry on ACGME.");
  if (status === "filed") return card(c, "filed", "filed on ACGME");
  if (status === "submitted") return card(c, "ready", "confirm on ACGME");
  if (inPreparation) return card(c, "preparing", "finish in preparation");
  if ((c.reconcile ?? []).length) return toFinishCard(c);
  if (caseProblems(c).length) return card(c, "toFinish");
  if (notYetFileable(c, today)) {
    const from = fileFromLine(c.date, today);
    return card(c, "planned", from.charAt(0).toLowerCase() + from.slice(1));
  }
  return card(c, "ready", "file on ACGME");
}

/** Where a tap on a Logged card goes (CaseList's openCase). */
export type OpenTarget =
  | { to: "case"; id: string }
  | { to: "review" }
  | { to: "file" }
  | null;

/**
 * What the case needs next: its preparation, the confirm sheet for a case carried over from the older log (or every
 * case of a student's log), or its filing screen (filed and changed cases show their entry there and never re-enter
 * filing, ADR-001). A student gets no filing (B-18a): a student's case opens the confirm sheet, else nothing, never the
 * filing screen. The welcome sample never goes to the filing screen or the confirm sheet (U3.7): the sheet prints a
 * "Counts toward" line, and the sample never counts. Opening the sample's preparation is new in U3.5 (before it the
 * sample's row had no tap); it is harmless, because the case page treats the sample as any other case. Without a
 * preparation the sample opens nothing.
 */
export function openTarget(
  c: AcgmeCase,
  f: { status?: FilingState["status"]; preparation?: string } | null,
  acgme: boolean,
  hasQuick: boolean,
): OpenTarget {
  if (f?.preparation && f.status !== "submitted") return { to: "case", id: f.preparation };
  if (isSample(c)) return null;
  if (!acgme) return hasQuick ? { to: "review" } : null;
  const unconfirmed = (c.reconcile ?? []).length > 0 && f?.status !== "submitted";
  if (hasQuick && unconfirmed) return { to: "review" };
  return { to: "file" };
}
