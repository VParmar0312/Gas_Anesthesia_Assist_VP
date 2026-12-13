/**
 * Ask-to-finish logging, the flow (S-005; ops/v3/fable/05-CASE-FLOW-SPEC.md §6.4, 04 §5.5–5.7). Pure helpers for
 * the sheet in features/LogFlow.tsx: which questions are in view, what the confirmation card lists, and what the
 * final button says. The questions themselves come from content/logQuestions.ts.
 */
import { countsTowardLabels } from "./acgme/explainLabels";
import { owed, suggestedFields, type GasCase } from "./caseWorkspace";
import {
  logMode,
  logQuestions,
  unaskable,
  type LogContext,
  type LogField,
  type LogQuestion,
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
  label: string;
  value: string;
  /** Set while the value is still a suggestion the resident has not changed (D-51). */
  suggested?: true;
  /** The field is owed: the value is "Not set" and the row is drawn in the caution role. */
  missing?: true;
}

const day = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
};

/** Every ACGME field of the draft, in the form's order; nothing is hidden, an owed field says "Not set". */
export function confirmRows(c: GasCase): ConfirmRow[] {
  const d = c.draft;
  const missing = owed(c);
  const suggested = new Set<string>(suggestedFields(c));
  const row = (
    label: string,
    value: string | undefined,
    owedWord?: string,
    field?: string,
  ): ConfirmRow => {
    const gone = (owedWord && missing.includes(owedWord)) || !value;
    const r: ConfirmRow = { label, value: gone ? "Not set" : value! };
    if (gone) r.missing = true;
    else if (field && suggested.has(field)) r.suggested = true;
    return r;
  };
  const rows = [
    row("Date", day(d.date), "Case date"),
    row("Year in program", String(d.yearInProgram), "Year in program"),
    row("Age band", d.ageBand, "Patient age band", "ageBand"),
  ];
  if (d.kind === "procedure") {
    rows.push(
      row("ASA", `${d.asa}${d.emergency ? "E" : ""}`, "ASA class", "asa"),
      row(
        "Anesthesia",
        d.anesthesia.join(", "),
        "Anesthesia type",
        "anesthesia",
      ),
    );
    if (d.category)
      rows.push(row("Category", d.category, undefined, "category"));
  } else rows.push(row("Pain entry", d.pain));
  rows.push(
    row("Site", d.site.trim(), "Site"),
    row("Attending", d.attending.trim(), "Attending", "attending"),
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
