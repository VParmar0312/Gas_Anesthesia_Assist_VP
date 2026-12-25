# Check of the motion and gesture recommendations (native-verify-motion-gesture)

Written 24 Dec 2026 by a read-only checking agent. Nothing in the repository was changed, installed, built or run.
Report checked: `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-ae826a1a982762c79.md`.

Where this file is: the session was in plan mode, which allows writing to this one file only, so the check is here and
not at `/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-verify-motion-gesture.md`. Copy it there if
the next step reads that path.

How each line was checked: `npm view` on 24 Dec 2026 (registry), files in `expo/node_modules`, the repository, and
the docs page named. "Not verified" marks what I could not confirm.

## 0. One screen

The report's facts about versions, dates, peers and installed code are right almost everywhere. Its main
recommendation (Reanimated 4.7.1 + Worklets 0.13.x behind an engine switch, kept inside one folder) holds. Nine
things need a correction before the plan is built on it:

1. **Number tickers cannot use `Animated.Text` with a shared value on 4.7.x.** That arrived in Reanimated 4.8.0
   (PR #10713). Installed 4.7.1's `Animated.Text` is a plain wrapper.
2. **CSS transitions and keyframes do not follow Reduce Motion by themselves.** The accessibility page covers
   `withTiming`, `withSpring`, entering, layout; it says nothing about CSS, and 4.7.1 has no reduce-motion code under
   `src/css` or `Common/cpp/reanimated/CSS`. The kit must zero them itself.
3. **`Link.AppleZoom` is not an "adopt now, no cost" item.** Expo labels it alpha ("subject to breaking changes"),
   advises against it between screens that show a navigation bar (Gas's pages do), reports a delay of about 1 s on
   open and dismiss, and it needs `<Link asChild>`: Gas has 0 `<Link>` and 151 `router.push/navigate/replace` calls.
4. **The gate does not exercise the animated path.** 27 of the 48 Playwright gate scripts, `swipe-check.js` included,
   run with `reducedMotion: "reduce"`, which is exactly the kit's fallback. "Same engine on the web so the gate tests
   what ships" is only true for bundling and gestures, not for motion.
5. **An over-the-air "legacy" rescue is weaker than stated.** `eas update` takes variables from an EAS environment
   (`--environment`), not from a build profile's `env` in `eas.json`; `expo-updates` is an uncommitted change and is in
   no shipped binary; and Reanimated's and Worklets' JS-to-native version checks run only in `__DEV__` and compare
   major.minor only.
6. **Every new native sheet, preview or menu sits above `AppLockCover`.** The code says so
   (`expo/app/_layout.tsx` comment above `SHEET_SCREENS`, `expo/features/AppLock.tsx:216`). The report's sheet and
   `Link.Preview` sections do not carry the `GuardedSheet` rule (B-14b), which the program's reviewer checks.
7. **gesture-handler 3.3.0 is the SDK pin but lacks three releases of Reanimated-path fixes**, and
   `disableReanimated`, which the report lists as an API, was removed "from components" in 3.5.0 (#4650).
8. **expo-symbols 58.0.5 offers three effects only** (`bounce`, `pulse`, `scale`, plus variable colour). No draw-on,
   replace, wiggle or rotate.
9. **Expo SDK 59 is two weeks away, not "3.0".** Beta 16 Dec 2026, stable "early January"; it bundles Reanimated 4.8,
   Worklets 0.14, gesture-handler 3.5 and RN 0.89 (Shared Animation Backend on by default). The owner chose "quality
   over date", so the plan should decide this on purpose.

## 1. Checks

Holds: yes / partly / no / could not check.

| # | Claim in the report | Holds | Correction | Source |
|---|---|---|---|---|
| 1 | react-native-reanimated 4.7.1 is the SDK 58 version; peers RN 0.86 - 0.88 and Worklets 0.13.x; new architecture only; latest is 4.9.0 (23 Dec 2026) | yes | 4.7.1 published 2 Oct 2026; 4.7.2 (17 Nov 2026) has the same peers and is not the SDK pin. 4.8.0 19 Nov, 4.8.1 4 Dec, 4.9.0 23 Dec 2026 | `npm view`; `expo/node_modules/expo/bundledNativeModules.json:112`; Reanimated compatibility page; Expo SDK 58 Reanimated page ("Recommended version: 4.7.1", Android, iOS, tvOS, Web) |
| 2 | react-native-worklets 0.13.3 is the SDK pin; 0.13.0 is installed | yes | 0.13.4 was published 22 Dec 2026 (not the pin). Worklets is not a direct dependency today, only an `overrides` entry | `npm view`; `bundledNativeModules.json:111`; `expo/package.json` |
| 3 | The native side is already linked, so un-stubbing needs no new native module | partly | True in the local prebuild: `RNReanimated (4.7.1)`, `RNWorklets (0.13.0)`, `RNGestureHandler (3.3.0)` depends on `RNWorklets (>= 0.8.0)`, `ExpoModulesWorkletsAdapter` depends on `RNWorklets`. The EAS binary was not inspected, and both packages are linked only as transitive dependencies. Make them direct dependencies before anything relies on them | `expo/ios/Podfile.lock:184-188, 2112-2136, 2335` |
| 4 | Cost: +1.07 MB iOS bytecode, +0.72 MB web JS, +2.4 MB heap, +88 ms web first content | partly | The numbers match ledger row B-06i. They are bundle bytes and a web heap. Memory on a phone is missing from the list of unknowns: un-stubbing starts a second JS runtime. Software Mansion wrote (21 Jul 2026) that Reanimated and Worklets evaluate "more than 100 worklets" at start-up, "at least 50MB at app startup" under a Hermes V1 regression whose fix "ships with React Native 0.87". Gas is on 0.88.2, so the regression should be gone: not verified on a device. Add device memory to the go rule | `ops/LEDGER.md:1144`; https://rec.swmansion.com/blog/how-worklets-bundle-mode-accidentally-fixed-Hermes-v1-memory-regression/ |
| 5 | The Worklets Babel plugin already runs; do not add it by hand | yes | `babel.config.js` passes no `worklets: false` or `reanimated: false` | `expo/node_modules/babel-preset-expo/build/configs/expo.js:104-110` (58.0.31); `expo/babel.config.js` |
| 6 | Reanimated runs on the web in plain JS; no entering springs on the web; shared element transitions not on the web | yes | Web docs add: without the Babel plugin every hook needs a dependency array; server rendering needs a `raf` polyfill. The gate's export today is one page (`expo/dist` holds 1 HTML file), so nothing renders in Node. The SDK 58 changelog says `web.output` defaults to `"server"` when unset, which the export on disk does not show: could not reconcile | Reanimated web-support, entering-exiting and shared-element pages; `expo/dist` |
| 7 | Reduce Motion: `ReduceMotion.System` is the default and Reanimated jumps to the end; `useReducedMotion` reads the setting at app start | partly | True for `withTiming`, `withSpring`, entering, keyframe and layout animations; exiting animations "are omitted". Not true for CSS transitions and CSS keyframe animations: the page is silent and 4.7.1 has no reduce-motion code in `src/css` or `Common/cpp/reanimated/CSS`. The kit must set `transitionDuration` to 0 and drop `animationName` itself; the skeleton shimmer will not stop by itself. The report's own step 3.6 (add `transitionProperty`, `animationName`, `layout=` to `tests/reduced-motion.test.ts`) is therefore required, not optional | Reanimated accessibility page; `rg -i "reduce.?motion"` over installed 4.7.1 |
| 8 | Engine switch in `metro.config.js`, set per profile in `eas.json` `env`; a legacy bundle can go out over the air as a rescue | partly | The switch itself is sound (the stub is a resolver rule). The rescue has three gaps. (a) `eas update` uses "only the environment variables from the specified environment" (`--environment`), not a build profile's `env`: an update published without the variable takes whatever the default is. Put the default in code and assert the engine in the exported bundle. (b) `expo-updates`, `runtimeVersion` and `updates.url` are uncommitted working-tree changes; no shipped binary can receive an update yet. (c) see check 9 | https://docs.expo.dev/eas-update/environment-variables/ ; `git diff` of `expo/app.json`, `expo/package.json` |
| 9 | Reanimated checks JS against native at start-up (report: "from memory, not verified") | partly | It exists but is weaker than assumed: both checks run only under `__DEV__`, and both compare major and minor only ("skip patch"). A TestFlight build does not check at all. So Worklets 0.13.0 native with 0.13.3 JS passes even in development, and a release build with skewed JS fails silently or crashes later | `react-native-worklets/src/WorkletsModule/NativeWorklets.native.ts:49-57`, `src/debug/checkCppVersion.ts:24-28`; `react-native-reanimated/src/ReanimatedModule/NativeReanimated.ts:83-85`, `src/platform-specific/checkCppVersion.ts:23-28` |
| 10 | `runtimeVersion.policy: appVersion` is a risk before the native batch; use `fingerprint` | yes | Expo: with `appVersion`, "if you forget to bump the app version when changing the native runtime, then you'll have a runtime version mismatch". SDK 58 defaults fingerprint to the `balanced` preset, which hashes native modules by package name and version, so a Worklets patch bump changes it and the JS-only engine switch does not. Check 9 makes this more important | https://docs.expo.dev/eas-update/runtime-versions/ ; SDK 58 changelog |
| 11 | gesture-handler 3 hook API: UI-thread callbacks with Reanimated, `runOnJS`, `disableReanimated`, shared values in config | partly | `usePanGesture`, `useTapGesture`, `GestureDetector`, `runOnJS` and shared values in config are in the 3.x docs and in installed 3.3.0. `disableReanimated` is in 3.3.0 (`src/v3/types/ConfigTypes.ts:69`) but 3.5.0's notes say "Remove `disableReanimated` prop from components" (#4650): do not design on it. 3.3.0 (11 Sep 2026) predates the "bump to React Native 0.88" in 3.4.0 and lacks: undo of a cancelled `ReanimatedSwipeable` pan (3.5.0, #4618), "Keep Reanimated deep imports out of web bundles" (3.5.0, #4620), crashes from detached recognizers and worklet callbacks running on the JS thread when `enabled` flips mid-gesture (3.5.1). Expo SDK 58 pins `~3.3.0`; SDK 59 pins 3.5 | `npm view`; gesture-handler releases page; Expo SDK 58 gesture-handler page; SDK 59 beta changelog |
| 12 | CSS transitions, CSS keyframes, layout animations and `itemLayoutAnimation` exist in 4.7.1 on Android, iOS and web | yes | `itemLayoutAnimation` at `src/component/FlatList.tsx:69`; `LayoutAnimationConfig` (`skipEntering`, `skipExiting`) is also there. New-architecture notes to plan for: a component with its own `nativeID` does not run its entering animation (Gas has one `nativeID`, `features/KeyboardDone.tsx:24`); removing a non-animated parent starts its children's exiting animations without waiting; view flattening needs `collapsable={false}` | Reanimated transition-property, animation-name and entering-exiting pages; installed source |
| 13 | Number tickers: a shared value rendered through `Animated.Text`, "the form the performance guide prefers" | no | That guide describes 4.8+. Reanimated 4.8.0: "`Animated.Text` accepts shared values as children" (PR #10713). Installed 4.7.1 `src/component/Text.ts` is `createAnimatedComponent(Text)` and nothing more. On 4.7.x use the older pattern (`useAnimatedProps` on a non-editable `TextInput`'s `text`), or roll static digit columns with transforms, which needs no shared text. The per-digit roll in the report works either way | https://newreleases.io/project/yarn/react-native-reanimated/release/4.8.0 ; installed source; Reanimated performance page |
| 14 | SVG draw-on with Reanimated on react-native-svg 15.16 | yes | `EXPERIMENTAL_CSS_ANIMATIONS_FOR_SVG_COMPONENTS` is `true` in 4.7.1 (default true from 4.4.0), limited to Circle, Ellipse, Line, Path, Rect. Installed svg is 15.16.0; latest 15.16.2 (30 Nov 2026) | `react-native-reanimated/src/featureFlags/staticFlags.json:6`; feature-flags page |
| 15 | Static flags in 4.7.1: shared elements off, animation backend off, iOS Core Animation CSS off | yes | Exactly as stated. Shared element transitions are "on by default" from 4.8.0 | `staticFlags.json:7-13`; feature-flags page |
| 16 | expo-router `Link.AppleZoom`: installed, iOS 18+, adopt now | partly | The APIs are in 58.0.35 and are iOS 18+. Missing from the report: (a) Expo calls it an alpha API "subject to breaking changes"; (b) Expo recommends avoiding zoom between screens that have a navigation bar, and Gas's pushed pages turn the native bar on (`components/ui/MotionStack.tsx` comment, U1.8); (c) a known delay of about 1 s on open and dismiss, attributed to react-native-screens; (d) it must sit inside `<Link asChild>`, and Gas has 0 `<Link>` and 151 imperative router calls, so each card becomes a Link and the second-tap guard, roles and targets are re-tested; (e) Expo 58.1.4 recommends expo-router `~58.1.1` while 58.0.35 is installed: re-read the zoom API at 58.1.x before building. Verdict should be "trial on one route on a phone, behind a switch", not "adopt now" | https://docs.expo.dev/router/advanced/zoom-transition/ ; SDK 58 Link page; `expo/node_modules/expo-router/build/link/`; `bundledNativeModules.json:79`; `rg` counts |
| 17 | Native form-sheet detents in react-native-screens 4.31.0 | partly | The props exist (`src/types.tsx:458-699`). Missing: a native sheet sits above `AppLockCover`, so each new sheet must wrap its page in `GuardedSheet` and keep draft handling (`features/AppLock.tsx:216-256`); the program's reviewer fails "a native modal or sheet the lock cover does not hide (B-14b)". `sheetLargestUndimmedDetentIndex` also leaves the page behind live to touch, which the app-lock and second-tap rules have not met before | `expo/app/_layout.tsx:50-63`; `expo/features/AppLock.tsx`; `ops/prompts/ULTRACODE-PROGRAM.md:261` |
| 18 | expo-symbols 58.0.5 effects for signature moments | partly | `animationSpec` exists, iOS only, but `AnimationType = 'bounce' \| 'pulse' \| 'scale'`, plus variable colour. No draw-on, replace, wiggle, rotate or breathe. Signature moments rest on SVG, not on symbols | `expo/node_modules/expo-symbols/build/SymbolModule.types.d.ts:92-133` |
| 19 | react-native-keyboard-controller 1.22.7: SDK 58 pin, Android and iOS, needs Reanimated, adopt later in 2.0 | yes | 1.22.7 published 12 Oct 2026; latest 1.25.1, 12 Dec 2026; peer `react-native-reanimated >= 3.0.0`. Not installed. Three additions: (a) it cannot work with the engine set to `legacy`, so it belongs inside the engine switch; (b) the package ships a non-native default `src/bindings.ts` and `src/reanimated.ts` beside the `.native` files, so it likely imports on the web as no-ops (undocumented; keep the report's own `.web` files anyway); (c) the compatibility page gives lower bounds only ("1.18.0+ requires RN 0.81.0+"), so RN 0.88 rests on Expo's pin. Inside a native form sheet: still not verified (the 2023 `fullScreenModal` bug, issue 271, was fixed) | `npm view`; Expo SDK 58 keyboard-controller page; https://unpkg.com/react-native-keyboard-controller@1.22.7/src/?meta ; library compatibility page |
| 20 | `Link.Preview`, `Link.Menu`: installed, iOS, later in 2.0 | partly | They exist. They need `<Link>` (check 16d). A preview draws the destination page in a native preview above `AppLockCover`; a preview of a case page is private text the cover does not hide, so it needs the same guard as a sheet or must be limited to Library pages. With zoom, a `Link.Preview` target must use a modal presentation | SDK 58 Link page; zoom-transition page; `expo/features/AppLock.tsx:169` |
| 21 | Stay on 4.7.x for 2.0; 4.8 and 4.9 need Worklets 0.14 and 0.15, off the SDK 58 pin | yes | 4.8.x: RN 0.87 - 0.89, Worklets 0.14.x. 4.9.x: RN 0.87 - 0.89, Worklets 0.15.x. `expo-modules-core` 58.2.3's optional peer is `react-native-worklets >= 0.13.0`, so 0.14 is not excluded by the peer; whether its adapter builds against 0.14 on SDK 58 is not verified | `npm view`; Reanimated compatibility page; `expo-modules-core/package.json` |
| 22 | React Native: 0.88 changes only `addListener` for Animated; Shared Animation Backend experimental from 0.85, default in 0.89 (9 Dec 2026) | yes | 0.85 post (7 Apr 2026): experimental, from 0.85.1, through the experimental channel. 0.89 post: on by default; layout props and text content animate on the native driver; the legacy `RCTNativeAnimatedModule` is removed on iOS | reactnative.dev blog posts for 0.85, 0.88, 0.89 |
| 23 | Tests and rules that pin the stub | yes | All six sites confirmed (`metro-reanimated.test.ts`, `motion.test.ts:104`, `swipe-row.test.ts:46-49`, `today-screen.test.ts:134`, `keyboard-reveal-s138.test.ts:306`, `capture-when-u32.test.ts:211`), plus `ops/BATON.md:47` and program rule 6. Also to edit: the reviewer prompt in `ops/prompts/ULTRACODE-PROGRAM.md` (about line 262), which fails any `react-native-reanimated` import. D-97 is the native-module list ("expo-symbols only"), not a Reanimated rule; the owner's 24 Dec answer supersedes it as a whole | `rg -i reanimated expo/tests`; files named |
| 24 | "The five existing Animated pieces" move behind the kit | partly | Six files use Animated. The sixth is `app/appstore/crisis/index.tsx`, a v1.0.0 screen kept as it is (D-12). It stays on React Native's Animated, and the new lint rule must not touch it | `rg "Animated\.\|LayoutAnimation"` |
| 25 | 120 Hz is already on | yes | In the local prebuild's Info.plist; the EAS binary was not inspected | `expo/ios/Gasdev/Info.plist:5-6` |
| 26 | Web default: same engine on the web, so the gate exercises the code that ships | partly | 27 of 48 Playwright gate scripts set `reducedMotion: "reduce"`, among them `swipe-check.js:36`, `review-pack.js` and `screenshots.js`. Under that setting the kit renders end states, so the gate covers bundling, start-up and gesture handling, not motion. A small motion gate without reduced motion is needed (for example: a to-do item's layout transition ends at the right place, the fold ends at height 0, no animation is still running after 1 s) | `rg reducedMotion scripts/*.js` |
| 27 | Measure on a phone with two `preview` builds, engine legacy and engine reanimated | partly | Both builds have one bundle ID, so the second install replaces the first: measure in sequence. Because the switch is JS only, one binary with two bundles is enough. No cold-start timing hook exists in the app today, so "median of 10" needs a stated method (for example a start mark to Today's first layout, shown on the dev screen) | `expo/eas.json`; `expo/app.json` |
| 28 | Avoid: moti, @gorhom/bottom-sheet; plan B only: react-native-ease | yes | moti 0.30.0, 29 Jan 2025, README "powered by Reanimated 3". @gorhom/bottom-sheet 5.2.14, 9 May 2026. react-native-ease 0.10.0, 13 Nov 2026: Fabric only, RN 0.76+, iOS 15.1+, no gestures, no layout animation; its `nativewind` and `uniwind` peers are optional | `npm view`; both READMEs |
| 29 | 3.0: Lottie, Rive, Skia, react-native-screen-transitions | yes | lottie-react-native 7.5.3 (23 Dec 2026; peers react >= 19.2, RN >= 0.84, `@lottiefiles/dotlottie-react ^0.13.5`); `@rive-app/react-native` 0.5.20 (26 Nov 2026; nitro-modules `>= 0.35.10 < 0.38`); skia 2.14.0 (18 Nov 2026); screen-transitions 4.2.0 (12 Nov 2026, not 10 Nov). None installed | `npm view`; `ls expo/node_modules` |

## 2. What the report missed

1. **Expo SDK 59 timing.** Beta 16 Dec 2026, about three weeks, stable in early January 2027. It bundles Reanimated
   4.8 (shared element transitions on by default, `Animated.Text` with shared values), Worklets 0.14,
   gesture-handler 3.5 and RN 0.89, where React Native's own Animated moves height, width, flex and text on the native
   driver. That removes one of the report's three stated costs of the stub (the 600 ms wait and jump) without
   Reanimated. Cost of going: an SDK upgrade inside the program (Metro 0.88 changes custom resolvers, which the B-06i
   stub is; RN 0.89 removes `TextInput` `blurOnSubmit`; lists change at safe-area edges). The plan should name the
   choice: build the native batch on SDK 58 and move later, or wait for 59. Source:
   https://expo.dev/changelog/sdk-59-beta
2. **Exiting animations against the app-lock cover.** `GuardedSheet` and `GuardedModal` hide private text by
   unmounting it (`expo/features/AppLock.tsx:172-178, 224-256`). A Reanimated `exiting` animation keeps a removed view
   on screen until it ends, inside a native sheet that sits above the cover, at the moment iOS takes the app-switcher
   picture. Rule to add: nothing under a guard has `exiting=`, or the guard wraps its children in
   `LayoutAnimationConfig skipExiting`; with a source test. Whether a removed parent takes its children with it at
   once on iOS is described ambiguously in the docs: not verified, test on a phone.
3. **`<Link>` conversion cost** for zoom, previews and menus (0 `<Link>` today, 151 imperative calls).
4. **`eas update` does not read `eas.json` build `env`**, and the version checks are development-only (checks 8, 9).
5. **Device memory** of the second runtime is not in the measurement plan (check 4).
6. **Worklets Bundle Mode** (opt-in; the Worklets docs "strongly recommend" it and say it "will be the default"):
   worklets are compiled to bytecode with the bundle and loaded by ID instead of evaluated from source at start-up.
   It bears directly on the unknown start-up cost. With Expo SDK 58 and with the engine switch: not verified.
7. **Scroll-linked headers carry a documented risk.** Reanimated's performance page lists "flickering/jittering while
   scrolling" and "lower FPS while scrolling" as new-architecture regressions, with feature flags as the cure
   (`IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS`, `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS`, already true from 4.3,
   `DISABLE_COMMIT_PAUSING_MECHANISM`). The report says to leave all static flags alone. The condensing case-page
   title is the item to judge on a phone first, and where a native bar is shown the native large title is the safer
   form, as the report itself says.
8. **Animation budget.** The performance page gives about 500 animated components on iOS (100 on low-end Android) as
   the upper bound. Per-digit tickers and per-row layout animations in long Log lists add up; the kit should animate
   only rows on screen.
9. **Reanimated 4.8.1 on SDK 58** is allowed by Software Mansion's tables (RN 0.87 - 0.89, Worklets 0.14.x) and would
   give `Animated.Text` shared values and default shared elements, but it is off Expo's pin and the
   `ExpoModulesWorkletsAdapter` build against 0.14 is not verified. Recorded as an option, not a recommendation.
10. **expo-router is behind the SDK's own pin** (installed 58.0.35; Expo 58.1.4 recommends `~58.1.1`; latest 58.1.2,
    22 Dec 2026, peer `@expo/ui ^58.2.1`). `expo install --check` would report it; the alpha zoom API may differ.
11. **A native number transition exists.** The performance page points to SwiftUI's
    `contentTransition(.numericText())` (iOS 16+) through a native component as the alternative to JS tickers.
    `@expo/ui` (`~58.2.0` in the SDK list, not installed) is the likely route: not verified, and it belongs with the
    native-UI recommendations.
12. **Benchmarks exist** for per-frame cost (Expo blog, 28 Apr 2026, on SDK 55, Reanimated 4.3.0, iPhone 15 Pro, 100
    views: Reanimated shared values 3.72 ms, Reanimated CSS 2.71 ms, RN Animated 3.32 ms, react-native-ease 0.01 ms
    per frame; the author builds react-native-ease). It supports preferring CSS transitions over shared values for
    plain state changes, as the report does. It has no start-up or memory figure.

## 3. Sources read on 24 Dec 2026

- npm registry: `npm view <pkg> version time peerDependencies` for every package named above.
- Installed code: `expo/node_modules` (reanimated 4.7.1, worklets 0.13.0, gesture-handler 3.3.0, screens 4.31.0,
  expo-router 58.0.35, expo-symbols 58.0.5, expo 58.1.4, babel-preset-expo 58.0.31, expo-modules-core 58.2.3).
- Repository: `expo/app.json`, `expo/package.json`, `expo/eas.json`, `expo/metro.config.js`, `expo/babel.config.js`,
  `expo/app/_layout.tsx`, `expo/features/AppLock.tsx`, `expo/components/ui/MotionStack.tsx`,
  `expo/components/ui/useReducedMotion.ts`, `expo/tests/*`, `scripts/*.js`, `ops/LEDGER.md`, `ops/BATON.md`,
  `ops/prompts/ULTRACODE-PROGRAM.md`, `ops/DECISIONS.md`, `expo/ios/Podfile.lock` (local prebuild).
- Reanimated docs: compatibility, feature flags, web support, accessibility, performance, troubleshooting,
  entering and exiting, CSS transition-property, CSS animation-name, shared element transitions
  (https://docs.swmansion.com/react-native-reanimated/docs/...).
- Worklets docs: compatibility, bundle mode (https://docs.swmansion.com/react-native-worklets/docs/...).
- gesture-handler: Reanimated interactions page; releases page
  (https://github.com/software-mansion/react-native-gesture-handler/releases).
- Expo: SDK 58 pages for Reanimated, gesture-handler, keyboard-controller and router Link; zoom-transition guide;
  EAS Update runtime versions, environment variables and introduction; SDK 58 changelog; SDK 59 beta changelog.
- React Native blog: 0.85 (7 Apr 2026), 0.88 (19 Oct 2026), 0.89 (9 Dec 2026).
- keyboard-controller: README, installation, compatibility, issue 271, unpkg file list for 1.22.7.
- react-native-ease and moti READMEs; Reanimated 4.8.0 release notes as mirrored on newreleases.io.

## 4. Not verified by this check

- Anything on a phone or simulator (no build was run): start-up, memory, zoom under Reduce Motion, sheets with the
  keyboard, exiting animations under a guard.
- The EAS-built binary's pods.
- The SDK 58 `web.output` default against the one-page export on disk.
- The gesture-handler 3.5.0 line about `disableReanimated`: read from the releases list, not from the pull request.
- Worklets Bundle Mode with Expo SDK 58.
- Web pages were read through a summarising fetch tool; figures quoted from them should be re-read before they are
  copied into a ledger row.
