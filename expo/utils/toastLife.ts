import { AX1 } from "../constants/theme";

/** C2.4: how long a message after an action stays (craft program C2.4; WCAG 2.2.1): with Undo or Redo, and without. */
export const TOAST_UNDO_MS = 6000;
export const TOAST_MS = 3000;

/**
 * Milliseconds until a message leaves by itself, or null when it stays until it is closed: an error, or a message with
 * something still to read or do (`stays`), and every message while VoiceOver runs or at the accessibility text sizes. A
 * message that stays must have its cross. The message of a pending delete does not ask here: it goes with the delete
 * (features/case/undoDelete.ts), so that its Undo is never offered after the case is gone.
 */
export function toastLifeMs({
  undo = false,
  stays = false,
  screenReader = false,
  fontScale = 1,
}: {
  undo?: boolean;
  stays?: boolean;
  screenReader?: boolean;
  fontScale?: number;
}): number | null {
  if (stays || screenReader || fontScale >= AX1) return null;
  return undo ? TOAST_UNDO_MS : TOAST_MS;
}
