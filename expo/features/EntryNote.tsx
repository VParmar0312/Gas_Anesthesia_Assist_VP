/**
 * B-31: "Your note" on a Library page. Read mode shows the note; Edit opens a field. Saving runs the on-device
 * de-identifier (content/entryNotes.ts) and says what it replaced, before the save, as the quick log does.
 */
import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Pressable } from "./Pressable";
import {
  AsyncButton,
  Button,
  Card,
  Field,
  Notice,
  Txt,
  useTheme,
} from "../components/ui";
import { Icon } from "../components/ui/Icon";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  entryNoteStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { staffNames } from "../content/acgme/quickLog";
import { caseStaff } from "../content/caseWorkspace";
import type { BarAction } from "../content/barItems";
import { cleanNote, MAX_NOTE, setNote } from "../content/entryNotes";
import { useLock } from "./AppLock";
import { describeTaken } from "../content/planCheck";
import { dayTitleIn } from "../utils/dayTitle";
import { localDate } from "../content/serviceDay";

/**
 * S-008 (packet 008: "header icons for favourite and note, no full-width buttons"): the header's note icon opens the
 * card's editor on the same page. A tiny listener set rather than lifted state, so the card keeps its own draft.
 */
const openers = new Set<(entryId: string) => void>();
/** U3.8 (S-084): the day a note was saved, in the phone's own time zone, as Today's title writes a day. */
const savedDay = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso.slice(0, 10)
    : dayTitleIn(localDate(d), localDate());
};

export function openEntryNote(entryId: string) {
  openers.forEach((open) => open(entryId));
}

/**
 * C2.5: the page's note, for the React icon below and for the system's own bar item (Screen's `barActions`). Null while the
 * app is locked (B-14), and until the notes are read or if they could not be.
 */
export function useNoteItem(entryId: string): BarAction | null {
  const { data: notes, loaded, error } = useStore(entryNoteStore);
  const { locked } = useLock();
  const has = notes.some((n) => n.entryId === entryId);
  if (locked || !loaded || error) return null;
  return {
    key: "note",
    title: has ? "Edit note" : "Add a note",
    // Seen as well as said: a page with a note has its icon in the accent colour, on either bar.
    tint: has ? "accent" : undefined,
    hint: "Your own note on this page, kept on this phone and found by Library search.",
    icon: "square.and.pencil",
    iconOnly: true,
    onPress: () => openEntryNote(entryId),
  };
}

export function NoteIcon({ entryId }: { entryId: string }) {
  const t = useTheme();
  const note = useNoteItem(entryId);
  if (!note) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={note.title}
      accessibilityHint={note.hint}
      hitSlop={4}
      onPress={note.onPress}
      style={({ pressed }) => ({
        minWidth: 44,
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name="notebook" size={24} color={note.tint ? t.accent : t.muted} />
    </Pressable>
  );
}

export function EntryNoteCard({ entryId }: { entryId: string }) {
  const { data: notes, loaded, error } = useStore(entryNoteStore);
  const note = notes.find((n) => n.entryId === entryId);
  const [draft, setDraft] = useState<string | null>(null);
  // Attendings the resident already logged or saved preferences for are staff, not patients: their names stay.
  const { data: logged } = useStore(acgmeCaseStore);
  const { data: prepared } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { locked } = useLock();
  useEffect(() => {
    const open = (id: string) => {
      if (id !== entryId) return;
      setDraft((d) => d ?? note?.text ?? "");
    };
    openers.add(open);
    return () => {
      openers.delete(open);
    };
  }, [entryId, note?.text]);
  const staff = useMemo(() => [...staffNames(logged), ...caseStaff(prepared, prefs)], [logged, prepared, prefs]);
  // S-774: the check is slower than a key press, so typing does not wait for it. Saving checks the text again.
  const shown = useDeferredValue(draft);
  const check = useMemo(() => cleanNote(shown ?? "", staff), [shown, staff]);
  if (locked || !loaded || error) return null;
  if (draft === null)
    return note ? (
      <Card tone="slate">
        <Txt bold role="body">
          Your note
        </Txt>
        <Txt>{note.text}</Txt>
        <Txt muted role="secondary">
          {`Saved ${savedDay(note.updatedAt)} · on this phone only`}
        </Txt>
        <Button title="Edit note" subtle onPress={() => setDraft(note.text)} />
      </Card>
    ) : null;
  return (
    <Card tone="slate">
      <Field
        label="Your note"
        value={draft}
        onChange={(v) => setDraft(v.slice(0, MAX_NOTE))}
        multiline
        // S-008 review: the header icon opens this field; focus moves to it so VoiceOver says what opened.
        autoFocus
      />
      <Txt muted role="secondary">
        {`On this phone only, never a patient detail. ${draft.length} of ${MAX_NOTE} characters.`}
      </Txt>
      {check.findings.length > 0 && (
        <Notice caution>{`Possible patient identifiers (${describeTaken(check.findings)}). Saving replaces them: ${check.text}`}</Notice>
      )}
      <AsyncButton
        title={draft.trim() ? "Save note" : note ? "Delete note" : "Done"}
        action={async () => {
          await entryNoteStore.update((v) =>
            setNote(v, entryId, draft, new Date(), staff),
          );
          setDraft(null);
        }}
      />
      <Button title="Cancel" plain onPress={() => setDraft(null)} />
    </Card>
  );
}
