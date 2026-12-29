/**
 * U3.5 (S-007): the Quick Log on the Log tab. QuickLogProvider owns the state and handlers (quickLogState.ts) and draws
 * the confirm sheet; the tab places the parts in order: To finish (QuickLog), Ready to file and Logged (CaseList), then
 * the shortcuts (QuickLogShortcuts) below the fold. The receipt is pinned above Log a case (LogFooter).
 */
import React, { createContext, useCallback, useContext, useState, type PropsWithChildren } from "react";
import { useWindowDimensions, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, MotionLeave, Notice, ScreenFooter, Txt, usePageWidth } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { CloseMessage, Toast } from "../../components/ui/Toast";
import { metrics, space, typeScale } from "../../constants/theme";
import { CHIP_INSET, textWidthEstimate } from "../../content/toolLive";
import { filingStore, useStore } from "../../services/data";
import { receiptUndo } from "./receiptModel";
import { QuickLogSheet } from "./QuickLogSheet";
import { Receipt } from "./Receipt";
import { Shortcuts } from "./Shortcuts";
import { ToFinishList } from "./LogLists";
import { cardTitle } from "./logListsModel";
import { useQuickLogState } from "./quickLogState";

type QuickLogApi = ReturnType<typeof useQuickLogState>;
/**
 * `settled`: the message that was newest when the tab was last left, or when a note took its place in the footer; it is no
 * longer pinned (S-393). C2.4: so no row of the lists moves by itself: a message leaves the footer only on a tap or with
 * the tab, and one that a note sent over the lists stays there when the note's time is over.
 */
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
  if (q.note && settled !== newest) setSettled(newest);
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
          failure={q.failure || (q.error ? "Gas could not read your case log, so this case cannot be saved." : "")}
          onAcgme={q.onAcgme}
          set={q.set}
          onCancel={q.cancel}
          onSave={(later) => void q.write(() => q.save(later))}
        />
      )}
    </QuickLogContext.Provider>
  );
}

/** S-733: what the footer keeps at large text, and beside it the cross that puts it away. */
function Closable({ onClose, children }: PropsWithChildren<{ onClose: () => void }>) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.xs }}>
      <View style={{ flex: 1 }}>{children}</View>
      <CloseMessage onPress={onClose} />
    </View>
  );
}

/**
 * The save receipt and the deleted case's line, the newest first; each keeps its Undo until it is closed. `pinned` is
 * drawn above Log a case: the newest, until the resident leaves the tab. `page` is what is drawn over the lists, with what
 * the save counts toward (S-437). At the accessibility sizes a whole message would cover the screen, so it is drawn over
 * the lists and only its Undo pinned; of a refused change only what was refused: the reason waits over the lists, as
 * going there would lose the resident's place. S-438: a log that could not be read is StoreHealth's to say; the footer
 * says what a tap did.
 */
function useMessages(q: Api | null, acgme: boolean): { pinned: React.ReactNode; page: React.ReactNode[] } {
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const filing = useStore(filingStore);
  // S-733: the largest text at which these few words stand on one line beside their cross, so the footer grows no taller.
  const room = usePageWidth() - 40 - metrics.target - space.xs - CHIP_INSET;
  const beside = (words: string) => room / textWidthEstimate(words, typeScale.body.size);
  if (!q || q.draft) return { pinned: null, page: [] };
  const { saved, removed, note, failure, failureShort: short = "Not saved." } = q;
  const receiptPart = (part?: "message" | "rest") =>
    saved ? (
      <Receipt
        key="saved"
        part={part}
        saved={saved}
        savedAll={q.savedAll}
        cases={q.cases}
        acgme={acgme}
        canFile={q.canFile}
        onFile={() => q.openFiling(saved.caseId)}
        onUndo={() => void q.undo()}
        onClose={q.close.saved}
        inPage={large}
      />
    ) : null;
  const receipt = saved && {
    of: saved,
    undo: receiptUndo(q.savedAll, q.cases, filing) && (
      <Closable onClose={q.close.saved}>
        <Button subtle title="Undo save" textMaxScale={beside("Undo save")} onPress={() => void q.undo()} />
      </Closable>
    ),
    message: receiptPart("message"),
    rest: receiptPart("rest"),
    whole: receiptPart(),
  };
  const deletedToast = removed && (
    <Toast
      key={removed.entry.case.caseId}
      message={`Moved ${cardTitle(removed.entry.case)} (${removed.entry.case.caseId}) to the trash (kept 30 days).`}
      onUndo={removed.undo}
      onClose={q.close.removed}
      inPage={large}
    />
  );
  const deleted = removed && {
    of: removed.entry,
    undo: (
      <Closable onClose={q.close.removed}>
        <Button subtle title="Undo delete" textMaxScale={beside("Undo delete")} onPress={removed.undo} />
      </Closable>
    ),
    message: deletedToast,
    rest: null,
    whole: deletedToast,
  };
  const all = (removed?.over === saved ? [deleted, receipt] : [receipt, deleted]).filter((m) => !!m);
  const newest = !note && all[0] && all[0].of !== q.settled ? all[0] : null;
  return {
    pinned: (
      <>
        {failure ? (
          large ? (
            <Closable onClose={() => q.setFailure("")}>
              <Notice error appear glyph={false}>
                <Txt maxScale={beside(short)}>{short}</Txt>
              </Notice>
            </Closable>
          ) : (
            <Notice error appear>
              {failure}
            </Notice>
          )
        ) : null}
        {/* C3.2: whichever it is, it leaves before its place is given up. */}
        <MotionLeave>
          {note ? <Toast key={note} message={note} onClose={q.close.note} /> : large ? newest?.undo : newest?.message}
        </MotionLeave>
      </>
    ),
    page: [
      failure && large ? (
        <Notice key="failure" error>
          {failure}
        </Notice>
      ) : null,
      ...all.map((m) => (large || m !== newest ? m.whole : m.rest)),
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
