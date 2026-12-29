import { requireOptionalNativeModule } from "expo";

/**
 * C3.1 (S-824): which JavaScript this launch runs. Four values the updates module registered when Gas opened, read and
 * nothing else: the JavaScript package that can fetch an update or restart Gas is never imported (tests/updates-config.test.ts).
 */
type Native = { isEnabled?: boolean; updateId?: string | null; runtimeVersion?: string | null; isEmbeddedLaunch?: boolean };
export type RunningBundle = { /** "built-in", or the update's id. */ bundle: string; /** The build's runtime string. */ runtime: string | null };

export function runningBundle(native: Native | null = requireOptionalNativeModule<Native>("ExpoUpdates")): RunningBundle {
  const id = native?.isEnabled && !native.isEmbeddedLaunch && native.updateId ? native.updateId.toLowerCase() : "built-in";
  return { bundle: id, runtime: native?.runtimeVersion || null };
}
