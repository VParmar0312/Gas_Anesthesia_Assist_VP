/**
 * B-31: the resident's own note on any Library entry (a drug, a setup, a block, a topic). Notes stay on this phone
 * (encrypted sync waits for Phase C), go in the plans-and-checklists backup, and are found by Library search. The text
 * passes the on-device de-identifier before it is kept (D-07): a note is about the reference, never about a patient.
 */
import { deidentify, Finding } from "../utils/deidentify";

export interface EntryNote {
  /** The catalog entry's id (content/catalog.ts). */
  entryId: string;
  text: string;
  updatedAt: string;
}

/** About a page of text; long enough for a dose habit or a pearl, short enough to stay a note. */
export const MAX_NOTE = 2000;

export const isEntryNotes = (v: unknown): v is EntryNote[] =>
  Array.isArray(v) &&
  v.every(
    (n) =>
      !!n &&
      typeof n === "object" &&
      typeof (n as EntryNote).entryId === "string" &&
      (n as EntryNote).entryId.length > 0 &&
      typeof (n as EntryNote).text === "string" &&
      (n as EntryNote).text.length <= MAX_NOTE &&
      typeof (n as EntryNote).updatedAt === "string",
  ) &&
  new Set(v.map((n: EntryNote) => n.entryId)).size === v.length;

/**
 * The note as it will be kept: trimmed, cut to MAX_NOTE, identifiers replaced by their tags. `keepNames` are staff the
 * resident already logged or saved preferences for (an attending is not a patient), as the quick log keeps them.
 */
export function cleanNote(
  text: string,
  keepNames: string[] = [],
): { text: string; findings: Finding[] } {
  const r = deidentify(text.trim().slice(0, MAX_NOTE), keepNames);
  return { text: r.clean.slice(0, MAX_NOTE), findings: r.findings };
}

/** Saves, replaces or (with empty text) removes the note on one entry. The text is cleaned here, not by the caller. */
export function setNote(
  notes: EntryNote[],
  entryId: string,
  text: string,
  now: Date,
  keepNames: string[] = [],
): EntryNote[] {
  const rest = notes.filter((n) => n.entryId !== entryId);
  const clean = cleanNote(text, keepNames).text;
  return clean
    ? [...rest, { entryId, text: clean, updatedAt: now.toISOString() }]
    : rest;
}

/** entryId → note text, for search. */
export const noteText = (notes: EntryNote[]): Record<string, string> =>
  Object.fromEntries(notes.map((n) => [n.entryId, n.text]));
