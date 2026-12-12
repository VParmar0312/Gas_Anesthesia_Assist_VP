/**
 * B-31: "Your note" on a Library page. Read mode shows the note; Edit opens a field. Saving runs the on-device
 * de-identifier (content/entryNotes.ts) and says what it replaced, before the save, as the quick log does.
 */
import React, { useState } from "react";
import {
  AsyncButton,
  Button,
  Card,
  Field,
  Notice,
  Txt,
} from "../components/ui";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  entryNoteStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { staffNames } from "../content/acgme/quickLog";
import { caseStaff } from "../content/caseWorkspace";
import { cleanNote, MAX_NOTE, setNote } from "../content/entryNotes";
import { useLock } from "./AppLock";
import { describeFindings } from "../utils/deidentify";

export function EntryNoteCard({ entryId }: { entryId: string }) {
  const { data: notes, loaded, error } = useStore(entryNoteStore);
  const note = notes.find((n) => n.entryId === entryId);
  const [draft, setDraft] = useState<string | null>(null);
  // Attendings the resident already logged or saved preferences for are staff, not patients: their names stay.
  const { data: logged } = useStore(acgmeCaseStore);
  const { data: prepared } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { locked } = useLock();
  if (locked || !loaded || error) return null;
  const staff = [...staffNames(logged), ...caseStaff(prepared, prefs)];
  if (draft === null)
    return note ? (
      <Card tone="amber">
        <Txt bold size={15}>
          Your note
        </Txt>
        <Txt>{note.text}</Txt>
        <Txt muted size={13}>
          {`Saved ${note.updatedAt.slice(0, 10)} · on this phone only`}
        </Txt>
        <Button title="Edit note" subtle onPress={() => setDraft(note.text)} />
      </Card>
    ) : (
      <Button
        title="Add a note"
        subtle
        hint="Your own note on this page, kept on this phone and found by Library search."
        onPress={() => setDraft("")}
      />
    );
  const check = cleanNote(draft, staff);
  return (
    <Card tone="amber">
      <Field
        label="Your note"
        value={draft}
        onChange={(v) => setDraft(v.slice(0, MAX_NOTE))}
        multiline
      />
      <Txt muted size={13}>
        {`On this phone only, never a patient detail. ${draft.length} of ${MAX_NOTE} characters.`}
      </Txt>
      {check.findings.length > 0 && (
        <Notice>{`Possible patient identifiers (${describeFindings(check.findings)}). Saving replaces them: ${check.text}`}</Notice>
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
      <Button title="Cancel" subtle onPress={() => setDraft(null)} />
    </Card>
  );
}
