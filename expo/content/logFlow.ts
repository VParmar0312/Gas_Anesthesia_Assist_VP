/**
 * Ask-to-finish logging, the flow (S-005; ops/v3/fable/05-CASE-FLOW-SPEC.md §6.4, 04 §5.5–5.7). Pure helpers for
 * the sheet in features/LogFlow.tsx: which questions are in view, what the confirmation card lists, and what the
 * final button says. The questions themselves come from content/logQuestions.ts.
 */
import { countsTowardLabels } from "./acgme/explainLabels";
import { dayTitle } from "../utils/dayTitle";
import { owed, suggestedFields, type GasCase } from "./caseWorkspace";
import {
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
  /** Position of the first shown question among those still unanswered, for "1 of 3". */
  index: number;
  total: number;
  mode: "none" | "cards" | "form";
}

/** What the sheet shows, given the case as it is now and the fields the resident chose to skip for now. */
export function logStep(
  c: GasCase,
  context: LogContext,
  skipped: readonly LogField[],
  /** The layout the sheet opened with. It is kept, so answering the fourth-last question does not turn a form into cards. */
  started?: "cards" | "form",
): LogStep {
  const all = logQuestions(c, context);
  const open = all.filter((q) => !skipped.includes(q.field));
  // The form or cards choice is made on everything still unanswered, so skipping does not change the layout.
  const now = logMode(all);
  const mode = now === "none" ? now : (started ?? now);
  if (!open.length)
    return { stage: "confirm", shown: [], index: 0, total: all.length, mode };
  return {
    stage: "ask",
    shown: mode === "form" ? open : open.slice(0, 1),
    index: all.indexOf(open[0]),
    total: all.length,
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
}

/** U3.3 fix (rule 8): the day as Today's title writes it ("Sun 20 Dec"), the same on every phone language. */
const day = (iso: string) => dayTitle(iso);

/** Every ACGME field of the draft, in the form's order; nothing is hidden, an owed field says "Not set". */
export function confirmRows(c: GasCase): ConfirmRow[] {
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
    if (d.category)
      rows.push(row("category", "Category", d.category));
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
  /** Owed words, lower case, for "Still needs: …"; empty when the case is complete. */
  needs: string[];
  /** Faults no question can settle (a malformed label or date). */
  faults: string[];
  /** The one primary button. */
  action: string;
}

export function confirmSummary(c: GasCase): ConfirmSummary {
  const labels = countsTowardLabels(c.draft);
  const faults = unaskable(c);
  const needs = owed(c)
    .filter((w) => !faults.includes(w))
    .map((w) => w.toLowerCase());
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

/** The sheet's title: how many questions are left, or that the case is ready. */
export function logTitle(step: LogStep, logged: boolean): string {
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
 */
export function loggedMessage(
  s: Pick<ConfirmSummary, "needs" | "faults">,
  acgme: boolean,
  filing = false,
  fileFrom?: string,
): string {
  if (!acgme) return "Logged.";
  const owedNow = [...s.needs, ...s.faults];
  if (owedNow.length) return `Logged. Still needs: ${owedNow.join(", ")}.`;
  if (filing) return "Logged.";
  return fileFrom ? `Logged · can be filed from ${fileFrom}.` : "Logged · ready to file.";
}

/**
 * S-163: the Log tab's note after one tap finishes a To finish case where it stands. A case dated after today is not
 * in Ready to file, so the note ends with the filing screen's line instead ("Can be filed from Mon 21 Dec").
 */
export function finishedNote(caseId: string, value: string, fileFrom?: string): string {
  return `Finished ${caseId}: ${value}. ${fileFrom ? `${fileFrom}.` : "Ready to file."}`;
}
