import { markCurrent, markInRoom } from "../../content/caseNow";
import type { GasCase } from "../../content/caseWorkspace";
import { workspaceStore } from "../../services/data";

/** `inRoom` (S-241): the edit was made in In room, so the same write makes the case the current one. */
export const saveCase = (id: string, f: (x: GasCase) => GasCase, inRoom = false) =>
  workspaceStore.update((v) => {
    const next = v.map((x) => (x.id === id ? f(x) : x));
    return inRoom ? markInRoom(next, id, new Date()) : next;
  });

/**
 * S-241: the case was opened or worked in In room, or, with `inRoom` false, worked on from another page (markCurrent). A
 * refused write says nothing: no work of the resident's is in it.
 */
export const markRoom = (id: string, inRoom = true) =>
  workspaceStore.update((v) => (inRoom ? markInRoom : markCurrent)(v, id, new Date())).catch(() => undefined);
