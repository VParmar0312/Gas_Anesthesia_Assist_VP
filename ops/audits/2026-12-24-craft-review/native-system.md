# Gas V2: native system integrations (research report)

**Written:** 24 Dec 2026, read-only. Nothing was installed, built, prebuilt or run on a simulator.
**Scope:** every system capability in the task list other than animation, glass and the widget design itself.
**Where this file is:** the session was in plan mode, which allows one writable file (this one). The task asked for
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-system-integrations.md`; that write was not made.
Copy this file there if the workflow needs that path. One stray scratch file was created by mistake while probing a
README (`/private/tmp/claude-501/s/886859442005/scratchpad/esr.md`, a public README copy); it can be deleted.

## 0. One-screen summary

- **The project is on SDK 58.1 / RN 0.88.2, deployment target iOS 16.4** (read from the installed
  `expo-modules-core` 58.2.3 podspec). SDK 58 was released 15 Oct 2026 and builds for iOS 27.
- **Three things are already in the binary or the registry and cost almost nothing:** `expo-keep-awake` 58.0.4 (a
  dependency of `expo`, already linked), notification action buttons (`expo-notifications` 58.1.11, installed), and the
  iOS "Scan Text" camera input that every text field has had since iOS 15.
- **Best new official modules for build A:** `expo-sharing` 58.0.25 (share sheet for a real PDF case log),
  `expo-store-review` 58.0.3, `expo-widgets` 58.0.35 (owner asked for widgets and Live Activity), plus two
  config-only gains: the Data Protection entitlement and "Open in Gas" document types.
- **Best new modules for build B:** `expo-app-intents` 0.5.24 (official, alpha: Siri, Shortcuts, Action Button,
  Spotlight), share-into-Gas through `expo-sharing`'s experimental receive side, an inline Swift board scanner
  (VisionKit + Vision, image never written), `expo-speech` 58.0.4, `expo-background-task` 58.0.16, `expo-crypto`
  58.0.9 for per-record AES-GCM, and `expo-speech-recognition` 58.2.0 if the owner reopens D-82.
- **Four findings that change the plan as written elsewhere:**
  1. `expo-app-intents` keeps its pending queue in `UserDefaults.standard`, and `expo-sharing`'s share extension keeps
     shared text in App Group `UserDefaults`. Neither is a complete-protection file. Raw case text must not ride in
     either; see §3.1 and §3.2.
  2. `expo-quick-actions` has no release for SDK 57 or 58 (npm latest 6.0.2, 27 May 2026, built for SDK 56) and an
     open fix for cold start under the UIKit scene life cycle, which SDK 58 turns on by default. Spike before adopting.
  3. `runtimeVersion: { policy: "appVersion" }` (in the uncommitted `app.json` diff) is unsafe once builds with the
     same version carry different native modules. Use `fingerprint`, or bump the version on every native change.
  4. Apps built with the iOS 27 SDK are resizable and `requireFullScreen` no longer opts out (SDK 58 changelog). The
     layout pass is not optional, with or without iPad support.
- **Leave for 3.0:** passkeys (Supabase's API is experimental), Apple Watch, AlarmKit, iPad as a listed device,
  SQLCipher. **Avoid:** full-access calendar reading, time-sensitive notification levels, `expo-camera` for OCR,
  ML Kit on iOS, unmaintained haptic wrappers, Mac Catalyst (unsupported in SDK 58).

## 1. How to read the verdicts

| Verdict | Meaning |
|---|---|
| adopt-now | Goes into the next TestFlight build ("build A") or needs no build at all |
| adopt-later-in-v2 | Goes into a second build ("build B") after build A has had its phone sitting |
| 3.0 | Worth doing, not before 2.0 ships |
| avoid | Do not add; a better route is named |

**Verified** column: `docs` = the Expo or Apple page was read on 24 Dec 2026; `registry` = `npm view` on 24 Dec 2026;
`installed code` = read in `expo/node_modules` or the `sdk-58` branch source; `not verified` = from memory or a
summary, check before building.

**Effort:** S = a few hours inside a session, M = one session, L = two or more sessions.

**Rule that applies to every row:** the gate runs on the web export, so each native feature needs (a) a `.web.ts`
shim or a `Platform.OS` guard that never imports the native module on web, (b) a switch (a preference or a build flag),
and (c) a test that the web bundle does not contain the native call. `services/haptics.ts` is the pattern to copy.

## 2. Ranking by value for look, feel and daily usefulness

| # | Capability | Verdict | Build | Effort | Why it ranks here |
|---|---|---|---|---|---|
| 1 | Keep-awake on in-room and crisis pages | adopt-now | none (already linked) | S | The screen going dark mid-crisis is the worst single moment in the app |
| 2 | Lock Screen widget and case Live Activity (`expo-widgets`) | adopt-now | A | L | The most visible "this is a real iOS app" surface; owner asked for it |
| 3 | PDF case log with the share sheet (`expo-sharing` + `expo-print`) | adopt-now | A | M | A document a resident hands to a program director; today it is a print dialog |
| 4 | Custom haptic patterns (Core Haptics) | adopt-now | A | M | The largest gain in "feel" per line of code: filed, checklist complete, timer |
| 5 | Notification actions ("File now", "Tonight") | adopt-now | none | S | Turns the one reminder Gas sends into a two-second action |
| 6 | App Intents: Shortcuts, Action Button, Spotlight (`expo-app-intents`) | adopt-later-in-v2 | B | L | "Start a case" from the Action Button and "sugammadex" from Spotlight |
| 7 | Share to Gas (text from Messages, Mail, the schedule app) | adopt-later-in-v2 | B | M | Removes copy, switch app, paste from the core loop |
| 8 | Board scan (document camera + on-device text recognition) | adopt-later-in-v2 | B | M | The OR board is the source of tomorrow's cases; "Scan Text" covers it today |
| 9 | Feature tips (JS coach marks with TipKit rules) | adopt-now | none | M | Makes items 5 to 8 discoverable; no module |
| 10 | Resizable and iPhone Duo layout pass | adopt-now | none | M | Forced by the iOS 27 SDK; a broken fold layout looks worse than any missing feature |
| 11 | Data Protection entitlement (complete) | adopt-now | A | S | One line of config; case text is unreadable while the phone is locked |
| 12 | EAS Update policy and code signing | adopt-now | A | M | Lets a wrong clinical number be fixed in hours, safely |
| 13 | Store review prompt (`expo-store-review`) | adopt-now | A | S | Small, standard, raises the listing |
| 14 | "Open in Gas" for text files | adopt-now | A | S | Config only; schedules arrive as attachments too |
| 15 | Home Screen quick actions | adopt-now (after a spike) | A | S to M | Long-press, Start a case; the package needs checking on SDK 58 |
| 16 | Read a crisis step aloud (`expo-speech`) | adopt-later-in-v2 | B | M | Hands are busy in a crisis; needs a pronunciation table and review |
| 17 | Background refresh of the calendar feed (`expo-background-task`) | adopt-later-in-v2 | B | M | Tomorrow's cases are there before the resident opens Gas; feeds the widget |
| 18 | Dictation of a case note (`expo-speech-recognition`) | adopt-later-in-v2 (needs D-82 reopened) | B | L | High value, highest privacy and accuracy cost |
| 19 | Per-record encryption (`expo-crypto` AES-GCM, key in Keychain) | adopt-later-in-v2 | B | L | Packet 025; item 11 gives most of the benefit first |
| 20 | Sign in with Apple (`expo-apple-authentication`) | adopt-later-in-v2 | B | S | One-tap sign-in; required by 4.8 only if another third-party sign-in appears |
| 21 | Timer chime (`expo-audio`) | adopt-later-in-v2 | B | S | Low: phones are silent in the OR; haptic and Live Activity do more |
| 22 | Siri free-text logging (D-39, B-29d) | adopt-later-in-v2, after item 6 | B or C | L | Already designed in `ops/design/SIRI.md`; build on item 6 once it has survived one build |
| 23 | Passkeys | 3.0 | | L | Supabase passkeys are experimental; needs a domain and associated domains |
| 24 | Apple Watch companion | 3.0 | | L | A Live Activity already reaches the Watch's Smart Stack (not verified) |
| 25 | AlarmKit timers | 3.0 | | M | iOS 26+ only; community modules only |
| 26 | iPad as a supported device | 3.0 | | L | A listing decision; do item 10 first |
| 27 | SQLCipher database (`expo-sqlite`) | 3.0 | | L | Belongs with sync (packet 026) |
| 28 | Device calendar reading (`expo-calendar`) | avoid | | | Needs full calendar access; the ICS feed already exists |
| 29 | Time-sensitive or critical notifications | avoid | | | A filing reminder is not time-sensitive; review risk |
| 30 | Mac Catalyst | avoid | | | SDK 58 does not support macOS |

## 3. Each capability

Sources are listed once in §7 and referenced by short name.

### 3.1 App Intents, Siri, Shortcuts, Action Button, Spotlight

- **What exists today:** `ops/design/SIRI.md` is a design memo ("planned; nothing is built yet"). `expo/app/+native-intent.tsx`
  maps incoming links to routes and hands a link to the native Start-a-case sheet when it is up (S-132). There is no
  native intent code. Two URL schemes exist (`gas-anesthesia`, `rork-app`).
- **Package:** `expo-app-intents`, recommended `~0.5.24` for SDK 58 (registry: 0.5.24 published 22 Dec 2026; 0.6.x is
  the SDK 59 line). Official Expo package, **alpha**: "currently in alpha and will frequently experience breaking
  changes" (Expo docs). Pin the exact version.
- **How it works (docs):** intents are Swift `AppIntent` types written as inline modules in an `app-intents/`
  directory (`experiments.inlineModules.watchedDirectories`); inline modules are themselves experimental (SDK 56+).
  `npx expo-app-intents init` scaffolds. Swift calls `AppIntentDispatcher.shared.dispatch(name:params:)`; JS receives
  with `useAppIntents`. If JS is not running the invocation waits in a pending queue (max 100, at-least-once
  delivery, so handlers must be idempotent per id). App Shortcut phrases are declared in Swift; up to 10 per app; each
  must contain the app name. Spotlight: entities conforming to `IndexedEntity` (iOS 18+), catalog published from JS
  with `setEntityCatalogAsync`.
- **Finding (installed code, `sdk-58` branch, `AppIntentInvocationStore.swift`):** the pending queue is
  `UserDefaults.standard` under `dev.expo.appintents.invocations.pending`. That is not the complete-protection file
  `SIRI.md` §3 requires for raw spoken text (T17). **Rule for the build:** dispatch params carry names and ids only.
  Free text from Siri is written by Gas's own Swift in `perform()` to the App Group file with
  `FileProtectionType.complete`, and the dispatch carries only "there is something in the inbox".
- **Finding (podspec):** the pod depends on `ExpoUI`, so `@expo/ui` 58.2.1 comes with it (peer:
  `react-native-worklets`, already installed at 0.13.0). The entity catalog is also kept in `UserDefaults`: publish
  library content only, never a case.
- **What a resident gets, in order of build:**
  1. "Start a case in Gas", "Open the crisis list in Gas", "Open <entry> in Gas". All `openAppWhenRun`, no data stored.
     Once these exist the resident can bind one to the **Action Button** and to a Lock Screen or Control Center
     shortcut through the Shortcuts app with no further code.
  2. **Spotlight for the library:** type "sugammadex" or "MH" on the Home Screen and land on the Gas page. Index
     library entries, tools and crisis protocols; never cases, attendings or notes.
  3. "How far am I from my minimums in Gas" (B-29g) with `authenticationPolicy = .requiresLocalDeviceAuthentication`.
  4. Free-text "Log in Gas" (D-39, B-29d), after 1 to 3 have survived one TestFlight build.
- **New architecture / web:** Expo module; iOS, tvOS, macOS only. Web and Android: no-op behind `isAvailable`.
- **iOS minimum:** runtime 16.4; Spotlight entities iOS 18; on-screen entity views iOS 18.4 and Xcode 27.
- **Permissions:** none for steps 1 to 3. Siri free text needs no usage string for App Intents (not verified for
  `IntentDialog` prompts; check on a phone).
- **App Review:** 1.4.1: Siri must never speak a computed dose (D-14 note in `SIRI.md` §2 already says so). 5.1.1:
  privacy policy must say what Apple processes for Siri; `SIRI.md` still lists that as "to verify".
- **Effort:** L in total; step 1 and 2 are M. **Risk:** alpha API; inline modules experimental; a Swift compile error
  fails the whole EAS build.
- **Fallback if alpha is unacceptable:** `@bacons/apple-targets` 5.0.0 (`app-intent` target, hand-written Swift,
  App Group `ExtensionStorage`) or a local Expo module as `SIRI.md` §5 planned. Both are more work.
- **Verdict:** adopt-later-in-v2 (build B), steps 1 and 2 first.

### 3.2 Share to Gas and "Open in Gas"

- **Packet:** `ops/v3/fable/BUILD-PACKETS/021-share-and-board-photo.md` (phase 3.0-1, size M): share extension passes
  text through the App Group; both paths go through the de-identifier before anything is kept; acceptance is
  Messages, Share, Gas, case in 3 taps or fewer.
- **Recommended package:** `expo-sharing` `~58.0.25`, which now has a receive side: config plugin `ios.enabled`,
  `ios.activationRule` (`supportsText: true` and everything else 0), `ios.appGroupId` (default
  `group.<bundle id>`, the same group `expo-widgets` derives), `ios.extensionBundleIdentifier` (default
  `<bundle id>.ShareExtension`). JS: `useIncomingShare()`, `getSharedPayloads()`, `clearSharedPayloads()`. The
  extension opens the app with a link whose host is `expo-sharing`, to be caught in `+native-intent.tsx`.
- **Stability (docs):** experimental. The extension opens the main app instead of handling the share in its own view,
  "which Apple doesn't officially support and could break in a future iOS release".
- **Finding (source, `ShareIntoViewController.swift`):** shared text is JSON-encoded into
  `UserDefaults(suiteName: appGroupId)`; files go to `Library/Caches/expo-sharing` in the group container with a
  24-hour stale sweep. So raw shared text, which may hold a name, sits in a plist until Gas reads it.
- **Rules for the build (D-07):** text only (no images, files or URLs in the activation rule); on arrival read,
  de-identify in memory, call `clearSharedPayloads()` before anything is rendered; also clear at every cold start in
  case the hand-off never completed; add a threat-model row beside T17; test that nothing survives a relaunch.
- **"Open in Gas" (no module):** declare `CFBundleDocumentTypes` for `public.plain-text` in `ios.infoPlist`; the
  file URL arrives through the same `+native-intent.tsx` path and is read by `services/pickText.ts`'s reader. Config
  change, so it needs a build.
- **New architecture / web:** Expo module; web has `shareAsync` only (Web Share API). Receive is iOS and Android.
- **Permissions:** none. **App Review:** 5.1.1(iii): take text only. The extension is a second target: second App ID
  and provisioning profile in EAS.
- **Alternatives read:** `expo-share-intent` 9.0.0 (21 Oct 2026; README lists SDK 58; same open-the-app method;
  third-party); `expo-share-extension` 5.0.6 (23 Feb 2026; React Native view inside the extension; last push Apr 2026).
  Neither adds anything over the official package for a text-only hand-off. An Apple-sanctioned design (extension shows
  "Add to Gas", writes a complete-protection file, app imports later) is possible with `@bacons/apple-targets` and is
  the fallback if Apple closes the open-app route.
- **Effort:** M. **Risk:** medium (experimental; unsupported open-app trick; plist storage).
- **Verdict:** adopt-later-in-v2 (build B). "Open in Gas" document types: adopt-now (build A).

### 3.3 Board photo and on-device text recognition

- **What `expo-camera` 58.0.15 offers (docs):** no text recognition. SDK 58 added `CameraView.scanDocumentAsync`
  (VisionKit on iOS), which returns page image URIs, that is files in the cache directory. Its plugin also adds a
  microphone string by default. **This fails packet 021's test** ("the image is never written to storage").
- **Third-party read:** `expo-text-extractor` 2.0.0 (28 Feb 2026, 72 stars, Vision on iOS, ML Kit on Android) takes a
  file URI, so the image must be on disk; `@react-native-ml-kit/text-recognition` 2.0.0 (Sep 2025) puts a Google SDK
  in the iOS binary; `react-native-document-scanner-plugin` 2.0.4 returns files. None fits.
- **Three routes, cheapest first:**
  1. **Now, no module:** iOS puts "Scan Text" in the edit menu of any text field (`captureTextFromCamera`, iOS 15+).
     The Capture field therefore already accepts camera text; the recognised text is typed into the field and no image
     exists in Gas. Add a tip ("Tap the field, then Scan Text") and check on a phone that React Native's `TextInput`
     shows the item (**not verified** in this app).
  2. **Build B, S:** an inline Swift module with one function that fires `UIAction.captureTextFromCamera` on the
     focused field, so a "Scan board" button does it in one tap.
  3. **Build B, M:** an inline Swift module that presents `VNDocumentCameraViewController` (iOS 13+), takes the
     `UIImage` of each page in memory, runs `VNRecognizeTextRequest` at the accurate level (iOS 13+; the Swift
     `RecognizeTextRequest` needs iOS 18), returns lines of text with their boxes to JS and drops the image. Text goes
     through `utils/deidentify.ts`, the resident sees what was removed, then the existing board parser
     (`npm run eval:board`) takes over. `DataScannerViewController` (iOS 16+) is a later upgrade: live highlighting,
     tap a line to take it, no still image at all.
- **Permissions:** routes 1 and 2 use the system's own camera UI (no usage string expected; **not verified**). Route 3
  needs `NSCameraUsageDescription`, for example: "Gas reads the text on a photo of the OR board on this phone. The
  photo is not saved or sent."
- **App Review:** 5.1.1(iii) purpose string must say what the camera is for; 5.1.1(i) privacy policy gains a camera
  line. T16 already covers the threat.
- **Web fallback:** the paste field. **iOS minimum:** 16.4 project floor covers all three.
- **Effort:** S (route 1 tip), S (route 2), M (route 3). **Risk:** low for 1 and 2; medium for 3 (a board with names
  is the highest-PHI input the app has; the de-identifier golden set must include board layouts).
- **Verdict:** route 1 adopt-now; routes 2 and 3 adopt-later-in-v2.

### 3.4 Dictation (on-device speech recognition)

- **Decision in force:** D-82 (15 Dec 2026): "dictation stays in 3.0-1. In 2.0 the dictate-plan button is removed;
  plans come in by pasting text only." Reason given: "Roll out when higher quality." Packet 023 requires a module
  proposal first and a golden set of 30 spoken-style notes.
- **Package:** `expo-speech-recognition` 58.2.0 (6 Dec 2026; 703 stars; MIT; last push 6 Dec 2026). Wraps
  `SFSpeechRecognizer`. Options that matter: `requiresOnDeviceRecognition: true`, `addsPunctuation`,
  `contextualStrings` (drug and procedure vocabulary), `iosTaskHint: "dictation"`, `continuous`,
  `recordingOptions.persist` (default false: no audio file). `supportsOnDeviceRecognition()` reports support.
- **Two release notes that matter for privacy:** 58.0.2 (29 Nov 2026) makes iOS emit `not-allowed` when on-device
  recognition is unavailable for the locale "instead of silently falling back to network recognition". Do not use any
  version below it. 58.1.2 (3 Dec 2026) fixes `abort()` right after `start()` leaving the microphone on.
- **Permissions:** `NSMicrophoneUsageDescription` always. The README says on-device recognition on iOS needs only the
  microphone permission; `NSSpeechRecognitionUsageDescription` is needed when network recognition is possible. Keep
  network recognition impossible in code and add a test.
- **Apple facts:** `requiresOnDeviceRecognition` iOS 13+. The newer `SpeechAnalyzer` / `SpeechTranscriber` are iOS
  26+; the package's README does not mention them, so accuracy is that of the older recogniser.
- **Web:** the package ships a Web Speech API shim, which in Chrome is server-based. **Turn dictation off on web.**
- **App Review:** 2.5.14 (clear indication while recording): a visible recording state and a stop control; 5.1.1.
- **Already possible with no module:** the keyboard's own dictation key in the Capture field. D-82 lists "Keyboard mic
  in a dictation box" as the rejected alternative, so it is not proposed as a feature, but it works today.
- **Effort:** L (module, de-identify path, golden set, eval script, phone sitting). **Risk:** high (misheard drug
  names; names spoken aloud; microphone prompt on a medical app).
- **Verdict:** adopt-later-in-v2 only if the owner reopens D-82; otherwise it stays 3.0. The case for reopening, said
  once: the module now refuses to leave the device, and the capture parser it feeds is already measured.

### 3.5 Read a crisis step aloud

- **Package:** `expo-speech` `~58.0.4`. Android, iOS, web. No config, no permission. `speak(text, { rate, pitch,
  voice, language, onDone, useApplicationAudioSession })`, `stop()`, `pause()`/`resume()` (iOS and web),
  `getAvailableVoicesAsync()`.
- **Limit (docs):** on a physical iPhone, speech makes no sound when the device is in silent mode. The control must
  show that state ("Phone is on silent") rather than appear broken.
- **What it unlocks:** on a crisis page, a "Read aloud" control reads the current step in the resident's own pace,
  next step on a large tap target or the glove switch. Reads the same sourced text; adds no instruction.
- **Rules:** off by default, started by the resident each time (D-05: no directive outputs in time-critical screens);
  a spoken-form table for units and abbreviations ("mcg/kg/min", "mEq", "IV") with a unit test per crisis page; an
  attending listens to every protocol once before release (goes on `ops/TESTFLIGHT-REVIEW.md`).
- **App Review:** 1.4.1: no new clinical content; the on-screen source line stays.
- **Effort:** M. **Risk:** medium (a mispronounced dose is worse than silence).
- **Verdict:** adopt-later-in-v2 (build B).

### 3.6 Keep-awake

- **Package:** `expo-keep-awake` 58.0.4 is **already installed and linked**: `expo` 58.1.4 depends on it
  (`node_modules/expo/package.json`). Declaring it in `package.json` changes no native code, so the dev build and the
  current TestFlight binary can run it.
- **API:** `useKeepAwake(tag)`, `activateKeepAwakeAsync(tag)`, `deactivateKeepAwake(tag)`; web support depends on the
  browser's wake lock (`isAvailableAsync()`).
- **Use:** in-room page and crisis pages only, one tag per screen, released on blur and when the app-lock cover comes
  up. Apple's note on `isIdleTimerDisabled`: set it only when needed and reset it.
- **Design detail:** show a small "Screen stays on" mark so the resident knows why, and release after a long idle
  period (for example 30 minutes with no touch) so a forgotten phone does not drain.
- **Permissions:** none. **Effort:** S. **Risk:** low.
- **Verdict:** adopt-now.

### 3.7 Custom haptic patterns

- **Today:** `services/haptics.ts` maps events to `expo-haptics` 58.0.8 calls. `expo-haptics` has impact,
  notification and selection only; the docs state no custom patterns and point to **Pulsar** for more.
- **Option A, `react-native-pulsar` 1.7.0** (11 Aug 2026; Software Mansion; MIT; repo pushed 17 Dec 2026): 150+
  presets, `usePatternComposer`, `useRealtimeComposer`, `Settings.enableHaptics(state)`,
  `Settings.getHapticsSupportLevel()`. Needs the new architecture (on), a config plugin (`bundleDirs`), a Metro wrapper
  for `.pulsar` files, and `react-native-worklets` as a peer. `react-native-worklets` 0.13.0 is already in the binary
  (through `expo-router`); the B-06i stub in `metro.config.js` only intercepts imports made from inside
  gesture-handler, so Pulsar would get the real package. The Metro wrapper has to be composed with the project's
  resolver. Behaviour on web and on RN 0.88 is **not verified** (the last npm release predates SDK 58).
- **Option B, an inline Swift module** (about 100 lines): `CHHapticEngine` (iOS 13+) plays AHAP dictionaries kept in
  `expo/content/haptics/*.json`; `supportsHaptics` gates it; falls back to `expo-haptics`. No new dependency, no
  worklets question, full control over the patterns.
- **Rejected:** `expo-ahap` 0.0.1 (2023, one release); `react-native-custom-haptics` 1.0.1 (2022, sequences of
  `expo-haptics` calls); `react-native-nitro-haptics` 0.2.3 (needs Nitro Modules; system generators only).
- **Recommendation:** Option B if the worklets rule stays as it is; Option A if the motion plan lifts it anyway.
  Either way all calls stay behind `feel()`.
- **Patterns worth designing (a budget of five):** filed to ACGME after read-back (two rising taps and a soft
  landing), checklist complete, crisis timer minute mark, long-press "armed", refused action. Respect the existing
  Haptics preference; note that the Taptic Engine is silent in Low Power Mode and during dictation (Expo docs).
- **Effort:** M. **Risk:** low (B), medium (A).
- **Verdict:** adopt-now (build A).

### 3.8 Local notifications with actions; time-sensitive; Live Activity as the alternative

- **Today:** `features/FilingReminder.tsx` schedules two dated local notifications and handles the tap. `app.config.ts`
  strips `aps-environment` by hand (L-07a).
- **Actions (installed module, no build):** `setNotificationCategoryAsync(id, actions)` with `buttonTitle`,
  `identifier`, `options.opensAppToForeground`, `isAuthenticationRequired`, `isDestructive`; then
  `categoryIdentifier` on the content. Proposed: filing reminder with **File now** (opens the Log tab's ready-to-file
  list, authentication required) and **Tonight** (reschedules, runs in the background). No text input action: nothing
  typed on a Lock Screen.
- **Content rule (unchanged):** counts only ("3 cases ready to file"); no title, age, attending or note text.
- **Cleaner config:** the `expo-notifications` plugin has `enableRemoteNotifications: false` (read in the installed
  plugin), which stops the APNs entitlement at the source. Adding the plugin entry is an `app.json` change (build A);
  the hand trim can stay as a second guard.
- **Interruption levels:** `interruptionLevel: 'passive' | 'active' | 'timeSensitive' | 'critical'` exists on content.
  Time-sensitive needs a capability and entitlement (name from memory, **not verified**); a weekly filing reminder is
  not what that level is for, and critical alerts need Apple's approval. Use `passive` for a weekly digest, default
  `active` for the rest.
- **Alternative for in-room time:** a Live Activity (`expo-widgets`, §3.9) shows elapsed time on the Lock Screen and
  Dynamic Island with no notification at all.
- **Effort:** S. **Risk:** low.
- **Verdict:** actions adopt-now; time-sensitive and critical avoid.

### 3.9 Widgets and Live Activity (pointer)

- Covered in depth by `ops/design/WIDGETS.md` (17 Dec 2026). Facts re-read today: `expo-widgets` `~58.0.35`
  (22 Dec 2026), depends on `@expo/ui` (58.2.1); interactive widgets and `containerBackground` need iOS 17;
  Live Activity regions include the Dynamic Island; `staleDate` and stable ActivityKit identifiers are new in SDK 58.
- **Constraints that memo found and this report confirms matter for §3.1 and §3.2:** widget data lives in App Group
  `UserDefaults`; one App Group (`group.app.rork.anesthassist-medical-suite`) should serve widgets, the share
  extension and the Siri inbox; each extension is another App ID and profile.
- **Verdict:** adopt-now (owner's words, 24 Dec 2026). Set up the App Group in build A so later targets reuse it.

### 3.10 PDF case log, share sheet, files

- **Today:** `features/ExportCases.tsx` calls `Print.printAsync({ html })`; `services/export.ts` uses React Native's
  `Share`. `expo-print` 58.0.9 and `expo-document-picker` 58.0.5 are installed.
- **Add:** `expo-sharing` `~58.0.25`. Flow: `Print.printToFileAsync({ html, width: 612, height: 792, margins })`
  writes a PDF in the cache directory, `Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf' })`
  opens the system share sheet (Mail, Files, AirDrop, print), then the file is deleted.
- **Design notes for the PDF (docs):** the default iOS renderer is WebKit and supports images, but not local asset
  URLs (inline them as base64); start with `<!DOCTYPE html>`; set page margins with the `margins` option on iOS.
  Contents: a cover block (resident's chosen name, program year, date range), a table of ACGME categories against
  minimums, then the case list by date. No patient field exists, so none can appear (D-07).
- **Privacy:** behind the app lock; a share sheet preview shows case text, so start it only from an unlocked screen;
  delete the cache file in a `finally`.
- **Web fallback:** `expo-print` on web opens the browser's print dialog; keep that path.
- **Permissions:** none. **App Review:** none specific. **Effort:** M (most of it is typesetting). **Risk:** low.
- **Verdict:** adopt-now (build A).

### 3.11 Encrypted storage (packet 025)

- **Today:** one AsyncStorage key per case (`gas:case:v1:NNNNNN`, T18, ADR-007); secrets in the Keychain through
  `expo-secure-store` 58.0.4. iOS already encrypts app files at rest with "complete until first user authentication".
- **Step 1, config only (build A):** `ios.entitlements["com.apple.developer.default-data-protection"] =
  "NSFileProtectionComplete"`. Apple: "The level of data protection for sensitive user data when an app accesses it on
  a device." Every file Gas writes is then unreadable while the phone is locked. **Check before shipping:** anything
  that must read or write while locked (a background task in §3.13, a notification action that runs in the background)
  will fail under complete protection; either keep those paths off case data or use
  `NSFileProtectionCompleteUnlessOpen` for the one file they need. The exact entitlement value is from memory
  (**not verified**); the entitlement page was read.
- **Step 2 (build B), recommended:** `expo-crypto` `~58.0.9` has AES-GCM (`AESEncryptionKey.generate()`,
  `aesEncryptAsync`, `aesDecryptAsync`, `AESSealedData`; 256-bit default; Android, iOS, web). Keep ADR-007's layout,
  seal each record, hold the key in the Keychain with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. Web keeps working through the
  same API. Backup-first migration and the two-restore hash test from packet 025 apply unchanged.
- **Step 3 (3.0):** `expo-sqlite` `~58.0.20` with `useSQLCipher: true` (`PRAGMA key`; check `PRAGMA cipher_version`
  because the pragma "silently does nothing" without SQLCipher). On web it needs a wasm asset and COOP/COEP headers
  for `SharedArrayBuffer`, which touches the web gate. Do it with sync, not before.
- **Secure store notes (docs):** values can persist across reinstall on iOS; some iOS releases refused values above
  about 2048 bytes; `requireAuthentication` keys are invalidated when biometrics change. So: key only, never data;
  handle a lost key by offering the encrypted backup restore.
- **Export compliance:** `ITSAppUsesNonExemptEncryption` is `false` in `app.json` today. Adding AES for data at rest
  needs the owner to re-answer the App Store Connect encryption question; whether OS-provided AES stays exempt is
  **not verified** here.
- **Effort:** S (step 1), L (step 2). **Risk:** step 1 low; step 2 high (data loss if the migration is wrong).
- **Verdict:** step 1 adopt-now; step 2 adopt-later-in-v2; step 3 3.0.

### 3.12 Over-the-air updates for a clinical app

- **State:** the uncommitted diff adds `expo-updates` `~58.0.25`, `updates.url`, and
  `runtimeVersion: { policy: "appVersion" }`. `eas.json` already has channels (development, preview, testflight,
  production). (The same diff also repeats the four Android `blockedPermissions` entries; harmless, worth tidying.)
- **What the rules say (read today):**
  - Apple Developer Program License Agreement §3.3.1(B): "Interpreted code may be downloaded to an Application but
    only so long as such code: (a) does not change the primary purpose of the Application by providing features or
    functionality that are inconsistent with the intended and advertised purpose of the Application (b) does not
    bypass signing, sandbox, or other security features of the OS".
  - App Review Guideline 2.5.2: apps may not "download, install, or execute code which introduces or changes features
    or functionality of the app".
  - Expo: updates carry JS, styling and images only; native code, permissions and the SDK version need a new build;
    "changes to your app's behavior need to be reviewed".
- **Proposed policy for Gas:**

  | May go over the air | Must go through a store build |
  |---|---|
  | Crash and logic fixes; copy; layout and visual fixes | Any new feature or screen a reviewer has not seen |
  | A correction to a clinical value, with its Corrections row and source, after the full gate | Anything that changes what the listing says Gas does |
  | Content already described in the listing (a library entry in an existing section) | Any native module, permission, entitlement or `app.json` change |
  | Turning a shipped feature off | A change to data collection, consent or the privacy policy |

- **Engineering rules:**
  1. **Runtime version:** with `appVersion`, builds A and B (both "2.0.0", different native modules) would share a
     runtime, and an update that calls a module build A lacks would crash it. Use `policy: "fingerprint"` (SDK 58's
     default fingerprint preset is `balanced`) or bump `version` at every native change.
  2. **Never reload under the resident:** default behaviour applies an update at the next cold start
     (`checkAutomatically: "ON_LOAD"`, `fallbackToCacheTimeout: 0`). Do not call `reloadAsync()` while a case is in
     the room or a crisis page is open.
  3. **Show it:** About this build shows `Updates.updateId`, `Updates.createdAt`, the channel, and "Clinical content
     last changed <date>". `isEmergencyLaunch` is surfaced there too.
  4. **Roll out in steps:** `eas update --rollout-percentage=10`, widen with `eas update:edit`, undo with
     `eas update:revert-update-rollout` or `eas update:roll-back-to-embedded` (Expo rollouts page).
  5. **Sign updates:** `updates.codeSigningCertificate` and `codeSigningMetadata` exist; the threat model's T14 lists
     "no remote code loading" as a mitigation, so that row must be rewritten before the first update ships.
  6. A fix shipped over the air is followed by a store build that contains it (Expo FAQ).
- **Effort:** M. **Risk:** medium (a bad update reaches every phone; the rollout and embedded rollback are the guard).
- **Verdict:** adopt-now, with the policy written into `ops/` before the first `eas update`.

### 3.13 Background refresh

- **Decision in force:** D-63: background refresh (K-41) is 3.0-1 and needs owner approval of the module (D-60 FR6).
- **Package:** `expo-background-task` `~58.0.16` with `expo-task-manager` `~58.0.17`. iOS `BGTaskScheduler`; minimum
  interval 15 minutes, default 12 hours, "the system decides"; the plugin adds `processing` to `UIBackgroundModes` and
  a permitted identifier; does not run on the simulator; stops if the resident swipes the app away.
- **What it unlocks:** the calendar feed is fresh when the resident wakes; the widget shows tomorrow's first case.
- **Two design traps:** the feed link is a bearer secret in the Keychain (`services/scheduleFeedCore.ts`); with the
  default `WHEN_UNLOCKED` accessibility a locked phone cannot read it, so the task must skip quietly when locked
  rather than move the secret to a weaker class. And complete data protection (§3.11) blocks writes while locked.
- **App Review:** 2.5.4: background modes "only for their intended purposes"; a schedule refresh qualifies.
- **Effort:** M. **Risk:** medium (timing is the system's; it must never be relied on).
- **Verdict:** adopt-later-in-v2 if the owner moves K-41 up; it pairs with the widget.

### 3.14 Home Screen quick actions

- **Package:** `expo-quick-actions` (not an official Expo package). npm latest **6.0.2, 27 May 2026**. Its README
  table pairs SDK 56 with 6.0.2 and SDK 57 with 6.1.0, which is **not published**; there is no SDK 58 row. Open on
  GitHub today: #61 "Report cold-start shortcut as `initial` under UIKit scene lifecycle" (18 Sep 2026), #63 "Quick
  action tapped while the app is starting up is silently lost" (23 Oct 2026). SDK 58 uses the scene life cycle by
  default, so the cold-start path is exactly the one in doubt.
- **Plan:** one-hour spike on the simulator dev build before build A: static `iosActions` in the plugin, tap from a
  killed app, check `QuickActions.initial`. If it fails, use static `UIApplicationShortcutItems` in `ios.infoPlist`
  plus a small inline Swift module that forwards `windowScene(_:performActionFor:completionHandler:)` to a link
  (whether Expo's generated scene delegate forwards this to subscribers is **not verified**).
- **Actions (static, at most four, never a case title):** Start a case, Crisis, To finish, Search the library. Icons as
  SF Symbols (`symbol:` prefix).
- **Web:** none. **Permissions:** none. **Effort:** S if the package works, M otherwise. **Risk:** medium.
- **Verdict:** adopt-now, conditional on the spike. App Shortcuts from §3.1 overlap but do not appear on long-press.

### 3.15 Spotlight

- Two routes: `IndexedEntity` through `expo-app-intents` (§3.1, iOS 18+), or `CSSearchableItem` (iOS 9+) through
  `expo-spotlight` 0.1.6 (community, 32 stars, 21 Sep 2026) or a 40-line inline module.
- Index public content only: library entries, tools, crisis protocols, setups. Never cases. Delete the index on
  account deletion and on "Reset Gas".
- **Verdict:** adopt-later-in-v2 as part of §3.1; `expo-spotlight` avoid (a second module for one call).

### 3.16 Store review prompt

- **Package:** `expo-store-review` `~58.0.3`. `requestReview()`, `isAvailableAsync()` (false on TestFlight),
  `hasAction()`, `storeUrl()` (reads `ios.appStoreUrl`, not set in `app.json` today).
- **Apple (read today):** shown at most three times in 365 days; do not call from a button; ask "at the end of a
  sequence of events that they successfully complete", never at launch.
- **Trigger for Gas:** after the third successful ACGME read-back in a session-free moment (the confirmation screen
  has been dismissed), once per app version, never on OR, in-room or crisis screens. A "Rate Gas" row in About opens
  the `action=write-review` link instead of calling the API.
- **Web:** none; guard. **Effort:** S. **Risk:** low.
- **Verdict:** adopt-now (build A).

### 3.17 Feature tips

- **TipKit** is iOS 17+ and SwiftUI/UIKit only. No official Expo module; `@expo/ui` has a generic `Popover`, not
  TipKit. Community: `expo-ios-popover-tip` 0.1.9 (Jan 2026).
- **Recommendation:** build tips in JS on the existing kit and copy TipKit's rules, which is what makes tips feel
  native: one tip on screen at a time; a tip shows only after its event rule is met (for example "opened Capture three
  times and never used Scan Text"); at most one new tip per day; dismissed means never again; all state on the phone.
  Works on web, so the gate covers it.
- **First tips:** Scan Text in Capture; the reminder's File now button; long-press for quick actions; "Add Start a
  case to your Action Button"; keep-awake mark in the room.
- **Verdict:** JS tips adopt-now; a native TipKit module avoid.

### 3.18 Biometrics, Sign in with Apple, passkeys

- **Biometrics:** `expo-local-authentication` 58.0.3 is installed and used by `features/AppLock.tsx`. Nothing to add.
  Two polish items: `fallbackLabel` wording, and using `isAuthenticationRequired` on notification actions (§3.8).
- **Sign in with Apple:** `expo-apple-authentication` `~58.0.3` (iOS only; `ios.usesAppleSignIn: true` plus the
  plugin; `AppleAuthenticationButton`; `identityToken` to the backend). Guideline 4.8 requires an equivalent option
  only when a third-party login is offered; email code alone does not trigger it. D-08 already binds the day another
  provider appears. One-tap sign-in is still worth having. Build B, S.
- **Passkeys:** Supabase Auth passkeys are "experimental. The API may change without notice." (minimum
  `@supabase/supabase-js` 2.105.0; installed 2.120.0 contains the code; opt-in flag
  `auth: { experimental: { passkey: true } }`). A passkey can be registered only by a signed-in, confirmed user. iOS
  needs a relying-party domain with Associated Domains set up. Native ceremony libraries: `react-native-passkeys`
  0.4.2 (Aug 2026), `react-native-passkey` 3.7.1 (4 Dec 2026). No React Native guidance on Supabase's page.
- **Verdict:** Sign in with Apple adopt-later-in-v2; passkeys 3.0.

### 3.19 Calendar

- `expo-calendar` `~58.0.8`: reading events needs full calendar access (`NSCalendarsFullAccessUsageDescription`);
  iOS 17 write-only access cannot list events; even `addEventWithForm()` needs write-only permission on iOS.
- The existing ICS feed (K-31 to K-35) reads only the schedule the resident chose to connect. Full calendar access
  would expose personal events for the same result and is hard to justify under 5.1.1(iii).
- **Verdict:** avoid in V2. Keep the feed; add background refresh (§3.13).

### 3.20 Timer chime

- `expo-audio` `~58.0.12`. The plugin adds a microphone string and background playback by default: set
  `microphonePermission: false` and `enableBackgroundPlayback: false`. `setAudioModeAsync({ playsInSilentMode: false,
  interruptionMode: 'mixWithOthers' })` keeps it polite.
- A notification sound (`expo-notifications` plugin `sounds`) covers a timer that ends while Gas is closed, with no new
  module.
- **Verdict:** adopt-later-in-v2, off by default, only if an in-room timer ships. Haptics and a Live Activity come
  first.

### 3.21 iPad, iPhone Duo, Mac

- **SDK 58 changelog (read today):** apps built with the iOS 27 SDK become resizable and `requireFullScreen` no longer
  opts out; `ScreenOrientation.lockAsync` may have no effect while resizable; prebuild generates `SceneDelegate.swift`;
  iPhone Duo support in Router's Stack and NativeTabs; `expo-hinge` 58.0.2 needs iOS 27.1+; "SDK 58 does not support
  macOS yet".
- `app.json` today: `supportsTablet: false`, `orientation: "portrait"`.
- **Now (no module):** a layout pass at the Duo's closed and open sizes and in a resized window; packet 013 (device
  layout pass) is the home for it. Whether `orientation: "portrait"` still holds on a resizable build is **not
  verified**.
- **3.0:** `supportsTablet: true` with a two-column layout (case list beside the case page; crisis list beside the
  protocol). It needs iPad screenshots and is hard to withdraw once listed (from memory, **not verified**).
- **Mac Catalyst:** avoid; not supported by SDK 58.

### 3.22 Apple Watch

- Route: `@bacons/apple-targets` 5.0.0 (17 Jul 2026; `watch` and `watch-widget` target types; hand-written SwiftUI;
  the README says EAS signing has been tested end to end with one widget only) plus `react-native-watch-connectivity`
  3.0.1 (21 Nov 2026).
- Worth building later: crisis timer and step count on the wrist; case-in-room elapsed time; a "Log it" tap.
- A Live Activity is shown in the Watch's Smart Stack by the system (from memory, **not verified**), which gives a
  first Watch presence with no Watch app.
- **Verdict:** 3.0.

### 3.23 AlarmKit

- AlarmKit is iOS 26+ (Apple docs): alarms and countdowns that show prominently. Community wrappers only
  (`expo-alarm-kit` 0.1.11, Apr 2026; others). D-05 rules out anything that reads as a drug prompt; a resident-set
  generic timer would be allowed.
- **Verdict:** 3.0.

### 3.24 Also considered, briefly

| Item | Version read | Note |
|---|---|---|
| `expo-battery` | 58.0.4 | Low Power Mode detection, to explain why haptics are silent; optional |
| `expo-screen-capture` | 58.0.6 | Screenshot detection or prevention on private screens; a later privacy option |
| `expo-background-fetch` | 58.0.16 | Older API; use `expo-background-task` |
| `@expo/app-integrity` | 58.0.2 | App Attest for the model proxy; a backend-hardening item for 3.0 |
| `expo-hinge` | 58.0.2 | Fold posture; only if the Duo pass shows a need |

## 4. Proposed builds

| Build | Contents | New native modules | `app.json` changes |
|---|---|---|---|
| none needed | Keep-awake; notification actions; JS tips; Scan Text tip; resizable pass | none (`expo-keep-awake` declared) | none |
| **A** | PDF share; review prompt; widgets and App Group; custom haptics; quick actions (if the spike passes); Open in Gas; data protection; updates policy | `expo-sharing`, `expo-store-review`, `expo-widgets` (+ `@expo/ui`), `expo-updates` (in the diff), `react-native-pulsar` or an inline haptics module, `expo-quick-actions` | plugins for each; `ios.entitlements` (data protection, App Group); `CFBundleDocumentTypes`; `ios.appStoreUrl`; `runtimeVersion` policy; `expo-notifications` plugin with `enableRemoteNotifications: false`; `experiments.inlineModules` if an inline module is used |
| **B** | App Intents and Spotlight; share to Gas; board scan; read aloud; background refresh; record encryption; Sign in with Apple; dictation if reopened | `expo-app-intents`, `expo-speech`, `expo-background-task`, `expo-task-manager`, `expo-crypto`, `expo-apple-authentication`, `expo-speech-recognition`, inline board-scan module | share extension target; camera and microphone strings; background mode; `usesAppleSignIn` |

Each build adds extension targets, so each needs the owner at the keyboard once for EAS credentials (§5).

## 5. What needs the owner

1. Say yes or no to the named short list in §4 (D-97 named `expo-symbols` only; D-60 FR6 asks for each dependency
   to be proposed).
2. D-82: does dictation come back into V2 (build B), or stay 3.0?
3. D-63: does background refresh (K-41) move into V2?
4. Run the first build of A and of B interactively so EAS can create the App Group and the extra App IDs and
   provisioning profiles (widget extension `.ExpoWidgetsTarget`, share extension `.ShareExtension`).
5. Approve the over-the-air policy table in §3.12 and the rewrite of threat-model row T14.
6. In App Store Connect: re-answer the encryption question if AES is added; update the privacy policy page for the
   camera (board scan), microphone (dictation) and Siri lines before the build that carries them.
7. Set `ios.appStoreUrl` (the listing URL is in AGENTS.md).
8. An attending listens to each crisis protocol read aloud before that feature ships (`ops/TESTFLIGHT-REVIEW.md`).
9. iPad: confirm it stays out of 2.0.

## 6. Checks a build session should run first

```sh
cd expo
npm view expo-app-intents dist-tags --json          # confirm the SDK 58 line is still 0.5.x
npm view expo-quick-actions version time.modified   # has 6.1.0 or an SDK 58 release appeared?
npx expo install --check                            # versions against SDK 58 after adding modules
npx expo config --type introspect | rg -n "entitlements|UIBackgroundModes|UsageDescription|aps-environment"
npm run check && npx expo export --platform web     # the gate, after each module's web shim
```

On a phone, per build: the Lock Screen with the phone locked (widget, Live Activity, reminder with actions); long-press
the icon; share a synthetic note from Messages; Scan Text on a printed synthetic board; export a PDF to Files and open
it; lock the phone mid-case and reopen; Low Power Mode on.

## 7. Sources (all read 24 Dec 2026 unless marked)

**Expo docs (SDK 58 reference):**
https://docs.expo.dev/versions/latest/sdk/app-intents/ ·
https://docs.expo.dev/versions/latest/sdk/widgets/ ·
https://docs.expo.dev/versions/latest/sdk/sharing/ ·
https://docs.expo.dev/versions/latest/sdk/speech/ ·
https://docs.expo.dev/versions/latest/sdk/keep-awake/ ·
https://docs.expo.dev/versions/latest/sdk/haptics/ ·
https://docs.expo.dev/versions/latest/sdk/notifications/ ·
https://docs.expo.dev/versions/latest/sdk/storereview/ ·
https://docs.expo.dev/versions/latest/sdk/calendar/ ·
https://docs.expo.dev/versions/latest/sdk/audio/ ·
https://docs.expo.dev/versions/latest/sdk/background-task/ ·
https://docs.expo.dev/versions/latest/sdk/sqlite/ ·
https://docs.expo.dev/versions/latest/sdk/local-authentication/ ·
https://docs.expo.dev/versions/latest/sdk/camera/ ·
https://docs.expo.dev/versions/latest/sdk/updates/ ·
https://docs.expo.dev/versions/latest/sdk/securestore/ ·
https://docs.expo.dev/versions/latest/sdk/print/ ·
https://docs.expo.dev/versions/latest/sdk/crypto/ ·
https://docs.expo.dev/versions/latest/sdk/apple-authentication/ ·
https://docs.expo.dev/versions/latest/config/app/ ·
https://docs.expo.dev/eas-update/introduction/ ·
https://docs.expo.dev/eas-update/faq/ ·
https://docs.expo.dev/eas-update/rollouts/ ·
https://docs.expo.dev/modules/inline-modules-reference/ ·
https://expo.dev/changelog/sdk-58

**Expo source (`sdk-58` branch):**
https://github.com/expo/expo/blob/sdk-58/packages/expo-app-intents/ios/AppIntentInvocationStore.swift ·
https://github.com/expo/expo/blob/sdk-58/packages/expo-app-intents/ios/ExpoAppIntents.podspec ·
https://github.com/expo/expo/blob/sdk-58/packages/expo-sharing/plugin/template-files/ios/ShareIntoViewController.swift ·
https://github.com/expo/expo/blob/sdk-58/packages/expo-sharing/ios/shared/ShareIntoFileStore.swift

**Apple:**
https://developer.apple.com/app-store/review/guidelines/ (1.4.1, 2.5.2, 2.5.4, 2.5.14, 4.8, 5.1.1, 5.1.2, 5.1.3) ·
https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ (§3.3.1(B)) ·
https://developer.apple.com/documentation/visionkit/vndocumentcameraviewcontroller ·
https://developer.apple.com/documentation/visionkit/datascannerviewcontroller ·
https://developer.apple.com/documentation/vision/vnrecognizetextrequest ·
https://developer.apple.com/documentation/uikit/uiresponder/capturetextfromcamera(_:) ·
https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition ·
https://developer.apple.com/documentation/speech/speechanalyzer ·
https://developer.apple.com/documentation/tipkit ·
https://developer.apple.com/documentation/corehaptics/chhapticengine ·
https://developer.apple.com/documentation/corespotlight/cssearchableitem ·
https://developer.apple.com/documentation/appintents/indexedentity ·
https://developer.apple.com/documentation/alarmkit ·
https://developer.apple.com/documentation/storekit/requesting-app-store-reviews ·
https://developer.apple.com/documentation/storekit/skstorereviewcontroller/requestreview(in:) ·
https://developer.apple.com/documentation/usernotifications/unnotificationinterruptionlevel ·
https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.default-data-protection ·
https://developer.apple.com/documentation/uikit/uiwindowscenedelegate/windowscene(_:performactionfor:completionhandler:) ·
https://developer.apple.com/documentation/uikit/uiapplication/isidletimerdisabled

**Third-party:**
https://github.com/jamsch/expo-speech-recognition (README and releases) ·
https://github.com/evanbacon/expo-quick-actions (README, issues #61, #63) ·
https://github.com/achorein/expo-share-intent ·
https://github.com/MaxAst/expo-share-extension ·
https://github.com/pchalupa/expo-text-extractor ·
https://github.com/evanbacon/expo-apple-targets ·
https://docs.swmansion.com/pulsar/sdk/react-native/ ·
https://github.com/software-mansion/pulsar ·
https://supabase.com/docs/guides/auth/passkeys ·
https://github.com/mtford90/react-native-watch-connectivity

**Repository files read:** `expo/package.json`, `expo/app.json` (with its uncommitted diff), `expo/app.config.ts`,
`expo/metro.config.js`, `expo/eas.json`, `expo/app/+native-intent.tsx`, `expo/services/haptics.ts`,
`expo/services/scheduleFeedCore.ts`, `expo/services/store.ts`, `ops/design/SIRI.md`, `ops/design/WIDGETS.md`,
`ops/v3/fable/BUILD-PACKETS/021`, `023`, `025`, `ops/DECISIONS.md` (D-05, D-07, D-08, D-13, D-14, D-39 via SIRI.md,
D-57, D-59, D-60, D-62, D-63, D-82, D-95 to D-99), `ops/THREAT-MODEL.md` (T14, T16 to T18),
`ops/prompts/ULTRACODE-PROGRAM.md` (pause list, optional track).

## 8. Not verified (check before building on it)

- The time-sensitive notification entitlement's name and the behaviour without it (Apple's page did not load).
- The exact string value for the data-protection entitlement.
- Whether React Native's `TextInput` shows "Scan Text", and whether that route needs a camera usage string.
- Whether Expo's generated scene delegate forwards Home Screen shortcut items to module subscribers.
- `react-native-pulsar` on RN 0.88 and its behaviour on web.
- `expo-share-intent`'s note about a single extension target on EAS (summary only).
- Whether OS-provided AES keeps the encryption export exemption.
- That an iPad listing cannot be withdrawn; that Live Activities appear on Apple Watch; that
  `orientation: "portrait"` holds on a resizable iOS 27 build.
- Which parts of a Siri request Apple processes on its servers (still open in `SIRI.md` §6).
- Nothing here was compiled. Every version is what the registry or the docs showed today, not a build result.
