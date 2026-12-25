# Spike S7: `expo-widgets` (widget extension, App Group, Live Activity, redaction)

> **Integrator's corrections, 24 Dec (`check-widgets.md`).** (1) `npx expo install expo-widgets@58.0.35` does not pin
> exactly: the version goes straight to npm, which saves `^58.0.35` here (`save-prefix=^`, no `expo/.npmrc`). Use
> `-- --save-exact`, as `STACK-PLAN.md` section 1 does. (2) Issue 54914: this tree is not the reported layout (two
> copies of metro-config 0.88.1) but holds the cause the issue names, so the registry script is **likely** to fail,
> not merely possible; PR 54915 is +6 −1 lines. (3) The Titles rule named the banner, but nothing forced redaction
> there: `GasSpikeActivity` now has `forceRedact`. (4) Step 12 loads the whole candidate JavaScript on the HEAD binary,
> so a control run without the spike files comes first. (5) `npx expo install --check` is run with `CI=1`. (6) The
> protocol's `npm run sim:metro` takes port 8081 and starts a mock server on 8137; with two worktrees use the explicit
> commands of `STACK-PLAN.md` section 5.4.

Written 24 Dec 2026 by a read-only prep agent. Nothing here was built or run. Code was checked against the package
source on the `sdk-58` branch of github.com/expo/expo, whose `packages/expo-widgets/package.json` says 58.0.35 and
`packages/expo-ui/package.json` says 58.2.1 (read with `gh api repos/expo/expo/contents/...?ref=sdk-58`). The package
tarball was not downloaded, and neither package is in `expo/node_modules` today. Source references below are
`<package path>:<line>` on that branch.

Decides: C11.0 to C11.2. Plan rule: "no-go on redaction means titles are not built in 2.0".

`$WT` is the throwaway worktree B (never merged). The app is `$WT/expo`. All data is synthetic.

## 1. Questions

1. Does the plugin add the extension target and the App Group, and does the simulator build finish?
2. How long does the extension's own Metro export take (two scripts in one Xcode phase)?
3. What do the web export and its transform numbers look like straight after install, before any feature code?
4. Does the optional-module guard keep new JavaScript alive on a binary without the module?
5. Does a Live Activity start, update and end (iOS 26.2 here; iOS 18: open until the owner installs the runtime)?
6. Can a text in a layout be marked privacy-sensitive, and is it redacted in the locked Today view and in StandBy?

## 2. What the one candidate build must already contain

- Packages: `expo-widgets@58.0.35` (exact). It brings `@expo/ui ~58.2.1` (Build A installs `@expo/ui` itself).
- `expo/app.json`, in `plugins` (names, families and `initialLayout` are native config, fixed for the binary):

```json
[
  "expo-widgets",
  {
    "enablePushNotifications": false,
    "frequentUpdates": false,
    "widgets": [
      {
        "name": "GasSpikeWidget",
        "displayName": "Gas spike",
        "description": "Spike S7. Synthetic counts.",
        "ios": {
          "supportedFamilies": [
            "systemSmall",
            "systemMedium",
            "accessoryCircular",
            "accessoryRectangular",
            "accessoryInline"
          ],
          "initialLayout": "widgets/GasSpikeWidget.tsx"
        }
      },
      {
        "name": "GasSpikePlain",
        "displayName": "Gas spike (no first layout)",
        "description": "Spike S7. Shows the tile before Gas has run.",
        "ios": { "supportedFamilies": ["systemSmall"] }
      }
    ]
  }
]
```

  Leave `bundleIdentifier` and `groupIdentifier` unset. No `widgets[]` entry for the Live Activity (the docs say it
  breaks the build). Do not add `ios.appleTeamId`.
- The three source files of section 3 under `expo/widgets/` must exist **before** the build: the Xcode phase
  "Build ExpoWidgets Bundle" imports the `initialLayout` file at build time (`scripts/build-layout-registry.mjs:73-80`).
- What the plugin writes by itself (check, do not hand-edit):
  - target `ExpoWidgetsTarget` (`plugin/src/ios/withIosWidgets.ts:35`), bundle ID `<app id>.ExpoWidgetsTarget` (`:43`),
    group `group.<app id>` (`:60`). With `APP_VARIANT=development` the app id is
    `app.rork.anesthassist-medical-suite.dev` (`expo/app.config.ts:132`), so the extension is
    `app.rork.anesthassist-medical-suite.dev.ExpoWidgetsTarget` and the group
    `group.app.rork.anesthassist-medical-suite.dev`. The App Store bundle ID is not touched.
  - app Info.plist: `NSSupportsLiveActivities` true, `NSSupportsLiveActivitiesFrequentUpdates` false,
    `ExpoWidgetsAppGroupIdentifier` (`withAppInfoPlist.ts:14-16`), `ExpoWidgets_EnablePushNotifications` false
    (`withPushNotifications.ts:17`).
  - app entitlement `com.apple.security.application-groups` (`withAppGroupEntitlements.ts:31`); the extension's own
    entitlements file and Info.plist (`withWidgetSourceFiles.ts:82-94`).
  - `extra.eas.build.experimental.ios.appExtensions` (`withEasConfig.ts:21-45`).
  - a second `target "ExpoWidgetsTarget" do` block and `expo_widgets_post_install(installer)` in the Podfile
    (`withPodsLinking.ts:18-35`).
- `gas-system` Swift: none for S7. Entitlements beyond the App Group: none. No `aps-environment`.
- Known build risk, check before `xcodebuild` (section 4 step 3): upstream issue 54914. Likely here (see the
  corrections at the top). If it bites, the candidate build needs the change of upstream PR 54915 (+6 −1 lines)
  applied by hand to
  `node_modules/expo-widgets/layout-registry.metro.config.js` in the worktree, or `initialLayout` removed.

## 3. Files to add (throwaway worktree only)

### `expo/widgets/GasSpikeWidget.tsx`

Everything the layout uses is declared inside the function: the Babel plugin keeps only the function body
(`expo/node_modules/babel-preset-expo/build/plugins/widgets-plugin.js:117-135`). Inside the extension the components
and modifiers are globals (`bundle/index.ts:128-136`, `bundle/ui-globals.ts:1-2`).

```tsx
import { Text, VStack } from "@expo/ui/swift-ui";
import {
  containerBackground,
  font,
  monospacedDigit,
  privacySensitive,
  redacted,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import { PlatformColor } from "react-native";

export type GasSpikeWidgetProps = {
  toFinish: number;
  readyToFile: number;
  /** Synthetic. Marked privacy-sensitive in the layout. */
  title: string;
  /** true puts redacted("privacy") on the root, to show the mark works without a locked phone. */
  forceRedact: boolean;
};

const GasSpikeWidget = (props: GasSpikeWidgetProps, environment: WidgetEnvironment) => {
  "widget";
  const counts = props.toFinish + " to finish, " + props.readyToFile + " to file";
  const family = environment.widgetFamily;
  const small =
    family === "accessoryCircular" || family === "accessoryRectangular" || family === "accessoryInline";
  const root = [
    containerBackground(PlatformColor("systemBackground"), "widget"),
    widgetURL("gas-anesthesia://spike/s7?from=widget"),
    ...(props.forceRedact ? [redacted("privacy")] : []),
  ];
  if (small) {
    return (
      <VStack modifiers={root}>
        <Text modifiers={[monospacedDigit()]}>{counts}</Text>
      </VStack>
    );
  }
  return (
    <VStack modifiers={root}>
      <Text modifiers={[font({ weight: "bold", size: 15 }), monospacedDigit()]}>{counts}</Text>
      <Text modifiers={[privacySensitive()]}>{props.title}</Text>
      <Text modifiers={[font({ size: 11 })]}>
        {"mode " + environment.widgetRenderingMode + ", dim " + String(environment.isLuminanceReduced)}
      </Text>
    </VStack>
  );
};

export default createWidget<GasSpikeWidgetProps>("GasSpikeWidget", GasSpikeWidget, {
  toFinish: 0,
  readyToFile: 0,
  title: "",
  forceRedact: false,
});
```

Checked: `createWidget(name, widget, initialProps?)` `src/Widgets.ts:233-242`; `WidgetEnvironment` fields
`src/Widgets.types.ts:51-104`; `privacySensitive(sensitive = true)` `expo-ui/src/swift-ui/modifiers/index.ts:643`;
`redacted(reasons)` `:614`; `monospacedDigit()` `:578`; `font` `:1465`; `widgetURL(url)` `modifiers/widgets.ts:19`;
`containerBackground(style, container)` `modifiers/containerBackground.ts:17`; the native side registers
`privacySensitive` and `redacted` (`expo-ui/ios/Modifiers/ViewModifierRegistry.swift:2017-2027`) and the widget's
`TextView` applies view modifiers (`expo-ui/ios/TextView.swift:41-42`). `PlatformColor` exists in the extension
runtime (`expo-widgets/bundle/react-native-stub.ts:1`). The docs' own example has this shape (SDK 58 docs page
`sdk/widgets`, "Creating a widget").

### `expo/widgets/GasSpikePlain.tsx`

```tsx
import { Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground } from "@expo/ui/swift-ui/modifiers";
import { createWidget } from "expo-widgets";
import { PlatformColor } from "react-native";

const GasSpikePlain = (props: { n: number }) => {
  "widget";
  return (
    <VStack modifiers={[containerBackground(PlatformColor("systemBackground"), "widget")]}>
      <Text>{"Plain " + props.n}</Text>
    </VStack>
  );
};

export default createWidget<{ n: number }>("GasSpikePlain", GasSpikePlain, { n: 0 });
```

### `expo/widgets/GasSpikeActivity.tsx`

```tsx
import { Link, Text, VStack } from "@expo/ui/swift-ui";
import { font, monospacedDigit, padding, privacySensitive, redacted } from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type GasSpikeActivityProps = {
  /** Milliseconds since 1970. Props travel as JSON, so not a Date. */
  startedAt: number;
  done: number;
  total: number;
  /** Synthetic. Marked privacy-sensitive in the layout. */
  title: string;
  /** Added by the integrator: true puts redacted("privacy") on the banner's root, as the widget does. */
  forceRedact: boolean;
};

const GasSpikeActivity = (props: GasSpikeActivityProps, environment: LiveActivityEnvironment) => {
  "widget";
  const range = { lower: new Date(props.startedAt), upper: new Date(props.startedAt + 8 * 60 * 60 * 1000) };
  const progress = props.done + " of " + props.total;
  return {
    banner: (
      <VStack modifiers={[padding({ all: 12 }), ...(props.forceRedact ? [redacted("privacy")] : [])]}>
        <Text modifiers={[font({ weight: "bold" })]}>Case in room</Text>
        <Text timerInterval={range} countsDown={false} modifiers={[monospacedDigit()]} />
        <Text modifiers={[monospacedDigit()]}>{progress}</Text>
        <Text modifiers={[privacySensitive()]}>{props.title}</Text>
        <Link label="Case done, log it" destination="gas-anesthesia://spike/s7?from=activity-link" />
        <Text modifiers={[font({ size: 11 })]}>
          {"stale " + String(environment.isStale) + ", scheme " + environment.colorScheme}
        </Text>
      </VStack>
    ),
    compactLeading: <Text>Gas</Text>,
    compactTrailing: <Text timerInterval={range} countsDown={false} modifiers={[monospacedDigit()]} />,
    minimal: <Text modifiers={[monospacedDigit()]}>{String(props.done)}</Text>,
    expandedLeading: <Text>In room</Text>,
    expandedTrailing: <Text timerInterval={range} countsDown={false} modifiers={[monospacedDigit()]} />,
    expandedBottom: (
      <VStack>
        <Text modifiers={[monospacedDigit()]}>{progress}</Text>
        <Link label="Case done, log it" destination="gas-anesthesia://spike/s7?from=island-link" />
      </VStack>
    ),
  };
};

export default createLiveActivity<GasSpikeActivityProps>("GasSpikeActivity", GasSpikeActivity);
```

Checked: `createLiveActivity(name, liveActivity)` `src/Widgets.ts:250-255`; `LiveActivityLayout` keys
`src/Widgets.types.ts:190-227`; `LiveActivityEnvironment` `:109-149`; `Text` props `timerInterval`, `countsDown`
`expo-ui/src/swift-ui/Text/index.tsx:40,48,78-90`; `Link` props `label`, `destination`
`expo-ui/src/swift-ui/Link/index.tsx:6-20`; the widget renderer has a `LinkView` case
(`expo-widgets/ios/Widgets/ViewRenderer.swift:82-83`) and none for `Toggle` (upstream issue 54058).

### `expo/features/spike/s7Types.ts`

```ts
export type S7WidgetProps = { toFinish: number; readyToFile: number; title: string; forceRedact: boolean };
export type S7ActivityProps = { startedAt: number; done: number; total: number; title: string; forceRedact: boolean };
export type S7Entry = { date: Date; props: S7WidgetProps };

export type S7Surfaces = {
  writeSnapshot(props: S7WidgetProps): void;
  writeTimeline(entries: S7Entry[]): void;
  readTimeline(): Promise<S7Entry[]>;
  bumpPlain(n: number): void;
  /** Returns how long the synchronous start() held the JavaScript thread, and the activity id. */
  startActivity(props: S7ActivityProps, url: string, staleDate?: Date): { ms: number; id: string };
  updateActivities(props: S7ActivityProps): Promise<number>;
  endActivities(): Promise<number>;
};
```

### `expo/features/spike/s7Surfaces.ts` (web and Android: nothing)

```ts
import type { S7Surfaces } from "./s7Types";

export function loadS7(): S7Surfaces | null {
  return null;
}
```

### `expo/features/spike/s7Surfaces.ios.ts` (the guard: optional lookup first, lazy `require` after)

`expo-widgets` calls `requireNativeModule("ExpoWidgets")` when it is imported (`src/ExpoWidgets.native.ts:26`), which
throws on a binary without the module. So nothing in this file imports it at the top.

```ts
import { requireOptionalNativeModule } from "expo";
import type { S7Surfaces } from "./s7Types";

export function loadS7(): S7Surfaces | null {
  if (!requireOptionalNativeModule("ExpoWidgets")) return null;
  /* eslint-disable @typescript-eslint/no-require-imports */
  const widget = (require("../../widgets/GasSpikeWidget") as typeof import("../../widgets/GasSpikeWidget")).default;
  const plain = (require("../../widgets/GasSpikePlain") as typeof import("../../widgets/GasSpikePlain")).default;
  const activity = (require("../../widgets/GasSpikeActivity") as typeof import("../../widgets/GasSpikeActivity"))
    .default;
  /* eslint-enable @typescript-eslint/no-require-imports */
  return {
    writeSnapshot: (props) => widget.updateSnapshot(props),
    writeTimeline: (entries) => widget.updateTimeline(entries),
    readTimeline: () => widget.getTimeline(),
    bumpPlain: (n) => plain.updateSnapshot({ n }),
    startActivity: (props, url, staleDate) => {
      const t0 = performance.now();
      const instance = activity.start(props, url, staleDate);
      return { ms: Math.round(performance.now() - t0), id: instance.getId() };
    },
    updateActivities: async (props) => {
      const all = activity.getInstances();
      await Promise.all(all.map((a) => a.update(props)));
      return all.length;
    },
    endActivities: async () => {
      const all = activity.getInstances();
      await Promise.all(all.map((a) => a.end("immediate")));
      return all.length;
    },
  };
}
```

Checked: `requireOptionalNativeModule` is exported by `expo` (`expo/node_modules/expo/src/Expo.ts:19`,
`expo/node_modules/expo-modules-core/build/requireNativeModule.d.ts:18`); `updateSnapshot`, `updateTimeline`,
`getTimeline` `src/Widgets.ts:54-84`; `start(props, url?, staleDate?)` `:201-205`; `getInstances()` `:211-215`;
`update(props, staleDate?)` `:124`; `end(dismissalPolicy?, props?, contentDate?)` `:136`; `getId()` `:114`.
`start()` is synchronous and throws when Live Activities are off (`ios/LiveActivityFactory.swift:17-20`).

### `expo/app/spike/s7.tsx` (deep link `gas-anesthesia://spike/s7`)

`spike` is not in the private-route list (`expo/content/appLock.ts:55-77`), so the lock cover does not sit over it.
The page shows synthetic values only.

```tsx
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { loadS7 } from "../../features/spike/s7Surfaces";
import type { S7ActivityProps, S7WidgetProps } from "../../features/spike/s7Types";

const TITLE = "Synthetic case A (not a patient)";

function Row({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ minHeight: 48, justifyContent: "center", borderBottomWidth: 1, borderColor: "#8884" }}
    >
      <Text style={{ fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}

export default function SpikeS7() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [log, setLog] = React.useState<string[]>([]);
  const [redact, setRedact] = React.useState(false);
  const surfaces = React.useMemo(() => {
    try {
      return loadS7();
    } catch (e) {
      return { error: String(e) } as const;
    }
  }, []);
  const say = (line: string) => setLog((l) => [new Date().toISOString().slice(11, 23) + " " + line, ...l]);
  const run = (name: string, fn: () => unknown) => {
    try {
      const out = fn();
      if (out instanceof Promise) out.then((v) => say(name + ": " + JSON.stringify(v)), (e) => say(name + " FAILED " + e));
      else say(name + ": " + JSON.stringify(out ?? "ok"));
    } catch (e) {
      say(name + " FAILED " + String(e));
    }
  };
  const s = surfaces && !("error" in surfaces) ? surfaces : null;
  const props = (n: number): S7WidgetProps => ({ toFinish: n, readyToFile: 1, title: TITLE, forceRedact: redact });
  const activity = (done: number): S7ActivityProps => ({ startedAt: Date.now() - 65_000, done, total: 9, title: TITLE, forceRedact: redact });
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 72 }}>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: "700" }}>
        Spike S7
      </Text>
      <Text testID="s7-available">
        {"available: " + String(!!s) + (surfaces && "error" in surfaces ? " (" + surfaces.error + ")" : "")}
      </Text>
      <Text testID="s7-from">{"opened from: " + (from ?? "none")}</Text>
      {s ? (
        <View>
          <Row label={"Force redaction: " + (redact ? "on" : "off")} onPress={() => setRedact((r) => !r)} />
          <Row label="Write snapshot (2 to finish)" onPress={() => run("snapshot", () => s.writeSnapshot(props(2)))} />
          <Row
            label="Write timeline (now, +5 min, +10 min)"
            onPress={() =>
              run("timeline", () =>
                s.writeTimeline([0, 5, 10].map((m, i) => ({ date: new Date(Date.now() + m * 60_000), props: props(3 - i) }))),
              )
            }
          />
          <Row label="Read timeline" onPress={() => run("read", () => s.readTimeline())} />
          <Row label="Update plain widget" onPress={() => run("plain", () => s.bumpPlain(Date.now() % 100))} />
          <Row
            label="Start Live Activity"
            onPress={() =>
              run("start", () =>
                s.startActivity(activity(4), "gas-anesthesia://spike/s7?from=activity", new Date(Date.now() + 120_000)),
              )
            }
          />
          <Row label="Update Live Activity (6 of 9)" onPress={() => run("update", () => s.updateActivities(activity(6)))} />
          <Row label="End Live Activity" onPress={() => run("end", () => s.endActivities())} />
        </View>
      ) : null}
      {log.map((line) => (
        <Text key={line} selectable style={{ fontSize: 12, marginTop: 6 }}>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
}
```

## 4. Steps

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375x667, no Dynamic Island); "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2, Dynamic Island); "iPhone 18 Pro Max"
`F4E203EA-E1C5-42AE-9F9A-46C4D268348D` (iOS 27.2). Heavy commands go through
`zsh scratch/ultracode/heavy.sh '<command>'` (rule 28). `OUT=scratch/ultracode/c0b/s7` for logs.

1. **Before install (worktree as cut from HEAD):** web export once, kept as the baseline.
   `cd $WT/expo && /usr/bin/time -p npx expo export --platform web --output-dir $OUT/web-before 2>&1 | tee $OUT/web-before.log`
   Record: wall seconds; the "Bundled … (N modules)" lines; `find $OUT/web-before -type f | wc -l`;
   `du -sk $OUT/web-before/_expo/static/js`. Also `git -C $WT status --short | wc -l` (expect 0).
2. **Install** (lead, with the rest of the candidate stack, `STACK-PLAN.md` section 1; exact entry through
   `-- --save-exact`), then `CI=1 npx expo install --check` (in an interactive shell it offers to change
   `react-native-worklets` and others: with `CI=1` it only reports). Record `npm ls expo-widgets @expo/ui react-native-worklets` (one copy of each; the
   `@expo/ui` version that came). Add the plugin entry and the files of sections 2 and 3.
   **Web export again**, same command to `$OUT/web-after`. Record the same four numbers and
   `grep -rl "ExpoUI\|ExpoWidgets" $OUT/web-after/_expo/static/js | wc -l` (expect 0: the widget files are reached
   only from the `.ios.ts` file). The `'widget'` Babel plugin is now on for every bundle
   (`expo/node_modules/babel-preset-expo/build/configs/expo.js:88`).
3. **Prebuild, then the two extension scripts by hand, before `xcodebuild`** (this is where issue 54914 shows):
   ```sh
   cd $WT/expo && APP_VARIANT=development npx expo prebuild -p ios --clean 2>&1 | tee $OUT/prebuild.log
   /usr/bin/time -p node node_modules/expo-widgets/scripts/build-bundle.mjs "$PWD" ios 2>&1 | tee $OUT/bundle.log
   /usr/bin/time -p node node_modules/expo-widgets/scripts/build-layout-registry.mjs "$PWD" ios 2>&1 | tee $OUT/registry.log
   cat node_modules/expo-widgets/bundle/build/ExpoWidgetsLayoutRegistry.json
   ```
   Expect a registry with a `GasSpikeWidget` entry whose `layout` is a string, and no `GasSpikePlain` entry. If the
   second script ends with `ReferenceError: __d is not defined`, that is issue 54914. **Corrected:** the issue's own
   layout is two copies of `metro-config` 0.88.1; this tree has 0.87.3 at the top and 0.88.2 under `@expo/metro`. The
   cause is present all the same: Metro 0.88.2's module system is the specifier `metro:runtime/polyfills/require`
   (`@expo/metro/node_modules/metro-config/src/defaults/defaults.js:67`) and the 58.0.35 registry config answers an
   empty module to every specifier that is not a file path (`layout-registry.metro.config.js:13-33`). Expect the
   failure (not run). Note that the candidate tree has Worklets 0.13.3, not 0.13.0. Record the failure, apply PR 54915's change (in `isFileSpecifier`, also return true when
   `moduleName.startsWith('metro:')`), run again, record both. Also record
   `npx expo config --type introspect | grep -n -A8 appExtensions` for `APP_VARIANT=development` and without it.
4. **Build** (the one simulator build, made by the lead). From the build log record the seconds of the phase
   "Build ExpoWidgets Bundle" (add `-showBuildTimingSummary` to `xcodebuild`) and the whole build time. Then:
   ```sh
   APP=<path to the built Gasdev.app>
   xcodebuild -list -workspace ios/Gasdev.xcworkspace | grep -n ExpoWidgetsTarget
   ls "$APP/PlugIns/ExpoWidgetsTarget.appex" && du -sk "$APP/PlugIns/ExpoWidgetsTarget.appex"
   ls -l "$APP/PlugIns/ExpoWidgetsTarget.appex/ExpoWidgets.bundle"
   plutil -p "$APP/Info.plist" | grep -n "LiveActivities\|ExpoWidgets"
   codesign -d --entitlements - "$APP" 2>/dev/null | grep -A3 application-groups
   codesign -d --entitlements - "$APP/PlugIns/ExpoWidgetsTarget.appex" 2>/dev/null | grep -A3 application-groups
   ```
5. **Install on "iPhone 17 Pro" and "Gas SE"**, start Metro from `$WT/expo` (`npm run sim:metro`), then
   `xcrun simctl openurl <udid> "gas-anesthesia://spike/s7"`. Expect "available: true". Screenshot.
6. **Before the app has written anything** (fresh install, do step 6 before step 5 on one device if possible): add
   both widgets from the Home Screen gallery (long-press the Home Screen, Edit, Add Widget, search "Gas").
   `GasSpikeWidget` should draw its first layout with zeros; `GasSpikePlain` should be an empty system-filled tile
   (`ios/Widgets/EntryView.swift:31-36`). Screenshot both.
7. **Snapshot and timeline.** Tap "Write snapshot". Go Home (`xcrun simctl ui` has no Home command; use the
   simulator's Home button). The small and medium widgets show "2 to finish, 1 to file" and the synthetic title.
   Screenshot light and dark (`xcrun simctl ui <udid> appearance dark`). Tap the widget: the app opens on the spike
   page with "opened from: widget". Then "Write timeline" and "Read timeline" (three entries); wait 5 minutes with the
   app in the background and screenshot the widget again (count goes 3, 2, 1).
8. **What sits at rest in the App Group:**
   ```sh
   G=$(xcrun simctl get_app_container <udid> app.rork.anesthassist-medical-suite.dev groups | awk '{print $2}' | head -1)
   plutil -p "$G/Library/Preferences/group.app.rork.anesthassist-medical-suite.dev.plist" | head -60
   ```
   Record the key names (`__expo_widgets_GasSpikeWidget_layout`, `_timeline`, `_initial_props`,
   `__expo_widgets_live_activity_GasSpikeActivity_layout`; `ios/WidgetObject.swift:8-24`,
   `ios/LiveActivityFactory.swift:14`) and whether the synthetic title is there in clear for every future entry.
9. **Redaction, the part a simulator can show.** In the app turn "Force redaction" on and "Write snapshot". On the
   Home Screen the title line must be drawn as a redacted placeholder while the counts line stays readable, in the
   small and the medium family. Screenshot. Turn it off, write again, screenshot (title back).
   Then lock the simulator (Device, Lock) and swipe to the Today view; screenshot what the widget shows with
   "Force redaction" off. If Settings on the simulator offers a passcode and "Allow Access When Locked", set a
   passcode, turn Today View access off and repeat; if it does not, write "not available on the simulator".
10. **Lock Screen families.** Add the rectangular, circular and inline accessory widgets on the Lock Screen
    (long-press the Lock Screen, Customize). They show the counts line and never the title (the layout branch for
    those families has no title). Screenshot.
11. **Live Activity (iOS 26.2).** "Start Live Activity": the log line gives `ms` (time `start()` held the JavaScript
    thread) and the id. Go Home: on "iPhone 17 Pro" the Dynamic Island shows "Gas" and a running timer; long-press it
    for the expanded form; lock for the banner. On "Gas SE" only the Lock Screen banner exists. Screenshot each.
    With "Force redaction" on, start a second activity (end the first): on the banner the title line must be a
    redacted placeholder while the timer and "4 of 9" stay readable (added: this is the banner half of the Titles
    rule). Screenshot.
    Tap the banner (expect "opened from: activity"); tap the "Case done, log it" link (expect "activity-link" or
    "island-link"); note which taps arrive with which value (upstream issue 47872: compact and minimal forms follow
    only the URL given to `start()`). "Update" (6 of 9 appears without opening the app twice), wait past the 2-minute
    stale date (banner says "stale true"), then "End". With Live Activities switched off in Settings, Gas, "Start"
    must log `start FAILED` and not crash.
    **iOS 18: open until the owner installs the runtime** (repeat step 11 on "Gas 18"). iOS 17 only if the owner
    installs that runtime; upstream issue 55264 reports the extension crashing there.
12. **The guard, on a binary without the module.** Keep one simulator ("iPhone 18 Pro Max") with the development
    build made from HEAD before this spike (no `ExpoWidgets`), do not install the candidate build on it, and let it
    load the JavaScript from `$WT/expo`'s Metro. **Control first (corrected):** the candidate JavaScript also holds
    expo-router 58.1.2 and the rest of the stack against a 58.0.35 binary, so a red screen can come from any of
    them. Load the tree **without** this spike's files first (commit B1 of `STACK-PLAN.md` section 5: no
    `features/spike/s7*`, no `app/spike/s7.tsx`) and record whether Today opens. Only if the control is clean does
    the result below say anything about the guard; if the control fails, record its error and mark this step
    "not judged on the HEAD binary". `xcrun simctl openurl F4E203EA-E1C5-42AE-9F9A-46C4D268348D
    "gas-anesthesia://spike/s7"`. Expect the page with "available: false", no red screen, Today still opens.
    Control (then revert): add `import "expo-widgets";` at the top of `app/spike/s7.tsx`, reload on that simulator,
    and record the error text.
13. **Source check for the guard:**
    `rg -n "from ['\"](expo-widgets|@expo/ui)" $WT/expo --glob '!node_modules' --glob '!ios'` lists only files under
    `widgets/`. `rg -n "widgets/GasSpike" $WT/expo --glob '!node_modules'` lists only `features/spike/s7Surfaces.ios.ts`
    and `app.json`.
14. Remove the widgets, end activities, delete `$OUT/web-before` and `$OUT/web-after` after the numbers are written.

## 5. What to record

| Measure | How |
|---|---|
| Extension target and group present | step 4 commands |
| `build-bundle.mjs` seconds; `build-layout-registry.mjs` seconds; the Xcode phase seconds; whole build seconds before and after | steps 3 and 4 (`/usr/bin/time -p`, build timing summary) |
| Web export: wall seconds, module count, file count, JS kilobytes, before and after | steps 1 and 2 |
| Files in the web export naming `ExpoUI` or `ExpoWidgets` | step 2 (expect 0) |
| `start()` milliseconds on the JavaScript thread, 3 runs each device | step 11 log lines |
| Keys and clear text at rest in the App Group | step 8 |
| Redaction with the forced reason: title hidden, counts readable, per family | step 9 screenshots |
| Guard: page on the old binary | step 12 |
| `.appex` size in kilobytes | step 4 |

## 6. Go / no-go

The plan gives one rule in words and no numbers for this spike; numbers below that are not the plan's are marked.

- **Install (C11.0): go** when prebuild exits 0, both extension scripts exit 0 (with or without the PR 54915 change;
  say which), the build finishes, the `.appex` and the App Group entitlement are present on both targets, the widget
  draws on iOS 26.2, and the web export after install contains 0 files naming `ExpoUI` or `ExpoWidgets`. Web numbers
  are compared by the lead with the gate's pinned numbers; a pinned number is never changed here (rule 11).
  Build-time cost is recorded, not judged: the plan sets no limit.
- **Guard: go** when step 12 shows "available: false" with no error on the old binary and step 13's lists are as
  stated. Anything else is a no-go for shipping JavaScript that touches widgets over the air.
- **Live Activity (C11.2): go on iOS 26.2** when start, update, stale and end all behave as in step 11 on both
  devices, 3 runs of 3. iOS 18 stays open. If `start()` holds the JavaScript thread for more than 100 ms (this
  agent's threshold, about six frames, not the plan's), C11.2 must call it after the "In room" motion, never inside.
- **Titles (the plan's rule): the simulator can only give a no-go.** If step 9 does not hide the title while the
  counts stay readable in every system family, or step 11's forced-redaction run does not hide it in the banner, redaction is a no-go and titles are not built in
  2.0. If step 9 passes, the answer is "the mark works; redaction on a locked phone not shown" and titles stay
  unbuilt until the phone checks of section 7 are done by the owner.

## 7. What a simulator cannot show (phone list, never marked done by a session)

- The title redacted in the Today view of a phone locked with a passcode, with and without "Today View and Search"
  under Allow Access When Locked; the same in StandBy (needs a charging phone on its side) and on the Always-On
  display.
- The App Group registered by EAS on the owner's interactive build, and the extension signed for TestFlight.
- The first TestFlight install: widget in the gallery, no version-mismatch warning for the extension.
- Live Activity on a locked phone, on the Always-On display, on a paired Watch, two at once, and at the eight-hour mark.
- Data protection of the App Group defaults after a restart before the first unlock.
- VoiceOver on the widget and the Live Activity.
- iOS 18 on a phone (the simulator part is open until the runtime is installed).

## 8. Not read

- Apple's pages on `privacySensitive`, widget redaction, Today View access and StandBy were not opened in this
  session. Step 9's second half is therefore an observation, not a test against a documented rule.
- Whether the iOS 26.2 simulator's Settings has a passcode pane.
- `ProgressView` props (left out of the layouts for that reason).
- EAS behaviour for the extension's build number.
