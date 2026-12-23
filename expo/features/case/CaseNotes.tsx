import React, { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useNavigation } from "expo-router";
import { AsyncButton, Field, Heading, Notice } from "../../components/ui";
import { setCaseNotes } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";
import { storeWriteText } from "../../content/storeHealth";
import { feel } from "../../services/haptics";
import { describeFindings } from "../../utils/deidentify";
import {
  EARLIER_NOTES_NOT_SAVED,
  followSavedNotes,
  notesToPersist,
  notesToSave,
  startingNotes,
  stillEdited,
  type UnsavedNotes,
} from "./notesToSave";
import { markRoom, saveCase } from "./saveCase";
import { InRoom } from "./usePageState";

/** U2.3c (D-60): "Saved." is slate; a save that removed identifiers is a caution (amber, with its icon). */
const REMOVED_ON_PHONE = "Removed on this phone: ";

/**
 * S-111: typed notes whose automatic save the phone refused after the case page had gone, by case id, with the saved
 * notes they were typed over. Kept in memory only, never in storage, because the text is not yet de-identified (D-07).
 * The page starts from it when it opens again, still edited, so the next save tries again, but only while the saved
 * notes are unchanged (startingNotes); any later save of the case's notes from this field clears it.
 */
export const unsavedNotes = new Map<string, UnsavedNotes>();

/** W-19: notes for the case, de-identified on this phone before they are kept (D-07). */
export function CaseNotes({ c, staff }: { c: GasCase; staff: string[] }) {
  const [start] = useState(() => startingNotes(unsavedNotes.get(c.id), c.notes));
  const [text, setText] = useState(start.text);
  const [said, setSaid] = useState("");
  // S-111: the last save was refused; the typed text stays in the field and stays edited.
  const [notSaved, setNotSaved] = useState(false);
  // S-111: typing a refused save left in memory was dropped because the notes were saved since; say it was not saved.
  const [earlierNotSaved, setEarlierNotSaved] = useState(start.dropped);
  const navigation = useNavigation();
  const inRoom = useContext(InRoom);
  // S-075: the latest text and staff, for the saves that run outside a render (leaving the page, unmount).
  const latest = useRef({ text, staff, notes: c.notes });
  useEffect(() => {
    latest.current = { text, staff, notes: c.notes };
  });
  const lastSent = useRef<string | undefined>(undefined);
  // Set by typing, cleared when that text is sent to be saved. Only an edited field saves on its own: one that was
  // not edited holds an old copy and would overwrite notes added elsewhere (the S-054 dose line).
  const edited = useRef(start.edited);
  const mounted = useRef(true);
  const id = c.id;
  // The saved notes the field last followed, so a field whose typing was reverted to them still follows a change.
  const shownNotes = useRef(c.notes);
  // A field that was not edited follows the saved notes when they change elsewhere.
  useEffect(() => {
    const before = shownNotes.current;
    shownNotes.current = c.notes;
    setText((now) => followSavedNotes(edited.current, now, c.notes, before));
  }, [c.notes]);
  /** One save for every path: de-identified on this phone (D-07), skipped when nothing was edited or changed. */
  const persist = useCallback(
    async (typedNow?: string) => {
      const field = {
        text: typedNow ?? latest.current.text,
        saved: latest.current.notes,
        lastSent: lastSent.current,
      };
      const typed = notesToPersist({ edited: edited.current, ...field });
      if (typed === null) {
        // Typing reverted to the saved notes (or already sent) is no longer edited, so the field follows notes added
        // elsewhere and no later save writes this copy over them.
        edited.current = stillEdited({ edited: edited.current, ...field });
        return;
      }
      lastSent.current = typed;
      edited.current = false;
      let removed = "";
      let kept = "";
      try {
        await saveCase(id, (x) => {
          if (notesToSave(typed, x.notes) === null) {
            kept = x.notes ?? "";
            return x;
          }
          const r = setCaseNotes(x, typed, latest.current.staff, new Date());
          if (r.removed.length) removed = describeFindings(r.removed);
          kept = r.case.notes ?? "";
          return r.case;
        });
      } catch {
        // Not saved: the typing stays edited, so the next save tries again.
        edited.current = true;
        lastSent.current = undefined;
        // S-111: no save path throws (blur, leaving, backgrounding and unmount call it with void). On the page the
        // refusal shows next to the field and is felt (Y-07a); after the page has gone, the text waits in memory for
        // the page's return.
        if (mounted.current) {
          setNotSaved(true);
          feel("saveFailed");
        } else unsavedNotes.set(id, { typed, base: field.saved });
        return;
      }
      // Saved: nothing typed in this case's notes waits in memory any more.
      unsavedNotes.delete(id);
      if (!mounted.current) return;
      setNotSaved(false);
      setEarlierNotSaved(false);
      // Keep anything typed while the save ran.
      setText((now) => (now === typed ? kept : now));
      setSaid(
        removed ? `Saved. ${REMOVED_ON_PHONE}${removed}.` : "Saved.",
      );
    },
    [id],
  );
  useEffect(() => {
    mounted.current = true;
    // S-111: the field has started from any text a refused save left behind; it is the field's again.
    unsavedNotes.delete(id);
    // Leaving the case page saves the notes and never blocks it. expo-router 58 has no "beforeRemove" event: "blur"
    // covers a screen pushed on top or a tab switch, and the unmount flush below covers the page being removed.
    const off = navigation.addListener("blur", () => {
      void persist();
    });
    // S-111: Gas leaving the screen (home, app switch, lock, a call) saves too: iOS may end it there without an unmount.
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background" || s === "inactive") void persist();
    });
    return () => {
      off();
      mounted.current = false;
      sub.remove();
      // Unmount flush: the latest text in the ref is saved.
      void persist();
    };
  }, [id, navigation, persist]);
  return (
    <>
      <Heading>Notes</Heading>
      <Field
        label="Notes for this case (no patient identifiers)"
        value={text}
        onChange={(v) => {
          // New typing is a new save, even if it repeats text de-identification changed.
          lastSent.current = undefined;
          // S-241: marked when typing starts, not when it is saved: leaving for another case saves after that one opened.
          if (inRoom && !edited.current) void markRoom(id);
          edited.current = true;
          // An old "Saved." would show over unsaved typing.
          setSaid("");
          setEarlierNotSaved(false);
          setText(v);
        }}
        onBlur={() => void persist(text)}
        multiline
      />
      {said ? <Notice caution={said.includes(REMOVED_ON_PHONE)}>{said}</Notice> : null}
      {notSaved && text !== (c.notes ?? "") ? (
        <Notice error>{storeWriteText(["cases"])}</Notice>
      ) : null}
      {/* S-113: typing from an earlier refused save gave way to notes saved since; that is not a refused write now. */}
      {earlierNotSaved ? <Notice error>{EARLIER_NOTES_NOT_SAVED}</Notice> : null}
      {text !== (c.notes ?? "") ? (
        <AsyncButton title="Save notes" action={() => persist(text)} />
      ) : null}
    </>
  );
}
