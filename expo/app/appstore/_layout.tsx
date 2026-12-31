import React from "react";
import { Stack, useRouter } from "expo-router";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BAR_EDGE_INSET, BarBack, Button, useTheme } from "../../components/ui";
import { OrOriginPalette } from "../../components/shell/OrOriginPalette";
import { statusInk } from "../../components/ui/BarSystem";
import { useFirstPage } from "../../components/ui/StackPlace";
import { StaticScope } from "../../components/ui/StaticScope";
import { WEB_BAR_FIT } from "../../components/ui/MotionStack";
import { useReducedMotion } from "../../components/ui/useReducedMotion";
import { typeScale } from "../../constants/theme";

/**
 * S-216: opened from the OR tab, the v1.0.0 screens and their bar take the OR tab's palette (OR-dim when it is on); from
 * anywhere else the app's own (components/shell/OrOriginPalette.tsx). No v1.0.0 screen changes (D-12).
 */
export default function AppStoreLayout() {
  return (
    <OrOriginPalette screen="appstore">
      <AppStoreStack />
    </OrOriginPalette>
  );
}

/** Stack for the screens carried from the App Store v1.0.0 build (D-12): native header with a back button. */
function AppStoreStack() {
  const t = useTheme();
  // B-13: push and pop without sliding when Reduce Motion is on, as in every other stack.
  const reducedMotion = useReducedMotion();
  const router = useRouter();
  const first = useFirstPage();
  // S-247: a v1 screen draws to both edges of the page. On an iPhone Duo the camera, the clock and Back stand in a strip
  // down one side, over the page, so the stack keeps its screens clear of it; on every other iPhone both insets are 0.
  const { left, right } = useSafeAreaInsets();
  // Y-04b: the same Crisis button as every Gas 2.0 stack screen, so a protocol stays 2 taps away from a v1 screen
  // however deep it was opened (IA §4). Navigation only: nothing on the v1 screens changes (D-12). S-041, D-74: it
  // opens the list of crisis scenarios, since the OR tab now has one Crisis chip instead of a chip per protocol.
  // U1.8 (Y-11): subtle rose at the bar's 44 pt height, the same control as the kit's bar (components/ui/index.tsx), with
  // the same edge inset on the web.
  // C3.1: this is static, as Back is (BarBack): the bar stands over the v1 crisis pages, outside their StaticScope.
  const crisis = () => (
    <StaticScope>
      <View style={{ paddingRight: BAR_EDGE_INSET }}>
        <Button
          title="Crisis"
          subtle
          danger
          onPress={() => router.push("/(tabs)/or/crisis")}
          bar
          once
        />
      </View>
    </StaticScope>
  );
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: true,
        // S-667: iOS draws Back only above another screen of the same stack, and this stack's first screen has none, so a
        // crisis protocol opened from the crisis list had no way back but a swipe. Its first screen draws the kit's Back; on
        // the web too, where a page opened by its address had none.
        ...((first ?? route.key) === route.key
          ? { headerLeft: () => <BarBack onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} /> }
          : null),
        animation: reducedMotion ? "none" : "default",
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: t.chrome },
        headerTintColor: t.accent,
        ...statusInk(t),
        // Y-13: the iOS headline size (17 pt); the web header defaulted to 18 px.
        headerTitleStyle: { color: t.text, fontSize: typeScale.body.size, fontWeight: "600" },
        contentStyle: { backgroundColor: t.bg, paddingLeft: left, paddingRight: right },
        headerRight: crisis,
        // S-195: on the web a long title stops in an ellipsis before Crisis, as in every Gas 2.0 bar.
        ...(Platform.OS === "web" ? WEB_BAR_FIT : null),
      })}
    >
      {/* S-009 (04 §3): the four tool screens carry their title in the page (features/V1Frame.tsx); the bar shows
          it once scrolled. The crisis screens keep the bar title so no protocol moves down. */}
      <Stack.Screen
        name="calculators"
        options={{ title: "Clinical calculators", headerTitle: "" }}
      />
      <Stack.Screen
        name="pediatric"
        options={{ title: "Pediatric sizing and doses", headerTitle: "" }}
      />
      <Stack.Screen name="references" options={{ title: "Drug reference", headerTitle: "" }} />
      <Stack.Screen name="airway" options={{ title: "Airway assessment", headerTitle: "" }} />
      <Stack.Screen
        name="crisis/index"
        options={{ title: "Crisis protocols", headerRight: undefined }}
      />
      <Stack.Screen
        name="crisis/[protocolId]"
        options={{ title: "Protocol", headerRight: undefined }}
      />
    </Stack>
  );
}
