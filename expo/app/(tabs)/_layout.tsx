import React, { useLayoutEffect, useState } from "react";
import { Platform } from "react-native";
import { typeScale } from "../../constants/theme";
import { Tabs, useNavigation } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NativeShellTabs from "../../components/shell/NativeShellTabs";
import { chooseShell, NATIVE_SHELL, type Shell } from "../../content/shell";
import { useClassicShell, useNativeShellPossible } from "../../services/shell";
import { preferencesStore, useStoreSelect } from "../../services/data";
import { useOrChrome } from "../../components/shell/orChrome";
import { statusInk } from "../../components/ui/BarSystem";
import { Icon, useGlove, useTheme } from "../../components/ui";
import { crashProbe } from "../../features/dev/crashProbe";

/**
 * B-16: tabs in the order of a resident's day (ops/design/IA.md §2): Today, Plan, OR, Log, Library.
 * Crisis: D-74 (S-041) puts one Crisis chip, which opens the crisis list, first on the OR tab and in Today's tools row;
 * every other screen has a header Crisis button that opens the list, so any protocol is two taps from anywhere.
 * D-55: when a case is current, the OR tab is that case, with the Crisis chip above it.
 * U1.8 (Y-11): the shell is chosen once per launch, after preferences load (content/shell.ts), so turning glove mode on
 * or off never swaps the tab bar under an open screen; the JavaScript bar resizes at once, the native one next launch.
 * C2.5: both bars show the same five pictures: Today a sun, OR a heart trace on its screen, Log a written page (the pencil
 * is a page's own note).
 */
export default function Layout() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("tabs-layout");
  const t = useTheme();
  const glove = useGlove();
  const classicShell = useClassicShell();
  const possible = useNativeShellPossible();
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const insets = useSafeAreaInsets();
  // U4.2 fix (S-086): the OR stack draws OR-dim (app/(tabs)/or/_layout.tsx); while any of its screens is in front, this
  // bar takes the same ground, line and tints, so the whole tab has one scheme (components/shell/orChrome.ts).
  const { chrome: dim, room } = useOrChrome();
  // C2.5 (S-838): for the clock's ink iOS asks this route of the root stack and, over the native tabs, no page inside it.
  const navigation = useNavigation();
  useLayoutEffect(() => {
    if (Platform.OS === "ios") navigation.setOptions(statusInk(dim));
  }, [navigation, dim]);
  const [shell, setShell] = useState<Shell | null>(null);
  if (shell === null && loaded)
    setShell(chooseShell({ os: Platform.OS, glove, nativeShell: NATIVE_SHELL, classicShell }));
  // Until preferences load: nothing where the native shell is possible (a JavaScript bar would mount and then be
  // swapped); everywhere else the JavaScript tabs at once, as before U1.8.
  if (shell === null && possible) return null;
  if (shell === "native") return <NativeShellTabs />;
  // The JavaScript bar clears the home indicator: the bottom inset is its bottom padding (12 pt at least, as before).
  const bottom = Math.max(12, insets.bottom);
  const tabBarStyle = {
    backgroundColor: t.chrome,
    borderTopWidth: 1,
    elevation: 8,
    borderTopColor: t.line,
    height: (glove ? 76 : 60) + bottom,
    paddingBottom: bottom,
    paddingTop: 8,
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarStyle,
        tabBarLabelStyle: { fontSize: glove ? typeScale.subhead.size : typeScale.caption.size, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: "Today",
          tabBarIcon: ({ color }) => <Icon name="today" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: "Plan",
          tabBarIcon: ({ color }) => <Icon name="plan" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="or"
        options={{
          title: "OR",
          tabBarAccessibilityLabel: "OR: your case now, crisis protocols and tools",
          tabBarIcon: () => <Icon name="room" size={24} color={room ? dim.danger : t.danger} />,
          // U4.2 fix (S-086): the bar reads the focused tab's options, so these apply only while OR is in front.
          ...(room
            ? {
                tabBarActiveTintColor: dim.accent,
                tabBarInactiveTintColor: dim.muted,
                tabBarStyle: { ...tabBarStyle, backgroundColor: dim.chrome, borderTopColor: dim.line },
              }
            : null),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: "Log",
          tabBarIcon: ({ color }) => <Icon name="log" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: "Library",
          tabBarIcon: ({ color }) => <Icon name="book" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
