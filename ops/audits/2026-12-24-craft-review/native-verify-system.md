# Verification of the "system-integrations" report (adversarial check)

**Written:** 24 Dec 2026. Read-only: nothing installed, built, prebuilt or run on a simulator; no repository file changed.
**Report checked:** `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-aee9551d4c725ab36.md`
**Where this file is:** the session is in plan mode, which allows one writable file (this one). The task asked for
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-verify-system-integrations.md`; that write was not
made. Copy this file there if the workflow needs that path.
**Slip to know about:** before the plan-mode notice was read, one `curl -o` step saved eight public source files
(Expo `sdk-58` Swift files, two `package.json`, one README, one Apple JSON page) into
`/private/tmp/claude-501/s/886859442005/scratchpad/fetch/`. They are public copies and can be deleted. Later fetches
were piped to the terminal only.

## 0. One-screen summary

- **The report's package facts are accurate.** All 34 packages it names exist; every version and date it quotes
  matched `npm view` today. Every official Expo package has peer ranges of `*`, so nothing blocks Expo 58.1 /
  React Native 0.88.2 / React 19.3 at install time. API names quoted for `expo-app-intents`, `expo-sharing`,
  `expo-widgets`, `expo-crypto`, `expo-speech`, `expo-background-task`, `expo-store-review`, `expo-updates`,
  `expo-notifications`, `expo-print` and `expo-keep-awake` were found in the SDK 58 docs or the installed code.
- **Five claims break against this repository, and the report did not see them:**
  1. **`runtimeVersion: fingerprint` will not work as written.** `expo/app.config.ts` writes `extra.buildCommit` (the
     git commit) and `extra.buildProfile` into the config. The default `balanced` fingerprint preset hashes `extra`.
     Every commit, and the build machine versus the laptop, would give a different runtime version, so no update would
     ever match a build.
  2. **Share to Gas would crash in its extension.** `app.json` has `scheme` as an array of two. The `expo-sharing`
     plugin passes `config.scheme` straight into the extension's `Info.plist`; the extension's Swift reads it
     `as? String` and calls `fatalError` when that fails.
  3. **Keep-awake is pinned off by a test.** `expo/tests/or-room.test.ts:187` asserts no `keep-awake` text in the OR
     files ("No keep-awake (D-97)"). The row needs a decision entry and a test change, not only a hook.
  4. **Update code signing needs a paid plan.** Expo: "only available to accounts subscribed to the Production or
     Enterprise plans." The report lists signing as an engineering rule with no cost note.
  5. **`expo-quick-actions` is not "in doubt" on SDK 58, it is broken from a killed app.** Its delegate reads
     `launchOptions[.shortcutItem]`, which is empty under the scene life cycle; Expo's scene delegate then forwards the
     item to `performActionFor`, where the library posts an event before any JavaScript listener exists.
- **Three claims are weaker than stated:** the Data Protection entitlement (side effects on background launches and
  on the widget were not weighed), the "Tonight" notification action running in the background on iOS (Expo's page
  documents that only for Android), and `react-native-pulsar` (no web build of that package, a Metro wrapper that
  touches the file a test loads, and no release since before SDK 58).
- **One "not verified" item in the report is now settled:** Expo's generated scene delegate does forward Home Screen
  shortcut items to module subscribers, on cold start and while running (`node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift:83-87, 153-156`).

## 1. What was checked, and how

| Check | Command or page | Result |
|---|---|---|
| Registry | `npm view <pkg> version time.modified peerDependencies dist-tags --json` for 34 packages | all exist; versions and dates as the report says |
| Installed | `expo/node_modules/<pkg>/package.json`; `expo-modules-autolinking resolve -p apple --json` (read-only) | see §2 |
| Docs | SDK 58 reference pages on docs.expo.dev; `expo.dev/changelog/sdk-58`; Apple JSON pages | see each row |
| Source | `raw.githubusercontent.com/expo/expo/sdk-58/...`; `evanbacon/expo-quick-actions` main | see each row |
| Repository | `expo/app.json`, `app.config.ts`, `metro.config.js`, `eas.json`, `tests/`, `features/AppLock.tsx`, `ops/DECISIONS.md` | see §4 |

Nothing here was compiled. "Verified in source" means the line was read, not that the behaviour was seen on a phone.

## 2. What is installed and linked today

- Declared and installed: `expo` 58.1.4 (registry latest 58.1.5), `expo-notifications` 58.1.11 (latest 58.1.12,
  18 Dec 2026), `expo-print` 58.0.9, `expo-haptics` 58.0.8, `expo-updates` 58.0.25 (uncommitted diff),
  `expo-secure-store` 58.0.4, `expo-local-authentication` 58.0.3, `expo-document-picker` 58.0.5, `expo-symbols` 58.0.5.
- **Linked into the iOS binary without being declared** (autolinking output): `expo-keep-awake` 58.0.4 (through
  `expo`), `expo-glass-effect` 58.0.6 (through `expo-router`), `react-native-reanimated` 4.7.1 and
  `react-native-worklets` 0.13.0 (through `expo-router`, pinned by `overrides`).
- Not installed: `expo-sharing`, `expo-store-review`, `expo-widgets`, `expo-app-intents`, `@expo/ui`, `expo-speech`,
  `expo-background-task`, `expo-task-manager`, `expo-crypto`, `expo-speech-recognition`, `expo-apple-authentication`,
  `expo-audio`, `expo-quick-actions`, `react-native-pulsar`, `expo-camera`, `expo-sqlite`.
- Deployment target: iOS 16.4 (`node_modules/expo-modules-core/ExpoModulesCore.podspec:54`).
- `app.json` plugins today: `expo-router`, `expo-font`, `expo-local-authentication`, `expo-splash-screen`. No
  `ios.entitlements`, no `ios.appStoreUrl`, no `experiments.inlineModules`.
- Tests that mention Reanimated or Worklets: `tests/metro-reanimated.test.ts` (loads `metro.config.js` in Node and
  calls `config.resolver.resolveRequest`), and source-text bans in `motion.test.ts:104`, `today-screen.test.ts:134`,
  `capture-when-u32.test.ts:211`, `swipe-row.test.ts:49`, `keyboard-reveal-s138.test.ts:306`, `reduced-motion.test.ts`.

## 3. Verdict per recommendation

"Holds" answers: is the claim true and safe to build on as written?

### Adopt-now

| # | Recommendation | Holds | Correction | Source |
|---|---|---|---|---|
| 1 | Keep-awake with `expo-keep-awake` 58.0.4, already linked, no build | **partly** | Linked: yes (autolinking lists it; `expo` depends on `~58.0.4`). API names exist, with a web file. **But** `tests/or-room.test.ts:187` asserts the OR files contain no `keep-awake` or `KeepAwake` text (D-97). The row must record the owner's 24 Dec decision and change that assertion in the same commit. Whether the TestFlight build testers hold has it linked was not checked. | `node_modules/expo/package.json:232`; `node_modules/expo-keep-awake/build/index.d.ts`; `tests/or-room.test.ts:186-187` |
| 2 | `expo-widgets` ~58.0.35 for a Lock Screen widget and a Live Activity | **partly** | Package, version, plugin options and API names hold. Depends on `@expo/ui` ~58.2.1 and the `ExpoUI` pod. Props are stored in App Group `UserDefaults` (`WidgetsStorage.swift:3`). The plugin sets `NSSupportsLiveActivities` and registers the extension for EAS credentials. Missing from the report: the app-lock cover cannot cover a widget or a Live Activity, so the privacy rule has to be met inside the widget (`privacySensitive()`, `redacted()` exist in `@expo/ui` 58) and by an opt-in; the development variant gets a different bundle ID, so a second App Group and extension App ID; widget code must carry the `'widget'` directive and use Expo UI components only, so it needs a web guard. Docs state no iOS minimum for Live Activities. | docs.expo.dev/versions/latest/sdk/widgets/; `expo-widgets/ios/WidgetsStorage.swift`; `plugin/src/ios/withEasConfig.ts`, `withAppInfoPlist.ts`; `expo-ui/src/swift-ui/modifiers/index.ts:614-657` |
| 3 | PDF case log: `Print.printToFileAsync` then `Sharing.shareAsync` (`expo-sharing` ~58.0.25) | **yes** | Options `width`, `height`, `margins`, `base64` exist; the file goes to the cache directory. Expo's own example passes `UTI: '.pdf'`; `com.adobe.pdf` is the real identifier (not tested). Add: the returned file has a generated name, so copy it to a readable name before sharing; on web `printToFileAsync` opens the print dialog and local files cannot be shared, so the web path stays as it is. | docs.expo.dev/versions/latest/sdk/print/ and /sharing/; `node_modules/expo-print/build/Print.types.d.ts` |
| 4 | Custom haptics: Pulsar (A) or an inline Swift Core Haptics module (B) | **partly** | Option A: `react-native-pulsar` 1.7.0 exists (11 Aug 2026, MIT, repo pushed 17 Dec 2026), peers `*` plus `react-native-worklets`. Its docs give "React Native 0.71+" and the new architecture, and say nothing of web for this package (web is a separate package, `pulsar-haptics`). `withPulsar(...)` wraps the Metro config that `tests/metro-reanimated.test.ts` loads in Node, so the wrapper must keep `resolver.resolveRequest` intact and load without a native toolchain. No release since before SDK 58; RN 0.88 not confirmed. Option B stands, but inline modules are "experimental ... subject to breaking changes"; a local Expo module in a `modules/` folder is the stable form of the same idea (from memory, not re-read today). Recommendation B is the safer of the two. | docs.swmansion.com/pulsar/sdk/react-native/; github.com/software-mansion/pulsar README; docs.expo.dev/modules/inline-modules-reference/; docs.expo.dev/versions/latest/sdk/haptics/ |
| 5 | Notification actions "File now" and "Tonight", no build | **partly** | `setNotificationCategoryAsync`, `buttonTitle`, `identifier`, `options.opensAppToForeground`, `isAuthenticationRequired`, `isDestructive` exist in the installed types. Categories are a runtime call, so no build: holds. **Not shown:** that "Tonight" can reschedule in the background on iOS. Expo's page says of the background task: "Only on Android, the task also runs in response to a notification action tap when the app is backgrounded or terminated." On iOS a killed app has to be launched to receive the response; whether the listener runs then was not confirmed. Category identifiers must not contain `:` or `-`. Plugin option `enableRemoteNotifications: false` exists (installed plugin, line 45) and is an `app.json` change. | docs.expo.dev/versions/latest/sdk/notifications/; `node_modules/expo-notifications/build/Notifications.types.d.ts:716-723`; `plugin/build/withNotificationsIOS.js:45-55` |
| 9 | JS feature tips, no module | **yes** | Nothing to break; no dependency. `expo-ios-popover-tip` 0.1.9 (27 Jan 2026) exists as stated. | registry |
| 10 | Resizable and iPhone Duo layout pass | **yes** | Changelog: "iOS 27 requires the UIKit scene-based life cycle and makes iPhone apps resizable"; "`requireFullScreen` no longer opts your app out of resizing"; "`ScreenOrientation.lockAsync` may have no effect while the app is resizable". | expo.dev/changelog/sdk-58 (15 Oct 2026) |
| 11 | Data Protection entitlement `NSFileProtectionComplete` | **partly** | Key and value are right (Apple lists four values; the report marked the value "not verified", it is now verified). It is a capability; EAS Build syncs Data Protection from the entitlements file. **Not weighed:** AsyncStorage sets no protection class of its own and `expo-updates` has no file-protection code (grep of both), so both take the default. Under Complete, any launch while the phone is locked (background task, a notification action without authentication, an interactive widget or Live Activity intent) cannot read the case store, and may not be able to read a downloaded update. The widget extension has its own entitlements and reads App Group `UserDefaults`; how the class applies there, and whether it applies to files that already exist, was not confirmed. Do not ship it in the same build as background features without a locked-phone test. | developer.apple.com (entitlement page JSON); docs.expo.dev/build-reference/ios-capabilities/; `node_modules/@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm`; `node_modules/expo-updates/ios` (no match) |
| 12 | EAS Update policy; switch `runtimeVersion` to `fingerprint`; sign updates | **partly** | The problem named (`appVersion` shared by builds A and B) is real; Expo's page says the same. **The fix as written fails here:** the `balanced` preset skips `version`, string runtime versions, `eas.json` and `.easignore`, but not `extra` (`Presets.js`; `normalizeExpoConfig` deletes `extra` only under `ExpoConfigExtraSection`). `app.config.ts` sets `extra.buildCommit` and `extra.buildProfile`, so the hash changes on every commit and between EAS and a laptop. Either add `fingerprint.config.js` with `sourceSkips` including `ExpoConfigExtraSection` (then check with `npx expo-updates fingerprint:generate` on two commits; command name from memory), or keep it simple: a hand-set string such as `"2.0.0-a"` bumped on every native change. `nativeVersion` is unsafe here because `eas.json` uses `appVersionSource: remote` with `autoIncrement`. **Signing:** "only available to accounts subscribed to the Production or Enterprise plans"; the certificate is embedded, so it needs a new build and a new runtime version. `Updates.channel` is always null in development builds, so the About screen needs a fallback. | docs.expo.dev/eas-update/runtime-versions/; `node_modules/@expo/fingerprint/build/Presets.js`, `sourcer/Expo.js:201-265`; `expo/app.config.ts:104-112`; docs.expo.dev/eas-update/code-signing/; docs.expo.dev/versions/latest/sdk/updates/ |
| 13 | `expo-store-review` ~58.0.3 | **yes** | `requestReview`, `isAvailableAsync` (false on TestFlight and web), `hasAction`, `storeUrl` (reads `ios.appStoreUrl`, absent from `app.json`). The three-per-365-days limit is Apple's, not on Expo's page; Apple's page was not re-read today. | docs.expo.dev/versions/latest/sdk/storereview/ |
| 14 | "Open in Gas": `CFBundleDocumentTypes` for plain text | **could not check** | Config-only and plausible. Not confirmed: that the file URL reaches `+native-intent.tsx` under the scene life cycle (the scene delegate does forward `urlContexts`, `ExpoAppSceneDelegate.swift:77-79`), and that the file can be read without security-scoped access or `LSSupportsOpeningDocumentsInPlace`. Needs a phone. | `node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift` |
| 15 | Home Screen quick actions with `expo-quick-actions`, after a spike | **no** (for the package); **yes** (for the fallback) | npm latest is 6.0.2 (27 May 2026); the README pairs SDK 57 with 6.1.0, which is not published; the last commit is "Upgrade to Expo SDK 57" (25 Sep 2026). PR #61 and issue #63 are open. Reading the code settles the spike: `didFinishLaunchingWithOptions` reads `launchOptions[.shortcutItem]` (empty under scenes), and Expo forwards the cold-start item to `performActionFor`, where the library posts a notification before JavaScript listens. From a killed app the action is lost. Static `UIApplicationShortcutItems` in `ios.infoPlist` plus a small app-delegate subscriber that keeps the first item is the route; Expo already forwards to subscribers, so no scene code is needed. A subscriber is declared in `expo-module.config.json`, so this wants a local module, not an inline one (not verified for inline modules). | registry; github.com/evanbacon/expo-quick-actions (README, `ios/AppDelegate.swift`, #61, #63); `node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift:83-87` |
| 3.3 route 1 | "Scan Text" in the Capture field, no module | **could not check** | `captureTextFromCamera(_:)` is iOS 15+ (Apple). Whether React Native's text input shows the menu item, and whether a camera string is needed, need a phone; the report says so. | developer.apple.com/documentation/uikit/uiresponder/capturetextfromcamera(_:) |

### Adopt-later-in-v2

| # | Recommendation | Holds | Correction | Source |
|---|---|---|---|---|
| 6, 22 | `expo-app-intents` ~0.5.24: Shortcuts, Action Button, Spotlight, later Siri free text | **yes**, with one addition | 0.5.24 is `latest` (22 Dec 2026), 0.6.6 is `next`. Docs: "currently in alpha and will frequently experience breaking changes." Every JS and Swift name the report uses is on the page. Pending queue: `AppIntentInvocationStore(defaults: .standard)`, key prefix `dev.expo.appintents.` (source). Pod: iOS 16.4, Swift 6.0, depends on `ExpoUI`. JS uses `requireOptionalNativeModule`, so importing it on web does not throw. Additions: eleven releases in two weeks, so pin exactly; in a non-interactive shell `npx expo-app-intents init` scaffolds the `minimal` example; the changelog says running task-manager tasks from intent handlers is "coming in a later version"; `openAppWhenRun` is marked deprecated in favour of `supportedModes` in current App Intents guidance (from this environment's skill listing, not checked against Apple's page). | docs.expo.dev/versions/latest/sdk/app-intents/; `expo-app-intents/ios/AppIntentInvocationStore.swift`, `AppIntentDispatcher.swift:36`, `ExpoAppIntents.podspec`, `src/ExpoAppIntentsModule.ts` |
| 7 | Share to Gas through `expo-sharing`'s receive side | **no**, as configured today | API and option names hold; "This functionality is currently experimental"; text is written to `UserDefaults(suiteName: appGroupId)` and the app is opened at `<scheme>://expo-sharing` (source). **Break:** `withShareExtension.ts:37` is `const urlScheme = config.scheme ?? bundleIdentifier`, and `app.json` has `scheme: ["gas-anesthesia", "rork-app"]`. The array goes into the extension's `Info.plist` as `MainTargetUrlScheme`; `ShareIntoViewController.swift:12` reads it `as? String` and calls `fatalError` otherwise. No array handling was found in the four plugin files on the path. Fix before adopting: make `scheme` one string (and move `rork-app` to `ios.infoPlist` `CFBundleURLTypes`), or patch the plugin. Second trap: the development variant and the store app share both URL schemes, so with both installed the extension may open the wrong app. Third: the default activation rule when none is given is text **and one web URL**; the report's text-only rule must be set explicitly. | `expo-sharing/plugin/src/withShareExtension.ts:25-41`; `plugin/src/ios/createInfoPlistFile.ts:52-53`; `plugin/template-files/ios/ShareIntoViewController.swift:11-16, 79-81, 259`; `expo/app.json` |
| 8 | Board scan: inline Swift module with VisionKit and Vision, image never written | **could not check** | Framework names and minimum versions were not re-read today except `captureTextFromCamera`. The design is sound. `android.blockedPermissions` lists `CAMERA`, which is consistent with iOS-only. The inline-module caveat from row 4 applies. | — |
| 16 | `expo-speech` ~58.0.4 to read a crisis step | **yes** | No plugin, no permission; "won't produce sound if the device is in silent mode" on a physical iPhone; `pause`/`resume` on iOS and web only; `useApplicationAudioSession` is iOS only. | docs.expo.dev/versions/latest/sdk/speech/ |
| 17 | `expo-background-task` ~58.0.16 for the calendar feed | **yes** | `BGTaskScheduler`; `UIBackgroundModes: processing`; identifier `com.expo.modules.backgroundtask.processing`; minimum 15 min, default 12 h; no simulator; stops when the app is swiped away; runs only with enough charge and a network. `expo-task-manager` ~58.0.17 is a dependency of it, so it need not be listed separately. `defineTask` must sit in global scope; the page says nothing about where that is in an expo-router app. On web `getStatusAsync()` returns Restricted. D-63 still places this in 3.0-1. | docs.expo.dev/versions/latest/sdk/background-task/; registry |
| 18 | `expo-speech-recognition` 58.2.0, only if D-82 is reopened | **yes** | 58.2.0 (6 Dec 2026); release notes for 58.0.2 (29 Nov: `not-allowed` instead of a silent network fallback) and 58.1.2 (3 Dec: `abort()` race with the microphone on) read as the report says. Option names are in the README. The README's default for `requiresOnDeviceRecognition` is `false`, so Gas must set it. D-82 is in force. | github.com/jamsch/expo-speech-recognition (releases, README) |
| 19 | `expo-crypto` ~58.0.9 AES-GCM per record | **yes** | `AESEncryptionKey.generate/import`, `aesEncryptAsync`, `aesDecryptAsync`, `AESSealedData`; Android, iOS, tvOS, web; AES-192 not on web; tag length fixed at 16 bytes on Apple. Expo's example keeps the key as hex in `expo-secure-store`. | docs.expo.dev/versions/latest/sdk/crypto/ |
| 20 | `expo-apple-authentication` ~58.0.3 | **partly** | Package and version confirmed in the registry. The docs page and the Supabase side were not re-read. The development variant's bundle ID needs the capability too. | registry |
| 21 | `expo-audio` ~58.0.12 timer chime | **yes** | Plugin options and defaults as stated (`enableBackgroundPlayback` defaults to `true`). The page says `microphonePermission: false` "disables the permission"; it does not say the usage string is removed, so check with `npx expo config --type introspect`. | docs.expo.dev/versions/latest/sdk/audio/ |

### Statements the report leans on

| Statement | Holds | Source |
|---|---|---|
| SDK 58 released 15 Oct 2026, RN 0.88, "built for iOS 27", no macOS | yes | expo.dev/changelog/sdk-58 |
| `react-native-worklets` 0.13.0 is in the binary; the B-06i stub only catches imports from inside gesture-handler | yes | autolinking output; `expo/metro.config.js`; `tests/metro-reanimated.test.ts` |
| `expo-app-intents` pending queue is `UserDefaults.standard` | yes | `AppIntentInvocationStore.swift:24`, `AppIntentDispatcher.swift:36` |
| `expo-sharing` keeps shared text in App Group `UserDefaults`, files under `Library/Caches/expo-sharing` | yes | `ShareIntoViewController.swift:79-81`; `ShareIntoFileStore.swift:20` |
| Each extension needs its own App ID; first builds need the owner at the keyboard | yes, in substance | Both plugins write `extra.eas.build.experimental.ios.appExtensions`. EAS: App Groups "can all be automatically registered", and that needs Apple cookie sign-in when run locally. Non-interactive creation is not documented. |
| Time-sensitive notifications need a capability (report: name not verified) | yes | "Time Sensitive Notifications" is in EAS's capability list |
| `expo-hinge` 58.0.2 needs iOS 27.1 | yes; it also peers on Reanimated and Worklets | changelog; registry |

## 4. Risks and options the report missed

1. **Fingerprint against `extra.buildCommit`** (row 12). The single largest error: the recommended fix would stop
   every over-the-air update from matching.
2. **`scheme` is an array** (row 7). It breaks `expo-sharing`'s extension as written.
3. **The development variant multiplies identifiers.** `app.config.ts` appends `.dev` to the bundle ID before plugins
   run, so plugin defaults become `group.<id>.dev`, `<id>.dev.ExpoWidgetsTarget`, `<id>.dev.ShareExtension`. That is a
   second App Group and two more App IDs and profiles for the development and simulator profiles. Both apps also share
   the two URL schemes.
4. **Capability sync removes as well as adds.** EAS disables capabilities that are on at Apple but absent from the
   entitlements file. A build from a branch without the new entitlements turns them off for the App ID.
5. **`extra.eas.build.experimental.ios.appExtensions` lands in `extra`,** which is one more reason the fingerprint must
   skip or stabilise that section, and a reason to look at what `Constants.expoConfig.extra` exposes in the bundle.
6. **A test pins keep-awake off** (row 1).
7. **The privacy rule for system surfaces is not designed.** The app-lock cover hides React Native screens only. A
   widget, a Live Activity, a Spotlight result, a share-sheet preview and a notification are drawn by the system. Each
   needs its own rule: opt-in, counts or generic words only, `privacySensitive()` on anything else. A Live Activity may
   also be shown on a paired Watch or Mac (from memory, not verified), so "Lock Screen" understates where it appears.
8. **Complete data protection against background launches** (row 11), including a downloaded update that cannot be
   read at a locked launch. Per-record encryption with a `WHEN_UNLOCKED` key gives the same protection for case text
   without changing the class of every file; it may be the better first step, not the second.
9. **Inline modules are used for four things** (haptics, board scan, scan-text button, App Intents) and are
   experimental. A Swift error in any of them fails the whole build. Decide once: inline modules only where
   `expo-app-intents` requires them, a local Expo module for the rest. Whether fingerprinting sees a changed inline
   Swift file was not checked.
10. **Version churn.** `expo-widgets` is at patch 35 and `expo-app-intents` shipped eleven versions between 8 and
    22 Dec 2026. Pin exact versions and re-run `npx expo install --check` before each build.
11. **The Metro config is under test.** Any wrapper (Pulsar, or a future one) must leave
    `config.resolver.resolveRequest` behaving as `tests/metro-reanimated.test.ts` expects.
12. **`@expo/ui` arrives with widgets or intents** and peers on `react-native-worklets`; `babel-preset-expo` has
    `worklets` and `expoUi` options. Whether adding it changes the Babel transform of app code, and whether the web
    export stays the same size, should be measured (before and after) in the first session that installs it.
13. **Not offered, worth a line in the plan:** Control Center and Lock Screen controls (iOS 18 `ControlWidget`;
    support in `expo-widgets` not checked); `expo-screen-capture` to keep private screens out of screenshots, which
    fits the existing privacy stance; a hand-set runtime version string as the simplest update policy.

## 5. Could not check

- Anything that needs a compile or a phone: Scan Text in React Native's input; "Open in Gas" file reading; a
  notification action handled from a killed app; quick actions end to end; the share extension end to end.
- Apple pages for VisionKit, Vision, Core Haptics, StoreKit review limits, AlarmKit and TipKit were not re-read.
- `expo-apple-authentication`, `expo-calendar`, `expo-camera` and `expo-sqlite` docs were not re-read (the last three
  are "avoid" or 3.0 in the report).
- `react-native-pulsar` on RN 0.88, its iOS minimum, and its behaviour on web.
- Whether the Data Protection entitlement changes files that already exist, and how it applies to an App Group
  container.
- Non-interactive credential creation for extension targets on EAS.

## 6. Sources (read 24 Dec 2026)

- Registry: `npm view` for the 34 packages named in the report.
- Expo docs: `/versions/latest/sdk/` pages for app-intents, sharing, widgets, crypto, notifications, background-task,
  updates, storereview, speech, haptics, audio, print; `/eas-update/runtime-versions/`; `/eas-update/code-signing/`;
  `/build-reference/ios-capabilities/`; `/build-reference/app-extensions/`; `/modules/inline-modules-reference/`;
  `expo.dev/changelog/sdk-58`.
- Expo source, `sdk-58` branch: `expo-app-intents/ios/AppIntentInvocationStore.swift`, `AppIntentDispatcher.swift`,
  `ExpoAppIntents.podspec`, `src/ExpoAppIntentsModule.ts`; `expo-sharing/plugin/src/withShareExtension.ts`,
  `withConfig.ts`, `ios/createInfoPlistFile.ts`, `ios/withShareExtensionFiles.ts`, `ios/setupShareExtensionFiles.ts`,
  `plugin/template-files/ios/ShareIntoViewController.swift`, `ios/shared/ShareIntoFileStore.swift`;
  `expo-widgets/ios/WidgetsStorage.swift`, `ExpoWidgets.podspec`, `plugin/src/ios/withEasConfig.ts`,
  `withAppInfoPlist.ts`; `expo-ui/src/swift-ui/modifiers/index.ts`.
- Installed code: `expo/node_modules/@expo/fingerprint/build/Presets.js`, `sourcer/Expo.js`, `sourcer/SourceSkips.js`;
  `expo/ios/Expo/ExpoAppSceneDelegate.swift`; `expo-notifications` plugin and types; `expo-keep-awake`; `expo-print`;
  `@react-native-async-storage/async-storage/ios/RNCAsyncStorage.mm`; `expo-updates/ios`; `babel-preset-expo`.
- Third party: github.com/evanbacon/expo-quick-actions (README, `ios/AppDelegate.swift`, PR #61, issue #63, commits);
  github.com/software-mansion/pulsar (README); docs.swmansion.com/pulsar/sdk/react-native/;
  github.com/jamsch/expo-speech-recognition (README, releases).
- Apple: data-protection entitlement page (JSON); `captureTextFromCamera(_:)` page (JSON).
- Repository: `expo/app.json`, `expo/app.config.ts`, `expo/metro.config.js`, `expo/eas.json`, `expo/package.json`,
  `expo/tests/metro-reanimated.test.ts`, `expo/tests/or-room.test.ts`, `expo/features/AppLock.tsx`,
  `ops/DECISIONS.md` (D-60, D-63, D-82, D-97), `ops/THREAT-MODEL.md` (T14, T16 to T18).
