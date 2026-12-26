import React, { useState } from "react";
import { useWindowDimensions } from "react-native";
import { Heading, Txt } from "../../components/ui";
import { StatusRow } from "../../components/flow";
import { displayStatus } from "../../content/caseNow";
import { owed, type GasCase } from "../../content/caseWorkspace";
import { isSample, sampleLoggedMessage } from "../../content/sample";
import {
  CHANGED_ON_ACGME,
  RESTORED_MESSAGE,
  RESTORE_FROM_TRASH,
  byWordLine,
  heldLabelLine,
  labelFault,
  owedLine,
  removedFromLog,
  removedLine,
} from "../../content/logFlow";
import { notYetFileable } from "../../content/acgme/batch";
import { isByWord, isHeld, isSent } from "../../content/acgme/filingStatus";
import { CHECK_LIST, fileFromLine } from "../../content/acgme/filingScreen";
import { useLocalDay } from "../../services/useServiceDay";
import { logView } from "../../content/onboarding";
import { daysLeft } from "../../content/acgme/trash";
import {
  caseRecords,
  maybeSent,
  preferencesStore,
  trashStore,
  useStore,
} from "../../services/data";
import { restoreLogged } from "../../services/logTrash";
import { useCurrentFilings } from "../filing/useCurrentFilings";
import { LogFlow } from "../LogFlow";
import { CASE_STATUS } from "./caseStatus";
import { ActionList, type Fold } from "./Details";
import { refusalAt, type Say } from "./usePageState";

/**
 * U3.3 third fix pass (hierarchy, states): the case's filing state as the case page reads it. A case on ACGME
 * (submitted, filed, or changed since filing) shows its status row under the page's header (FiledStatus), opens on the
 * Log stage and drops the preparation line (CasePage); the Log area below keeps only its list.
 */
export function useLogStatus(c: GasCase) {
  const { data: filing, loaded, error } = useCurrentFilings();
  const { data: prefs } = useStore(preferencesStore);
  const { acgme } = logView(prefs.role);
  const status = displayStatus(c, filing[c.draft.caseId]?.status);
  const sent = isSent({ status });
  // S-187: false until the filings store has loaded without an error; `sent` cannot be trusted before that.
  const known = loaded && !error;
  return { status, sent, acgme, known };
}

/**
 * The status row (the same icon, label and line as the log sheet's entry, StatusRow) directly under the case page's
 * header, above the stage control: amber with the caution icon for a changed or submitted case, green when filed.
 */
export function FiledStatus({ c }: { c: GasCase }) {
  const { status, sent, acgme } = useLogStatus(c);
  if (!sent) return null;
  return (
    <StatusRow
      title={CASE_STATUS[status]}
      detail={acgme && status === "changed" ? CHANGED_ON_ACGME : undefined}
      done={status === "filed"}
    />
  );
}

/**
 * W-18, S-005: finish the case where it was worked. "Case done · log it" opens the log sheet (features/LogFlow.tsx),
 * which asks only for the ACGME fields the case still owes, one tap each, then shows the entry and logs it. A logged
 * case waits in the background for File all ready (W-10); a field answered later also fixes the logged copy.
 * U3.3: "Edit this case's answers" reopens the sheet on any logged case, filed and changed included. A changed case says
 * where to change it (on ACGME, CHANGED_ON_ACGME); it is never offered for filing again (ADR-001).
 * U3.3 fixes (hierarchy, density): the Log area opens with one status row once the case is on ACGME (the same icon,
 * label and line as the log sheet's entry, StatusRow), then one grouped list: the edit row and the page's
 * folds (`folds`: Add to this case, History and delete). The pinned footer is the one way to the case log, or to the
 * answers a logged case still owes (S-381), so no button here repeats it.
 * U3.3 third fix pass: the status row moved to the top of the page (FiledStatus); the Log area is headed "This case"
 * (or "Logged" while it waits to be filed) and its edit row says what it edits, apart from the footer's case log.
 */
export function FinishCase({
  c,
  open,
  setOpen,
  setMessage,
  folds = [],
}: {
  c: GasCase;
  open: boolean;
  setOpen: (v: boolean) => void;
  setMessage: Say;
  /** The case page's folds that end the Log area's list. */
  folds?: readonly Fold[];
}) {
  const missing = owed(c);
  const { sent, acgme, known, status } = useLogStatus(c);
  const held = status === "held" && acgme;
  const { data: filing, error: noRecord } = useCurrentFilings();
  // S-163: a complete case dated after today waits for its day; the line says when, as the filing screen does.
  const today = useLocalDay();
  const waiting = notYetFileable(c.draft, today);
  // U3.7 (S-083): the welcome sample is never filed. Its page says so once, in the row under its title (SampleRow), so
  // here it never reads "ready to file", and the log sheet's message for it never speaks of filing.
  const sample = isSample(c.draft);
  // S-175 fix (states): a case whose log row was deleted says so under the heading, and where the entry is (Trash on
  // the Log tab, while it is there), so "Case done · log it" is not the only thing the page says about it.
  // S-175 fix 2 (states): while the entry is still in Trash (not past its 30 days), the page offers it back with the
  // same restore the Log tab's Trash runs (CaseList `restore`), as a plain row above the page's folds; "Case done · log
  // it" stays the one primary. A second tap while the restore runs does nothing.
  const { data: trash } = useStore(trashStore);
  const removed = removedFromLog(c);
  const entry = removed
    ? trash.find((t) => t.case.caseId === c.draft.caseId && daysLeft(t, new Date()) > 0)
    : undefined;
  const inTrash = !!entry;
  const [restoring, setRestoring] = useState(false);
  const { fontScale } = useWindowDimensions();
  const restore = entry
    ? {
        title: RESTORE_FROM_TRASH,
        // S-175 critic (native feel): it acts in place, so no chevron; inert while it runs.
        chevron: false,
        disabled: restoring,
        hint: "Puts the original entry back in your case log",
        onPress: () => {
          if (restoring) return;
          setRestoring(true);
          restoreLogged(caseRecords, entry, new Date(), maybeSent)
            .then(() => setMessage(RESTORED_MESSAGE))
            .catch((e: unknown) => setMessage(refusalAt(fontScale, e), undefined, false, true))
            .finally(() => setRestoring(false));
        },
      }
    : undefined;
  // U3.3 third fix pass (review): the list and the sheet sit at one place, with their own keys, in every state. A case
  // that becomes submitted, filed or changed while its page is open (a filing run, a read-back, an edit in the sheet)
  // keeps the same ActionList and LogFlow, so an opened fold (Add to this case with a typed item, History and delete)
  // and an open sheet are never remounted and lose nothing. Only the status part above them changes.
  const sheet = open ? (
    <LogFlow
      key="log-sheet"
      c={c}
      acgme={acgme}
      onClose={(message) => {
        setOpen(false);
        // C2.4 (S-127 item 3): what the case still needs stays until it is closed.
        if (message) setMessage(sample ? sampleLoggedMessage(message) : message, undefined, false, message.includes("Still needs:"));
      }}
    />
  ) : null;
  // U3.3 third fix pass (copy): the pinned footer opens the case log (the Log tab, every case); this row edits this
  // case's answers in its log sheet, so the title names the answers, not the log. Once the case is on ACGME the detail
  // says the edit stays in Gas (ACGME is edited on ACGME, ADR-001).
  const edit = {
    title: "Edit this case's answers",
    detail: sent ? "Changes Gas's copy, not your ACGME entry" : undefined,
    onPress: () => setOpen(true),
  };
  // S-177 fix (copy): the owed questions in lower case; a label that is not a Gas label is said as its fix (owedLine).
  const needs = owedLine(c);
  // S-238: it may be on ACGME (held, or no record to read), so the list comes first, also before a new label.
  const mayBeSent = !!noRecord || isHeld(filing[c.draft.caseId]);
  // S-351: complete or not, the line says it is on ACGME by the resident's word, never "ready to file".
  const checkFirst =
    acgme && !sample && c.loggedAt && isByWord(filing[c.draft.caseId])
      ? byWordLine(c)
      : acgme && !sample && mayBeSent && labelFault(c)
        ? heldLabelLine(c)
        : held && !waiting
          ? `In your case log. ${CHECK_LIST}.`
          : "";
  return (
    <>
      {/* U3.3 third fix pass (copy): a plain noun, not a question the footer already asks. */}
      <Heading>{c.loggedAt && !sent ? "Logged" : "This case"}</Heading>
      {sent ? null : (
        <React.Fragment key="finish">
          {c.loggedAt ? (
            checkFirst ? <Txt muted role="body">{checkFirst}</Txt> :
            <Txt muted role="body">
              {!acgme || sample
                ? "In your case log."
                : missing.length
                  ? needs
                  : !known
                    ? "In your case log."
                    : waiting
                      ? `In your case log. ${fileFromLine(c.draft.date, today)}.`
                      : "In your case log and ready to file. It waits under Ready to file on the Log tab."}
            </Txt>
          ) : (
            <>
              {removed ? (
                <Txt muted role="body">
                  {removedLine(inTrash)}
                </Txt>
              ) : null}
              {needs ? (
                <Txt muted role="body">
                  {checkFirst || needs}
                </Txt>
              ) : null}
            </>
          )}
        </React.Fragment>
      )}
      <ActionList
        key="log-actions"
        actions={sent || (c.loggedAt && !missing.length) ? [edit] : restore ? [restore] : []}
        folds={folds}
      />
      {sheet}
    </>
  );
}
