# Widgets, Live Activities and system surfaces for Gas 2.0 (research report)

**Written:** 24 Dec 2026, read-only. Nothing was installed, prebuilt, built or run. Every version and date below was
read on 24 Dec 2026 from the npm registry, the Expo SDK 58 docs, the `sdk-58` branch of github.com/expo/expo, Apple's
documentation data, or the project files. Anything else is marked **not verified**.

**Where this file is:** the task asked for `scratchpad/reports/native-widgets-live-activities.md`. The session was in
plan mode, which allows writing only to this plan file, so the full report is here instead. Copy it if the other path
is needed.

**Builds on:** `ops/design/WIDGETS.md` (P-06 memo, 17 Dec 2026), `ops/design/SIRI.md`, `ops/THREAT-MODEL.md` T17,
`expo/app.json`, `expo/app.config.ts`, `expo/eas.json`. It does not repeat the memo; it updates it.

---

## 0. One screen

- **Stack to adopt:** `expo-widgets` 58.0.35 (with `@expo/ui` 58.2.1) for Home Screen widgets, Lock Screen widgets, the
  Live Activity and the Dynamic Island; `expo-app-intents` 0.5.24 (alpha) for App Shortcuts, Siri, Spotlight and the
  Action Button; `expo-quick-actions` 6.0.2 for the Home Screen long-press menu. All three are config-plugin modules;
  only `expo-widgets` adds a second signed target.
- **One new fact that changes the Siri plan:** `expo-app-intents` compiles the Swift intents into the **app target**
  (Expo inline modules). The intent runs in Gas's own process, so the Siri hand-off (B-29c, T17) no longer needs an App
  Group at all. The App Group is needed only for the widget extension.
- **Two facts that settle open lines in WIDGETS.md:**
  1. `privacySensitive()` hides text on a locked phone only if the person has turned off Lock Screen widget access in
     Settings (Apple, "Creating a widget extension"). It is not a default protection. So the rule stays: a title is
     never written to the snapshot unless the resident opted in.
  2. Apple documents a ready-made form of the memo's option (c): the Data Protection capability on the widget
     extension makes WidgetKit show a placeholder while the phone is locked. It applies to every widget in the
     extension, so it would blank the Lock Screen widgets. Not recommended.
- **No library offers Control Center controls.** A code search of expo/expo and callstackincubator/voltra for
  `ControlWidget` returned 0 results. Controls need Swift in a widget extension (`@bacons/apple-targets`). The Action
  Button does not need a control: it runs App Shortcuts (Apple HIG, "Action button").
- **The Live Activity needs no push.** Elapsed time and countdowns are drawn by the system (`Text timerInterval`,
  `ProgressView timerInterval`). Progress updates happen while Gas is open, which is where boxes are ticked.
  `isStale` turns true without the app running, so the layout can change when a timer ends.
- **Order:** foundation and first signed build, then widgets, then shortcuts and quick actions, then the Live
  Activity, then Spotlight, then controls (optional). Two TestFlight builds cover everything except controls.
- **Owner:** one interactive `eas build` signed in with the Apple ID per profile (EAS cannot register an App Group with
  an API key), three small decisions (§7), one phone sitting per build (§8).
- **Risks to watch:** `expo-app-intents` is alpha; EAS support for plugin-made extensions is still labelled
  experimental; the uncommitted `expo-updates` change uses `runtimeVersion: appVersion`, which can send JS that needs
  a new native module to an older 2.0.0 binary (§4.6).

---

## 1. What the project files say today

| File | What matters here |
|---|---|
| `ops/design/WIDGETS.md` | No-go for 2.0 on 17 Dec; go only on the owner's word. The owner gave it on 24 Dec. Its engineering facts hold; two of its "not confirmed" lines are now answered (§0, §9). |
| `ops/design/SIRI.md` | Four shortcuts (log, repeat, open, ask); free text saved to an App Group file with complete protection; intents require the device unlocked. The App Group part can go (§2.2). |
| `ops/THREAT-MODEL.md` | T17 covers the Siri App Group hand-off. There is no row for widgets, the Live Activity, deep links from system surfaces or the Spotlight index. Add them before building (§4.5). |
| `expo/app.json` | Plugins: expo-router, expo-font, expo-local-authentication, expo-splash-screen. Scheme `gas-anesthesia`. No `ios.entitlements`, no `appleTeamId`, no extension. Working tree adds `expo-updates` with `runtimeVersion: { policy: "appVersion" }` (uncommitted). |
| `expo/app.config.ts` | Dev variant appends `.dev` to the bundle ID; `trimEntitlements` deletes `aps-environment` from the app target. |
| `expo/eas.json` | Profiles development, simulator, preview, testflight, production; `appVersionSource: remote`, `autoIncrement`. No credentials source set, so EAS manages credentials. |
| `expo/metro.config.js` | The Reanimated and worklets shim applies only to imports made from inside gesture-handler. Any other importer gets the real package. This matters for `@expo/ui` (§4.4). |
| `ops/DECISIONS.md` | D-97 (one native module only) and D-60 FR6 (each native dependency proposed in its packet) are the rules the owner's 24 Dec answer lifts. Record that answer as a new decision before installing. D-05, D-14, D-60 FR4 (red is crisis only, purple is "Suggested" only), D-74, D-88 bind the designs below. |

---

## 2. The options, as they stand on 24 Dec 2026

### 2.1 `expo-widgets` 58.0.35 with `@expo/ui` 58.2.1 (first-party) — **adopt**

- **Read:** registry (58.0.35 published 22 Dec 2026; `next` is 59.0.6); docs
  https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ ; source on `sdk-58`. Stable since SDK 56 (Expo blog, 18 Jun
  2026). Depends on `@expo/ui ~58.2.1` and `@expo/plist`.
- **Supports:** Home Screen families `systemSmall`, `systemMedium`, `systemLarge`; Lock Screen families
  `accessoryCircular`, `accessoryRectangular`, `accessoryInline`; timelines (`updateTimeline`, `getTimeline`);
  interactive buttons (iOS 17+, `Button onPress` returns new props, runs with no app process); configurable widgets
  (iOS 17+); Live Activities with `banner`, `bannerSmall` (CarPlay and watchOS), `compactLeading`, `compactTrailing`,
  `minimal` and four expanded regions; `start(props, url, staleDate)`, `update`, `end(policy, props, contentDate)`,
  `getInstances()`; push tokens and push-to-start (iOS 17.2+) only when `enablePushNotifications` is on.
- **Does not support:** Control Center controls (0 code-search hits for `ControlWidget`); no watch app.
- **Layouts:** JSX from `@expo/ui/swift-ui` in a function marked `'widget'`. It runs in a JavaScriptCore context inside
  the extension (`ios/Widgets/WidgetsJSRuntime.swift`): no hooks, no async, no imports, no outer-scope values.
- **Data path:** `WidgetsStorage.swift` writes snapshots, timelines and layouts to `UserDefaults(suiteName: <App Group>)`.
  Live Activity props travel in the ActivityKit content state (system-held, 4 KB limit for attributes plus state); the
  Live Activity's layout string is written to the same UserDefaults (`LiveActivityFactory.swift`). Protection class is
  the default, "complete until first user authentication" (WIDGETS.md §4).
- **Updates:** `updateSnapshot`, `updateTimeline`, `reload()` from the app; reloads while the app is in the foreground
  do not count against WidgetKit's daily budget (Apple, "Keeping a widget up to date": 40 to 70 refreshes a day for a
  widget seen often; timeline entries at least about 5 minutes apart). Live Activity: `Activity.request` from the
  foreground only (Apple, `request(attributes:content:pushType:)`), `update` and `end` from JS.
- **EAS:** the plugin adds target `ExpoWidgetsTarget`, bundle ID `<app id>.ExpoWidgetsTarget`, group
  `group.<app id>`, and writes `extra.eas.build.experimental.ios.appExtensions` (`plugin/src/ios/withEasConfig.ts`).
  EAS then makes a second App ID and profile. Registering and assigning an App Group needs Apple ID (cookie) sign-in;
  the App Store Connect API cannot (https://docs.expo.dev/build-reference/ios-capabilities/). Plugin-made extensions
  are still headed "experimental support" (https://docs.expo.dev/build-reference/app-extensions/).
- **Minimum iOS:** 16.4 (the app's floor). Lock Screen families iOS 16.0 (Apple, `WidgetFamily.accessoryCircular`
  `introducedAt`); interactive and configurable widgets and `containerBackground` iOS 17; tinted rendering iOS 18.
- **Simulator:** widgets and Live Activities render in the iOS Simulator (from memory, **not verified** this session).
  The simulator does not enforce data protection and has no real lock, so locked-phone behaviour is phone-only.
- **Review risk:** low. Guideline 2.5.16 (widgets related to the app), 4.4 (disclose extensions in marketing text),
  4.5.3 (no spam through Live Activities), HIG "avoid displaying sensitive information".

### 2.2 `expo-app-intents` 0.5.24 (first-party, **alpha**) — **adopt for open-the-app shortcuts and Spotlight**

- **Read:** registry (0.5.24 published 22 Dec 2026; first release 8 Jun 2026; `next` 0.6.6); docs
  https://docs.expo.dev/versions/v58.0.0/sdk/app-intents/ (labelled alpha, "frequent breaking changes"); source on
  `sdk-58` (`ios/AppIntentDispatcher.swift`, `ios/AppIntentInvocationStore.swift`). Depends on `@expo/ui ^58.2.1`.
- **How it works:** `npx expo-app-intents init` writes Swift into `expo/app-intents/` (`AppShortcuts.swift`,
  `AppIntentsSetup.swift`, one file per intent). Config: plugin `"expo-app-intents"` plus
  `experiments.inlineModules.watchedDirectories: ["app-intents"]`. The Swift compiles into the **app target**, which
  is what lets Xcode extract the App Intents metadata. An intent's `perform()` calls
  `AppIntentDispatcher.shared.dispatch(name:params:)`; the dispatcher saves the invocation, then emits it to JS if JS
  is running. JS reads with `useAppIntents(handler)` and must call `removePendingInvocationAsync(id)`. Delivery is
  at-least-once; the queue holds 100.
- **Supports:** App Shortcuts with Siri phrases (limit 10; each phrase carries the app name; one parameter), entities
  and string queries fed from JS (`setEntityCatalogAsync(kind, entities)`), Spotlight through `registerIndexed`
  (`IndexedEntity`, iOS 18.0) and `hideInSpotlight`, donations, on-screen entity association (iOS 18.4, Xcode 27).
- **Does not document:** Control Center controls, widget intents, snippets, `authenticationPolicy` by name. Those can
  still be written by hand because the Swift is Gas's own.
- **Data path:** invocations and entity catalogs sit in the app's own `UserDefaults.standard`
  (`AppIntentInvocationStore.init(defaults: .standard)`), default protection class. No App Group.
- **EAS:** no new target, no new App ID, no App Group. App Intents need no entitlement (from memory, **not verified**).
- **Minimum iOS:** 16.4 for the runtime. `IndexedEntity` iOS 18.0. iOS 26 replaces `openAppWhenRun` with
  `supportedModes` (Apple's App Intents 2027 skill, `references/execution-modes.md`); gate with `#available`.
- **Review risk:** low for intents that open a screen (guideline 2.5.11). Alpha API is the engineering risk: pin the
  exact version, keep the Swift small, and treat every upgrade as a rebuild-and-retest.
- **Effect on SIRI.md and T17:** the free-text intent can write the raw text to a complete-protection file in the
  app's own container and dispatch only an entry ID. No shared container, so T17's "file shared by the intent and the
  app" becomes "file in the app's container". Do not pass raw spoken text through `params`: it would land in
  UserDefaults at the default protection class.

### 2.3 Voltra 2.9.1 (Callstack) — **keep as the fallback, do not add**

- **Read:** registry (`voltra` CLI, `@use-voltra/ios`, `@use-voltra/ios-client` all 2.9.1, 16 Dec 2026); docs
  https://use-voltra.dev/llms-full.txt ; repository callstackincubator/voltra (879 stars, 47 open issues, pushed 16 Dec
  2026, MIT).
- **Supports:** Live Activities (Lock Screen, Dynamic Island, supplemental families for Watch and CarPlay), Home
  Screen widgets, `scheduleWidget` timelines, a `Timer` component, charts, gradients, configurable and server-driven
  widgets, APNs updates, `privacySensitive` and `redacted` through native modifiers, an in-app
  `VoltraWidgetPreview`. Accessory families appear in its fallback order; the plugin's `supportedFamilies` doc lists
  only the three system sizes (**Lock Screen support not verified**). No Control Center controls.
- **Data path:** App Group (`groupIdentifier`); the app renders JSX to a payload the extension draws. Live Activity
  payloads are kept under about 3.3 KB.
- **Plugin:** `@use-voltra/ios-client`; extension deployment target defaults to 17.0; target name
  `{AppName}LiveActivity`. Needs iOS 16.4+.
- **Why not now:** it does the same job as the first-party module that already ships with SDK 58, and its client pins
  `@expo/config-plugins ~10.1.2`, far behind SDK 58 (registry). Two widget systems would mean two extensions and two
  App IDs. Use it only if `expo-widgets` blocks on a real phone.

### 2.4 `@bacons/apple-targets` 5.0.0 — **later, for controls and a watch app**

- **Read:** registry (5.0.0, 17 Jul 2026; depends on `@expo/prebuild-config ~55.0.6`); repository
  EvanBacon/expo-apple-targets (pushed 8 Nov 2026, 76 open issues).
- **What it is:** a config plugin that links hand-written Swift targets kept in `targets/<name>/` with an
  `expo-target.config.js`. Types include `widget`, `app-intent`, `watch`, `watch-widget`, `spotlight`.
  `ExtensionStorage` (`set`, `get`, `remove`, `reloadWidget`, `reloadControls`) writes App Group UserDefaults.
  Control widgets are supported on iOS 18+, with intents in `targets/_shared` so the app and the extension both compile
  them. Default deployment target 18.0. Needs `ios.appleTeamId` in app config.
- **Caveats in its own README:** code signing is "theoretically handled entirely by EAS Build"; the author tested end
  to end with one widget; the Xcode project parser is described as lightly tested.
- **Use for Gas:** the only practical route to Control Center controls in 2.x, as a second small extension beside
  `ExpoWidgetsTarget` (its own App ID and profile). Not needed for anything else in this report.

### 2.5 `expo-live-activity` 0.4.2 — **avoid**

Archived on 1 Jun 2026; its README says the library is deprecated and points to `expo-widgets`. Fixed template
layout. Last stable release 18 Nov 2025 (registry).

### 2.6 `react-native-widget-extension` 0.3.0 — **avoid**

A plugin that copies a folder of your own Swift into a widget target (25 May 2026, registry). Widgets must be written
in Swift. `@bacons/apple-targets` does this better, and `expo-widgets` removes the need.

### 2.7 Swift extension with Gas's own config plugin — **avoid unless both libraries fail**

Full control (file protection class, controls, watch), highest cost: the plugin must edit the Xcode project, keep
entitlements and versions in step, and declare `appExtensions` for EAS by hand. Nothing in the designs below needs it.

### 2.8 `expo-quick-actions` 6.0.2 — **adopt, with a build check**

- **Read:** registry (6.0.2, 27 May 2026); README. Not an official Expo package. The README's table lists 6.1.0 for
  SDK 57, but the registry's latest is 6.0.2, and SDK 58 is not listed: **SDK 58 support not verified**.
- **What it does:** Home Screen long-press actions. Static `iosActions` in the plugin (SF Symbol icons with
  `symbol:`), `useQuickActionRouting()` for expo-router, `initial` for the action that opened the app. Four actions at
  most on iOS.
- **Data:** none. **EAS:** no new target. **Simulator:** long-press works there (from memory, **not verified**).

### 2.9 `expo-spotlight` 0.1.6 — **avoid**

Third-party, 32 stars, last push 21 Sep 2026. `expo-app-intents` covers Spotlight on iOS 18+ through `IndexedEntity`.

### 2.10 ActivityKit push and push-to-start — **avoid in 2.x**

Needs `aps-environment`, a server holding tokens, and a change to the privacy policy's "no push" line.
`trimEntitlements` in `expo/app.config.ts` removes the entitlement today. Nothing in the designs needs remote updates.

### 2.11 Expo SDK 59 — **do not move now**

`expo-widgets` 59.0.6 and `expo-app-intents` 0.6.6 are on the `next` tag (22 Dec 2026). An SDK change in the last
sessions would reopen every gate number.

---

## 3. One privacy model for every surface

A widget or Live Activity is drawn outside Gas's process, so the app-lock cover cannot hide it (WIDGETS.md §6).
The rule is therefore about what is **written**, not what is shown.

| Level | When | What may be written to the snapshot or the Live Activity |
|---|---|---|
| 0, the default | Always, until the resident changes it | Counts, clock times, elapsed time, stage name ("Prep", "In room", "Log"), ACGME category names with counts. No title, age, attending, site, note or free text. |
| 1, opt-in | Preference "Show case names on widgets and the Lock Screen" is on **and** the app lock is off | Level 0 plus the case title, only if `findIdentifiers` (`expo/utils/deidentify.ts`) finds nothing in it. Marked `privacySensitive()` so iOS's own setting can still hide it. Home Screen families and the Live Activity only. |
| Lock Screen families | Always | Level 0 only. A title never goes to `accessoryCircular`, `accessoryRectangular` or `accessoryInline`, opt-in or not. |
| App lock on | Whenever the app lock is on | Level 0, whatever the opt-in. Turning the lock on rewrites the snapshot and updates any running Live Activity at once. |
| Erase data, delete account, sign-out of the log | At once | Zero snapshot, `reload()`, end every Live Activity (`getInstances()` then `end('immediate')`), clear the entity catalogs of anything not public. |

Supporting facts:
- A Home Screen widget is also visible from a locked phone (Today View), so "Home Screen" is not a private place.
- `privacySensitive()` redacts only when the person has turned off Lock Screen widget access under Face ID & Passcode,
  or hides sensitive content on the Always-On display (Apple, "Creating a widget extension"). It is a second layer.
- Buttons and toggles on a widget or Live Activity are inactive on a locked device until the person authenticates
  (Apple, "Adding interactivity to widgets and Live Activities"). Links open the app, which then shows the lock cover.
- A deep link from a system surface **opens a screen and changes nothing**. Any other app can open
  `gas-anesthesia://…`, so no URL may mark a case done, file it or delete it.
- Crisis is never gated by the app lock (WIDGETS.md rule 2). A Crisis shortcut opens the crisis list; iOS itself asks
  for the passcode first if the phone is locked.

---

## 4. Shared engineering

### 4.1 Files (proposed)

| File | Role | Runs in the web gate |
|---|---|---|
| `expo/content/systemSnapshot.ts` | Pure function: stores in, `{ v, updatedAt, level, next?: { at, prepDone, prepTotal, title? }, toFinish, readyToFile, pace: [{ label, done, need }], inRoom?: {...} }` out. Applies §3. | Yes: unit tests |
| `expo/content/systemLinks.ts` | The deep links each surface may use, as an allow-list; parsed in `app/+native-intent.tsx`. | Yes |
| `expo/services/systemSurfaces.ts` | Default (web, Android): every function is a no-op and `available` is false. | Yes |
| `expo/services/systemSurfaces.ios.ts` | Subscribes to the stores (`acgmeCaseStore`, `filingStore`, `boardStore`/`scheduleStore`, `preferencesStore`, `appLockStore`), waits 1 s after the last change, then `updateTimeline` and `instance.update`. | No (platform file) |
| `expo/widgets/*.ios.tsx` | `createWidget` and `createLiveActivity` layouts with the `'widget'` directive. | No |
| `expo/app-intents/*.swift` | App-owned Swift intents (§5d). | No |

- **The switch:** one preference group "Widgets and Lock Screen" (case names opt-in; Live Activity on or off; timers'
  labels) and one constant `SYSTEM_SURFACES` read from `extra` so a build can ship with the code dark. The iOS file
  looks the native module up with `requireOptionalNativeModule`, so JS that reaches a binary without the module does
  nothing instead of crashing.
- **Counts come from the Log tab's own functions** (D-88: a case counts once it could be filed; a filed case edited
  later is not "ready to file"). The builder names them; this read did not find them.

### 4.2 Tests the gate can run

- Snapshot at level 0 contains none of: title, attending, site, age, note. Property test over the synthetic fixtures.
- App lock on forces level 0. Opt-in off forces level 0. A title with an identifier is dropped.
- Accessory payload never has a title key.
- Live Activity props serialise under 3 KB (limit 4 KB for attributes plus state).
- Timeline has one entry per planned start plus a day-rollover entry, never closer than 5 minutes.
- Every link in `systemLinks.ts` resolves to a route and none maps to a mutation.
- Erase data yields the zero snapshot.

### 4.3 Config and credentials

- `expo/app.json`: add `["expo-widgets", { "widgets": [...], "enablePushNotifications": false, "frequentUpdates": false }]`,
  `"expo-app-intents"`, `["expo-quick-actions", { "iosActions": [...] }]`, and
  `experiments.inlineModules.watchedDirectories: ["app-intents"]`. Leave `bundleIdentifier` and `groupIdentifier`
  unset (WIDGETS.md §2) so the dev variant gets its own `.dev` extension and group.
- **Declare every widget kind in the first build.** `widgets[]` is native config; a Live Activity is not
  (`createLiveActivity` registers at runtime and the plugin sets `NSSupportsLiveActivities` even for a widget-only
  build). So the Live Activity can be built later against the same binary.
- Check before the first build: `npx expo config --type introspect` for both variants shows
  `extra.eas.build.experimental.ios.appExtensions` with the right bundle ID and group. `app.config.ts` spreads
  `config.extra`, so the entry should survive, but this was not run.
- New identifiers, all made by EAS on an interactive build:

  | Identifier | TestFlight and store | Development variant |
  |---|---|---|
  | App Group | `group.app.rork.anesthassist-medical-suite` | `group.app.rork.anesthassist-medical-suite.dev` |
  | Extension App ID | `app.rork.anesthassist-medical-suite.ExpoWidgetsTarget` | `app.rork.anesthassist-medical-suite.dev.ExpoWidgetsTarget` |
  | Profiles | one more distribution profile | one more ad hoc or development profile |

  The app's own bundle ID does not change.

### 4.4 Bundle and start-up

`@expo/ui` has seven source files that import `react-native-worklets` as an optional peer
(`src/State/optionalWorklets.ts` and others). Gas's Metro shim covers only gesture-handler's imports, so `@expo/ui`
would get the real package. Before and after adding it, measure the iOS bundle size and cold start (the B-06i
numbers), and extend the shim if `@expo/ui/swift-ui` pulls worklets into start-up. **Not measured.**

### 4.5 Threat-model rows to add first

- **T-widget:** snapshot in App Group UserDefaults at the default protection class; readable after first unlock.
  Mitigation: §3 levels; tests in §4.2.
- **T-activity:** Live Activity visible on the Lock Screen, Always-On display, StandBy, a paired Watch and CarPlay.
  Mitigation: level 0 by default; no drug, dose or clinical number; ended on case done and on erase.
- **T-links:** any app can open a `gas-anesthesia://` link. Mitigation: allow-list, open-only, lock cover on arrival.
- **T-spotlight:** the on-device index holds library and crisis page titles only; never a case, note or attending.
- **T17 (revise):** with app-target intents the raw Siri text stays in the app's container.

### 4.6 A risk outside this task, seen in the working tree

The uncommitted change adds `expo-updates` with `runtimeVersion: { policy: "appVersion" }`. Every 2.0.0 build then
shares one runtime version. A JS update that imports `expo-widgets` could reach a 2.0.0 binary built before the module
was added. The optional-module lookup in §4.1 protects these surfaces; the wider fix is the `fingerprint` policy or a
version bump with each native change. Raise it with the owner before the first update is published.

---

## 5. Designs

Colour: Flowline tokens only; no red anywhere outside a crisis surface and no purple (D-60 FR4). Digits use
`monospacedDigit()`. Each layout reads `environment.widgetRenderingMode` (`fullColor`, `accented`, `vibrant`) and
`isLuminanceReduced`, and uses `containerBackground` on iOS 17+.

### (a) Home Screen widgets

Three kinds, declared in `widgets[]`:

| Kind | Families | Shows at level 0 | Adds at level 1 | Tap |
|---|---|---|---|---|
| `GasNextCase` | small, medium, plus the three accessory families | Next start time, a system-drawn relative time ("in 2 h"), prep ring "4 of 9", count of cases today. Medium adds the two after it as times with their prep counts. | The title under the time | Small: the case page. Medium: each row links to its case. |
| `GasLogbook` | small, medium | "2 to finish", "1 ready to file", filed this week. Medium adds the oldest unfinished case's age in days. | Nothing | Log tab, filtered to the row tapped |
| `GasPace` | small, medium | The three ACGME categories furthest behind pace: label, done of needed, a bar. Small shows one ring for all minimums met. | Nothing | Log tab progress |

- **Empty states:** "No case planned" with a "Paste a plan" link; "Log is up to date"; before first use, the app name
  and "Open Gas to start". Never a spinner or placeholder text.
- **Data:** `systemSnapshot` from the board or schedule store, the case workspace (`CaseStatus`:
  `planned | prepared | done | ready | filed`, `expo/content/caseWorkspace.ts`), the filing store and the ACGME
  targets.
- **Updates:** `updateTimeline` 1 s after any store change and on foreground; one entry per planned start so "next
  case" moves on while Gas is closed; relative times are drawn by the system.
- **Path and effort:** `expo-widgets`; M (snapshot, three layouts, tests). 
- **On a real phone:** add each size from the gallery; light, dark, tinted and clear Home Screen styles; the Today
  View from a locked phone; a title appearing only after the opt-in; lock on wiping the title within a second;
  VoiceOver reading order; the timeline moving on overnight with Gas closed; StandBy.

### (b) Lock Screen widgets

| Family | Content (level 0 only) |
|---|---|
| `accessoryCircular` | A gauge ring of prep progress for the next case with the number of cases today in the centre; with no case today, the count ready to file. |
| `accessoryRectangular` | Line 1: "Next 07:30 · prep 4/9". Line 2: "2 to finish · 1 to file". |
| `accessoryInline` | "Next 07:30 · 2 to finish" |

- **Privacy default:** counts and times only, always. No opt-in changes this.
- **Path and effort:** same `GasNextCase` kind with extra families; S once (a) exists.
- **On a real phone:** the vibrant rendering on a photo wallpaper; Always-On display dimming; behaviour with
  "Lock Screen Widgets" turned off under Allow Access When Locked; after a restart before the first unlock (the
  system shows a placeholder).

### (c) Live Activity and Dynamic Island: "case in the room"

- **Start:** when the resident marks a case in the room (`markInRoom`, `expo/content/caseNow.ts`); the app is in the
  foreground, as ActivityKit requires. The first time, Gas asks once: "Show the case timer on the Lock Screen?" (On /
  Not now). After that, a preference. iOS adds its own allow prompt on the Lock Screen.
- **Content at level 0:**

  | Slot | Content |
  |---|---|
  | Lock Screen `banner` | "Case in room", elapsed time (`Text timerInterval` from the in-room time), stage, a progress bar with "6 of 9", up to two resident-started timers, and a link "Case done, log it". |
  | `compactLeading` | The Gas mark |
  | `compactTrailing` | Elapsed time |
  | `minimal` | A small progress ring, or the elapsed time |
  | `expandedLeading` / `expandedTrailing` | Stage; elapsed time |
  | `expandedCenter` | Empty at level 0; the title at level 1 |
  | `expandedBottom` | Checklist progress, the next timer, the "Case done, log it" link |
  | `bannerSmall` (Watch Smart Stack, CarPlay) | Elapsed time and "6 of 9"; no link |

- **"Case done, log it":** a SwiftUI `Link` to `gas-anesthesia://case/<id>?stage=log`. Apple asks for `Link` or
  `widgetURL`, not a button, when the action only opens the app. It opens the case page at its Log stage; the resident
  confirms there. The link itself changes nothing (§3).
- **Timers the resident starts:** a countdown or a count-up started from the case page, drawn with
  `Text timerInterval` and `ProgressView timerInterval`. At level 0 the label is "Timer 1", "Timer 2". At level 1 the
  resident's own short label may show. Gas never proposes a timer, an interval or a drug name by itself, and no dose
  or drug prompt ever appears (D-05, App Review 1.4.2 on dosage calculators). When a timer ends: a local notification
  with neutral text ("Timer finished"), scheduled through `expo-notifications`, which is already in the binary; and
  `staleDate` set to the next timer's end so `environment.isStale` lets the layout show "Timer finished" with the app
  suspended.
- **Updates:** `instance.update` 1 s after a tick, a stage change or a timer change, all of which happen in the app.
  No push.
- **End:** on case done, `end(after(now + 15 min), finalProps)` showing "Case done · 2 h 14 min" (Apple HIG suggests
  15 to 30 minutes). On relaunch, `getInstances()` and end any activity whose case is no longer in the room.
- **Limits to state in the copy:** eight hours active, then up to four more on the Lock Screen (Apple, "Displaying
  live data with Live Activities"). Set the timer's upper bound to the eight-hour mark; when stale, show "Open Gas for
  the time". Height over 160 points may be cut off.
- **Data:** case ID, in-room time, stage (`Stage = "prep" | "room" | "log"`, `expo/features/case/caseView.ts`),
  checklist done and total, timers `{ id, endsAt | startedAt, label? }`.
- **Path and effort:** `expo-widgets` `createLiveActivity`, JS only on top of the first build; M to L.
- **On a real phone only:** Dynamic Island compact, minimal and expanded (iPhone 14 Pro or later); the Lock Screen
  while locked; Always-On display; StandBy; a paired Watch's Smart Stack; two activities at once (two cases marked in
  room); the timer at the eight-hour limit; relaunch after the app is killed mid-case; the link while locked (asks for
  Face ID, then shows the lock cover, then the case); Live Activities turned off in Settings (Gas shows nothing and
  does not nag); VoiceOver.

### (d) Shortcuts, Action Button, quick actions and controls

**App Shortcuts (`expo-app-intents`, Swift in `expo/app-intents/`)**

| Shortcut | Example phrases | What it does |
|---|---|---|
| Log a case | "Log a case in Gas" | Opens `/log/new-case` |
| Paste a plan | "Paste a plan in Gas" | Opens `/paste-plan` |
| Crisis | "Open crisis in Gas"; with one parameter, "Open malignant hyperthermia in Gas" | Opens the crisis list, or the protocol named (entity catalog `crisis` published from JS) |
| Open a library page (B-29f) | "Open sugammadex in Gas" | Opens `/library/<id>` (entity catalog `libraryPage`) |

- Each intent opens the app and dispatches `{ name, params }`; `useAppIntents` in `app/_layout.tsx` routes it and
  removes the invocation. On iOS 26+ use `supportedModes` with a foreground mode; below that, `openAppWhenRun = true`.
- These show in Spotlight, the Shortcuts app, Siri and the Action Button's Shortcut choice with no more work (Apple
  HIG, "Action button": the button runs App Shortcuts). Four of the limit of ten are used.
- No intent speaks a dose or a count from a locked phone. The counting and repeat-last-case intents (B-29e, B-29g) and
  free-text capture (B-29d) stay later work; when built they set
  `authenticationPolicy = .requiresLocalDeviceAuthentication` (SIRI.md §6) and keep raw text in a complete-protection
  file in the app's container (§2.2).
- **Effort:** M (four small Swift files, one JS handler, routing tests). **Phone:** each phrase by voice, from
  Spotlight and from the Action Button, with Gas closed and open, locked and unlocked; the parameter picker listing
  the crisis protocols.

**Home Screen quick actions (`expo-quick-actions`, ledger row S-100):** Log a case, Paste a plan, Crisis, as static
`iosActions` with SF Symbols and `useQuickActionRouting()`. Effort S. Phone or simulator: each from a cold start.

**Control Center and Lock Screen controls (later):** three `ControlWidgetButton`s (iOS 18.0) with `OpenIntent`s that
open the same three screens. They need a Swift widget target; use `@bacons/apple-targets` with the intents in
`targets/_shared` (Apple requires the intent in both the app and the extension to open the app). Second extension,
second App ID, `ios.appleTeamId` in config. The value over App Shortcuts is small: a button in Control Center and on
the Lock Screen's bottom corners. Effort M, and it is the piece most likely to cost a failed build.

### (e) Spotlight indexing of library pages

- **What is indexed:** library and crisis pages only: ID, title, one-line summary, synonyms. Never a case, a note, an
  attending or anything the resident typed.
- **How:** the `libraryPage` and `crisis` entities conform to `IndexedEntity` and are registered with
  `AppEntityIdentifierRegistry.shared.registerIndexed`; JS publishes the catalog once per content version with
  `setEntityCatalogAsync`. iOS 18.0 and later. On iOS 16.4 to 17 the pages are not in Spotlight; the App Shortcuts
  still are.
- **Size:** the catalog is kept in UserDefaults and the docs ask for compact data. Publish titles and synonyms, not
  page text; count the entries and measure the write before shipping.
- **Effort:** S to M after (d). **Phone:** search a page title with Gas closed; the result opens the page; after
  "Erase data" nothing private was ever there to remove.

### (f) StandBy and Apple Watch

- **StandBy:** free. A small widget shows at StandBy size; the Live Activity shows its minimal form, and a tap scales
  the Lock Screen form to the full screen (`isActivityFullscreen`). Only testing is needed.
- **Apple Watch:** free for the Live Activity: it appears at the top of a paired Watch's Smart Stack, built from the
  compact leading and trailing views, or from `bannerSmall` when given (Apple HIG, Live Activities, watchOS).
  A watch app or complications need a `watch` target and are 3.0 work.

---

## 6. Recommended order of work

| Step | Work | Native build | Proof |
|---|---|---|---|
| 0 | Record the owner's 24 Dec answer as a decision; add the threat-model rows (§4.5); ledger rows for each step. | No | Files |
| 1 | `systemSnapshot.ts`, `systemLinks.ts`, the no-op and iOS services, the preference group, tests (§4.2). | No | Gate green, same web numbers |
| 2 | Add `expo-widgets`, `expo-app-intents`, `expo-quick-actions`; declare all three widget kinds; four intents; three quick actions; measure bundle and cold start before and after (§4.4). | **Build A** (owner signs in) | Dev client on the simulator and the phone |
| 3 | Widgets (a) and (b) to finished layouts. | Dev client from A, or a rebuild if widget layouts are bundled at build time (§9) | Phone sitting 1 |
| 4 | Live Activity (c), timers, local notification on timer end. | No (JS on build A) | Phone sitting 1 |
| 5 | Spotlight (e): indexed entities. | **Build B** (Swift changed) | Phone sitting 2 |
| 6 | Privacy policy sentence, review notes, marketing text line on widgets (guideline 4.4). | No | Text |
| 7, optional | Controls with `@bacons/apple-targets`. | **Build C** | Its own sitting |

Steps 2 to 4 fit one TestFlight build if the Swift for step 5 is written before build A; then build B is only needed
for fixes. Free-text Siri capture stays where D-59 put it.

---

## 7. Owner's steps

1. **Confirm the module list** so it can be recorded against D-97 and D-60 FR6: `expo-widgets` (brings `@expo/ui`),
   `expo-app-intents` (alpha), `expo-quick-actions`. Later, only if controls are wanted: `@bacons/apple-targets`.
2. **Three choices** (defaults apply if nothing is said):
   - Storage: (a) counts only everywhere, or (b) counts by default with opt-in case names on Home Screen widgets and
     the Live Activity, never on Lock Screen widgets. Recommended and default: (b).
   - Live Activity: asked once at the first "In room", then a preference. Default: as written.
   - Timer labels: "Timer 1" by default; the resident's own label only with the opt-in. Default: as written.
3. **First build, by hand, signed in with the Apple ID** (two-factor code ready), once per profile:
   `cd expo && eas build -p ios --profile development`, then `eas build -p ios --profile testflight`.
   Answer yes when EAS offers to register the App Group, create the extension's App ID and generate its profile.
   `scripts/testflight.py` can be used again from the second build on (**not verified** that it runs
   non-interactively once the credentials exist).
4. **Only if EAS cannot do step 3**, in the Apple Developer portal (Certificates, Identifiers & Profiles):
   - Identifiers, App Groups, add `group.app.rork.anesthassist-medical-suite` (and the `.dev` one).
   - Identifiers, App IDs, add `app.rork.anesthassist-medical-suite.ExpoWidgetsTarget` (and the `.dev` one) with App
     Groups enabled and that group assigned.
   - Edit the main App ID: enable App Groups, assign the same group.
   - Then `eas credentials` to regenerate the profiles for both targets.
5. **App Store Connect:** the App Privacy answers should not change (nothing new leaves the phone; reasoning, not
   checked there). Add a sentence to `docs/privacy-policy.html`, a line in the review notes saying what the widgets
   and the Live Activity show, and a line in the listing text naming the widgets.
6. **Phone sittings** (§8). An iPhone 14 Pro or later is needed for the Dynamic Island; iOS 18 for tinted widgets and
   Spotlight entities; a paired Watch for the Smart Stack check.

---

## 8. What only a real phone can show

- Anything with the phone locked: Lock Screen widgets, the Live Activity, the link asking for Face ID, the lock cover
  on arrival, the state after a restart before first unlock.
- The opt-in and the app lock rewriting the title out of the widget within a second.
- Dynamic Island in its three forms; two activities at once; Always-On display; StandBy; Watch Smart Stack.
- The eight-hour limit; relaunch after the app is killed during a case; Live Activities switched off in Settings.
- Siri phrases by voice; the Action Button; Spotlight results with Gas closed.
- The first TestFlight install: the widget appearing in the gallery, and no version-mismatch warning from App Store
  Connect for the extension.
- VoiceOver on every surface.

None of these may be marked done from a simulator or the web gate.

---

## 9. Not verified

- Nothing was installed, prebuilt, built or run.
- `expo-quick-actions` on SDK 58 (README table stops at SDK 57 and disagrees with the registry on the version).
- Whether a widget's layout can change with a JS-only update, or is fixed in the extension at build time
  (changelog 58.0.17: "Rebuild the widgets JS bundle on every Xcode build" suggests build time).
- Whether `npx expo config --type introspect` shows `appExtensions` for both variants through `app.config.ts`.
- Whether the extension's build number follows `appVersionSource: remote` with `autoIncrement`.
- Bundle size and cold-start cost of `@expo/ui`; whether it pulls `react-native-worklets` into start-up.
- Memory use of the JavaScriptCore context inside the widget extension.
- Simulator behaviour for widgets, Live Activities and quick actions (stated from memory).
- That App Intents need no entitlement or capability.
- The required-reason code for UserDefaults in the extension's privacy manifest (Apple's page gave no table text;
  check Xcode's privacy report after prebuild).
- Voltra's Lock Screen widget support and its behaviour on SDK 58.
- `@bacons/apple-targets` 5.0.0 on SDK 58 (it depends on `@expo/prebuild-config ~55.0.6`).
- A `keylineTint` for the Dynamic Island in `expo-widgets` (only `activityBackgroundTint` was seen in source).
- Expo SDK 58's release date (15 Oct 2026 came from a search summary, not a page read).

---

## 10. Sources (read 24 Dec 2026)

Expo
- https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ (and `.md`)
- https://docs.expo.dev/versions/v58.0.0/sdk/app-intents/ (and `.md`)
- https://docs.expo.dev/build-reference/app-extensions/
- https://docs.expo.dev/build-reference/ios-capabilities/
- https://expo.dev/blog/ios-widgets-and-live-activities-in-expo (18 Jun 2026)
- https://expo.dev/changelog/sdk-58 (search result only)
- github.com/expo/expo, branch `sdk-58`: `packages/expo-widgets/CHANGELOG.md`; `ios/WidgetsStorage.swift`;
  `ios/LiveActivityFactory.swift`; `ios/Widgets/WidgetLiveActivity.swift`, `WidgetModifiers.swift`, `AppIntent.swift`,
  `WidgetsJSRuntime.swift`; `plugin/src/ios/withEasConfig.ts`; `packages/expo-ui/package.json`,
  `src/swift-ui/Text/index.tsx`, `ProgressView/index.tsx`, `Link/index.tsx`, `modifiers/index.ts`;
  `packages/expo-app-intents/ios/AppIntentDispatcher.swift`, `AppIntentInvocationStore.swift`

npm registry (`npm view`)
- expo-widgets 58.0.35; @expo/ui 58.2.1; expo-app-intents 0.5.24; expo-quick-actions 6.0.2; voltra,
  @use-voltra/ios, @use-voltra/ios-client 2.9.1; @bacons/apple-targets 5.0.0; expo-live-activity 0.4.2;
  react-native-widget-extension 0.3.0; expo-spotlight 0.1.6

Third parties
- https://use-voltra.dev and https://use-voltra.dev/llms-full.txt ; https://github.com/callstackincubator/voltra
- https://github.com/EvanBacon/expo-apple-targets
- https://github.com/software-mansion-labs/expo-live-activity (archived 1 Jun 2026)
- https://github.com/bndkt/react-native-widget-extension
- https://github.com/EvanBacon/expo-quick-actions
- https://github.com/Pflaumenbaum/expo-spotlight

Apple (documentation data on developer.apple.com)
- https://developer.apple.com/documentation/widgetkit/creating-a-widget-extension
- https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date
- https://developer.apple.com/documentation/widgetkit/adding-interactivity-to-widgets-and-live-activities
- https://developer.apple.com/documentation/widgetkit/creating-controls-to-perform-actions-across-the-system
- https://developer.apple.com/documentation/widgetkit/controlwidgetbutton
- https://developer.apple.com/documentation/widgetkit/widgetfamily/accessorycircular (and rectangular, inline)
- https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities
- https://developer.apple.com/documentation/activitykit/activity/request(attributes:content:pushtype:)
- https://developer.apple.com/documentation/appintents/liveactivityintent
- https://developer.apple.com/documentation/appintents/indexedentity
- https://developer.apple.com/documentation/swiftui/view/privacysensitive(_:)
- https://developer.apple.com/design/human-interface-guidelines/live-activities
- https://developer.apple.com/design/human-interface-guidelines/action-button
- https://developer.apple.com/design/human-interface-guidelines/controls
- https://developer.apple.com/app-store/review/guidelines/ (1.4.1, 1.4.2, 2.5.11, 2.5.16, 2.5.18, 4.4, 4.5.3)
- Apple's App Intents 2027 skill, `references/execution-modes.md` and `references/spotlight-indexing.md`

Project
- `ops/design/WIDGETS.md`, `ops/design/SIRI.md`, `ops/THREAT-MODEL.md`, `ops/DECISIONS.md`, `ops/LEDGER.md` (rows
  S-100, K-01, K-03, B-29c to B-29g, P-06), `expo/app.json`, `expo/app.config.ts`, `expo/eas.json`,
  `expo/metro.config.js`, `expo/package.json`, `expo/content/caseNow.ts`, `expo/content/caseWorkspace.ts`,
  `expo/features/case/caseView.ts`
