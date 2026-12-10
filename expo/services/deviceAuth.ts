/**
 * B-14: Face ID (or the device passcode) through expo-local-authentication. Loaded only when this binary has the
 * native module, so a build made before it was added (or the web preview) runs unlocked rather than crashing.
 * Gas never sees a biometric or the passcode: iOS answers yes or no.
 */
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";

type LA = typeof import("expo-local-authentication");

function module(): LA | null {
  if (Platform.OS === "web") return null;
  if (!requireOptionalNativeModule("ExpoLocalAuthentication")) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-local-authentication") as LA;
}

/** True when the phone has a passcode, Face ID or Touch ID set up, so there is something to ask for. */
export async function deviceCanLock(): Promise<boolean> {
  const la = module();
  if (!la) return false;
  try {
    return (await la.getEnrolledLevelAsync()) > la.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

let lastAuthAt: number | undefined;

/** When the resident last authenticated in this session (ms), for the filing check with the lock off (L-20). */
export const lastDeviceAuthAt = () => lastAuthAt;

/** Ask iOS for Face ID, falling back to the passcode. Resolves true only on success. */
export async function authenticate(promptMessage: string): Promise<boolean> {
  const la = module();
  if (!la) return false;
  try {
    const r = await la.authenticateAsync({
      promptMessage,
      cancelLabel: "Cancel",
      disableDeviceFallback: false,
    });
    if (r.success) lastAuthAt = Date.now();
    return r.success;
  } catch {
    return false;
  }
}
