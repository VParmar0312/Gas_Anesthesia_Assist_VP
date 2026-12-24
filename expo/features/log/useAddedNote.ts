import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { addedNote } from "../../content/acgme/onAcgme";
import { acgmeCaseStore, filingStore, useStore } from "../../services/data";

/** The labels just added, those among them the resident said are on ACGME, and (S-516) what was done to cases already here. */
type Added = { ids: readonly string[]; said: readonly string[]; also?: string };

/**
 * S-353: what was done with the cases just added, `done` being "added" or "brought in". The confirm sheet opens on the
 * same screen, so the note follows the cases as they are finished; it goes when the screen is left.
 */
export function useAddedNote(done: string): [string, (added: Added | null) => void] {
  const { data: log } = useStore(acgmeCaseStore);
  const { data: filing } = useStore(filingStore);
  const [added, setAdded] = useState<Added | null>(null);
  useFocusEffect(useCallback(() => () => setAdded(null), []));
  const rows = added ? log.filter((c) => added.ids.includes(c.caseId)) : [];
  const note = added && rows.length ? addedNote(rows, filing, added.said, done) : "";
  return [[note, added?.also].filter(Boolean).join(/\.$/.test(note) ? " " : ". "), setAdded];
}
