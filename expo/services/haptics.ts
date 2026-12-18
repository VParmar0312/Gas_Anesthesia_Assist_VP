/**
 * B-12: haptics on log and save. One place decides when Gas taps the wrist, so the rule is the same everywhere.
 *
 * Off when: the web (no haptics), Gas's own "Haptics" preference is off, or iOS's Settings → Sounds & Haptics →
 * System Haptics is off (iOS suppresses UIFeedbackGenerator then, which expo-haptics uses; Gas need not read it).
 * A failure to play is never shown: haptics are a confirmation, not information.
 * Each kind plays the one call utils/hapticRules.ts HAPTIC_CALL names (U2.4).
 */
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { preferencesStore } from "./data";
import { HapticEvent, hapticKind } from "../utils/hapticRules";

export function feel(event: HapticEvent): void {
  if (Platform.OS === "web") return;
  if (preferencesStore.snapshot().data.haptics === "off") return;
  const k = hapticKind(event);
  const done =
    k === "success"
      ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      : k === "warning"
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        : k === "error"
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
          : k === "selection"
            ? Haptics.selectionAsync()
            : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  done.catch(() => undefined);
}
