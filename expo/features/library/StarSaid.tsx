import React, { useEffect, useSyncExternalStore } from "react";
import { MessageFooter, Toast } from "../../components/ui";
import { createSlot } from "../../utils/slot";
import { lockedNow, useLock } from "../AppLock";
import { useToastLife } from "../useToastLife";

/** What the menu of a result did last. An object of its own each time, so the same words said again are a new message. */
const said = createSlot<{ message: string; n: number } | null>(null);
const leave = () => said.set(null);
let n = 0;

/**
 * C3.5 (T-C3.5): a result's menu saved or removed its page, and the row draws no star, so the Library says it. Not once Gas is
 * locked or out of sight: the person has gone, and the message would wait for them.
 */
export function sayStar(saved: boolean) {
  if (!lockedNow()) said.set({ message: saved ? "Saved to Favorites" : "Removed from Favorites", n: ++n });
}

/** The Library's own message, above the tab bar for as long as every message without Undo stays (utils/toastLife.ts). */
export function StarSaid() {
  const last = useSyncExternalStore(said.subscribe, said.get, said.get);
  const { locked, hidden } = useLock();
  const away = locked || hidden;
  const stays = useToastLife(last, {}, leave);
  // Gas is covered, or the Library goes: it is not said again when they come back.
  useEffect(() => (away ? leave() : undefined), [away]);
  useEffect(() => leave, []);
  return <MessageFooter>{last ? <Toast key={last.n} message={last.message} onClose={stays ? leave : undefined} /> : null}</MessageFooter>;
}
