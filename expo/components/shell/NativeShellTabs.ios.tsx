/**
 * U1.8 (Y-11): the five tabs as a native UITabBarController (expo-router/native-tabs, react-native-screens Tabs) with
 * SF Symbols, iOS only. app/(tabs)/_layout.tsx chooses it once per launch (content/shell.ts); glove mode and the
 * classicShell tester flag keep the JavaScript tabs. Each tab is a MotionStack whose screens draw the stack's bar.
 */
import React from "react";
import { NativeTabs } from "expo-router/native-tabs";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ColorValue } from "react-native";
import { useTheme } from "../ui/theme";
import { readyToFile } from "../../content/acgme/batch";
import { logView } from "../../content/onboarding";
import { acgmeCaseStore, usePreference, useStore } from "../../services/data";
import { useLock } from "../../features/AppLock";
import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
import { useFilingReviews } from "../../features/filing/useFilingReviews";

/**
 * The OR icon is rose in both states, as on the JavaScript bar: an image (`src` + renderingMode "original") keeps its
 * own colour. If that does not hold under Increased Contrast, set this to false: the SF Symbol is then tinted rose only
 * when selected (selectedColor), since a trigger has no per-tab unselected colour.
 */
const OR_ROSE_UNSELECTED = true;

/** VectorIcon renders its glyph in white (expo-router native-tabs/utils/icon.js); this family renders it in `color`. */
function tinted(color: ColorValue) {
  return {
    getImageSource: (name: "heart-pulse", size: number) =>
      MaterialCommunityIcons.getImageSource(name, size, color),
  };
}

/**
 * The Log badge: the cases ready to file, the same list as the Log tab's File all ready (D-88: fileable cases only).
 * A student's log files nothing (B-18a), so it has no badge. SF5: while Gas is locked or covered the badge shows
 * nothing, since a count of the resident's cases is private (B-14) and the tab bar stays above the lock cover.
 */
function useReadyCount(): number {
  const cases = useStore(acgmeCaseStore);
  const filing = useCurrentFilings();
  const reviews = useFilingReviews();
  const role = usePreference("role");
  const { locked, hidden } = useLock();
  if (locked || hidden) return 0;
  if (!logView(role).acgme || !reviews || !filing.loaded || filing.error) return 0;
  return readyToFile(cases.data, filing.data, reviews).length;
}

export default function NativeShellTabs() {
  const t = useTheme();
  const ready = useReadyCount();
  return (
    <NativeTabs
      tintColor={t.accent}
      iconColor={{ default: t.muted, selected: t.accent }}
      labelStyle={{ default: { color: t.muted }, selected: { color: t.accent } }}
      backgroundColor={t.chrome}
      minimizeBehavior="never"
    >
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Icon sf="calendar" />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plan">
        <NativeTabs.Trigger.Icon sf={{ default: "list.clipboard", selected: "list.clipboard.fill" }} />
        <NativeTabs.Trigger.Label>Plan</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="or"
        accessibilityLabel="OR: your case now, crisis protocols and tools"
      >
        {OR_ROSE_UNSELECTED ? (
          <NativeTabs.Trigger.Icon
            src={<NativeTabs.Trigger.VectorIcon family={tinted(t.danger)} name="heart-pulse" />}
            renderingMode="original"
          />
        ) : (
          <NativeTabs.Trigger.Icon
            sf={{ default: "heart.text.square", selected: "heart.text.square.fill" }}
            selectedColor={t.danger}
          />
        )}
        <NativeTabs.Trigger.Label selectedStyle={{ color: t.danger }}>OR</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="log">
        <NativeTabs.Trigger.Icon sf="square.and.pencil" />
        <NativeTabs.Trigger.Label>Log</NativeTabs.Trigger.Label>
        {/* Hidden at zero; the text is the badge, so a count of 0 would show "0". */}
        <NativeTabs.Trigger.Badge hidden={ready === 0}>
          {ready > 0 ? String(ready) : undefined}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="library">
        <NativeTabs.Trigger.Icon sf={{ default: "book", selected: "book.fill" }} />
        <NativeTabs.Trigger.Label>Library</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
