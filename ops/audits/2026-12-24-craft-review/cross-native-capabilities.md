# Native capabilities: what Gas can use today, and what needs a new module

Read-only research, 24 Dec 2026. Branch `claude/ultracode-s6`, HEAD `9226b725`, with three uncommitted files.
Nothing in the repository was changed, built or run. Paths are repository-relative unless they start with `/`.

Where this file is: plan mode allowed one writable file, so the report is here and not under
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/cross-native-capabilities.md` as the task asked.

Note on sources: three Expo doc pages carried a line addressed to automated readers asking them to send feedback to
Expo. I did not act on it.

---

## 1. One-screen summary

- **Much of the "new module" list is already in the binary.** The local iOS project links `ExpoGlassEffect 58.0.6`,
  `ExpoKeepAwake 58.0.4`, `RNReanimated 4.7.1` and `RNWorklets 0.13.0` (`expo/ios/Podfile.lock:141,145,2136,2335`).
  None is imported by app code. Using them is a JavaScript change, not a new native build, if the TestFlight binary
  matches the local one (expected, not verified against an EAS artifact).
- **expo-router 58 ships native features Gas does not use yet,** with no new module: native header items and
  toolbars, context menus and peek previews on links, the iOS 18 zoom transition, sheet detents, the tab bar's
  minimize behaviour, a search tab, native header search. Gas uses three: native tabs, one full-height form sheet,
  one bottom accessory.
- **The biggest visible native-feel defect is self-inflicted and free to fix.** `components/ui/MotionStack.tsx:35`
  gives every header a solid background, which switches off the iOS 26 transparent glass header. The result is an
  opaque band behind the glass buttons on every pushed screen.
- **The uncommitted `expo-updates` change is not recorded anywhere** and conflicts with ledger row K-30 (memo first,
  owner decides) and with `ops/guides/TESTFLIGHT-LOOP.md:277`. Its `appVersion` runtime policy is unsafe for a plan
  that adds native modules across more than one 2.0.0 build.
- **Two builds are enough.** Build A: everything that is a plain native module. Build B: the two that add an app
  extension or Swift sources (`expo-widgets` with `@expo/ui`, `expo-app-intents`).
- **Skip:** `expo-linear-gradient` (React Native 0.88 has `backgroundImage` gradients), `expo-mesh-gradient` (no web,
  no stated minimum iOS), Skia (web needs a WASM runtime; `react-native-svg` already draws the charts), `expo-audio`.

---

## 2. What the project has today

### 2.1 Versions

| Item | Value | Evidence |
|---|---|---|
| Expo SDK | 58 (`expo ~58.1.2`, installed 58.1.4) | `expo/package.json`, `expo/node_modules/expo/package.json` |
| React Native | 0.88.2, New Architecture on | `expo/package.json`; `expo/app.json` `newArchEnabled: true` |
| expo-router | 58.0.35 | `expo/node_modules/expo-router/package.json` |
| react-native-screens | 4.31.0 | installed |
| react-native-gesture-handler | 3.3.0 | installed |
| expo-symbols / expo-haptics / expo-notifications | 58.0.5 / 58.0.8 / 58.1.11 | installed |
| react-native-svg | 15.16.0 | installed |
| iOS deployment target | 16.4 | `expo/ios/Podfile:25` |
| Device family | iPhone only | `expo/app.json` `supportsTablet: false` |
| Fonts | system font (no `fontFamily` in `expo/constants/theme.ts`) | `rg fontFamily constants/theme.ts` finds nothing |

The deployment target matters: every feature below that needs iOS 17, 18, 26 or 27 must be chosen at run time.

### 2.2 Native code linked but not used

| Pod | Why it is installed | Used by Gas code? | Evidence |
|---|---|---|---|
| `ExpoGlassEffect` 58.0.6 | dependency of expo-router (`node_modules/expo-router/package.json:286`) | No | `Podfile.lock:141`; `rg expo-glass-effect app components features services` finds nothing |
| `ExpoKeepAwake` 58.0.4 | dependency of `expo` (`node_modules/expo/package.json:232`) | No; a test forbids it | `Podfile.lock:145`; `expo/tests/or-room.test.ts:186-187` |
| `RNReanimated` 4.7.1 | optional peer of expo-router, pinned by `overrides` | No; three tests forbid it | `Podfile.lock:2136`; `package-lock.json` marks it `peer: true` |
| `RNWorklets` 0.13.0 | peer of Reanimated, pinned by `overrides` | No | `Podfile.lock:2335` |

`expo/ios` is git-ignored and its `Podfile.lock` is dated 17 Dec (a local development build). EAS runs the same
autolinking over the same `node_modules`, so the TestFlight binary should contain the same pods. **Not verified**
against an EAS build log. `ops/prompts/ULTRACODE-PROGRAM.md:134` already says keep-awake is "already in the binary".

Three facts about Reanimated that change the plan:

1. The Metro stub is narrow. `expo/metro.config.js:15-19` redirects `react-native-reanimated` and
   `react-native-worklets` only when the request comes from inside gesture-handler. "Any other importer still gets the
   real package" (`metro.config.js:10`). Program rule 6 ("the screen goes blank",
   `ops/prompts/ULTRACODE-PROGRAM.md:429`) describes importing a Reanimated-backed gesture-handler component, not a
   direct import.
2. The Babel plugin is already wired: `node_modules/babel-preset-expo/build/configs/expo.js:106` resolves
   `react-native-worklets/plugin` when the package is installed.
3. The reason for the rule is measured cost, not breakage: with the stub off, iOS bytecode was 9,725,981 bytes
   against 8,651,694 with it on, and Today's first content on the throttled web was 1,561 ms against 1,473 ms
   (ledger row B-06i, `ops/LEDGER.md:1144`).

Versions match the upstream table: Reanimated 4.7.x supports React Native 0.86 to 0.88 with worklets 0.13.x, and
Reanimated 4 is New Architecture only
(https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/). Expo's SDK 58 page recommends 4.7.1
(https://docs.expo.dev/versions/latest/sdk/reanimated/).

### 2.3 How Gas uses native features now

| Feature | Use today | Evidence |
|---|---|---|
| Native tabs | Five triggers, SF Symbols, one badge (Log), `minimizeBehavior="never"` | `components/shell/NativeShellTabs.ios.tsx:83-145` |
| Bottom accessory | "In room · case" line, one layout for both placements | `NativeShellTabs.ios.tsx:91-105` |
| Native sheet | `/capture` only: `formSheet`, grabber, detents `[1]` | `app/_layout.tsx:54-63` |
| Native header | Shown per screen through `navigation.setOptions`; Back and the right-hand group are custom React views | `components/ui/index.tsx:327-350` |
| SF Symbols | Monochrome, regular weight, no effects | `components/ui/Symbol.ios.tsx:19-27` |
| Haptics | Success, warning, error, selection, and one impact style (light) | `services/haptics.ts:17-29` |
| Notifications | Local scheduling only | `features/FilingReminder.tsx:70,108` |
| Gesture handler | Only `GestureHandlerRootView`; the swipe row is PanResponder | `app/_layout.tsx:2`, `components/flow/SwipeRow.tsx:2,38` |
| Motion | React Native `Animated` in six files | `components/ui/PressableScale.tsx`, `Appear.tsx`, `Toast.tsx`, `components/flow/SectionMotion.tsx`, `SwipeRow.tsx` |
| Links | No `Link` from expo-router anywhere; about 150 `router.push/navigate/replace` call sites | `rg "<Link\b"` finds nothing |
| Other sheets | React Native `Modal` with `pageSheet`, or drawn sheets | `components/ui/InfoSheet.tsx:23-30`, `features/CaseEditorSheet.tsx` |
| Keyboard | `KeyboardAvoidingView` plus a hand-written reveal hook | `components/ui/index.tsx:447-451`, `features/useKeyboardReveal.ts:144-152` |

---

## 3. Available today, with no new native module

Every row is in the installed code. "Stable" and "alpha" are Expo's words where a page gave one.

### 3.1 Native tabs (`expo-router/native-tabs`)

Expo's SDK 58 changelog calls native tabs and toolbars stable (https://expo.dev/changelog/sdk-58-beta).

| Capability | API (installed) | iOS | Note |
|---|---|---|---|
| Tab bar minimizes on scroll | `minimizeBehavior: 'automatic' \| 'never' \| 'onScrollDown' \| 'onScrollUp'` (`native-tabs/types.d.ts:253`) | 26+ | Gas sets `never`. Docs: not supported with FlatList; the ScrollView must be the screen's first child (https://docs.expo.dev/router/advanced/native-tabs/) |
| Accessory adapts when minimized | `NativeTabs.BottomAccessory.usePlacement()` returns `'regular' \| 'inline'` (`native-tabs/hooks.d.ts:44`) | 26+ | Two copies render; state must live outside the accessory (docs, same page) |
| Badges | `NativeTabs.Trigger.Badge`, `selectedBackgroundColor` | all | In use |
| Search tab | `role="search"` on a trigger; `disableAutomaticSearchActivation` (`types.d.ts:574-590`) | 26.1+ | Would change the five-tab bar: **needs owner decision** (five tabs, `ops/design/IA.md`) |
| Prominent tab | `prominent` on one trigger (`types.d.ts:598`) | 27+ | Stays visible when the bar minimizes |
| Icon per state | `sf={{ default, selected }}`, `renderingMode` | all | In use on three tabs |
| Colours that follow glass | Docs recommend `DynamicColorIOS` or `PlatformColor` for icon and label colours over Liquid Glass | 26+ | Gas passes palette strings; with OR-dim it swaps them by path (`NativeShellTabs.ios.tsx:78`) |
| Hide the bar | `hidden`, `disableHiddenAnimation` | 18+ | |
| Tab events | `screenListeners` / `listeners`: `tabPress`, `focus`, `blur` | all | A second tap on the current tab can scroll to top or pop to root (default on) |

### 3.2 Native stack headers and toolbars

| Capability | API (installed) | iOS | Note |
|---|---|---|---|
| Transparent glass header | `headerTransparent` defaults to true on iOS 26 "only when no header background is set" (`react-navigation/native-stack/types.d.ts:278-283`) | 26+ | Gas sets `headerStyle.backgroundColor` for every screen (`MotionStack.tsx:35`), which turns this off |
| Scroll edge effect | `scrollEdgeEffects: { top, bottom }` = `automatic \| hard \| soft \| hidden` (`types.d.ts:804`) | 26+ | Do not combine with `headerBlurEffect` |
| Native bar buttons | `Stack.Toolbar placement="left" \| "right"` with `Button`, `Menu`, `MenuAction`, `Spacer`, `View`, `Badge` (`layouts/stack-utils/toolbar/StackToolbarClient.d.ts`) | all; glass on 26+ | On iOS it uses expo-router's own native view (`toolbar/native.ios.js:37`), no `@expo/ui`. Android needs `@expo/ui` |
| Button styling | `variant: 'plain' \| 'done' \| 'prominent'`, `tintColor`, `hidesSharedBackground`, `sharesBackground`, `badge`, `selected` (`types.d.ts:872-925`) | prominent, shared background and badge: 26+ | The way to give Crisis its own rose glass button |
| Pull-down menus in the bar | `Stack.Toolbar.Menu` with nested and inline submenus, `destructive`, `isOn`, `subtitle` | all | Replaces drawn "..." menus |
| Bottom toolbar | `Stack.Toolbar` (default placement `bottom`), page components only | all | Badges not supported there (https://docs.expo.dev/router/advanced/stack-toolbar/) |
| Native search in the header | `headerSearchBarOptions` with `placement: 'integrated' \| 'integratedButton' \| 'integratedCentered' \| 'stacked'`, `allowToolbarIntegration` (`react-native-screens/lib/typescript/types.d.ts:1071-1107`) | integrated: 26+ | Needs `contentInsetAdjustmentBehavior="automatic"` on the scroll view |
| Large titles | `headerLargeTitleEnabled` | all | **Needs owner decision: D-103** ("Large titles stay cut") |
| Back button | `headerBackButtonDisplayMode`, `headerBackButtonMenuEnabled` | 14+ | |
| Composition API | `Stack.Header`, `Stack.Screen.Title` | all | Expo: "in alpha" (https://docs.expo.dev/router/advanced/stack/) |

Not verified: whether a web export tolerates `Stack.Toolbar` in a shared file. Docs say "Web has no standard toolbar,
so you need to implement your own". Use a `.ios.tsx` file.

### 3.3 Sheets

| Capability | API | Note |
|---|---|---|
| Several resting heights | `sheetAllowedDetents: number[] \| 'fitToContents'` (`types.d.ts:661`) | Gas uses `[1]` only |
| Open at a chosen height | `sheetInitialDetentIndex` | |
| Leave the page behind usable | `sheetLargestUndimmedDetentIndex` | A half-height reference sheet over a live case page |
| Corner radius, grabber, expand on scroll | `sheetCornerRadius`, `sheetGrabberVisible`, `sheetExpandsWhenScrolledToEdge` | |
| React to height | `sheetDetentChange` event (`types.d.ts:37`) | |

Constraint already found in this repo: a native sheet sits above `AppLockCover`, so each sheet page must cover itself
when locked (`app/_layout.tsx:49-52`). The classicShell flag cannot reach a sheet (`content/shell.ts:13-18`).

### 3.4 Link previews, context menus and zoom

All three need expo-router's `Link`; Gas has none today.

| Capability | API | iOS | Maturity and limits |
|---|---|---|---|
| Peek preview on press-and-hold | `Link.Trigger` + `Link.Preview` | all supported | SDK 54+, iOS only. Push navigation only. "Clunky" with JS tabs, so it fits the native shell and not glove mode (https://docs.expo.dev/router/reference/link-preview/) |
| Context menu | `Link.Menu`, `Link.MenuAction` (`icon`, `destructive`, `isOn`, `subtitle`, submenus, `palette`) (`link/elements.d.ts`) | all | A `Link` with a preview or menu and no `Link.Trigger` throws |
| Zoom transition | `Link.AppleZoom`, `Link.AppleZoomTarget`, `Link.Trigger withAppleZoom` (`link/elements.d.ts`, `link/zoom/`) | 18+ | Expo: "alpha", "subject to breaking changes"; advises against screens with a header; "approximately 1 second" delay possible (https://docs.expo.dev/router/advanced/zoom-transition/) |

The native views are in expo-router's own module (`link/preview/native.js:70-139`), so no new build.

### 3.5 Symbols, haptics, notifications, core styles

| Area | Available now | Not available without a module |
|---|---|---|
| SF Symbol effects | `animationSpec` with `bounce`, `pulse`, `scale`, variable colour; `type` hierarchical, palette, multicolor; nine weights (`node_modules/expo-symbols/build/SymbolModule.types.d.ts`; Swift source has exactly three effects, `expo-symbols/ios/SymbolEffects.swift:9,29,43`) | Replace transition, wiggle, rotate, breathe, draw on/off. Those are in `expo-image` (§4) |
| Haptics | Five impact styles (light, medium, heavy, soft, rigid), three notification types, selection (`node_modules/expo-haptics/build/Haptics.types.d.ts`) | Custom patterns, intensity. Expo's page points to Pulsar for those (https://docs.expo.dev/versions/latest/sdk/haptics/) |
| Notifications | `setNotificationCategoryAsync` (action buttons), `setBadgeCountAsync`, `subtitle`, `threadIdentifier`, `interruptionLevel` (`node_modules/expo-notifications/build/index.d.ts:17,23`) | Time-sensitive delivery may need an entitlement: not verified |
| Gradients | `backgroundImage` with CSS `linear-gradient()` and `radial-gradient()` (`node_modules/react-native/types_generated/Libraries/StyleSheet/StyleSheetTypes.d.ts:775`). Expo's own page names it as the no-dependency alternative (https://docs.expo.dev/versions/latest/sdk/linear-gradient/) | Mesh gradients |
| Shadows and shape | `boxShadow` (`:772`, already used in `components/ui/Toast.tsx:108`), `borderCurve: 'continuous'` (`:722`), `mixBlendMode`, `filter` | Which `filter` functions work on iOS: not verified |
| Accessibility switches | `AccessibilityInfo.isReduceTransparencyEnabled`, `prefersCrossFadeTransitions`, `isDarkerSystemColorsEnabled`, `isBoldTextEnabled` (`types_generated/.../AccessibilityInfo.d.ts:45-106`) | Gas reads Reduce Motion only (`components/ui/useReducedMotion.ts:19`) |
| Gestures | gesture-handler 3.3 hook API is exported (`lib/typescript/index.d.ts:52`) | With the stub on, callbacks run on the JS thread. Its behaviour with `Animated` and the native driver: not verified (the docs page returned no text) |

---

## 4. The uncommitted change: `expo-updates`

### 4.1 What is in the working tree

- `expo/package.json`: `"expo-updates": "~58.0.25"` added.
- `expo/package-lock.json`: `expo-updates`, `expo-eas-client`, `expo-structured-headers`.
- `expo/app.json`: `runtimeVersion: { policy: "appVersion" }`, `updates.url` for the EAS project.
- `expo/app.json` also gained noise: the four `blockedPermissions` are now listed twice, and
  `android.permissions` (`USE_BIOMETRIC`, `USE_FINGERPRINT`) was written in. This looks like a tool wrote the resolved
  config back into the file (consistent with `eas update:configure`; **not verified** which command ran).
- All three files were modified at 10:35 on 24 Dec.

### 4.2 What the records say

- Ledger K-30 (`ops/LEDGER.md:2111`): EAS Update is "todo", moved to 2.x by D-59, "Memo ... Owner decides after the
  memo".
- `ops/guides/TESTFLIGHT-LOOP.md:277`: "Never send a JavaScript-only update (`eas update`) to an old build."
- Program rule 5 (`ops/prompts/ULTRACODE-PROGRAM.md:427`): no new dependency or `app.json` change unless approved.
- No decision, handoff or baton line mentions it (`rg -i "expo-updates|runtimeVersion" ops/` finds only K-30).

So the change needs a recorded owner decision before it is committed. **Needs owner decision: K-30 / D-59.**

### 4.3 What it implies technically

1. **It is a native module.** Only builds made after it is committed can receive updates. Existing TestFlight builds
   cannot.
2. **`appVersion` is the risky policy for this plan.** Every build with version 2.0.0 gets runtime "2.0.0". Expo's
   page: "if you forget to bump the app version when changing the native runtime, then you'll have a runtime version
   mismatch", and an update "could rely on native code that the build it's running on does not support"
   (https://docs.expo.dev/eas-update/runtime-versions/). The V2 plan adds native modules in at least two builds, all
   numbered 2.0.0. An update that imports a Build B module would reach Build A phones.
3. **Safer choices:** the `fingerprint` policy (runtime changes whenever native inputs change), or bump the version
   with each native build (2.0.0, 2.0.1). Keep the module probe either way (§6).
4. **Channels already exist** in `expo/eas.json` (`development`, `preview`, `testflight`, `production`).
5. **What it buys:** JavaScript-only polish (most of §3) could reach the owner's phone in minutes instead of a 25 to
   60 minute build and processing cycle. For a "quality over date" stretch with many look-and-feel passes that is
   worth a lot.
6. **Not verified:** App Store rule limits on what an update may change (K-30 names rule 3.3.1(b)); launch behaviour
   and splash timing with `expo-updates` installed; behaviour in the development variant
   (`expo/app.config.ts:93-103`).

---

## 5. Candidate additions

Versions are the "recommended version" on each SDK 58 reference page on 24 Dec 2026 unless noted.

### 5.1 Plain native modules (Build A)

| Module | Version | What it unlocks for look and feel | Maturity on SDK 58 | Build | Web fallback | Risk | Verdict |
|---|---|---|---|---|---|---|---|
| `expo-glass-effect` | ~58.0.6, already linked | `GlassView` (`glassEffectStyle` regular or clear, `tintColor`, `isInteractive`), `GlassContainer` (merging shapes): real Liquid Glass on Gas's own floating surfaces | No alpha label. iOS 26+; "will fallback to regular View" elsewhere (https://docs.expo.dev/versions/latest/sdk/glass-effect/) | None expected; add as a direct dependency | Solid surface | Glass does not render at low opacity, so fades must toggle the style. `isLiquidGlassAvailable()` is true even with Reduce Transparency on: check `AccessibilityInfo` too | **Adopt** for chrome only (docked action bar, toast, room bar). Never behind a dose or crisis text |
| `expo-keep-awake` | ~58.0.4, already linked | Screen stays on in the room and on crisis pages | Stable; iOS, Android, web (limited) (https://docs.expo.dev/versions/latest/sdk/keep-awake/) | None expected | No-op | Battery; must release on blur. A test pins its absence (`tests/or-room.test.ts:186`) | **Adopt**; change the test on purpose |
| `react-native-reanimated` + `react-native-worklets` | 4.7.1 + 0.13.0, already linked | UI-thread, gesture-driven motion: swipe rows that track the finger, spring physics, layout transitions, scroll-linked headers, keyboard-linked motion | Stable; web supported | None expected | Works on web | About 1 MB more iOS bytecode and a slower first paint if gesture-handler's integration is unstubbed (B-06i). Four tests pin its absence (`tests/motion.test.ts:104`, `tests/keyboard-reveal-s138.test.ts:306`, `tests/capture-when-u32.test.ts:211`, `tests/metro-reanimated.test.ts`) | **Adopt, narrowly:** imports only inside one motion folder; measure start-up before and after. Changes program rule 6 |
| `expo-image` | ~58.0.19 | SF Symbol effects beyond expo-symbols through `sfEffect`: bounce, pulse, variable-color, scale, appear, disappear (iOS 17+); wiggle, rotate, breathe (18+); draw on and off (26+). Symbol `sf:replace` transitions. Cached images with cross-fade and blur placeholders for block images. `useImage` for custom images in toolbars and menus | Stable; iOS, Android, web (https://docs.expo.dev/versions/latest/sdk/image/) | New build | Works on web | Two symbol paths (expo-symbols and expo-image) unless one wraps the other | **Adopt**; hide both behind the kit's `Icon` |
| `react-native-keyboard-controller` | 1.18.0+ for RN 0.81+ on Fabric | Frame-accurate keyboard tracking, interactive dismiss, a keyboard toolbar, sticky footers. Replaces the hand-written reveal hook | Third party, mature. Requires Reanimated (https://kirillzyusko.github.io/react-native-keyboard-controller/docs/installation). Support for RN 0.88 specifically: not verified | New build | Not verified | Patches `StatusBar` on Android; needs a root `KeyboardProvider` | **Adopt after Reanimated**, with a spike on the capture and log sheets |
| `expo-blur` | ~58.0.7 | Blur under floating chrome on iOS 16 to 25, where glass is absent | Stable; iOS, Android, web (https://docs.expo.dev/versions/latest/sdk/blur-view/) | New build | Works on web | Does not update when rendered before dynamic content; `borderRadius` needs `overflow: hidden` | **Optional.** Only if pre-26 phones should not get a plain solid bar |
| `expo-store-review` | ~58.0.3 | The system rating prompt | Stable. `isAvailableAsync()` is false under TestFlight, so it cannot be seen before release (https://docs.expo.dev/versions/latest/sdk/storereview/) | New build | No-op | Expo: never from a button, never during something time-sensitive | **Adopt**, after a filed-case milestone, never in the OR tab |
| `react-native-pulsar` | 1.7.0 | Core Haptics presets (150+), composed and real-time patterns | Third party (Software Mansion); React Native 0.71+, New Architecture required (https://docs.swmansion.com/pulsar/sdk/react-native/). Licence not stated on the page | New build | No-op | A second haptics path; crisis pages stay silent | **Optional.** First use all five expo-haptics styles; add Pulsar only for two or three signature moments |
| `expo-quick-actions` | 6.1.0 (README table stops at Expo 57) | Home Screen press-and-hold actions with SF Symbol icons; `useQuickActionRouting()` | Not an official Expo package (https://github.com/EvanBacon/expo-quick-actions). SDK 58 support: **not verified** | New build + config plugin | No-op | iOS shows four actions at most | **Adopt if** a 58-compatible release exists; check before Build A |
| `expo-sharing` | ~58.0.25 | Share sheet for a backup or export file. Receiving shared text into Gas (a share extension) | Sharing: stable. Receiving: "currently experimental"; on iOS it "opens the main target ... not officially supported by Apple" (https://docs.expo.dev/versions/latest/sdk/sharing/) | New build; receiving adds an extension and App Group | Web Share API, https only | Received text must pass de-identification before it is kept (D-07) | **Later.** `Share.share` already covers text (`services/export.ts:23`) |
| `expo-speech` | ~58.0.4 | Read a checklist or crisis step aloud | Stable. "won't produce sound if the device is in silent mode" (https://docs.expo.dev/versions/latest/sdk/speech/) | New build | Works on web | Unreliable in an OR where phones are silenced | **Skip for 2.0** |
| `expo-audio` | ~58.0.12 | Interface sounds | Stable. The plugin adds a microphone string and background audio by default (https://docs.expo.dev/versions/latest/sdk/audio/) | New build + plugin | Works on web | Permission surface for little gain | **Skip** |
| `expo-linear-gradient` | ~58.0.4 | Gradients | Stable | New build | Works on web | None | **Skip:** core `backgroundImage` does it |
| `expo-mesh-gradient` | ~58.0.4 | Soft multi-point colour fields | iOS and Android only; no minimum iOS stated (https://docs.expo.dev/versions/latest/sdk/mesh-gradient/) | New build | None | No web, so the gate cannot see it | **Skip** |
| `@shopify/react-native-skia` | 2.14.0 | Shaders, custom drawing, animated charts | Third party; web needs CanvasKit setup (https://docs.expo.dev/versions/latest/sdk/skia/). Binary size: not verified | New build | Extra WASM setup | Large; a third drawing system | **Skip for 2.0** |

### 5.2 Modules that add an extension or Swift sources (Build B)

| Module | Version | What it unlocks | Maturity | What the build needs | Risk | Verdict |
|---|---|---|---|---|---|---|
| `expo-widgets` | ~58.0.35 | Home Screen widgets, Lock Screen accessory widgets (circular, rectangular, inline), Live Activities with Dynamic Island regions, interactive buttons (iOS 17+), timelines | No alpha label on the page; Expo Go not supported (https://docs.expo.dev/versions/latest/sdk/widgets/) | Config plugin, a widget extension target, an App Group, a second App ID and profile through EAS. Brings `@expo/ui` | Layouts run in a separate runtime: no hooks, no imports, data by props only. Data is kept in App Group UserDefaults, not a protected file (`ops/design/WIDGETS.md:6-8`). First build likely needs an interactive Apple sign-in (`WIDGETS.md` §3, not confirmed) | **Adopt** on the extras branch, as `WIDGETS.md` plans; the owner has now said yes |
| `@expo/ui` | ~58.2.1 | SwiftUI components inside `Host`: `Menu`, `ContextMenu`, `Picker`, `DatePicker`, `Gauge`, `Slider`, `BottomSheet`, `Form`, `List`, `SwipeActions`, `ProgressView` | No stability label; SDK 58 changed `Host` alignment and stack spacing (breaking) (https://docs.expo.dev/versions/latest/sdk/ui/, https://expo.dev/changelog/sdk-58-beta) | Plain module, but it arrives with `expo-widgets` | SwiftUI islands follow system styling, not Flowline tokens; largest text, OR-dim and glove mode would need checking per component | **Use for widgets only** in 2.0. In-app, prefer expo-router's native menus |
| `expo-app-intents` | ~0.5.24 | Siri, Shortcuts, Spotlight and Apple Intelligence actions. Swift intents in an `app-intents/` folder; JS receives invocations through `useAppIntents`, `getPendingInvocationsAsync`; `setEntityCatalogAsync` publishes entities for Spotlight | "currently in alpha and will frequently experience breaking changes" (https://docs.expo.dev/versions/v58.0.0/sdk/app-intents/) | `npx expo-app-intents init`, a config plugin, inline modules (`experiments.inlineModules.watchedDirectories`). Runtime needs iOS 16.4+. On-screen entity linking needs Xcode 27 and iOS 18.4+ | Swift source enters the repository. Delivery is at-least-once, so handlers must de-duplicate. Queue holds 100. Catalogs live in UserDefaults ("compact data only"). Whether an App Group is needed, and where pending invocations are stored: not stated | **Adopt for a short list** (§7 item 17). It fits the bridge Gas already has: `services/siriBridge.ts:20` is `nativeSpokenSource = null`, waiting for a source |

Xcode: SDK 58 is "built for iOS 27"; Expo's `latest` EAS image shipped Xcode 26.6 at the beta, with Xcode 27 images
"coming soon" (https://expo.dev/changelog/sdk-58-beta). Which image `expo/eas.json` resolves to today: not verified
(no `image` key is set). The prominent tab and sidebar placement need the iOS 27 SDK.

---

## 6. How a new native feature should be switched and given a fallback

### 6.1 The pattern the repository already has

Four layers, each with a working example:

1. **A build constant and a pure chooser.** `content/shell.ts:9` `NATIVE_SHELL`, `:18` `NATIVE_SHEET`;
   `nativeSheetOn(os, flag)` (`:21`) and `chooseShell({os, glove, nativeShell, classicShell})` (`:46`). Pure
   functions, so Node tests pin the truth table.
2. **A platform file split.** `components/shell/NativeShellTabs.ios.tsx` holds the native import;
   `NativeShellTabs.tsx` is an eight-line stub that returns null, so the web and Android bundles never contain
   `expo-router/native-tabs`. `components/ui/Symbol.ios.tsx` and `Symbol.tsx` do the same for expo-symbols.
3. **A run-time module probe.** `Symbol.ios.tsx:11`: `requireOptionalNativeModule("SymbolModule") != null`, with the
   Lucide icon as fallback. This is what keeps an older build alive when newer JavaScript reaches it.
4. **A tester flag, read once per launch.** `content/flags.ts:13-20` `classicShell`; `services/shell.ts`;
   `app/(tabs)/_layout.tsx:42-44` chooses once so nothing swaps under an open screen.

### 6.2 What to add

- **One registry, `content/native.ts`.** One entry per feature: build constant, minimum iOS, native module name.
  One pure function, for example `nativeOn(feature, env)`, where `env` carries `os`, `osVersion`, `hasModule`,
  `reduceMotion`, `reduceTransparency`, `increasedContrast`, `glove`, `orDim`, `onCrisisPage`. One test file pins
  every row.
- **One kit component per feature, as a file pair.** Examples: `Glass.ios.tsx` (GlassView when on, else a solid
  `t.chrome` view) and `Glass.tsx` (always solid); `PreviewLink.ios.tsx` (expo-router `Link` with trigger, preview and
  menu) and `PreviewLink.tsx` (today's `Pressable` and `router.push`); `KeepAwake.ios.ts` and a no-op `KeepAwake.ts`;
  `BarItems.ios.tsx` (`Stack.Toolbar`) and `BarItems.tsx` (today's `BarRight`). Screens import only the kit name.
- **Rules the registry enforces in one place:**
  - Crisis pages: no haptics, no symbol effects, no looping motion, no glass behind text. Keep-awake is allowed there.
  - Reduce Motion: every effect resolves to off (instant).
  - Reduce Transparency or Increased Contrast: glass and blur resolve to the solid surface.
  - OR-dim and glove mode: glass off; glove mode already keeps the JavaScript shell (`content/shell.ts:46-48`).
  - A dose, maximum or caution never sits inside a preview, menu or sheet detent that hides it (D-86).
- **A tester flag only where a side-by-side look helps** (glass surfaces, native bar items, zoom). Remove it in the
  commit that makes the behaviour the only one (`content/flags.ts:5`).
- **The web gate stays honest.** Each `.tsx` fallback is what the web export renders, so the automated matrix keeps
  checking layout, contrast and text size. Native-only looks need the simulator matrix
  (`scratch/ultracode/s5/native/end/`), which should grow a row per new feature.
- **Tests to change on purpose, not weaken:** `tests/or-room.test.ts:186-187` (keep-awake), `tests/motion.test.ts:104`,
  `tests/keyboard-reveal-s138.test.ts:306`, `tests/capture-when-u32.test.ts:211`, `tests/metro-reanimated.test.ts`
  (Reanimated). Replace each with a test of the new rule, for example "Reanimated is imported only under
  `components/motion/`".

---

## 7. What the screenshots show (native feel only)

Viewed first-hand: 15 PNGs, light and dark, iPhone SE and Pro, default and largest text.

| Finding | Where | Cause in code | Native fix |
|---|---|---|---|
| An opaque band sits behind the glass Back and right-hand buttons on every pushed screen and tab root | `scratch/ultracode/s5/native/end/pro_dark_default_library.png`, `pro_light_default_case-case-demo-lap-chole.png`, `pro_dark_default_library-drug-1.png` | `MotionStack.tsx:35` sets a header background, which disables the iOS 26 transparent header (§3.2) | Drop the background on iOS 26+, set `scrollEdgeEffects.top: 'soft'`, let content scroll under the buttons |
| The Crisis pill sits inside a second, glass capsule (a pill in a pill). On a drug page note, star and Crisis share one capsule | `pro_light_default_case-case-demo-lap-chole.png`, `pro_dark_default_library-drug-1.png` | `headerRight` is one custom React view (`components/ui/index.tsx:346`); iOS 26 wraps any custom view in glass (noted at `index.tsx:307`) | Native items through `Stack.Toolbar`: Crisis as its own `prominent` rose item with `sharesBackground: false`; star and note as plain SF Symbol items |
| Two stacked bars at the bottom: an opaque docked action band with a hairline, then the floating glass tab bar | `se_dark_default_or.png` ("Case done · log it"), `se_light_largest_log.png` ("Log a case") | Footer drawn by the kit above the native bar | A glass docked bar (`Glass`), or the tab bar's bottom accessory on tab roots, or a bottom `Stack.Toolbar` on pushed pages. Surface budgets apply (D-61) |
| At the largest text on iPhone SE the header, the docked button and the tab bar take about 40% of the screen height (about 520 of 1334 px, read off the PNG) | `se_light_largest_log.png` | Fixed chrome at both edges | `minimizeBehavior="onScrollDown"` on list tabs (not OR, not crisis), with the accessory's inline placement |
| The capture sheet is native, but its Cancel and Crisis row is a drawn white band under the grabber | `pro_light_default_capture.png` | Row drawn in `features/capture/CaptureSheet.tsx` | A header inside the sheet with native toolbar items |
| Content shows through the glass tab bar on long pages, including a crisis page | `pro_light_default_or-crisis-mh.png` | System behaviour | Acceptable; confirm the last step is reachable above the bar (already handled by S-625, `index.tsx:466`) |
| The web export draws the JavaScript bar and header | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/log__promax__dark.png` | By design | None; confirms the fallback path works |

---

## 8. Recommendations, ranked

1. **Decide the `expo-updates` change before anything else.** Keep it only with a recorded decision, the
   `fingerprint` runtime policy (or a version bump per native build), and the duplicated permissions removed from
   `app.json`. Otherwise revert the three files. Needs owner decision: K-30 / D-59.
2. **Remove the opaque header band on iOS 26+.** JavaScript only. Highest visible gain per line changed.
3. **Move header buttons to native items** (`Stack.Toolbar`), Crisis as its own prominent rose button. JavaScript
   only on iOS. D-74 is untouched (Today and OR keep the chip and no header Crisis).
4. **Write `content/native.ts` and the kit file pairs first,** so every later item lands behind one switch with a
   web fallback and a test.
5. **Turn on keep-awake** on in-room and crisis pages. Already in the binary.
6. **Make sheets native:** routes presented as `formSheet` with detents for the log sheet, case editor, info sheets
   and the first-run sheet. Each covers itself when locked.
7. **Add press-and-hold previews and context menus** on case cards and Library rows through a `PreviewLink` kit
   component. Never the only way to an action (the rule `SwipeRow.tsx:10-12` already states for swipes).
8. **Use the symbol and haptic vocabulary already installed:** bounce on a tick or favourite, variable colour while
   saving; soft, rigid and medium impacts. Off on crisis pages and under Reduce Motion.
9. **Build A, one TestFlight build:** declare `expo-glass-effect`, `expo-keep-awake`, Reanimated and worklets as
   direct dependencies; add `expo-image`, `react-native-keyboard-controller`, `expo-store-review`, and optionally
   `expo-blur`, `react-native-pulsar`, `expo-quick-actions`.
10. **Adopt Reanimated narrowly,** in one motion folder, with B-06i's numbers re-measured before and after. Use it
    for finger-tracking swipe rows, spring presses, checklist progress and section folds.
11. **Glass on Gas's own floating chrome** (docked action bar, toast, room bar) through `Glass`, solid under Reduce
    Transparency, Increased Contrast, OR-dim and glove mode.
12. **Replace the keyboard hook** with `react-native-keyboard-controller` on capture, log and edit forms, after a
    spike.
13. **Let the tab bar minimize on scroll** on Library and Log; keep `never` on OR.
14. **Native header search on Library** (`headerSearchBarOptions`, integrated placement on iOS 26+). Check the
    surface budget (D-61).
15. **Spike the zoom transition** from a case card to its case page behind a flag; ship only if the delay and the
    header advice in Expo's page do not bite.
16. **Build B, the extension build:** `expo-widgets` (with `@expo/ui`) for the next-case widget and the case Live
    Activity, following `ops/design/WIDGETS.md` with its two corrections.
17. **App Intents, a short list, in Build B:** "Log a case in Gas" (free text into the existing Siri inbox, D-39),
    "Open Crisis in Gas", "Open [entry] in Gas" from a published catalogue, "How many cases are ready to file". No
    spoken dose (D-14 in `ops/design/SIRI.md`).
18. **Ask for a rating** with `expo-store-review` after a filing milestone.
19. **Home Screen quick actions** (Start a case, Crisis, Log a case, Search) if `expo-quick-actions` supports SDK 58.
20. **Do not add** `expo-linear-gradient`, `expo-mesh-gradient`, Skia, `expo-audio` or `expo-speech` for 2.0. Use
    core `backgroundImage`, `boxShadow` and `react-native-svg`.

---

## 9. Not verified

- That the TestFlight (EAS) binary contains the same pods as the local `Podfile.lock`.
- Which command produced the uncommitted `app.json` changes.
- App Store rule limits on over-the-air updates; `expo-updates` launch timing.
- Which Xcode version the EAS build image uses today.
- `react-native-keyboard-controller` on React Native 0.88 specifically, and on the web.
- `expo-quick-actions` on SDK 58.
- Skia's binary and web size (the library's own docs page returned 404 twice).
- gesture-handler 3 behaviour without Reanimated (docs page returned no text).
- Whether `expo-app-intents` needs an App Group and where it stores pending invocations.
- Which CSS `filter` functions React Native 0.88 draws on iOS.
- Whether `Stack.Toolbar` and `Link.Preview` are harmless in a web export when imported from a shared file.
- Minimum iOS for expo-symbols effects (the page does not say; SF Symbol effects are iOS 17 from memory).
