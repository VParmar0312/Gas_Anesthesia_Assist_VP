# B1 report: worktree B at the stack plan's B1, ready for the lead's prebuild

24 Dec 2026, subagent of the C0b lead. Verdict: **not decided** (no build, no simulator step was run here).
Tree: `scratch/ultracode/wt/c0b-B` (branch `wt/c0b-B`, HEAD 7c557530, nothing
committed). Main checkout: `git status --porcelain` prints 0 lines after the work; its `node_modules` still holds
expo 58.1.4, expo-router 58.0.35, Worklets 0.13.0 and no `@expo/ui`.
Paths below: `B` = that worktree's `expo/`, `P` = `scratch/ultracode/c0b/prep`, `OUT` = `scratch/ultracode/c0b/b`,
`S1` = `scratch/ultracode/c0b/spikes/S1`. Mac: Xcode SDK iPhoneSimulator27.2, Swift 6.4.2, node and npm as installed.

## 0. One screen

- Install: no `ERESOLVE`, no `EOVERRIDE`, no flag used. Both `npx expo install` calls **exit 1 after npm finished**:
  the CLI cannot add plugin entries to a dynamic config ("Cannot automatically write to dynamic config at:
  app.config.ts"). The packages are installed; `app.json` was not touched by the CLI.
- `npx tsc --noEmit -p .`: exit 0, 0 errors, on the first run. **No spike file needed a fix.**
- The three checks of section 5.1 pass (autolinking shows `gas-system`; introspect exit 0 with no plugin error; files exist).
- S1 bytes (iOS Hermes bytecode): today 12,163,632; legacy 12,418,936; legacy-stub 12,302,372; reanimated 13,343,936.
  Reanimated minus today = **+1,180,304 bytes: inside the 1,200,000 budget by 19,696 bytes**.
- `npm test` in B: 4,163 tests, 4,131 pass, **32 fail**. Only one of the 32 is caused by the stack itself
  (`runtime-version`); none pins `package.json`, and the six files that pin the Reanimated stub all pass (55 of 55).
- Not run: prebuild, pod install, xcodebuild, any simulator step, the web first-content rounds, iOS 18, phone checks.

## 1. Commands and exit codes

Scripts are in `$OUT/scripts/`. Heavy commands went through `scratch/ultracode/heavy.sh`.

| # | Command (in `B` unless said) | Exit | Evidence |
|---|---|---|---|
| 1 | `CI=1 npx --no-install expo install --check` | 1 (eight packages listed, as the plan expected) | `$OUT/install-check-before.txt` |
| 2 | `node $P/config/set-deps.js $B/package.json --overrides` | 0 (Worklets override 0.13.0 -> 0.13.3) | `$OUT/install-a.out` |
| 3 | `npx expo install expo@~58.1.5 expo-router@~58.1.2 expo-linking@~58.0.18 expo-dev-client@~58.0.23 expo-notifications@~58.1.12 expo-splash-screen@~58.0.16 expo-glass-effect@~58.0.6 expo-keep-awake@~58.0.4 @expo/ui@~58.2.1 expo-image@~58.0.19 expo-sharing@~58.0.25 expo-store-review@~58.0.3` | **1** (both npm runs inside it ended normally; the exit is the config-write refusal, deviation 1) | `$OUT/install-1.log` |
| 4 | `npx expo install react-native-reanimated@4.7.1 react-native-worklets@0.13.3 react-native-keyboard-controller@1.22.7 expo-widgets@58.0.35 expo-app-intents@0.5.24 expo-speech-recognition@58.2.0 -- --save-exact` | **1** (same reason; "added 5 packages") | `$OUT/install-2.log` |
| 5 | `node $P/config/set-deps.js $B/package.json --normalise` | 0 ("no difference") | `$OUT/install-b.out` |
| 6 | `npm install` | 0 ("up to date, audited 875 packages") | `$OUT/install-3.log` |
| 7 | `CI=1 npx --no-install expo install --check` | 1 (only `@types/react` and `typescript` left, as expected) | `$OUT/install-check-after.txt` |
| 8 | `npm ls expo expo-router expo-linking @expo/ui react-native-reanimated react-native-worklets expo-modules-core expo-widgets expo-app-intents expo-sharing` | 0, one copy of each | `$OUT/npm-ls.txt` |
| 9 | `node -p` on the installed versions | Worklets 0.13.3, `@expo/ui` 58.2.1, Reanimated 4.7.1, keyboard-controller 1.22.7, expo-modules-core 58.2.4 | `$OUT/install-b.out` |
| 10 | `node $P/config/apply-app-json.js $B/app.json` | 0 (six additions, nothing to remove) | `$OUT/apply-app-json.txt`, `$OUT/app-json.diff` |
| 11 | `cp $P/config/metro.config.B.js $B/metro.config.js; node --check` | 0 | |
| 12 | `npx tsc --noEmit -p .` | **0, 0 errors** | `$OUT/tsc-1.log` (empty), `$OUT/tsc-files.txt` (2,835 files, the spike, widget and route files among them) |
| 13 | `node scripts/spike-s9-board.js`, then `sips` | 0; 1600 x 900 | `$OUT/board.log` |
| 14 | `npx expo-modules-autolinking resolve -p apple --json` | 0; `gas-system`: pod `GasSystem`, module `GasSystemModule`, subscriber `GasSystemAppDelegateSubscriber` | `$OUT/autolinking.json` |
| 15 | `APP_VARIANT=development npx expo config --type introspect` | 0, no plugin error | `$OUT/introspect.txt` |
| 16 | `ls widgets/GasSpikeWidget.tsx app-intents/AppIntentsSetup.swift modules/gas-system/ios/spike/board-01.png` | 0 | |
| 17 | `xcrun swiftc -typecheck` (section 5 below) | see section 5 | `$OUT/swift/` |
| 18 | Eight exports, `npx expo export --platform ios|web --output-dir $S1/<label>-<platform> [--source-maps] --clear` with each label's variables | 0 for all eight | `$S1/b1/exports.out`, `$S1/b1/export-<label>-<platform>.log` |
| 19 | `npm test` | **1** (32 failures) | `$OUT/npm-test.log`, `$OUT/test-failures.txt` |
| 20 | `npx tsx --test` on the six stub-pinning files | 0 (55 of 55) | `$OUT/test-six-stub-files.log` |

Disk: 32 GiB free before the install, 30 GiB after everything (`df -h /System/Volumes/Data`). `$S1` holds 262 MB.

## 2. `package.json` after the install

Dependencies (devDependencies unchanged):

```
@expo/ui ~58.2.1                      expo-print ~58.0.9
@expo/vector-icons ^15.0.3            expo-router ~58.1.2
@react-native-async-storage/async-storage 2.2.0   expo-secure-store ~58.0.4
@react-native-community/slider 5.2.1  expo-sharing ~58.0.25
@supabase/supabase-js 2.120.0         expo-speech-recognition 58.2.0
expo ~58.1.5                          expo-splash-screen ~58.0.16
expo-app-intents 0.5.24               expo-status-bar ~58.0.6
expo-clipboard ~58.0.4                expo-store-review ~58.0.3
expo-constants ~58.0.16               expo-symbols ~58.0.5
expo-dev-client ~58.0.23              expo-system-ui ~58.0.7
expo-document-picker ~58.0.5          expo-updates ~58.0.25
expo-file-system ~58.0.17             expo-widgets 58.0.35
expo-font ~58.0.12                    lucide-react-native 0.544.0
expo-glass-effect ~58.0.6             react 19.3.0, react-dom 19.3.0, react-native 0.88.2
expo-haptics ~58.0.8                  react-native-gesture-handler ~3.3.0
expo-image ~58.0.19                   react-native-keyboard-controller 1.22.7
expo-keep-awake ~58.0.4               react-native-reanimated 4.7.1
expo-linking ~58.0.18                 react-native-safe-area-context ~5.11.1
expo-local-authentication ~58.0.3     react-native-screens ~4.31.0
expo-notifications ~58.1.12           react-native-svg 15.16.0
                                      react-native-url-polyfill 4.0.0, react-native-web ~0.21.4,
                                      react-native-webview 14.0.1, react-native-worklets 0.13.3
```

Overrides: `postcss 8.5.28`, `eslint-plugin-react-hooks 7.1.1`, `react-native-reanimated 4.7.1`,
`react-native-worklets 0.13.3`.

Lockfile, against HEAD (`$OUT/lock-changes.txt`): 28 versions changed, 9 packages added, 1 removed. Beyond the
named moves: `expo-modules-core` 58.2.3 -> 58.2.4, `expo-modules-autolinking` 58.1.0 -> 58.1.1, `expo-dev-launcher`
58.1.0 -> 58.1.1, `@expo/cli` 58.1.26 -> 58.1.27, `@expo/config-plugins` 58.0.14 -> 58.0.15, `@expo/prebuild-config`
58.0.21 -> 58.0.22, `@expo/metro-config` 58.0.28 -> 58.0.29, `@expo/inline-modules` 0.2.11 -> 0.2.12,
`babel-preset-expo` 58.0.31 -> 58.0.32 (a devDependency inside its `~58.0.29` range). Added: `@expo/ui`,
`expo-app-intents` (+ its own `commander` 12.1.0), `expo-image`, `expo-sharing`, `expo-speech-recognition`,
`expo-store-review`, `expo-widgets`, `react-native-keyboard-controller`.

## 3. `app.json` diff

`$OUT/app-json.diff` (103 lines). Only additions; the script's `JSON.stringify` kept the file's existing layout.

- `expo.ios.infoPlist`: `UIApplicationShortcutItems` (four) and `CFBundleDocumentTypes` (plain text, `Alternate`).
- `expo.plugins`: `expo-widgets` (two spike widgets), `expo-app-intents`, `expo-speech-recognition` (two sentences).
  Plugin list now: expo-router, expo-font, expo-local-authentication, expo-splash-screen, expo-widgets,
  expo-app-intents, expo-speech-recognition. No `expo-sharing`, no `expo-image`.
- `expo.experiments.inlineModules.watchedDirectories`: `["app-intents"]`.
- Unchanged: bundle identifier, both schemes, `runtimeVersion`, `updates`.

What introspect shows for the development variant (`$OUT/introspect.txt`): bundle ID
`app.rork.anesthassist-medical-suite.dev`; one App Group `group.app.rork.anesthassist-medical-suite.dev`, **listed
once** in the app's entitlements (both the config-level object and the mod result) and once in each extension's;
`aps-environment` is absent from the mod result (the release trim still runs last); `ExpoWidgetsAppGroupIdentifier`
and `ExpoShareIntoAppGroupId` both hold that group; both schemes are in `CFBundleURLSchemes`;
`expo.inlineModules.watchedDirectories` is `["app-intents"]`. Introspect does not run dangerous mods, so the S8
patch of `ShareIntoViewController.swift` has **not** been exercised: prebuild is its first run.

## 4. Files in B (nothing committed)

Changed: `app.config.ts`, `app.json`, `app/(tabs)/today/index.tsx`, `app/_layout.tsx`, `metro.config.js`,
`package.json`, `package-lock.json`.
New: `modules/gas-system/` (config, podspec, three Swift files, `ios/spike/board-01.png`), `widgets/` (three),
`app-intents/` (three Swift), `spike/` (`launch.ts`, three probes, two `s3kc`, two `root`), `types/spike.d.ts`,
`app/spike/` (`index.tsx`, `s1.tsx`, `s12.tsx`, `s3kc.tsx`), `scripts/spike-s9-board.js`.
No B2 file was added. No `ios/` folder exists in B (prebuild makes it).

Code was copied from the protocols' fenced blocks by script (line ranges), unchanged. `SHEET_SCREENS` is the B1
array of two (`capture`, `spike/s3kc`); the third entry (`spike/s3-sheet`) is B2's.

## 5. Swift, without a build

`xcrun swiftc -typecheck -sdk iPhoneSimulator27.2.sdk -target arm64-apple-ios16.4-simulator`, logs in `$OUT/swift/`.

| File | Checked how | Result |
|---|---|---|
| `QuickActionStore.swift` | alone, as is | exit 0 (Swift 5 mode, which the podspec's `swift_version 5.9` selects). In Swift 6 mode: 1 error, `static property 'shared' is not concurrency-safe` (`qas6.txt`). It matters only if the pod were ever built in Swift 6 mode |
| `GasSystemModule.swift` | **cannot be checked alone** (imports ExpoModulesCore). A stand-alone copy was made by script: the bodies of the five S8/S9 closures as plain methods, `bundledImage`, and the two S12 helpers, with a stub `Exception` (`module-bodies.swift`) | exit 0. `info.kp_proc.p_starttime` is the spelling the SDK took. Not checked: `Module`, `Name`, `Events`, `Function`, `AsyncFunction`, `OnStartObserving`, `sendEvent`, and the `Self.` calls inside the closures |
| `GasSystemAppDelegateSubscriber.swift` | **cannot be checked alone** (base class from ExpoModulesCore). Checked with a stub base class plus `QuickActionStore.swift` (`subscriber-stub.swift`) | exit 0, no warning at the 16.4 target. Not checked: that the two method signatures match the real `ExpoAppDelegateSubscriber` protocol |
| `app-intents/AppShortcuts.swift` | with a stub `OpenSpikeIntent` (the real one imports ExpoAppIntents), Swift 6 mode | exit 0 |
| `app-intents/AppIntentsSetup.swift`, `OpenSpikeIntent.swift` | **not checked**: both import ExpoAppIntents (and ExpoModulesCore) | first build is the test |

## 6. `tsc`

`npx tsc --noEmit -p .` (TypeScript 5.9.3): exit 0, no error, first run. Fixes to spike files: **none**.
`--listFiles` confirms the run covered every spike, widget and spike-route file and the new packages' types
(374 files from Reanimated, keyboard-controller, `@expo/ui` and `expo-widgets`).

## 7. Tests in B (`npm test`, once): 32 failures of 4,163

Full list with file, line and first error line: `$OUT/test-failures.txt`. By cause:

| Cause | n | Tests |
|---|---|---|
| **The stack itself** (packages, app.json, app.config.ts, local module) | 1 | `tests/runtime-version.test.ts:139` "the native inputs are the ones recorded for this runtime string": hash is now `b224ca4b…e3d10`, recorded `cae5eba5…c73c` |
| **S8's wrappers in `app.config.ts`**: the tests call the default export with a bare config and `expo-sharing`'s plugin throws "Config `_internal.projectRoot` isn't defined" (`withShareExtension.ts:129`) | 4 | `build-info.test.ts:43` (B-03h); `build-profile.test.ts:32` (S-113); `updates-config.test.ts:90` and `:102` |
| **The S12 import in Today** (`spike/launch.ts` imports `expo` and `react-native` for real; esbuild then fails on `react-native/index.js:27:7`). Isolated: `progress-view-s096.test.ts` is 13 of 13 with that import taken out and 10 of 13 with it (`$OUT/test-isolate-s096-*.log`; the file was put back, checksum checked) | 17 | `ends-s10:274`; `progress-ends-s542:87, :148, :226`; `progress-view-s096:57, :76, :102`; `refused-saves-s596:203`; `search-rows-s10:232`; `search-targets-s9:149`; `second-reads-s552:250`; `starting-totals-screens:240`; `unread-counts-s10:122, :166, :185, :225, :270` |
| The S12 statement placed first in `Home` | 1 | `safety-net.test.ts:291` (the crash probe must be wired first) |
| The root layout's spike edits (array of sheets, `SpikeRoot`, `Probe`) | 3 | `app-lock.test.ts:292` (non-card presentation outside a named screen, twice); `app-lock.test.ts:564` (the `/capture` form-sheet text); `safety-net.test.ts:40` (stack wrapped in the safety net) |
| Throwaway routes under `app/spike/` seen by source scanners | 6 | `app-lock.test.ts:114` (route not classified); `colour-meaning.test.ts:1052` (hex colours); `design-tokens.test.ts:51` and `text-roles.test.ts:35` (font sizes); `duo-strip-s247.test.ts:131` (scroll view); `second-tap.test.ts:74` (plain `Pressable`) |

For C1.0, what did **not** fail: nothing pins `package.json` versions; `tests/metro-reanimated.test.ts` passes on
the candidate `metro.config.js` (the default engine keeps B-06i's rule), as do `motion`, `swipe-row`,
`today-screen`, `keyboard-reveal-s138` and `capture-when-u32` (55 of 55, `$OUT/test-six-stub-files.log`). So the
package moves alone trip one pinned test: the runtime fingerprint. For C12 (share-in): wrapping the default export
with `expo-sharing`'s plugin breaks four config tests as they call it today. For C3.1 (launch readout): a readout
imported into Today breaks 17 render tests unless it goes through a module the tests can load.
No test was changed.

## 8. S1 bytes from the B1 tree

Exports: `$S1/<label>-ios`, `$S1/<label>-web`; measures: `$S1/b1/measure.txt`, `$S1/b1/measure-sources.txt`,
`$S1/b1/package-diffs.txt`. Each export log holds the resolver's line with the expected variables. `head` is the
S1-head agent's row (`$S1/RESULT-head.md`), not measured by me.

| Label | iOS Hermes bytecode, bytes | minus today | Web JS, bytes (all files) | minus today | Reanimated sources | Worklets sources |
|---|---|---|---|---|---|---|
| head (other agent) | 12,137,184 | −26,448 | 7,047,318 | −20,504 | 0 | 0 |
| today | 12,163,632 | 0 | 7,067,822 | 0 | 0 | 0 |
| legacy | 12,418,936 | +255,304 | 7,106,531 | +38,709 | 0 | 52 files, 176,887 source bytes |
| legacy-stub | 12,302,372 | +138,740 | 7,106,531 | +38,709 | 0 | 0 |
| reanimated | 13,343,936 | **+1,180,304** | 7,933,873 | +866,051 | 270 files, 853,965 source bytes | 52 files, 176,887 source bytes |

Against the +1,200,000-byte budget (the stricter reading; the plan's default), relative to `today` as the brief asks:

| Label | Difference to today | Budget left |
|---|---|---|
| legacy | +255,304 | 944,696 |
| legacy-stub | +138,740 | 1,061,260 |
| reanimated | +1,180,304 | **19,696** (under the binary reading, 1,258,291: 77,987 left) |

The protocol's own rule is "reanimated minus legacy": **+925,000 bytes** (275,000 left); against legacy-stub
+1,041,564 (158,436 left). These are export numbers, exact for this tree; the probe imports are the spike's stand-in
for what C3.1 would import, so a real kit will differ.

Source bytes by package (source maps, `by-package.js` of the S1-head agent):

| Step | Packages that account for it |
|---|---|
| head -> today (+46,309 source bytes) | expo-router +31,606 (3 files); app +14,703 (8 spike files) |
| today -> legacy-stub (+246,015) | `@expo/ui` +209,494 (113 files); expo-image +35,880 (11 files) |
| legacy-stub -> legacy (+176,887) | react-native-worklets, 52 files: loaded by `@expo/ui/swift-ui`'s own optional require |
| legacy -> reanimated (+1,073,180) | Reanimated +853,965 (270 files); keyboard-controller +149,837 (57); semver +62,581 (22); app +6,447; react-native-is-edge-to-edge +350 |

The two greps, per label (the protocol's `grep -c` on the one-line map, then `engine-assert.js`, which counts
`sources` entries):

| Label | `grep -c react-native-reanimated/src` | `grep -c react-native-worklets/src` | Reanimated source files | Worklets source files | `shims/notInstalled` in bundle |
|---|---|---|---|---|---|
| today | 1 | 0 | 0 | 0 | yes |
| legacy | 1 | 1 | 0 | 52 | yes |
| legacy-stub | 1 | 0 | 0 | 0 | yes |
| reanimated | 1 | 1 | 269 under `/src` (292 in the package) | 52 | no |

The Reanimated grep prints 1 for every label: the map is one line and gesture-handler's own source text
(`v3/detectors/ReanimatedNativeDetector.tsx`) holds the string. The source counts are the real assertion, and they
are as the protocol expects: `today` clean, `legacy` holds Worklets through `@expo/ui`, `legacy-stub` clean,
`reanimated` holds both. `today` holds only `probe.today`, `root.legacy`, `s3kc.legacy`: no other spike's
JavaScript is in the tree. `expo-router` 58.1.2 does **not** pull `@expo/ui` into `today` (0 files).
Web: `legacy` and `legacy-stub` are byte-identical in size (the `@expo/ui` require sits behind `Platform.OS === "ios"`).
A text grep of the minified web files cannot tell the bundles apart (gesture-handler's strings name both packages).

## 9. Deviations from the stack plan, with reasons

1. **`npx expo install` exits 1 (steps 3 and 4).** Not a peer or override refusal. After npm finished, the CLI
   tried to add plugin entries and stopped: "Cannot automatically write to dynamic config at: app.config.ts". The
   plan expected the opposite (that the CLI edits `app.json`). I continued, because the stop rule names ERESOLVE and
   EOVERRIDE and neither occurred; versions were read back (rows 8, 9). The first call's log also says "The Expo CLI
   appears to be running this project in another terminal window"; I started no other CLI in B.
2. Logs were written with `>` instead of `| tee`, so each command's own exit code is the one recorded.
3. `EXPO_NO_TELEMETRY=1` was set on the CLI calls. The CLI's `install` and `--check` get their version list from
   Expo's servers by design, beyond the npm registry; I did not trace which hosts were contacted.
4. Step 0 (worktree, `node_modules`) was already done by the lead (an APFS clone); not repeated.
5. `set-deps.js --normalise` found nothing to change (npm kept the ranges as typed).
6. The six-line S1 metro block was not hand-merged: `metro.config.B.js` was copied whole, as section 2.3 says.
7. Engine assertion: `engine-assert.js` (S1-head agent's) is used beside the protocol's `grep -c`, for the reason in
   section 8. `by-package.js` was reused, not rewritten.
8. The budget is reported relative to `today` (the brief) and as reanimated minus legacy (the protocol).
9. Swift: stand-alone copies with stubs were typechecked for the files that import ExpoModulesCore (section 5).
   The copies are under `$OUT/swift/`, not in the worktree.
10. One temporary edit, undone: the S12 import in Today was replaced for one single-file test run to find the cause
    of 17 failures, then the file was restored and its checksum checked (`$OUT/today.sha`).
11. Protocol code changes: **none**.

## 10. Not run

Prebuild, pod install, xcodebuild, `expo run:ios`, any simulator or device step; `protocol-S1.md` 4.1 step 5 (the
alternating web first-content rounds: they need all labels and the browser, and were not in this brief) and all of
4.2; eslint; every iOS 18 step (no runtime installed); every phone check. The S8 dangerous mod, the widget bundle and
registry scripts, and the inline-modules build have not run once.

## 11. Before prebuild the lead should know

1. **Do not read `expo install`'s exit 1 as a failed install** if it is ever re-run: it is the dynamic-config refusal.
2. **The byte budget is nearly spent**: reanimated is 19,696 bytes under today + 1,200,000. Any further import in
   the measured bundles (or a newer Reanimated) can cross it. Against `legacy`, the protocol's subtraction, 275,000 are left.
3. **Keep the tree at B1 until the five Release bundles exist.** `today` is clean now; a B2 file would spoil it.
4. Section 5.2's checks still to do after prebuild: `Podfile.lock` versions (0.13.3, 4.7.1, 1.22.7),
   `Podfile.properties.json`, `xcodebuild -list`, the group once per entitlements file, `gasTextPayload` count 2,
   the two widget scripts by hand. The registry script's cause is present in B
   (`node_modules/expo-widgets/layout-registry.metro.config.js:13-15`: `isFileSpecifier` has no `metro:` case).
   `@expo/spawn-async` and `resolve-workspace-root` both resolve from `expo-widgets/scripts` (hoisted) today.
5. Uncompiled Swift that only the build can test: the module class's ExpoModulesCore surface, the subscriber's
   protocol match, `AppIntentsSetup.swift` and `OpenSpikeIntent.swift`. `QuickActionStore` fails in Swift 6 mode
   only; the podspec says 5.9.
6. B's `ios/` does not exist; `prebuild --clean` creates it, and `.xcode.env.local` with it.
7. `npm test` in B is red by 32 for the reasons in section 7; it is not a gate here, and no test was touched.
8. Metro prints `metro: GAS_MOTION_ENGINE=… GAS_SPIKE_BUNDLE=… GAS_LEGACY_STUB_EXPO_UI=…` at start: read it in each
   Release log to confirm which bundle was embedded.
9. Disk: 30 GiB free. The eight exports under `$S1` take 262 MB and can go once the numbers are accepted.
