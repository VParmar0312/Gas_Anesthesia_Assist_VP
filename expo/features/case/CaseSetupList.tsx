import React, { useState } from "react";
import { useCaseRouter } from "./usePageCase";
import { Button } from "../../components/ui";
import { cardId, itemsOf } from "../../content/attendingCard";
import type { GasCase } from "../../content/caseWorkspace";
import { isSample } from "../../content/sample";
import { acgmeSpellingStore, attendingPrefsStore, useStore } from "../../services/data";
import { CaseNotes } from "./CaseNotes";
import { CasePlanNote } from "./CasePlanNote";
import {
  CaseCalculators,
  CaseDrugsAndReading,
  CaseRiskScores,
  ProcedurePrimer,
} from "./CaseReading";
import { MessageAttending } from "../attending/MessageAttending";
import { DepthChoice, DepthRow } from "../CaseSections";
import { ActionList } from "./Details";
import { SaveAsMine, SaveAsMineRow } from "./SaveAsMine";
import type { Say } from "./usePageState";

/**
 * U3.3 third fix pass (hierarchy): the case page's setup as one grouped list with hairline rows, as the Log area's list
 * under it (ActionList), instead of a stack of outlined buttons, so the footer's button is the page's only filled
 * control. Rows: "Add the room setup" while the checklist is empty (U2.7: the quickest start for an empty list, the
 * same room setup the preparation line adds), then the folds "Setup, tools and reading" and "Plan and notes" (each
 * keeps a draft once opened, as Details did). The case's tools keep their own row at the top of the page (D-75).
 * U3.3 third fix pass (density): the checklist's own controls end the same list while the case has items: "Checklist
 * depth" (the depth on the right, what it leaves out as the subtitle) and "Save as mine", each opening under its row,
 * so the page's end is one list surface instead of two outlined buttons with a loose note between them.
 * F-09 (U7.3): the attending's row opens the page of what they ask for, saved or not yet.
 */
export function CaseSetupList({
  c,
  staff,
  rest,
  addRoom,
  setNote,
}: {
  c: GasCase;
  staff: string[];
  /** The items the checklist depth leaves out (caseView's `rest`). */
  rest: readonly unknown[];
  addRoom: () => Promise<void>;
  setNote: Say;
}) {
  const router = useCaseRouter();
  const [depthOpen, setDepthOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const attending = isSample(c.draft) ? "" : c.draft.attending.trim();
  const theirs = itemsOf(prefs, attending, pairs).length;
  // The list row's form of the old AsyncButton: one save at a time, and a failed save is said in the page's message.
  const [addingRoom, setAddingRoom] = useState(false);
  const addRoomOnce = () => {
    if (addingRoom) return;
    setAddingRoom(true);
    addRoom()
      .catch(() => setNote("Could not add the room setup. Try again.", undefined, false, true))
      .finally(() => setAddingRoom(false));
  };
  return (
    <>
      <ActionList
        actions={[
          ...(c.checklist.length ? [] : [{ title: addingRoom ? "Adding…" : "Add the room setup", onPress: addRoomOnce }]),
          ...(attending
            ? [
                {
                  title: `What ${attending} prefers`,
                  detail: theirs ? `${theirs} saved` : "None saved yet",
                  onPress: () => router.push(`/attending/${cardId(attending)}`),
                },
              ]
            : []),
        ]}
        folds={[
          {
            title: "Setup, tools and reading",
            content: (
              <>
                {c.setupIds.map((s) => (
                  <React.Fragment key={s}>
                    <ProcedurePrimer id={s} />
                    <Button
                      subtle
                      title="Open the full case setup"
                      onPress={() => router.push(`/library/${s}`)}
                    />
                  </React.Fragment>
                ))}
                <CaseDrugsAndReading c={c} />
                <CaseCalculators c={c} />
                <CaseRiskScores c={c} />
              </>
            ),
          },
          {
            title: "Plan and notes",
            content: (
              <>
                <MessageAttending key={`message-${c.id}`} c={c} staff={staff} />
                <CasePlanNote key={`plannote-${c.id}`} c={c} />
                <CaseNotes key={`notes-${c.id}`} c={c} staff={staff} />
              </>
            ),
          },
        ]}
        rows={
          c.checklist.length
            ? [
                {
                  row: (
                    <DepthRow key="depth" c={c} rest={rest} open={depthOpen} onToggle={() => setDepthOpen(!depthOpen)} />
                  ),
                  under: depthOpen ? <DepthChoice key="depth-choice" c={c} /> : null,
                },
                {
                  row: <SaveAsMineRow key="save" c={c} open={saveOpen} onToggle={() => setSaveOpen(!saveOpen)} />,
                },
              ]
            : []
        }
      />
      {/* Under the last row, open or not: it keeps the name typed and the line after a save. */}
      <SaveAsMine c={c} staff={staff} open={saveOpen} setOpen={setSaveOpen} />
    </>
  );
}
