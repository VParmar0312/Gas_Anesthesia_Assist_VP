# C0b stack plan: the one candidate build (worktree B) and what runs without it (worktree A)

Written 24 Dec 2026 by the integrator subagent, for the lead. **Nothing here was run:** no install, prebuild, build,
export, test suite or simulator step. No go or no-go is decided. I read the four family memos, the fifteen protocols
and the four check files whole, and re-read in this session: `expo/app.json`, `expo/app.config.ts`,
`expo/metro.config.js`, `expo/babel.config.js`, `expo/package.json`, `expo/app/_layout.tsx`, `scripts/native-check.sh`,
`expo/ios/.xcode.env.local`, `expo/ios/Podfile:15-30`, `expo/ios/Podfile.properties.json`; `npm view <name>
dist-tags.latest` for 13 packages; `https://unpkg.com/expo@58.1.5/bundledNativeModules.json`; the two App Group plugin
files on unpkg; the Expo CLI's install source in `expo/node_modules/expo/node_modules/@expo/cli/build/src/install/`;
`npx --no-install expo run:ios --help` and `prebuild --help`; three Apple reference pages (JSON form). Where a checker
corrected a family agent, the checker's reading is used and the protocol file was fixed in place (section 10).

Paths: `R=<repository root>`, `A=$R/scratch/ultracode/wt/c0b-A`, `B=$R/scratch/ultracode/wt/c0b-B`,
`P=$R/scratch/ultracode/c0b/prep`, `OUT=$R/scratch/ultracode/c0b/b`.

## 0. One screen

1. **Pins all hold** (registry re-read today: nothing moved since the family agents read it). The candidate moves
   `expo` to `~58.1.5`, `expo-router` to `~58.1.2` and, because 58.1.2 requires it, `expo-linking` to `~58.0.18`;
   Worklets goes from the override's 0.13.0 to Expo's 0.13.3. No peer range refuses React 19.3.0 or React Native 0.88.2.
2. **Four things no single family could see, found while merging:**
   - **S1's bundles are spoiled by the other spikes' JavaScript.** Every file under `app/` is in the bundle, and
     S7, S8 and S11 import `@expo/ui`, `expo-sharing` and `expo-app-intents` (S11 from the root layout). So the
     work is cut in two commits on `wt/c0b-B`: **B1** (stack, native files, S1, S12 and S3-keyboard JavaScript only)
     from which every S1 export and every Release bundle is made, then **B2** (the other spikes' JavaScript).
   - **"One build" is two compiles of one prebuild.** S1 and S12 need a Release configuration with an embedded
     bundle; the other nine spikes need the Debug dev client and Metro. Same `ios/` folder, two configurations.
   - **The candidate build replaces today's dev client** on a simulator (same bundle ID,
     `app.rork.anesthassist-medical-suite.dev`). Worktree A's spikes, the native baseline at HEAD and the two
     "older binary" checks (S7 step 12, S11 step 10) need today's binary. So: A and the baseline first; iPhone 18 Pro
     Max keeps today's binary until those two checks are done; save today's `.app` before anything is installed.
   - **`npx expo install` edits `app.json` by itself**: after installing, it adds a plugin entry for every new
     package that has a config plugin (`installAsync.js:202`, `utils/autoAddConfigPlugins.js`). `expo-sharing`
     must **not** be listed there (S8 applies it from `app.config.ts`). The apply script in section 2.1 removes it.
3. **Likely first failures, in order of likelihood as read (none run):** the widget layout-registry script
   (`expo/expo#54914`; the cause is present in this tree); Xcode 27.2 refusing the project with two extension
   plugins (`#52987`; a fix is carried in `app.config.ts`); uncompiled Swift in `gas-system`; `expo-app-intents`
   (alpha, Swift 6 pod, experimental inline modules).
4. **Ready-made files written for the lead** under `$P` (all outside the repository's tracked folders):
   `config/set-deps.js`, `config/app-json.patch.json`, `config/apply-app-json.js`, `config/metro.config.B.js`,
   `merged/gas-system/` (one module from S8, S9 and S12). Originals of the protocols as the family agents left
   them are in `$P/.orig/`.
5. **iOS 18:** no runtime is installed (`xcrun simctl list runtimes`: iOS 26.2, 27.2, watchOS 26.2). Every iOS 18
   step stays open; S4 cannot pass without it.

## 1. Install (worktree B, ordered)

```sh
R=<repository root>; B=$R/scratch/ultracode/wt/c0b-B; P=$R/scratch/ultracode/c0b/prep
OUT=$R/scratch/ultracode/c0b/b; mkdir -p $OUT
df -h /System/Volumes/Data | tail -1            # 33 GiB free when read; under 8 GiB: stop (rules block 30)

# 0. The worktree and its packages (one of the two allowed copies; the other is worktree A's)
git -C $R worktree add $B -b wt/c0b-B HEAD
cp -al $R/expo/node_modules $B/expo/node_modules   # hard links, as CLAUDE.md says; or `npm ci` in $B/expo
cd $B/expo

# 1. The check first. CI=1 makes it report only (in an interactive shell it offers to change packages).
CI=1 npx --no-install expo install --check 2>&1 | tee $OUT/install-check-before.txt
#    Expected (the checker ran it on HEAD, read-only): eight packages off Expo's online list:
#    expo ~58.1.5, expo-dev-client ~58.0.23, expo-linking ~58.0.18, expo-notifications ~58.1.12,
#    expo-router ~58.1.2, expo-splash-screen ~58.0.16, @types/react ~19.3.0, typescript ~6.0.3.

# 2. Overrides before any install: npm 10.9.3 refuses an override that differs from a direct dependency.
node $P/config/set-deps.js $B/expo/package.json --overrides     # react-native-worklets 0.13.0 -> 0.13.3

# 3. Expo-pinned packages (Build A and Build B lists of plan section 4), at expo 58.1.5's pins.
#    `expo` in the list is installed first by the CLI, then the rest in a second process (installAsync.js:170-182).
npx expo install expo@~58.1.5 expo-router@~58.1.2 expo-linking@~58.0.18 \
  expo-dev-client@~58.0.23 expo-notifications@~58.1.12 expo-splash-screen@~58.0.16 \
  expo-glass-effect@~58.0.6 expo-keep-awake@~58.0.4 @expo/ui@~58.2.1 expo-image@~58.0.19 \
  expo-sharing@~58.0.25 expo-store-review@~58.0.3 2>&1 | tee $OUT/install-1.log

# 4. Exact pins. The CLI hands an explicit version straight to npm, which saves a caret here
#    (save-prefix ^, no expo/.npmrc), so --save-exact is passed through.
npx expo install react-native-reanimated@4.7.1 react-native-worklets@0.13.3 \
  react-native-keyboard-controller@1.22.7 expo-widgets@58.0.35 expo-app-intents@0.5.24 \
  expo-speech-recognition@58.2.0 -- --save-exact 2>&1 | tee $OUT/install-2.log

# 5. Make package.json say exactly what this plan says, then let the lockfile follow.
node $P/config/set-deps.js $B/expo/package.json --normalise
npm install 2>&1 | tee $OUT/install-3.log

# 6. Read back.
CI=1 npx --no-install expo install --check 2>&1 | tee $OUT/install-check-after.txt   # expect only @types/react, typescript
npm ls expo expo-router expo-linking @expo/ui react-native-reanimated react-native-worklets \
  expo-modules-core expo-widgets expo-app-intents expo-sharing 2>&1 | tee $OUT/npm-ls.txt  # one copy of each
node -p "require('./node_modules/react-native-worklets/package.json').version"             # 0.13.3
node -p "require('./node_modules/@expo/ui/package.json').version"                          # 58.2.1 (58.2.2 is queued upstream)
git -C $B diff --stat                                # package.json, package-lock.json, and app.json if the CLI touched it
```

**Already present, no install:** `expo-updates ~58.0.25`, `react-native-gesture-handler ~3.3.0`, `expo-symbols
~58.0.5`, `react-native-screens ~4.31.0`, `react-native-svg 15.16.0`, `expo-file-system`. **Not installed in B:**
`@shopify/flash-list` (JavaScript only; worktree A, S13) and `react-native-view-shot` (only if S10 has failed or not
run by then: add `--with-view-shot` to both `set-deps.js` calls and `react-native-view-shot@6.1.1` to step 4).

| Package | Spec written | Why this spec (where read) |
|---|---|---|
| `expo` | `~58.1.5` | registry latest; its `bundledNativeModules.json` carries the plan's `@expo/ui ~58.2.1` and `expo-router ~58.1.2` |
| `expo-router` | `~58.1.2` | "Expo's pin" of the plan, as of 58.1.5 |
| `expo-linking` | `~58.0.18` | required peer of expo-router 58.1.2 (`^58.0.18`); installed is 58.0.17 |
| `expo-dev-client`, `expo-notifications`, `expo-splash-screen` | `~58.0.23`, `~58.1.12`, `~58.0.16` | 58.1.5's pins; moved so the native set is one consistent set (lead's choice, section 9 item 2) |
| `react-native-reanimated` | `4.7.1` | Expo's exact pin; `overrides` stays 4.7.1 |
| `react-native-worklets` | `0.13.3` | Expo's exact pin; `overrides` moves to 0.13.3 |
| `react-native-keyboard-controller` | `1.22.7` | Expo's exact pin |
| `expo-glass-effect`, `expo-keep-awake`, `@expo/ui`, `expo-image` | `~58.0.6`, `~58.0.4`, `~58.2.1`, `~58.0.19` | plan section 4 and 58.1.5's pins |
| `expo-sharing`, `expo-store-review` | `~58.0.25`, `~58.0.3` | same |
| `expo-widgets`, `expo-app-intents` | `58.0.35`, `0.5.24` exact | plan section 4; 58.0.36 and 0.5.25 are queued (open PR `expo/expo#55996`) |
| `expo-speech-recognition` | `58.2.0` exact | not an Expo package, no pin in Expo's list |

**If npm reports a peer conflict (`ERESOLVE`) or an override error (`EOVERRIDE`):** stop and read the two package
names in the message; do not add `--force` or `--legacy-peer-deps`. The two conflicts the reading predicts are
already handled above (`expo-linking` rides with `expo-router`; the Worklets override is changed first). Anything
else is new: save the full message to `$OUT`, try once with the named package at expo 58.1.5's pin, and if it still
refuses, leave that package out and say so. A flag that silences npm would hide exactly what C1.0 needs to know.
If one is used anyway to keep going, the result says which and why, and S1's numbers are marked as taken on a
forced tree.

**After step 4 or 5, look at `app.json`:** the CLI may have added plugin entries. Section 2.1's script sets the
list this build needs and removes `expo-sharing` and `expo-image` if they were added.

## 2. Configuration (worktree B)

### 2.1 `expo/app.json`: one JSON patch

File: `$P/config/app-json.patch.json` (RFC 6902 `add` operations). Apply with
`node $P/config/apply-app-json.js $B/expo/app.json` (dry run: add `--dry`; it refuses a path outside `scratch/` and
stops if the bundle identifier is not `app.rork.anesthassist-medical-suite`). Tried here with `--dry` against the
repository's `expo/app.json`: six additions, plugin list as below.

```json
[
  { "op": "add", "path": "/expo/plugins/-", "value": ["expo-widgets", {
      "enablePushNotifications": false, "frequentUpdates": false,
      "widgets": [
        { "name": "GasSpikeWidget", "displayName": "Gas spike", "description": "Spike S7. Synthetic counts.",
          "ios": { "supportedFamilies": ["systemSmall", "systemMedium", "accessoryCircular", "accessoryRectangular", "accessoryInline"],
                   "initialLayout": "widgets/GasSpikeWidget.tsx" } },
        { "name": "GasSpikePlain", "displayName": "Gas spike (no first layout)", "description": "Spike S7. Shows the tile before Gas has run.",
          "ios": { "supportedFamilies": ["systemSmall"] } } ] }] },
  { "op": "add", "path": "/expo/plugins/-", "value": "expo-app-intents" },
  { "op": "add", "path": "/expo/plugins/-", "value": ["expo-speech-recognition", {
      "microphonePermission": "Gas uses the microphone when you dictate a case note. Audio is not kept.",
      "speechRecognitionPermission": "Gas turns what you dictate into text on this iPhone." }] },
  { "op": "add", "path": "/expo/experiments/inlineModules", "value": { "watchedDirectories": ["app-intents"] } },
  { "op": "add", "path": "/expo/ios/infoPlist/UIApplicationShortcutItems", "value": [
      { "UIApplicationShortcutItemType": "gas.quick.start-case", "UIApplicationShortcutItemTitle": "Start a case", "UIApplicationShortcutItemIconSymbolName": "plus.circle" },
      { "UIApplicationShortcutItemType": "gas.quick.crisis", "UIApplicationShortcutItemTitle": "Crisis", "UIApplicationShortcutItemIconSymbolName": "exclamationmark.triangle" },
      { "UIApplicationShortcutItemType": "gas.quick.to-finish", "UIApplicationShortcutItemTitle": "To finish", "UIApplicationShortcutItemIconSymbolName": "checklist" },
      { "UIApplicationShortcutItemType": "gas.quick.search", "UIApplicationShortcutItemTitle": "Search", "UIApplicationShortcutItemIconSymbolName": "magnifyingglass" } ] },
  { "op": "add", "path": "/expo/ios/infoPlist/CFBundleDocumentTypes", "value": [
      { "CFBundleTypeName": "Plain text", "LSHandlerRank": "Alternate", "LSItemContentTypes": ["public.plain-text"] } ] }
]
```

What each entry is for, and what is deliberately absent:

| Item | For | Note |
|---|---|---|
| `expo-widgets` with two spike widgets | S7 | `bundleIdentifier`, `groupIdentifier` and `ios.appleTeamId` left unset; no `widgets[]` entry for the Live Activity. The plugin writes `NSSupportsLiveActivities`, `NSSupportsLiveActivitiesFrequentUpdates` false, `ExpoWidgetsAppGroupIdentifier`, `ExpoWidgets_EnablePushNotifications` false, the App Group entitlement and the second Podfile target |
| `expo-app-intents` + `experiments.inlineModules.watchedDirectories` | S11 | the plugin throws at prebuild without the experiments entry (`plugin/src/withAppIntents.ts:76-101`). After prebuild `ios/Podfile.properties.json` should read `"expo.inlineModules.watchedDirectories": "[\"app-intents\"]"` (today it is `"[]"`) |
| `expo-speech-recognition` with two strings | compile proof only | the plugin always writes both usage strings. **The two sentences are mine, for the throwaway build only**: the owner approves the real wording (section 9 item 6) |
| `UIApplicationShortcutItems` (four) | S9a | titles are C11.4's; the SF Symbol names were not checked against the catalogue (a wrong name shows no icon) |
| `CFBundleDocumentTypes` | plan section 4 Build B ("Open in Gas") | **no spike measures it.** `public.plain-text` and the rank values (`Owner`, `Default`, `Alternate`, `None`) were read on Apple's pages today. A `file:` address reaching `expo/app/+native-intent.tsx:21-33` becomes a route that does not exist: opening a text file into this build shows the unmatched-route screen. It is in the build to prove the plist is accepted; its handler and the launch step that empties `Documents/Inbox` belong to C12.3 |
| **not** `expo-sharing` in `plugins` | S8 | applied from `app.config.ts` (2.2), because Gas's `scheme` is an array of two and the plugin would pass the array into the extension's Info.plist, where the Swift calls `fatalError` (`expo/expo#53496`, open) |
| **not** `expo-image` in `plugins` | | it works with no entry; its one option (`disableLibdav1d`) is a C1.0 choice |
| **not** `UIDesignRequiresCompatibility` | S5 | setting it makes `isLiquidGlassAvailable()` false on iOS 26 |
| no plugin for `react-native-keyboard-controller`, `expo-glass-effect`, `@expo/ui`, `expo-store-review`, `expo-keep-awake` | | none has a config plugin |
| `scheme`, `bundleIdentifier`, `runtimeVersion`, `updates` | | unchanged. The runtime string is not raised in a throwaway worktree (`tests/runtime-version.test.ts` is not run there) |

### 2.2 `expo/app.config.ts`: the share extension and the Xcode 27 fix

Code: **`protocol-S8.md` section 2.2**, three additions, unchanged by me: (a) the import line becomes
`import { withDangerousMod, withEntitlementsPlist, withInfoPlist, withXcodeProject } from "expo/config-plugins";` plus
`fs` and `path`; (b) the block `withSharing`, `withShareInPatch`, `withUniqueGroupFileRefs`, `withShareIn` above the
default export; (c) the default export wrapped as `withShareIn(withUniqueGroupFileRefs(withReleaseTrim({ ...the
existing object... })))`. The existing object already sets the `.dev` bundle identifier before the wrappers run
(`app.config.ts:132`), which is what the plugins derive their identifiers from; plugins listed in `app.json` are
applied after `app.config.ts` returns (`@expo/config/build/Config.js:222`, read by the checker), so `expo-widgets`
sees the `.dev` identifier too.

**Identifiers this gives. The bundle identifier itself never changes.**

| | Store variant (no `APP_VARIANT`) | Development variant (`APP_VARIANT=development`, this build) |
|---|---|---|
| App | `app.rork.anesthassist-medical-suite` | `app.rork.anesthassist-medical-suite.dev` |
| App Group (both plugins default to `group.<bundle id>`, so **one group is shared** by the widgets and the share extension) | `group.app.rork.anesthassist-medical-suite` | `group.app.rork.anesthassist-medical-suite.dev` |
| Widget extension (`<bundle id>.ExpoWidgetsTarget`) | `app.rork.anesthassist-medical-suite.ExpoWidgetsTarget` | `app.rork.anesthassist-medical-suite.dev.ExpoWidgetsTarget` |
| Share extension (`<bundle id>.expo-sharing-extension`) | `app.rork.anesthassist-medical-suite.expo-sharing-extension` | `app.rork.anesthassist-medical-suite.dev.expo-sharing-extension` |

Both plugins **add** the group to an existing list rather than replace it (read today:
`expo-widgets@58.0.35/plugin/build/ios/withAppGroupEntitlements.js` prepends to
`config.ios.entitlements['com.apple.security.application-groups']`; `expo-sharing@58.0.25/plugin/build/ios/withAppGroupId.js`
appends to `modResults[...]`). They write through two different objects (`config.ios.entitlements` in one, the mod's
results in the other); whether the app's final entitlements file ends with the group once was not read, so section
5.2 checks it. Nothing sets entitlements by hand.

Because the group is shared, its preferences plist holds S7's widget keys, S8's `expo-sharing` key and
`gas.spike.s8.mode` together; S7 step 8 and S8's spy both read it.

### 2.3 `expo/metro.config.js`: Reanimated resolves for real only when asked

File: **`$P/config/metro.config.B.js`**, to be copied over `$B/expo/metro.config.js` (it passes `node --check`).
It is HEAD's file with S1's rules: with no variable set it behaves exactly as HEAD's (B-06i's rule; probe
`today`). `GAS_MOTION_ENGINE=reanimated` switches the rule off, so gesture-handler's optional requires get the real
`react-native-reanimated` and `react-native-worklets`. `GAS_SPIKE_BUNDLE=today|legacy|reanimated` chooses the probe
the root layout imports. `gas-spike-engine/<name>` resolves to `spike/<name>.<engine>.tsx` (S3's keyboard screen and
the root provider). `GAS_LEGACY_STUB_EXPO_UI=1` also answers `@expo/ui`'s own require of Worklets with the stand-in
(the checker found that `@expo/ui/swift-ui` loads real Worklets under `legacy`; S1 measures both).

Every export and every Metro start after a change of these variables passes `--clear`.

### 2.4 Babel

No change to `expo/babel.config.js`. `babel-preset-expo` adds the Worklets plugin by itself when the package is
installed (confirmed by the motion checker in the installed preset), and switches the `'widget'` directive plugin on
whenever `expo-widgets/package.json` resolves (`babel-preset-expo/build/configs/expo.js:88`), for every bundle, web
included. `@expo/ui`'s own Babel plugin only rewrites `Icon.select` of its universal layer, which Gas does not use.

## 3. Native-side sources the one build must contain (merged, no duplicates)

All must exist **before** `prebuild`. Paths are under `$B/expo/`.

| # | File or folder | For | Code is in |
|---|---|---|---|
| 1 | `modules/gas-system/expo-module.config.json` (`modules: [GasSystemModule]`, `appDelegateSubscribers: [GasSystemAppDelegateSubscriber]`) | S8, S9, S12 | `$P/merged/gas-system/` (from `protocol-S9.md` 3.1) |
| 2 | `modules/gas-system/ios/GasSystem.podspec` (with `resource_bundles` `GasSystemSpike`) | S9b | same (from `protocol-S9.md` 3.2) |
| 3 | `modules/gas-system/ios/GasSystemModule.swift`: `processStartMs()`, `memoryFootprintBytes()` (S12); `takeQuickAction()`, `quickActionLog()`, event `onQuickAction` (S9a); `recognizeBundledBoard(name)`, `sandboxFiles()` (S9b); `shareInSetMode(mode)`, `shareInState(probe)`, `shareInTake()` (S8) | S8, S9, S12, and S1's cold start | `$P/merged/gas-system/ios/GasSystemModule.swift` (from `protocol-S9.md` 3.5, `protocol-S12.md` 3.3, `protocol-S8.md` 2.3) |
| 4 | `modules/gas-system/ios/QuickActionStore.swift` | S9a | `$P/merged/…` (`protocol-S9.md` 3.3; typechecks alone against `iPhoneSimulator27.2.sdk`, run today) |
| 5 | `modules/gas-system/ios/GasSystemAppDelegateSubscriber.swift` | S9a | `$P/merged/…` (`protocol-S9.md` 3.4, with `.shortcutItem` in place of the raw key string) |
| 6 | `modules/gas-system/ios/spike/board-01.png` (1600 x 900, four synthetic fixture lines) | S9b | made by `scripts/spike-s9-board.js`, `protocol-S9.md` 3.6 (a browser: through the heavy queue) |
| 7 | `widgets/GasSpikeWidget.tsx`, `widgets/GasSpikePlain.tsx`, `widgets/GasSpikeActivity.tsx` | S7 (the Xcode phase imports the `initialLayout` file at build time) | `protocol-S7.md` section 3 (the activity now has `forceRedact`) |
| 8 | `app-intents/AppIntentsSetup.swift`, `app-intents/AppShortcuts.swift`, `app-intents/OpenSpikeIntent.swift` | S11 (inline modules; class and file names fixed) | `protocol-S11.md` section 3 |
| 9 | The share extension's target `ios/expo-sharing-extension/` with `ShareIntoViewController.swift` patched (`gasTextPayload`, mode flag `gas.spike.s8.mode`) and `CFBundleDisplayName` "Gas" | S8 | generated at prebuild by `app.config.ts` (2.2); nothing by hand |
| 10 | The widget extension's target `ios/ExpoWidgetsTarget/` | S7 | generated at prebuild by the `expo-widgets` plugin; nothing by hand |
| 11 | Info.plist: `UIApplicationShortcutItems`, `CFBundleDocumentTypes` | S9a; Open in Gas | 2.1 |
| 12 | Pods with no source of ours: `RNReanimated 4.7.1`, `RNWorklets 0.13.3`, `react-native-keyboard-controller 1.22.7`, `ExpoUI`, `ExpoImage` (+ SDWebImage and its coders, libavif/libdav1d), `ExpoGlassEffect`, `ExpoSharing`, `ExpoStoreReview`, `ExpoKeepAwake`, `ExpoWidgets`, `ExpoAppIntents` (Swift 6.0), `ExpoSpeechRecognition` | S1, S3, S5, S7, S8, S11; the rest to prove they compile together | autolinked |

No entitlement, usage string or plist key is written by hand beyond 2.1. S2, S3 (sheets), S4, S4b, S5, S6, S10
and S13 need no native file.

## 4. JavaScript in worktree B: two commits, the routes, one index

### 4.1 Commit B1 ("stack"): what the measured bundles are made from

| File | From |
|---|---|
| `package.json`, `package-lock.json`, `app.json`, `app.config.ts`, `metro.config.js` | sections 1 and 2 |
| the native-side sources of section 3 (rows 1 to 8) | section 3 |
| `types/spike.d.ts` (modules `gas-spike-probe`, `gas-spike-engine/s3kc`, `gas-spike-engine/root`) | `protocol-S1.md` 3.2, `protocol-S3-keyboard.md` 3.2 |
| `spike/probe.today.tsx`, `spike/probe.legacy.tsx`, `spike/probe.reanimated.tsx` | `protocol-S1.md` 3.3 to 3.5 |
| `spike/launch.ts`; the layout effect in `app/(tabs)/today/index.tsx` (first statement of `Home`, line 633 at HEAD) | `protocol-S12.md` 3.4, 3.5 |
| `spike/s3kc.legacy.tsx`, `spike/s3kc.reanimated.tsx`, `spike/root.legacy.tsx`, `spike/root.reanimated.tsx` | `protocol-S3-keyboard.md` 3.4, 3.5, 3.7 |
| `app/spike/index.tsx`, `app/spike/s1.tsx`, `app/spike/s12.tsx`, `app/spike/s3kc.tsx` | 4.3 below; `protocol-S1.md` 3.7; `protocol-S12.md` 3.6; `protocol-S3-keyboard.md` 3.3 |
| `app/_layout.tsx`, B1 edits: `import Probe from "gas-spike-probe"` and `<Probe />` after `<AppLockCover />`; `import SpikeRoot from "gas-spike-engine/root"` and `<SpikeRoot><MotionStack>{SHEET_SCREENS}</MotionStack></SpikeRoot>`; `SHEET_SCREENS` as an array with `capture` and `spike/s3kc` | `protocol-S1.md` 3.6; `protocol-S3-keyboard.md` 3.6, 3.7 |

Run `npx tsc --noEmit -p .` once on B1 (through the queue) and fix spike files to the installed types, recording
each change: none of the spike code was compiled by its author.

### 4.2 Commit B2 ("spikes"): everything else, loaded from Metro

| File | From |
|---|---|
| `features/spike/S2Bars.tsx`; `app/spike/s2.tsx`, `app/(tabs)/library/spike-s2.tsx`, `app/(tabs)/or/spike-s2.tsx` | `protocol-S2.md` 4.1, 4.2 |
| `features/spike/s3clock.ts`; `app/spike/s3.tsx`, `app/spike/s3-sheet.tsx`, `app/spike/s3-landing.tsx` | `protocol-S3.md` 4.2 to 4.5 (Link B2 added) |
| `features/spike/s4clock.ts`, `features/spike/S4List.tsx`; `app/spike/s4.tsx`, `app/spike/s4-detail.tsx`, `app/(tabs)/library/spike-s4.tsx` | `protocol-S4.md` 4.1 to 4.4 |
| `features/spike/S4bRows.tsx`; `app/spike/s4b.tsx`, `app/(tabs)/log/spike-s4b.tsx` | `protocol-S4b.md` 4.1, 4.2 |
| `features/spike/s7Types.ts`, `s7Surfaces.ts`, `s7Surfaces.ios.ts`; `app/spike/s7.tsx` | `protocol-S7.md` section 3 |
| `app/expo-sharing.tsx`, `app/spike/s8.tsx` | `protocol-S8.md` 2.4, 2.5 |
| `features/dev/spikeQuickAction.ts` (with S8's three method types added to `GasSystem`); `app/spike/s9.tsx` | `protocol-S9.md` 3.8, 3.9; `protocol-S8.md` 2.3 (end) |
| `features/spike/s11Intents.ts`; `app/spike/s11.tsx` | `protocol-S11.md` section 3 |
| `app/_layout.tsx`, B2 edits: a third `SHEET_SCREENS` entry `spike/s3-sheet`; `useS11Intents();` after `useSiriImport();`; `useSpikeQuickAction();` after `useFilingReminder();` | merged array in `protocol-S3-keyboard.md` 3.6; `protocol-S11.md`; `protocol-S9.md` 3.8 |

Not in worktree B: `app/spike/s5.tsx`, `s6.tsx`, `s10.tsx`, `s13.tsx`, `blank.tsx` (worktree A). S5 may be added
to B2 as well if today's dev client shows `module=false` (then S5 runs on the candidate build).

### 4.3 `app/spike/index.tsx` (deep link `gas-anesthesia://spike`)

```tsx
/** SPIKE index (C0b, throwaway). Plain links to every spike route; a route this tree lacks shows the unmatched screen. */
import React from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { useRouter, type Href } from "expo-router";

const LINKS: [string, string][] = [
  ["S1 engine probe", "/spike/s1"],
  ["S1 mount cycles (30)", "/spike/s1?cycles=30"],
  ["S2 bars: root stack", "/spike/s2?bg=none&edge=soft&crisis=own"],
  ["S2 bars: Library tab", "/library/spike-s2?bg=none&edge=soft&crisis=own"],
  ["S2 bars: OR tab", "/or/spike-s2?bg=none&edge=soft&crisis=own"],
  ["S3 sheet: the page under it", "/spike/s3"],
  ["S3 keyboard: sticky footer", "/spike/s3kc?footer=sticky"],
  ["S3 keyboard: handler footer", "/spike/s3kc?footer=handler"],
  ["S4 zoom: root stack", "/spike/s4?zoom=1&card=plain"],
  ["S4 push control", "/spike/s4?zoom=0&card=plain"],
  ["S4 zoom: Library tab", "/library/spike-s4?zoom=1&card=plain"],
  ["S4b menu: public route", "/spike/s4b"],
  ["S4b menu: private route (Log)", "/log/spike-s4b"],
  ["S5 glass toast (worktree A)", "/spike/s5?mode=glass&scheme=app"],
  ["S6 numerals (worktree A)", "/spike/s6"],
  ["S7 widgets and Live Activity", "/spike/s7"],
  ["S8 share-in", "/spike/s8"],
  ["S9 gas-system", "/spike/s9"],
  ["S10 recap image (worktree A)", "/spike/s10"],
  ["S11 app intents", "/spike/s11"],
  ["S12 launch readout", "/spike/s12"],
  ["S13 lists: FlatList, cases (worktree A)", "/spike/s13?list=flat&data=cases"],
];

export default function SpikeIndex() {
  const router = useRouter();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#FFFFFF" }} contentContainerStyle={{ padding: 16, gap: 4 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "700" }}>
        C0b spikes (throwaway build, synthetic data)
      </Text>
      <Text testID="spike-bundle" style={{ fontSize: 13 }}>{`bundle label: ${process.env.EXPO_PUBLIC_SPIKE_BUNDLE ?? "unset"}`}</Text>
      {LINKS.map(([title, href]) => (
        <Pressable key={href} accessibilityRole="button" onPress={() => router.push(href as Href)} style={{ minHeight: 48, justifyContent: "center" }}>
          <Text style={{ fontSize: 17, color: "#006D66" }}>{title}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
```

It imports nothing but React Native and expo-router, so it adds no package to a `today` or `legacy` bundle. Not
compiled. The same file serves worktree A.

## 5. Build and run order

### 5.0 Before anything is built: keep today's binary

```sh
APP_ID=app.rork.anesthassist-medical-suite.dev
PRO=2599DBB5-369A-4868-B6E3-AF52C120ABA5; SE=4C711ACD-0141-4787-8F87-EE298B4361A5; MAX=F4E203EA-E1C5-42AE-9F9A-46C4D268348D
for U in $PRO $SE $MAX; do xcrun simctl boot $U 2>/dev/null; xcrun simctl listapps $U | grep -c "$APP_ID"; done   # which devices hold today's dev client
mkdir -p $OUT/head-app && cp -Rc "$(xcrun simctl get_app_container $PRO $APP_ID app)" $OUT/head-app/     # reinstall later with: xcrun simctl install <udid> $OUT/head-app/<Name>.app
```

Then, on today's binary: the lead's native baseline at HEAD (three devices) and all of worktree A (section 7).
iPhone 18 Pro Max was Booted when I listed devices (someone or something is using it); the motion checker saw Gas SE
Booted earlier. Check before driving either.

### 5.1 Before prebuild (seconds to minutes, tree at B1)

```sh
cd $B/expo
npx expo-modules-autolinking resolve -p apple --json | grep -n -A8 '"gas-system"'    # pod GasSystem, GasSystemModule, GasSystemAppDelegateSubscriber
APP_VARIANT=development npx expo config --type introspect > $OUT/introspect.txt 2>&1; tail -5 $OUT/introspect.txt   # a plugin that throws shows here, before ios/ is touched
ls widgets/GasSpikeWidget.tsx app-intents/AppIntentsSetup.swift modules/gas-system/ios/spike/board-01.png
```

S1's exports (bytes, source maps, web) for `today`, `legacy`, `legacy-stub` and `reanimated` are made now, from B1,
through the queue (`protocol-S1.md` 4.1). They need no build.

### 5.2 Prebuild, then checks on the generated project (no compile yet)

```sh
zsh $R/scratch/ultracode/heavy.sh "cd $B/expo && APP_VARIANT=development npx expo prebuild -p ios --clean 2>&1 | tee $OUT/prebuild.log"
git -C $B diff --stat -- expo/package.json           # prebuild can change dependency versions (it has --skip-dependency-update); expect no change
grep -n "RNWorklets (\|RNReanimated (\|react-native-keyboard-controller (" ios/Podfile.lock          # 0.13.3, 4.7.1, 1.22.7
cat ios/Podfile.properties.json                      # expo.inlineModules.watchedDirectories: ["app-intents"]
xcodebuild -list -workspace ios/Gasdev.xcworkspace 2>&1 | tee $OUT/xcode-list.txt   # Gasdev, ExpoWidgetsTarget, expo-sharing-extension; no "member of more than one group"
grep -A4 "application-groups" ios/Gasdev/*.entitlements ios/ExpoWidgetsTarget/*.entitlements ios/expo-sharing-extension/*.entitlements   # the .dev group, once, in each
grep -c "gasTextPayload" ios/expo-sharing-extension/ShareIntoViewController.swift     # 2
plutil -p ios/expo-sharing-extension/Info.plist | grep -E "MainTargetUrlScheme|CFBundleDisplayName|NSExtensionActivation"   # a string; "Gas"; text only
plutil -p ios/Gasdev/Info.plist | grep -E "gas-anesthesia|rork-app|UIApplicationShortcutItemType|CFBundleTypeName|NSSupportsLiveActivities|ExpoShareIntoAppGroupId|UIDesignRequiresCompatibility"
grep -n "AppIntentsSetup\|OpenSpikeIntent\|AppShortcuts" ios/Gasdev.xcodeproj/project.pbxproj | head
# The widget extension's two scripts, by hand, before xcodebuild (protocol-S7.md step 3): this is where expo/expo#54914 shows.
/usr/bin/time -p node node_modules/expo-widgets/scripts/build-bundle.mjs "$PWD" ios 2>&1 | tee $OUT/widgets-bundle.log
/usr/bin/time -p node node_modules/expo-widgets/scripts/build-layout-registry.mjs "$PWD" ios 2>&1 | tee $OUT/widgets-registry.log
```

If the registry script ends with `__d is not defined`: record it, apply upstream PR 54915's change in
`node_modules/expo-widgets/layout-registry.metro.config.js` (in `isFileSpecifier`, also true when the name starts
with `metro:`; the package is new in B, so the file is not hard-linked to the main tree), run again, record both.
The scheme name `Gasdev` is today's (`expo/ios/Gasdev.xcworkspace`); confirm it in the `-list` output.

### 5.3 The Debug dev client (the build nine spikes use)

```sh
zsh $R/scratch/ultracode/heavy.sh "cd $B/expo && APP_VARIANT=development npx expo run:ios --scheme Gasdev --device $PRO --no-bundler 2>&1 | tee $OUT/run-ios.log"
```

Flags read from `npx expo run:ios --help`: `--no-bundler` (no Metro), `--scheme` (three schemes exist after
prebuild; without it the CLI may ask), `--device`, `--configuration` (default Debug). It installs on iPhone 17 Pro.
Copy the product aside and install it on Gas SE by hand (not on iPhone 18 Pro Max yet):

```sh
mkdir -p $OUT/debug-app && cp -Rc "$(xcrun simctl get_app_container $PRO $APP_ID app)" $OUT/debug-app/ && xcrun simctl install $SE $OUT/debug-app/*.app
```

If the build fails: section 6. Read the log for `GasSystem` first, then for the first `error:` line and the target
it names.

### 5.4 Metro for the Debug build (two worktrees must not share ports)

The protocols say `npm run sim:metro`; that script takes port 8081 and starts the mock ACGME server on 8137, so two
worktrees collide. Use one mock server and explicit ports:

```sh
(cd $R/expo && npx tsx scripts/mock-acgme-serve.ts) &                 # once; note its pid and stop only that pid
ENVV="EXPO_PUBLIC_ACGME_MOCK_ORIGIN=http://127.0.0.1:8137 APP_VARIANT=development EAS_BUILD_PROFILE=development"
# worktree A, today's binary:                (cd $A/expo && env $ENVV npx expo start --dev-client --clear --port 8081)
# worktree B, default (legacy engine):       (cd $B/expo && env $ENVV npx expo start --dev-client --clear --port 8082 2>&1 | tee $OUT/metro-8082.log)
# worktree B, reanimated (S3 keyboard part): (cd $B/expo && env $ENVV GAS_MOTION_ENGINE=reanimated GAS_SPIKE_BUNDLE=reanimated EXPO_PUBLIC_SPIKE_BUNDLE=reanimated npx expo start --dev-client --clear --port 8084)
# point a device at a server (scripts/native-check.sh:24):
xcrun simctl openurl $PRO "exp+anesthassist-medical-suite://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8082"
```

The variables are the ones `sim:metro` sets (`expo/package.json`). No simulator ever loads the real ACGME host.

### 5.5 The Release configuration (S1 simulator part, S12, S3's K12 and timing checks)

From the **same prebuild**, tree still at **B1**. `expo/ios/.xcode.env.local` holds only `export NODE_BINARY=...`
after a prebuild; append, per bundle (`protocol-S1.md` 4.2):

```sh
cat >> $B/expo/ios/.xcode.env.local <<'EOF'
export APP_VARIANT=development
export EXPO_PUBLIC_ACGME_MOCK_ORIGIN=http://127.0.0.1:8137
export GAS_MOTION_ENGINE=legacy
export GAS_SPIKE_BUNDLE=today
export EXPO_PUBLIC_SPIKE_BUNDLE=today
EOF
zsh $R/scratch/ultracode/heavy.sh "cd $B/expo && xcodebuild -workspace ios/Gasdev.xcworkspace -scheme Gasdev -configuration Release -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath $OUT/dd build 2>&1 | tee $OUT/release-today.log"
cp -Rc $OUT/dd/Build/Products/Release-iphonesimulator/*.app $OUT/app-today.app
```

Then change the last three lines and rebuild (incremental: only the bundle step) for `legacy`, `reanimated`, and
for K12 `reanimated` with `export EXPO_PUBLIC_SPIKE_KC=nopreload` and again `=preload`: five `.app` copies. They are
independent of the tree afterwards, so B2 can be committed once they exist. This is a second full native compile
(Release), separate from 5.3: the lead's call (section 9 item 1).

### 5.6 Order of work

| Step | Tree | What | Devices |
|---|---|---|---|
| 1 | A | S1 `head` export first (untouched checkout), then A's spikes (section 7) and the lead's native baseline, all on today's binary | SE, Pro, Pro Max |
| 2 | B1 | sections 1 to 4.1; S1 exports (4.1 of its protocol); 5.1, 5.2 | none |
| 3 | B1 | Debug build (5.3) | Pro, then SE by `simctl install` |
| 4 | B1 | **Control for the older-binary checks:** Metro B on 8082 at B1, opened on Pro Max's **HEAD** binary: does Today open? (S7 step 12 and S11 step 10 are only judged if this is clean) | Pro Max (HEAD binary) |
| 5 | B1 | Release builds (5.5), five `.app` copies | none |
| 6 | B2 | commit the other spikes' JavaScript; restart Metro B with `--clear` | |
| 7 | B2 | S7 step 12 and S11 step 10 on the HEAD binary; then install the Debug candidate on Pro Max | Pro Max |
| 8 | B2 | the Debug rounds below | two devices at a time |
| 9 | (apps) | Release measurements, **one device at a time, nothing heavy running** | SE, then Pro, then Pro Max |

Debug rounds (one Metro on 8082 serves both devices; each column is one simulator):

| Round | iPhone 17 Pro (26.2) | Gas SE (26.2) |
|---|---|---|
| 1 | S7 step 6 **first, before Gas has been opened on this install**, then S7 steps 5, 7 to 11 (Dynamic Island) | S9a and S9b |
| 2 | S11 steps 4 to 9, then S9a and S9b | S7 steps 5 to 11 (banner only) |
| 3 | S8 4.2 to 4.6 | S2 |
| 4 | S2 | S3 (sheets), then S8 4.2 and 4.4 once |
| 5 | S3 (sheets) | S4, S4b step 1 |
| 6 | S4, then S4b | (free: start round 7's SE part) |
| 7 | S3 keyboard part K0 to K11, K13 on the reanimated Metro (8084) | the same |

iPhone 18 Pro Max (27.2), after step 7, alongside rounds 3 to 7: S8 4.2 to 4.6 (the open-the-app step is the
version-sensitive one), S9 one run of each half, S2, S3, S4, S4b, S3 keyboard K1, K2, K4, K6; S11 steps 5 to 7 only
if time allows.

Between spikes on one device, put back what the spike changed: `xcrun simctl ui $U appearance light; xcrun simctl
ui $U content_size large; xcrun simctl ui $U increase_contrast disabled`; Reduce Motion, Reduce Transparency and
Bold Text off in Settings; the app lock's timeout as it was (S3 step 9 and S4b step 5 set 1 minute); widgets
removed and activities ended (S7 step 14); S8 mode back to `file` and "Clear only".

Release measurements (step 9): installing a Release `.app` replaces the Debug app on that device, data kept;
reinstall `$OUT/debug-app/*.app` afterwards if Debug work remains there. Per device: `today`, `legacy`,
`reanimated` through `protocol-S1.md` 4.2 steps 4 to 6 and `protocol-S12.md` section 4 (S12's second set on one
bundle), then the two K12 apps, then K1, K4 and K5 of the keyboard part on the `reanimated` app. A second
simulator launching, an export or a browser in the queue moves launch numbers: nothing else runs during a set.

Delete as soon as the numbers are written (rules block 30): `$A/expo/node_modules` after step 1; `$OUT/dd` and the
`.app` copies after step 9; `$B/expo/node_modules` and `$B/expo/ios/Pods` at the end. Check `df -h
/System/Volumes/Data` before 5.3 and before 5.5; DerivedData for the Debug build goes to the default folder in
`~/Library/Developer/Xcode/DerivedData`, and its size for this stack is not known.

## 6. If the one build does not compile: what to drop, in order

First read the log: the failing target or pod decides, and a fault in **our** Swift (`GasSystem`) is fixed, not
dropped. The order below is for a failure that does not point at one of ours, alpha pieces first. After each
change: `prebuild --clean` again, the checks of 5.2, build again; write the first `error:` line of each attempt
into the result word for word. Everything dropped is recorded as "S<n>: not run, build failure in <pod>", never as
a no-go on the spike's own question.

| # | Drop | How | What is lost | What still runs |
|---|---|---|---|---|
| 0 | nothing: fix | `GasSystem` compile errors (`p_starttime` spelling per the comment in the merged file; the Vision or subscriber code) | | all |
| 1 | `expo-app-intents` and inline modules | `npm uninstall expo-app-intents`; remove the plugin entry and `experiments.inlineModules`; delete `app-intents/` | S11 | all others. B1 holds no S11 JavaScript, so nothing else changes |
| 2 | the share extension (receive side) | in `app.config.ts` make the default export `withUniqueGroupFileRefs(withReleaseTrim({...}))` (no `withShareIn`); keep the `expo-sharing` package (send side) | S8 | all others; the three `shareIn*` functions stay and return empty values. Take this step **before** step 1 if `xcodebuild -list` reports "member of more than one group" or the error is in `expo-sharing-extension` |
| 3 | `initialLayout` only | remove the key from the `GasSpikeWidget` entry | the first-layout part of S7 (a blank tile until Gas has run) | the rest of S7. Only if the registry script fails even with PR 54915's change |
| 4 | `expo-widgets` | `npm uninstall expo-widgets`; remove the plugin entry; delete `widgets/` | S7 | all others (`@expo/ui` stays: `expo-app-intents` and S1's probes use it) |
| 5 | `react-native-keyboard-controller` | `npm uninstall`; remove its imports from `spike/probe.reanimated.tsx`, `spike/root.reanimated.tsx`, `spike/s3kc.reanimated.tsx` | S3's keyboard part (a no-go on build grounds, upstream #1302) | S1's `reanimated` row, marked "without keyboard-controller" |
| 6 | `expo-speech-recognition` | `npm uninstall`; remove the plugin entry | nothing measured in C0b | all |
| 7 | precompiled modules, then `expo-image` | first `EXPO_USE_PRECOMPILED_MODULES=0` in the environment of prebuild's pod install (the Podfile honours a value already set, `expo/ios/Podfile:21-24`); a launch crash with "Symbol not found" points here (`expo/expo#46880`). Then `npm uninstall expo-image` and take `Image` out of the two probes | part of S1's `legacy` and `reanimated` content (say so) | all |
| 8 | parts of `gas-system` | the Vision function (S9b), then the subscriber and the plist items (S9a); keep the two launch functions | S9b, then S9a | S1 and S12 keep their readout |
| 9 | `@expo/ui` | only once 1 and 4 are gone: `npm uninstall @expo/ui`; take it out of the two probes | S1's `legacy` row loses its content | S1 `today` against `reanimated`, S12 |
| 10 | the package moves themselves | back to HEAD's `expo`, `expo-router`, `expo-linking` | the candidate is no longer the plan's | a finding for C1.0 in itself |

A sensible stop: three drops without a build, then report what the logs say rather than keep cutting.

## 7. What runs on today's stack with no native change (worktree A)

Setup: `git -C $R worktree add $A -b wt/c0b-A HEAD`; `cp -al $R/expo/node_modules $A/expo/node_modules`. **Do not
change `react-native-worklets` or `react-native-reanimated` here**: today's dev client holds the 0.13.0 pod, and the
JavaScript-to-native version check runs only in development and compares major.minor only. Metro A as in 5.4
(port 8081). All on today's dev client, before any candidate `.app` is installed on that device.

| Spike | Needs exactly | Devices | Protocol |
|---|---|---|---|
| S1 (bytes and web parts) | the `head` iOS export with source maps and the web export, made from the untouched checkout **before** any file is added or installed in A; `by-package.js` in scratch; the six pinning test files run once (`npx tsx --test …`, six single files); the five alternating `perf-check.js` rounds need B's three web exports too, and `NODE_PATH=$R/expo/node_modules` | none | `protocol-S1.md` 1, 3.8, 4.1 |
| S5 | `app/spike/s5.tsx` (fixed to read its query every render); today's binary must hold the `ExpoGlassEffect` pod (the page's first line says `module=true`; `expo/ios/Podfile.lock:143` lists it); `$P/tools/contrast.py`; Settings switches by hand or the simulator tool | Pro, Pro Max, SE | `protocol-S5.md` |
| S6 | `app/spike/s6.tsx`; Metro's output kept with `tee` (the `[S6]` lines are the data); Bold Text in Settings for one run | SE, Pro, Pro Max | `protocol-S6.md` |
| S10 | `app/spike/s10.tsx` (variant C now has its own `Svg`; one run per mount); `react-native-svg` 15.16.0 and `expo-file-system` are already linked; PNGs pulled from the data container and read with `sips` | SE, Pro | `protocol-S10.md` |
| S13 | `npx expo install @shopify/flash-list` in A only (resolves to 2.3.3; JavaScript only); `app/spike/s13.tsx` and `app/spike/blank.tsx`; `scroll-check.js` in scratch; `tsc`, the web export and two script runs through the queue; for the simulator part a second Metro in production mode on its own port (`npx expo start --dev-client --no-dev --minify --port 8083`), run after S5, S6 and S10 so only one Metro of A is up at a time | web; SE, Pro; Pro Max for N1 and N4 | `protocol-S13.md` |

Two at a time: S10 on SE with S6 on Pro, then swapped, then S6 on Pro Max; S5 on Pro with S13's simulator part on
SE, then swapped (S13 needs its own Metro, so point only that device at 8083), then S5 on Pro Max. The queue runs
two heavy jobs at a time: A's exports and B's install and exports share it.

S2 may also get a first pass on today's dev client (expo-router 58.0.35; the checker found the 20 cited files
identical to 58.1.2 but for one line), but its result of record is on the candidate.

## 8. Remaining risks

Build and install:

1. **Widget layout registry** (`expo/expo#54914`, open; fix PR 54915 not merged, +6 −1 lines). The cause the issue
   names is in this tree (Metro 0.88.2's `metro:` specifier, a registry config that empties non-file specifiers).
   Likely to fail as read; not run. A patch in `node_modules` is something the owner's EAS build would need too.
2. **Xcode 27.2 with two extension plugins** (`#52987`; fixed on Expo's `main`, not in 58.0.25 or `sdk-58`).
   `withUniqueGroupFileRefs` is a port of the fix; whether it suffices is seen at `xcodebuild -list`.
3. **Hoisting** (`#55393`): the widget bundle step needs `@expo/spawn-async` and `resolve-workspace-root`, which
   resolve today only because npm hoists them. The larger install can move them.
4. **Uncompiled Swift**: `gas-system` (only `QuickActionStore.swift`, the two S12 helpers and two shapes were
   typechecked, each alone), three inline-module files, and a regex patch to an Expo template that throws when its
   anchors move.
5. **`expo-app-intents`**: alpha, Swift 6.0 pod, on experimental inline modules.
6. **`react-native-keyboard-controller` and Swift concurrency** (upstream #1302, reported under Xcode 26; Xcode here
   is 27.2, untested).
7. **Precompiled modules** are on by default in this Podfile and `expo-image` ships prebuilt frameworks
   (`expo/expo#46880`, a dyld crash at launch from an ABI mismatch, filed on SDK 56). The install moves
   `expo-modules-core` from 58.2.3 to 58.2.4.
8. **App Group entitlement written by two plugins through two different objects** (2.2): the merge was read, the
   result was not. And App Group containers on a simulator without provisioning were not read by anyone.
9. **`expo install` edits `app.json`**, and prebuild can edit `package.json`: both are checked by `git diff` in
   the commands above.
10. **Hard-linked `node_modules`**: npm replaces package folders, but any tool that edits a file in place under a
    linked package would change the main tree's copy too. The one planned in-place edit (PR 54915's change) is in a
    package that exists only in B.
11. **Disk**: 33 GiB free; two `node_modules`, Pods, a Debug and a Release DerivedData. Sizes unknown.

Measurement:

12. **S1 tree purity** (section 0): any spike file added to B1 later re-spoils `today` and `legacy`. S1's two
    greps per label (Reanimated and Worklets sources) are the guard; `legacy` is expected to show Worklets through
    `@expo/ui`.
13. **S1's "today" is not HEAD**: it is the candidate tree with no new import. HEAD's own bundle is measured for
    bytes and web only; a cold start of HEAD's bundle would need a Release build of HEAD.
14. **Simulator numbers rank, they do not decide**: launch and footprint are Mac numbers; the go rule is a phone
    check. Open upstream memory issues on exactly this pair (Reanimated #11145, #10924) make footprints drift.
15. **Older-binary checks are confounded** by the rest of the candidate JavaScript (expo-router 58.1.2 on a 58.0.35
    binary); the B1 control decides whether they can be judged at all.
16. **S4 on a dev client** (`expo/expo#43253`): the zoom's dismiss gesture may not animate in the Debug build. The
    Release `.app` of 5.5 holds no S4 route (B1). Judging it needs a sixth Release bundle made from B2, which is
    not one of the measured ones: the lead's call.
17. **S8 rests on a patch** and its spy now leaves out one file by name (`tmp/ReactNativeDevBundle.js`); the
    protocol makes the run prove that file holds no probe. The protection class cannot be seen on a simulator.
18. **Dictation cannot be judged on the iOS 27.2 simulator** (jamsch/expo-speech-recognition #145); nothing in C0b
    depends on it.
19. **Proposed numbers**: the plan gives numbers only for the engine. Every other pass rule carries numbers its
    author proposed; they are to be accepted or changed before the runs, not after.
20. **iOS 18**: every such step is open; S4's lowest version is iOS 18.
21. **Search coverage** of the upstream trackers was cut by GitHub's quota for Reanimated; the issue lists are a
    floor.

Rules:

22. S2's `or/spike-s2` shows a header Crisis in the OR tab (D-74 forbids it in the product) and S8's mode `stock`
    puts the synthetic probe into `UserDefaults` on purpose. Both are throwaway; neither may be copied into a unit.
23. The Release bundle would point at the real ACGME host if built without the mock origin; 5.5 exports it.

## 9. Choices that are the lead's or the owner's, each with a safe default

| # | Choice | Whose | Default taken in this plan |
|---|---|---|---|
| 1 | Two compiles (Debug and Release) of the one prebuild, or Release only (every JavaScript fix then costs a bundle rebuild, and the older-binary checks still need Metro) | lead | both, Debug first |
| 2 | Move `expo-dev-client`, `expo-notifications`, `expo-splash-screen` to 58.1.5's pins with `expo`, or leave them | lead | move them (one consistent native set); leave `typescript` and `@types/react` alone |
| 3 | Reading of "+1.2 MB" for iOS bytecode: 1,200,000 or 1,258,291 bytes | lead (the plan is the owner's text) | the stricter 1,200,000; report bytes |
| 4 | Accept, or change, each protocol's proposed numbers before its run | lead | as proposed |
| 5 | Share-in at the cost of a carried patch to an experimental template, or S8 recorded as no-go from source and the extension left out of the build | owner (lead for the spike) | build and measure the patched hand-off; the cost is stated in the result either way |
| 6 | The microphone and speech sentences | owner | placeholder sentences in the throwaway build only; nothing ships |
| 7 | `expo-image`'s `disableLibdav1d` (drops the AV1 decoder; saving not measured) | owner at C1.0 | not set |
| 8 | Reanimated 4.7.2 and Worklets 0.13.4 (newer patches, off Expo's exact pins) | owner at C1.0 | Expo's pins, 4.7.1 and 0.13.3 |
| 9 | If the registry script needs PR 54915's change: carry a patch (a new dev dependency such as `patch-package`), ship no `initialLayout` in 2.0, or wait for a 58.0.x fix | owner | measure with the change applied by hand in B; decide after S7 |
| 10 | `react-native-view-shot@6.1.1` in the candidate | lead | only if S10 has failed or not run when B is installed |
| 11 | A sixth Release bundle for S4's dismiss animation | lead | not made; S4 records "dismiss not judged on a dev client" if it does not animate |
| 12 | Whether the legacy engine rule should also answer `@expo/ui`'s require of Worklets | owner with C3.1 | measured both ways in S1; the default bundle leaves it unanswered |
| 13 | Installing an iOS 18 runtime ("Gas 18") | owner | not installed; iOS 18 steps open |
| 14 | `CFBundleDocumentTypes` in this build | lead | in (config only; nothing measures it) |

## 10. What I changed in the protocols (the checker wins; originals in `$P/.orig/`)

| File | Change |
|---|---|
| `protocol-S1.md` | second assertion for Worklets sources and the `GAS_LEGACY_STUB_EXPO_UI` switch; `NODE_PATH` on `perf-check.js`; the tree rule (no other spike's JavaScript); `APP_VARIANT` and the mock origin in `.xcode.env.local`; Release is its own compile; timings one device at a time; both readings of 1.2 MB |
| `protocol-S13.md` | "Push another screen" goes to a new plain route `spike/blank` (`/about` is a redirect); the script waits for it; N6 reworded; 16 chapter headers plus "Other" |
| `protocol-S3-keyboard.md` | K12 through `gas-spike-engine/root` (new 3.7) with `EXPO_PUBLIC_SPIKE_KC`; the route skips its own provider when the root has one; one merged `SHEET_SCREENS` array for both S3 files |
| `protocol-S3.md` | Link B described as it behaves (replaces the sheet); Link B2 added (the app's real `dismissTo` into the tabs); pointer to the merged array; the bounce-guard note |
| `protocol-S4.md` | the push control no longer re-marks the time; a twin of the list under the Library tab and step 9b |
| `protocol-S5.md` | `mode`, `scheme`, `entry` read from the query on every render, shown in the first line; 16-pt body text; the rule in code is the spike's, not the plan's; the contrast tool is an upper bound; Podfile line |
| `protocol-S6.md` | `fontVariant` typed as `FontVariant[]` (exported by react-native's types, read today) |
| `protocol-S7.md` | `--save-exact`; issue 54914 worded as likely, with the real layout; `forceRedact` on the activity and a banner step; a control before step 12; `CI=1` |
| `protocol-S11.md` | `.result()` and `authenticationPolicy` are in the package; step 12 replaced; a control before step 10; the root-hook hint |
| `protocol-S8.md` | probe token built at run time; the spy limited to Gas's group, data, own extension and the device preferences, the cached bundle left out by name and shown empty; other apps' hits listed apart; two cites |
| `protocol-S9.md` | expected board lines built at run time; the grep leaves the cached bundle out by name and shows it empty; output under scratch; `.shortcutItem` as the default |
| `protocol-S10.md` | what "no options" really passes; variant C on its own `Svg`; one run per mount; an empty or crashing B is the "never drawn" result |
| `protocol-S12.md`, `protocol-S2.md` | notes only (nothing was found wrong) |
| `protocol-S4b.md` | unchanged |

None of the edited code was compiled or run.

## 11. Not read, not done (by me)

- No install, dry run, `tsc`, eslint, export, prebuild, build or simulator step. The scripts under `$P/config/`
  were run only in their report and dry modes, against the repository's files, writing nothing.
- Whether npm keeps a range such as `~58.1.2` as typed when the CLI passes it through (hence `set-deps.js
  --normalise`); whether `cp -al` behaves on this Mac as CLAUDE.md says; whether `expo run:ios` runs `pod install`
  again; DerivedData sizes.
- The final entitlements file with both plugins; App Group behaviour on a simulator; whether iOS lists an app's own
  share extension in a sheet that app opened.
- What `expo prebuild` changes in `package.json` on this tree.
- Whether `expo-router` 58.1.2's JavaScript imports `@expo/ui` (an optional peer); S1's by-package table shows it.
- Apple's required-reason list for `sysctl` (process start), Apple's pages on widget redaction, StandBy and App
  Intents modes, keyboard-controller's compatibility page, gesture-handler's release notes 3.4.0 to 3.5.2: as the
  family agents and checkers left them.
- The SF Symbol names of the four quick actions.
