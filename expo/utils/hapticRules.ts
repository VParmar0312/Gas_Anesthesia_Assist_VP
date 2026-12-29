/**
 * B-12: which events get which haptic. Pure, so tests/haptics.test.ts pins it. Success is kept for the events that
 * change the case log (a saved, imported or filed case), so the strong pattern keeps its meaning; undo and discard
 * warn; a save that failed plays the error pattern (Y-07a: Apple HIG, notification feedback); everything else is a
 * light tap.
 *
 * U2.4 (S-078): an answer chosen in a sheet is a selection tick (the system's picker feel); a finished checklist section
 * is a light tap; a case built from Capture is a light tap (success stays with changes to the case log: a built case goes
 * to Plan, not to the log); a filing whose read-back found a real mismatch warns (readBackMismatch, below).
 *
 * C3.2: a tick on a checklist has none (the owner's default); its box and check are enough.
 */
export type HapticEvent =
  | "caseSaved"
  | "caseImported"
  | "caseFiled"
  | "caseUndone"
  | "templateSaved"
  | "draftSaved"
  | "answerChosen"
  | "saveFailed"
  | "sectionComplete"
  | "caseBuilt"
  | "filingMismatch"
  | "backupMade"
  | "swipeArmed"
  | "detentCrossed"
  | "stepChanged";

export type HapticKind = "success" | "warning" | "error" | "light" | "selection";

const KIND: Record<HapticEvent, HapticKind> = {
  caseSaved: "success",
  caseImported: "success",
  caseFiled: "success",
  caseUndone: "warning",
  templateSaved: "light",
  draftSaved: "light",
  // S-005, U2.4: an answer tapped in the log sheet. The answer leaving the sheet is the visible counterpart.
  answerChosen: "selection",
  saveFailed: "error",
  // U2.4: the section's rail is full and it folds; the fold is the visible counterpart.
  sectionComplete: "light",
  // U2.4: Capture made a case (it goes to Plan, not the case log, so not a success); the case page opening with its
  // sections is the visible counterpart.
  caseBuilt: "light",
  // U2.4: the read-back found a real mismatch (readBackMismatch); the read-back notice is the visible counterpart.
  filingMismatch: "warning",
  // C3.2 (craft program §3.4, map v2): the four below. A backup file handed over; the notice or the date in Preferences is
  // the visible counterpart. Not a success, which stays with changes to the case log.
  backupMade: "light",
  // The finger passed the point where letting go runs the row's action (C3.5); the row's panel is the counterpart.
  swipeArmed: "selection",
  // A sheet went past one of its heights (C3.6); the sheet itself is the counterpart.
  detentCrossed: "selection",
  // One step of a glove stepper; the value beside it is the counterpart.
  stepChanged: "selection",
};

/** The whole table, for the catalogue and the test. */
export const hapticEvents = Object.keys(KIND) as HapticEvent[];
export const hapticKind = (e: HapticEvent): HapticKind => KIND[e];

/**
 * U2.4: the read-back notes (content/acgme/filingFlow.ts, a submitted case reading the ACGME list) that are a real
 * mismatch and play filingMismatch: the table was incomplete, the case is not on the list yet, or Gas could not verify a
 * single entry. A note that only asks the resident to look does not buzz: open the case list, a page Gas refused, or
 * no case table on the page (the resident is on the wrong page, so nothing was read back). Neither does a note this
 * list does not know. tests/haptics.test.ts drives the flow to each note and pins which buzz.
 */
const MISMATCH_NOTES: readonly RegExp[] = [
  /^Gas could not read one complete case table\./, // incomplete fields
  / is not on this list yet\./, // not on the list yet
  /^Gas could not verify a single entry for /, // could not verify
];

export const readBackMismatch = (note: string): boolean => MISMATCH_NOTES.some((re) => re.test(note));

/**
 * U2.4: the one expo-haptics call each kind plays, as it is written in services/haptics.ts. Pure text, so a test checks
 * that every kind has exactly one call and that the service makes it.
 */
export const HAPTIC_CALL: Record<HapticKind, string> = {
  success: "Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)",
  warning: "Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)",
  error: "Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)",
  light: "Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)",
  selection: "Haptics.selectionAsync()",
};
