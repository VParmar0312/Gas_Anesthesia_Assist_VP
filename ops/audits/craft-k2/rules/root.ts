/** The checkout the scripts run against: the worktree, or a copy with a fault or a trial cure in it (GAS=<path to expo>). */
import { createRequire } from "node:module";
import { resolve } from "node:path";
export const ROOT = process.env.GAS ?? resolve(__dirname, "../../../../expo");
const load = createRequire(`${ROOT}/tests/x.test.ts`);
/** A module of the app or a test helper, by its path from expo/. */
export const app = (path: string): any => load(`${ROOT}/${path}`);
