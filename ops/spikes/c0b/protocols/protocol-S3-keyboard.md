# Spike S3, keyboard part: react-native-keyboard-controller inside a native form sheet (file: protocol-S3-keyboard.md)

> **Integrator's corrections, 24 Dec (`check-motion.md` item 4).** K12 no longer edits `expo/app/_layout.tsx` with an
> import of keyboard-controller (that file is in all three bundles, and the import would pull the library and
> Reanimated into `today` and `legacy`). The root provider comes through the per-engine rule as
> `gas-spike-engine/root` (new section 3.7). Section 3.6 now shows the one `SHEET_SCREENS` array that serves this file
> and `protocol-S3.md` together. The installed Xcode is 27.2 (upstream #1302 was reported under Xcode 26: untested here).

This file covers **only** the keyboard-controller part of S3. The sheet itself (detents, `GuardedSheet`, the dirty-state
guard, a link inside it) is another protocol's; if that protocol's S3 route exists, the screen below can be mounted
inside it instead of on its own route. Throwaway worktree **B** (the candidate build), `reanimated` bundle. Never merged.
Synthetic text only: type made-up words, never a name or a case detail.

Code below was checked against: the **registry tarball** of `react-native-keyboard-controller@1.22.7` (not installed
today): `src/index.ts`, `src/types/provider.ts`, `src/animated.tsx:77-85`, `src/hooks/index.ts:77-82,190-193`,
`src/components/KeyboardAwareScrollView/types.ts`, `src/components/KeyboardStickyView/index.tsx`; installed
`react-native-reanimated` 4.7.1 (`src/index.ts`), installed `react-native-worklets` 0.13.0
(`src/threads.native.ts:229`, `scheduleOnRN`), installed `expo-router` 58.0.35 sheet options
(`build/react-navigation/native-stack/types.d.ts:642-727`), `expo/features/AppLock.tsx:224-256` (`GuardedSheet`),
`expo/app/_layout.tsx:54-63` (how a sheet screen is registered). Nothing here was run.

## 1. Question

Inside a native form sheet with two detents, does keyboard-controller 1.22.7 on React Native 0.88.2 / iOS 26 give a
pinned footer that rides the keyboard and a scroll area that keeps the focused field visible, without losing anything
today's handling already does right (`expo/features/useKeyboardReveal.ts:23-50`: reveal inside the sheet, Reduce
Motion, growing multiline fields, the bar with Crisis never moving)? What does its provider cost at launch?

The plan's condition (§4, Build A): the library is adopted "only if spike S3 passes **and** the engine is `reanimated`;
else today's handling". It imports Reanimated (`src/animated.tsx:14`), so it cannot be in a `legacy` bundle.

Upstream issues to reproduce or rule out (bodies read 24 Dec 2026; `family-motion.md` section 2): #1761 (one-frame
jump of a sticky view in a form sheet when focus sets React state), #1681 (the scroll view ignores its own bounded
viewport, so a field can hide behind an external footer), #867 (sticky view does not follow while a page sheet is
dragged), #1566 (iOS 26 numeric keypad dismisses in two steps), #1740 (overshoot when content fits), #1406 (extra top
padding on focus), #1572 (height stays 0 after foregrounding), #1704 (focus scroll ignores Reduce Motion), #1202
(launch hangs; `preload={false}` reported to help), Reanimated #10881 (animations freeze for a few frames as the
keyboard opens).

## 2. What the one candidate build must already contain

- The pod of `react-native-keyboard-controller@1.22.7` (no config plugin: the package has a podspec and
  `react-native.config.js` only). `react-native-reanimated@4.7.1` and `react-native-worklets@0.13.3` as in S1.
- No Info.plist key, no entitlement, no plugin option.
- Build risk to watch in that one build: upstream #1302 reports Swift concurrency errors from this pod under Xcode 26
  when strict concurrency is on. If the candidate build fails in `react-native-keyboard-controller/ios/...swift` with
  "not concurrency-safe", that is this issue; record the Xcode version and the errors, and build the other spikes with
  the package removed (this spike is then a no-go on build grounds).

## 3. Files to add or change

### 3.1 `expo/metro.config.js`: the per-engine file rule

Already in S1's resolver (`protocol-S1.md` section 3.1, the `ENGINE_FILE` lines): `gas-spike-engine/<name>` resolves to
`expo/spike/<name>.<engine>.tsx`. It keeps keyboard-controller and Reanimated out of S1's `today` and `legacy` exports
although this spike's route file exists. Nothing more to add here.

### 3.2 `expo/types/spike.d.ts`: add

```ts
declare module "gas-spike-engine/s3kc" {
  const Screen: () => React.ReactElement | null;
  export default Screen;
}
declare module "gas-spike-engine/root" {
  /** Wraps the root stack. A pass-through under `legacy`; the keyboard provider under `reanimated` (K12). */
  const SpikeRoot: (props: { children: React.ReactNode }) => React.ReactElement;
  export default SpikeRoot;
  /** True when this bundle already has a provider at the root, so the route must not mount a second one. */
  export const rootHasKeyboardProvider: boolean;
}
```

### 3.3 `expo/app/spike/s3kc.tsx` (route, `gas-anesthesia://spike/s3kc`)

```tsx
export { default } from "gas-spike-engine/s3kc";
```

### 3.4 `expo/spike/s3kc.legacy.tsx`

```tsx
import React from "react";
import { Text, View } from "react-native";

export default function SpikeS3Keyboard() {
  return (
    <View style={{ flex: 1, padding: 24, backgroundColor: "#fff" }}>
      <Text>S3 keyboard part needs the reanimated bundle (GAS_MOTION_ENGINE=reanimated).</Text>
    </View>
  );
}
```

### 3.5 `expo/spike/s3kc.reanimated.tsx`

Parameters: `footer=sticky` (the library's `KeyboardStickyView`, default) or `footer=handler` (a view moved from
`useKeyboardHandler`'s `onMove`, the workaround from #1761); `preload=1` turns the provider's keyboard preload on
(default off); `insets=0` leaves out the #1406 workaround.

```tsx
import React from "react";
import { Pressable, Switch, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import {
  KeyboardAwareScrollView,
  KeyboardProvider,
  KeyboardStickyView,
  useKeyboardHandler,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { GuardedSheet } from "../features/AppLock";
import { rootHasKeyboardProvider } from "./root.reanimated";

type Seen = { event: string; height: number; duration: number; at: number };

const FIELDS: { id: string; label: string; numeric?: boolean; multiline?: boolean }[] = [
  { id: "f1", label: "Field 1 (top)" },
  { id: "f2", label: "Field 2" },
  { id: "f3", label: "Field 3 (number)", numeric: true },
  { id: "f4", label: "Field 4 (grows)", multiline: true },
  { id: "f5", label: "Field 5" },
  { id: "f6", label: "Field 6" },
  { id: "f7", label: "Field 7 (number)", numeric: true },
  { id: "f8", label: "Field 8 (last)" },
];

function Form({ footer, insetsFix }: { footer: "sticky" | "handler"; insetsFix: boolean }) {
  const router = useRouter();
  const safe = useSafeAreaInsets();
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [stateOnFocus, setStateOnFocus] = React.useState(false);
  const [focused, setFocused] = React.useState("");
  const [seen, setSeen] = React.useState<Seen[]>([]);
  const lift = useSharedValue(0);
  const note = React.useCallback((s: Seen) => setSeen((all) => [s, ...all].slice(0, 6)), []);

  useKeyboardHandler(
    {
      onStart: (e) => {
        "worklet";
        scheduleOnRN(note, { event: "start", height: Math.round(e.height), duration: e.duration, at: Date.now() });
      },
      onMove: (e) => {
        "worklet";
        lift.value = e.height;
      },
      onEnd: (e) => {
        "worklet";
        lift.value = e.height;
        scheduleOnRN(note, { event: "end", height: Math.round(e.height), duration: e.duration, at: Date.now() });
      },
    },
    [note],
  );
  const handlerStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, lift.value - safe.bottom) }] }));

  const save = (
    <View style={{ padding: 12, backgroundColor: "#0f766e" }}>
      <Text testID="s3kc-save" style={{ color: "#fff", fontSize: 17, fontWeight: "600", textAlign: "center" }}>
        Save (pinned footer)
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* The bar stays above the scroll area, as in the capture sheet: Cancel left, Crisis right. It must never move. */}
      <View
        testID="s3kc-bar"
        style={{ flexDirection: "row", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderColor: "#e5e7eb" }}
      >
        <Pressable accessibilityRole="button" onPress={() => router.back()}>
          <Text style={{ fontSize: 17 }}>Cancel</Text>
        </Pressable>
        <Text style={{ fontSize: 17, fontWeight: "600" }}>Crisis</Text>
      </View>
      <KeyboardAwareScrollView
        testID="s3kc-scroll"
        style={{ flex: 1 }}
        bottomOffset={12}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={insetsFix ? false : undefined}
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Switch testID="s3kc-state-on-focus" value={stateOnFocus} onValueChange={setStateOnFocus} />
          <Text>Set React state on focus (#1761)</Text>
        </View>
        <Text testID="s3kc-readout" selectable style={{ fontFamily: "Menlo", fontSize: 10 }}>
          {JSON.stringify({ footer, insetsFix, focused, seen })}
        </Text>
        {FIELDS.map((f) => (
          <View key={f.id} style={{ gap: 4 }}>
            <Text style={{ fontSize: 15 }}>{f.label}</Text>
            <TextInput
              testID={`s3kc-${f.id}`}
              value={values[f.id] ?? ""}
              onChangeText={(text) => setValues((v) => ({ ...v, [f.id]: text }))}
              onFocus={() => {
                if (stateOnFocus) setFocused(f.id);
              }}
              keyboardType={f.numeric ? "numeric" : "default"}
              multiline={f.multiline}
              style={{ borderWidth: 1, borderColor: "#94a3b8", borderRadius: 8, padding: 12, fontSize: 17, minHeight: 48 }}
            />
          </View>
        ))}
      </KeyboardAwareScrollView>
      {footer === "sticky" ? (
        <KeyboardStickyView offset={{ closed: 0, opened: safe.bottom }}>{save}</KeyboardStickyView>
      ) : (
        <Animated.View style={handlerStyle}>{save}</Animated.View>
      )}
      <View style={{ height: safe.bottom, backgroundColor: "#fff" }} />
    </View>
  );
}

export default function SpikeS3Keyboard() {
  const p = useLocalSearchParams<{ footer?: string; preload?: string; insets?: string }>();
  const form = <Form footer={p.footer === "handler" ? "handler" : "sticky"} insetsFix={p.insets !== "0"} />;
  // Corrected: when the bundle has a provider at the root (K12, section 3.7) the route mounts none, or two would nest.
  return (
    <GuardedSheet>
      {rootHasKeyboardProvider ? form : <KeyboardProvider preload={p.preload === "1"}>{form}</KeyboardProvider>}
    </GuardedSheet>
  );
}
```

Notes for the builder, to settle with `npx tsc --noEmit -p .` before the first run (fix to what the installed types
say, and record each change):

- The event passed to `onStart`, `onMove`, `onEnd` has `height`, `progress`, `duration` and `target` in the
  library's `NativeEvent` type; `height` and `duration` are the two used. The type file itself
  (`src/types/hooks.ts`) was listed but not opened this session: confirm the field names there.
- The sign of `KeyboardStickyView`'s `offset.opened`: its source computes
  `translateY = height + interpolate(progress, [0, 1], [closed, opened])` where the context's `height` is negative when
  the keyboard is open (`src/components/KeyboardStickyView/index.tsx:58-61`; the hook's own example translates by
  `height`). So a positive `opened` moves the footer **down**, which is what removes the safe-area gap. If the footer
  ends below the keyboard's top edge, the sign is the other way: fix and record.
- `KeyboardProvider` is mounted inside the route so no root file changes for checks K1 to K11. Whether its native view
  reports keyboard events when it sits inside a form sheet rather than at the root is part of what K1 shows; if no
  event arrives (`seen` stays empty), move the provider to the root as in K12 and say so.
- `scheduleOnRN(fn, ...args)`: installed signature at `react-native-worklets/src/threads.native.ts:229`.

### 3.6 `expo/app/_layout.tsx`: register the route as a form sheet

Replace the `SHEET_SCREENS` constant (lines 54 to 63 at HEAD 88ffa40e) with an array; the stack reads its children
with `React.Children.forEach` (`expo-router/build/layouts/withLayoutContext.js:93`), so an array works and a fragment
would not. **One array for both S3 files** (this one and `protocol-S3.md` section 4.1 edit the same constant):

```tsx
const SHEET_SCREENS = nativeSheetOn(Platform.OS, NATIVE_SHEET)
  ? [
      <Stack.Screen
        key="capture"
        name="capture"
        options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] }}
      />,
      // SPIKE S3 (sheets part), throwaway: two detents, opening at the lower one.
      <Stack.Screen
        key="spike/s3-sheet"
        name="spike/s3-sheet"
        options={{
          presentation: "formSheet",
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.5, 1],
          sheetInitialDetentIndex: 0,
        }}
      />,
      // SPIKE S3 (keyboard part), throwaway.
      <Stack.Screen
        key="spike/s3kc"
        name="spike/s3kc"
        options={{
          presentation: "formSheet",
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.5, 1],
          sheetInitialDetentIndex: 0,
        }}
      />,
    ]
  : null;
```

The array this file first proposed (two entries) is kept below for reference; use the merged one above.

```tsx
const SHEET_SCREENS = nativeSheetOn(Platform.OS, NATIVE_SHEET)
  ? [
      <Stack.Screen
        key="capture"
        name="capture"
        options={{ presentation: "formSheet", sheetGrabberVisible: true, sheetAllowedDetents: [1] }}
      />,
      <Stack.Screen
        key="spike/s3kc"
        name="spike/s3kc"
        options={{
          presentation: "formSheet",
          sheetGrabberVisible: true,
          sheetAllowedDetents: [0.5, 1],
          sheetInitialDetentIndex: 0,
        }}
      />,
    ]
  : null;
```

### 3.7 The root provider for K12, through the per-engine rule (added by the integrator)

`expo/spike/root.legacy.tsx` (imports nothing new, so `today` and `legacy` bundles stay clean):

```tsx
import React from "react";

export const rootHasKeyboardProvider = false;
export default function SpikeRoot({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
```

`expo/spike/root.reanimated.tsx` (the variant is chosen at bundle time by `EXPO_PUBLIC_SPIKE_KC`, which Babel inlines):

```tsx
import React from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";

// off (default): no provider at the root. nopreload: <KeyboardProvider preload={false}>. preload: the library's default.
const MODE = process.env.EXPO_PUBLIC_SPIKE_KC ?? "off";
export const rootHasKeyboardProvider = MODE === "nopreload" || MODE === "preload";
export default function SpikeRoot({ children }: { children: React.ReactNode }) {
  if (!rootHasKeyboardProvider) return <>{children}</>;
  return <KeyboardProvider preload={MODE === "preload"}>{children}</KeyboardProvider>;
}
```

In `expo/app/_layout.tsx`: `import SpikeRoot from "gas-spike-engine/root";` and wrap the stack,
`<SpikeRoot><MotionStack>{SHEET_SCREENS}</MotionStack></SpikeRoot>`. `s3kc.reanimated.tsx` imports
`rootHasKeyboardProvider` from `./root.reanimated` (a file-relative import, so it never reaches a legacy bundle: the
legacy route file is `s3kc.legacy.tsx`). After adding these, run S1's two assertions on a `legacy` export once more
(`react-native-reanimated/src` and `react-native-keyboard-controller` both 0).

## 4. Steps

Build: S1's Release `.app` with the `reanimated` bundle (`protocol-S1.md` section 4.2), or the candidate's dev client
with Metro started as
`GAS_MOTION_ENGINE=reanimated GAS_SPIKE_BUNDLE=reanimated EXPO_PUBLIC_SPIKE_BUNDLE=reanimated EAS_BUILD_PROFILE=development APP_VARIANT=development npx expo start --dev-client --no-dev --minify --clear --port 8081`.
Timing checks (K1, K4, K5) are judged on the Release build.

The simulator must show the software keyboard: in the Simulator app, I/O > Keyboard > "Connect Hardware Keyboard"
**off** (a menu item; done by hand or with the desktop tool). The lock is on by default; unlock with
`xcrun simctl spawn <udid> notifyutil -p com.apple.BiometricKit_Sim.pearl.match` (Pro) or
`...fingerTouch.match` (SE), as `scripts/native-check.sh:13-16` does.

Record each check as a video: `xcrun simctl io <udid> recordVideo <OUT>/s3kc_<device>_<check>.mov`, stop with Ctrl-C,
then step through it frame by frame.

Devices: **Gas SE** `4C711ACD-0141-4787-8F87-EE298B4361A5` and **iPhone 17 Pro**
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2) for every check; **iPhone 18 Pro Max**
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2) for K1, K2, K4, K6. **iOS 18: open until the owner installs the
runtime**; then K1, K2, K4, K6 on "Gas 18".

Run K1 to K9 twice: `gas-anesthesia://spike/s3kc?footer=sticky` and `...?footer=handler`.

| # | Do | Look for |
|---|---|---|
| K0 | Baseline, before anything else: open `gas-anesthesia://capture` (today's sheet and today's handling) and do K1 to K3 and K8 on it | The same observations, so the comparison is with today, not with an ideal |
| K1 | Open the sheet (it opens at half height). Tap Field 1 | Does the sheet grow to full height by itself? Does the footer rise with the keyboard on every frame (edge to edge with the keyboard's top), or jump, lag or sit under it? Does the bar (Cancel, Crisis) stay where it was? Is `seen` filled (start and end with a height)? |
| K2 | Keyboard up, tap Field 8 (scroll to it if needed), then Field 6 | Is the focused field wholly above the **footer**, not merely above the keyboard (#1681)? |
| K3 | Type six lines into Field 4 | Does the line being typed stay visible above the footer as the field grows? |
| K4 | Focus Field 3 (numeric), then tap outside to dismiss | Does the footer settle in one motion or stop about 48 pt up for up to a second and then drop (#1566)? |
| K5 | Switch "Set React state on focus" on, dismiss the keyboard, tap Field 2 | A one-frame jump of the footer to its final place and back (#1761)? Compare `footer=sticky` with `footer=handler` |
| K6 | Keyboard up at full height: drag the sheet's grabber down to half and back up | Does the footer follow the keyboard and the sheet (#867)? Does the keyboard dismiss? |
| K7 | Keyboard up: swipe the sheet away; open it again | No footer left floating; `seen` starts clean; the first focus behaves as K1 |
| K8 | Keyboard up: send the app to the background and bring it back, ten times (`xcrun simctl launch <udid> com.apple.mobilesafari` then `xcrun simctl launch <udid> <APP>`) | After each return: keyboard up and footer above it? Any return where the footer sits under the keyboard (#1572)? While in the background, the app-switcher card shows the blank cover, not the fields (`GuardedSheet`) |
| K9 | Content that fits: open with `?footer=sticky`, focus Field 1 only, dismiss, focus again quickly before the keyboard has finished closing | Overshoot of the scroll position (#1740)? Extra padding at the top (#1406)? Repeat once with `&insets=0` |
| K10 | Reduce Motion on (Settings > Accessibility > Motion in the simulator), then K2 | Does the scroll that reveals the field still animate (#1704)? Today's reveal does not |
| K11 | Largest text: `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large`, then K1 and K2; reset to `large` after | Field and footer both visible; nothing under the keyboard; the bar unmoved |
| K12 | Launch cost of the provider. **Corrected:** do not import keyboard-controller in `expo/app/_layout.tsx`. Use section 3.7: add `export EXPO_PUBLIC_SPIKE_KC=nopreload` to `expo/ios/.xcode.env.local` beside S1's `reanimated` lines and rebuild the bundle (an incremental Release `xcodebuild`); ten cold launches with S12's readout. Repeat with `EXPO_PUBLIC_SPIKE_KC=preload`. Compare with S1's `reanimated` row (`off`) | Median launch and footprint for: no provider, provider without preload, provider with preload. With `preload`, is there a flicker at launch? Is the first keyboard open faster (time from tap to `seen` end)? |
| K13 | "Connect Hardware Keyboard" on, focus Field 1 | No software keyboard: the footer stays at the bottom and nothing is offset |

## 5. What to record

Per device, per footer variant and per check: pass or the observation in one line, with the video file name. For K1,
K4 and K5, from the frames: the largest gap between the footer's bottom edge and the keyboard's top edge (points), the
largest overlap (points), and whether any single frame shows the footer at its final place before the keyboard moved.
For K12: three medians of launch time and footprint. Also: the `seen` rows of one normal open and close (heights and
durations), and whether `tsc` needed a change to the code above.

## 6. Go / no-go

The plan gives the condition, not numbers: adopt "only if spike S3 passes and the engine is `reanimated`". The rule
below is this protocol's proposal; the lead may change it before the run.

**Pass (C3.6 may use keyboard-controller inside `components/motion/` under `reanimated`)** when, on Gas SE and
iPhone 17 Pro, for at least one footer variant:

1. K1: on every stepped frame of the show and of the hide, the footer is not covered by the keyboard by more than 4 pt
   and not separated from it by more than 16 pt, and the bar does not move.
2. K2, K3, K11: the focused field is wholly above the footer (not only above the keyboard).
3. K5: no single-frame jump with state set on focus.
4. K6, K7, K8: the footer is never left under the keyboard or floating; ten of ten returns in K8 are right.
5. K10: with Reduce Motion on, the reveal does not animate, or a patch of at most a few lines makes it so (say which).
6. K12: the provider without preload adds no more than 30 ms to the median launch and 5 MB to the footprint over S1's
   `reanimated` row (simulator, indicative).
7. Each of K1 to K3 and K8 is at least as good as the K0 baseline on today's capture sheet.

**No-go (C3.6 keeps today's keyboard handling; the module is dropped from Build A)** when no footer variant meets
rules 1 to 4 on both devices, or rule 7 fails (the library is worse than today somewhere today is right), or the pod
does not build (section 2). K4 (the numeric two-step) and K9 are recorded and do not decide by themselves: they are
upstream bugs with the system keyboard that today's handling may share; say whether K0 shows them too.

A pass with conditions is a pass only if each condition is written as a line for C3.6's brief (for example "footer
through `useKeyboardHandler`, not `KeyboardStickyView`"; "provider at the root with `preload={false}`").

## 7. What a simulator cannot show (phone checks, never marked done here)

- How the footer feels under a real interactive dismissal (dragging the keyboard down with a finger) and at 120 Hz.
- Third-party keyboards, the dictation keyboard, the password and autofill bars (heights 308 and 335 in #1740).
- The keyboard with a hardware keyboard attached to a phone, and split or floating keyboards (iPad only; Gas is iPhone only).
- VoiceOver focus order through the footer while the keyboard is up.
- Face ID over the sheet with the keyboard up on a real device.
