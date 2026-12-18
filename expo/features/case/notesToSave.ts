/**
 * S-075: what the case notes field still has to save. The field saves when focus leaves it, when the case page loses
 * focus (the navigation "blur" event: a screen pushed on top or a tab switch) and when it unmounts (the page or the
 * section is removed), as well as on "Save notes". expo-router 58 has no "beforeRemove" event, so the unmount flush
 * stands in for it. These decide whether any of those has work. Pure, so the test can check them without rendering.
 *
 * Returns the typed text when it differs from both the saved notes and the text last sent to be saved, else null.
 * "Last sent" matters because de-identification can make the saved notes differ from what was typed: without it,
 * leaving the page would save the same typed text twice.
 */
export function notesToSave(
  text: string,
  saved: string | undefined,
  lastSent?: string,
): string | null {
  if (text === (saved ?? "")) return null;
  if (lastSent !== undefined && text === lastSent) return null;
  return text;
}

/**
 * The save the field may run on its own. Only text the resident edited since the last save is saved: a field that
 * was not edited holds an old copy, and saving it would overwrite notes added elsewhere (the dose line from a drug
 * page, S-054) with no tap and no message.
 */
export function notesToPersist(field: {
  edited: boolean;
  text: string;
  saved: string | undefined;
  lastSent?: string;
}): string | null {
  if (!field.edited) return null;
  return notesToSave(field.text, field.saved, field.lastSent);
}

/**
 * Whether the field still holds typing to save, checked when a save finds nothing to send. Typing that was reverted
 * to the saved notes, or text already sent, is not typing to save: left marked edited, the field would keep its old
 * copy when notes are added elsewhere (the S-054 dose line) and the next save would write that copy over them.
 */
export function stillEdited(field: {
  edited: boolean;
  text: string;
  saved: string | undefined;
  lastSent?: string;
}): boolean {
  return field.edited && notesToSave(field.text, field.saved, field.lastSent) !== null;
}

/**
 * The text the field shows when the saved notes change. A field that was not edited follows the saved notes; one
 * with unsaved typing keeps it. A field whose text still equals the saved notes it showed before the change (typing
 * reverted, no save in between) has no typing to keep, so it follows too. "previous" is the saved notes before the
 * change; omitted, it counts as no notes.
 */
export function followSavedNotes(
  edited: boolean,
  text: string,
  saved: string | undefined,
  previous?: string,
): string {
  if (edited && text !== (previous ?? "")) return text;
  return saved ?? "";
}

/**
 * S-113: what the notes field says when typing a refused save left in memory was dropped because the notes were saved
 * since (startingNotes' "dropped"). Nothing is being refused now, so it is not the store's write-refused text.
 */
export const EARLIER_NOTES_NOT_SAVED =
  "Notes you typed earlier could not be saved; the notes saved since are shown.";

/** S-111: typed notes a refused save left in memory, with the saved notes they were typed over. */
export type UnsavedNotes = { typed: string; base: string | undefined };

/**
 * S-111: where the notes field starts when it opens. Typed notes that a refused save left in memory come back, still
 * edited, only while the saved notes are still the ones they were typed over. If the notes were saved since (a dose
 * line added from a drug page, S-054, or notes saved from the case on another tab), the newer notes win and
 * "dropped" says the earlier typing was not saved: the waiting copy never writes over them.
 */
export function startingNotes(
  waiting: UnsavedNotes | undefined,
  saved: string | undefined,
): { text: string; edited: boolean; dropped: boolean } {
  if (waiting && (waiting.base ?? "") === (saved ?? "")) {
    return { text: waiting.typed, edited: true, dropped: false };
  }
  return { text: saved ?? "", edited: false, dropped: waiting !== undefined };
}
