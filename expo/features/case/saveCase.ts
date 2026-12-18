import type { GasCase } from "../../content/caseWorkspace";
import { workspaceStore } from "../../services/data";

export const saveCase = (id: string, f: (x: GasCase) => GasCase) =>
  workspaceStore.update((v) => v.map((x) => (x.id === id ? f(x) : x)));
