# Next-case widget and case Live Activity (P-06 memo)

**Answer:** no-go for 2.0. This agrees with the program's recommendation: 2.1, unless the owner opts in at the pause
(`ops/prompts/ULTRACODE-PROGRAM.md` §2, §7). Both features can be built on SDK 58 with `expo-widgets` 58.0.34. Two
things in the program's spec do not hold as written:
1. The snapshot cannot be a file with complete protection. `expo-widgets` keeps widget data in App Group UserDefaults.
2. Complete protection would leave a Lock Screen widget unable to read its data while the phone is locked.
Written 17 Dec 2026, read-only. Nothing was built or run.

## 1. What the package is (read 17 Dec 2026)
- Docs: https://docs.expo.dev/versions/latest/sdk/widgets/ (SDK 58 reference; recommended `~58.0.34`; not in Expo Go,
  so it needs a development build). Source read from the `sdk-58` branch of https://github.com/expo/expo
  (`packages/expo-widgets`).
- **Not installed** in `expo/node_modules`. It depends on `@expo/ui` 58.2.0 (`packages/expo-widgets/package.json`),
  so it brings in two modules. D-97 names only `expo-widgets`.
- **Layouts:** JSX from `@expo/ui/swift-ui` inside a function marked with the `'widget'` directive. That function runs
  in a separate JS runtime: no hooks, no async work, no imports, no outer-scope constants. It cannot read a file, so
  all data arrives as props.
- **Widget data:** `updateSnapshot(props)`, `updateTimeline([{date, props}])` (iOS only), `reload()`.
- **Live Activity:** `createLiveActivity(name, fn)`; `Factory.start(props, url?, staleDate?)`; `instance.update`;
  `instance.end('default' | 'immediate' | after(date))`; `getInstances()` after a relaunch.
- **Elapsed time with no push:** `@expo/ui` `Text` has `timerInterval` and `dateStyle: 'timer'`
  (`packages/expo-ui/src/swift-ui/Text/index.tsx`). The system updates it, so Gas sends no update per second.
- **Privacy modifiers:** `privacySensitive()` and `redacted('privacy')` exist
  (`packages/expo-ui/src/swift-ui/modifiers/index.ts:643`, `:614`).
- **Builds its own bundle:** the widget code is bundled with the package's own Metro config
  (`packages/expo-widgets/metro.config.js`), not `expo/metro.config.js`. The reanimated stub does not apply to it; the
  widget code imports nothing anyway. Read from source; not built.

## 2. Config plugin and App Group
- **Plugin entry:** `["expo-widgets", { widgets: [...], enablePushNotifications: false, frequentUpdates: false }]` in
  `expo/app.json`. This is an app.json change; D-97 asks for it at the pause.
- **Leave `bundleIdentifier` and `groupIdentifier` unset.** The plugin then derives both from the final
  `ios.bundleIdentifier` (`plugin/src/ios/withIosWidgets.ts:34-60`):
  - extension: `app.rork.anesthassist-medical-suite.ExpoWidgetsTarget`
  - group: `group.app.rork.anesthassist-medical-suite`
  - the development variant (`expo/app.config.ts`, `APP_VARIANT=development`) gets `….dev.ExpoWidgetsTarget` and
    `group.….dev`, so dev and TestFlight data never mix
  - fixed IDs in app.json would put both builds in one group
- **The app bundle ID does not change.**
- **What the plugin adds** (`withAppGroupEntitlements.ts`, `withAppInfoPlist.ts`):
  - `com.apple.security.application-groups` on the app and on the extension
  - `NSSupportsLiveActivities = true`, even for a widget-only build
  - `ExpoWidgetsAppGroupIdentifier` in Info.plist
- **Push stays off.** `enablePushNotifications: false` adds no `aps-environment`. `trimEntitlements` in
  `expo/app.config.ts` already strips that key (L-07a), and the 2.0 privacy policy says no push.
- **Siri shares the group.** The planned Siri hand-off (B-29, `ops/design/SIRI.md`, threat row T17) also needs an App
  Group. Use this one group for both.
- **Minimum iOS** stays 16.4: Gas's prebuild and `ExpoModulesCore.podspec:54` both use 16.4; the `expo-widgets`
  podspec targets 16.4; the plugin defaults to `ios.deploymentTarget ?? '16.4'`. Other floors:
  - ActivityKit: iOS 16.1 (Apple ActivityKit reference, `introducedAt`)
  - interactive or configurable widgets and `containerBackground`: iOS 17 (Expo docs)
  - neither K-01 nor K-03 needs an interactive widget
  - Lock Screen accessory families: iOS 16, from memory; Apple's page did not load (**not confirmed**)

## 3. EAS credentials (extension bundle ID, provisioning)
- **Declaration:** the plugin writes `extra.eas.build.experimental.ios.appExtensions`
  (`plugin/src/ios/withEasConfig.ts`): target `ExpoWidgetsTarget`, the extension bundle ID, and the group entitlement.
- **Credentials:** EAS then creates and checks a second App ID and provisioning profile for the extension
  (https://docs.expo.dev/build-reference/app-extensions/, read 17 Dec 2026). That page calls config-plugin extensions
  experimental.
- **App Group registration:** EAS syncs capabilities and can register and assign App Groups. The docs say this needs
  Apple cookie authentication (an Apple ID sign-in), because the App Store Connect API does not support it
  (https://docs.expo.dev/build-reference/ios-capabilities/, read 17 Dec 2026).
- **Not confirmed:**
  - whether `scripts/testflight.py` (`eas build … --auto-submit-with-profile`, line 65) can do this first build
    without an interactive Apple sign-in. Plan for the owner to run that first build by hand.
  - whether the dev variant's `.dev` group is registered the same way.

## 4. Data path without SQLite
- **Where `expo-widgets` stores data:** `WidgetsStorage.swift` writes every snapshot, timeline and layout to
  `UserDefaults(suiteName: <App Group>)`. Nothing goes to a file Gas controls.
- **Protection class:** a file created without a class gets "complete until first user authentication" (Apple,
  "Encrypting your app's files", read 17 Dec 2026). That is the class this data gets.
  - Not confirmed: whether a `com.apple.developer.default-data-protection` entitlement on the extension changes this.
- **A Gas-written file is no way round it:**
  - `expo-file-system` 58.0.18 cannot set a protection class. `File.write` calls `content.write(to:atomically:false)`
    and `data.write(to:)` with no options (`ios/FileSystemFile.swift:117`, `:127`).
  - It can find the group folder (`Paths.appleSharedContainers`, `ios/FileSystemModule.swift:627`), but the widget
    runtime cannot read files (§1).
- **Complete protection would defeat the widget:** a complete-protection file cannot be read while the phone is
  locked, which is when a Lock Screen widget is seen. The program's line ("a snapshot in an App Group with complete
  file protection") needs the owner's choice (§8).
- **Proposed path:**
  - `content/widgetSnapshot.ts` (pure, unit-tested) turns store data into
    `{ nextAt?: ISO, nextCount, toFinish, readyToFile, updatedAt, titles?: string[] }`.
  - `services/widgetSnapshot.ts` (iOS only, loaded behind `Platform.OS === "ios"`, a no-op on web) subscribes to
    `acgmeCaseStore`, `filingStore`, `boardStore`/`scheduleStore`, `preferencesStore` and `appLockStore`
    (`services/data.ts`, through `Store.subscribe` in `services/store.ts`).
  - It waits 1 s after the last change, then calls `updateTimeline`, with one entry per planned case start so that
    "next case" moves on without Gas running.
- **What counts:**
  - progress counts only cases that can be filed (D-88)
  - a filed case that was later edited ("changed since filing", ADR-001) is never counted as ready to file
  - the counts must come from the same functions the Log tab uses (not found in this read; the builder names them)
- **Titles (opt-in only):**
  - a title goes in only if `findIdentifiers` (`utils/deidentify`) finds nothing in it
  - no age, attending or note text ever goes in (K-01)
  - title text is marked `privacySensitive()`
- **Delete account and erase data:** write a zero snapshot and end every Live Activity (`getInstances()`, then
  `end('immediate')`).

## 5. Live Activity (K-03)
- **Shows:** "Case in room", elapsed time (`Text timerInterval` from the in-room start), and checklist progress as
  "n of m". The title appears only under the same opt-in.
- **Never shows:** a drug, dose, prompt or clinical number (D-05). No red: red is for crisis only (D-60).
- **Updates:** progress updates only while Gas is running (`instance.update`), which is where the boxes are ticked
  anyway. No push.
- **Apple limits** ("Displaying live data with Live Activities", read 17 Dec 2026):
  - an activity runs for at most 8 hours, then stays on the Lock Screen for up to 4 more hours
  - the data limit is 4 KB
  - for a case longer than 8 h, the timer stops at the system limit; the copy must not suggest otherwise
- **Tap:** opens `gas-anesthesia://` to the case page. The case page is a private route, so the lock cover applies on
  arrival (`content/appLock.ts:76`, `coverScreen`). Check this in the simulator.

## 6. Lock cover (B-14b) and D-07
- **Outside the cover:** widgets and Live Activities draw outside Gas's process. `AppLockCover` and `GuardedModal`
  (`features/AppLock.tsx`) cannot hide them.
- **Rule 1:** while the app lock is on, the snapshot and the Live Activity carry counts only, whatever the title
  opt-in. Turning the lock on rewrites the snapshot at once.
- **Rule 2:** crisis is never gated, and the widget adds no Crisis link. D-74 (one Crisis chip on Today and OR)
  covers in-app screens only.
- **D-07:** no patient identifier field exists. Titles go through the on-device check first. Counts and times are not
  identifiers. Fixtures and screenshots stay synthetic.
- **Threat model:** add a row before building, modelled on T17 (`ops/THREAT-MODEL.md`): asset, Lock Screen exposure,
  protection class, mitigations above, test names.

## 7. Privacy and App Review surface
- **App Privacy label:** no new data leaves the phone, so the label should be unchanged. Reasoning, not checked
  against App Store Connect.
- **Privacy policy:** `docs/privacy-policy.html` needs a sentence that the widget and Live Activity show counts on the
  Lock Screen, and titles only if the resident turns them on.
- **Privacy manifest:** the extension reads UserDefaults, an API that needs a declared reason. The App Group reason
  code was not confirmed (Apple's page gave no table text). Check it with Xcode's privacy report after prebuild.
- **App Review:** add a line to the review notes saying what the widget and Live Activity show. The App Review
  Guidelines' extension section was not re-read this session (**not confirmed**).

## 8. Go or no-go, and the owner's steps
**No-go for 2.0; keep 2.1** (program §2 default), for these reasons:
- two new modules (`expo-widgets` plus `@expo/ui`) and an app.json change, all after the last proof session
- a second signed target that needs the owner's Apple ID sign-in
- extension code the web-export gate cannot run
- a storage decision the program did not anticipate (§4)
- its own phone sitting

**If the owner opts in at the pause:**
- work on `claude/ultracode-extras`, threat-model row first
- the counts-only widget before the Live Activity
- not merged to `main` until one EAS build from that branch with the extension succeeds

**Owner steps:**
1. **Decide at the pause** (D-97): `expo-widgets` (which brings `@expo/ui`) now or in 2.1. Default: 2.1.
2. **Decide storage:**
   - (a) counts only on the Lock Screen, stored at the default protection class (recommended)
   - (b) also allow opted-in titles at that class, marked `privacySensitive`
   - (c) a custom Swift extension that reads a complete-protection file and shows nothing while locked (more native
     code)
   - Default if nothing is decided: (a).
3. **Run the first build by hand:** one interactive `eas build -p ios --profile testflight` from the extras branch,
   signed in with the Apple ID, so EAS registers the App Group and the extension's App ID and profile. Repeat once for
   the development profile.
4. **Phone sitting.** These go on the owner's phone list and are never marked done from a simulator:
   - Lock Screen with the phone locked and unlocked
   - redaction of a title
   - Dynamic Island
   - Live Activity at 8 h
   - VoiceOver on the widget
   - lock-on behavior

## Not confirmed
- The Lock Screen accessory iOS floor.
- Whether the extension's protection entitlement affects the UserDefaults store.
- Whether EAS can register the App Group with an API key only.
- The UserDefaults required-reason code.
- The extension section of the App Review Guidelines.
- How the system redacts `privacySensitive` text on a locked Lock Screen.
- Nothing here was built, prebuilt or run on a simulator.

## Sources (read 17 Dec 2026)
- https://docs.expo.dev/versions/latest/sdk/widgets/
- https://docs.expo.dev/build-reference/app-extensions/
- https://docs.expo.dev/build-reference/ios-capabilities/
- github.com/expo/expo, branch `sdk-58`:
  - `packages/expo-widgets/`: `ios/WidgetsStorage.swift`, `ios/ExpoWidgets.podspec`, `package.json`
  - `packages/expo-widgets/plugin/src/ios/`: `withIosWidgets.ts`, `withAppInfoPlist.ts`, `withEasConfig.ts`,
    `withAppGroupEntitlements.ts`
  - `packages/expo-ui/src/swift-ui/`: `Text/index.tsx`, `modifiers/index.ts`
- Apple Developer Documentation: "Encrypting your app's files"; "Displaying live data with Live Activities";
  ActivityKit; SwiftUI `privacySensitive(_:)`
- Local:
  - `expo/package.json`, `expo/app.json`, `expo/app.config.ts`
  - `expo/node_modules/expo-file-system` (58.0.18)
  - `expo/node_modules/expo-modules-core/ExpoModulesCore.podspec`
  - `expo/services/store.ts`, `expo/services/data.ts`
  - `expo/features/AppLock.tsx`, `expo/content/appLock.ts`
  - `ops/THREAT-MODEL.md` (T17), `ops/design/SIRI.md`, `scripts/testflight.py`
