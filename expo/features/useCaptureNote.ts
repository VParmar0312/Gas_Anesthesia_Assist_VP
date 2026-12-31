/**
 * S-346: the one writer of the kept Start a case note (services/captureNote.ts). The root layout calls it once: it reads
 * the note at launch, drops it when the local day changes, and keeps the open and held drafts when Gas goes inactive or
 * to the background.
 */
import { useEffect } from "react";
import { AppState } from "react-native";
import { staffNames } from "../content/acgme/quickLog";
import { heldCaptures } from "../content/captureHold";
import { caseStaff } from "../content/caseWorkspace";
import { captureNote } from "../services/captureNote";
import { keepOutOfPhoneBackup } from "../services/gasSystem";
import { acgmeCaseStore, attendingPrefsStore, workspaceStore } from "../services/data";
import { useLocalDay } from "../services/useServiceDay";

captureNote.leaveOut = keepOutOfPhoneBackup;

/** The names Capture keeps. A store not read yet gives none, so more is taken out, never less. */
const staff = () => [
  ...staffNames(acgmeCaseStore.snapshot().data, undefined),
  ...caseStaff(workspaceStore.snapshot().data, attendingPrefsStore.snapshot().data),
];

export function useCaptureNote() {
  const today = useLocalDay();
  useEffect(() => void captureNote.dropOldDays(today), [today]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") return;
      const drafts = heldCaptures();
      if (drafts.length) void captureNote.save(drafts, staff());
    });
    return () => sub.remove();
  }, []);
}
