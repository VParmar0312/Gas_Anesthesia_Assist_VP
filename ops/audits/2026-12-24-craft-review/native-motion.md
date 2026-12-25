# Gas 2.0: motion and gesture stack (native-motion-gesture)

Written 24 Dec 2026 by a read-only planning agent. Nothing in the repository was changed, installed, built or run.
Every version below was read on 24 Dec 2026 from the npm registry (`npm view`), from `expo/node_modules`, or from the
docs page named beside it. "Not verified" marks what I could not confirm.

Note on where this file is: the session was in plan mode, which allows writing to this one file only, so the report
is here and not at `/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-motion-gesture.md`. Copy it there
if the next step reads that path.

## 0. One screen

1. Reanimated was stubbed for one measured reason (ledger B-06i, commit 2be13c6): gesture-handler loads Reanimated and
   Worklets at start-up through optional requires, and Gas used neither. The stub removed 1,025 KB of source: iOS
   bytecode 9,725,981 to 8,651,694 bytes (-1.07 MB), web JS 6,104,245 to 5,384,634 bytes (-0.72 MB), heap 22.0 to
   19.6 MB, web Today first content 1,561 to 1,473 ms at 4x CPU throttle. No phone number exists (TestFlight row 212).
2. The native side is already in the binary. `expo/ios/Podfile.lock` (local prebuild, 17 Dec) lists RNReanimated 4.7.1
   and RNWorklets; RNGestureHandler 3.3.0 and ExpoModulesWorkletsAdapter both depend on RNWorklets. The stub is JS only.
   Un-stubbing at the installed versions needs no new native module, and the Babel plugin is already running
   (`babel-preset-expo/build/configs/expo.js:104-110` adds `react-native-worklets/plugin` whenever it resolves).
3. Recommended: adopt Reanimated 4.7.x + Worklets 0.13.x + gesture-handler 3.3 hook API now, inside one motion kit
   (`components/motion/`), behind a build-time engine switch that keeps B-06i's rule as the "legacy" setting. The
   fallback when the switch is off is the Reduce Motion rendering every animation must already have (B-13).
4. Use what is installed before adding anything: expo-router `Link.AppleZoom` (iOS 18+) for card-to-page transitions,
   react-native-screens native form-sheet detents for gesture-driven sheets, expo-symbols effects and
   react-native-svg + Reanimated for authored-looking signature animations. None needs a new module.
5. One new native module in this area is worth its cost: react-native-keyboard-controller 1.22.7 (Expo SDK 58's
   recommended version), after Reanimated passes its measurement, in the same TestFlight build as the other new modules.
6. Not for 2.0: Lottie and Rive (no authored assets, licence rule D-10, Rive needs Nitro), Skia, Reanimated shared
   element transitions (experimental at 4.7; on by default only from 4.8, which is off the SDK 58 pin),
   React Native's Shared Animation Backend (default only from RN 0.89).
7. Avoid: moti (last release 29 Jan 2025, README says Reanimated 3), @gorhom/bottom-sheet (native sheets are better
   here), react-native-ease (keep as plan B only if Reanimated fails the phone measurement).
8. One risk outside motion found on the way: the uncommitted `expo/app.json` sets `runtimeVersion.policy` to
   `appVersion`. Two 2.0.0 builds with different native modules would share a runtime version, so an over-the-air
   update could reach a binary that lacks a module. Use `fingerprint` (or bump by hand) before the native batch ships.

## 1. Why Reanimated is stubbed today (facts from the code)

| Fact | Where read |
|---|---|
| `metro.config.js` resolves `react-native-reanimated` and `react-native-worklets` to `shims/notInstalled.js` only when the importer is inside `node_modules/react-native-gesture-handler/`; every other importer gets the real package | `expo/metro.config.js`, `expo/shims/notInstalled.js` |
| The stand-in throws on purpose. gesture-handler requires both in try/catch and treats a throw as "not installed"; an empty module looked installed and crashed every route ("reading 'createAnimatedComponent'") | `node_modules/react-native-gesture-handler/src/handlers/gestures/reanimatedWrapper.ts:102-117`; `expo/tests/metro-reanimated.test.ts` |
| Why Reanimated is in `node_modules` at all: expo-router 58.0.35 depends on `react-native-drawer-layout` ^4.2.12 (4.2.14 installed), whose peer is `react-native-reanimated >= 2.0.0`; expo-modules-core has an optional peer on `react-native-worklets >= 0.13.0`. `package.json` `overrides` pins reanimated 4.7.1 and worklets 0.13.0 | `npm ls`, package.json files |
| Installed: react-native-reanimated 4.7.1 (peer: RN 0.86 - 0.88, worklets 0.13.x), react-native-worklets 0.13.0, react-native-gesture-handler 3.3.0, react-native-screens 4.31.0, RN 0.88.2, expo 58.1.4 | `expo/node_modules/*/package.json` |
| Expo SDK 58.1 expects reanimated 4.7.1, worklets **0.13.3**, gesture-handler ~3.3.0, keyboard-controller 1.22.7, lottie ~7.5.0, skia 2.14.0 | `expo/node_modules/expo/bundledNativeModules.json` |
| The native pods are built in already: RNReanimated 4.7.1, RNWorklets; RNGestureHandler depends on `RNWorklets (>= 0.8.0)` | `expo/ios/Podfile.lock:188, 2112-2187, 2539-2542` (gitignored local prebuild; the EAS binary was not inspected: not verified) |
| The measured saving | `ops/LEDGER.md:1144` (B-06i) |
| Rules that follow from the stub: "Never import ReanimatedSwipeable or react-native-reanimated" | `ops/BATON.md:47`; `ops/prompts/ULTRACODE-PROGRAM.md:262, 429`; D-97 (`ops/DECISIONS.md:110`) |

Why the screen went blank in runs 137-138: `ReanimatedSwipeable` lives inside gesture-handler, so its own
`import ... from 'react-native-reanimated'` resolved to the throwing stand-in outside any try/catch.

What the stub costs today: the swipe row runs on the JS thread (`components/flow/SwipeRow.tsx:39`,
`useNativeDriver: false`, PanResponder), there are no layout transitions (a folded section waits 600 ms and then
jumps), and height, width and flex cannot animate on the UI thread at all on RN 0.88 (see section 5.7).

## 2. What adopting Reanimated 4 costs or breaks

| Item | Size of it | Source |
|---|---|---|
| iOS Hermes bytecode | about +1.07 MB (+12 %) | B-06i, measured |
| Web JS | about +0.72 MB (+13 %) | B-06i, measured |
| JS heap at Today | about +2.4 MB | B-06i, measured on web |
| Web Today first content | +88 ms median at 4x throttle, within the noise B-06j recorded | B-06i, B-06j |
| Cold start on a phone | not known. No published figure found for Reanimated 4's start-up cost (searched 24 Dec 2026). Must be measured: two `preview` builds, engine legacy and engine reanimated, 10 cold launches each | not verified |
| App binary size | no change at the installed versions: the pods are already linked | Podfile.lock (local) |
| Babel | no change. The Worklets plugin already runs on every file. Do not add it by hand in `babel.config.js` | babel-preset-expo source; Expo docs "automatically configured in babel-preset-expo" |
| Web export | Reanimated runs on the web in plain JS ("all of the functionalities are implemented purely in JavaScript"); keep the Babel plugin on. Entering springs are not on the web yet; shared element transitions are not on the web | Reanimated web-support and layout-animation docs |
| Tests that pin the stub or forbid the import | `tests/metro-reanimated.test.ts` (3 tests), `tests/motion.test.ts:104`, `tests/swipe-row.test.ts:46-49`, `tests/today-screen.test.ts:134`, `tests/keyboard-reveal-s138.test.ts:306`, `tests/capture-when-u32.test.ts:211`. `tests/reduced-motion.test.ts:37` already matches `withTiming`, `withSpring`, `entering=`, `exiting=` | read |
| Unit tests | no Reanimated mock needed: the suites read source text under `tsx --test`, none renders a component | `expo/tests` |
| Version lock | Reanimated 4.7.x pairs only with Worklets 0.13.x. JS and native halves must match, so the pair is pinned exactly and changed only with a new build (the mismatch check at start-up is from memory: not verified) | Reanimated compatibility table |
| New Architecture | required by Reanimated 4; Gas has `newArchEnabled: true` | Reanimated docs; `expo/app.json` |
| Reduce Motion | Reanimated's default is `ReduceMotion.System`: `withTiming` and `withSpring` return the end value at once; entering, keyframe and layout animations jump to their end. Its own `useReducedMotion` reads the setting "when the app started", so keep Gas's hook, which listens for changes | Reanimated accessibility docs |
| 120 Hz | already on: `CADisableMinimumFrameDurationOnPhone` is true in the generated Info.plist | `expo/ios/Gasdev/Info.plist:5` |

## 3. Un-stubbing safely, behind a switch

The switch has two levels. Build time: which engine is in the bundle. Run time: how much moves.

1. **Record the decision first** (plan session, no code): a new decision that supersedes D-97 and program rule 6,
   ledger rows for each step below, and edits to `ops/BATON.md:47`, `ops/prompts/ULTRACODE-PROGRAM.md` (lines 262 and
   429) and `ops/design/MOTION-HAPTICS.md` so no model follows the old "never import" rule.
2. **Make the pair direct dependencies at the SDK's versions**: `npx expo install react-native-reanimated
   react-native-worklets` (expected: 4.7.1 and 0.13.3), and bring `overrides` in line (today it pins worklets 0.13.0).
   A changed Worklets version changes the RNWorklets pod, so this commit belongs to the one native batch and needs the
   new build. Until that build, the dev build already holds 4.7.1 + 0.13.0, so the kit can be developed and tried on
   the simulator with the versions installed now.
3. **Engine switch in `metro.config.js`**: one variable, for example `GAS_MOTION_ENGINE` (`reanimated` or `legacy`).
   - `legacy`: B-06i's rule stays exactly as it is, and the kit's engine module resolves to its Animated file.
   - `reanimated`: gesture-handler gets the real packages; the kit's engine module resolves to its Reanimated file.
   - Set it per profile in `eas.json` `env`. Because the stub only changes JS, a legacy bundle is also a rescue that
     can go out as an over-the-air update to the same binary.
   - Check, as B-06i did, that the legacy export holds 0 bytes of Reanimated and Worklets source.
4. **One seam: `components/motion/`**. Only files in this folder import `react-native-reanimated`,
   `react-native-worklets` or gesture-handler's gesture hooks; an ESLint `no-restricted-imports` rule holds everything
   else out. Contents: spring and duration tokens (beside `metrics.motion` in `constants/theme.ts:110`), a `useMotion()`
   hook (system Reduce Motion, Gas's own motion preference, engine), and the primitives in section 4.
5. **Fallback rule**: with the switch off, on Reduce Motion, or with Gas's motion preference set to minimal, a
   primitive renders its end state on the first frame and every gesture keeps its tap twin (B-10). That is the path
   B-13 already demands, so there is no third code path. The five existing Animated pieces (`Appear`, `Toast`,
   `PressableScale`, `SectionMotion`, `SwipeRow`) stay as the legacy engine's files.
6. **Rewrite the pinned tests rather than delete them**: `metro-reanimated.test.ts` covers both switch values; the
   five "no reanimated" assertions become "Reanimated only through `components/motion`"; `reduced-motion.test.ts`
   also matches `transitionProperty`, `animationName` and `layout=`.
7. **Measure before and after** (AGENTS.md section 2): web bundle bytes, heap and Today first content with
   `scripts/perf-check.js`; iOS bytecode bytes from `npx expo export --platform ios`; on a phone, cold start to Today's
   first content, median of 10, for both engines. Proposed go rule, for the owner to confirm: no gate regression, iOS
   bytecode within +1.2 MB, phone cold start within +100 ms. If it fails: ship `legacy`, and section 5.3 is plan B.
8. **Leave Reanimated's static feature flags alone.** In the installed 4.7.1, `ENABLE_SHARED_ELEMENT_TRANSITIONS` is
   false and experimental, `USE_ANIMATION_BACKEND` is false and needs React Native's experimental release level on
   0.85.1 to 0.88, `IOS_CSS_CORE_ANIMATION` is false and experimental.
9. **Web**: recommended default is the same engine on the web, so the automated gate exercises the code that ships
   (`scripts/swipe-check.js` drives the real swipe row). Cost: about +0.72 MB of web JS on a surface D-59 calls a
   preview. The other choice, `legacy` on the web only, keeps today's web numbers but leaves the shipped motion code
   outside the gate.
10. **Stay on 4.7.x for 2.0.** Reanimated 4.8 and 4.9 (23 Dec 2026) support RN 0.88 but need Worklets 0.14 or 0.15,
    which is off Expo SDK 58's pin (expo-modules-core builds an adapter against Worklets). Move with SDK 59.

## 4. What the engine unlocks in Gas

Rules that hold for all of it: private case text is never animated onto a surface the app-lock cover does not hide;
the cover itself appears at once (no fade in) and may fade out; crisis pages stay still; a clinical number (dose,
rate, volume) never shows an interpolated value, it swaps or cross-fades.

| Capability | API (read in docs or installed code) | Screens and moments | Fallback |
|---|---|---|---|
| Gestures on the UI thread | gesture-handler 3 hook API; callbacks are worklets and "executed on the UI thread" when Reanimated is present; `runOnJS`, `disableReanimated`, shared values in config | Swipe row v2 on case to-do items and Log history rows: follows the finger at 120 Hz, rubber band past the threshold, commit on velocity, one selection tick at the threshold; hold-to-confirm ring on Today's "Repeat last"; drag to reorder case to-do items (new, with Move up / Move down tap twins); scrub across Today's charts to read a week | Today's PanResponder row; tap twins |
| Interruptible springs | `withSpring`, shared values | Checklist tick (check draws, row settles), rail fill, Segmented thumb, Toast in and out, press scale that can reverse mid-way | End state at once |
| Layout transitions | `layout={LinearTransition}`, `entering`, `exiting`, `itemLayoutAnimation` (Android, iOS, web; no entering springs on web) | A to-do item added, deleted or restored by Undo; a Log row leaving to the trash; a finished section folding with real height instead of the 600 ms wait and jump; filter chips re-flowing; "To confirm" cases arriving after import | Instant re-layout |
| CSS transitions | `transitionProperty` + `transitionDuration` on `Animated.View` (Android, iOS, web); avoid `all` | Chip, Segmented, toggle and card selected states; colour changes on filing state (ready, filed); accordion chevrons | Instant |
| CSS keyframes | `animationName` keyframes (Android, iOS, web) | Skeleton shimmer while a case builds from Capture (the one allowed loop, stopped by Reduce Motion); first-run sheet steps | Static skeleton |
| Scroll-linked | `useAnimatedScrollHandler`, shared scroll offset | Case page: the title block condenses into a compact bar with the progress rail; Today: pace ring shrinks into the bar. Where a native bar is shown, prefer the native large title instead | Today's `useTitleOnScroll` |
| Number tickers | Shared value rendered through `Animated.Text` (the form Reanimated's performance guide prefers); per-digit roll with tabular numerals | Counts only: Today pace, "Logged (n)", ACGME minimums progress, Log tab badge. Never doses | Plain text |
| SVG draw-on | Reanimated animated props on react-native-svg 15.16 (CSS animation of SVG is flagged experimental: on in 4.7.1) | Pace ring sweep on Today, check mark draw, filed seal after ACGME read-back | Drawn complete |

## 5. Alternatives and companions

### 5.1 expo-router zoom and link previews (installed, no new module)
`Link.AppleZoom`, `Link.AppleZoomTarget`, `withAppleZoom` on `Link.Trigger` and `usePreventZoomTransitionDismissal`
are in expo-router 58.0.35 (`node_modules/expo-router/build/link/`), iOS 18+ per the SDK 58 docs. Use for Today case
card to case page, Log row to case, Library card to drug page. Minimum iOS is 16.4, so iOS 16-17 and the web get the
normal push. The dismissal option is named `unstable_dismissalBoundsRect`. Behaviour under Reduce Motion: not verified.
`Link.Preview` and `Link.Menu` (iOS) give press-and-hold previews and context menus: later in 2.0.

### 5.2 Native sheets (installed)
react-native-screens 4.31.0 has `sheetAllowedDetents`, `sheetInitialDetentIndex`, `sheetLargestUndimmedDetentIndex`,
`sheetGrabberVisible`, `sheetCornerRadius`, `sheetExpandsWhenScrolledToEdge`, `sheetBackgroundEffect`,
`unstable_sheetFooter` (`src/types.tsx:458-699`). `/capture` is already a form sheet with one detent
(`app/_layout.tsx:58-60`). The sheet gesture is UIKit's own, which no JS sheet matches. Use detents (for example
medium and large for Capture, a small undimmed detent for the in-room case picker) instead of @gorhom/bottom-sheet.

### 5.3 react-native-ease 0.10.0 (13 Nov 2026)
Declarative `EaseView`; animations run on Core Animation and Android animators with no JS loop; interruptible; Fabric
only (RN 0.76+). No gestures, no layout animation, no shared elements; web support is limited; pre-1.0; not in Expo's
bundled list. Reanimated's CSS transitions cover the same ground and its native code is already linked. Verdict:
avoid, except as plan B for press, fade and spring states if Reanimated fails the phone measurement.

### 5.4 react-native-keyboard-controller 1.22.7 (12 Oct 2026; latest 1.25.1, 12 Dec 2026)
Expo SDK 58's recommended version is 1.22.7; platforms Android and iOS (no web); requires Reanimated (peer >= 3.0.0;
Reanimated's own `useAnimatedKeyboard` is deprecated in favour of it, `src/hook/useAnimatedKeyboard.ts:18`). Offers
`KeyboardStickyView`, `KeyboardAwareScrollView`, a reworked `KeyboardAvoidingView`, `KeyboardToolbar`, interactive
dismissal. In Gas: the Capture note with its "Build case" bar riding the keyboard frame for frame; the Done bar
(`features/KeyboardDone.tsx`) as a toolbar with previous and next across quick-log number fields; the two
`KeyboardAvoidingView`s in `CaseEditorSheet.tsx`; swipe-down dismissal on long forms. Keep `useKeyboardReveal`
(pinned by `tests/keyboard-reveal-s138.test.ts`) until the new path is proven on a phone. Risks: `KeyboardProvider`
preloads the keyboard at launch unless `preload={false}`; behaviour inside a native form sheet, which avoids the
keyboard itself, is not verified; needs `.native` / `.web` files, the web side being today's code.

### 5.5 Authored animations: Lottie, Rive, and what to use instead
- lottie-react-native: SDK 58 pin ~7.5.0 (latest 7.5.3, 23 Dec 2026); the web needs a second peer
  (`@lottiefiles/dotlottie-react`). The Expo docs page for it returned 404: not verified.
- @rive-app/react-native 0.5.20 (26 Nov 2026) is Rive's recommended runtime; it needs react-native-nitro-modules
  (>= 0.36.2 on RN 0.87+), which is not in Expo's bundled list; pre-1.0. `rive-react-native` 9.8.6 is the legacy one.
- Both need files made in an authoring tool, and D-10 allows only original or openly licensed art with a recorded
  licence. There is no designer in the loop. Verdict: 3.0.
- For 2.0, draw the few signature moments in code: react-native-svg + Reanimated (section 4), and SF Symbol effects
  through expo-symbols 58.0.5, which is installed and exposes `animationSpec` with effect and variable-colour options
  (`expo-symbols/build/SymbolModule.types.d.ts:61-165`), with Lucide as the still web fallback.

### 5.6 moti, @gorhom/bottom-sheet, react-native-screen-transitions, Skia
- moti 0.30.0: last publish 29 Jan 2025; README says "powered by Reanimated 3". Avoid.
- @gorhom/bottom-sheet 5.2.14: last publish 9 May 2026. Avoid; native sheets (5.2).
- react-native-screen-transitions 4.2.0 (10 Nov 2026): JS-driven screen transitions on Reanimated; needs
  react-native-teleport. It would replace the system push the motion spec keeps. 3.0 at most.
- @shopify/react-native-skia 2.14.0 (SDK 58 pin): a large native library for shaders and canvas drawing. No 2.0
  moment needs it once SVG + Reanimated exist. 3.0.

### 5.7 React Native's own Animated in 0.88
- 0.88 (19 Oct 2026) changes one thing for Animated: `addListener` fires again for natively driven derived values.
- The Shared Animation Backend, which lets the native driver animate layout props (size, position, flex, margin,
  padding, gap), came as experimental in 0.85 and is on by default only in 0.89 (9 Dec 2026). On 0.88 it needs the
  experimental release level. So on SDK 58, Animated cannot move height or width off the JS thread; Reanimated can.
- Keep Animated as the legacy engine. Revisit when the SDK moves to RN 0.89.

## 6. Recommended stack

| Module or capability | Version for SDK 58 | New arch | Web | Cost | Maintenance | Verdict |
|---|---|---|---|---|---|---|
| react-native-reanimated | 4.7.1 (2 Oct 2026; 4.7.2 exists, 17 Nov) | required | yes, JS | +1.07 MB iOS bytecode, +0.72 MB web JS, +2.4 MB heap; phone start-up not known | active (4.9.0 on 23 Dec 2026) | adopt now |
| react-native-worklets | 0.13.3 (15 Dec 2026; installed 0.13.0) | required | yes | counted above | active | adopt now |
| gesture-handler 3 hook API | 3.3.0 (11 Sep 2026; latest 3.5.2) | yes | yes | none new | active | adopt now |
| CSS transitions, keyframes, layout animations | part of 4.7.1 | yes | yes (no entering springs) | none new | - | adopt now |
| expo-router `Link.AppleZoom` | 58.0.35, iOS 18+ | yes | no (plain push) | none | Expo | adopt now |
| Native form-sheet detents | react-native-screens 4.31.0 | yes | web modal | none | active | adopt now |
| expo-symbols effects, SVG + Reanimated | 58.0.5, svg 15.16.0 | yes | Lucide / SVG | none | Expo | adopt now |
| react-native-keyboard-controller | 1.22.7 | yes (Fabric since 1.2.0) | no | new pod, size not published | active | adopt later in 2.0 |
| `Link.Preview`, `Link.Menu` | 58.0.35, iOS | yes | no | none | Expo | adopt later in 2.0 |
| Reanimated shared element transitions | flag off in 4.7.1 | yes | no | - | experimental until 4.8 | 3.0 |
| Reanimated 4.8+ / RN 0.89 animation backend | with SDK 59 | - | - | - | - | 3.0 |
| lottie-react-native / @rive-app/react-native | ~7.5.0 / 0.5.20 | yes | Lottie with extra peer; Rive not stated | new pods | active | 3.0 |
| @shopify/react-native-skia | 2.14.0 | yes | CanvasKit | large | active | 3.0 |
| react-native-ease | 0.10.0 | required | limited | small | young | avoid (plan B) |
| moti, @gorhom/bottom-sheet | 0.30.0, 5.2.14 | - | - | - | stale | avoid |

Suggested order of work (three build sessions after one plan session):
1. Engine in: steps 3.1 to 3.9, the kit, the five existing pieces moved behind it, both measurements. Simulator and
   web are enough until the native batch.
2. Gestures and lists: swipe row v2, hold ring, layout transitions, reorder, chart scrub, tickers.
3. Signature and navigation: zoom transitions, sheet detents, SVG moments, symbol effects, keyboard controller.

Build advice: the engine itself can be developed on today's dev build. A new TestFlight build is needed once, for the
native batch (Worklets 0.13.3, keyboard-controller, and the other agents' modules), then again only if that batch
changes. Screens to look at on the phone: Today (ring, cards, hold), a case page (ticks, fold, swipe, reorder), Log
history (swipe, trash, Undo), Capture sheet with the keyboard up, quick log number fields, Library card to drug page.

## 7. Owner steps

1. Confirm the new decision: Reanimated 4.7.x allowed inside `components/motion/` only; D-97 and program rule 6
   superseded; go rule for the phone measurement (proposed: within +100 ms cold start and +1.2 MB bytecode).
2. Choose the web default: same engine on the web (recommended) or `legacy` on the web.
3. Choose the runtime version policy before the native batch: `fingerprint` (recommended) or a hand-bumped string.
4. Install two `preview` builds (engine legacy, engine reanimated) on one phone for the cold-start measurement.
5. On the TestFlight build: feel the swipe, hold and tick haptics; check the Capture sheet with the keyboard; check
   that the app-lock cover still appears at once.

## 8. Not verified

- Start-up cost of Reanimated on a phone (no published figure; no local phone measurement).
- That the EAS-built binary links RNReanimated and RNWorklets (only the local Podfile.lock was read).
- That Metro prunes an unused engine file when the switch is an inlined env constant (use the resolver, then check
  the bundle bytes).
- Reanimated's JS-to-native version mismatch check at start-up (from memory).
- keyboard-controller inside a native form sheet, and on RN 0.88 specifically (its table ends at "1.18.0+ | 0.81.0+").
- `Link.AppleZoom` under Reduce Motion and with the app-lock cover.
- Lottie's Expo SDK 58 docs page (404); gesture-handler's installation docs page (empty response; facts taken from
  the installed source instead).
- Binary size of keyboard-controller, Lottie, Rive and Skia.

## 9. Sources

- Reanimated compatibility: https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/
- Reanimated feature flags: https://docs.swmansion.com/react-native-reanimated/docs/guides/feature-flags/
- Reanimated web support: https://docs.swmansion.com/react-native-reanimated/docs/guides/web-support/
- Reanimated performance: https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/
- Reanimated accessibility: https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility/
- Reanimated CSS transitions: https://docs.swmansion.com/react-native-reanimated/docs/css-transitions/transition-property/
- Reanimated CSS animations: https://docs.swmansion.com/react-native-reanimated/docs/css-animations/animation-name/
- Reanimated entering and exiting: https://docs.swmansion.com/react-native-reanimated/docs/layout-animations/entering-exiting-animations/
- Reanimated shared element transitions: https://docs.swmansion.com/react-native-reanimated/docs/shared-element-transitions/overview/
- Gesture-handler and Reanimated: https://docs.swmansion.com/react-native-gesture-handler/docs/fundamentals/reanimated-interactions/
- Expo SDK 58 Reanimated: https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/
- Expo SDK 58 gesture-handler: https://docs.expo.dev/versions/v58.0.0/sdk/gesture-handler/
- Expo SDK 58 keyboard-controller: https://docs.expo.dev/versions/v58.0.0/sdk/keyboard-controller/
- Expo SDK 58 router Link: https://docs.expo.dev/versions/v58.0.0/sdk/router/link/
- EAS Update runtime versions: https://docs.expo.dev/eas-update/runtime-versions/
- React Native 0.85: https://reactnative.dev/blog/2026/04/07/react-native-0.85
- React Native 0.88: https://reactnative.dev/blog/2026/10/19/react-native-0.88
- React Native 0.89: https://reactnative.dev/blog/2026/12/09/react-native-0.89
- keyboard-controller install and compatibility: https://kirillzyusko.github.io/react-native-keyboard-controller/docs/installation , https://kirillzyusko.github.io/react-native-keyboard-controller/docs/guides/compatibility , https://github.com/kirillzyusko/react-native-keyboard-controller
- react-native-ease: https://github.com/AppAndFlow/react-native-ease
- Rive React Native: https://rive.app/docs/runtimes/react-native/react-native
- moti: https://github.com/nandorojo/moti
- npm registry, read with `npm view <pkg> version time peerDependencies` on 24 Dec 2026.
