/**
 * S-005 (packet 005): ask-to-finish logging. One sheet asks only for what the ACGME draft still owes, as one-tap
 * questions (one card at a time for up to three, together for four or more), then shows every field and what the
 * case counts toward, with one button. Answers are saved as they are given, so closing the sheet loses nothing.
 * Gas never fills an ACGME field by itself here (E-27, D-22); a logged case is filed only by the resident (D-13).
 */
import React, { useState } from "react";
import { AsyncButton, Button, Check, Notice } from "../components/ui";
import { LogConfirmCard, QuestionCard } from "../components/flow";
import { CaseEditorSheet } from "./CaseEditorSheet";
import { acgmeCaseStore, useStore, workspaceStore } from "../services/data";
import { editCaseFields, saveToLog } from "../services/workspaceLog";
import { feel } from "../services/haptics";
import { useCountLine, withCount } from "./log/useCountLine";
import { knownValues } from "../content/acgme/quickLog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import type { GasCase } from "../content/caseWorkspace";
import { answerLogQuestion, type LogField } from "../content/logQuestions";
import {
  confirmRows,
  confirmSummary,
  logStep,
  logTitle,
} from "../content/logFlow";
import { typedProblem } from "../content/typedFields";

export function LogFlow({
  c,
  acgme,
  onClose,
}: {
  c: GasCase;
  /** False for a role that keeps a private log only: the card then does not speak of filing. */
  acgme: boolean;
  /** Called with what to say on the page ("Logged."), or nothing when the sheet was only closed. */
  onClose: (said?: string) => void;
}) {
  const { data: log } = useStore(acgmeCaseStore);
  const countLine = useCountLine();
  const [skipped, setSkipped] = useState<LogField[]>([]);
  const [failed, setFailed] = useState(false);
  const context = {
    attendings: knownValues(log, "attending"),
    sites: knownValues(log, "site"),
  };
  const [started] = useState(() => {
    const m = logStep(c, context, []).mode;
    return m === "none" ? undefined : m;
  });
  const step = logStep(c, context, skipped, started);
  const summary = confirmSummary(c);
  const save = (change: (x: GasCase) => GasCase, fields: string[]) => {
    setFailed(false);
    return editCaseFields(
      workspaceStore,
      acgmeCaseStore,
      c.id,
      change,
      fields,
    ).catch(() => setFailed(true));
  };
  const answer = (field: LogField, values: string[]) => {
    feel("answerChosen");
    void save((x) => answerLogQuestion(x, field, values, new Date()), [field]);
  };
  const finish = async () => {
    let line: string | null = null;
    if (!c.loggedAt) {
      const result = await saveToLog(
        workspaceStore,
        acgmeCaseStore,
        [c.id],
        new Date(),
        summary.needs.length || summary.faults.length
          ? "finish-later"
          : "ready",
      );
      feel("caseSaved");
      // S-007: the counts this save moved, as on the Quick Log.
      line = acgme ? countLine(result.before, result.log) : null;
    }
    onClose(
      withCount(
        !acgme
          ? "Logged."
          : summary.needs.length || summary.faults.length
            ? `Logged. Still needs: ${[...summary.needs, ...summary.faults].join(", ")}.`
            : "Logged. Ready to file with File all ready.",
        line,
      ),
    );
  };
  return (
    <CaseEditorSheet
      title={logTitle(step, !!c.loggedAt)}
      dirty={false}
      onCancel={() => onClose()}
      actions={
        step.stage === "confirm" ? (
          <AsyncButton title={summary.action} action={finish} />
        ) : undefined
      }
    >
      {failed ? (
        <Notice error>Could not save this answer. Try again.</Notice>
      ) : null}
      {step.stage === "ask" ? (
        step.shown.map((q) => (
          <QuestionCard
            key={q.field}
            q={q}
            position={
              step.mode === "cards" && step.total > 1
                ? `${step.index + 1} of ${step.total}`
                : undefined
            }
            onAnswer={(values) => answer(q.field, values)}
            onSkip={() => setSkipped((s) => [...s, q.field])}
            problem={typedProblem}
          />
        ))
      ) : (
        <>
          <LogConfirmCard
            title={c.draft.procedure?.trim() || "This case"}
            rows={confirmRows(c)}
            counts={acgme ? summary.counts : undefined}
            needs={summary.needs}
            faults={summary.faults}
          />
          {c.draft.kind === "procedure" ? (
            <Check
              label="Emergency"
              checked={c.draft.emergency}
              onPress={() =>
                void save(
                  (x) =>
                    x.draft.kind === "procedure"
                      ? {
                          ...x,
                          draft: {
                            ...x.draft,
                            emergency: !x.draft.emergency,
                          } as AcgmeCase,
                          updatedAt: new Date().toISOString(),
                        }
                      : x,
                  ["emergency"],
                )
              }
            />
          ) : null}
          {skipped.length ? (
            <Button
              title={`Answer the ${skipped.length} skipped`}
              subtle
              onPress={() => setSkipped([])}
            />
          ) : null}
        </>
      )}
    </CaseEditorSheet>
  );
}
