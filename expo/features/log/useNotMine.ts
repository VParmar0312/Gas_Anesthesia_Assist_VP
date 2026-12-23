import { useSyncExternalStore } from "react";
import { caseRecords } from "../../services/data";
import { feel } from "../../services/haptics";
import { setNotMine } from "../../services/workspaceLog";
import { refusedText, UNDO_DELETE_MS } from "../case/undoDelete";

/**
 * S-244: the cases just marked "Not my case", for as long as Undo is offered. Kept outside the screens, because marking
 * the case the OR tab shows draws that tab anew.
 */
type Marks = { ids: readonly string[]; failed: string };
let marks: Marks = { ids: [], failed: "" };
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

const set = (more: Partial<Marks>) => {
  marks = { ...marks, ...more };
  listeners.forEach((l) => l());
};
/** Undo, or the line that says a mark was not saved, goes after the time a deleted case has. */
const show = (more: Partial<Marks>) => {
  clearTimeout(timer);
  timer = setTimeout(() => set({ ids: [], failed: "" }), UNDO_DELETE_MS);
  set(more);
};
const write = (id: string, on: boolean) =>
  setNotMine(caseRecords, id, on).catch((e: unknown) => {
    feel("saveFailed");
    show({ failed: refusedText(e) });
    return null;
  });

/** Marks the case. True once it is saved. */
export async function takeOut(id: string): Promise<boolean> {
  set({ failed: "" });
  const done = await write(id, true);
  if (done) show({ ids: [...marks.ids, id] });
  return !!done;
}

/** Undo: the case marked last comes back. A refused write keeps Undo. */
export async function bringBack(): Promise<void> {
  const id = marks.ids.at(-1);
  if (id && (await write(id, false)) !== null) set({ ids: marks.ids.filter((x) => x !== id), failed: "" });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const now = () => marks;
export const useNotMine = (): Marks => useSyncExternalStore(subscribe, now, now);
