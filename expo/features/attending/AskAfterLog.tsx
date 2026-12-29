import React, { type ComponentRef, useCallback, useRef, useSyncExternalStore } from "react";
import { Platform, type TextInput, useWindowDimensions } from "react-native";
import { useFocusEffect } from "expo-router";
import { AsyncButton, Button, Field, MotionLeave, Toast, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { afterLog } from "../../services/afterLog";
import { addPreference, PREF_HINT, takenOut } from "../../services/attendingNotes";
import { acgmeCaseStore, useStore } from "../../services/data";
import { CaseEditorSheet } from "../CaseEditorSheet";
import type { Say } from "../case/usePageState";

/**
 * F-09 (U7.3): the quiet line after a case is logged, and the one field it opens. It takes no tap to pass by: it goes
 * when the page is left. The sheet is the kit's own, so the lock covers it (B-14b). `caseId`: the case this page shows;
 * without it, on the OR tab, whichever was just logged, as the next case has taken its place there. `where`, on a page
 * that places it twice: in its footer, or at the accessibility text sizes, where it would cover the screen, on the page.
 * `say`: the page's own message line, so that "Saved" takes the place of "Logged"; without it, and at the accessibility
 * text sizes, the line says it itself, on the page.
 */
export function AskAfterLog({ caseId, where, say }: { caseId?: string; where?: "footer" | "page"; say?: Say }) {
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  const last = useSyncExternalStore(afterLog.subscribe, afterLog.snapshot, afterLog.snapshot);
  const ask = last && (!caseId || caseId === last.caseId) ? last : null;
  const asked = ask?.caseId;
  // The attending as the logged case has it now: one corrected after it was logged is the one asked about.
  const row = useStore(acgmeCaseStore).data.find((c) => c.caseId === asked);
  // S-573: on a phone a field that asks for the cursor before the sheet is up does not get it, so it asks once it is.
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const web = Platform.OS === "web";
  useFocusEffect(useCallback(() => (asked ? () => afterLog.leave(asked) : undefined), [asked]));
  const here = ask && !(where && (where === "page") !== large) ? ask : null;
  // C2.4: drawn on the page itself, it covers nothing and has no time, so it has its cross.
  if (!here || here.said)
    return <MotionLeave>{here?.said ? <Toast inPage message={here.said} onClose={() => afterLog.leave(here.caseId)} /> : null}</MotionLeave>;
  const { text } = here;
  const attending = row ? row.attending.trim() : here.attending;
  if (!attending) return null;
  return (
    <>
      <Button plain title={`Anything ${attending} prefers?`} hint="Opens one field" onPress={() => afterLog.change({ open: true })} />
      {here.open ? (
        <CaseEditorSheet
          title="What they prefer"
          dirty={!!text.trim()}
          onShown={web ? undefined : () => field.current?.focus()}
          onCancel={() => afterLog.change({ open: false, text: "" })}
          actions={
            <AsyncButton
              title="Save preference"
              disabled={!text.trim()}
              action={async () => {
                const removed = await addPreference(attending, text);
                const said = `Saved to ${attending}'s preferences.${takenOut(removed)}`;
                afterLog.change({ open: false, text: "", said });
                // At the accessibility sizes the page's message line is in its footer, over the page and the OR tab's Crisis.
                if (!say || !asked || large) return;
                afterLog.leave(asked);
                // C2.4: what was taken out on this phone stays until it is closed.
                say(said, undefined, false, removed.length > 0);
              }}
            />
          }
        >
          <Field label={`Something ${attending} asks for`} value={text} onChange={(v) => afterLog.change({ text: v })} multiline autoFocus={web} inputRef={field} />
          <Txt muted role="secondary">{PREF_HINT}</Txt>
        </CaseEditorSheet>
      ) : null}
    </>
  );
}
