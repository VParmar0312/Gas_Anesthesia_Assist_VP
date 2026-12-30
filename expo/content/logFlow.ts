/**
 * Ask-to-finish logging, the flow (S-005; ops/v3/fable/05-CASE-FLOW-SPEC.md §6.4, 04 §5.5–5.7). Pure helpers for
 * the sheet in features/LogFlow.tsx: which questions are in view, what the confirmation card lists, and what the
 * final button says. The questions themselves come from content/logQuestions.ts.
 */
import { countsTowardLabels } from "./acgme/explainLabels";
import { dayTitle } from "../utils/dayTitle";
import { caseProblems, inSentence, uniqueCaseId } from "./acgme/caseModel";
import { BY_WORD, CHECK_LIST } from "./acgme/filingScreen";
import { yearFault } from "./acgme/graduation";
import type { Residency } from "./acgme/pace";
import { DELETED_FROM_LOG, NO_ENTRY, WITHOUT_ENTRY } from "./acgme/trash";
import { asksCategory, deriveStatus, owed, suggestedFields, type GasCase } from "./caseWorkspace";
import {
  LOG_ORDER,
  logMode,
  logQuestions,
  unaskable,
  type LogContext,
  type LogField,
  type LogQuestion,
  SUGGESTABLE_FIELDS,
  type ReopenField,
} from "./logQuestions";

export interface LogStep {
  /** "ask": questions are in view. "confirm": nothing left to ask (answered or skipped). */
  stage: "ask" | "confirm";
  /** In view now: one card at a time for up to three questions, all of them as a form for four or more. */
  shown: LogQuestion[];
  /**
   * How many questions there are, for the title and the card alike (S-888, 36): one card at a time, all that this opening of the
   * sheet has asked, so after "1 of 2" comes "2 of 2"; in a form, those still unanswered. `index`: the place of the first shown.
   */
  index: number;
  total: number;
  /** Every question that this opening of the sheet has asked, answered or not, in their order. */
  asked: LogField[];
  mode: "none" | "cards" | "form";
}

/** What the sheet shows, given the case as it is now and the fields the resident chose to skip for now. */
export function logStep(
  c: GasCase,
  context: LogContext,
  skipped: readonly LogField[],
  /** The layout the sheet opened with. It is kept, so answering the fourth-last question does not turn a form into cards. */
  started?: "cards" | "form",
  /** `asked` as this gave it before the last answer. */
  before: readonly LogField[] = [],
): LogStep {
  const all = logQuestions(c, context);
  const fields = all.map((q) => q.field);
  const asked = [...before, ...fields.filter((f) => !before.includes(f))].sort((a, b) => LOG_ORDER.indexOf(a) - LOG_ORDER.indexOf(b));
  const open = all.filter((q) => !skipped.includes(q.field));
  // The form or cards choice is made on everything still unanswered, so skipping does not change the layout.
  const now = logMode(all);
  const mode = now === "none" ? now : (started ?? now);
  if (!open.length)
    return { stage: "confirm", shown: [], index: 0, total: all.length, asked, mode };
  return {
    stage: "ask",
    shown: mode === "form" ? open : open.slice(0, 1),
    index: (mode === "form" ? fields : asked).indexOf(open[0].field),
    total: mode === "form" ? all.length : asked.length,
    asked,
    mode,
  };
}

export interface ConfirmRow {
  /** U3.3: the field the row reopens when tapped (content/logQuestions.ts reopenQuestion). */
  field: ReopenField;
  label: string;
  value: string;
  /** Set while the value is still a suggestion the resident has not changed (D-51). */
  suggested?: true;
  /** The field is owed: the value is "Not set" and the row is drawn in the caution role. */
  missing?: true;
  /** S-239: what is wrong with the value, drawn under it (LogConfirmCard). */
  fault?: string;
}

/** U3.3 fix (rule 8): the day as Today's title writes it ("Sun 20 Dec"), the same on every phone language. */
const day = (iso: string) => dayTitle(iso);

/**
 * The ACGME fields the sheet changes, in the form's order; nothing is hidden, an owed field says "Not set". With the
 * residency, the year row says when the case's date falls in another year (S-239).
 */
export function confirmRows(c: GasCase, residency?: Residency): ConfirmRow[] {
  const d = c.draft;
  const missing = owed(c);
  const suggested = new Set<string>(suggestedFields(c));
  const row = (
    field: ReopenField,
    label: string,
    value: string | undefined,
    owedWord?: string,
  ): ConfirmRow => {
    const gone = (owedWord && missing.includes(owedWord)) || !value;
    const r: ConfirmRow = { field, label, value: gone ? "Not set" : value! };
    if (gone) r.missing = true;
    // The same fields the reopened question marks (logQuestions SUGGESTABLE_FIELDS); the site and date never are.
    else if (SUGGESTABLE_FIELDS.has(field) && suggested.has(field)) r.suggested = true;
    return r;
  };
  const rows = [
    row("date", "Date", day(d.date), "Case date"),
    row(
      "yearInProgram",
      "Year in program",
      String(d.yearInProgram),
      "Year in program",
    ),
    row("ageBand", "Age band", d.ageBand, "Patient age band"),
  ];
  const fault = yearFault(d, residency);
  if (fault) rows[1].fault = fault;
  if (d.kind === "procedure") {
    rows.push(
      row(
        "asa",
        "ASA",
        `${d.asa}${d.emergency ? "E" : ""}`,
        "ASA class",
      ),
      row(
        "anesthesia",
        "Anesthesia",
        d.anesthesia.join(", "),
        "Anesthesia type",
      ),
    );
    // S-300: neither is owed. The Category row is always there and opens both (reopenFields); life-threatening has a row
    // of its own only when it is set.
    rows.push(
      d.category
        ? row("category", "Category", d.category)
        : {
            field: "category",
            label: "Category",
            value: d.lifeThreatening === "None" ? "Add category or life-threatening" : "Add category",
          },
    );
    if (d.lifeThreatening !== "None")
      rows.push(row("lifeThreatening", "Life-threatening", d.lifeThreatening));
  } else rows.push(row("pain", "Pain entry", d.pain));
  rows.push(
    row("site", "Site", d.site.trim(), "Site"),
    row("attending", "Attending", d.attending.trim(), "Attending"),
  );
  return rows;
}

export interface ConfirmSummary {
  /** "Counts toward: A · B", or undefined when the case counts toward no minimum. */
  counts?: string;
  /** Owed words, as inSentence writes them, for "Still needs: …"; empty when the case is complete. */
  needs: string[];
  /** Faults no question can settle (a malformed label or date). */
  faults: string[];
  /** The one primary button. */
  action: string;
}

export function confirmSummary(c: GasCase): ConfirmSummary {
  const labels = countsTowardLabels(c.draft);
  const faults = unaskable(c);
  const needs = inSentence(owed(c).filter((w) => !faults.includes(w)));
  const s: ConfirmSummary = {
    needs,
    faults,
    action: c.loggedAt
      ? "Done"
      : needs.length || faults.length
        ? "Log it · finish later"
        : "Log case",
  };
  if (labels.length) s.counts = `Counts toward: ${labels.join(" · ")}`;
  return s;
}

/**
 * The sheet's title: how many questions there are, or that the case is ready. S-177 fix: while the entry shows a fault
 * no question settles (`faults`, a label that is not a Gas label), the title says there is something to fix, not
 * "Ready to log".
 */
export function logTitle(step: Pick<LogStep, "stage" | "total">, logged: boolean, faults = 0): string {
  if (step.stage === "confirm" && faults)
    return faults === 1 ? "One thing to fix" : `${faults} things to fix`;
  if (step.stage === "confirm")
    return logged ? "Your log entry" : "Ready to log";
  const n = step.total;
  return n === 1 ? "1 quick question" : `${n} quick questions`;
}

/**
 * U3.3 review fix (ADR-001): what an edited filed case says, the same words on the case page and in the log sheet. Gas
 * never edits, deletes or re-submits an ACGME entry, so the line says where the resident changes it.
 * U3.3 third fix pass (copy): one sentence, the same in both places (the case page's status row, the log sheet's
 * entry and the message on closing the sheet); the sheet's shorter second wording is gone.
 */
export const CHANGED_SINCE_FILING = "Changed since filing";
export const CHANGED_ON_ACGME =
  "Gas has not changed your ACGME entry; edit it in ACGME Case Logs to match.";

/**
 * U3.3 review fix: the message after the log sheet logs a case, before the count line. It says what happened and what
 * is next, and names no button that is not on screen. After "Log and file now" the filing screen is already open, so
 * the message says only that the case was logged. S-163: `fileFrom` is the day a case dated after today can be filed
 * ("Mon 21 Dec", as the filing screen writes it); such a case is not ready to file yet, so the message says when it is.
 * S-187: `filingKnown` is false until the filings store has loaded without an error; the message is then "Logged.".
 */
export function loggedMessage(
  s: Pick<ConfirmSummary, "needs" | "faults">,
  acgme: boolean,
  filing = false,
  fileFrom?: string,
  filingKnown = true,
): string {
  if (!acgme) return "Logged.";
  const owedNow = [...s.needs, ...s.faults];
  if (owedNow.length) return `Logged. Still needs: ${owedNow.join(", ")}.`;
  // S-187: while the filings store loads (or cannot be read) the case may already be on ACGME, so say nothing of filing.
  if (filing || !filingKnown) return "Logged.";
  return fileFrom ? `Logged · can be filed from ${fileFrom}.` : "Logged · ready to file.";
}

/**
 * S-163: the Log tab's note after one tap finishes a To finish case where it stands. A case dated after today is not
 * in Ready to file, so the note ends with the filing screen's line instead ("Can be filed from Mon 21 Dec"), as a held
 * case's does (S-238, CHECK_LIST) and one on ACGME by the resident's word (S-351, BY_WORD).
 */
export function finishedNote(caseId: string, value: string, fileFrom?: string): string {
  return `Finished ${caseId}: ${value}. ${fileFrom ? `${fileFrom}.` : "Ready to file."}`;
}

/**
 * S-177: the case's label is not a Gas label (G- and five characters), the one fault the log sheet's questions cannot
 * settle on their own; the sheet offers a new label for it. The test is caseProblems' own (content/acgme/caseModel.ts).
 */
export function labelFault(c: GasCase): boolean {
  return caseProblems(c.draft).some(isLabelFault);
}

/** S-177 fix: caseProblems' label fault, the one the log sheet draws under its Case ID row (LogConfirmCard `rows`). */
export const isLabelFault = (fault: string) => fault.startsWith("Case ID");

/** S-177 fix (copy): what fixes the label, in sentence case; the fault itself is never lowercased into a list. */
export const NEW_LABEL_STEP = "make a new Gas label (G- and five characters)";

/** What the log sheet will ask: what is owed, and (S-601) the category where a "C/S" may be a cesarean. */
const toAsk = (c: GasCase) => [...owed(c).filter((w) => !isLabelFault(w)), ...(asksCategory(c) ? ["Procedure category"] : [])];

/**
 * S-177 fix (copy): the case page's line on what logging still needs. The questions the sheet will ask are listed in
 * lower case, as before; a label that is not a Gas label is said apart, as the step that fixes it, in its own case.
 * Empty when nothing is owed.
 */
export function owedLine(c: GasCase): string {
  const asks = inSentence(toAsk(c)).join(", ");
  const label = labelFault(c);
  if (!c.loggedAt)
    return [
      asks ? `When you log it, Gas will ask for: ${asks}.` : "",
      label ? `Before you log it: ${NEW_LABEL_STEP}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
  if (!asks && !label) return "";
  if (!label) return `In your case log; ${asks} still owed before it can be filed.`;
  return asks
    ? `In your case log; ${asks} still owed, and ${NEW_LABEL_STEP}, before it can be filed.`
    : `In your case log. Before it can be filed: ${NEW_LABEL_STEP}.`;
}

/**
 * S-238: owedLine for a held case whose label is not a Gas label. It may be on ACGME under that label, so the list is
 * checked before the label changes, and the check needs the case in the log.
 */
export function heldLabelLine(c: GasCase): string {
  const asks = inSentence(toAsk(c)).join(", ");
  if (c.loggedAt)
    return `In your case log${asks ? `; ${asks} still owed` : ""}. ${CHECK_LIST}, then ${NEW_LABEL_STEP}.`;
  return `${asks ? `When you log it, Gas will ask for: ${asks}. ` : ""}Log it and check your ACGME list before you ${NEW_LABEL_STEP}.`;
}

/** S-351: owedLine for a logged case that is on ACGME by the resident's word: what is owed finishes it, not files it. */
export function byWordLine(c: GasCase): string {
  const asks = inSentence(toAsk(c)).join(", ");
  return `In your case log${asks ? `; ${asks} still owed` : ""}. ${BY_WORD}.${labelFault(c) ? ` To finish it, ${NEW_LABEL_STEP}.` : ""}`;
}

/**
 * S-175 fix (states): the case was logged, and its log row was deleted from the Log tab (its page's logged state was
 * cleared by deleteLogged). Logging it again or Restore sets loggedAt, which ends this. S-536: so does a backup of such a
 * case, once logged again, that came without its log entry, or lost it (S-562): the last of these lines counts.
 */
export function removedFromLog(c: GasCase): boolean {
  const why = c.history.filter((h) => [DELETED_FROM_LOG, WITHOUT_ENTRY, NO_ENTRY].includes(h.added)).at(-1);
  return !c.loggedAt && why?.added === DELETED_FROM_LOG;
}

/** S-244: marked "Not my case". Logged wins: an older build shows a marked case as open and can log it. */
export const isNotMine = (c: GasCase): boolean => !c.loggedAt && !!c.notMine;

/** Not logged, and not waiting to be: in Plan, and in no wrap-up, batch, reminder or list of what is next. */
export const setAside = (c: GasCase): boolean => removedFromLog(c) || isNotMine(c);

/**
 * S-175 fix (states): the case page's line for such a case. While the entry is still in Trash the page offers it back
 * (RESTORE_FROM_TRASH, fix 2), so the line says what each choice does; after that, only logging it again is left.
 */
export function removedLine(inTrash: boolean): string {
  return inTrash
    ? "Removed from your case log. Restore it to keep the original entry, or log it again as new."
    : "Removed from your case log. Log it again to count it.";
}

/** S-175 fix 2: the case page's row that puts the deleted entry back, and what it says once it has. */
export const RESTORE_FROM_TRASH = "Restore from Trash";
export const RESTORED_MESSAGE = "Restored to your case log.";

/**
 * S-177: the case with a new random Gas label not in `taken` (labels in the log, the workspace and the trash). The label
 * is random, so it identifies no patient (D-07); the history line never repeats the old label.
 */
export function relabel(
  c: GasCase,
  taken: Iterable<string>,
  now: Date,
  random?: () => number,
): GasCase {
  const at = now.toISOString();
  const next: GasCase = {
    ...c,
    draft: { ...c.draft, caseId: uniqueCaseId(new Set(taken), random) },
    updatedAt: at,
    history: [...c.history, { at, input: "manual", added: "new Gas label" }],
  };
  return { ...next, status: deriveStatus(next) };
}
