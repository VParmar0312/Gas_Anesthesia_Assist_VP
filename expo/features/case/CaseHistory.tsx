import React, { useContext } from "react";
import { AppState, useWindowDimensions } from "react-native";
import { Button, Heading, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { redoEvent, undoable, undoEvent, type GasCase } from "../../content/caseWorkspace";
import { acgmeCaseStore, filingStore, trashStore, useStore, workspaceStore } from "../../services/data";
import { deleteCaseLine, trashLogEntry } from "../../services/logTrash";
import { isSent } from "../../content/acgme/filingStatus";
import { feel } from "../../services/haptics";
import { lockedNow } from "../AppLock";
import { unsavedNotes } from "./CaseNotes";
import { friendlyTime } from "./caseStatus";
import { createUndoDelete } from "./undoDelete";
import { CaseSay } from "./usePageState";

/**
 * U2.7: the one pending-delete list, kept at module level so a delete started on the OR tab's case still commits (or is
 * kept) after that tab unmounts the case page.
 */
export const caseDeletes = createUndoDelete({
  setTimer: (fn, ms) => {
    const t = setTimeout(fn, ms);
    return () => clearTimeout(t);
  },
  locked: lockedNow,
  onBackground: (cb) => {
    const sub = AppState.addEventListener(
      "change",
      (s) => s === "background" && cb(),
    );
    return () => sub.remove();
  },
});
// S-139: a delete the phone refused plays the "not saved" haptic once, wherever the case is showing (the OR tab and
// /case/[id] can both show it); the page that shows the case says why (usePendingDelete).
caseDeletes.onFailed(() => feel("saveFailed"));

/** S-263: while the filing record is unknown every case counts as sent, as on the Log tab, so its log entry stays. */
const sent = (caseId: string) => {
  const filing = filingStore.snapshot();
  return !filing.loaded || !!filing.error || isSent(filing.data[caseId]);
};

/**
 * U2.1 (S-076): the case page's "History and delete" fold: what was added, each undoable step, and Delete this case.
 * CasePage keeps the <Details> row; this is its body, moved as it was.
 */
export function CaseHistory({
  c,
  save,
  onDeleted,
  mayGoBack,
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  onDeleted?: () => void;
  /** Asked before the write, which unmounts the page: may the page go back once the case is gone? */
  mayGoBack?: () => boolean;
}) {
  const undo = undoable(c);
  const say = useContext(CaseSay);
  const { fontScale } = useWindowDimensions();
  // S-414: an undo can take off a whole checklist, so it says so and can be taken back. At the accessibility sizes
  // without the setup's name, which would push Redo off the screen.
  const takeOff = async (k: number) => {
    await save((x) => undoEvent(x, k, new Date()));
    say(fontScale >= ACCESSIBILITY_SCALE ? "Undone." : `Undone: ${c.history[k].added}.`, {
      title: "Redo",
      onPress: () => void save((x) => redoEvent(x, c, k, new Date())),
    });
  };
  const { data: log } = useStore(acgmeCaseStore);
  useStore(filingStore); // `sent` reads it
  const line = deleteCaseLine(c, log, sent);
  return (
    <>
      <Heading>What was added</Heading>
      {c.history.map((h, k) => (
        <React.Fragment key={k}>
          <Txt
            muted
            size={13}
          >{`${friendlyTime(h.at)} · ${h.added}${h.undone ? " (undone)" : ""}`}</Txt>
          {undo.includes(k) ? (
            <Button
              subtle
              title={`Undo: ${h.added}`}
              onPress={() => void takeOff(k)}
            />
          ) : null}
        </React.Fragment>
      ))}
      {line ? <Txt muted size={13}>{line}</Txt> : null}
      <Button
        danger
        title="Delete this case"
        onPress={() => {
          // U2.7 (S-004): Delete takes effect after the Undo window, not at once and not behind a question. The case
          // page shows only "Case deleted." with Undo. A press while Gas is locked does nothing; a commit that finds Gas
          // locked keeps the case; leaving Gas during the window keeps it too (features/case/undoDelete.ts).
          caseDeletes.start(c.id, async () => {
            // U2.7b: decide before the write. The write re-renders the route without this case, which unmounts the
            // page and marks it left, so asking afterwards would never go back.
            const go = mayGoBack?.() ?? false;
            // S-263: its log entry goes to the Trash in the same step, unless the case was sent to ACGME. The case as it
            // is now, not as it was at the tap: it can have changed during the Undo window.
            const page = workspaceStore.snapshot().data.find((x) => x.id === c.id);
            if (page) await trashLogEntry(page, acgmeCaseStore, trashStore, new Date(), sent);
            await workspaceStore.update((v) => v.filter((x) => x.id !== c.id));
            // S-113: typed notes a refused save left in memory go with the case.
            unsavedNotes.delete(c.id);
            if (go) onDeleted?.();
          });
        }}
      />
    </>
  );
}
