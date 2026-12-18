import React from "react";
import { AppState } from "react-native";
import { Button, Heading, Txt } from "../../components/ui";
import { undoable, undoEvent, type GasCase } from "../../content/caseWorkspace";
import { workspaceStore } from "../../services/data";
import { feel } from "../../services/haptics";
import { lockedNow } from "../AppLock";
import { unsavedNotes } from "./CaseNotes";
import { friendlyTime } from "./caseStatus";
import { createUndoDelete } from "./undoDelete";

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
              onPress={() => void save((x) => undoEvent(x, k, new Date()))}
            />
          ) : null}
        </React.Fragment>
      ))}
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
