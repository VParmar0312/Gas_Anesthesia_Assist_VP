# Widgets and the case Live Activity

For units C11.0 to C11.2. **Decided:** built in 2.0 (D-124); the snapshot holds counts, times and stage words and can be read while the
phone is locked, a case title only under the conditions of D-141. The program's §4 and §6 (C11) win over this note. More detail:
`ops/audits/2026-12-24-craft-review/native-widgets.md` and, from the trial on a simulator, `ops/spikes/NATIVE.md`. Read from the package's
source and Expo's and Apple's pages on 17 December 2026; section numbers are kept because other papers name them.

## 1. The package

`expo-widgets` (needs `@expo/ui` and a development build). A layout is JSX in a function marked `'widget'`; it runs in a JavaScript runtime of
its own: no hooks, async work, imports or file reading, so all data come as props. Its bundle is made with the package's own Metro
config. `updateTimeline([{date, props}])`, `createLiveActivity(name, fn)`, `Factory.start(props, url?, staleDate?)`, `update`, `end`,
`getInstances()` after a relaunch. The system draws elapsed time (`Text timerInterval`), so nothing is sent each second.

## 2. Config plugin and App Group
- **Plugin entry** (the lead's, in unit C11.0): `["expo-widgets", { widgets: [...], enablePushNotifications: false, frequentUpdates: false }]` in
  `expo/app.json`.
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

## 4. Data path

- Snapshots, timelines and layouts lie in `UserDefaults(suiteName: <App Group>)`, readable after the first unlock. Complete protection is no
  way out: a Lock Screen widget is seen while the phone is locked. The Data Protection capability on the extension would blank them all.
- `content/widgetSnapshot.ts` (pure, tested) makes `{ nextAt?, nextCount, toFinish, readyToFile, updatedAt }`;
  `services/widgetSnapshot.ts` (iOS only) listens to the case, filing, board, preference and lock stores, waits 1 s after the last change,
  and writes one timeline entry for each planned start, so "next case" moves on without Gas.
- The counts come from the functions the Log tab uses. Progress counts only what can be filed (D-88); a case changed since filing is
  never "ready to file".
- If titles are ever opted in: only when the identifier check finds nothing, marked `privacySensitive()` (which hides nothing by default on a
  locked phone); never an age, an attending or note text.
- Delete account and Erase write a zero snapshot, clear the group and end every Live Activity.

## 5. Live Activity (K-03)
- **Shows:** "Case in room", elapsed time (`Text timerInterval` from the in-room start), and checklist progress as
  "n of m". Never a title (D-141).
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

## 7. Before it ships

- Privacy policy: one sentence on what the Lock Screen shows. Review notes: one line. Privacy label: should not change, as nothing new
  leaves the phone (reasoned, not checked).
- Privacy manifest of the extension: the reason code for UserDefaults in an App Group is not confirmed; read it from Xcode's privacy report.

## 8. The owner

- One `eas build -p ios` by hand for each profile, signed in with the Apple ID: EAS cannot register an App Group with an API key.
- One sitting with the phone: Lock Screen locked, unlocked and after a restart; Dynamic Island; a Live Activity at 8 hours;
  VoiceOver on a widget; the app lock on. A simulator never closes these.

## Not confirmed

The oldest iOS for Lock Screen widgets (16, from memory). The reason code of §7. What App Review's guidelines say of extensions.
