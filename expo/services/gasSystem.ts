/**
 * S-891 (D-151), S-962 (D-152): what Gas asks of its own native part (modules/gas-system) beside the launch readout. All of it
 * is optional: a binary made without a part, the web and Android go on with the cover JavaScript draws (features/AppLock.tsx).
 */
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { iosMajor, nativeOn, type NativeFeature } from "../content/native";

type GasSystem = {
  setPrivacyCover?(wanted: boolean, color: string): void;
  privacyCoverDone?(): void;
  keepOutOfPhoneBackup?(key: string): boolean;
};

/** A part that is missing or fails takes nothing down with it. */
function ask<R>(feature: NativeFeature, call: (system: GasSystem) => R): R | undefined {
  try {
    const env = { os: Platform.OS, iosVersion: iosMajor(Platform.Version), has: (name: string) => !!requireOptionalNativeModule(name) };
    const system = nativeOn(feature, env) ? requireOptionalNativeModule<GasSystem>("GasSystem") : null;
    if (system) return call(system);
  } catch {
    // The cover JavaScript draws is still there, and the web session is left out of backups without being asked.
  }
}

/** Whether iOS puts a blank page in `color` over Gas the moment it leaves the front. */
export const wantCover = (wanted: boolean, color: string) =>
  ask("privacyCover", (system) => system.setPrivacyCover?.(wanted, color));

/** What belongs in front is drawn, so that page may go. Said while Gas is not in front, it does nothing. */
export const coverDone = () => ask("privacyCover", (system) => system.privacyCoverDone?.());

/**
 * After each write: the phone's own backups leave this value out (one of over 1,024 characters, as `pack` makes it). True
 * when iOS has marked its file so.
 */
export const keepOutOfPhoneBackup = (key: string): boolean =>
  ask("gasSystem", (system) => system.keepOutOfPhoneBackup?.(key)) === true;
