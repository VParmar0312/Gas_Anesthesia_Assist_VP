import { useSyncExternalStore } from "react";
import { caseRecords } from "../../services/data";
import { feel } from "../../services/haptics";
import { setNotMine } from "../../services/workspaceLog";
import { refusedText, UNDO_DELETE_MS } from "../case/undoDelete";

/**
 * S-244: the cases just marked "Not my case", for as long as Undo is offered. Kept outside the screens, because marking
 * the case the OR tab shows draws that tab anew.
 */
type Marks = {
  ids: readonly string[];
  failed: string;
  /** C2.4 (D-74): when it last said something and when a mark was last refused, in the order of `nextSaid`. */
  at: number;
  refusedAt: number;
};
let marks: Marks = { ids: [], failed: "", at: 0, refusedAt: 0 };
let count = 0;
/** The order of what the footer of the case on the OR tab is given to say; it shows the newest alone (usePageState.ts). */
export const nextSaid = () => ++count;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

const set = (more: Partial<Marks>) => {
  marks = { ...marks, ...more };
  listeners.forEach((l) => l());
};
/** Undo goes after the time a deleted case has; C2.4: with `stays` (features/useToastLife.ts) it waits to be closed. */
const offer = (ids: readonly string[], stays: boolean) => {
  clearTimeout(timer);
  if (!stays) timer = setTimeout(() => set({ ids: [] }), UNDO_DELETE_MS);
  set({ ids });
};
/** C2.4 (D-74): over the case on the OR tab an Undo that was to wait for its cross has its time after all. */
export const leaveSoon = () => {
  if (marks.ids.length) offer(marks.ids, false);
};
/** The line that says a mark was not saved never leaves by itself (C2.4, S-127 item 3); its cross puts it away. */
const write = (id: string, on: boolean) =>
  setNotMine(caseRecords, id, on).catch((e: unknown) => {
    feel("saveFailed");
    const at = nextSaid();
    set({ failed: refusedText(e), at, refusedAt: at });
    return null;
  });

/** Marks the case. True once it is saved. */
export async function takeOut(id: string, stays = false): Promise<boolean> {
  set({ failed: "" });
  const done = await write(id, true);
  if (done) {
    set({ at: nextSaid() });
    offer([...marks.ids, id], stays);
  }
  return !!done;
}

/** Undo: the case marked last comes back. A refused write keeps Undo. */
export async function bringBack(stays = false): Promise<void> {
  const { ids } = marks;
  const id = ids.at(-1);
  if (!id) return;
  if ((await write(id, false)) !== null) set({ ids: marks.ids.filter((x) => x !== id), failed: "", at: nextSaid() });
  else offer(marks.ids.length ? marks.ids : ids, stays);
}

/** The cross: the refusal alone, the Undo alone, or both where they are one line. */
export const closeNotMine = (what: "failed" | "undo" | "both") =>
  set({ ...(what === "undo" ? null : { failed: "" }), ...(what === "failed" ? null : { ids: [] }) });

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => marks;
export const useNotMine = (): Marks => useSyncExternalStore(subscribe, now, now);
