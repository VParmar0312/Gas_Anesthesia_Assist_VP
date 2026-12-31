/**
 * U1.8 (Y-11): the five tabs as a native UITabBarController (expo-router/native-tabs, react-native-screens Tabs) with
 * SF Symbols, iOS only. app/(tabs)/_layout.tsx chooses it once per launch (content/shell.ts); glove mode and the
 * classicShell tester flag keep the JavaScript tabs. Each tab is a MotionStack whose screens draw the stack's bar.
 */
import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { Platform, Text } from "react-native";
import { PressableScale } from "../ui/PressableScale";
import { BAR_TEXT_MAX_SCALE } from "../ui/styles";
import { largeContent } from "../ui/Txt";
import { NativeTabBar } from "../ui/NativeTabBar";
import { textRoles, type Palette } from "../../constants/theme";
import { readyToFile } from "../../content/acgme/batch";
import { caseMarks } from "../../content/caseName";
import { currentCase } from "../../content/caseNow";
import { logView } from "../../content/onboarding";
import { iosMajor } from "../../content/native";
import { roomBarShown } from "../../content/shell";
import { acgmeCaseStore, usePreference, useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { useLock } from "../../features/AppLock";
import { useOrChrome } from "./orChrome";
import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
import { useFilingReviews } from "../../features/filing/useFilingReviews";

/** From iOS 26 the tab bar is the system's glass and takes no ground: a colour handed to it is not drawn. */
const TAKES_GROUND = iosMajor(Platform.Version) < 26;

const DARK_BAR = { colorScheme: "dark" } as const;
const LIGHT_BAR = { colorScheme: "light" } as const;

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
 * S-877: undefined until a tab has appeared too (`drawn`, useFirstLayout). A line that arrives after the bar is in the
 * window and before its first layout stays invisible, and its empty strip still takes touches (iOS 26.2, slowed starts).
 */
function useRoomCaseTitle(drawn: boolean): string | undefined {
  const { data: cases } = useStore(workspaceStore);
  const today = useLocalDay();
  const { locked, hidden } = useLock();
  if (locked || hidden) return undefined;
  if (!drawn) return undefined;
  const { current } = currentCase(cases, today);
  return current && current.draft.date <= today
    ? [...caseMarks(current, cases, today), current.draft.procedure ?? "Your case"].join(" · ")
    : undefined;
}

/**
 * S-166: what the tabs are given: the first colours and no badge until a tab has appeared, which iOS says after the bar's
 * first layout. A tab changed before that layout (the badge, when the log is read while the bar is being built; OR-dim's
 * colours, when a link opens OR) makes iOS measure every label in a button 8 pt high, and it keeps those sizes: the
 * labels stood low and cut until a tab was tapped. Every tab carries `appear`, since a link can open any of them first.
 * `drawn` is for the In room line, which waits as well, for a reason of its own (useRoomCaseTitle, S-877).
 */
function useFirstLayout(chrome: Palette, count: number) {
  const [first] = useState(chrome);
  const [drawn, setDrawn] = useState(false);
  const appear = useMemo(() => ({ onDidAppear: () => setDrawn(true) }), []);
  return { appear, drawn, t: drawn ? chrome : first, ready: drawn ? count : 0 };
}

export default function NativeShellTabs() {
  // U4.2 fix (S-086): the app's palette, or OR-dim while a screen of the OR tab is in front with OR-dim on, so the
  // native bar and its accessory match the dim OR stack instead of the app's light chrome (components/shell/orChrome.ts).
  const { chrome } = useOrChrome();
  const { appear, drawn, t, ready } = useFirstLayout(chrome, useReadyCount());
  const shown = roomBarShown(usePathname());
  const title = useRoomCaseTitle(drawn);
  const room = shown ? title : undefined;
  const router = useRouter();
  return (
    // C2.R: the pages know that this bar floats over their foot (Screen's pinned footer).
    <NativeTabBar.Provider value>
    <NativeTabs
      tintColor={t.accent}
      iconColor={{ default: t.muted, selected: t.accent }}
      labelStyle={{ default: { color: t.muted }, selected: { color: t.accent } }}
      backgroundColor={TAKES_GROUND ? t.chrome : undefined}
      // C2.5 (S-853): the bar never shrinks, so iOS never puts the accessory inside it: it has one form, the line above.
      minimizeBehavior="never"
      // The scheme of the bar and all that stands in it, said with its inks: the number keyboard on OR in OR-dim is dark with it, not light.
      // It does not cure S-882: with Reduce Transparency on, iOS 26.2 keeps the bar's old ground until another tab is chosen.
      unstable_nativeProps={t.dark ? DARK_BAR : LIGHT_BAR}
    >
      {room ? (
        <NativeTabs.BottomAccessory>
          {/* Colours and the tap are worked out above and passed in, so the accessory's own view reads no context. */}
          <PressableScale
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
          </PressableScale>
        </NativeTabs.BottomAccessory>
      ) : null}
      <NativeTabs.Trigger name="today" unstable_nativeProps={appear}>
        <NativeTabs.Trigger.Icon sf={{ default: "sun.max", selected: "sun.max.fill" }} />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="plan" unstable_nativeProps={appear}>
        <NativeTabs.Trigger.Icon sf={{ default: "list.clipboard", selected: "list.clipboard.fill" }} />
        <NativeTabs.Trigger.Label>Plan</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="or"
        unstable_nativeProps={appear}
        accessibilityLabel="OR: your case now, crisis protocols and tools"
      >
        {/* C2.5 (S-166): a symbol as the other four are, there from the first frame; the picture it replaces was drawn from a
            font and arrived late. Rose while OR is open; a tab has no ink of its own while it is not. */}
        <NativeTabs.Trigger.Icon
          sf={{ default: "waveform.path.ecg.rectangle", selected: "waveform.path.ecg.rectangle.fill" }}
          selectedColor={t.danger}
        />
        <NativeTabs.Trigger.Label selectedStyle={{ color: t.danger }}>OR</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="log" unstable_nativeProps={appear}>
        <NativeTabs.Trigger.Icon sf={{ default: "doc.text", selected: "doc.text.fill" }} />
        <NativeTabs.Trigger.Label>Log</NativeTabs.Trigger.Label>
        {/* Hidden at zero; the text is the badge, so a count of 0 would show "0". */}
        <NativeTabs.Trigger.Badge hidden={ready === 0}>
          {ready > 0 ? String(ready) : undefined}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="library" unstable_nativeProps={appear}>
        <NativeTabs.Trigger.Icon sf={{ default: "book", selected: "book.fill" }} />
        <NativeTabs.Trigger.Label>Library</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
    </NativeTabBar.Provider>
  );
}
