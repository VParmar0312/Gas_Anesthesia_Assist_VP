/**
 * U3.5 (S-007): the Quick Log on the Log tab. QuickLogProvider owns the state and handlers (quickLogState.ts) and draws
 * the confirm sheet; the tab places the parts in order: To finish (QuickLog), Ready to file and Logged (CaseList), then
 * the shortcuts (QuickLogShortcuts) below the fold. The receipt is pinned above Log a case (LogFooter).
 */
import React, { createContext, useCallback, useContext, useState, type PropsWithChildren } from "react";
import { useWindowDimensions, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Notice, ScreenFooter, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { Toast } from "../../components/ui/Toast";
import { filingStore, useStore } from "../../services/data";
import { Refused } from "../Refused";
import { receiptUndo } from "./receiptModel";
import { QuickLogSheet } from "./QuickLogSheet";
import { Receipt } from "./Receipt";
import { Shortcuts } from "./Shortcuts";
import { ToFinishList } from "./LogLists";
import { cardTitle } from "./logListsModel";
import { useQuickLogState } from "./quickLogState";

type QuickLogApi = ReturnType<typeof useQuickLogState>;
/** `settled`: the message that was newest when the tab was last left; it is no longer pinned (S-393). */
type Api = QuickLogApi & { settled: object | null };
const QuickLogContext = createContext<Api | null>(null);

/** The Quick Log's state and handlers, or null outside the Log tab's provider. */
export function useQuickLog(): QuickLogApi | null {
  return useContext(QuickLogContext);
}

/** `acgme` false (a student, B-18a): the card does not show which ACGME minimums a case counts toward. */
export function QuickLogProvider({
  acgme = true,
  children,
}: PropsWithChildren<{ acgme?: boolean }>) {
  const q = useQuickLogState(acgme);
  const newest = q.removed && (!q.saved || q.removed.over === q.saved) ? q.removed.entry : q.saved;
  const [settled, setSettled] = useState<object | null>(null);
  useFocusEffect(useCallback(() => () => setSettled(newest), [newest]));
  return (
    <QuickLogContext.Provider value={{ ...q, settled }}>
      {children}
      {q.draft && (
        <QuickLogSheet
          key={q.draft.caseId}
          draft={q.draft}
          cases={q.cases}
          today={q.today}
          editing={!!q.editing}
          acgme={acgme}
          busy={q.busy}
          dirty={q.dirty}
          teamOnCard={q.teamOnCard}
          wordsOpen={q.wordsOpen}
          failure={q.error || q.failure}
          set={q.set}
          onCancel={q.cancel}
          onSave={(later) => void q.write(() => q.save(later))}
        />
      )}
    </QuickLogContext.Provider>
  );
}

/**
 * The save receipt and the deleted case's line, the newest first; each keeps its Undo as long as it stands. `pinned` is
 * drawn above Log a case: the newest, until the resident leaves the tab. `page` is what is drawn over the lists. At the
 * accessibility sizes a whole message would cover the screen, so it is drawn over the lists and only its Undo pinned.
 */
function useMessages(q: Api | null, acgme: boolean): { pinned: React.ReactNode; page: React.ReactNode[] } {
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const filing = useStore(filingStore);
  if (!q || q.draft) return { pinned: null, page: [] };
  const { saved, removed, note } = q;
  const failed = q.error || q.failure;
  const receipt = saved && {
    of: saved,
    undo: receiptUndo(q.savedAll, q.cases, filing) && (
      <Button subtle title="Undo save" onPress={() => void q.undo()} />
    ),
    whole: (
      <Receipt
        key="saved"
        saved={saved}
        savedAll={q.savedAll}
        cases={q.cases}
        acgme={acgme}
        canFile={q.canFile}
        onFile={() => q.openFiling(saved.caseId)}
        onUndo={() => void q.undo()}
      />
    ),
  };
  const deleted = removed && {
    of: removed.entry,
    undo: <Button subtle title="Undo delete" onPress={removed.undo} />,
    whole: (
      <Toast
        key="removed"
        message={`Moved ${cardTitle(removed.entry.case)} (${removed.entry.case.caseId}) to the trash (kept 30 days).`}
        onUndo={removed.undo}
      />
    ),
  };
  const all = (removed?.over === saved ? [deleted, receipt] : [receipt, deleted]).filter((m) => !!m);
  const newest = !note && all[0] && all[0].of !== q.settled ? all[0] : null;
  return {
    pinned: (
      <>
        {failed && !large ? (
          <Notice error appear>
            {failed}
          </Notice>
        ) : null}
        {note ? <Toast key={note} message={note} /> : large ? newest?.undo : newest?.whole}
      </>
    ),
    page: [
      failed && large ? <Refused key={failed} reason={failed} /> : null,
      ...all.filter((m) => large || m !== newest).map((m) => m.whole),
    ],
  };
}

/**
 * S-393: the Log tab's pinned footer: what the last action did, with its Undo, or why it was refused, above Log a case
 * (`children`), so it is seen wherever the list is scrolled.
 */
export function LogFooter({ children }: PropsWithChildren) {
  const q = useContext(QuickLogContext);
  const { pinned } = useMessages(q, !!q?.acgme);
  return (
    <ScreenFooter>
      {pinned}
      {children}
    </ScreenFooter>
  );
}

/**
 * The top of the Log tab's lists: a message the footer does not hold, which keeps its Undo here, then To finish.
 * Outside QuickLogProvider it draws nothing. S-650: the lists stay while the confirm sheet is over them, so the page does
 * not grow shorter and jump to its top.
 */
export default function QuickLog({ acgme = true }: { acgme?: boolean }) {
  const q = useContext(QuickLogContext);
  const { page } = useMessages(q, acgme);
  if (!q) return null;
  return (
    <>
      {page}
      <ToFinishList
        cases={q.toConfirm}
        context={q.finishContext}
        busy={q.busy}
        onOpen={q.review}
        onFinish={q.finishInPlace}
      />
    </>
  );
}

/**
 * The shortcuts, below the lists: usual case, the last case again (× N), templates. U3.5 design fix (rule 2): one
 * label in the lists' own style and the rows' one surface, not a panel with a tinted header band around them.
 */
export function QuickLogShortcuts() {
  const q = useQuickLog();
  if (!q) return null;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>Shortcuts</Txt>
      <Shortcuts
        loaded={q.loaded}
        busy={q.busy}
        rotation={q.rotation}
        usual={q.usual}
        last={q.last}
        tally={q.tally}
        setTally={q.setTally}
        own={q.own}
        orderedTemplates={q.orderedTemplates}
        startUsual={q.startUsual}
        startLast={q.startLast}
        startTemplate={q.startTemplate}
        holdTemplate={q.holdTemplate}
        removeTemplate={q.removeTemplate}
        saveLastTemplate={q.saveLastTemplate}
      />
    </View>
  );
}
