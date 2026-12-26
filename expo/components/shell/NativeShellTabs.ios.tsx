/**
 * U1.8 (Y-11): the five tabs as a native UITabBarController (expo-router/native-tabs, react-native-screens Tabs) with
 * SF Symbols, iOS only. app/(tabs)/_layout.tsx chooses it once per launch (content/shell.ts); glove mode and the
 * classicShell tester flag keep the JavaScript tabs. Each tab is a MotionStack whose screens draw the stack's bar.
 */
import React from "react";
import { usePathname, useRouter } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Text, type ColorValue } from "react-native";
import { Pressable } from "../../features/Pressable";
import { BAR_TEXT_MAX_SCALE } from "../ui/styles";
import { largeContent } from "../ui/Txt";
import { NativeTabBar } from "../ui/NativeTabBar";
import { textRoles } from "../../constants/theme";
import { readyToFile } from "../../content/acgme/batch";
import { caseMarks } from "../../content/caseName";
import { currentCase } from "../../content/caseNow";
import { logView } from "../../content/onboarding";
import { roomBarShown } from "../../content/shell";
import { acgmeCaseStore, usePreference, useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { useLock } from "../../features/AppLock";
import { useOrChrome } from "./orChrome";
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

/**
 * U4.2 (S-086): the case in the room, for the tab bar's bottom accessory (iOS 26 and later): today's case the OR tab
 * opens (currentCase), or the one still in the room after midnight (S-241), by its private label only. The line is cut at
 * its end, so the day and what separates two cases come before the name (S-242). Undefined while Gas is locked or covered (B-14, B-14b: the tab bar
 * stays above the lock cover), and when today has no open case. It is never the only way to the case: the OR tab is.
 */
function useRoomCaseTitle(): string | undefined {
  const { data: cases } = useStore(workspaceStore);
  const today = useLocalDay();
  const { locked, hidden } = useLock();
  if (locked || hidden) return undefined;
  const { current } = currentCase(cases, today);
  return current && current.draft.date <= today
    ? [...caseMarks(current, cases, today), current.draft.procedure ?? "Your case"].join(" · ")
    : undefined;
}

export default function NativeShellTabs() {
  // U4.2 fix (S-086): the app's palette, or OR-dim while a screen of the OR tab is in front with OR-dim on, so the
  // native bar and its accessory match the dim OR stack instead of the app's light chrome (components/shell/orChrome.ts).
  const { chrome: t } = useOrChrome();
  const ready = useReadyCount();
  const shown = roomBarShown(usePathname());
  const title = useRoomCaseTitle();
  const room = shown ? title : undefined;
  const router = useRouter();
  return (
    // C2.R: the pages know that this bar floats over their foot (Screen's pinned footer).
    <NativeTabBar.Provider value>
    <NativeTabs
      tintColor={t.accent}
      iconColor={{ default: t.muted, selected: t.accent }}
      labelStyle={{ default: { color: t.muted }, selected: { color: t.accent } }}
      backgroundColor={t.chrome}
      minimizeBehavior="never"
    >
      {room ? (
        <NativeTabs.BottomAccessory>
          {/* Colours and the tap are worked out above and passed in, so the accessory's own view reads no context. */}
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens the OR tab"
            // C1.3: the one capped line is shown large on a long press with Larger Text on.
            {...largeContent(`In room · ${room}`)}
            onPress={() => router.navigate("/(tabs)/or")}
            style={{ flex: 1, justifyContent: "center", paddingHorizontal: 16, minHeight: 44 }}
          >
            {/* S-513: the bar is one line high at every text size. */}
            <Text numberOfLines={1} maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE} style={{ ...textRoles.body, color: t.text }}>
              {`In room · ${room}`}
            </Text>
          </Pressable>
        </NativeTabs.BottomAccessory>
      ) : null}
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
    </NativeTabBar.Provider>
  );
}
