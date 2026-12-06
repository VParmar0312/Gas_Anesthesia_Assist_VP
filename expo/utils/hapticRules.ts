/**
 * B-12: which events get which haptic. Pure, so tests/haptics.test.ts pins it. Success is kept for the events that
 * change the case log (a saved, imported or filed case), so the strong pattern keeps its meaning; undo and discard
 * warn; everything else is a light tap.
 */
export type HapticEvent =
  | "caseSaved"
  | "caseImported"
  | "caseFiled"
  | "caseUndone"
  | "templateSaved"
  | "draftSaved";

export type HapticKind = "success" | "warning" | "light";

const KIND: Record<HapticEvent, HapticKind> = {
  caseSaved: "success",
  caseImported: "success",
  caseFiled: "success",
  caseUndone: "warning",
  templateSaved: "light",
  draftSaved: "light",
};

export const hapticKind = (e: HapticEvent): HapticKind => KIND[e];
