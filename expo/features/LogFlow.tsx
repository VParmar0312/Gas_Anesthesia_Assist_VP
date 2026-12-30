/**
 * S-005 (packet 005): ask-to-finish logging. One sheet asks only for what the ACGME draft still owes, as one-tap
 * questions (one card at a time for up to three, together for four or more), then shows every field and what the
 * case counts toward, with one button. Answers are saved as they are given. S-892: what is typed and not sent, or half
 * chosen, is no answer yet: Close asks before it is lost, and Crisis and the app lock keep it (content/answerHold.ts).
 * Gas never fills an ACGME field by itself here (E-27, D-22); a logged case is filed only by the resident (D-13).
 *
 * U3.3 (S-005, S-102): every row of the entry reopens its question in the same sheet; the answer goes back to the
 * entry. "Log and file now" logs the case and opens its filing screen in the same tap, offered only when the case can
 * be filed now (canFileNow). An edit to a filed case changes Gas's copy only: it shows as changed since filing and never
 * returns to Ready to file or Submit all (ADR-001); the resident edits the ACGME entry on ACGME.
 *
 * C3.4 (Advance): once an answer is saved its question leaves and the next one, or the entry, rises, and VoiceOver is moved to
 * it. While VoiceOver runs nothing moves. Four questions or more are one form: an answered one leaves at once and the rest
 * close up, as a fold does, so no question is ever drawn over another.
 *
 * S-887: each question, and the entry, starts at the top of the sheet, however far down the one before it was answered. So does
 * the entry after a reopened row: the answer may have changed what is owed or faulty above that row.
 */
import React, { useState, useSyncExternalStore } from "react";
import { useRouter } from "expo-router";
import { View, useWindowDimensions } from "react-native";
import { AsyncButton, Button, MotionAdvance, Notice, Txt } from "../components/ui";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { spot } from "../utils/tapGuard";
import { useScreenReader } from "../components/ui/useScreenReader";
import { LogConfirmCard, QuestionCard } from "../components/flow";
import { rowFill, space } from "../constants/theme";
import { CaseEditorSheet } from "./CaseEditorSheet";
import { acgmeCaseStore, caseRecords, filingStore, homeResidency, maybeSent, trashStore, useStore, workspaceStore } from "../services/data";
import { editCaseFields, NOT_CHANGED, saveToLog, writeWords } from "../services/workspaceLog";
import { feel } from "../services/haptics";
import { useCountLine, withCount } from "./log/useCountLine";
import { useKnownNames } from "./log/useKnownNames";
import { useReadNext } from "./log/useReadNext";
import { afterLog } from "../services/afterLog";
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isWordField } from "../content/acgme/caseWords";
import type { GasCase } from "../content/caseWorkspace";
import { answerHold, type HalfAnswer, isUnsent } from "../content/answerHold";
import {
  answerLogQuestion,
  changeLogAnswer,
  reopenFields,
  reopenProblem,
  reopenQuestion,
  savedFields,
  type LogField,
  type EntryField,
} from "../content/logQuestions";
import { canFileNow, notYetFileable, requiredReviews } from "../content/acgme/batch";
import { fileDay } from "../content/acgme/filingScreen";
import { isHeld, isSent, mayBeOffered } from "../content/acgme/filingStatus";
import { currentFilings } from "../content/acgme/currentFilings";
import { useCurrentFilings } from "./filing/useCurrentFilings";
import { useFilingReviews } from "./filing/useFilingReviews";
import { useLocalDay } from "../services/useServiceDay";
import {
  CHANGED_ON_ACGME,
  CHANGED_SINCE_FILING,
  confirmSummary,
  isLabelFault,
  labelFault,
  loggedMessage,
  logStep,
  logTitle,
  relabel,
  removedFromLog,
} from "../content/logFlow";
import { typedProblem } from "../content/typedFields";
import { logSheetRows } from "./log/wrapUpValues";

/** The name a reopened row's question is known by, here and where its half answer is held. */
const changing = (field: string) => `change-${field}`;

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
  const [failed, setFailed] = useState("");
  // U3.3: the field whose question a tapped row reopened; null shows the entry.
  const [editing, setEditing] = useState<EntryField | null>(null);
  // S-887: how far down the entry must be seen, and how tall the refusal over it is.
  const [seenTo, setSeenTo] = useState<number | null>(null);
  const [refusal, setRefusal] = useState(0);
  // S-892: what is typed and not sent; what an earlier opening left goes with its half hour.
  useState(() => answerHold.forgetLapsed());
  useSyncExternalStore(answerHold.subscribe, answerHold.snapshot);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  const today = useLocalDay();
  const filings = useCurrentFilings();
  const reviews = useFilingReviews();
  const caseId = c.draft.caseId;
  const filingStatus = filings.data[caseId]?.status;
  const sent = !!c.loggedAt && isSent({ status: filingStatus });
  const changed = sent && filingStatus === "changed";
  // S-187: until the filings store has loaded without an error, a logged case may already be on ACGME; `sent` cannot
  // tell yet, so nothing below says it is ready to file.
  const known = filings.loaded && !filings.error;
  // S-523: its airway, line and monitor words can change only while it is not, and cannot be, on ACGME.
  const wordsOpen = known && !c.filedAt && mayBeOffered({ status: filingStatus });
  const context = useKnownNames(log);
  const [started] = useState(() => {
    const m = logStep(c, context, []).mode;
    return m === "none" ? undefined : m;
  });
  // S-888 (36): every question of this opening, so the title and the card count the same ones.
  const [asked, setAsked] = useState<readonly LogField[]>([]);
  const step = logStep(c, context, skipped, started, asked);
  if (step.asked.length !== asked.length) setAsked(step.asked);
  const summary = confirmSummary(c);
  const save = (
    change: (x: GasCase) => GasCase,
    fields: Parameters<typeof editCaseFields>[3],
  ) => {
    setFailed("");
    return editCaseFields(
      caseRecords,
      c.id,
      change,
      fields,
      maybeSent,
    ).then(
      () => true,
      () => {
        setFailed("Could not save this answer. Try again.");
        return false;
      },
    );
  };
  /** The answer is sent, so nothing of it is held; one the phone refused is, as it was. */
  const sending = (question: string, saved: () => Promise<boolean>) => {
    const was = answerHold.get(c.id, question);
    answerHold.drop(c.id, question);
    void saved().then((done) => {
      if (!done && was) answerHold.put(c.id, question, was);
    });
  };
  const answer = (field: LogField, values: string[]) => {
    feel("answerChosen");
    const at = new Date();
    const to = (x: GasCase) => answerLogQuestion(x, field, values, at);
    sending(field, () => save(to, (before, after) => savedFields(field, before, after)));
  };
  const change = (field: EntryField, values: string[]) => {
    feel("answerChosen");
    setEditing(null);
    const at = new Date();
    if (isWordField(field)) {
      setFailed("");
      return sending(changing(field), () =>
        writeWords(caseRecords, caseId, field, values, maybeSent, at).then(
          (done) => {
            if (!done) setFailed(NOT_CHANGED);
            return !!done;
          },
          () => {
            setFailed("Could not save this answer. Try again.");
            return false;
          },
        ),
      );
    }
    const to = (x: GasCase) => changeLogAnswer(x, field, values, at, homeResidency());
    sending(changing(field), () => save(to, (before, after) => savedFields(field, before, after)));
  };
  // "Log and file now" is offered only for a complete case that would be in Ready to file the moment it is logged.
  const fileable =
    acgme &&
    !c.loggedAt &&
    !summary.needs.length &&
    !summary.faults.length &&
    filings.loaded &&
    !filings.error &&
    canFileNow(c.draft, filings.data, reviews);
  /** `file`: open the filing screen after the save, if the saved case can still be filed (checked again on what was written). */
  const finish = async (file = false) => {
    let line: string | null = null;
    let go = false;
    let status = filingStatus;
    if (sent) {
      // A filed or submitted case: Gas never changes the ACGME entry (ADR-001), so say where to change it.
      onClose(
        filingStatus === "changed"
          ? `${CHANGED_SINCE_FILING}. ${CHANGED_ON_ACGME}`
          : undefined,
      );
      return;
    }
    if (c.loggedAt && !known) {
      // S-187: the filing state is not known yet; close as for a filed case, with no word about filing.
      onClose();
      return;
    }
    if (!c.loggedAt) {
      // Both footer buttons wait while either one saves, so one tap of each cannot log the case twice.
      setBusy(true);
      const result = await saveToLog(
        caseRecords,
        [c.id],
        new Date(),
        summary.needs.length || summary.faults.length
          ? "finish-later"
          : "ready",
        undefined,
        maybeSent,
      ).finally(() => setBusy(false));
      feel("caseSaved");
      // S-007: the counts this save moved, as on the Quick Log.
      line = acgme ? countLine(result.before, result.log) : null;
      // ADR-007 §6.4: the save itself can hold the case, so its status is read after it.
      const saved = currentFilings(result.log, filingStore.snapshot().data);
      status = saved[caseId]?.status;
      if (file)
        go = canFileNow(
          result.log.find((r) => r.caseId === caseId),
          saved,
          requiredReviews(result.cases),
        );
    }
    // U3.3 review fix: say what happened and what is next; after "Log and file now" the filing screen is open.
    // S-163: a case dated after today is not ready to file yet; the message names the day it can be (filing screen's words).
    const from = notYetFileable(c.draft, today) ? fileDay(c.draft.date, today) : undefined;
    if (mayBeOffered({ status })) onClose(withCount(loggedMessage(summary, acgme, go, from, known), line));
    // S-238, S-351: held, or on ACGME by the resident's word, so not ready to file.
    else onClose(withCount(loggedMessage(summary, acgme, true), line));
    if (go) router.push(`/file/${caseId}`);
    // F-09 (U7.3): asked once, of a case logged for the first time, and not over the filing screen.
    else if (!c.loggedAt && !removedFromLog(c)) afterLog.offer(c.draft);
  };
  const logAndFile = () => {
    setFailed("");
    finish(true).catch((e) => {
      feel("saveFailed");
      setFailed(e instanceof Error ? e.message : "Could not log this case.");
    });
  };
  // S-177: a label that is not a Gas label is the one fault no question settles; one tap gives the case a new random
  // label, not one already in the log, the workspace or the trash. A logged case's log row takes it too (editCaseFields).
  // Never for a case sent to ACGME or filed (its entry there keeps its label, ADR-001). S-238: nor while it is held or the
  // filing record is unknown: it may be on ACGME under this label, which the list check looks for.
  const newLabel =
    labelFault(c) && !sent && !c.filedAt && known && !isHeld({ status: filingStatus })
      ? () =>
          void save((x) => {
            const taken = [
              ...acgmeCaseStore.snapshot().data.map((r) => r.caseId),
              ...workspaceStore.snapshot().data.map((w) => w.draft.caseId),
              ...trashStore.snapshot().data.map((t) => t.case.caseId),
            ];
            return relabel(x, taken, new Date());
          }, ["caseId"])
      : undefined;
  // S-238: the way to that check, on the filing screen, which opens only for a case in the log and
  // offers the recovery when the filing record cannot be read.
  const checkList =
    acgme && c.loggedAt && (filings.error || isHeld({ status: filingStatus }))
      ? () => {
          onClose();
          router.push(`/file/${encodeURIComponent(caseId)}`);
        }
      : undefined;
  // U3.3 fix (native feel): the Emergency switch is the entry list's last row, saved as it changes.
  const setEmergency = (on: boolean) =>
    void save(
      (x) =>
        x.draft.kind === "procedure"
          ? {
              ...x,
              draft: { ...x.draft, emergency: on } as AcgmeCase,
              updatedAt: new Date().toISOString(),
            }
          : x,
      ["emergency"],
    );
  // S-300: the Category row opens two questions; every other row opens one.
  const reopened = (editing ? reopenFields(editing) : []).flatMap(
    (f) => reopenQuestion(c, f, { ...context, today }) ?? [],
  );
  // C3.4: what the sheet holds now, one name for each thing that takes the place of another.
  const shown = reopened.length
    ? reopened.map((q) => changing(q.field))
    : step.stage === "ask" ? step.shown.map((q) => q.field) : ["entry"];
  const heading = useReadNext(shown);
  // S-892: the questions on the screen by the name each is held under. Closing asks while one has something not sent.
  const open: { name: string; was?: readonly string[] }[] = reopened.length
    ? reopened.map((q) => ({ name: changing(q.field), was: q.picked }))
    : step.stage === "ask" ? step.shown.map((q) => ({ name: q.field })) : [];
  const unsent = open.some(({ name, was }) => isUnsent(answerHold.get(c.id, name), was));
  const drop = () => open.forEach(({ name }) => answerHold.drop(c.id, name));
  const half = (name: string) => ({ half: answerHold.get(c.id, name), onHalf: (h: HalfAnswer) => answerHold.put(c.id, name, h) });
  const listening = useScreenReader();
  const holds = reopened.length ? changing(editing!) : step.stage === "ask" && step.mode === "form" ? "form" : shown[0];
  // S-177 fix (copy): while the entry shows a fault no question settles, the title says so, not "Ready to log".
  const title = reopened.length ? "Change the entry" : logTitle(step, !!c.loggedAt, sent ? 0 : summary.faults.length);
  // S-888 (36): the title is that of what can be seen, so it changes once the thing before has left.
  const turn = `${c.id}-${holds}`;
  const [here, setHere] = useState(turn);
  const [titled, setTitled] = useState(title);
  if (here === turn && titled !== title) setTitled(title);
  // While a reopened question is on screen there is no log button, as while a question is asked.
  const logButton = reopened.length ? undefined : step.stage === "confirm" ? (
    <AsyncButton title={summary.action} action={finish} disabled={busy} />
  ) : undefined;
  return (
    <CaseEditorSheet
      title={here === turn ? title : titled}
      dirty={unsent}
      // S-250: every answer and the Emergency switch are saved as they change, so nothing is cancelled here.
      closeLabel="Close"
      // S-892: so Discard drops an unfinished answer alone. Not "sent": in Gas that is a case sent to ACGME.
      losing="Only an answer you have not finished will be lost. Answers already given are saved."
      onCancel={() => {
        drop();
        onClose();
      }}
      // S-887: Log case is pinned only over an entry whose suggested, missing and faulty rows are all in the first view.
      shows={holds}
      seenTo={seenTo === null ? null : seenTo + (failed ? refusal + space.md : 0)}
      // VoiceOver goes from row to row down to the button, and has no use for it. Of two buttons, one over the other, the second
      // may be the one that is out of sight.
      below={listening ? undefined : summary.action === "Log case" && !(stacked && fileable) ? "Log case is below" : "More below"}
      actions={
        // U3.3 fix (density): "Log and file now" sits beside the one filled primary in the pinned footer, half width
        // each, as a text button, and only when the case can be filed now; so the footer keeps its one-button height
        // and the one-tap path shows on the smallest phone without scrolling. At accessibility text sizes they stack.
        logButton ? (
          fileable ? (
            <View
              style={{
                flexDirection: stacked ? "column" : "row",
                gap: 8,
              }}
            >
              <View style={stacked ? undefined : rowFill}>{logButton}</View>
              <View style={stacked ? undefined : rowFill}>
                <Button
                  title="Log and file now"
                  plain
                  disabled={busy}
                  onPress={logAndFile}
                />
              </View>
            </View>
          ) : (
            logButton
          )
        ) : undefined
      }
    >
      {failed ? (
        <View onLayout={(e) => setRefusal(e.nativeEvent.layout.height)}>
          <Notice error>{failed}</Notice>
        </View>
      ) : null}
      <MotionAdvance id={turn} gap={space.md} instant={listening} onHere={setHere}>
      {reopened.length ? (
        <>
          {reopened.map((q) => (
            <QuestionCard
              key={changing(q.field)}
              q={q}
              heading={heading(changing(q.field))}
              {...half(changing(q.field))}
              onAnswer={(values) => change(q.field, values)}
              problem={(typed) => reopenProblem(q.field, typed)}
            />
          ))}
          <Button
            title="Keep it as it is"
            subtle
            onPress={() => {
              spot.changed();
              drop();
              setEditing(null);
            }}
          />
        </>
      ) : step.stage === "ask" ? (
        step.shown.map((q) => (
          <QuestionCard
            key={q.field}
            q={q}
            heading={heading(q.field)}
            {...half(q.field)}
            position={
              step.mode === "cards" && step.total > 1
                ? `${step.index + 1} of ${step.total}`
                : undefined
            }
            onAnswer={(values) => answer(q.field, values)}
            onSkip={() => {
              answerHold.drop(c.id, q.field);
              setSkipped((s) => [...s, q.field]);
            }}
            problem={typedProblem}
          />
        ))
      ) : (
        <>
          <LogConfirmCard
            heading={heading("entry")}
            onSeenTo={setSeenTo}
            title={c.draft.procedure?.trim() || "This case"}
            // S-191 (D-51): each airway, line, monitor or procedure still suggested, first and marked Suggested, then the
            // confirmation rows, so the Log button logs none unseen.
            rows={logSheetRows(c, homeResidency(), wordsOpen)}
            // S-177 fix (hierarchy): the list opens with the case's label; a label that is not a Gas label has its fault
            // under it and its fix as the row's own button, so both show together on the smallest phone, and the new
            // label shows in the same place once it is made.
            lead={{
              label: "Case ID",
              value: caseId,
              fault: summary.faults.find(isLabelFault),
              action: newLabel
                ? {
                    title: "Make a new Gas label",
                    hint: "Gives this case a new random label, G- and five characters, so it can be logged and filed.",
                    onPress: newLabel,
                  }
                : checkList && labelFault(c)
                  ? {
                      title: "Check ACGME list",
                      hint: "Opens this case's filing screen. The label can be changed after the check.",
                      onPress: checkList,
                    }
                  : undefined,
            }}
            onEdit={setEditing}
            emergency={
              c.draft.kind === "procedure"
                ? { on: c.draft.emergency, onChange: setEmergency }
                : undefined
            }
            counts={acgme ? summary.counts : undefined}
            needs={summary.needs}
            faults={summary.faults.filter((f) => !isLabelFault(f))}
            status={
              // U3.3 review fix (states): an edited filed case says so at the top of the entry, in the caution role,
              // with where to change it, so the state reads before any scrolling on the smallest phone (ADR-001).
              changed
                ? { title: CHANGED_SINCE_FILING, detail: CHANGED_ON_ACGME }
                : undefined
            }
          />
          {sent && !changed ? (
            <Txt muted role="body">
              A change here stays in Gas. Gas never changes an entry on ACGME.
            </Txt>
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
      </MotionAdvance>
    </CaseEditorSheet>
  );
}
