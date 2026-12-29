import { requireOptionalNativeModule } from "expo";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { flagSwitchesShown } from "../content/flags";
import { NATIVE_GAS_SYSTEM } from "../content/native";
import { launchesIn, megabytes, sinceStart, withLaunch, type Launch } from "../utils/launchTimes";
import { gasStorage } from "./data";
import { runningBundle } from "./updateInfo";

/**
 * C3.1 (T-C3.1, spike S12): the launch readout. Tester builds only. It asks the local module GasSystem itself, and nothing a
 * crisis page can reach imports this file (tests/static-scope.test.ts). Kept on the phone under a key that an erase takes
 * with the rest; it holds times and no text of the resident's.
 */
export const LAUNCHES_KEY = "gas:launches:v1";
type GasSystem = { processStartMs(): number; memoryFootprintBytes(): number };

export const launchReadoutShown = (): boolean =>
  flagSwitchesShown({ platform: Platform.OS, profile: Constants.expoConfig?.extra?.buildProfile });

let firstPath: string | null = null;
let marked = false;
/** The root layout tells every path; the first page that is one ("/" only leads on) is where Gas opened. */
export function openedOn(path: string): void {
  if (path !== "/") firstPath ??= path;
}

let lock: boolean | null = null;
/** Whether Gas opened locked: the lock's first answer once it has one. An unlock after that is not this launch's state. */
export function markLock(locked: boolean): void {
  lock ??= locked;
}

/** Today's first layout. Only the first call of a launch counts, and only when Gas opened on Today. */
export function markToday(engine: string): void {
  if (marked) return;
  marked = true;
  if (!launchReadoutShown() || !NATIVE_GAS_SYSTEM || Platform.OS !== "ios") return;
  const system = requireOptionalNativeModule<GasSystem>("GasSystem");
  if (!system) return;
  const layoutAt = Date.now();
  const start = read(() => system.processStartMs());
  requestAnimationFrame(() => {
    const frameAt = Date.now();
    setTimeout(() => {
      // A lock that has not answered by now would put this launch among the wrong ones.
      if (firstPath !== "/today" || lock === null) return;
      void keep({
        at: new Date(layoutAt).toISOString(),
        bundle: runningBundle().bundle,
        engine,
        locked: lock,
        layoutMs: sinceStart(start, layoutAt),
        frameMs: sinceStart(start, frameAt),
        memoryMB: megabytes(read(() => system.memoryFootprintBytes())),
      });
    }, 5000);
  });
}
function read(ask: () => number): number | null {
  try {
    return ask();
  } catch {
    return null;
  }
}
/** A launch that cannot be kept is only a missing number. */
async function keep(launch: Launch): Promise<void> {
  try {
    await gasStorage.setItem(LAUNCHES_KEY, JSON.stringify(withLaunch(await readLaunches(), launch)));
  } catch {
    // Nothing to say: the readout has one launch less.
  }
}
export async function readLaunches(): Promise<Launch[]> {
  return launchesIn(await gasStorage.getItem(LAUNCHES_KEY).catch(() => null));
}
