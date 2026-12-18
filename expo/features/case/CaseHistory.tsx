import React from "react";
import { Alert, AppState, Platform } from "react-native";
import { AsyncButton, Button, Heading, Txt } from "../../components/ui";
import { undoable, undoEvent, type GasCase } from "../../content/caseWorkspace";
import { workspaceStore } from "../../services/data";
import { lockedNow } from "../AppLock";
import { unsavedNotes } from "./CaseNotes";
import { browserConfirm, confirmDelete } from "./confirmDelete";

/**
 * U2.1 (S-076): the case page's "History and delete" fold: what was added, each undoable step, and Delete this case.
 * CasePage keeps the <Details> row; this is its body, moved as it was.
 */
export function CaseHistory({
  c,
  save,
  onDeleted,
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  onDeleted?: () => void;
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
          >{`${h.at.slice(0, 16).replace("T", " ")} · ${h.added}${h.undone ? " (undone)" : ""}`}</Txt>
          {undo.includes(k) ? (
            <Button
              subtle
              title={`Undo: ${h.added}`}
              onPress={() => void save((x) => undoEvent(x, k, new Date()))}
            />
          ) : null}
        </React.Fragment>
      ))}
      <AsyncButton
        danger
        title="Delete this case"
        action={async () => {
          // S-075: ask first; the alert's words are generic (B-14b).
          // S-111: a Delete pressed while Gas is locked, or after it left the screen, deletes nothing.
          const sure = await confirmDelete({
            os: Platform.OS,
            alert: (title, message, buttons) =>
              Alert.alert(title, message, buttons),
            confirm: browserConfirm(),
            locked: lockedNow,
            onBackground: (cb) => {
              const sub = AppState.addEventListener(
                "change",
                (s) => s === "background" && cb(),
              );
              return () => sub.remove();
            },
          });
          if (!sure) return;
          if (lockedNow()) return;
          await workspaceStore.update((v) => v.filter((x) => x.id !== c.id));
          // S-113: typed notes a refused save left in memory go with the case.
          unsavedNotes.delete(c.id);
          onDeleted?.();
        }}
      />
    </>
  );
}
