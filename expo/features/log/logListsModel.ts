/**
 * U3.5 (S-007): the Log tab's three lists as a pure model. To finish holds every case still owing a field or carrying
 * a check from the older log; Ready to file is the filing queue (readyToFile, D-26, D-49); Logged is every case,
 * newest first. Each case is drawn with the Flowline case card (components/flow/CaseCard.tsx), which takes display
 * strings only: when, a title, up to four facts and what the case still owes or what is next.
 */
import { caseProblems, FINISH, type AcgmeCase } from "../../content/acgme/caseModel";
import { isByWord, isHeld, type FilingState } from "../../content/acgme/filingStatus";
import { needsReview, notYetFileable, readyToFile, type Reviews } from "../../content/acgme/batch";
import { BY_WORD, fileFromLine } from "../../content/acgme/filingScreen";
import { localDate } from "../../content/serviceDay";
import type { CaseStage } from "../../components/flow/model";
import { rowOwes, toFinish } from "../../content/todayCases";
import { knownFacts, owed, type GasCase } from "../../content/caseWorkspace";
import { dayTitle, dayTitleIn } from "../../utils/dayTitle";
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
  /** S-325: `next` says how the case stands ("Filed on ACGME"), not what to do, so the card writes it without "Next:". */
  standing?: boolean;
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
  // S-377: an ASA class or age band the case still owes is not printed (givenCases leaves it empty).
  const { asa, ageBand } = knownFacts(c);
  const core = c.kind === "pain" ? [ageBand] : [c.anesthesia.join(" + "), ageBand, asa];
  return [...core.filter((f) => f && f !== title).slice(0, 3), c.caseId];
}

/** One case on one line, its day in words (S-517). `owes`: what is still to set is said too, the ASA class as well (S-462). */
export function factsLine(c: AcgmeCase, today: string, owes = true): string {
  const { asa, ageBand } = knownFacts(c);
  return [
    c.date && dayTitleIn(c.date, today),
    ageBand || (owes && "age band to set"),
    asa || (owes && c.kind === "procedure" && "ASA class to set"),
    c.kind === "procedure" ? c.anesthesia.join(" + ") || "technique to set" : null,
    c.kind === "procedure" ? c.category : null,
    c.attending || (owes && "attending to set"),
    c.site || (owes && "site to set"),
  ]
    .filter(Boolean)
    .join(" · ");
}

/** S-309: given `today`, the day carries its year when it is not this one. */
function card(c: AcgmeCase, stage: CaseStage, next?: string, today?: string): CaseCardText {
  return {
    caseId: c.caseId,
    title: cardTitle(c),
    when: today ? dayTitleIn(c.date, today) : dayTitle(c.date),
    facts: cardFacts(c),
    stage,
    owed: stage === "toFinish" ? caseProblems(c) : [],
    next,
  };
}

/** The page of a logged case, for one that has a page: it is corrected there, so page and log never differ. */
export const pageOf = (c: AcgmeCase, work: readonly GasCase[]): GasCase | undefined =>
  work.find((w) => w.draft.caseId === c.caseId);

/**
 * S-376, S-456: the page a logged case is finished on, for as long as that page owes anything. A case with an import's
 * notes, or whose row alone owes something, is settled whole on the confirm sheet, which writes to its page too.
 */
export function finishPage(c: AcgmeCase, work: readonly GasCase[]): GasCase | undefined {
  const page = pageOf(c, work);
  if (c.reconcile?.some((n) => !n.startsWith(FINISH))) return undefined;
  return page && (owed(page).length || !(c.reconcile?.length || caseProblems(c).length)) ? page : undefined;
}

/**
 * To finish: the logged cases Today and Weekly review count (S-303: content/todayCases.ts toFinish is the one rule), in
 * the order they were logged.
 */
export function toFinishCases(
  cases: AcgmeCase[],
  work: GasCase[] = [],
  states: Record<string, FilingState> = {},
): AcgmeCase[] {
  const label = new Map(work.map((w) => [w.id, w.draft.caseId]));
  const pages = new Set(toFinish(work, [], states).map((f) => label.get(f.id)));
  return cases.filter((c) => pages.has(c.caseId) || toFinish([], [c], states).length > 0);
}

export function toFinishCard(c: AcgmeCase, today?: string): CaseCardText {
  // A carried-over case owes nothing the form needs; its card says what the tap does instead of a "Needs" line.
  const next = c.reconcile?.length ? "check the details carried over, then save" : "confirm the details on its case page";
  return card(c, "toFinish", next, today);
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
  return wholeId(c, { ...loggedCard(c, "submitted", false, true), next: "check that ACGME received it" });
}

const wholeId = (c: AcgmeCase, on: CaseCardText): CaseCardText => ({
  ...on,
  facts: on.facts.map((f) => (f === c.caseId ? unbreakable(f) : f)),
});

/**
 * S-238: held (a backup or a reset) and otherwise ready, oldest first: to look for on the ACGME list before filing. One
 * that owes a field stays in To finish, and one dated after today waits for its day, as with Ready to file.
 */
export function heldCases(
  cases: readonly AcgmeCase[],
  states: Record<string, FilingState>,
  reviews: Reviews,
  today: string = localDate(),
): AcgmeCase[] {
  return cases
    .filter(
      (c) =>
        !isSample(c) &&
        isHeld(states[c.caseId]) &&
        !notYetFileable(c, today) &&
        !needsReview(c, reviews) &&
        !caseProblems(c).length,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The Logged card, with the case ID to look for kept whole. */
export const heldCard = (c: AcgmeCase, today?: string): CaseCardText =>
  wholeId(c, loggedCard(c, "held", false, true, today));

export function readyCard(c: AcgmeCase, today?: string): CaseCardText {
  // The queue's card keeps to what the resident matches on ACGME's form; the case ID is on the filing screen.
  const ready = card(c, "ready", "file on ACGME", today);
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
  const at = (stage: CaseStage, next?: string) => card(c, stage, next, today);
  // The welcome sample is never filed: no filing rail, and its next line is the sample's one wording (U3.7, S-083).
  if (isSample(c)) return at("planned", acgme ? SAMPLE_ROW : undefined);
  if (!acgme) return at("planned");
  if (status === "changed")
    // Neutral, not the filed (success) rail: the entry on ACGME no longer matches this case.
    return { ...at("planned", "Changed since filing. Review the existing entry on ACGME."), standing: true };
  if (status === "filed") return { ...at("filed", "Filed on ACGME"), standing: true };
  if (status === "submitted") return at("ready", "confirm on ACGME");
  if (inPreparation) return at("preparing", "finish in preparation");
  // S-351: neutral, as a changed case; green is for a case Gas read on the list.
  if (isByWord({ status }) && !rowOwes(c, { status })) return { ...at("planned", BY_WORD), standing: true };
  if ((c.reconcile ?? []).length) return toFinishCard(c, today);
  if (caseProblems(c).length) return at("toFinish");
  if (notYetFileable(c, today)) {
    const from = fileFromLine(c.date, today);
    return at("planned", from.charAt(0).toLowerCase() + from.slice(1));
  }
  if (isHeld({ status })) return at("planned", "check your ACGME list");
  return at("ready", "file on ACGME");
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

/**
 * S-302: whether a Logged row offers Edit. A tap on a complete case opens its filing screen, so a wrong value needs its
 * own way in. S-397: so does one read on ACGME's list, where the edit changes Gas's copy only and the case reads Changed
 * since filing. Not while its entry is still looked for (submitted, held) or the filing record is unknown, and never the
 * sample.
 */
export function offersEdit(
  c: AcgmeCase,
  f: { status?: FilingState["status"]; preparation?: string } | null,
  acgme: boolean,
  hasQuick: boolean,
): boolean {
  if (!f || f.status === "submitted" || isHeld(f)) return false;
  return hasQuick && openTarget(c, f, acgme, hasQuick)?.to === "file";
}
