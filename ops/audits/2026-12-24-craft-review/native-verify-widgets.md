# Adversarial check: widgets, Live Activities and system surfaces (Gas 2.0)

**Written:** 24 Dec 2026, read-only. Nothing was installed, prebuilt, built or run. No repository file was changed.

**Report checked:** `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a05ec12f2637c0210.md`

**Where this file is:** the task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-verify-widgets-live-activities.md`.
The session is in plan mode, which allows writing only to this plan file, so the report is here. Copies of the docs and
source files I read sit in `/private/tmp/claude-501/s/886859442005/scratchpad/dl/` (outside `reports/`; scratch only).

**How each claim was checked:** `npm view` on 24 Dec 2026; the SDK 58 docs as Markdown from docs.expo.dev; source on the
`sdk-58` branch of github.com/expo/expo (raw files); the quick-actions and apple-targets repositories; the project's
`expo/node_modules`, `expo/ios` (a local prebuild, git-ignored), `expo/app.json`, `expo/app.config.ts`, `expo/eas.json`,
`expo/metro.config.js`, `expo/tests`. Apple's own pages were **not** re-read in this run; claims that rest only on them
are marked "could not check".

---

## 0. One screen

- The stack choice stands: `expo-widgets` 58.0.35 with `@expo/ui` 58.2.1, and `expo-app-intents` 0.5.24. Versions, dates,
  peer ranges, API names, the iOS 16.4 floor, the extension target, the App Group and the EAS facts all match the registry,
  the docs and the source.
- **Four corrections change the plan:**
  1. **`expo-quick-actions` 6.0.2 will probably fail S-100's own close test (cold start) on SDK 58.** Gas now runs the
     UIScene life cycle; the library reads the cold-start action from the app delegate's launch options, which are empty
     under scenes, and Expo's forwarder fires the event before JavaScript listens. Upstream has open fixes, none
     published. Do not "adopt with a build check"; adopt only after a cold-start test on a phone, or write a small local
     module.
  2. **The "module missing, do nothing" guard does not work as written.** `expo-widgets` loads its native module with
     `requireNativeModule`, which throws at import on a binary without it. The guard has to run before the widget files
     are imported (optional lookup first, then a lazy `require`).
  3. **Widget and Live Activity layouts are runtime strings, not build-time code.** This answers the report's open line in
     §9: a layout edit needs no rebuild. But TestFlight testers only get JS-only steps (the report's steps 3 and 4)
     through a new build or an EAS Update, and `expo-updates` is not yet in any shipped binary.
  4. **`expo-app-intents` rests on Expo inline modules, which the docs label experimental** (API subject to breaking
     changes). The report names the alpha label but not this second one.
- **Three upstream issues to plan around** (titles read on GitHub, 24 Dec 2026, all open): Live Activity crashes the
  extension on iOS 17 (#55264); the "Build ExpoWidgets Bundle" phase fails with ERR_MODULE_NOT_FOUND in some installs
  (#55393); a Live Activity's `environment.colorScheme` is always "light" (#47166).
- **Missed config:** `widgets[].ios.initialLayout`. Without it a new widget is a blank tile until Gas has been opened
  once, so the report's "Open Gas to start" empty state cannot show.

---

## 1. Checks

| # | Claim in the report | Holds | Correction | Source |
|---|---|---|---|---|
| 1 | `expo-widgets` 58.0.35 exists, 22 Dec 2026, first-party, fits SDK 58 | yes | Peers `expo`, `react`, `react-native` all `*`; deps `@expo/ui ~58.2.1`, `@expo/plist ^0.10.3`; `next` 59.0.6. Docs: "Recommended version: ~58.0.35". Not in `expo/node_modules` today. The installed `babel-preset-expo` 58.0.31 already ships the `'widget'` Babel plugin and turns it on by itself once `expo-widgets` resolves. | `npm view expo-widgets`; docs `versions/v58.0.0/sdk/widgets`; `expo/node_modules/babel-preset-expo/build/configs/expo.js:88` |
| 2 | `@expo/ui` 58.2.1 | yes | Peers `*`; `react-native-worklets`, `react-dom`, `@babel/core` are optional peers. Not installed today. | `npm view @expo/ui`; `packages/expo-ui/package.json` (sdk-58) |
| 3 | Widget API: three system and three accessory families, `updateTimeline`, `getTimeline`, `reload`, interactive buttons and configurable widgets on iOS 17 | yes | Also present and not in the report: `systemExtraLarge` (iPad), `widgets[].ios.initialLayout`, `widgetsDirectory`, `addUserInteractionListener`, `setConfigurationParameterEnum`, `levelOfDetail` (iOS 26+), Android widgets behind `enableAndroid` (off by default). | docs page above; `src/Widgets.ts` |
| 4 | Live Activity API: `banner`, `bannerSmall`, compact, minimal, four expanded regions; `start(props, url, staleDate)`, `update(props, staleDate)`, `end(policy, props, contentDate)`, `getInstances()`; push only with `enablePushNotifications` | yes | `start()` is synchronous and throws `LiveActivitiesNotSupportedException` when Live Activities are off; there is no API to ask first (PR #55784 open). Wrap it in try/catch so "does not nag" is true. | docs; `ios/LiveActivityFactory.swift`, `ios/LiveActivity.swift` |
| 5 | Minimum iOS 16.4 | partly | Pod and the plugin's default deployment target are 16.4, same as Expo core. But issue #55264 (10 Dec 2026, open) reports the Live Activity crashing the extension on iOS 17. Until fixed, gate the Live Activity to iOS 18+ or test on a 16.4 and a 17 device before promising it. | `ios/ExpoWidgets.podspec`; `plugin/src/ios/withIosWidgets.ts`; `expo-modules-core` podspec line 54; GitHub issue title |
| 6 | System-drawn time: `Text timerInterval`, `ProgressView timerInterval`, `isStale` without the app running | yes | `Text` has `date` + `dateStyle` (`timer`, `relative`, `offset`, `date`, `time`), `timerInterval`, `countsDown`, `pauseTime`; `ProgressView` has `timerInterval`, `countsDown`; docs state `isStale` (iOS 16.2+) turns true with the app suspended. `Gauge` and `AccessoryWidgetBackground` exist for the circular family. | `packages/expo-ui/src/swift-ui/Text/index.tsx`, `ProgressView/index.tsx`; docs `LiveActivityEnvironment` |
| 7 | "Case done, log it" as a SwiftUI `Link` | partly | `Link` exists in `@expo/ui/swift-ui` (`destination` string). Whether the widget renderer draws it is **not verified**: an open issue says `Toggle` is not rendered in iOS widgets (#54058), and the docs PR marking which components widgets support is still open (#50340). The URL passed to `start()` is already applied as `widgetURL` to the banner and the island, and the island's compact and minimal forms can only use that. Plan: `start(props, url)` carries the case link; try `Link` for the log link in the banner and expanded-bottom; fall back to the single URL. | `Link/index.tsx`; `ios/Widgets/WidgetLiveActivity.swift`; GitHub issue titles |
| 8 | Layout rules: `'widget'` function, JavaScriptCore in the extension, no hooks, async, imports or outer-scope values | yes | The docs add: not even a top-level `const` in the same file. So Flowline tokens cannot be imported into a layout; pass colours and sizes in props or declare them inside the function. | docs "The 'widget' directive"; `ios/Widgets/WidgetsJSRuntime.swift` |
| 9 | Not verified in the report: is a layout fixed at build time? | no (it is runtime) | The Babel plugin turns the function into a string; `createWidget` and `createLiveActivity` write that string to App Group defaults (`__expo_widgets_<name>_layout`, `__expo_widgets_live_activity_<name>_layout`) each time the app runs. The build-time registry is only a fallback for `initialLayout`. Fixed at build time: the `widgets[]` list (names, families) and the renderer bundle inside the extension (`ExpoWidgets.bundle`, built by an Xcode script phase), so a newer `@expo/ui` component needs a rebuild. | `babel-preset-expo/build/plugins/widgets-plugin.js`; `ios/WidgetObject.swift`; `ios/Widgets/WidgetsLayoutRegistry.swift`; podspec script phases |
| 10 | Live Activity can be added later on the same binary; plugin sets `NSSupportsLiveActivities` regardless | yes | `WidgetLiveActivity()` is always the last member of the generated widget bundle, and `NSSupportsLiveActivities = true` is always written. Side effect: Settings shows a Live Activities switch for Gas from Build A on. Docs warn never to add a `widgets[]` entry for a Live Activity (it breaks the build). | `plugin/src/ios/withWidgetSourceFiles.ts` (`addIndexSwiftChunk`); `withAppInfoPlist.ts`; docs |
| 11 | Data path: snapshots, timelines, layouts in `UserDefaults(suiteName: App Group)`; Live Activity props in the ActivityKit content state | yes | Also: the link passed to `start()` is stored in the activity's attributes; every future timeline entry is stored at once, so an opted-in title sits in defaults for all planned entries until the next write. The lock-on rewrite the report asks for is therefore required, not optional. | `ios/WidgetsStorage.swift`; `WidgetLiveActivity.swift` |
| 12 | Timeline plan: one entry per planned start plus a day roll-over | partly | The provider replays the stored entries with policy `.atEnd`; the extension computes nothing. After the last entry the widget is frozen until Gas is opened, so the last entry must be a neutral "Open Gas" state. `getSnapshot` returns the **first** stored entry, so the gallery can preview the oldest one (issue #51732, PR #51733 open): drop past entries on every write. | `ios/Widgets/TimelineProvider.swift`; `Utils.swift` `parseTimeline` |
| 13 | EAS: target `ExpoWidgetsTarget`, bundle ID `<app>.ExpoWidgetsTarget`, group `group.<app>`, `appExtensions` written to `extra`; first build interactive because the API key cannot register an App Group; "experimental support" | yes | All four confirmed word for word. `app.config.ts` appends `.dev` before plugins run, so the dev variant should derive `.dev.ExpoWidgetsTarget` and `group.<id>.dev` (reasoned from the code order, not run). `trimEntitlements` removes only `aps-environment`, so the App Group entitlement survives. Capability sync also **disables** capabilities missing from the entitlements. `ios.appleTeamId` is unset: EAS supplies the team, a local `expo run:ios --device` will not sign the extension. | `withEasConfig.ts`, `withIosWidgets.ts`, `withAppGroupEntitlements.ts`; docs `build-reference/app-extensions`, `ios-capabilities`; `expo/app.config.ts` |
| 14 | Extension build number follows `appVersionSource: remote` | could not check | The plugin writes the extension's `CFBundleVersion` from `ios.buildNumber ?? '1'` at prebuild (app.json has `"1"`). Whether EAS then bumps the extension with the app is not in the pages read. Check the first Build A archive for a version-mismatch warning before anything else. | `withWidgetSourceFiles.ts` `createInfoPlist`; `withTargetXcodeProject.ts` |
| 15 | Web gate: `.ios.tsx` widget files plus a no-op default service | partly | `expo-widgets` itself is web-safe: its non-native entry is a stub of no-ops. Two gaps. (a) `tsconfig.json` includes `**/*.tsx`, so `tsc` and ESLint (0 warnings) check the `.ios.tsx` files in the gate even though the web bundle skips them. (b) See row 16. | `src/ExpoWidgets.ts` vs `src/ExpoWidgets.native.ts`; `expo/tsconfig.json` |
| 16 | "The iOS file looks the module up with `requireOptionalNativeModule`, so JS on a binary without the module does nothing" | no | `expo-widgets` calls `requireNativeModule('ExpoWidgets')` at import; `@expo/ui/swift-ui` calls `requireNativeView('ExpoUI', …)` at import. A static import of a widget file from `systemSurfaces.ios.ts` throws on an older binary before any guard runs. Fix: in `systemSurfaces.ios.ts` call `requireOptionalNativeModule('ExpoWidgets')` from `expo` first, and only then `require()` the widget files. Add a gate test that no file outside that guard imports `expo-widgets` or `@expo/ui`. | `src/ExpoWidgets.native.ts`; `Text/index.tsx` |
| 17 | §4.4: `@expo/ui` pulls the real `react-native-worklets` because the Metro shim covers only gesture-handler | yes | `@expo/ui/swift-ui` re-exports `useNativeState` and `useWorkletCallback` from `State`, whose `optionalWorklets.ts` does `require('react-native-worklets')` inside try/catch. `tests/metro-reanimated.test.ts` pins only gesture-handler → shim and expo-router → real package, so no test breaks. `RNWorklets` and `RNReanimated` pods are already in the binary (`expo/ios/Podfile.lock`), so no crash and no new pod; the cost is bytecode and start-up (B-06i measured about 1 MB for both). Because the require is optional, extending the shim to importers under `@expo/ui` is safe: make it the default and add a test case, do not wait for a measurement. The extension's own bundle already resolves both packages to empty. "Seven files" was not counted. | `packages/expo-ui/src/swift-ui/index.tsx`, `src/State/optionalWorklets.ts`; `expo-widgets/metro.config.js`; `expo/metro.config.js`; `ops/LEDGER.md` B-06i |
| 18 | One privacy model: write-side rule, level 0 default, opt-in title never on accessory families, lock on forces level 0 | partly | Sound and consistent with the lock-cover rule, because the cover cannot reach these surfaces. Three additions. (a) Key the rule to the lock **setting**, not to the moment the lock engages: JS may not be running then. The report's wording does this; keep it in the test names. (b) `privacySensitive`, `redacted`, `unredacted`, `invalidatableContent` and `monospacedDigit` exist as `@expo/ui` modifiers; that the widget renderer applies them is not verified. (c) `app.json` declares two schemes, `gas-anesthesia` and `rork-app`; the link allow-list and its test must cover both. `app/+native-intent.tsx` already exists, so this is an edit, not a new file. | `modifiers/index.ts` lines 578–658; `expo/app.json`; `expo/app` listing |
| 19 | No `keylineTint`; only `activityBackgroundTint` | yes | The widget modifier file exports exactly `widgetAccentedRenderingMode` (images only), `widgetURL`, `activityBackgroundTint`. No `keylineTint`, no `activitySystemActionForegroundColor`, no `widgetAccentable`. Tinted Home Screen styling is therefore limited; design for it and check on a phone. | `packages/expo-ui/src/swift-ui/modifiers/widgets.ts` |
| 20 | No Control Center controls in `expo-widgets` | yes | The generated widget bundle contains only the declared widgets and `WidgetLiveActivity()`, and the plugin deletes and rewrites the target folder on every prebuild, so a hand-written `ControlWidget` cannot be added to it. | `withWidgetSourceFiles.ts` |
| 21 | `expo-app-intents` 0.5.24, alpha, 22 Dec 2026, first release 8 Jun 2026 | yes | Peers `*`; deps `@expo/ui ^58.2.1`, `commander`, `prompts`; `next` 0.6.6. Docs: "Recommended version: ~0.5.24", alpha. Pod needs Swift 6.0, iOS 16.4, and the `ExpoUI` pod. | `npm view`; docs `versions/v58.0.0/sdk/app-intents`; `ios/ExpoAppIntents.podspec` |
| 22 | Intents compile into the app target; no new target, App ID or App Group | partly | True, but the mechanism is Expo **inline modules**, which the docs head "experimental … subject to breaking changes" (page dated 30 Sep 2026). The plugin itself only validates `experiments.inlineModules.watchedDirectories`. Keep `app-intents/` at the project root (the plugin warns if it sits under `app/`). Open PR #55947 "[fingerprint] Include inline module files" suggests the fingerprint does not yet hash these Swift files (title only, not read). | `plugin/src/withAppIntents.ts`; docs `modules/inline-modules-reference` |
| 23 | Invocations and catalogs in the app's `UserDefaults.standard` | partly | Invocations: `UserDefaults.standard`, key `dev.expo.appintents.invocations.pending`, cap 100. Entity catalogs: a separate suite named `dev.expo.appintents`. Both are in the app's own container, so the conclusion (no shared container) holds. | `ios/AppIntentInvocationStore.swift`, `AppIntentEntityStore.swift` |
| 24 | JS API: `useAppIntents`, `removePendingInvocationAsync`, `setEntityCatalogAsync`, at-least-once delivery, 10 shortcuts, one parameter per phrase | yes | Web and old binaries are safe without a fallback file: the module is loaded with `requireOptionalNativeModule`, `isAvailable()` returns false, and the hook calls the handler once with an empty list. Mount the hook in `app/_layout.tsx`; persist handled IDs, since the docs say an in-memory set only de-duplicates within one session. | `src/ExpoAppIntentsModule.ts`, `src/index.ts`; docs |
| 25 | Spotlight through `registerIndexed` / `IndexedEntity` (iOS 18), `hideInSpotlight` | yes | The entity must also conform to `AppIntentEntityRecordConvertible`. `reindexEntitiesAsync(kind)` exists for a stale index. Catalogs live in UserDefaults; count Gas's library and crisis pages before publishing. | docs |
| 26 | iOS 26 `supportedModes` replaces `openAppWhenRun` | could not check | Apple's page was not read here. Expo's own SDK 58 example still uses `static let openAppWhenRun = true`. | docs example |
| 27 | `expo-quick-actions` 6.0.2: adopt, with a build check | no | Registry: 6.0.2, 27 May 2026, peer `expo: *`. README maps 6.0.2 to SDK 56 and 6.1.0 to SDK 57; 6.1.0 is not on npm and there is no SDK 58 row; last commit 25 Sep 2026. **Cold start is the problem.** The library sets `initial` from `launchOptions[.shortcutItem]` in `didFinishLaunching`. Gas on SDK 58 uses the scene life cycle (`UIApplicationSceneManifest` and `SceneDelegate: ExpoAppSceneDelegate` in the local prebuild). Under scenes that launch option is empty; Expo forwards the cold-start item to `application(_:performActionFor:)` straight after starting React Native, which posts the event before any JS listener exists. Result expected: the app opens on Today and the action is lost. Upstream agrees: PR #61 "Report cold-start shortcut as `initial` under UIKit scene lifecycle" (18 Sep 2026), issues #63 and #54, PRs #64 and #67, all open. Also `expo-quick-actions/router` imports `expo-router/build/hooks` (present in 58.0.35; PR #72 open) and its own doc says not to call `useQuickActionRouting` in the root layout. Inferred from source, not run on a device. | `npm view`; repository README, `ios/AppDelegate.swift`, `ios/ExpoQuickActionsModule.swift`, `src/router.ts`, issue list; `expo/node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift:83-87`; `expo/ios/Gasdev/Info.plist:79` |
| 28 | Voltra 2.9.1 as fallback only | yes | 16 Dec 2026; `@use-voltra/ios-client` pins `@expo/config-plugins ~10.1.2` and `@expo/plist ^0.3.5` against the installed 58.0.14. Lock Screen family support not checked. | `npm view` |
| 29 | `@bacons/apple-targets` 5.0.0 later, for controls | partly | 17 Jul 2026; peer `expo >=52`; pins `@expo/prebuild-config ~55.0.6` against the installed 58.0.21. README confirms control widgets, `_shared`, `reloadControls`, `ios.appleTeamId`, and the "theoretically handled by EAS" caveat. "Default deployment target 18.0" not confirmed (the README example shows `15.1`). Unstated risk: two plugins would each add a target to one Xcode project with different project parsers. Keep it out of 2.0. | `npm view`; repository README |
| 30 | Avoid `expo-live-activity`, `react-native-widget-extension`, `expo-spotlight`; avoid push; stay on SDK 58 | yes | Registry facts match (0.4.2 on 1 Jun 2026; 0.3.0 on 25 May 2026 with `@expo/config-plugins ~56.0.0`; 0.1.6 on 21 Sep 2026; `next` tags 59.0.6 and 0.6.6). Archive status not re-read. | `npm view` |
| 31 | §4.6: `runtimeVersion: appVersion` can send new JS to an older 2.0.0 binary | yes | Confirmed in the working tree (`app.json` `runtimeVersion` and `updates.url`; `expo-updates ~58.0.25` in `package.json`). With row 16 unfixed this is a crash on launch, not a no-op. The `fingerprint` policy the report offers may miss inline-module Swift (row 22); bumping the version with every native change is the sure fix. | `git diff -- expo/app.json expo/package.json` |
| 32 | Order of work: Build A, then widgets and the Live Activity as JS only | partly | True for a dev client. TestFlight testers get JS-only work only through another build or an EAS Update, and no shipped binary has `expo-updates` yet. Plan either one later TestFlight build after steps 3 and 4, or make Build A the first build with updates and a version bump rule. | rows 9 and 31 |
| 33 | Apple facts: 8 h + 4 h Live Activity life, 4 KB payload, 40–70 refreshes a day, `privacySensitive` semantics, Data Protection placeholder, review guidelines 2.5.16, 4.4, 4.5.3, 1.4.2 | could not check | Apple's pages were not opened in this run. Nothing read here contradicts them. | none |

---

## 2. Missed by the report

1. **`widgets[].ios.initialLayout`.** Needed for a widget to show anything before Gas has run once after install;
   otherwise the tile is a blank system fill (`EntryView.swift`). Set it for all three kinds in Build A, since it is
   native config.
2. **Quick actions under the scene life cycle** (row 27). Options, best first: hold S-100 until a phone shows a cold-start
   action routed; or apply upstream PR #61 as a patch and test; or write a local module of about 60 lines that reads
   `connectionOptions.shortcutItem`. App Shortcuts already give Log, Paste and Crisis in Spotlight and on the Action
   Button, so S-100 is the only loss if it slips.
3. **Inline modules are experimental** (row 22), on top of the alpha label. Pin `expo` and `expo-app-intents` exactly and
   treat any SDK patch bump as a rebuild.
4. **Import guard** (row 16) and a gate test for it.
5. **TestFlight delivery of JS-only steps** (row 32).
6. **Open upstream issues, read 24 Dec 2026:** #55264 Live Activity crash on iOS 17; #55393 "Build ExpoWidgets Bundle"
   ERR_MODULE_NOT_FOUND (the script needs `@expo/spawn-async` and `resolve-workspace-root`; both are in Gas's
   `node_modules` today only because npm hoists them; fix PR #55454 open); #47166 Live Activity `colorScheme` always
   light, so the layout must not branch on it; #52855 widget buttons slow down with long timelines (interactive widgets
   only); #54058 `Toggle` not drawn in widgets, so the supported component set on iOS is narrower than `@expo/ui`.
7. **`start()` blocks the JS thread** (PR #54962 adds `startAsync`, open). Call it after the "In room" animation, not
   inside it.
8. **The extension build runs a second Metro export** (`expo export:embed` with `expo-widgets`' own Metro config) in an
   Xcode script phase on every build. Gas's `metro.config.js` is not used there. Expect a longer EAS build; record the
   time before and after.
9. **The `'widget'` Babel plugin switches on for every bundle** once the package is installed, web included. Re-measure
   the web export numbers the gate pins straight after `npx expo install`, before any feature code.
10. **Options not weighed that fit the owner's brief:** configurable widgets with a dynamic enum (the resident picks
    which ACGME category `GasPace` follows; iOS 17+, already in the API); `levelOfDetail` (iOS 26+) for a simpler far
    view; `addUserInteractionListener` if an interactive button is ever allowed. An interactive "tick" button would change
    case data outside the app and so breaks the report's own open-only rule; leaving it out is right.

---

## 3. What was not verified here

- Nothing was built; every "will fail" above is read from source, not seen on a device.
- Apple documentation and App Review guideline text (row 33, row 26).
- Whether EAS bumps the extension's build number (row 14).
- Whether `Link`, `privacySensitive` and `redacted` render inside the widget extension (rows 7, 18).
- Voltra's Lock Screen families; apple-targets' default deployment target; archive status of `expo-live-activity`.
- GitHub issue and PR bodies: only titles and dates were read.
