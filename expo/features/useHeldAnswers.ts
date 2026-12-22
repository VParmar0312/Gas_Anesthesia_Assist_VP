import { useState } from "react";
import { useLock } from "./AppLock";

/** A calculator's fields and choices by id; null until one is changed. */
export type HeldAnswers = Record<string, string> | null;

/**
 * S-415: the answers of a calculator opened over a case, held by the page: its sheet is taken away while another page is
 * in front (GuardedModal), so a trip to Crisis and back lost them. In memory only. The page forgets them on Close, and
 * they are forgotten here when Gas locks.
 */
export function useHeldAnswers() {
  const { locked } = useLock();
  const held = useState<HeldAnswers>(null);
  if (locked && held[0]) held[1](null);
  return held;
}
