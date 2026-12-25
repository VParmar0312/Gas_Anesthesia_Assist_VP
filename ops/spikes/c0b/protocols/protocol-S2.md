# Spike S2: native bars (decides unit C2.5)

> **Integrator's notes, 24 Dec (`check-materials.md`, notes; nothing in this file was found wrong).** Step 6's taps
> go through React Native's `Pressable` and the system bar item, not `features/Pressable.tsx`, so the app's bounce
> guard is not in play: the counts are raw platform behaviour. The route `or/spike-s2` shows a header Crisis inside
> the OR tab, which D-74 forbids in the product: it is throwaway and must not be copied into C2.5.

Written 24 Dec 2026 by a read-only prep agent. Nothing here was run. Code was checked against the **installed**
package source in `expo/node_modules` (expo-router 58.0.35, react-native-screens 4.31.0); file:line is given for
each API. The candidate build moves expo-router to 58.1.2; its changelog for 58.1.0 to 58.1.2 (read from
`gh api repos/expo/expo/contents/packages/expo-router/CHANGELOG.md?ref=sdk-58`) names no change to these APIs
except a fix for toolbars in routes hidden by `activityEnabled` (58.1.2).

`WT` below is the throwaway worktree's root. Synthetic text only.

## 1. Question

On iOS 26 and 27, inside the native tab shell, can Gas draw its bars with (a) no header background, (b) the
system scroll-edge effect in place of the opaque band, and (c) `Stack.Toolbar` items where **Crisis is its own
item** (the word, 17/600, danger ink, no fill; plan §3.3), and does that hold in OR-dim, in glove mode and at
the largest text size, where "the item must stay whole and read Crisis" (plan §6, S2 row)? What happens on
iOS 18?

## 2. What the app does today (read, with file:line)

- Every stack sets a header background: `expo/components/ui/MotionStack.tsx:35` (`headerStyle: { backgroundColor:
  t.chrome }`), applied at `:49`; `headerBackTitle: "Back"` at `:51`; `headerShown: false` at `:47`.
- The kit's `Screen` turns the bar on and passes one React view as `headerRight`
  (`expo/components/ui/index.tsx:318-350`), which iOS 26 wraps in one glass capsule.
- Native tabs: `expo/components/shell/NativeShellTabs.ios.tsx:74-146`; chosen once per launch in
  `expo/app/(tabs)/_layout.tsx:42-47`; glove mode keeps the JavaScript tabs (`expo/content/shell.ts:44-46`).
- OR-dim: the OR tab's stack provides the palette (`expo/app/(tabs)/or/_layout.tsx:19-31`,
  `expo/constants/theme.ts:284` `orDim`, `:315` `orDimOn`: on when Gas is drawn dark, by default).
- Glove target: 64 pt (`expo/constants/theme.ts:104`).
- D-74: Today and OR keep the one Crisis chip and no header Crisis (`expo/content/routes.ts:39-41`).

## 3. API facts this spike relies on (installed source)

| Fact | Where |
|---|---|
| `Stack.Toolbar` with `placement` `'left' \| 'right' \| 'bottom'`, default `'bottom'` | `expo/node_modules/expo-router/build/layouts/stack-utils/toolbar/StackToolbarClient.d.ts:16-27`; members Button, Menu, MenuAction, SearchBarSlot, Spacer, View, Label, Icon, Badge at `:132-143` |
| Left or right placement "will automatically make the header visible (`headerShown: true`)" | same file `:80-82` |
| Bottom placement "can only be used inside page components, not in layout components" | same file `:84-85` |
| Button props: `separateBackground` (iOS, default false), `hidesSharedBackground` (iOS 26+), `tintColor`, `style` (label style), `variant` `'plain' \| 'done' \| 'prominent'`, `icon`, `disabled`, `hidden`, `selected` | `.../toolbar/StackToolbarButton/types.d.ts:8-163` |
| **"When icon is used, the label will not be shown and will be used for accessibility purposes only."** So the Crisis item must have **no icon**, or it cannot read "Crisis" | same file `:61` |
| `separateBackground` becomes `sharesBackground: !separateBackground` on the native item | `.../toolbar/shared.js:122` |
| Label style accepts only `fontSize`, `fontWeight`, `fontFamily`, `color` | `expo/node_modules/expo-router/build/utils/font.d.ts:7` (`BasicTextStyle`) |
| The system (glass) bar is used only when Liquid Glass is available, `headerTransparent` is not set, **`headerStyle.backgroundColor == null`** and no `headerBackground` | `expo/node_modules/expo-router/build/react-navigation/native-stack/views/useHeaderConfigProps.js:151,174-175` |
| `scrollEdgeEffects: { top, bottom, left, right }`, each `automatic \| hard \| soft \| hidden`, default `automatic`; iOS 26+ only; applies to "the ScrollView that is present in first descendants chain of the Screen"; nested navigators use "only the innermost one's config" | `.../react-navigation/native-stack/types.d.ts:782-809` |
| `headerBackButtonDisplayMode` exists | same file `:426` |
| `enableLegacyHeaderAppearance()` restores the opaque header on iOS 26+ (deprecated) | `.../native-stack/views/headerAppearance.d.ts:2-27`, exported at `expo-router/build/exports.d.ts:47` |

**The plan names no API that is missing here.** One thing the plan's wording hides: "Crisis as its own item" is
`separateBackground` on a `Stack.Toolbar.Button` with text children and no `icon`.

## 4. Files to add in the worktree (never merged)

### 4.1 `WT/expo/features/spike/S2Bars.tsx` (new)

```tsx
/**
 * SPIKE S2, throwaway. One scrolling page whose bar is set by the link's query:
 *   bg=none|solid      no header background (system bar) or today's solid one
 *   edge=automatic|soft|hard|hidden   scrollEdgeEffects for top and bottom
 *   crisis=own|shared|prominent|custom   how Crisis is drawn in the bar
 *   title=short|long   a bar title, to see whether an item is dropped when the title is long
 *   dim=1              draw with the OR-dim palette (for routes outside the OR tab)
 * Synthetic text only.
 */
import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { orDim, textRoles } from "../../constants/theme";
import { PaletteContext, useTheme } from "../../components/ui/theme";

type Edge = "automatic" | "soft" | "hard" | "hidden";
const EDGES: readonly Edge[] = ["automatic", "soft", "hard", "hidden"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function S2Bars({ where }: { where: string }) {
  const q = useLocalSearchParams();
  const app = useTheme();
  const p = one(q.dim) === "1" ? orDim : app;
  const router = useRouter();
  const [taps, setTaps] = useState<string[]>([]);
  const tap = (what: string) => {
    console.log(`[S2] tap ${what}`);
    setTaps((t) => [...t, what].slice(-4));
  };
  const solid = one(q.bg) === "solid";
  const edge = EDGES.find((e) => e === one(q.edge)) ?? "soft";
  const crisis = one(q.crisis) ?? "own";
  const long = one(q.title) === "long";

  const crisisButton = (
    <Stack.Toolbar.Button
      key="crisis"
      accessibilityLabel="Crisis protocols"
      onPress={() => {
        tap("crisis");
        router.navigate("/or/crisis");
      }}
      // own: its own background, the word, 17/600, danger ink, no fill (plan 3.3).
      separateBackground={crisis !== "shared"}
      variant={crisis === "prominent" ? "prominent" : "plain"}
      tintColor={p.danger}
      style={{ fontSize: 17, fontWeight: "600" }}
    >
      Crisis
    </Stack.Toolbar.Button>
  );
  const items = [
    <Stack.Toolbar.Button key="note" icon="note.text" accessibilityLabel="Note" onPress={() => tap("note")} />,
    <Stack.Toolbar.Button key="star" icon="star" accessibilityLabel="Favourite" onPress={() => tap("star")} />,
    ...(crisis === "custom" ? [] : [crisisButton]),
  ];

  return (
    <PaletteContext.Provider value={p}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: long ? "Synthetic long page title for the bar" : "",
          headerTintColor: p.accent,
          headerBackButtonDisplayMode: "minimal",
          headerShadowVisible: false,
          // {} replaces MotionStack's headerStyle (MotionStack.tsx:35), so backgroundColor is null and the
          // system bar is used (useHeaderConfigProps.js:174).
          headerStyle: solid ? { backgroundColor: p.chrome } : {},
          contentStyle: { backgroundColor: p.bg },
          scrollEdgeEffects: { top: edge, bottom: edge },
          // crisis=custom is today's way: one React view, which iOS 26 wraps in glass (the pill in a pill).
          headerRight:
            crisis === "custom"
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => tap("crisis-custom")}
                    style={{ paddingHorizontal: 12, minHeight: 36, justifyContent: "center", borderRadius: 18, backgroundColor: p.danger }}
                  >
                    <Text style={{ ...textRoles.body, fontWeight: "600", color: "#FFFFFF" }}>Crisis</Text>
                  </Pressable>
                )
              : undefined,
        }}
      />
      {crisis === "custom" ? null : <Stack.Toolbar placement="right">{items}</Stack.Toolbar>}
      {/* The ScrollView must be the screen's first native child, or the edge effect has nothing to attach to
          (native-stack/types.d.ts:782). No wrapper View around it. */}
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1, backgroundColor: p.bg }}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        <Text style={{ ...textRoles.body, color: p.text }}>
          {`S2 ${where} · bg=${solid ? "solid" : "none"} · edge=${edge} · crisis=${crisis} · taps: ${taps.join(", ") || "none"}`}
        </Text>
        {Array.from({ length: 40 }, (_, i) => (
          <View
            key={i}
            style={{
              padding: 14,
              borderRadius: 12,
              // Every fifth row is a strong block, the worst case to read a bar item over.
              backgroundColor: i % 5 === 4 ? p.accent : p.surface,
            }}
          >
            <Text style={{ ...textRoles.body, color: i % 5 === 4 ? p.bg : p.text }}>
              {`Synthetic row ${i + 1}: lorem ipsum dolor sit amet 0123456789`}
            </Text>
          </View>
        ))}
        <Text style={{ ...textRoles.body, color: p.text }}>LAST ROW: must be readable above the tab bar at rest</Text>
      </ScrollView>
    </PaletteContext.Provider>
  );
}
```

Notes for the builder:
- `p.danger`, `p.accent`, `p.chrome`, `p.surface`, `p.bg`, `p.text` are `Palette` keys already used at
  `expo/app/(tabs)/_layout.tsx:51-64,92`. If `tsc` rejects one, read `expo/constants/theme.ts:112-210`.
- If the bar still shows the solid band with `bg=none`, the per-screen `headerStyle: {}` did not replace the
  stack's. Then, in the worktree only, change `barColours` (`MotionStack.tsx:33-39`) to leave `headerStyle` out
  when `Platform.OS === "ios"` and say so in the result.
- If React warns about the children of `Stack.Toolbar` (the array), write the three buttons inline.

### 4.2 Three route files (new), each two lines

`WT/expo/app/spike/s2.tsx` (root stack, no tab bar: the control)

```tsx
import S2Bars from "../../features/spike/S2Bars";
export default function SpikeS2() { return <S2Bars where="root stack" />; }
```

`WT/expo/app/(tabs)/library/spike-s2.tsx` (inside native tabs, the app's palette)

```tsx
import S2Bars from "../../../features/spike/S2Bars";
export default function SpikeS2Library() { return <S2Bars where="library tab" />; }
```

`WT/expo/app/(tabs)/or/spike-s2.tsx` (inside native tabs, the OR stack: OR-dim when the system is dark)

```tsx
import S2Bars from "../../../features/spike/S2Bars";
export default function SpikeS2Or() { return <S2Bars where="or tab" />; }
```

No native file. No `app.json` change.

## 5. What the one candidate build must already contain for S2

Nothing beyond the planned stack. S2 uses only expo-router's own native views (already linked) and
react-native-screens. It must be run on the **candidate build** (expo-router 58.1.2) because C2.5 will ship on
that version; a first pass on today's dev client (58.0.35) is allowed and should give the same result.

## 6. Steps on the simulator

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667), "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). Commands follow `scripts/native-check.sh:11-28`.

```sh
APP=app.rork.anesthassist-medical-suite.dev
U=2599DBB5-369A-4868-B6E3-AF52C120ABA5          # repeat for the other two
OUT=<the lead's scratch dir>/s2 && mkdir -p "$OUT"
# Metro, from WT/expo, once:
#   EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client --port 8081
xcrun simctl boot $U; xcrun simctl bootstatus $U -b
xcrun simctl spawn $U notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit.enrollmentChanged
xcrun simctl launch $U $APP; sleep 4
xcrun simctl openurl $U "exp+anesthassist-medical-suite://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"; sleep 25
xcrun simctl openurl $U "gas-anesthesia://dev/seed?scene=demo"; sleep 4
xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit_Sim.pearl.match        # Touch ID on the SE: ...fingerTouch.match
shot() { xcrun simctl openurl $U "gas-anesthesia://$1"; sleep 3; xcrun simctl io $U screenshot "$OUT/$2.png"; }
```

Matrix (each line is one screenshot at rest, then scroll about 300 pt and take a second one named `..._scrolled`;
scroll with the simulator tool's swipe or by hand):

| # | Link | Appearance / text | Name |
|---|---|---|---|
| 1 | `library/spike-s2?bg=solid&crisis=custom` | light, `large` | `A_today` (today's look, the control) |
| 2 | `library/spike-s2?bg=none&edge=soft&crisis=own` | light, `large` | `B_light` |
| 3 | same | dark (`xcrun simctl ui $U appearance dark`) | `B_dark` |
| 4 | `library/spike-s2?bg=none&edge=hard&crisis=own` | light | `B_hard` (crisis pages use hard, plan §3.3) |
| 5 | `library/spike-s2?bg=none&edge=soft&crisis=shared` | light | `C_shared` (to see the difference `separateBackground` makes) |
| 6 | `library/spike-s2?bg=none&edge=soft&crisis=prominent` | light | `C_prominent` (a filled item: not the plan's choice; for the record) |
| 7 | `or/spike-s2?bg=none&edge=soft&crisis=own` | dark | `D_ordim_glass` (OR-dim under the system bar) |
| 8 | `or/spike-s2?bg=solid&crisis=own` | dark | `D_ordim_solid` (the plan's twin for OR-dim: solid bar, native item) |
| 9 | `library/spike-s2?bg=none&edge=soft&crisis=own&dim=1` | **light** | `D_ordim_on_light` (OR-dim set on while the system is light: the mismatch case) |
| 10 | `library/spike-s2?bg=none&edge=soft&crisis=own` | light, `xcrun simctl ui $U content_size accessibility-extra-extra-extra-large` | `E_largest` |
| 11 | `library/spike-s2?bg=none&edge=soft&crisis=own&title=long` | light, `large` and again at the largest size | `F_longtitle`, `F_longtitle_largest` |
| 12 | `library/spike-s2?bg=none&edge=soft&crisis=own` | light, `xcrun simctl ui $U increase_contrast enabled` | `G_contrast` |
| 13 | `spike/s2?bg=none&edge=soft&crisis=own` | light | `H_root` (outside tabs: is the bottom edge different?) |
| 14 | Glove mode: turn it on with the OR tab's room control ("Display", `expo/content/shell.ts:76`), force-quit, reopen (the shell is chosen at launch, `shell.ts:48`), then line 2 | light | `I_glove` (JavaScript tabs under a native bar) |

After each of 2, 7, 10 and 14: tap Crisis once. Pass needs the crisis list to open and Metro to print
`[S2] tap crisis`. Go back; tap note and star; the page's first line must list them.

Reset when done: `xcrun simctl ui $U appearance light; xcrun simctl ui $U content_size large; xcrun simctl ui $U
increase_contrast disabled`.

**iOS 18: open until the owner installs the runtime.** When "Gas 18" exists: lines 1, 2, 10 and 11 on it.
Expected from the source (not seen): no Liquid Glass, so `usesNativeAppearance` is false
(`useHeaderConfigProps.js:151`) and `bg=none` draws the theme's card colour as an opaque bar; `scrollEdgeEffects`
does nothing ("Only supported on iOS 26 and later", `types.d.ts:802`); the toolbar items are plain bar buttons.

## 7. What to measure, and how

1. **Crisis reads whole.** In `E_largest` and `F_longtitle_largest`, zoom the PNG: the six letters "Crisis" are
   all there, no ellipsis, and the item is present (expo/expo#48206 reports an item dropped with no overflow when
   a long title and an integrated search bar compete; Gas has no search bar, so this is a check, not an
   expectation).
2. **Crisis contrast.** `python3 scratch/ultracode/c0b/prep/tools/contrast.py $OUT/B_light.png <x> <y> <w> <h>`
   with the box round the word (PNG pixels: points x 3 on the Pro, x 2 on the SE). Run on the rest and the
   scrolled shot of lines 2, 3, 7, 8, 9, 12. Record the lowest.
3. **Own background.** In `B_light`, Crisis sits in a capsule separate from note and star, which share one. In
   `C_shared` all three share one. If the two shots look the same, `separateBackground` did nothing: say so.
4. **Nothing legible behind a bar at rest** (plan §3.3). At rest in lines 2, 3, 7: no row text overlaps the bar
   items or the tab bar. Scrolled to the end: "LAST ROW" is fully above the tab bar. Record the gap in points
   (plan: the bar's height plus 12 pt).
5. **Item size.** With the simulator tool's `inspect`, read the frame of the element labelled "Crisis protocols"
   at default text, the largest text and in glove mode. Record width and height in points.
6. **Taps.** Count of taps that fired out of taps made (10 on Crisis, on one device). react-native-screens#5170
   reports bar-button taps lost when the header re-renders during the tap; the page re-renders on every tap
   (the `taps` line), so this is the test.
7. **Header shift.** Push the page from a tab root (Library root has no bar on some states) and watch the items
   after the push ends: react-native-screens#5000 reports a sideways shift of a few points when a bar first
   appears above a screen without one. Record yes or no from a screen recording:
   `xcrun simctl io $U recordVideo --codec=h264 $OUT/push.mp4` (stop with Ctrl-C).

## 8. Go / no-go

From the plan:
- **Go needs** the Crisis item whole and reading "Crisis" at the largest text on the SE (plan §6, S2 row), on
  its own background on iOS 26+ (plan §3.3), and no text legible behind a bar at rest (plan §3.3).
- OR-dim, increased contrast and glove mode **are allowed to stay solid** (plan §3.3: "Solid bars stay on older
  iOS, the web, OR-dim, increased contrast and glove mode"; C2.5: "glove mode and OR-dim keep today's React
  controls"). So lines 7, 9, 12 and 14 cannot fail the spike; they decide only whether those twins are needed
  (expected: yes).

Numbers the plan does not give; proposed here, for the lead to accept or change before the run:
- Crisis text contrast at least **4.5:1** in the rest shot and at least **3:1** in the worst scrolled shot of
  lines 2 and 3.
- Item height at least **44 pt** at default text. In glove mode the system item cannot reach 64 pt
  (`theme.ts:104`); that confirms the React control there, it is not a failure.
- Taps: **10 of 10**.
- **No-go** for the native Crisis item (C2.5 then keeps the React `headerRight` and only drops the background)
  if the word is cut or the item is dropped at the largest text on the SE, or if a tap is lost.
- **No-go** for "no header background" (C2.5 keeps solid bars everywhere) if row text is legible through the
  bar at rest with `edge=soft` and `edge=hard` both.

## 9. What the simulator cannot show (phone list, never marked done by a session)

- The glass under real room light and with the iOS 27 glass slider at its two ends (Settings on a phone).
- Whether the Crisis item is easy to hit with a gloved thumb.
- VoiceOver: that the item is read "Crisis protocols, button" and the reading order of the bar.
- Reduce Transparency on the bar: the simulator has the switch in Settings, but the look on a phone is the
  evidence (react-native-screens#5166 reports a transparent header keeping the old light or dark style after
  `Appearance.setColorScheme` with Reduce Transparency on; C2.5 plans that call, so this goes on the phone list
  and is also worth one simulator try: Settings, Accessibility, Display & Text Size, Reduce Transparency).

## 10. Upstream issues read for this spike (bodies read 24 Dec 2026 with `gh issue view`)

| Issue | State | Why it matters here |
|---|---|---|
| expo/expo#48206 | open | An item is dropped with no overflow when a long title and an integrated search bar compete: line 11 checks Crisis is never dropped |
| expo/expo#54239 | open (umbrella) | Bottom toolbar can outlive its screen: buttons blank or dead after reopening; one report is a stack under native tabs. S2 uses right placement only; C2.5's docked primary should not be a bottom toolbar without its own check |
| expo/expo#53867 | open | Bottom toolbar items animate apart from push and pop |
| expo/expo#53691 | open | `useHeaderHeight()` first returns a pre-glass estimate; do not pad by it |
| expo/expo#39766 | open, upstream in screens | Transitions from a headerless screen look off on iOS 26: Gas's tab roots are often headerless (`components/ui/index.tsx:300-305`) |
| react-native-screens#5000 | open | Bar items shift sideways when the bar first appears above a screen without one (step 7) |
| react-native-screens#5003 | open | Changing right items jumps instead of morphing |
| react-native-screens#5170 | open | Taps on bar buttons lost while the header updates (step 6) |
| react-native-screens#5166 | open | Transparent header keeps the old style after `Appearance.setColorScheme` with Reduce Transparency on |
| react-native-screens#5209 | open | A touch on a `FullWindowOverlay` over a bar button plays the button's press animation; Gas's toast is a plain view, not that overlay (`components/ui/Toast.tsx:40`) |
| react-native-screens#4145 | open | Tab bar minimise never engages under a nested stack; Gas keeps `minimizeBehavior="never"` (`NativeShellTabs.ios.tsx:89`) |
