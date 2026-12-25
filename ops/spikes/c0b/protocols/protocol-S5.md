# Spike S5: glass under the toast (decides unit C3.7, `FloatingSurface`)

> **Integrator's corrections, 24 Dec (`check-materials.md` items 3, 4, 8, 9 and its notes).** (1) The page copied
> `mode`, `scheme` and `entry` into state once; a second deep link to the focused route only replaces params
> (`expo-router/build/fork/useLinking.native.js:105-124`, `StackRouter.js:270-274`), so states 2, 4, 5, 6, 7 and 12
> would have drawn the previous state. The three values are now read from the query on every render and the chips
> write `router.setParams`; the first line prints them. (2) Body text is 16/23 (`expo/constants/theme.ts:38`), not
> 17 pt. (3) `drawGlass` is the spike's rule, not the plan's twin rule: it leaves out glove mode and lets OR-dim draw
> glass on purpose. (4) `tools/contrast.py` gives an upper bound over glass. (5) `ExpoGlassEffect` is at
> `expo/ios/Podfile.lock:143`.

Written 24 Dec 2026 by a read-only prep agent. Nothing here was run. Code was checked against the **installed**
package source in `expo/node_modules/expo-glass-effect` (58.0.6) and the app's files; file:line is given. `WT` is
the throwaway worktree's root (worktree A: JavaScript only, today's dev client). Synthetic text only.

## 1. Question

Can the toast sit on a `GlassView` and stay readable over moving content in light, dark and OR-dim, with Reduce
Transparency and with increased contrast, when it enters and leaves by an 8-pt translate only (plan §3.3: "On
glass, things enter and leave by an 8-pt translate only (opacity on glass is never animated)")? Which of those
states must fall back to the opaque twin?

## 2. What the app does today (read, with file:line)

- The toast is an `Animated.View` with `backgroundColor: t.surface`, the one floating shadow in light and a 1-pt
  border in dark, and it **fades in by opacity** over `metrics.motion.settleMs` (160 ms)
  (`expo/components/ui/Toast.tsx:61-72,94-109`; `expo/constants/theme.ts:110`). Message in `textRoles.body`,
  actions as teal 600-weight text buttons at least 48 pt, 64 in glove mode (`Toast.tsx:76-92`).
- It is a plain view, not a native modal, so the lock cover hides it (`Toast.tsx:40-41`).
- `expo-glass-effect` 58.0.6 is in `node_modules` as a dependency of expo-router
  (`expo/node_modules/expo-router/package.json`, `dependencies`) and its pod is in the local dev build
  (`expo/ios/Podfile.lock:143`, `ExpoGlassEffect (58.0.6)`). It is **not** in `expo/package.json` and no app file
  imports it.
- Palettes: `palettes.light`, `palettes.dark` (`expo/constants/theme.ts:112-160`), `orDim` (`:284`),
  `increasedContrast(p)` (`:235`). The app's increased contrast is **its own preference**
  (`expo/components/ui/theme.tsx:22,35`), separate from the system's Increase Contrast switch.
- The optional-module pattern: `requireOptionalNativeModule("SymbolModule") != null`
  (`expo/components/ui/Symbol.ios.tsx:3,11`).

## 3. API facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| Exports: `GlassView`, `GlassContainer`, `isLiquidGlassAvailable`, `isGlassEffectAPIAvailable`, types `GlassStyle`, `GlassEffectStyleConfig`, `GlassColorScheme`, `GlassViewProps`, `GlassContainerProps` | `expo/node_modules/expo-glass-effect/build/index.d.ts:1-6` |
| `glassEffectStyle?: 'clear' \| 'regular' \| 'none' \| { style, animate?, animationDuration? }` (default `'regular'`; duration in seconds) | `.../build/GlassView.types.d.ts:3-27` |
| `tintColor?`, `isInteractive?` (default false), `colorScheme?: 'auto' \| 'light' \| 'dark'` ("Use this to override the system appearance when your app has its own theme toggle") | same file `:28-42` |
| Native module name `ExpoGlassEffect` | `expo/node_modules/expo-glass-effect/ios/GlassEffectModule.swift:7` |
| `isLiquidGlassAvailable()` calls **`requireNativeModule`**, which throws when the module is absent, so look the module up first | `.../build/isLiquidGlassAvailable.ios.js:13-18` |
| It is true on iOS 26+, and always true on iOS 27 for an app built with the iOS 27 SDK; on iOS 26 it follows `UIDesignRequiresCompatibility` | `.../ios/GlassEffectModule.swift:9-25` |
| It "may also be `true` if the user has enabled accessibility settings that limit the Liquid Glass effect"; check `AccessibilityInfo.isReduceTransparencyEnabled()` | `.../build/isLiquidGlassAvailable.ios.js:6-10` |
| Off iOS, `GlassView` is a plain `View` | `.../build/GlassView.js:1-10` |
| `AccessibilityInfo.isReduceTransparencyEnabled()`, `isDarkerSystemColorsEnabled()`, `isReduceMotionEnabled()`; events `reduceTransparencyChanged`, `darkerSystemColorsChanged` | `expo/node_modules/react-native/types_generated/Libraries/Components/AccessibilityInfo/AccessibilityInfo.d.ts:25-26,70,88,106` |

The plan's `FloatingSurface` is the app's own planned component, not a package export.

## 4. Files to add in the worktree (never merged)

### 4.1 `WT/expo/app/spike/s5.tsx` (new)

Query (each also has a button on the page):
`mode=glass|opaque`, `scheme=app|light|dark|ordim|contrast`, `entry=translate|fade`, `force=1` (draw glass even
when Reduce Transparency or Increase Contrast is on, to see what the system does with it).

```tsx
/**
 * SPIKE S5, throwaway. A toast-shaped row on a GlassView over busy scrolling content.
 * entry=translate is the plan's rule (8 pt, no opacity). entry=fade is the control: it animates opacity on the
 * glass's parent, which the package's docs warn against. Synthetic text only.
 */
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { increasedContrast, metrics, orDim, palettes, textRoles, type Palette } from "../../constants/theme";
import { useTheme } from "../../components/ui/theme";
import { useReducedMotion } from "../../components/ui/useReducedMotion";

// Rule 18: look the module up before any import that would throw on a binary without it.
const hasModule = Platform.OS === "ios" && requireOptionalNativeModule("ExpoGlassEffect") != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const glass = hasModule ? (require("expo-glass-effect") as typeof import("expo-glass-effect")) : null;
const liquid = glass ? glass.isLiquidGlassAvailable() : false;
const api = glass ? glass.isGlassEffectAPIAvailable() : false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
type Scheme = "app" | "light" | "dark" | "ordim" | "contrast";

export default function SpikeS5() {
  const app = useTheme();
  const q = useLocalSearchParams();
  const reducedMotion = useReducedMotion();
  const router = useRouter();
  // Corrected: read from the query on every render. A second deep link to this route replaces its params without
  // remounting it, so values copied into state once would keep the first link's state.
  const mode = one(q.mode) === "opaque" ? "opaque" : "glass";
  const SCHEMES: readonly Scheme[] = ["app", "light", "dark", "ordim", "contrast"];
  const scheme: Scheme = SCHEMES.find((s) => s === one(q.scheme)) ?? "app";
  const entry = one(q.entry) === "fade" ? "fade" : "translate";
  const setMode = (v: string) => router.setParams({ mode: v });
  const setScheme = (v: Scheme) => router.setParams({ scheme: v });
  const setEntry = (v: string) => router.setParams({ entry: v });
  const force = one(q.force) === "1";
  const [shown, setShown] = useState(true);
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const [darker, setDarker] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceTransparencyEnabled().then(setReduceTransparency);
    void AccessibilityInfo.isDarkerSystemColorsEnabled().then(setDarker);
    const a = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setReduceTransparency);
    const b = AccessibilityInfo.addEventListener("darkerSystemColorsChanged", setDarker);
    return () => (a.remove(), b.remove());
  }, []);

  const p: Palette =
    scheme === "light" ? palettes.light
    : scheme === "dark" ? palettes.dark
    : scheme === "ordim" ? orDim
    : scheme === "contrast" ? increasedContrast(palettes.light)
    : app;
  // The SPIKE's rule, not the plan's twin rule (corrected): the plan (section 3.3) also sends OR-dim and glove mode
  // to the opaque twin. Here OR-dim may draw glass so it can be looked at, and glove mode (useGlove,
  // components/ui/theme.tsx:58) is not read. Say so in the result; C3.7 ships the plan's list.
  const drawGlass = mode === "glass" && liquid && (force || (!reduceTransparency && !darker && scheme !== "contrast"));

  // Entry and exit. translate: 8 pt on the native driver, opacity untouched. fade: opacity on the parent.
  const [move] = useState(() => new Animated.Value(0));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      move.setValue(1);
      return;
    }
    if (reducedMotion) return move.setValue(shown ? 1 : 0);
    Animated.timing(move, { toValue: shown ? 1 : 0, duration: metrics.motion.settleMs, useNativeDriver: true }).start();
  }, [shown, move, reducedMotion]);
  const motion =
    entry === "translate"
      ? { transform: [{ translateY: move.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }
      : { opacity: move };

  const content = (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 4, paddingLeft: 16, paddingRight: 4 }}>
      <View style={{ flex: 1, paddingVertical: 8 }}>
        <Text style={{ ...textRoles.body, color: p.text }}>Synthetic case moved to tomorrow</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={() => console.log("[S5] undo")} style={{ minHeight: metrics.target, minWidth: metrics.target, paddingHorizontal: 12, justifyContent: "center" }}>
        <Text style={{ ...textRoles.body, fontWeight: "600", color: p.accent }}>Undo</Text>
      </Pressable>
    </View>
  );
  const radius = metrics.radius.control;
  const surface =
    drawGlass && glass ? (
      <glass.GlassView
        glassEffectStyle="regular"
        // The app has its own theme, so tell the glass which one (GlassView.types.d.ts:38-42).
        colorScheme={p.dark ? "dark" : "light"}
        style={{ borderRadius: radius, overflow: "hidden" }}
      >
        {content}
      </glass.GlassView>
    ) : (
      // The opaque twin: today's toast surface (Toast.tsx:106-108).
      <View style={{ borderRadius: radius, backgroundColor: p.surface, ...(p.dark ? { borderWidth: 1, borderColor: p.line } : { boxShadow: "0px 8px 24px rgba(12, 18, 32, 0.12)" }) }}>
        {content}
      </View>
    );

  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} accessibilityRole="button" onPress={press} style={{ paddingHorizontal: 10, minHeight: 36, justifyContent: "center", borderRadius: 8, backgroundColor: on ? p.accent : p.raised }}>
      <Text style={{ fontSize: 13, color: on ? p.onAccent : p.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 64, gap: 10, paddingBottom: 160 }}>
        <Text selectable style={{ fontSize: 13, color: p.text }}>
          {`S5 · mode=${mode} scheme=${scheme} entry=${entry} force=${force ? 1 : 0} · module=${hasModule} liquid=${liquid} api=${api} · reduceTransparency=${reduceTransparency} darkerColors=${darker} reduceMotion=${reducedMotion} · drawing=${drawGlass ? "glass" : "opaque"}`}
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {chip("glass", mode === "glass", () => setMode("glass"))}
          {chip("opaque", mode === "opaque", () => setMode("opaque"))}
          {(["app", "light", "dark", "ordim", "contrast"] as const).map((s) => chip(s, scheme === s, () => setScheme(s)))}
          {chip("translate", entry === "translate", () => setEntry("translate"))}
          {chip("fade", entry === "fade", () => setEntry("fade"))}
          {chip(shown ? "hide toast" : "show toast", false, () => setShown((v) => !v))}
        </View>
        {Array.from({ length: 36 }, (_, i) => (
          <View key={i} style={{ padding: 14, borderRadius: 12, backgroundColor: i % 4 === 3 ? p.accent : i % 4 === 1 ? p.danger : p.surface }}>
            <Text style={{ ...textRoles.body, color: i % 4 === 3 ? p.onAccent : i % 4 === 1 ? p.bg : p.text }}>
              {`Synthetic row ${i + 1}: the quick brown fox 0123456789`}
            </Text>
          </View>
        ))}
      </ScrollView>
      <Animated.View pointerEvents={shown ? "auto" : "none"} style={[{ position: "absolute", left: 16, right: 16, bottom: 48 }, motion]}>
        {surface}
      </Animated.View>
    </View>
  );
}
```

Notes for the builder:
- With `entry=translate` the hidden toast only moves 8 pt; it does not disappear. That is on purpose: the spike
  shows the movement. How a glass toast **leaves** (unmount after the move, or `glassEffectStyle` to
  `{ style: "none", animate: true }`) is step 6.
- `p.onAccent`, `p.raised`, `p.line`, `p.danger` are palette keys (`expo/constants/theme.ts:116-125`).
- `import("expo-glass-effect")` as a type needs the package's types, which are in `node_modules`; if ESLint
  objects to an undeclared dependency, disable that rule for this file only.

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S5

- Worktree A (today's dev client): the pod `ExpoGlassEffect` must be in the installed dev build. The page's first
  line says `module=true` when it is. If it says `module=false`, the dev client predates the pod: run S5 on the
  candidate build instead.
- Candidate build (worktree B): `expo-glass-effect` 58.0.6 as a **direct** dependency (`npx expo install
  expo-glass-effect`; pin `~58.0.6` in both Expo 58.1.4's and 58.1.5's `bundledNativeModules.json`). No plugin, no
  Info.plist key. `UIDesignRequiresCompatibility` must **not** be set in `infoPlist`, or `liquid` is false on
  iOS 26 (`GlassEffectModule.swift:17-19`).

## 6. Steps on the simulator

Devices: "iPhone 17 Pro" `2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max"
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2), "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2,
375x667). Boot and open the dev client as in `scripts/native-check.sh:19-24`. `spike` is a public route
(`expo/content/appLock.ts:55-71`), so no unlock is needed.

```sh
U=2599DBB5-369A-4868-B6E3-AF52C120ABA5; OUT=<the lead's scratch dir>/s5; mkdir -p "$OUT"
go()   { xcrun simctl openurl $U "gas-anesthesia://spike/s5?$1"; sleep 3; }
shot() { xcrun simctl io $U screenshot "$OUT/$1.png"; }
```

Before each shot read the page's first line: it now prints `mode=`, `scheme=`, `entry=` and `force=` as drawn. If
it does not match the link just opened, the state did not switch: stop and say so (do not shoot).

For every state below take **two** shots: `_rest` as opened, and `_worst` after scrolling until a strong block
(teal or rose row) is right behind the toast's text.

| # | State | Commands | Names |
|---|---|---|---|
| 1 | light, glass | `xcrun simctl ui $U appearance light; go "mode=glass&scheme=app"` | `1_light_glass_*` |
| 2 | light, opaque twin | `go "mode=opaque&scheme=app"` | `2_light_opaque_*` |
| 3 | dark, glass | `xcrun simctl ui $U appearance dark; go "mode=glass&scheme=app"` | `3_dark_glass_*` |
| 4 | dark, opaque | `go "mode=opaque&scheme=app"` | `4_dark_opaque_*` |
| 5 | OR-dim palette, system dark, glass | `go "mode=glass&scheme=ordim"` | `5_ordim_glass_*` |
| 6 | OR-dim palette, **system light**, glass | `xcrun simctl ui $U appearance light; go "mode=glass&scheme=ordim"` | `6_ordim_on_light_glass_*` (the mismatch `colorScheme` is for) |
| 7 | app dark palette, system light, glass | `go "mode=glass&scheme=dark"` | `7_dark_on_light_glass_*` |
| 8 | Reduce Transparency on, twin rule | Settings, Accessibility, Display & Text Size, Reduce Transparency; `go "mode=glass&scheme=app"`: the first line must say `reduceTransparency=true drawing=opaque` | `8_rt_auto_*` |
| 9 | Reduce Transparency on, glass forced | `go "mode=glass&scheme=app&force=1"` | `9_rt_forced_*` (what the system draws by itself) |
| 10 | System Increase Contrast, twin rule | Reduce Transparency off; `xcrun simctl ui $U increase_contrast enabled; go "mode=glass&scheme=app"`: `darkerColors=true drawing=opaque` | `10_ic_auto_*` |
| 11 | System Increase Contrast, glass forced | `go "mode=glass&scheme=app&force=1"` | `11_ic_forced_*` |
| 12 | The app's own increased contrast | `xcrun simctl ui $U increase_contrast disabled; go "mode=glass&scheme=contrast"` (draws opaque by the rule), then `&force=1` | `12_appcontrast_*`, `12_appcontrast_forced_*` |
| 13 | Largest text, SE | on the SE: `xcrun simctl ui $U content_size accessibility-extra-extra-extra-large; go "mode=glass&scheme=app"` | `13_se_largest_*` |

Then the motion checks, on the Pro, light, glass:

1. **Translate-only entry.** `go "mode=glass&scheme=app&entry=translate"`. Record
   `xcrun simctl io $U recordVideo --codec=h264 $OUT/translate.mp4`, tap "hide toast" and "show toast" three
   times, stop. Step through the frames: the glass must be drawn in **every** frame of the move (no frame where
   the toast is a bare row of text or a grey box).
2. **Fade, the control.** `go "mode=glass&scheme=app&entry=fade"`, same recording to `fade.mp4`. Expected from
   the 24 Dec verify report (row 8, quoting Expo's docs): glass fails "at very low opacity". Record at what
   point of the fade the glass disappears or pops. This is evidence for the rule, not a failure of the spike.
3. **Scroll under it.** Record `scroll.mp4` while flicking the list under the glass toast. Look for a lag
   between the content and what the glass shows, and for flicker.
4. **Tap.** Tap "Undo" ten times in state 1 and ten in state 5: Metro prints `[S5] undo` each time.
5. **Reduce Motion.** Turn it on in Settings (Accessibility, Motion); the first line says `reduceMotion=true`.
   Hide and show: the toast must jump with no animation.
6. **Leaving.** Two ways to try, each a three-line change in the worktree, recorded: (a) unmount the toast when
   the 8-pt move ends; (b) set `glassEffectStyle={{ style: shown ? "regular" : "none", animate: true }}`
   (`GlassView.types.d.ts:4-18`) with no translate. Say which leaves without a pop.

Reset: `xcrun simctl ui $U appearance light; xcrun simctl ui $U content_size large; xcrun simctl ui $U
increase_contrast disabled`; Reduce Transparency and Reduce Motion off in Settings.

**iOS 18: open until the owner installs the runtime.** On iOS 18 `liquid` is false
(`GlassEffectModule.swift:11,24`), so the page draws the opaque twin: one shot in light and one in dark on
"Gas 18" to show the twin is what older phones get.

## 7. What to measure

1. **Text contrast on the toast.** For each `_rest` and `_worst` shot:
   `python3 scratch/ultracode/c0b/prep/tools/contrast.py $OUT/<name>.png <x> <y> <w> <h>` twice: once with the
   box round the message ("Synthetic case moved to tomorrow"), once round "Undo". Boxes are in PNG pixels (points
   x 3 on the Pro and Pro Max, x 2 on the SE). The tool prints the ground it found, the ink and the ratio, and
   how much the ground itself varies; over glass report the **lowest** ratio of the two shots.
   **Corrected:** the tool reports the highest contrast of any colour covering 1.5 % of the box against the most
   common colour, so over a mixed ground it is an upper bound, not the worst case. In the `_worst` shots box only
   the glyphs that lie over the strong block (or read the two colours by hand), or a 3:1 pass can hide text that
   sits partly on a lower-contrast ground.
2. **Glass present in every frame** of `translate.mp4` (frames with the glass / frames of the move).
3. **Undo taps fired** (n of 10, twice).
4. **Which states the twin rule sends to opaque** (the first line's `drawing=`), against the plan's list.
5. **What the system does when glass is forced** under Reduce Transparency and Increase Contrast: in words, with
   the two forced shots.

## 8. Go / no-go

From the plan (§3.3): glass "on two things: the toast and the log receipt. Each has an opaque twin (web, iOS
below 26, Reduce Transparency, increased contrast, OR-dim, glove mode). On glass, things enter and leave by an
8-pt translate only." So **OR-dim, Reduce Transparency and increased contrast are opaque by the plan**: states
5, 6, 9, 11 and 12 cannot fail the spike. They are recorded so the owner can decide at the pause whether OR-dim
ever gets glass (report `native-materials.md` §7 item 4).

- **Go** (C3.7 builds `FloatingSurface` with glass in light and dark) needs: the glass drawn in every frame of
  the translate entry; 10 of 10 taps; and in states 1, 3 and 7 the contrast numbers below.
- **No-go** (C3.7 ships the opaque surface everywhere and keeps only the translate entry) if the glass drops out
  during the translate, or the text fails the contrast number in the worst shot of state 1 or 3.
- **A narrower go** is allowed: glass in light only, or in dark only, if one passes and the other does not.

Numbers the plan does not give; proposed here: message text at least **4.5:1** and "Undo" at least **4.5:1**
(both are `textRoles.body`, 16/23, `expo/constants/theme.ts:38`: normal-size text, so 4.5:1 is the fitting bar) in the `_rest` shot, and at least **3:1** in the `_worst` shot. The project's own
contrast audit (the plan: "contrast audit unchanged on the twins") stays the rule for the opaque twins, which
this spike does not change.

## 9. What the simulator cannot show (phone list)

- Real glass under room light, on an OLED panel at low brightness in a dark OR: the reason OR-dim defaults to
  opaque. Owner's look (report `native-materials.md` §7 item 4).
- The iOS 27 glass slider from "ultra clear" to "fully tinted" (Settings on a phone).
- Frame pacing of the entry on a phone; a video on the Mac's GPU proves order of frames, not smoothness.
- VoiceOver: the toast is still announced once (`Toast.tsx:73-75`) when it sits in a `GlassView`.
- Glove taps on "Undo" over glass.

## 10. Upstream issues read for this spike

Searches on expo/expo, open issues, 24 Dec 2026 (`gh issue list --repo expo/expo --state open --search ...`):
"GlassView", "expo-glass-effect", "glass effect", "GlassView opacity". **None returned an issue about
`expo-glass-effect` itself** (the one hit, expo/expo#33647 "Screen flickering when go back", was matched by
title words only and its body was not read). So no open report was found; the package's own doc comment
(§3, row 7) and the docs sentence quoted in the 24 Dec verify report are the known limits.

Related, bodies read:

| Issue | State | Why it matters here |
|---|---|---|
| react-native-screens#5209 | open | A touch on a `FullWindowOverlay` over a bar button plays the button's glass press animation. Gas's toast is a plain view in the page, not that overlay (`Toast.tsx:40`); keep it so |
| react-native-screens#5166 | open | With Reduce Transparency on, a transparent header keeps its old style after `Appearance.setColorScheme`: the same pair of settings C3.7's twin rule reads; state 8 is worth doing on a page with a native bar too |
