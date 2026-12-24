import React, { useCallback, useSyncExternalStore } from "react";
import { useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { AsyncButton, Button, Field, Toast, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { afterLog } from "../../services/afterLog";
import { addPreference, PREF_HINT, takenOut } from "../../services/attendingNotes";
import { CaseEditorSheet } from "../CaseEditorSheet";

/**
 * F-09 (U7.3): the quiet line after a case is logged, and the one field it opens. It takes no tap to pass by: it goes
 * when the page is left. The sheet is the kit's own, so the lock covers it (B-14b). `caseId`: the case this page shows;
 * without it, on the OR tab, whichever was just logged, as the next case has taken its place there. `where`, on a page
 * that places it twice: in its footer, or at the accessibility text sizes, where it would cover the screen, on the page.
 * `say`: the page's own message line, so that "Saved" takes the place of "Logged"; without it the line says it itself.
 */
export function AskAfterLog({ caseId, where, say }: { caseId?: string; where?: "footer" | "page"; say?: (message: string) => void }) {
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const last = useSyncExternalStore(afterLog.subscribe, afterLog.snapshot, afterLog.snapshot);
  const ask = last && (!caseId || caseId === last.caseId) ? last : null;
  const asked = ask?.caseId;
  useFocusEffect(useCallback(() => (asked ? () => afterLog.leave(asked) : undefined), [asked]));
  if (!ask || (where && (where === "page") !== large)) return null;
  const { attending, text } = ask;
  if (ask.said) return <Toast message={ask.said} />;
  return (
    <>
      <Button plain title={`Anything ${attending} prefers?`} hint="Opens one field" onPress={() => afterLog.change({ open: true })} />
      {ask.open ? (
        <CaseEditorSheet
          title="What they prefer"
          dirty={!!text.trim()}
          onCancel={() => afterLog.change({ open: false, text: "" })}
          actions={
            <AsyncButton
              title="Save preference"
              disabled={!text.trim()}
              action={async () => {
                const removed = await addPreference(attending, text);
                const said = `Saved to ${attending}'s preferences.${takenOut(removed)}`;
                afterLog.change({ open: false, text: "", said });
                if (!say || !asked) return;
                afterLog.leave(asked);
                say(said);
              }}
            />
          }
        >
          <Field label={`Something ${attending} asks for`} value={text} onChange={(v) => afterLog.change({ text: v })} multiline autoFocus />
          <Txt muted size={13}>{PREF_HINT}</Txt>
        </CaseEditorSheet>
      ) : null}
    </>
  );
}
