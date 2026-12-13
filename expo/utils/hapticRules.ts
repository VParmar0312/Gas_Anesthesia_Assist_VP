/**
 * B-12: which events get which haptic. Pure, so tests/haptics.test.ts pins it. Success is kept for the events that
 * change the case log (a saved, imported or filed case), so the strong pattern keeps its meaning; undo and discard
 * warn; a save that failed plays the error pattern (Y-07a: Apple HIG, notification feedback); everything else is a
 * light tap.
 */
export type HapticEvent =
  | "caseSaved"
  | "caseImported"
  | "caseFiled"
  | "caseUndone"
  | "templateSaved"
  | "draftSaved"
  | "answerChosen"
  | "saveFailed";

export type HapticKind = "success" | "warning" | "error" | "light";

const KIND: Record<HapticEvent, HapticKind> = {
  caseSaved: "success",
  caseImported: "success",
  caseFiled: "success",
  caseUndone: "warning",
  templateSaved: "light",
  draftSaved: "light",
  // S-005: an answer tapped in the log sheet. The answer leaving the sheet is the visible counterpart.
  answerChosen: "light",
  saveFailed: "error",
};

export const hapticKind = (e: HapticEvent): HapticKind => KIND[e];
