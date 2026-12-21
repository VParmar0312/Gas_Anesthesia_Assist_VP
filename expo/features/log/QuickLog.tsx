/**
 * U3.5 (S-007): the Quick Log on the Log tab. QuickLogProvider owns the state and handlers (quickLogState.ts) and draws
 * the confirm sheet; the tab places the parts in order: the receipt and To finish (QuickLog), Ready to file and Logged
 * (CaseList), then the shortcuts (QuickLogShortcuts) below the fold.
 */
import React, { createContext, useContext, type PropsWithChildren } from "react";
import { Notice, Txt } from "../../components/ui";
import { View } from "react-native";
import { QuickLogSheet } from "./QuickLogSheet";
import { Receipt } from "./Receipt";
import { Shortcuts } from "./Shortcuts";
import { ToFinishList } from "./LogLists";
import { useQuickLogState } from "./quickLogState";

type QuickLogApi = ReturnType<typeof useQuickLogState>;
const QuickLogContext = createContext<QuickLogApi | null>(null);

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
  return (
    <QuickLogContext.Provider value={q}>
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
 * The top of the Log tab's lists: a failed save, the save receipt (a toast with Undo), the last action's line and
 * To finish. Outside QuickLogProvider it draws nothing.
 */
export default function QuickLog({ acgme = true }: { acgme?: boolean }) {
  const q = useQuickLog();
  if (!q || q.draft) return null;
  const { saved } = q;
  return (
    <>
      {(q.error || q.failure) && (
        <Notice error appear>
          {q.error || q.failure}
        </Notice>
      )}
      {saved && (
        <Receipt
          saved={saved}
          savedAll={q.savedAll}
          cases={q.cases}
          acgme={acgme}
          canFile={q.canFile}
          onFile={() => q.openFiling(saved.caseId)}
          onUndo={() => void q.undo()}
        />
      )}
      {q.note ? <Txt muted>{q.note}</Txt> : null}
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
  if (!q || q.draft) return null;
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
