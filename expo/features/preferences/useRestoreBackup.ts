/**
 * C1.1 (T-C1.1): "Restore a Gas backup" on Preferences, moved out of app/(tabs)/today/about.tsx with no change to what
 * it does. A hook (use*), so the tests that draw the screen run it for real (tests/helpers/screen.ts), and part of
 * FEATURES.preferences, so the tests that read the screen's source still find every line (tests/helpers/source.ts).
 */
import { useRef } from "react";
import {
  preferencesStore,
  caseRecords,
  workspaceStore,
  myChecklistStore,
  entryNoteStore,
  attendingPrefsStore,
  drugSetStore,
  planTemplateStore,
  phraseStore,
  acgmeCaseStore,
  filingStore,
  maybeSent,
  trashStore,
} from "../../services/data";
import { mergeById, mergePrefs, readBackupFile } from "../../content/workspaceBackup";
import type { StoreView } from "../../services/store";
import { addPages, addRows } from "../../services/workspaceLog";
import { receiveFilings } from "../../services/filingRestore";
import { caseText } from "../../content/storeHealth";
import { beforeFullRestore, restoreRest } from "../../services/backup";

type Draft = (next: string | ((old: string) => string)) => void;

/** The drafts of the Preferences form a restore may fill, and where it says what it did. */
export type RestoreFields = {
  homeSite: string;
  homeAttending: string;
  setHomeSite: (v: string) => void;
  setHomeAttending: (v: string) => void;
  setInstitution: Draft;
  setContact: Draft;
  setConcentrations: Draft;
  /** `check`: the message asks the resident to do something before filing (S-872). */
  setMessage: (text: string, check: boolean) => void;
};

export function useRestoreBackup({
  homeSite,
  homeAttending,
  setHomeSite,
  setHomeAttending,
  setInstitution,
  setContact,
  setConcentrations,
  setMessage,
}: RestoreFields): (text: string) => Promise<void> {
  /** S-589: when the newest log file read on this visit was made. */
  const logTo = useRef("");
  /** Adds what this phone does not have from a backup file: every part of it is checked before the first is written. */
  const restoreBackup = async (text: string) => {
    const file = readBackupFile(text);
    const problems = caseRecords.problems();
    if (problems.closed || problems.tooMany) throw Error(caseText(problems)!);
    const newPhone = !!file.rest && (await beforeFullRestore(file));
    await filingStore.load();
    const said: string[] = [];
    /** S-686: the cases of a full backup whose page is in it too, so their log entry says what is still owed. */
    const told = new Set(file.rest ? file.parts.flatMap((p) => (p.kind === "workspace" ? p.cases.map((c) => c.draft.caseId) : [])) : []);
    let toCheck = 0;
    let logOwed = false;
    const toCheckLine = () => (toCheck ? [`${toCheck} to check on your ACGME list before filing.`] : []);
    try {
      for (const b of file.parts) {
        // S-238: the receipts first, so no case is here before what is known of its filing.
        const held = await receiveFilings(
          { filing: filingStore, log: acgmeCaseStore, workspace: workspaceStore, trash: trashStore },
          file.rest ? b : { ...b, logTo: logTo.current },
          new Date(),
        );
        if (b.kind === "acgme") {
          const r = await addRows(caseRecords, b.cases, maybeSent, [], told);
          if (file.exportedAt && file.exportedAt > logTo.current) logTo.current = file.exportedAt;
          toCheck += held;
          said.push(
            `Case log: added ${r.added}, already here ${r.kept}${r.inTrash ? `, in your Trash ${r.inTrash}` : ""}.`,
          );
          continue;
        }
        const c = await addPages(caseRecords, b.cases, maybeSent);
        if (file.rest) toCheck += held;
        said.push(`Cases: added ${c.added}, already here ${c.kept}.`);
        const add = async <T,>(name: string, store: StoreView<T>, merge: (v: T) => { merged: T; added: number; kept: number }) => {
          let r = { added: 0, kept: 0 };
          await store.update((v) => {
            const m = merge(v);
            r = m;
            return m.merged;
          });
          if (r.added || r.kept) said.push(`${name}: added ${r.added}, already here ${r.kept}.`);
        };
        await add("Checklists", myChecklistStore, (v) => mergeById(v, b.checklists, (x) => x.id));
        let prefs = 0;
        await attendingPrefsStore.update((v) => {
          const m = mergePrefs(v, b.prefs);
          prefs = m.added;
          return m.merged;
        });
        if (prefs) said.push(`Attending preferences: added ${prefs}.`);
        await add("Drug sets", drugSetStore, (v) => mergeById(v, b.drugSets, (x) => x.id));
        await add("Plan templates", planTemplateStore, (v) => mergeById(v, b.planTemplates, (x) => x.id));
        await add("Phrases", phraseStore, (v) => mergeById(v, b.phrases, (x) => x.id));
        await add("Notes", entryNoteStore, (v) => mergeById(v, b.entryNotes, (x) => x.entryId));
        // A plans backup brings the pages of logged cases, not their log entries: nothing to check until those are here.
        if (held && !file.rest) {
          said.push(`${held} logged before: restore your case log backup too.`);
          logOwed = true;
        }
      }
      await restoreRest(file, newPhone, said);
    } catch (e) {
      // The phone can refuse a write part way: what went in before it is said too.
      throw Error([...said, ...toCheckLine(), (e as Error).message].join(" "));
    }
    said.push(...toCheckLine());
    // The fields here are drafts: an empty one takes what was restored, or leaving it would save it empty again.
    const now = preferencesStore.snapshot().data;
    if (!homeSite && now.homeSite) setHomeSite(now.homeSite);
    if (!homeAttending && now.homeAttending) setHomeAttending(now.homeAttending);
    setInstitution((v) => v || now.institution);
    setContact((v) => v || now.emergencyContact);
    setConcentrations((v) => v || now.concentrations);
    setMessage(said.join(" "), toCheck > 0 || logOwed);
  };
  return restoreBackup;
}
