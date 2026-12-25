# Research: premium look, motion and native feel on React Native 0.88 / Expo SDK 58 / expo-router 58

Read-only research, 24 Dec 2026. Nothing in the repository was changed, built or run.

Where this file is: the task asked for
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/research-rn-expo-implementation.md`, but plan mode allows
edits to this plan file only, so the full report is here. The coordinator can copy it. (An empty `reports/` folder was
created in the scratchpad before I applied that rule; nothing was written into it.)

Paths are relative to `/Users/viren/Developer/Gas-TestFlight/` unless absolute.

Note on sources: several docs.expo.dev pages carry text addressed to coding agents (to run
`npx @expo/agent-cli docs:sync` and to send feedback to Expo). I did not act on it; it is page content, not a request
from the owner.

---

## 0. One-screen summary

1. The stack is current and consistent: `expo` 58.1.4, `react-native` 0.88.2, `react` 19.3.0, `expo-router` 58.0.35,
   `react-native-screens` 4.31.0, `react-native-gesture-handler` 3.3.0 (`expo/package.json`, `expo/node_modules`).
   SDK 59 is on npm's `next` tag (59.0.7); do not move to it inside this program.
2. Reanimated 4.7.1 and Worklets 0.13.0 are already compiled into the iOS binary (`expo/ios/Podfile.lock:2136`,
   `:2335`, a local prebuild) and the Worklets Babel plugin already runs on every file
   (`expo/node_modules/babel-preset-expo/build/configs/expo.js:104-110`). Only the JavaScript is kept out, by the Metro
   shim (`expo/metro.config.js:12-21`). The cost of adopting Reanimated is therefore about 1 MB of iOS bytecode and a
   measured web start-up cost (B-06i), not a new native module.
3. The biggest motion gains need the UI thread: gesture-following rows and sheets, layout transitions, animated SVG
   rings. React Native's Animated cannot drive layout props natively on 0.88 (the shared animation backend is off:
   `expo/node_modules/react-native/src/private/featureflags/ReactNativeFeatureFlags.js:538`); it becomes the default
   in 0.89 (SDK 59).
4. Much of the "native feel" is already in the installed router and unused: `Stack.Toolbar`, `Link.Preview` and
   `Link.Menu`, `Link.AppleZoom`, sheet detents, `scrollEdgeEffects`, `headerUserInterfaceStyle`,
   `NativeTabs.BottomAccessory.usePlacement`, `expo-glass-effect` (already linked), `expo-keep-awake` (already linked).
5. New native modules worth one TestFlight build: `expo-image`, `expo-widgets` with `@expo/ui`, `expo-store-review`,
   `expo-quick-actions`, `react-native-keyboard-controller` (only with Reanimated). JS-only, no build:
   `@shopify/flash-list` 2.x, React Compiler.
6. Do not add Skia: on the web it loads a 2.9 MB (gzipped) CanvasKit file, and the web export is the gate.
7. The EAS Update change now uncommitted in `expo/app.json` uses `runtimeVersion: { policy: "appVersion" }`. With
   several TestFlight builds of 2.0.0 that differ in native modules, that policy can send an update to a binary that
   lacks a module. Use `fingerprint`.
8. Every recommendation below names its web fallback, because Playwright on the web export stays the automated gate.

---

## 1. What is installed (verified in `expo/node_modules` on 24 Dec 2026)

| Package | Installed | SDK 58 pin (`expo/bundledNativeModules.json`) | Newest on npm | Note |
|---|---|---|---|---|
| expo | 58.1.4 | - | 58.1.5 (`latest`), 59.0.7 (`next`) | `package.json` asks `~58.1.2` |
| react-native | 0.88.2 | - | 0.89 released 9 Dec 2026 | https://reactnative.dev/blog |
| expo-router | 58.0.35 | - | - | native tabs at `expo-router/native-tabs` (stable path from SDK 58) |
| react-native-screens | 4.31.0 | ~4.31.0 | 4.31.0 | |
| react-native-gesture-handler | 3.3.0 | ~3.3.0 | 3.5.2 | hook API |
| react-native-reanimated | 4.7.1 (override) | 4.7.1 | 4.9.0 (needs RN 0.87-0.89 and Worklets 0.15.x) | 4.7.2 exists (17 Nov 2026) |
| react-native-worklets | 0.13.0 (override) | 0.13.3 | 0.15.0 | override is 3 patches behind the SDK pin |
| expo-glass-effect | 58.0.6 (through expo-router) | ~58.0.6 | - | linked: `Podfile.lock:141` |
| expo-keep-awake | 58.0.4 (through expo) | ~58.0.4 | - | linked: `Podfile.lock:145`; `tests/or-room.test.ts:186` forbids use (D-97) |
| expo-symbols | 58.0.5 | ~58.0.5 | - | used in `components/ui/Symbol.ios.tsx` |
| expo-haptics | 58.0.8 | ~58.0.8 | - | |
| react-native-svg | 15.16.0 | 15.16.0 | - | |
| expo-updates | 58.0.25 (uncommitted add) | ~58.0.24 | - | no `EXUpdates` pod in the local `Podfile.lock`: needs a new binary |
| babel-plugin-react-compiler | 1.0.0 (transitive) | - | 1.0.0 | compiler is off: no `reactCompiler` in `app.json` |
| Not installed | expo-image, expo-blur, @expo/ui, expo-widgets, @shopify/flash-list, @shopify/react-native-skia, react-native-keyboard-controller, expo-store-review, expo-quick-actions, expo-app-intents | 58.0.19, 58.0.7, 58.2.0, 58.0.34, 2.3.2, 2.14.0, 1.22.7, 58.0.3, none, 0.5.23 | | |

Sources: npm registry (`https://registry.npmjs.org/<package>`), read 24 Dec 2026; Reanimated compatibility table
https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/ (4.7.x: RN 0.86-0.88, Worklets 0.13.x;
"Reanimated 4 works only with the React Native New Architecture"); SDK 58 changelog https://expo.dev/changelog/sdk-58.

What the app does today (code read):
- Motion: 8 files use `Animated`, all `Animated.timing`, no spring (`components/ui/Appear.tsx:37,60`,
  `components/ui/PressableScale.tsx:43`, `components/flow/SectionMotion.tsx:24,56,81`, `components/ui/Toast.tsx:67`,
  `components/flow/SwipeRow.tsx:36`). Tokens: `constants/theme.ts:110` (`pressMs 90, settleMs 160, expandMs 200,
  fillMs 240, staggerMs 60`).
- The swipe row is driven from JavaScript: `PanResponder` plus `x.setValue` on every move and
  `useNativeDriver: false` (`components/flow/SwipeRow.tsx:39,48-49`).
- Tabs: `NativeTabs` with `minimizeBehavior="never"` and a `BottomAccessory` (`components/shell/NativeShellTabs.ios.tsx:84-105`).
- Headers: native stack, bar hidden by default, plain colours (`components/ui/MotionStack.tsx:44-55`). No toolbar,
  large title, search bar, blur or scroll-edge option is used anywhere (ripgrep over `expo/**/*.tsx`: 0 hits).
- Sheets: one native form sheet, `/capture`, fixed at full height (`app/_layout.tsx:55-62`).
- Lists: no `FlatList` anywhere; long lists are paged inside a `ScrollView` (`features/Discovery.tsx:309`,
  `features/log/OlderHistory.tsx:41`).
- Charts: static `react-native-svg` (`features/today/TodayCharts.tsx:3,36-45,81`, `features/log/YearInGas.tsx:8`).
- Images: React Native `Image` (`features/BlockImages.tsx:251,286,293`).
- Keyboard: `KeyboardAvoidingView` (`components/ui/index.tsx:447`, `features/V1Scroll.tsx:18`) plus a 221-line reveal
  hook for the native sheet (`features/useKeyboardReveal.ts`).
- Haptics: five kinds, one impact style (Light) (`services/haptics.ts:17-28`, `utils/hapticRules.ts:66-72`).
- Contrast: Gas's own setting only (`components/ui/theme.tsx:22,35`); the phone's Increase Contrast is not read.
- Large Content Viewer: on `Button` only (`components/ui/Button.tsx:157-160`).
- Maestro: 7 flows (`.maestro/1-launch-today.yaml` ... `7-log-typed-case.yaml`).

---

## 2. The decision that shapes the rest: the motion engine

Three ways to go. Recommended: B.

| | A. Stay on RN Animated only | B. Reanimated 4.7 for a named list of surfaces (recommended) | C. Move to SDK 59 / RN 0.89 for the shared animation backend |
|---|---|---|---|
| Gesture-following motion on the UI thread | No. `PanResponder` and `setValue` run in JS | Yes: Gesture Handler 3 hooks with worklet callbacks | Not by itself; gestures still need worklets |
| Layout props (height, width) off the JS thread | No on 0.88 (allowlist is transform, opacity, colours, radius, shadow: `Libraries/Animated/NativeAnimatedAllowlist.js:21-62`) | Yes | Yes with `useNativeDriver: true` (https://reactnative.dev/blog/2026/12/09/react-native-0.89) |
| Animated SVG stroke | JS thread only | `useAnimatedProps` on the UI thread | JS thread only (not verified) |
| New native code | none | none: already linked | a whole SDK upgrade |
| Cost | none | about +1.07 MB iOS bytecode and +0.72 MB web JS (B-06i measured 9,725,981 vs 8,651,694 bytes, web 6,104,245 vs 5,384,634; `ops/LEDGER.md:1144`); web Today first content 1,473 to 1,561 ms at 4x throttle | weeks of risk at the end of a program |
| Program rule | holds | needs the rule lifted (the ledger row B-06i and the program's "Animated only" rule; D-97 is the native-module decision) | - |

Why B: the owner has asked for gesture-driven animation, and the native half is already paid for. The JavaScript cost
is known and can be re-measured with the existing harness. Keep `Animated` for what it already does well (fades,
press states); use Reanimated where the finger or the layout moves.

---

## 3. Recommendations

Each has: what, why, how in Gas (API names), web fallback, source, confidence.

### R1. Adopt Reanimated 4.7 for a short named list, and measure
- What: lift the "Animated only" rule for: swipe rows, sheet and card drags, checklist fold and list insert/remove,
  ring and bar fills, the room bar. Everything else stays on `Animated`.
- How:
  - `npx expo install react-native-reanimated react-native-worklets` so they are direct dependencies; set the
    overrides to the SDK pins (reanimated 4.7.1 or 4.7.2, worklets **0.13.3**; today 0.13.0).
  - No Babel change: `babel-preset-expo` already adds `react-native-worklets/plugin` when the package resolves
    (`node_modules/babel-preset-expo/build/configs/expo.js:104-110`).
  - Remove the Metro shim for gesture-handler (`metro.config.js:12-21`) in the same commit, or gestures will keep
    running on the JS thread (see R3). Update `tests/metro-reanimated.test.ts`.
  - Before and after, with the B-06i method: iOS bytecode bytes, web JS bytes, Today first content (5 alternating
    runs), heap; then cold start on a phone.
  - Do not go to 4.8 or 4.9 on SDK 58: they need Worklets 0.14.x / 0.15.x, which SDK 58 does not pin.
- Web: Reanimated runs on react-native-web; CSS transitions and layout transitions are listed as supported on Web.
- Sources: https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/ ,
  https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/
- Confidence: high on compatibility; medium on start-up cost on a phone (not measured on a device).
- Needs owner decision: the program rule behind B-06i (and D-97's list, already answered "yes" in the planning chat;
  record it as a new decision).

### R2. Spring and timing tokens, with Reduce Motion built in
- What: add named springs beside the millisecond tokens at `constants/theme.ts:110`.
- How (Reanimated): `withSpring(to, { stiffness, damping, mass })` or the duration form
  `withSpring(to, { duration, dampingRatio })`. v4 defaults: `stiffness 900, damping 120, mass 4`;
  `duration 550, dampingRatio 1` ("Actual duration is 1.5 times the value of perceptual duration"). Suggested tokens:
  `settle = { duration: 240, dampingRatio: 1 }` (no overshoot, for clinical rows),
  `lift = { duration: 320, dampingRatio: 0.85 }` (cards, sheets), `press = withTiming(…, { duration: 90 })`.
  Every Reanimated animation defaults to `reduceMotion: ReduceMotion.System`: with Reduce Motion on it "return[s] the
  `toValue` immediately", which is exactly Gas's rule. Keep `useReducedMotion()` from `components/ui/useReducedMotion.ts`
  for conditional structure (Reanimated's own hook only reads the setting at app start).
- How (Animated, where it stays): `Animated.spring(v, { stiffness, damping, mass, overshootClamping: true,
  useNativeDriver: true })`; only one parameter group may be used.
- Web: same code.
- Sources: https://docs.swmansion.com/react-native-reanimated/docs/animations/withSpring/ ,
  https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/ , https://reactnative.dev/docs/animated
- Confidence: high.
- Rule to keep: `ops/design/MOTION-HAPTICS.md` §2 caps non-navigation motion at 200 ms (240 ms for the rail). A spring
  with perceptual duration 240 ms settles at about 360 ms: either keep springs at `duration <= 160` or change the
  written cap. Needs owner decision if the cap moves.

### R3. Swipe rows and drags on Gesture Handler 3 hooks
- What: replace `PanResponder` in `components/flow/SwipeRow.tsx` so the row follows the finger on the UI thread, with
  a spring back and a threshold tick.
- How: `const pan = usePanGesture({ activeOffsetX: [-12, 12], failOffsetY: [-8, 8], onUpdate: e => { x.value = … },
  onDeactivate: e => { … } })` inside `<GestureDetector gesture={pan}>`; animate with `useAnimatedStyle` and
  `withSpring`. Names changed in v3: `onStart` is `onActivate`, `onEnd` is `onDeactivate`, `onChange` is gone (read
  `change*` in `onUpdate`), `success` became `event.canceled`. Inline callbacks are made worklets automatically;
  a callback wrapped in `useCallback` needs a `'worklet';` line. To call the row's action use `scheduleOnRN`
  (Worklets; not verified from a primary page this session) or set `runOnJS: true` on the gesture. Or use the
  library's `ReanimatedSwipeable`, rewritten on the hook API in v3.
  `GestureDetector` is now a host view: around SVG use `InterceptingGestureDetector` with `VirtualGestureDetector`.
- Web: Gesture Handler has a web implementation; `scripts/swipe-check.js` should keep passing. Keep the tap twins
  (B-10).
- Sources: https://docs.swmansion.com/react-native-gesture-handler/docs/guides/upgrading-to-3/ ,
  https://docs.swmansion.com/react-native-gesture-handler/docs/fundamentals/reanimated-interactions
- Confidence: medium (v3 is new; 3.3.0 installed, 3.5.2 current; the docs site would not load its installation page).

### R4. Layout change animation: Reanimated layout transitions, not LayoutAnimation
- What: a folding checklist section, a row leaving after Delete, a chip appearing should move their neighbours
  smoothly instead of jumping.
- How: `<Animated.View layout={LinearTransition.duration(200)}>` on siblings; `entering={FadeIn.duration(160)}` and
  `exiting={FadeOut.duration(120)}` on the item; or CSS transitions on one view:
  `style={{ height, transitionProperty: 'height', transitionDuration: 200 }}` (both props on the same component;
  `'all'` is discouraged). With Reduce Motion, entering and layout animations "instantly reach their endpoints".
- Why not `LayoutAnimation.configureNext`: it applies to whatever lays out next anywhere in the app, so one call can
  animate an unrelated screen; fine for a throwaway, wrong for a shared kit.
- Web: layout transitions and CSS transitions are marked supported on Web.
- Sources: https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/layout-transitions/ ,
  https://docs.swmansion.com/react-native-reanimated/docs/css-transitions/transition-property/ ,
  https://reactnative.dev/docs/layoutanimation
- Confidence: high.
- Not on crisis pages (pinned strings, nothing may shift under a finger).

### R5. Native tabs: finish the iOS 26/27 details
- How:
  - Colours that follow Liquid Glass: the docs recommend `DynamicColorIOS` or `PlatformColor` for `tintColor` and
    `labelStyle.color`, because the bar changes with the content behind it and there is no callback. Today plain
    palette strings are passed (`NativeShellTabs.ios.tsx:85-87`). Use
    `DynamicColorIOS({ light, dark, highContrastLight, highContrastDark })` with the Flowline values.
  - `backgroundColor`, `blurEffect`, `shadowColor`, `disableTransparentOnScrollEdge` affect iOS 18 and earlier only;
    on iOS 26+ make the content behind the bar the right colour (this is what `useOrChrome` must do for OR-dim).
  - `NativeTabs.BottomAccessory.usePlacement()` returns `'regular' | 'inline'`; two copies render at once, so keep
    state outside (already done: values are computed above and passed in, `:90-104`).
  - Keep `minimizeBehavior="never"`: it is navigator-wide, and a minimised bar would hide the OR tab.
  - All tabs render eagerly: defer heavy work with `useIsFocused`; try `activityEnabled` (hidden tabs wrapped in
    React `Activity`).
  - Limits: no nested native tabs, tab bar height cannot be measured, `FlatList` scroll-to-top and minimise are not
    supported, adding or removing tabs remounts the navigator.
- Web: "a basic iPad-style fallback"; Gas already keeps JS tabs for web (`NativeShellTabs.tsx`).
- Source: https://docs.expo.dev/router/advanced/native-tabs/
- Confidence: high.

### R6. Native header toolbars, menus, search and scroll-edge effects
- What: replace hand-drawn header buttons with system bar items, which get Liquid Glass, grouping and Large Content
  Viewer for free.
- How (installed types: `expo-router/build/layouts/stack-utils/toolbar/*`):
  - `<Stack.Toolbar placement="right">` with `<Stack.Toolbar.Button icon="star" onPress accessibilityLabel
    variant="plain|done|prominent" tintColor selected hidesSharedBackground separateBackground />`,
    `<Stack.Toolbar.Menu icon="ellipsis.circle">` with `<Stack.Toolbar.MenuAction icon destructive isOn onPress>`,
    `<Stack.Toolbar.Spacer />`, `<Stack.Toolbar.Badge>`. `placement="bottom"` (the default) gives a bottom toolbar and
    is page-level only: a good home for the case page's stage actions.
  - Library: `headerSearchBarOptions` / `Stack.SearchBar` for a native search field; large title with
    `headerLargeTitle: true`, which collapses only if the `ScrollView` is the screen's first child with
    `contentInsetAdjustmentBehavior="automatic"` (else wrap in a `View collapsable={false}`).
  - `scrollEdgeEffects: { top: 'soft' }` (iOS 26+) instead of a hairline; do not combine with `headerBlurEffect`.
  - `headerUserInterfaceStyle: 'dark'` (SDK 58+) on OR-dim screens so the bar is dark even when the app is light.
  - Liquid Glass headers on iOS 26+ cannot be turned off per screen.
- Web: "not rendered. The toolbar is native only." Keep today's JS header buttons in a `.web.tsx` twin or behind
  `Platform.OS`; the gate keeps testing those.
- Sources: https://docs.expo.dev/router/advanced/stack-toolbar/ , https://docs.expo.dev/router/advanced/stack/
- Confidence: medium (composition API is labelled alpha; `unstable_headerRightItems` may change in a minor).
- D-74: no Crisis item in the Today and OR bars. D-75: case tools stay one tap away; a toolbar menu must not be the
  only path to a tool.

### R7. Context menus and peeks on rows
- What: press and hold a Library row to peek the page; press and hold a case card for Edit, Log, Duplicate, Delete.
- How: `<Link href={…} asChild><Link.Trigger><Pressable …/></Link.Trigger><Link.Preview style={{ width, height }} />
  <Link.Menu><Link.MenuAction icon="square.and.pencil" onPress>Edit</Link.MenuAction><Link.MenuAction destructive
  icon="trash" onPress>Delete</Link.MenuAction></Link.Menu></Link>`. `useIsPreview()` lets a page render a lighter
  preview. Put the corner radius on the direct child of `Link.Trigger`.
- Limits: iOS only (SDK 54+); push only, not `replace`; a `Link` with a preview or menu but no `Link.Trigger` throws;
  choppy inside JS tabs.
- Rules: every menu action also has a tap path (B-10); a case-page preview must render the lock cover when Gas is
  locked (use `useIsPreview()` with `useLock()`); no preview on crisis rows (a held press must not delay a crisis tap).
- Web: wrap in one kit component (`PeekLink`) that renders a plain `Link` on web; the docs call the feature iOS-only
  and do not say what other platforms render (not verified).
- Source: https://docs.expo.dev/router/reference/link-preview/
- Confidence: medium.

### R8. Zoom transition for a few header-less destinations
- What: the iOS 18 zoom (the source grows into the screen and follows the finger back).
- How: `<Link href asChild><Link.AppleZoom><Pressable>…</Pressable></Link.AppleZoom></Link>` and, on the destination,
  `<Link.AppleZoomTarget>…</Link.AppleZoomTarget>`; `usePreventZoomTransitionDismissal({ unstable_dismissalBoundsRect })`
  to stop the swipe-down from fighting a scroll view.
- Limits, from the page: alpha; iOS 18+; Stack only; "Avoid zoom transitions between screens that have a header";
  open and dismiss "can take about 1 second" with rapid gestures; one child only.
- Where in Gas: nerve-block image to a full-screen image viewer (`features/BlockImages.tsx`), Year in Gas card to its
  page. Not for case cards while the case page keeps a native bar, and not for anything in the OR tab.
- Web and iOS 17: renders with the normal push, no zoom.
- Not recommended instead: Reanimated shared element transitions. They are on by default only from 4.8 (flag
  `ENABLE_SHARED_ELEMENT_TRANSITIONS` in 4.2 to 4.7), 4.8 needs Worklets 0.14.x, and Web is "no".
- Sources: https://docs.expo.dev/router/advanced/zoom-transition/ ,
  https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/
- Confidence: low to medium. Build it last and behind a flag.

### R9. Sheets with detents
- What: half-height native sheets for short tasks, over a still-readable page.
- How (installed types `react-navigation/native-stack/types.d.ts:642-760`):
  `presentation: 'formSheet'`, `sheetAllowedDetents: [0.45, 1]` (ascending; `'fitToContents'` also exists),
  `sheetInitialDetentIndex: 0`, `sheetGrabberVisible: true`, `sheetCornerRadius`,
  `sheetExpandsWhenScrolledToEdge: true`, `sheetLargestUndimmedDetentIndex: 0` (the page behind stays lit and usable
  at the small detent), event `sheetDetentChange`.
- Corner cases: `flex: 1` is not supported with `fitToContents` (give the content a size); with numeric detents
  `flex: 1` works on iOS from SDK 55; iOS may resize the sheet for the keyboard and then dims the background even at
  an "undimmed" detent; a native sheet sits above `AppLockCover`, so each sheet route needs the existing guard
  (`app/_layout.tsx:52-54`); a `ScrollView` in a sheet does not reveal a focused field by itself
  (`features/useKeyboardReveal.ts:25-28`).
- Where: the log confirmation (two taps), a calculator or tool over the case page (`sheetLargestUndimmedDetentIndex`
  keeps the checklist readable: fits D-75), filters in Library. `/capture` stays at `[1]` because of the keyboard.
- Web: a modal is a separate route with manual dismissal; keep the drawn sheet there.
- Sources: https://docs.expo.dev/router/advanced/modals/ ; installed type comments.
- Confidence: medium-high. A web search found no confirmed iOS 26 form-sheet keyboard bug list for
  react-native-screens (not verified either way): test at the largest text size with the keyboard up.

### R10. Liquid Glass on a few floating elements, solid everywhere else
- What: glass for things that float over content: the toast, a floating primary action, the room bar. Not cards,
  not rows, not anything on a crisis page.
- How: `expo-glass-effect` is already linked (make it a direct dependency).
  `<GlassView glassEffectStyle="regular" isInteractive tintColor={…} colorScheme="auto">`,
  `<GlassContainer spacing={8}>` to let neighbours merge, style change with
  `glassEffectStyle={{ style: 'regular', animate: true, animationDuration: 0.2 }}`.
  Guard: `isLiquidGlassAvailable() && isGlassEffectAPIAvailable()`, and
  `AccessibilityInfo.isReduceTransparencyEnabled()` plus the `reduceTransparencyChanged` event; with Increased
  Contrast, OR-dim or glove mode use the solid surface.
- Pitfall that hits Gas directly: the docs say not to put opacity below 1 on a `GlassView` or its parents ("at very
  low opacity, the glass does not render"). `Appear` fades opacity 0 to 1 (`components/ui/Appear.tsx:31-44`) and
  `PressableScale` presses to 0.75 (`components/ui/PressableScale.tsx:17,50-53`). A glass control must use
  `isInteractive` for its press state and the `animate` option for its entrance, not those two wrappers.
- Web and iOS below 26: `GlassView` "falls back to a regular `View`": give it the Flowline surface colour and hairline.
  Optional: `expo-blur` (`<BlurView tint="systemChromeMaterial" intensity={…}>`, Web supported) for iOS 18 material.
- Sources: https://docs.expo.dev/versions/latest/sdk/glass-effect/ , https://docs.expo.dev/versions/latest/sdk/blur-view/
- Confidence: medium (text contrast on glass over busy content needs a phone check).
- D-61: a glass surface counts against the surface budget; D-60: the tint stays teal for action, never purple or red.

### R11. SF Symbol effects, once, on meaningful changes
- How:
  - `expo-symbols` (installed): `<SymbolView animationSpec={{ effect: { type: 'bounce', wholeSymbol: true,
    direction: 'up' }, repeating: false }} />`. Only `bounce | pulse | scale` exist in this package (installed types
    `expo-symbols/build/SymbolModule.types.d.ts`, and the docs page).
  - Richer effects need `expo-image` (R16): `source="sf:checkmark.circle.fill"` with `sfEffect` (`bounce`, `pulse`,
    `variable-color`, `scale`, `appear`, `disappear`; iOS 18+: `wiggle`, `rotate`, `breathe`; iOS 26+: `draw/on`,
    `draw/off`) and symbol-to-symbol transitions (`sf:replace`, `sf:down-up`).
  - Also raise quality at rest: `type="hierarchical"` and a weight matched to the text weight, in
    `components/ui/Symbol.ios.tsx:17-24` (today `monochrome`, `regular`).
- Where: the star turning on (replace), a checklist tick (one bounce), Filed (draw on, iOS 26+). `repeating: false`
  always (nothing loops). None on crisis pages. With Reduce Motion pass no `animationSpec`.
- Web: the Lucide fallback stays static; the state change itself is the signal.
- Sources: https://docs.expo.dev/versions/latest/sdk/symbols/ , https://docs.expo.dev/versions/latest/sdk/image/
- Confidence: high for expo-symbols; medium for `sfEffect` (new in SDK 58 docs, not run here).

### R12. A wider, still strict haptic vocabulary
- How: `expo-haptics` already offers `ImpactFeedbackStyle.{Light, Medium, Heavy, Rigid, Soft}`, `selectionAsync()`,
  `notificationAsync(Success|Warning|Error)`. Extend `utils/hapticRules.ts` (`HapticKind`, `HAPTIC_CALL`) with
  `rigid` (a swipe crossing its threshold, a sheet reaching a detent) and `soft` (a card settling), and use
  `selection` for slider steps and segmented changes. Keep success for changes to the case log only.
- Know when nothing fires: Low Power Mode, Taptic Engine off, camera active, dictation active. So a haptic is never
  the only signal (already principle 4 of `ops/design/MOTION-HAPTICS.md`).
- Optional signature pattern: `react-native-pulsar` 1.7.0 (Software Mansion, MIT): `Presets.*`, `usePatternComposer`,
  `useRealtimeComposer`, callable from worklets; install `npx expo install react-native-pulsar react-native-worklets`.
  One custom pattern for "filed and read back" would be distinctive. New native module; young; evaluate on a phone
  before committing.
- Web: `services/haptics.ts:17` already returns on web.
- Sources: https://docs.expo.dev/versions/latest/sdk/haptics/ , https://github.com/software-mansion/pulsar
- Confidence: high (expo-haptics), low to medium (Pulsar).
- Rule kept: no haptics on crisis pages.

### R13. Animated rings and bars: SVG plus Reanimated, no Skia
- How: `const AnimatedCircle = Animated.createAnimatedComponent(Circle)`; `useAnimatedProps(() => ({
  strokeDashoffset: circumference * (1 - progress.value) }))`; drive `progress` with `withTiming(…, { duration: 240 })`
  once, on first show or on change. Bars: animate `transform: [{ scaleY }]` with `transformOrigin: 'bottom'`, as
  `RailFill` already does (`components/flow/SectionMotion.tsx:44-66`). Numbers that count: `fontVariant:
  ['tabular-nums']` so digits do not jitter.
- Why not Skia: `@shopify/react-native-skia` 2.14.0 peers on Reanimated >= 4 and, on the web, loads CanvasKit
  ("2.9MB when gzipped", loaded asynchronously, needs `setup-skia-web` and `WithSkiaWeb`). The web export is the gate
  and first content is already slower than on SDK 55 (B-06j). Gas's charts are a ring, a few bars and a year grid:
  SVG is enough.
- Native-only alternative for one hero chart: `@expo/ui/swift-ui` `Chart` and `Gauge` (R25).
- Web: react-native-svg and Reanimated both run on web.
- Sources: https://shopify.github.io/react-native-skia/docs/getting-started/web (via search result),
  https://docs.expo.dev/versions/latest/sdk/skia/ , npm registry (peer list).
- Confidence: high on "no Skia"; medium on `useAnimatedProps` with react-native-svg 15.16 on Fabric (not run here).

### R14. Keyboard: move to react-native-keyboard-controller only together with R1
- What: one scroll view that keeps the caret visible, a sticky footer that rides the keyboard, interactive dismissal.
- How: `<KeyboardProvider>` at the root (`preload={false}` avoids a launch flicker);
  `<KeyboardAwareScrollView bottomOffset={12} mode="insets">` (insets mode extends `contentInset`, so the layout does
  not reflow during the animation; method `assureFocusedInputVisible()` after a validation line appears);
  `<KeyboardStickyView>` for the pinned Save footer; `<KeyboardToolbar>` for next/previous field.
- Cost: needs Reanimated ("This library requires `react-native-reanimated`"); new native module; SDK 58 pins 1.22.7
  (newest 1.25.1).
- Could retire: `features/useKeyboardReveal.ts` (221 lines) and the `KeyboardAvoidingView` in
  `components/ui/index.tsx:447-521`, after the S-138 tests pass on the new path inside the native sheet.
- Web: the 1.22.7 package has no `.web` files (unpkg listing) and the docs say nothing about web: keep the current
  web branch behind a platform fork. Not verified how the package behaves when imported on web.
- Sources: https://kirillzyusko.github.io/react-native-keyboard-controller/docs/installation ,
  https://kirillzyusko.github.io/react-native-keyboard-controller/docs/api/components/keyboard-aware-scroll-view
- Confidence: medium. If R1 is refused, stay on `KeyboardAvoidingView`.

### R15. Virtualised lists for Library and Log history
- What: 664 references and a growing history are paged by hand inside `ScrollView`s. A recycling list gives
  continuous scroll, sticky section headers and stable memory.
- How: `@shopify/flash-list` 2.3.2 (the SDK 58 pin). v2 needs no size estimates (`estimatedItemSize` is deprecated),
  is built for the New Architecture, and the package has no native files (unpkg listing: `dist`, `src` only), so it
  needs no new build and can ship in an update. Props: `data`, `renderItem`, `keyExtractor`, `getItemType` (header
  vs row), `stickyHeaderIndices`, `maintainVisibleContentPosition` (on by default), `onStartReached`. In recycled
  rows use `useRecyclingState` instead of `useState`, and `useMappingHelper().getMappingKey` for inner `.map` keys.
  The list must be the screen's scroller (first child) for large titles and scroll-edge effects.
- Alternative: `@legendapp/list` 3.10.0, also pure TypeScript ("no native dependencies"), separate
  `@legendapp/list/react` entry for the web.
- Caveat: the native tabs page says `FlatList` scroll-to-top and minimise-on-scroll are not supported and edge
  detection can fail; whether that holds for FlashList is not verified.
- Web: JS only, so it should run on react-native-web; the v2 pages do not state web support (not verified). Run the
  axe and Dynamic Type scripts against it before switching; a recycling list changes the DOM order the scripts see.
- Sources: https://shopify.github.io/flash-list/docs/ , https://shopify.github.io/flash-list/docs/v2-changes ,
  https://github.com/LegendApp/legend-list
- Confidence: medium-high.

### R16. expo-image for pictures and for symbol effects
- How: `<Image source={require(…)} contentFit="contain" placeholder={{ thumbhash }} placeholderContentFit="contain"
  transition={{ duration: 160, skipOnCacheHit: 'memory' }} accessibilityLabel />`; `recyclingKey` inside a recycling
  list; `Image.prefetch` for the first images of a page. Bundled local assets count as memory hits, so with
  `skipOnCacheHit` they will not fade (good: no decorative motion). Replaces React Native `Image` in
  `features/BlockImages.tsx:251,286,293`.
- Also unlocks `sf:` sources with `sfEffect` (R11) and `useImage()` icons for `Link.MenuAction image` and toolbar
  buttons.
- Web: supported (`loading` lazy, `responsivePolicy`).
- Source: https://docs.expo.dev/versions/latest/sdk/image/
- Confidence: high. New native module.
- D-10: nothing changes about licences; credits stay per image.

### R17. Turn on React Compiler, by folder, with numbers
- How: `"experiments": { "reactCompiler": true }` in `app.json` (Babel is "automatically configured in Expo SDK 54
  and later"; lint rules ship in `eslint-config-expo` from SDK 55). Start narrow in `babel.config.js`:
  `presets: [['babel-preset-expo', { unstable_transformImportMeta: true, 'react-compiler': { sources: f =>
  f.includes('/components/') || f.includes('/features/') } }]]`. Opt a function out with `'use no memo'`. First run
  `npx react-compiler-healthcheck@latest`. It runs on app code only, client bundles only.
- Why: fewer re-renders without hand-written `useMemo`/`React.memo` (`components/ui/MotionStack.tsx:62`,
  `app/_layout.tsx:79-84`); Reanimated's performance page notes the compiler memoises gesture objects and frame
  callbacks automatically.
- Watch: the repo overrides `eslint-plugin-react-hooks` to 7.1.1 (`package.json:79`); the 0-warning lint gate may
  surface new rule findings. `SwipeRow` builds its `PanResponder` during render on purpose (`:44`): opt it out or
  replace it (R3) first.
- Measure (studio rule): React DevTools profiler commits on Today, Library search and the case page, before and
  after; `npm test`.
- Web: same compiler; a web-only override exists (`web: { 'react-compiler': {…} }`).
- Source: https://docs.expo.dev/guides/react-compiler/ , https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/
- Confidence: medium-high. A build-config change, but JS only.

### R18. Start-up
- Facts: Hermes V1 is the default engine since RN 0.84; Expo tree shaking is on by default since SDK 54;
  `Platform.OS` branches are removed per platform only when `Platform` is imported directly from `react-native` in
  that file; star-export barrels are expanded and shaken (the page names `lucide-react`).
- How:
  - Keep the B-06i harness and add a phone number: time from process start to Today's first content, 5 cold starts,
    release build.
  - Splash hand-off: `SplashScreen.setOptions({ fade: true, duration: 200 })` (installed types
    `expo-splash-screen/build/SplashScreen.types.d.ts`) so the dark or light splash dissolves into the first frame;
    with Reduce Motion set `fade: false`.
  - Load on use, not at start: `expo-print`, `expo-document-picker`, `react-native-webview` (filing), widgets code:
    `const Print = await import('expo-print')` at the call site.
  - Native tabs mount all five tabs: defer each tab's heavy reads until `useIsFocused()`.
  - Check the bundle with Expo Atlas after each new dependency (command not verified this session).
- Web: web first content is a ledger row already (B-06j, cut by D-59); record numbers, do not chase them.
- Sources: https://reactnative.dev/blog , https://docs.expo.dev/guides/tree-shaking/
- Confidence: medium (no device numbers exist yet).

### R19. Dynamic Type: ramps, caps and the Large Content Viewer
- How:
  - Add `dynamicTypeRamp` per text role in `components/ui/Txt.tsx` `roleProps` (`'largeTitle' | 'title1' | 'title2' |
    'title3' | 'headline' | 'body' | 'callout' | 'subheadline' | 'footnote' | 'caption1' | 'caption2'`), so a title
    scales on iOS's title curve instead of the body curve. Default is `'body'`.
  - Wherever a cap exists (`maxFontSizeMultiplier`, e.g. `BAR_TEXT_MAX_SCALE`, the room bar at
    `NativeShellTabs.ios.tsx:101`), add `accessibilityShowsLargeContentViewer` and `accessibilityLargeContentTitle`
    (iOS 13+) so a long press shows the text large. Today only `Button` does (`components/ui/Button.tsx:157-160`).
    Native bar items and native tabs get this from the system, which is one more reason for R6.
  - `maxFontSizeMultiplier`: `0` means no cap and ignores the parent; `>= 1` sets the cap.
  - Use `fontVariant: ['tabular-nums']` for doses and counters; RN 0.88 adds `fontVariationSettings` for variable
    fonts if a custom face is ever added.
- Web: these props are dropped by react-native-web; the existing `data-fsrole` / `data-fscap` emulation
  (`components/ui/Txt.tsx:18-25`) remains the gate; add a `data-lcv` mark so the script can assert that every capped
  text has a large-content title.
- Sources: https://reactnative.dev/docs/text , https://reactnative.dev/docs/accessibility
- Confidence: high.
- D-86 holds: no dose text is capped into truncation.

### R20. Follow the phone's contrast and transparency settings
- How:
  - `AccessibilityInfo.isDarkerSystemColorsEnabled()` (iOS: this is Increase Contrast) and the
    `darkerSystemColorsChanged` event. The event is in the 0.88 source
    (`node_modules/react-native/Libraries/Components/AccessibilityInfo/AccessibilityInfo.js:31,69,406`) though the docs
    page lists only the method. Make Gas's contrast setting `auto | increased | standard` with `auto` following the
    phone (`components/ui/theme.tsx:22-35`).
  - `isReduceTransparencyEnabled()` + `reduceTransparencyChanged` gate glass (R10).
  - `prefersCrossFadeTransitions()` (iOS): when Reduce Motion is on and this is true, use `animation: 'fade'` in
    `components/ui/MotionStack.tsx:48` instead of `'none'`; that is what the person asked iOS for.
  - `isBoldTextEnabled()` + `boldTextChanged`: step symbol weight up one (R11).
  - `DynamicColorIOS({ light, dark, highContrastLight, highContrastDark })` for colours handed to native chrome
    (tabs, toolbar tint), so they change without a React render.
- Web: `matchMedia('(prefers-contrast: more)')` and `(prefers-reduced-transparency: reduce)` in the same hook.
- Sources: https://reactnative.dev/docs/accessibilityinfo , https://reactnative.dev/docs/dynamiccolorios
- Confidence: high. A changed default (auto) is a visible behaviour change: needs owner decision if the contrast
  setting's default is recorded.

### R21. EAS Update, set up so it cannot reach the wrong binary
- State: uncommitted in `expo/app.json`: `"runtimeVersion": { "policy": "appVersion" }` and `updates.url`; channels
  already exist per profile in `expo/eas.json` (`development`, `preview`, `testflight`, `production`).
- Problem: with `appVersion`, every build whose `version` is 2.0.0 shares one runtime. This plan ships several
  TestFlight builds of 2.0.0 with different native modules. An update bundled against build N can be delivered to
  build N-1, which lacks a module, and crash at launch.
- How: `"runtimeVersion": { "policy": "fingerprint" }` (computed from the native project, so any native or config
  change starts a new runtime). Keep `checkAutomatically: "ON_LOAD"`, `fallbackToCacheTimeout: 0` (never hold the
  splash for the network). In the app: `const { isUpdatePending } = Updates.useUpdates()` and a quiet row in
  Preferences ("Update ready · Restart"), which calls `Updates.reloadAsync({ reloadScreenOptions: { backgroundColor,
  fade: true } })`. Never reload by itself, and never while a case is in the room or a crisis page is open: apply on
  the next cold start. Show `Updates.updateId` and `Updates.channel` on the About screen beside the commit stamp
  (`expo/app.config.ts`). Log `Updates.isEmergencyLaunch`.
- What can go over the air: JS, styles, images. Not native code, permissions or the SDK.
- Rules: an update that changes clinical content passes the same gates and Corrections table as a build (D-12, D-86);
  "changes to app behavior usually need review" under the stores' rules, so keep updates to fixes.
- Web: no expo-updates; guard with `Updates.isEnabled`.
- Sources: https://docs.expo.dev/versions/latest/sdk/updates/ , https://docs.expo.dev/eas-update/introduction/
- Confidence: high on the policy risk; the free-tier limits were not on the pages read (not verified).

### R22. Widgets and a Live Activity with expo-widgets
- Package: `expo-widgets` ~58.0.34 (docs now recommend ~58.0.35) with `@expo/ui` ~58.2.x; not in Expo Go. The earlier
  memo `ops/design/WIDGETS.md` holds the config-plugin, App Group and credentials findings; this adds the API surface.
- How:
  - Plugin: `["expo-widgets", { enablePushNotifications: false, frequentUpdates: false, widgets: [{ name,
    displayName, description, ios: { supportedFamilies: ['systemSmall','systemMedium','accessoryCircular',
    'accessoryRectangular','accessoryInline'], initialLayout } }] }]`. Leave `bundleIdentifier` and `groupIdentifier`
    unset (the memo explains why).
  - Widget: `createWidget(name, fn)` where `fn` starts with `'widget'`: no hooks, no imports, no module-scope values,
    only `@expo/ui/swift-ui` views; root needs the `containerBackground` modifier on iOS 17+. Data:
    `widget.updateSnapshot(props)`, `widget.updateTimeline([{ date, props }])`, `widget.reload()`. Use
    `environment.widgetRenderingMode` (`fullColor | vibrant | accented`) and `isLuminanceReduced`.
  - Live Activity: `createLiveActivity(name, layout)` with slots `banner`, `compactLeading`, `compactTrailing`,
    `minimal`, `expandedLeading|Trailing|Center|Bottom`; `factory.start(props, url?, staleDate?)`,
    `instance.update(props)`, `instance.end('default' | 'immediate' | after(date))`, `getInstances()` after relaunch.
    Elapsed time with no updates: `@expo/ui` `Text` with `timerInterval` / `dateStyle: 'timer'` (from the memo).
    Do not add a `widgets[]` entry for the activity.
  - Interactive (iOS 17+): a `Button` with `target` and an `onPress` that returns new props.
- Candidates: Lock Screen circular "cases to file" count; small "Next case" (private label only); medium "Progress to
  minimums" ring; Live Activity "In room" with stage (Prep / In room / Log) and a timer, ended when the case is logged.
- Privacy: widget data sits in App Group UserDefaults, readable after first unlock; put only the private label and
  counts in it, mark text `privacySensitive()`, and show nothing when App Lock is on unless the owner decides
  otherwise. No push (`aps-environment` stays stripped by `app.config.ts` `trimEntitlements`).
- Web: none. Import behind `Platform.OS === 'ios'` and `requireOptionalNativeModule`, as `Symbol.ios.tsx:11` does.
- Sources: https://docs.expo.dev/versions/latest/sdk/widgets/ , https://expo.dev/changelog/sdk-58
- Confidence: medium (not built here; EAS credentials for the extension are the known risk).
- Needs owner decision: D-60 FR6 / D-97 (the owner said yes in the planning chat; record it), and what a Lock Screen
  widget may show (D-07, B-14).

### R23. Maestro as the iOS look-and-feel smoke test
- State: 7 flows, dev bundle id, seeded by `openLink: gas-anesthesia://dev/seed?scene=demo`.
- How:
  - Give kit components a `testID` (Maestro maps it to `id`): `- tapOn: { id: "case-card-0" }` survives copy changes.
  - Nested touchables that swallow taps: `accessible={false}` on the outer container.
  - Add flows for what the web gate cannot see: toolbar button and menu, context menu (`longPressOn`), sheet detents
    (`swipe`), tab bar accessory, App Lock cover over a native sheet. End each with `takeScreenshot` (command names
    beyond `launchApp`, `openLink`, `tapOn`, `assertVisible`, `extendedWaitUntil` not verified this session).
  - Matrix by simulator setting before each run: appearance, content size, Increase Contrast, Reduce Motion via
    `xcrun simctl ui` (subcommands from memory; verify with `xcrun simctl ui help`).
  - CI: EAS Workflows job `type: maestro` with `build_id` from a build job and `flow_path: ['.maestro/…']`; the build
    profile needs `ios.simulator: true` and `withoutCredentials: true` (the `simulator` profile in `eas.json` has the
    first).
- Web: Playwright stays the gate; Maestro is iOS only (simulators).
- Sources: https://docs.maestro.dev/platform-support/react-native ,
  https://docs.maestro.dev/getting-started/build-and-install-your-app/ios ,
  https://docs.expo.dev/eas/workflows/examples/e2e-tests/
- Confidence: medium-high.

### R24. Keep the screen awake in the room
- How: `expo-keep-awake` is already linked. `useKeepAwake('or-room')` in the In-room stage and on an open crisis
  protocol, or `activateKeepAwakeAsync('or-room')` / `deactivateKeepAwake('or-room')` on focus and blur. Release it
  when the case is logged or after a fixed idle time, and say so in Preferences (battery).
- Web: the package ships a web implementation (`build/ExpoKeepAwake.web.js`); `isAvailableAsync()` guards it.
- Source: installed `expo-keep-awake/build/index.d.ts`; https://docs.expo.dev/versions/latest/sdk/keep-awake/ (page
  not fetched this session).
- Confidence: high. `tests/or-room.test.ts:186-187` pins "No keep-awake (D-97)" and changes with the decision.

### R25. A few real SwiftUI controls through @expo/ui
- What: where a system control is better than a drawn one: `Picker` (segmented or menu), `DatePicker`, `Stepper`,
  `Gauge`, `Chart`, `ContextMenu`, `ShareLink`, `ContentUnavailableView` (empty states).
- How: wrap each island in `<Host>` (flexbox applies to `Host`; inside use `HStack`/`VStack`). Modifiers verified in
  the SDK 58 source: `glassEffect`, `glassEffectId`, `contentTransition('numericText')`, `animation(Animation.spring(),
  value)`, `matchedGeometryEffect`, `symbolEffect`, `monospacedDigit`, `controlSize`, `redacted`, `privacySensitive`,
  `accessibilityLabel`. Example: a counter that rolls: `<Text modifiers={[contentTransition('numericText'),
  animation(Animation.default, count)]}>`.
- Cost: `@expo/ui` arrives anyway with `expo-widgets` (R22). SwiftUI handles Dynamic Type, Bold Text and contrast by
  itself, but its text does not obey Gas's role caps, and glove mode's 64 pt targets need `controlSize('large')` and a
  check.
- Web: "`@expo/ui/swift-ui` doesn't run on Android or web": every island is a `.ios.tsx` file with the current JS
  component as the default file, the pattern of `components/ui/Symbol.ios.tsx`.
- Sources: https://docs.expo.dev/versions/latest/sdk/ui/ ,
  https://raw.githubusercontent.com/expo/expo/sdk-58/packages/expo-ui/src/swift-ui/modifiers/index.ts
- Confidence: medium. Limit to 3 or 4 controls; two renderers on one screen double the test matrix.

### R26. Small native touches: quick actions, review prompt, Siri
- `expo-quick-actions` 6.0.2 (community package by an Expo engineer; not in the SDK pin list): Home Screen long-press
  actions "Start a case", "Crisis", "Log last case". Web: none.
- `expo-store-review` ~58.0.3: `StoreReview.requestReview()` after a calm success (for example the tenth filed case),
  never during a case. Web: none.
- `expo-app-intents` ~0.5.23 is alpha ("will frequently experience breaking changes"): leave Siri on the plan in
  `ops/design/SIRI.md` and do not build on this package for 2.0.
- Sources: https://github.com/evanbacon/expo-quick-actions/ , https://docs.expo.dev/versions/latest/sdk/app-intents/
- Confidence: medium (quick actions, review), low (app intents).

### R27. Router details worth switching on
- `ThemeProvider` with `DarkTheme`/`DefaultTheme` is the documented fix for the white flash and the dark-mode glass
  button flicker on iOS 26; Gas already does this (`app/_layout.tsx:80-84,112`). Keep it when OR-dim swaps palettes.
- `unstable_screenErrorBoundary` on `NativeTabs` / stacks: one error surface per screen, beside `SafetyNet`.
- `router.setTransitionMode(…)` and `unstable_useIsNavigating()`: the router can run navigations as React transitions
  (default `preload-only`); use the hook to dim a tapped row while a heavy page mounts, instead of a spinner.
- Deep-linked sheets: export `unstable_settings = { anchor: 'index' }` in the stack so a sheet opened from a
  notification has the right screen behind it.
- Web: all router-level, same on web.
- Sources: https://docs.expo.dev/versions/latest/sdk/router/ , https://docs.expo.dev/router/advanced/modals/
- Confidence: medium (several are `unstable_`).

### R28. Reanimated settings to choose on day one
- `IOS_SYNCHRONOUSLY_UPDATE_UI_PROPS` (static flag, Reanimated 4.2+): faster transform and opacity updates, with a
  touch-detection caveat for views with animated transforms (use Gesture Handler's pressables there).
- `DISABLE_COMMIT_PAUSING_MECHANISM` with React Native's `preventShadowTreeCommitExhaustion` for scroll-linked jitter;
  `USE_COMMIT_HOOK_ONLY_FOR_REACT_COMMITS` for low FPS while scrolling. The performance page names the flags; how to
  set them is on a separate feature-flags page not read this session (not verified).
- 120 Hz: `CADisableMinimumFrameDurationOnPhone = true` in `ios.infoPlist` (default in the RN template from 0.82;
  whether Expo's prebuild sets it was not checked).
- Budget: "no more than about 500" animated components on iOS; never read a shared value on the JS thread.
- Judge performance in a release build only.
- Source: https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/
- Confidence: medium.

---

## 4. Suggested packaging into builds

| Wave | Contents | Needs a new TestFlight build? |
|---|---|---|
| 0 (no build) | R2 tokens on Animated, R5, R6, R7, R9, R11 (expo-symbols part), R12 (expo-haptics part), R15, R17, R19, R20, R27 | No: all in the current binary, if it already contains expo-symbols, glass-effect and gesture-handler 3 |
| 1 (one build) | R1 direct deps and shim removal, R10, R16 expo-image, R14 keyboard-controller, R21 expo-updates with `fingerprint`, R24, R26 | Yes |
| 2 (one build) | R22 widgets and Live Activity with `@expo/ui`, R25 SwiftUI islands, optional Pulsar | Yes; the first build with the widget extension is best run by the owner by hand (credentials, `ops/design/WIDGETS.md` §3) |

Whether wave 0 truly needs no build depends on which native modules the current TestFlight binary contains; check
its fingerprint before relying on it.

---

## 5. Pitfalls

1. `runtimeVersion: appVersion` with several native-different builds of 2.0.0 (R21).
2. Opacity below 1 on or above a `GlassView`: Gas's `Appear` and `PressableScale` both do this (R10).
3. Half-adopting Reanimated: importing it in app code while the Metro shim still tells gesture-handler it is absent
   gives UI-thread animations with JS-thread gestures (R1, R3).
4. Worklets version drift: the override pins 0.13.0, the SDK pins 0.13.3; Reanimated 4.8+ needs 0.14+. A JS/native
   mismatch is a launch error ("Mismatch between JavaScript part and native part of Reanimated").
5. `Stack.Toolbar`, `Link.Preview`/`Link.Menu`, `Link.AppleZoom`, `GlassView`, `@expo/ui/swift-ui`, widgets and
   haptics do nothing on the web: every one needs a JS twin, or the web gate tests a different app than the phone.
6. Zoom transitions and screens with headers glitch (the docs say to avoid the pair) (R8).
7. A native form sheet sits above the lock cover and does not scroll a focused field into view by itself (R9).
8. Native tabs mount every tab at launch, and cannot be nested or measured (R5).
9. Springs overshoot the written 200 ms cap unless tuned; a spring's real duration is 1.5 times its nominal one (R2).
10. Skia on the web is a 2.9 MB gzipped download (R13).
11. React Compiler with the 0-warning lint gate and the pinned `eslint-plugin-react-hooks` (R17).
12. A recycling list reuses row components: local `useState` in a row leaks between items unless `useRecyclingState`
    is used (R15).
13. iOS haptics are silent in Low Power Mode and during dictation: Gas offers dictation, so a save by voice may get
    no haptic (R12).
14. SwiftUI islands ignore Gas's text-role caps and glove targets unless set per control (R25).
15. Widget data is outside Gas's lock: only non-identifying labels and counts may go there (R22).

---

## 6. Not verified in this session

- Start-up cost of Reanimated's JavaScript on a phone (only the web and bytecode numbers of B-06i exist).
- Gesture Handler 3's installation page and its behaviour with `Animated.event` (the docs site returned empty pages).
- `scheduleOnRN` as the replacement for `runOnJS` (seen in a secondary source only).
- FlashList 2 and Legend List on react-native-web; FlashList under native tabs.
- react-native-keyboard-controller on web and inside a native form sheet.
- Whether Expo prebuild sets `CADisableMinimumFrameDurationOnPhone`.
- `xcrun simctl ui` subcommands for content size and contrast; Maestro command names beyond those in the repo's flows.
- EAS Update free-tier limits; what other platforms render for `Link.Preview`.
- Any known iOS 26 form-sheet keyboard bug in react-native-screens 4.31 (search found none confirmed).
- Whether the current TestFlight binary already contains every module wave 0 relies on.
