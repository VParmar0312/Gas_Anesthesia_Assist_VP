# Spike S1: what the motion engine costs

> **Integrator's corrections, 24 Dec (after the check in `check-motion.md`; each is marked "Corrected" where it sits).**
> (1) A `legacy` bundle that imports `@expo/ui/swift-ui` also bundles and runs real `react-native-worklets`: a second
> assertion and a switch are added (3.1, 4.1 step 3). (2) Step 4.1.5 needs `NODE_PATH`. (3) The `today`, `legacy` and
> `reanimated` bundles must be exported and embedded from a tree that holds **no other spike's JavaScript**
> (`STACK-PLAN.md` section 5, commit B1): S7, S8 and S11 import `@expo/ui`, `expo-sharing` and `expo-app-intents`, one of
> them from the root layout, and every file under `app/` is in the bundle. (4) "+1.2 MB" has two readings (section 6).
> (5) `gas-spike-engine/root` is added for S3's K12. (6) Launch timings are taken on one simulator at a time.

Two throwaway worktrees, never merged. **A** = HEAD (88ffa40e) with today's packages. **B** = the candidate Build A
stack. Synthetic data only. Decides craft unit C3.1 (the engine switch) and confirms the Worklets pin.

Code below was checked against installed sources: `expo/metro.config.js`, `expo/shims/notInstalled.js`,
`expo/node_modules/react-native-reanimated/src/index.ts` (4.7.1),
`expo/node_modules/react-native-gesture-handler/src/handlers/gestures/reanimatedWrapper.ts:102-117`,
`expo/ios/Gasdev.xcodeproj/project.pbxproj:225` (the bundle step), `npx --no-install expo export --help`. Three names
come from packages that are **not installed** and were read from the registry tarballs:
`KeyboardProvider` (`react-native-keyboard-controller@1.22.7` `src/animated.tsx:77`), `Image`
(`expo-image@58.0.19` `build/index.d.ts`), `Host` (`@expo/ui@58.2.1` `build/swift-ui/index.d.ts:16`). Nothing here was run.

## 1. Question

For three bundles, what are: iOS Hermes bytecode bytes, web JavaScript bytes, web Today first content at 4x CPU
throttle, and on the simulator cold start (process start to Today's first layout) and memory at Today?

| Bundle | What is in it | Built in |
|---|---|---|
| `head` | today's app exactly | worktree A (bytes and web only) |
| `today` | the candidate tree, engine `legacy`, no new package imported | worktree B |
| `legacy` | engine `legacy`, with `@expo/ui` and `expo-image` imported at start | worktree B |
| `reanimated` | engine `reanimated` (gesture-handler gets the real packages), with `@expo/ui`, `expo-image`, Reanimated, Worklets and keyboard-controller imported at start | worktree B |

`head` and `today` are two rows on purpose. `head` is the number to compare with ledger row B-06i. It cannot be cold
started on the candidate binary if the candidate moves expo-router's native side (58.0.35 to 58.1.x), so the
simulator's baseline is `today`. Say in the result how far `head` and `today` differ in bytes: that difference is the
cost of the package moves alone.

Also name the six tests that pin the stub. They are listed in `family-motion.md` section 4 with file, line and title
(read from the files this session); the spike re-runs the six files once in worktree A to confirm they are green at
HEAD: `cd expo && npx tsx --test tests/metro-reanimated.test.ts tests/motion.test.ts tests/swipe-row.test.ts tests/today-screen.test.ts tests/keyboard-reveal-s138.test.ts tests/capture-when-u32.test.ts`.

## 2. What the one candidate build must already contain

- Direct dependencies `react-native-reanimated@4.7.1` and `react-native-worklets@0.13.3`, with `overrides` set to the
  same two versions (today `overrides` pins Worklets 0.13.0, `expo/package.json`), `react-native-keyboard-controller@1.22.7`,
  and the other family's `@expo/ui` and `expo-image`.
- The S12 local module (`protocol-S12.md` section 3.1 to 3.3) and S12's files 3.4 to 3.6: the cold-start numbers come
  from that readout.
- A **Release-configuration** simulator build of the one prebuild. Debug skips the bundle step
  (`project.pbxproj:225`: `SKIP_BUNDLING=1` when the configuration is Debug), and a dev client loading from Metro
  measures Metro.
- No Info.plist key, no entitlement, no plugin option for S1.

After the install in B, before the prebuild, record: `node -p "require('./node_modules/react-native-worklets/package.json').version"`
(expect 0.13.3) and, after `pod install`, `grep -n "RNWorklets (" ios/Podfile.lock` (expect 0.13.3). If the two
differ, stop: the JavaScript and native halves must match, and a Release build does not check
(`ops/audits/2026-12-24-craft-review/native-verify-motion.md`, check 9).

## 3. Files to add or change

### 3.1 `expo/metro.config.js` (both worktrees get the probe rule; only B changes the engine rule)

Replace the block from `const upstream = ...` to the end of the resolver with:

```js
// Spike S1: the engine is chosen at bundle time. legacy (the default) keeps B-06i's rule exactly.
const ENGINE = process.env.GAS_MOTION_ENGINE === 'reanimated' ? 'reanimated' : 'legacy';
// Spike S1: which probe file the root layout imports: today | legacy | reanimated.
const PROBE = ['today', 'legacy', 'reanimated'].includes(process.env.GAS_SPIKE_BUNDLE)
  ? process.env.GAS_SPIKE_BUNDLE
  : 'today';
if (PROBE === 'reanimated' && ENGINE !== 'reanimated')
  throw new Error('spike S1: GAS_SPIKE_BUNDLE=reanimated needs GAS_MOTION_ENGINE=reanimated');
const PROBE_FILE = path.join(__dirname, 'spike', `probe.${PROBE}.tsx`);
// Spike files that exist once per engine (S3's keyboard screen): "gas-spike-engine/<name>" resolves to
// spike/<name>.<engine>.tsx, so a legacy bundle never holds a file that imports Reanimated.
const ENGINE_FILE = /^gas-spike-engine\/([a-z0-9-]+)$/;
// Corrected: @expo/ui loads react-native-worklets by its own optional require (build/State/optionalWorklets.js, in a
// try/catch at module scope), which B-06i's rule does not answer. GAS_LEGACY_STUB_EXPO_UI=1 makes the legacy rule answer
// it too, so `legacy` can be measured both ways. Off by default: the default is the plan's bundle as it would ship.
const EXPO_UI = `${path.sep}node_modules${path.sep}@expo${path.sep}ui${path.sep}`;
const STUB_EXPO_UI = process.env.GAS_LEGACY_STUB_EXPO_UI === '1';
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const engineFile = ENGINE_FILE.exec(moduleName);
  if (engineFile) return { type: 'sourceFile', filePath: path.join(__dirname, 'spike', `${engineFile[1]}.${ENGINE}.tsx`) };
  if (moduleName === 'gas-spike-probe') return { type: 'sourceFile', filePath: PROBE_FILE };
  if (ENGINE === 'legacy' && OPTIONAL.test(moduleName) && context.originModulePath.includes(GESTURE_HANDLER))
    return { type: 'sourceFile', filePath: NOT_INSTALLED };
  if (ENGINE === 'legacy' && STUB_EXPO_UI && OPTIONAL.test(moduleName) && context.originModulePath.includes(EXPO_UI))
    return { type: 'sourceFile', filePath: NOT_INSTALLED };
  return (upstream ?? context.resolveRequest)(context, moduleName, platform);
};
console.log(`metro: GAS_MOTION_ENGINE=${ENGINE} GAS_SPIKE_BUNDLE=${PROBE} GAS_LEGACY_STUB_EXPO_UI=${STUB_EXPO_UI ? 1 : 0}`);
```

In worktree A only the `today` probe is ever used, and `GAS_MOTION_ENGINE` is never set.

The whole file for worktree B is written out in `STACK-PLAN.md` section 2.3. The `ENGINE_FILE` rule also serves
`gas-spike-engine/root` (S3's K12: the keyboard provider at the root, a pass-through under `legacy`) and
`gas-spike-engine/s3kc`; their files are in `protocol-S3-keyboard.md` sections 3.4, 3.5 and 3.7.

### 3.2 `expo/types/spike.d.ts`

```ts
declare module "gas-spike-probe" {
  const Probe: () => React.ReactElement | null;
  export default Probe;
  export const probeName: "today" | "legacy" | "reanimated";
  /** What this bundle holds, as short words for the S1 screen. */
  export function facts(): Record<string, string>;
  /** A small component that is mounted and unmounted in a loop by the S1 screen (memory check). */
  export function Cycle(): React.ReactElement | null;
}
```

### 3.3 `expo/spike/probe.today.tsx`

```tsx
import React from "react";
import { View } from "react-native";

export const probeName = "today" as const;
export const facts = (): Record<string, string> => ({ probe: probeName });
export function Cycle() {
  return <View style={{ width: 80, height: 80, backgroundColor: "#cbd5e1" }} />;
}
export default function Probe() {
  return null;
}
```

### 3.4 `expo/spike/probe.legacy.tsx` (worktree B only)

```tsx
import React from "react";
import { Platform, View } from "react-native";
import { Image } from "expo-image";

export const probeName = "legacy" as const;
// Metro's inline requires would otherwise leave a package unevaluated until first use: touch each at module scope.
void Image;
let ui = "not asked (not iOS)";
if (Platform.OS === "ios") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ui = typeof (require("@expo/ui/swift-ui") as typeof import("@expo/ui/swift-ui")).Host;
}
export const facts = (): Record<string, string> => ({ probe: probeName, expoImage: typeof Image, expoUiHost: ui });
export function Cycle() {
  return <View style={{ width: 80, height: 80, backgroundColor: "#cbd5e1" }} />;
}
export default function Probe() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}>
      <Image source={require("../assets/images/icon.png")} style={{ width: 1, height: 1 }} />
    </View>
  );
}
```

### 3.5 `expo/spike/probe.reanimated.tsx` (worktree B only)

```tsx
import React from "react";
import { Platform, View } from "react-native";
import { Image } from "expo-image";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { scheduleOnRN } from "react-native-worklets";

export const probeName = "reanimated" as const;
void Image;
void KeyboardProvider;
let ui = "not asked (not iOS)";
if (Platform.OS === "ios") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  ui = typeof (require("@expo/ui/swift-ui") as typeof import("@expo/ui/swift-ui")).Host;
}
export const facts = (): Record<string, string> => ({
  probe: probeName,
  expoImage: typeof Image,
  expoUiHost: ui,
  reanimatedView: typeof Animated.View,
  keyboardProvider: typeof KeyboardProvider,
  scheduleOnRN: typeof scheduleOnRN,
});

/** A box that follows the finger on the UI thread and calls back to React on release (the shape of a swipe row). */
export function Cycle() {
  const x = useSharedValue(0);
  const [drops, setDrops] = React.useState(0);
  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    onUpdate: (e) => {
      x.value = e.translationX;
    },
    onDeactivate: () => {
      x.value = withSpring(0);
      scheduleOnRN(setDrops, drops + 1);
    },
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View testID={`s1-box-${drops}`} style={[{ width: 80, height: 80, backgroundColor: "#0f766e" }, style]} />
    </GestureDetector>
  );
}

export default function Probe() {
  const x = useSharedValue(0);
  React.useEffect(() => {
    x.value = withTiming(1, { duration: 160 });
  }, [x]);
  const style = useAnimatedStyle(() => ({ opacity: x.value * 0 }));
  return (
    <View pointerEvents="none" style={{ position: "absolute", width: 1, height: 1 }}>
      <Animated.View style={[{ width: 1, height: 1 }, style]} />
      <Image source={require("../assets/images/icon.png")} style={{ width: 1, height: 1 }} />
    </View>
  );
}
```

The probe mounts one animated view so Reanimated's native side starts, and only imports keyboard-controller (its
provider is S3's subject; `preload` would add the keyboard's own start-up to this number). If the lead wants the
worst case, a fourth run mounts `<KeyboardProvider>` around the animated view; record it as a separate row.

`translationX` is in the hook API's pan event type (`expo/node_modules/react-native-gesture-handler/src/v3/hooks/gestures/pan/PanTypes.ts:156`).
Run `npx tsc --noEmit -p .` on worktree B once (through the queue) before the first export; a type error in a spike
file is fixed to the name the installed type gives, and recorded.
`scheduleOnRN(fn, ...args)` is the signature in `expo/node_modules/react-native-worklets/src/threads.native.ts:229`.

### 3.6 One edit in `expo/app/_layout.tsx`

With the imports: `import Probe from "gas-spike-probe";`. Inside `Layout`'s return, directly after `<AppLockCover />`:
`<Probe />`.

### 3.7 `expo/app/spike/s1.tsx` (route, `gas-anesthesia://spike/s1`, and `gas-anesthesia://spike/s1?cycles=30`)

```tsx
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Cycle, facts } from "gas-spike-probe";

export default function SpikeS1() {
  const { cycles } = useLocalSearchParams<{ cycles?: string }>();
  const wanted = Math.max(0, Math.min(200, Number(cycles ?? "0") || 0));
  const [done, setDone] = React.useState(0);
  const [shown, setShown] = React.useState(true);
  // Mount and unmount the gesture box `wanted` times, 300 ms a half-cycle, then leave it mounted.
  React.useEffect(() => {
    if (done >= wanted) return;
    const timer = setTimeout(() => {
      setShown((s) => {
        if (!s) setDone((d) => d + 1);
        return !s;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [done, shown, wanted]);
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>S1 engine probe</Text>
        <Text testID="s1-facts" selectable style={{ fontFamily: "Menlo", fontSize: 12 }}>
          {JSON.stringify({ ...facts(), label: process.env.EXPO_PUBLIC_SPIKE_BUNDLE ?? "unset" }, null, 1)}
        </Text>
        <Text testID="s1-cycles">{`cycles ${done} of ${wanted}`}</Text>
        <View style={{ height: 80 }}>{shown ? <Cycle /> : null}</View>
      </View>
    </ScrollView>
  );
}
```

This screen imports nothing but the probe, so it adds no package to a `today` or `legacy` bundle. Keep it that way: a
`require("react-native-reanimated")` anywhere in app code puts the package in the bundle whatever the engine is,
because the Metro rule only answers requests that come from inside gesture-handler (`expo/metro.config.js:17`). Step
4.1.3 catches a slip.

### 3.8 `scratch` script: bytes by package (kept outside the repository's folders)

Save as `<your scratch>/by-package.js`:

```js
// node by-package.js <file.map> : source bytes per package in a source map made by `expo export --source-maps`.
const fs = require("fs");
const map = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const maps = map.sections ? map.sections.map((s) => s.map) : [map];
const totals = {};
for (const m of maps) {
  (m.sources || []).forEach((src, i) => {
    const at = src.lastIndexOf("node_modules/");
    let name = "(app)";
    if (at >= 0) {
      const parts = src.slice(at + "node_modules/".length).split("/");
      name = parts[0].startsWith("@") ? `${parts[0]}/${parts[1]}` : parts[0];
    }
    const body = m.sourcesContent && m.sourcesContent[i];
    totals[name] = (totals[name] || 0) + (body ? Buffer.byteLength(body) : 0);
  });
}
const wanted = ["react-native-reanimated", "react-native-worklets", "react-native-keyboard-controller", "expo-image", "@expo/ui", "react-native-gesture-handler"];
for (const name of wanted) console.log(`${name}\t${totals[name] || 0}`);
console.log(`(all)\t${Object.values(totals).reduce((a, b) => a + b, 0)}`);
```

If the map carries no `sourcesContent`, the script prints zeros: then count with
`grep -c "node_modules/react-native-reanimated/" <file.map>` (number of source entries) and say so.

## 4. Steps

`R` is the repository root, `W` the worktree, `OUT` an absolute folder under the session's scratch. Every export goes
through the queue: `zsh $R/scratch/ultracode/heavy.sh '<command>'` (rules block 28). `--clear` on every export: the
resolver reads the variables at start, and a cache made under another value is the known way to get a wrong graph.

### 4.1 Bytes and web first content (no simulator)

For each row of this table, in the named worktree's `expo/` folder:

| Label | Worktree | Variables |
|---|---|---|
| `head` | A | none. Make this export from the untouched checkout, **before** adding any spike file |
| `today` | B | `GAS_MOTION_ENGINE=legacy GAS_SPIKE_BUNDLE=today EXPO_PUBLIC_SPIKE_BUNDLE=today` |
| `legacy` | B | `GAS_MOTION_ENGINE=legacy GAS_SPIKE_BUNDLE=legacy EXPO_PUBLIC_SPIKE_BUNDLE=legacy` |
| `reanimated` | B | `GAS_MOTION_ENGINE=reanimated GAS_SPIKE_BUNDLE=reanimated EXPO_PUBLIC_SPIKE_BUNDLE=reanimated` |

1. iOS: `<variables> npx expo export --platform ios --output-dir $OUT/<label>-ios --source-maps --clear`
   Then `find $OUT/<label>-ios -name '*.hbc' -exec stat -f '%z %N' {} +` : the bytecode bytes. (If no `.hbc` is
   listed, list the folder and record the bundle file's name and size; do not guess.)
2. `node <scratch>/by-package.js "$(find $OUT/<label>-ios -name '*.map' | head -1)"` : source bytes per package.
3. Engine assertion, by text: `find $OUT/<label>-ios -name '*.map' -exec grep -c "react-native-reanimated/src" {} +`.
   Expect 0 for `head`, `today`, `legacy`; more than 0 for `reanimated`. A non-zero count in a legacy bundle means a
   spike file pulled the package in (see the note under 3.7): fix and export again.
   **Corrected: a second assertion, per label:** `find $OUT/<label>-ios -name '*.map' -exec grep -c "react-native-worklets/src" {} +`.
   Expect 0 for `head` and `today`. For `legacy` the count is expected to be **above 0**: `@expo/ui@58.2.1`
   `build/swift-ui/index.js:42-43` re-exports `useNativeState`, `useWorkletCallback` and `withAnimation`, which load
   `build/State/optionalWorklets.js`, and that file requires `react-native-worklets` (read in the tarball by the
   checker). Report the count; it is a finding for C3.1, not a slip. Then export `legacy` a second time as
   `legacy-stub` with `GAS_LEGACY_STUB_EXPO_UI=1` added to the variables (expect 0 for both greps) and give both rows:
   C3.1 has to choose whether the legacy rule answers `@expo/ui` too (then `withAnimation` and
   `ObservableState.onChange` throw their "needs worklets" error, by the same files). A `today` count above 0 means
   another spike's file is in the tree: see the tree rule at the top.
4. Web: `<variables> npx expo export --platform web --output-dir $OUT/<label>-web --clear`
   Then `find $OUT/<label>-web/_expo/static/js/web -name '*.js' -exec stat -f '%z' {} + | awk '{s+=$1} END {print s}'`
   : web JavaScript bytes.
5. Web first content, the B-06i way (alternating runs, so drift hits every bundle alike). From `R`, five rounds; in
   each round one run per label, in the order head, today, legacy, reanimated:
   `NODE_PATH=$R/expo/node_modules node scripts/perf-check.js $OUT/<label>-web --cases 0 --throttle 4 --port 0 --json $OUT/perf-<label>-<round>.json`
   (Corrected: without `NODE_PATH` the script throws `Cannot find module 'playwright'`; `scripts/gate.sh:32` sets the
   same variable.)
   Read Today's "first content ms" and "JS heap MB" from each JSON; report the median of five and the smallest and
   largest per label. (`scripts/perf-check.js:6,32,111,129`: Chromium, 393x852, CPU throttled through CDP.)
   One browser run at a time (rules block 27).

### 4.2 Simulator cold start and memory (worktree B, after the one prebuild and the one Release build)

The bundle is chosen by `expo/ios/.xcode.env.local`, which the Xcode bundle step sources
(`project.pbxproj:225`). The file already exists after a prebuild: **append**, do not overwrite.

For each of `today`, `legacy`, `reanimated`:

1. Set the last lines of `expo/ios/.xcode.env.local` to
   `export GAS_MOTION_ENGINE=<legacy|reanimated>`, `export GAS_SPIKE_BUNDLE=<label>`,
   `export EXPO_PUBLIC_SPIKE_BUNDLE=<label>`, and keep two more above them for every label (added by the integrator):
   `export APP_VARIANT=development` (whether the Xcode phases need it for the embedded config to match the prebuild
   was not checked; setting it costs nothing) and `export EXPO_PUBLIC_ACGME_MOCK_ORIGIN=http://127.0.0.1:8137` (an
   embedded bundle made without it would point at the real host; rules block 3). The file holds only
   `export NODE_BINARY=...` after a prebuild (read in today's `expo/ios/.xcode.env.local`).
2. Build Release for the simulator, reusing one derived-data folder so native code is compiled once and later runs
   only re-run the bundle step:
   `xcodebuild -workspace expo/ios/<Name>.xcworkspace -scheme <Name> -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath $OUT/dd build`
   (through the queue). The first of the three is a full Release compile; the next two are incremental (the bundle
   step always passes `--reset-cache`, `react-native/scripts/react-native-xcode.sh:187`). **Corrected:** this Release
   compile is separate from the Debug dev client the other spikes use (`STACK-PLAN.md` section 5): one prebuild, two
   configurations. A Release configuration does not link the dev launcher or dev menu (`"debugOnly": true` in their
   `expo-module.config.json`), so the launch goes straight to Today. If
   the lead counts those as extra builds, the alternative is `npx expo export:embed --platform ios --dev false --bytecode --reset-cache --entry-file <entry> --bundle-output <app>/main.jsbundle --assets-dest <app>`
   on a copy of the `.app` (read from `--help` only, not tried).
3. Copy the `.app` aside: `cp -Rc $OUT/dd/Build/Products/Release-iphonesimulator/<Name>.app $OUT/app-<label>.app`,
   and record `stat -f '%z' $OUT/app-<label>.app/main.jsbundle` (it should be within a few bytes of step 4.1's
   bytecode size for the same label; say if not).
4. On Gas SE and on iPhone 17 Pro, **one device at a time and with no heavy job running on the Mac** (a simulator app
   is a Mac process; a second simulator launching or an export in the queue moves the numbers), run `protocol-S12.md`
   section 4, steps 1 to 6, with this `.app` (one set of ten cold launches; S12 itself runs the second set on one
   bundle). Installing it replaces the Debug dev client on that device (same bundle ID); reinstall the Debug `.app`
   after. Before step 3 of that protocol, open
   `gas-anesthesia://spike/s1` once and confirm `probe` reads the label.
5. Memory under use (upstream issues 11145 and 10924, on this exact pair of versions). After the ten launches, on
   iPhone 17 Pro only: cold launch, wait 10 s, read `footprint -p <pid> | tail -3`. Then
   `xcrun simctl openurl <udid> "gas-anesthesia://spike/s1?cycles=30"`: the screen mounts and unmounts the probe's
   `Cycle` box 30 times (under `reanimated` a pan gesture whose release calls back to React through `scheduleOnRN`,
   the case issue 11145 describes; under the other two a plain view). When the screen reads "cycles 30 of 30", wait
   10 s and read the footprint again. Record both and the difference, per label.
6. Depth check (upstream issue 11499), `reanimated` only: open five screens deep by deep links
   (`today`, `library`, a drug page, a setup page, `spike/s1`), go back to Today, and watch for a hang of more than
   1 s on any step. Record yes or no with the step.
7. On iPhone 18 Pro Max (iOS 27.2): step 4 once for `today` and `reanimated`.
8. **iOS 18: open until the owner installs the runtime.** Then step 4 once for `today` and `reanimated` on "Gas 18".

Delete `$OUT/dd` and the three `.app` copies when the numbers are written down (disk, rules block 30).

## 5. What to report

One table, a row per label:

| Label | iOS bytecode bytes | Reanimated + Worklets source bytes | Web JS bytes | Web first content ms (median of 5, min, max) | Web heap MB | SE: launch ms median (10) | SE: footprint MB at 5 s | Pro: launch ms median | Pro: footprint MB at 5 s | Pro: footprint growth after 30 mount cycles |
|---|---|---|---|---|---|---|---|---|---|---|

And beside it: the Worklets version in `node_modules` and in `Podfile.lock`; B-06i's numbers for comparison
(9,725,981 against 8,651,694 bytes iOS; 6,104,245 against 5,384,634 bytes web; 1,561 against 1,473 ms;
`ops/audits/2026-12-24-craft-review/cross-motion.md` section 7.1, which quotes the ledger row); whether the six test
files were green at HEAD.

## 6. Go / no-go

From the plan's §3.4 (the go rule is for the owner's phone; the spike applies the same limits to what it can measure
and says which are simulator numbers):

| Measure | Limit (reanimated minus legacy) | Where measured |
|---|---|---|
| iOS bytecode | within +1.2 MB. **Corrected:** the plan (§3.4) gives no byte count. Decimal is 1,200,000 bytes, binary 1,258,291. Default until the lead says otherwise: the stricter 1,200,000; report the difference in bytes so either reading can be applied | export, exact |
| Launch | within +100 ms | simulator medians: indicative; the phone decides |
| Memory | within +25 MB | simulator footprint: indicative; the phone decides |
| Gate green on both exports | not run in this spike | C3.1 |

- **Go for C3.1 as planned:** bytecode within the limit, and both simulator numbers within their limits on Gas SE and
  iPhone 17 Pro, and no hang in step 6, and the engine assertion right for all four exports.
- **No-go (C3.1 is rewritten before any builder starts):** bytecode over the limit; or a simulator number over twice
  its limit (+200 ms or +50 MB), which a phone is unlikely to reverse; or `reanimated` crashes or blanks at launch.
- **Between** (over a limit but under twice it): C3.1 keeps the switch and `legacy` as the code default, as the plan
  already says; the row records the number and that the phone decides.
- **Worklets pin:** confirmed at 0.13.3 if the candidate launches with it under `reanimated` on all three devices
  with no error in the first 60 s. If it does not, say what failed; do not fall back to 0.13.0 silently.
- Footprint growth after the 30 mount cycles more than 10 MB larger under `reanimated` than under `legacy` (this
  protocol's proposal; the plan gives no number): not a no-go, a finding for C3.1's brief (the kit must not capture
  component state in callbacks handed to `scheduleOnRN`).

## 7. What a simulator cannot show (phone checks, never marked done here)

- The go rule itself: ten launches per engine as updates of one commit on Build A, on the owner's phone.
- Start-up and memory on real hardware; thermal state; Low Power Mode.
- Whether the EAS-built binary links the same pods as the local prebuild.
- Any judgement of how a gesture or spring feels.
