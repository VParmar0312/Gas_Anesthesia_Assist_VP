# Spike S12: the launch readout

> **Integrator's notes, 24 Dec (`check-motion.md`; nothing in this file was found wrong).** The one module for the
> candidate build is the merged one in `prep/merged/gas-system/` (S9's config, podspec and class, with this file's two
> functions and S8's three): do not build sections 3.1 to 3.3 as they stand beside S9's. The two helper functions
> typecheck against `iPhoneSimulator27.2.sdk` with `info.kp_proc.p_starttime` and with `p_un.__p_starttime`, also in
> Swift 6 mode (checker, `xcrun swiftc -typecheck`); the module class and the pod were not built. Launch sets are run
> on one simulator at a time with no heavy job on the Mac. The Release bundle must come from a tree with no other
> spike's JavaScript (`protocol-S1.md`, top).

Throwaway worktree **B** (the candidate build). Never merged. Synthetic data only. Decides craft unit C3.1 and whether
`gas-system` gets a launch-readout part in C1.0.

Code below was checked against: installed `expo/node_modules/react-native` 0.88.2
(`src/private/webapis/performance/Performance.js:98-135`, `ReactNativeStartupTiming.js`,
`ReactCommon/react/runtime/ReactInstance.cpp:300`), installed `expo-modules-core` 58.2.3
(`build/requireNativeModule.d.ts:18`), installed `expo-keep-awake/ios/KeepAwakeModule.swift` (the Swift module form) and
`expo-keep-awake/expo-module.config.json`, installed `expo-modules-autolinking/build/commands/autolinkingOptions.js:201`
(local modules are found in `./modules`). The Swift was written from Darwin's `sysctl` and `task_info` interfaces and
has **not been compiled**: the first build is its test.

## 1. Question

Can Gas read, on the device and without sending anything, (a) the time from process start to Today's first layout and
(b) memory at Today, precisely enough to apply the go rule of the plan's §3.4 (launch within +100 ms, memory within
+25 MB, measured as two bundles on one binary)? And does that need Swift, or do React Native's and Expo's JavaScript
APIs suffice?

What was read before measuring (so the spike confirms or refutes it):

- `performance.rnStartupTiming.startTime` is set from the marker `APP_STARTUP_START`, which iOS logs when the React
  instance loads its script (`ReactInstance.cpp:300`), not when the process starts. It misses dyld, static
  initialisers and `AppDelegate` time.
- `performance.memory.usedJSHeapSize` is the Hermes heap of the main JavaScript runtime (`Performance.js:98-118`). It
  cannot see the Worklets UI runtime or native allocations, which are what Reanimated adds.
- No installed Expo package exposes process start or the process footprint (`rg -l "p_starttime|KERN_PROC_PID|phys_footprint|task_vm_info"`
  over `expo*/ios` and `expo-modules-core/ios`: no file).

## 2. What the one candidate build must already contain

- The local module `expo/modules/gas-system/` with the two functions below. Nothing else: no Info.plist key, no
  entitlement, no plugin option.
- Not read: whether reading the process start time with `sysctl` needs an entry in the privacy manifest. Check Apple's
  required-reason API list before C1.0 keeps this function.

## 3. Files to add

### 3.1 `expo/modules/gas-system/expo-module.config.json`

```json
{
  "platforms": ["apple"],
  "apple": {
    "modules": ["GasSystemModule"]
  }
}
```

### 3.2 `expo/modules/gas-system/ios/GasSystem.podspec`

```ruby
Pod::Spec.new do |s|
  s.name           = 'GasSystem'
  s.version        = '0.0.1'
  s.summary        = 'Gas local system module (spike)'
  s.description    = 'Launch readout for the C0b spikes. Not shipped.'
  s.license        = 'UNLICENSED'
  s.author         = 'Gas'
  s.homepage       = 'https://example.invalid'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://example.invalid/none.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
```

(Shape copied from `expo/node_modules/expo-haptics/ios/ExpoHaptics.podspec`; the package.json lookups replaced by
literals. Other families add their Swift files to the same `ios/` folder; this podspec's glob picks them up.)

### 3.3 `expo/modules/gas-system/ios/GasSystemModule.swift`

`protocol-S9.md` (this folder) defines the same module for the candidate build: same folder, same class
`GasSystemModule`, same `Name("GasSystem")`, its own `expo-module.config.json` and podspec (its sections 3.1 and 3.2).
Where both spikes are built, **use S9's config, podspec and class, and add to its `definition()` only the two `Function`
blocks below, with the two helper functions at file scope**: there must be one module class. Sections 3.1 and 3.2 here
are for building S12 alone.

```swift
import ExpoModulesCore
import Darwin

public final class GasSystemModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GasSystem")

    // Wall-clock time the kernel recorded for this process, in milliseconds since 1970. -1 when it cannot be read.
    Function("processStartMs") { () -> Double in
      return gasProcessStartMs()
    }

    // The process's physical footprint in bytes (what iOS counts against the app's memory limit). -1 on failure.
    Function("memoryFootprintBytes") { () -> Double in
      return gasMemoryFootprintBytes()
    }
  }
}

private func gasProcessStartMs() -> Double {
  var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, getpid()]
  var info = kinfo_proc()
  var size = MemoryLayout<kinfo_proc>.stride
  let result = sysctl(&mib, UInt32(mib.count), &info, &size, nil, 0)
  if result != 0 || size == 0 {
    return -1
  }
  let start = info.kp_proc.p_starttime
  return Double(start.tv_sec) * 1000.0 + Double(start.tv_usec) / 1000.0
}

private func gasMemoryFootprintBytes() -> Double {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
  let result = withUnsafeMutablePointer(to: &info) { pointer in
    pointer.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { rebound in
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), rebound, &count)
    }
  }
  if result != KERN_SUCCESS {
    return -1
  }
  return Double(info.phys_footprint)
}
```

If `info.kp_proc.p_starttime` does not compile, the field is reached as `info.kp_proc.p_un.__p_starttime` on some SDKs;
try that spelling and record which one the SDK took.

### 3.4 `expo/spike/launch.ts` (not a route)

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

type GasSystem = { processStartMs(): number; memoryFootprintBytes(): number };
type Startup = {
  startTime?: number | null;
  initializeRuntimeStart?: number | null;
  executeJavaScriptBundleEntryPointStart?: number | null;
  endTime?: number | null;
};
type Perf = {
  now(): number;
  rnStartupTiming?: Startup;
  memory?: { usedJSHeapSize?: number | null; totalJSHeapSize?: number | null };
};

export type Launch = {
  at: string;
  bundle: string;
  /** Swift: process start to Today's first layout, ms. null without the module. */
  processToLayoutMs: number | null;
  /** React Native only: React instance start to Today's first layout, ms. */
  reactToLayoutMs: number | null;
  /** React Native only: bundle entry to Today's first layout, ms. */
  bundleToLayoutMs: number | null;
  /** performance.now() at first layout (its origin is recorded, not assumed). */
  perfNowMs: number;
  /** One frame later, same three clocks, to see how far layout is from the first frame. */
  frameAfterMs: number | null;
  footprintMB5s: number | null;
  footprintMB60s: number | null;
  jsHeapMB5s: number | null;
  jsHeapMB60s: number | null;
};

const KEY = "spike:s12:launches";
const native = Platform.OS === "ios" ? requireOptionalNativeModule<GasSystem>("GasSystem") : null;
const perf = globalThis.performance as unknown as Perf;
const mb = (bytes: number | null | undefined) =>
  typeof bytes === "number" && bytes >= 0 ? Math.round((bytes / 1048576) * 10) / 10 : null;
let marked = false;

/** Called once from Today's first layout effect. Later calls do nothing. */
export function markTodayFirstLayout(): void {
  if (marked) return;
  marked = true;
  const perfNow = perf.now();
  const wallNow = Date.now();
  const startup = perf.rnStartupTiming ?? {};
  const processStart = native ? native.processStartMs() : -1;
  const launch: Launch = {
    at: new Date(wallNow).toISOString(),
    bundle: process.env.EXPO_PUBLIC_SPIKE_BUNDLE ?? "unset",
    processToLayoutMs: processStart > 0 ? Math.round(wallNow - processStart) : null,
    reactToLayoutMs: typeof startup.startTime === "number" ? Math.round(perfNow - startup.startTime) : null,
    bundleToLayoutMs:
      typeof startup.executeJavaScriptBundleEntryPointStart === "number"
        ? Math.round(perfNow - startup.executeJavaScriptBundleEntryPointStart)
        : null,
    perfNowMs: Math.round(perfNow),
    frameAfterMs: null,
    footprintMB5s: null,
    footprintMB60s: null,
    jsHeapMB5s: null,
    jsHeapMB60s: null,
  };
  requestAnimationFrame(() => {
    launch.frameAfterMs = Math.round(perf.now() - perfNow);
  });
  const sample = (which: "5s" | "60s") => {
    const footprint = native ? mb(native.memoryFootprintBytes()) : null;
    const heap = mb(perf.memory?.usedJSHeapSize);
    if (which === "5s") {
      launch.footprintMB5s = footprint;
      launch.jsHeapMB5s = heap;
    } else {
      launch.footprintMB60s = footprint;
      launch.jsHeapMB60s = heap;
    }
    void save(launch);
  };
  setTimeout(() => sample("5s"), 5000);
  setTimeout(() => sample("60s"), 60000);
}

async function save(launch: Launch): Promise<void> {
  const all = await readLaunches();
  const rest = all.filter((l) => l.at !== launch.at);
  await AsyncStorage.setItem(KEY, JSON.stringify([launch, ...rest].slice(0, 40)));
}

export async function readLaunches(): Promise<Launch[]> {
  try {
    const text = await AsyncStorage.getItem(KEY);
    return text ? (JSON.parse(text) as Launch[]) : [];
  } catch {
    return [];
  }
}

export async function clearLaunches(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

export function median(values: (number | null)[]): number | null {
  const sorted = values.filter((v): v is number => typeof v === "number").sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
}

export const hasNative = native !== null;
```

`EXPO_PUBLIC_SPIKE_BUNDLE` is only a label typed at export time (S1 sets it); it is inlined by Babel, so it is passed
on the same command line as `--clear`.

### 3.5 One edit in `expo/app/(tabs)/today/index.tsx`

At the top, with the other imports:

```ts
import { markTodayFirstLayout } from "../../../spike/launch";
```

As the first statement inside `export default function Home() {` (line 633 at HEAD 88ffa40e):

```ts
  React.useLayoutEffect(() => {
    markTodayFirstLayout();
  }, []);
```

"First layout" here means Home's first layout effect: React has committed the screen and Yoga has laid it out; the
frame is drawn one frame later (`frameAfterMs` records that gap). If a pinned test in `expo/tests/today-screen.test.ts`
reads this file's text and fails, leave the test alone: this is a throwaway worktree and the gate is not run on it.

### 3.6 `expo/app/spike/s12.tsx` (route, `gas-anesthesia://spike/s12`)

```tsx
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { clearLaunches, hasNative, median, readLaunches, type Launch } from "../../spike/launch";

const row = (l: Launch) =>
  [
    l.at.slice(11, 19),
    l.bundle,
    `proc ${l.processToLayoutMs ?? "-"}`,
    `react ${l.reactToLayoutMs ?? "-"}`,
    `bundle ${l.bundleToLayoutMs ?? "-"}`,
    `+frame ${l.frameAfterMs ?? "-"}`,
    `fp5 ${l.footprintMB5s ?? "-"}`,
    `fp60 ${l.footprintMB60s ?? "-"}`,
    `heap5 ${l.jsHeapMB5s ?? "-"}`,
    `heap60 ${l.jsHeapMB60s ?? "-"}`,
  ].join(" | ");

export default function SpikeS12() {
  const [launches, setLaunches] = React.useState<Launch[]>([]);
  const load = React.useCallback(() => {
    void readLaunches().then(setLaunches);
  }, []);
  React.useEffect(load, [load]);
  const last = launches.slice(0, 10);
  const summary = {
    native: hasNative,
    n: last.length,
    processToLayoutMs: median(last.map((l) => l.processToLayoutMs)),
    reactToLayoutMs: median(last.map((l) => l.reactToLayoutMs)),
    bundleToLayoutMs: median(last.map((l) => l.bundleToLayoutMs)),
    gapMs: median(
      last.map((l) =>
        l.processToLayoutMs !== null && l.reactToLayoutMs !== null ? l.processToLayoutMs - l.reactToLayoutMs : null,
      ),
    ),
    gapRangeMs: (() => {
      const gaps = last
        .map((l) =>
          l.processToLayoutMs !== null && l.reactToLayoutMs !== null ? l.processToLayoutMs - l.reactToLayoutMs : null,
        )
        .filter((g): g is number => g !== null);
      return gaps.length ? Math.max(...gaps) - Math.min(...gaps) : null;
    })(),
    footprintMB5s: median(last.map((l) => l.footprintMB5s)),
    footprintMB60s: median(last.map((l) => l.footprintMB60s)),
    jsHeapMB5s: median(last.map((l) => l.jsHeapMB5s)),
    jsHeapMB60s: median(last.map((l) => l.jsHeapMB60s)),
  };
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={{ padding: 16, gap: 12 }}>
        <Text style={{ fontSize: 20, fontWeight: "700" }}>S12 launch readout</Text>
        <Text testID="s12-summary" selectable style={{ fontFamily: "Menlo", fontSize: 12 }}>
          {JSON.stringify(summary, null, 1)}
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Pressable testID="s12-reload" accessibilityRole="button" onPress={load} style={{ padding: 12, backgroundColor: "#e5e7eb" }}>
            <Text>Read again</Text>
          </Pressable>
          <Pressable
            testID="s12-clear"
            accessibilityRole="button"
            onPress={() => void clearLaunches().then(load)}
            style={{ padding: 12, backgroundColor: "#e5e7eb" }}
          >
            <Text>Clear</Text>
          </Pressable>
        </View>
        {last.map((l) => (
          <Text key={l.at} selectable style={{ fontFamily: "Menlo", fontSize: 10 }}>
            {row(l)}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}
```

Plain colours on purpose: the route is throwaway and is not judged for design.

## 4. Steps

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667), "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). `APP` is the bundle id of the candidate build (the development variant is
`app.rork.anesthassist-medical-suite.dev`, `scripts/native-check.sh:11`); `NAME` is the process name shown by
`xcrun simctl spawn <udid> launchctl list | grep UIKitApplication`.

The build must be the **Release** configuration with an embedded bundle (a dev client loading from Metro measures
Metro). S1 makes that build; S12 runs on it.

1. Install the Release `.app` on the device: `xcrun simctl install <udid> <path to .app>`.
2. First launch, then leave it 70 s so the 60 s sample is stored:
   `xcrun simctl launch <udid> $APP`. The first launch after an install is not a normal cold start; it is not counted.
3. Open `gas-anesthesia://spike/s12` (`xcrun simctl openurl <udid> "gas-anesthesia://spike/s12"`), tap **Clear**.
4. Ten cold launches. For each: `xcrun simctl terminate <udid> $APP; sleep 2; xcrun simctl launch <udid> $APP; sleep 70`.
   Keep the pid that `simctl launch` prints.
5. During launches 1, 5 and 10, between 5 s and 10 s after launch, read the footprint from outside as a cross-check:
   `footprint -p <pid> | tail -3` (the tool is at `/usr/bin/footprint`; a simulator app is a process of the Mac). If
   `footprint` refuses the process, use `vmmap --summary <pid> | grep -i "physical footprint"`.
6. Open `gas-anesthesia://spike/s12`. Read the summary with the simulator inspect tool (the element with
   `testID` `s12-summary`), and take one screenshot: `xcrun simctl io <udid> screenshot <out>/s12_<device>.png`.
7. Repeat steps 3 to 6 once more on the same install (a second set of ten), to see how far two medians of the same
   bundle differ.
8. Run the whole of 1 to 7 on Gas SE and iPhone 17 Pro. On iPhone 18 Pro Max run steps 1 to 6 once.
9. **iOS 18: open until the owner installs the runtime.** Then steps 1 to 6 once on "Gas 18".
10. Launch with the app lock in each state the build offers (lock on, the default; lock off in Preferences) once each
    and confirm the readout is written in both: Today is not a private route (`expo/content/appLock.ts:55-78`), so
    the layout effect should run under the unlock prompt too. If it does not, say so: the phone readout would then
    measure time to unlock.

## 5. What to record

Per device and set: the JSON summary; the ten rows; the three outside footprint readings beside the in-app
`footprintMB5s` of the same launch.

| Number | Meaning |
|---|---|
| `processToLayoutMs` median and range | the readout the plan describes |
| `gapMs`, `gapRangeMs` | process start to React instance start: what a JavaScript-only readout cannot see |
| difference of the two sets' medians (launch, footprint) | repeatability of the readout on one bundle |
| in-app footprint minus outside footprint | whether Swift's number is the one the system reports |
| `footprintMB60s - footprintMB5s` | idle growth (upstream issue 10924 on Worklets 0.13.0) |

## 6. Go / no-go

The plan gives no number for S12 itself; it gives the rule the readout must serve (§3.4: launch within +100 ms, memory
within +25 MB). The thresholds below are this protocol's proposal, sized at about a third of those limits. The lead may
change them before the run, not after.

**The readout is usable (go) when all hold on Gas SE and iPhone 17 Pro:**

1. Every one of the 20 launches has a `processToLayoutMs` and a `footprintMB5s` (no null, no -1).
2. The two sets' medians of `processToLayoutMs` differ by 30 ms or less.
3. The two sets' medians of `footprintMB5s` differ by 8 MB or less.
4. The in-app footprint is within 5 MB of the outside reading on each of the three checked launches.

**Swift is needed (the `gas-system` launch part goes into C1.0) when either holds:**

- `gapRangeMs` over the ten launches is more than 20 ms on either device (the part JavaScript cannot see is not
  constant, so a JavaScript-only launch number would hide real differences); or
- between S1's `legacy` and `reanimated` bundles, the footprint difference and the JavaScript-heap difference disagree
  by more than 5 MB (the heap misses memory the engine adds). This needs S1's two bundles; S12 alone cannot settle it.

**JavaScript APIs suffice** only if neither holds; then C3.1 uses `reactToLayoutMs` and `performance.memory`, and
`gas-system` gets no launch part.

**No-go (rewrite C3.1's readout before any builder starts)** if rule 1 fails after the Swift spelling fix, or rules 2
to 4 fail on both devices: say which, with the rows.

## 7. What a simulator cannot show (phone checks, never marked done here)

- The real launch time and footprint: a simulator app runs on the Mac's processor and allocator.
- Launch after a reboot, under memory pressure, or in Low Power Mode.
- The go rule itself (ten launches per engine as updates of one commit on Build A).
