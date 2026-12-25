# Gas 2.0: motion, touch and haptics (audit, the Reanimated decision, and a specification)

Planning report, 24 Dec 2026. Read-only: no file in the repository was changed, nothing was built, exported or run on
a simulator. Paths are relative to the repository root unless they start with `/`.

Where this file is: plan mode allowed one writable file, so the full report is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/cross-motion-interaction.md` (only the empty folder was made
there, before plan mode was announced).

## 0. One-screen summary

- **What exists is correct but thin.** 9 animated things, all `Animated.timing`, all opacity or transform, all with a
  Reduce Motion path. No spring, no `Easing`, no `LayoutAnimation`, no exit animation anywhere in `expo/app`,
  `expo/components`, `expo/features`.
- **The control used most has no animated press.** The kit `Button` (427 `<Button` or `<AsyncButton` uses outside `/appstore`) swaps opacity
  instantly (`expo/components/ui/Button.tsx:173`). The animated press, `PressableScale`, is at 12 JSX sites.
- **The core loop jumps in seven places:** tick, section open and close (height), question advance, stage switch,
  toast exit, Skeleton to content, and every filing step. Section 5 lists each with `file:line`.
- **Charts and progress are static.** Today's ring and week bars, the weekly-review bars and the Progress cards are
  drawn at their final value (`expo/features/today/TodayCharts.tsx:28-95`).
- **Reanimated: keep it out for V2.** It is installed (4.7.1, worklets 0.13.0), compatible with RN 0.88, and its
  native pods are already in the local iOS build. Lifting the rule costs about 1.0 MB of start-up bytecode (measured,
  B-06i), touches five pinned test assertions and two program rules, and arrives after the feature freeze. Of the 12
  named motions below, 10 need only transform and opacity on the native driver; one (Fold) uses `LayoutAnimation`
  and one (the swipe row) stays JS-driven. A tripwire for changing this is in 7.6.
- **The specification (section 8)** names 12 motions, 3 curves, 3 springs, a choreography for capture → case assembles
  → tick → section completes → log → count → file, one calm celebration (Filed), a haptic map with two additions, a
  Reduce Motion equivalent for each motion, and a list of what never animates.
- **Two pinned tests stand in the way and must go through the program's §4.4 table procedure, not around it:**
  `tests/motion.test.ts:34-41` (the token list) and `tests/case-view.test.ts:112` (no height animation in
  `ChecklistSection.tsx`). The haptic additions need no new kind, so `tests/haptics.test.ts:105-124` stays as it is.
- **None of it can be judged from screenshots.** I looked at 15 PNGs for layout context; they are stills. Feel needs a
  phone (ops/TESTFLIGHT-REVIEW.md rows 212, 221, 293 are still the open device checks).

## 1. What was read and looked at

Code (read in full): `expo/components/ui/MotionStack.tsx`, `PressableScale.tsx`, `Toast.tsx`, `Skeleton.tsx`,
`Appear.tsx` (Appear, Rise, Notice, Accordion, AsyncButton), `useReducedMotion.ts`, `Check.tsx`, `Segmented.tsx`,
`Symbol.ios.tsx`, `Symbol.tsx`; `expo/components/flow/SwipeRow.tsx`, `SectionMotion.tsx`, `Rail.tsx`,
`ChecklistSection.tsx`, `TodoItem.tsx`; `expo/features/caseMotion.ts`, `useSheetGesture.ts`, `Pressable.tsx`;
`expo/services/haptics.ts`, `expo/utils/hapticRules.ts`; `expo/metro.config.js`, `expo/shims/notInstalled.js`;
`expo/app/_layout.tsx`, `expo/app/(tabs)/_layout.tsx`, `expo/components/shell/NativeShellTabs.ios.tsx`;
`expo/tests/metro-reanimated.test.ts`, `reduced-motion.test.ts`, `motion.test.ts`, `haptics.test.ts`;
`ops/design/MOTION-HAPTICS.md`; `ops/prompts/ULTRACODE-PROGRAM.md` §3 and §5; `ops/v3/fable/04-DESIGN-SYSTEM.md` §2.7
and §2.8. Parts of `features/CaseSections.tsx`, `features/LogFlow.tsx`, `features/CaseEditorSheet.tsx`,
`features/today/TodayCharts.tsx`, `features/log/MinimumCard.tsx`, `features/log/Receipt.tsx`,
`features/FavoriteIcon.tsx`, `app/file/[id].tsx`. `ops/LEDGER.md` and `ops/DECISIONS.md` by `rg` only.

Screenshots viewed (stills, synthetic data):

| PNG | What it told me |
|---|---|
| `scratch/ultracode/s5/native/end/pro_light_default_case-case-demo-lap-chole.png` | Case page: stage control, rail, tick boxes, pinned "Case done · log it" |
| `scratch/ultracode/s5/native/end/se_dark_default_case-case-demo-lap-chole.png` | Same on SE, dark: the pinned bar covers the first checklist line |
| `scratch/ultracode/s5/native/end/pro_light_default_today.png` | Today: Pace ring 87%, week bars, Log badge on the Liquid Glass tab bar |
| `scratch/ultracode/s5/native/end/pro_light_largest_today.png` | Largest text: any motion must not depend on a fixed row height |
| `scratch/ultracode/s5/native/end/pro_dark_default_log.png` | Log: Cases / Progress segmented control, folds, pinned Log a case |
| `scratch/ultracode/s5/native/end/pro_light_default_capture.png` | Capture: the native form sheet with a grabber |
| `scratch/ultracode/s5/native/end/pro_dark_default_log?wrap=1.png` | Wrap up: a drawn sheet with a text "Expand" button, no grabber |
| `scratch/ultracode/s5/native/end/se_dark_default_or-crisis-mh.png` | Crisis page in OR-dim: step cards, acknowledgement box |
| `scratch/ultracode/s10/shots/sheet-f.png` | Nine states side by side, default and largest text |
| `scratch/ultracode/s10/shots/p2.png` | Drug page: dose numerals, source line, star in the bar |
| `scratch/ultracode/s6/shots/native/s7/sheet3.png`, `sheet5.png` | OR tab locked state, two crisis pages, Plan hero |
| `scratch/ultracode/s6/shots/native/s7/progress.png` | Only the system Touch ID prompt (no Progress content visible) |
| `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/weekly-review__promax__light.png` | Weekly review: seven bars, count rows |
| `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/tool-local-max__se__dark.png` | Tool page: the pinned result line "Enter each value; the result shows here." |

Not done, and why: no animation was watched running (plan mode, no simulator); no frame rate was measured; the
TestFlight binary was not inspected, so "the native Reanimated code is in the shipped build" is inferred from the local
`expo/ios/Podfile.lock`, which is git-ignored and generated by prebuild.

## 2. Every animation today

`metrics.motion` is `{ pressMs: 90, settleMs: 160, expandMs: 200, fillMs: 240, staggerMs: 60, foldDelayMs: 600 }`
(`expo/constants/theme.ts:110`, pinned by `expo/tests/motion.test.ts:34-41`).

No call passes an `easing`, so every timing below runs React Native's default `Easing.inOut(Easing.ease)`
(https://reactnative.dev/docs/animated: "Default is `Easing.inOut(Easing.ease)`"). `rg "Easing"` over `app`,
`components`, `features`, `services`, `utils`, `constants` returns nothing. The design system asks for ease-out on
`settle` and `fill` (`ops/v3/fable/04-DESIGN-SYSTEM.md:160-162`); that was never wired.

| # | Motion | Where (code) | What moves | Duration | Curve | Driver (iOS / web) | Reduce Motion |
|---|---|---|---|---|---|---|---|
| 1 | Stack push and pop | `components/ui/MotionStack.tsx:48`, `app/appstore/_layout.tsx:59` | Native slide | system | system | native | `animation: "none"` |
| 2 | Capture form sheet | `app/_layout.tsx:55-62` (`presentation: "formSheet"`, grabber, detents `[1]`) | Native sheet | system spring | system | native | system |
| 3 | RN `Modal` sheets | `features/CaseEditorSheet.tsx:517` (transparent, `slide`), `components/ui/InfoSheet.tsx:26-27` and `features/welcome/FirstRunSheet.tsx:168-169` (`pageSheet`, `slide`), `features/BlockImages.tsx:125` (`fade`) | Native modal | system | system | native | `animationType: "none"` |
| 4 | `PressableScale` | `components/ui/PressableScale.tsx:42-53`; used by Chip, Row, Segmented, CaseCard, Toast buttons, LogConfirmCard (12 JSX sites) | Opacity 1 → 0.75; with `scale`, 1 → 0.97 | 90 ms in and out | default inOut | native / JS | duration 0 |
| 5 | `Appear` | `components/ui/Appear.tsx:29-44`; opened Accordion (`:231`, `:273`), `Notice appear` (20 sites found by `rg`), CaseList, MinimumCard "What fills", CitationPanel, Plan | Opacity 0 → 1 | 160 ms | default inOut | native / JS | set to 1 |
| 6 | `Rise` | `components/ui/Appear.tsx:52-75`; one use, `components/flow/LogConfirmCard.tsx:117` ("Counts toward") | Opacity 0 → 1 and 6 pt up | 160 ms | default inOut | native / JS | set to 1 |
| 7 | `Toast` entrance | `components/ui/Toast.tsx:61-72` | Opacity 0 → 1 | 160 ms | default inOut | native / JS | set to 1 |
| 8 | `TurnChevron` | `components/flow/SectionMotion.tsx:16-36`; `ChecklistSection.tsx:111` | Rotate 0 → 180° | 200 ms | default inOut | native / JS | set at once |
| 9 | `RailFill` | `components/flow/SectionMotion.tsx:43-65`; `Rail.tsx:44` | `scaleY` from old/new fraction to 1, origin bottom | 240 ms | default inOut | native / JS | set to 1 |
| 10 | `Assemble` | `components/flow/SectionMotion.tsx:72-91`; `features/CaseSections.tsx` (one-shot, `caseMotion.ts:50-76`) | Opacity 0 → 1 per section, delay index × 60 ms (no cap) | 160 ms each | default inOut | native / JS | opaque at once |
| 11 | Section fold delay | `features/CaseSections.tsx:206-222` | Nothing moves: a finished section stays open 600 ms, then is removed | 600 ms timer | none | JS timer | folds at once |
| 12 | `SwipeRow` | `components/flow/SwipeRow.tsx:33-56` | Row `translateX` follows the finger; panel opacity 0 → 0.6 → 1 to the 72 px threshold; settle back | settle 160 ms | default inOut | **JS on both** (`useNativeDriver: false`, `:39`) | settle 0 ms |
| 13 | v1 crisis card press (D-12, kept) | `app/appstore/crisis/index.tsx:35-50` | Scale 1 → 0.96 → 1 | 60 ms in, 100 ms out | default inOut | native | none |
| 14 | Sliders | `components/ui/AdaptiveSlider.tsx` | Thumb follows the finger | live | none | native control | same |

Not animations, but they read as feedback: instant pressed opacity through a style function, 48 matches of `pressed ?` or
`pressed &&` in about 29 files outside `/appstore` (kit `Button.tsx:173`, `Check.tsx:69`, `TodoItem.tsx:97`, `QuestionCard.tsx:146`,
`ChecklistSection.tsx:93`, `ToolChip.tsx:76`, `NumberChip.tsx:113`, `DeepDive.tsx:44`, `FavoriteIcon.tsx:67`).

Absent everywhere: `Animated.spring`, `Animated.sequence`, `Animated.loop`, `LayoutAnimation`, any exit animation,
any SF Symbol effect (`Symbol.ios.tsx:16-23` passes no `animationSpec`), any animated SVG.

## 3. Every haptic today

One service, five UIKit patterns (`expo/services/haptics.ts:14-29`), one pure table of eleven events
(`expo/utils/hapticRules.ts:11-43`). Silent on the web, when the Haptics preference is off, and whenever iOS itself
suppresses the Taptic Engine (Low Power Mode, camera, dictation: https://docs.expo.dev/versions/latest/sdk/haptics/).

| Event | Pattern | Call sites |
|---|---|---|
| `caseSaved` | Success notification | `app/board.tsx:81`, `app/(tabs)/today/index.tsx:448`, `features/LogFlow.tsx:173`, `features/SiriInbox.tsx:160`, `features/review/FinishChips.tsx:48`, `features/log/WrapUp.tsx:107`, `features/log/LogTodayButton.tsx:91`, `features/log/quickLogState.ts:203,235,253,299` |
| `caseImported` | Success | `features/CaseImport.tsx:417` |
| `caseFiled` | Success | `app/file/[id].tsx:468` |
| `caseUndone` | Warning notification | `app/(tabs)/today/index.tsx:471`, `features/log/quickLogState.ts:314` |
| `filingMismatch` | Warning | `app/file/[id].tsx:654` (only a real read-back mismatch, `hapticRules.ts:54-60`) |
| `saveFailed` | Error notification | 15 sites: `components/ui/Appear.tsx:325` (every `AsyncButton`), CaptureSheet `:155,:427`, Today `:445,:468`, LogFlow `:199`, FavoriteIcon `:56`, AddToCase `:101,:187`, CaseHistory `:35`, usePageState `:30`, DoseToNotes `:119`, CaseNotes `:102`, WrapUp `:118`, useNotMine `:28`, quickLogState `:227,:318` |
| `answerChosen` | Selection | `features/LogFlow.tsx:114,120`, `features/log/WrapUp.tsx:134,249` |
| `sectionComplete` | Light impact | `features/CaseSections.tsx:216` |
| `caseBuilt` | Light impact | `features/capture/CaptureSheet.tsx:412` |
| `templateSaved` | Light impact | `features/log/quickLogState.ts:188` |
| `draftSaved` | Light impact | `features/log/quickLogState.ts:245`; also the favourite star, `features/FavoriteIcon.tsx:54` |
| v1 screens (D-12, their own calls) | Light, Medium, Heavy impact | 10 calls in `app/appstore/*` (Heavy on the v1 crisis list card, `app/appstore/crisis/index.tsx:55`; Medium on the v1 protocol page, `[protocolId].tsx:64`) |

No haptic, on purpose: any Gas 2.0 crisis page (`tests/haptics.test.ts:82-91` greps `app/(tabs)/or/crisis`), a
checklist tick, filters, tabs, navigation (`ops/design/MOTION-HAPTICS.md:48-49`).

Document drift: `ops/design/MOTION-HAPTICS.md` §2 lists rows 1, 4 (as "no animation"), 5, 13, 14 only and §3 lists six
events; rows 6 to 12 above and five events (`answerChosen`, `sectionComplete`, `caseBuilt`, `filingMismatch`, the
star's `draftSaved`) are missing. `04-DESIGN-SYSTEM.md:176` says a built case plays Success; the code plays Light and
a test pins it (`tests/haptics.test.ts:96-97`).

## 4. Touch and gesture as built

| Thing | How | Evidence |
|---|---|---|
| Every tap | One wrapper refuses a bounced second tap | `features/Pressable.tsx:10-28`, `app/_layout.tsx:105-110` |
| Swipe on rows | `PanResponder` + JS-driven `Animated`; a sideways drag past 72 px runs the action on release; each action has a tap twin | `components/flow/SwipeRow.tsx:42-56`; ledger S-052, Y-11c |
| Long press | Hold to edit a to-do (500 ms), Repeat last on Today (600 ms via `Button`), templates, stepper repeat | `TodoItem.tsx:94-96`, `Button.tsx:153-154`, `today/index.tsx:500`, `features/log/Shortcuts.tsx:75,97`, `AdaptiveSlider.tsx:140-141` |
| Sheet dismissal | Native swipe on the capture form sheet, switched off while a save runs | `features/useSheetGesture.ts:10-18` |
| Back swipe | Native; off where a screen supplies its own Back | `components/ui/index.tsx:330` |
| Pull to refresh | Native `RefreshControl` | `components/ui/index.tsx:470` |
| Tab bar | Native `UITabBarController`, Liquid Glass, badge, bottom accessory "In room · …" | `components/shell/NativeShellTabs.ios.tsx:84-106` |
| gesture-handler | Only `GestureHandlerRootView` at the root; no `Gesture.*`, no RNGH component | `app/_layout.tsx:2,110` |

Gaps: the swipe has no threshold feedback (no haptic, no change in the label when the action arms), settles on a fixed
160 ms timing that ignores release velocity, and the deleted row vanishes with no collapse. The Wrap up sheet has a
text "Expand" button where a native sheet would have detents and a grabber
(`scratch/ultracode/s5/native/end/pro_dark_default_log?wrap=1.png`). gesture-handler 3.3.0 ships no swipeable that
works without Reanimated (`expo/node_modules/react-native-gesture-handler/src/components/` has only
`ReanimatedSwipeable`).

## 5. Screens with no motion, and state changes that jump

Screens whose only motion is the native push and an instant or 90 ms pressed opacity: Today, Plan (one `Appear`),
OR index, OR tools, every Library list and detail page (drug, setup, block, lab), every tool page, Progress (one
`Appear` in "What fills"), weekly review, Preferences, board, attending card, rotations, account, the filing screen,
both crisis screens (by design).

Jumps, in the order of the core loop:

| # | Change | What happens now | Evidence |
|---|---|---|---|
| J1 | Capture builds a case | The sheet's button goes disabled; the route is replaced; the sections fade in only when exactly one case was built | `features/capture/CaptureSheet.tsx:413` (`items.length === 1`), `SectionMotion.tsx:72-91` |
| J2 | Tick a to-do | The 28 pt box switches from outline to filled teal and the check mark is mounted in one frame; the text colour switches to muted in the same frame | `components/flow/TodoItem.tsx:99-112`, `:68` |
| J3 | Open a section or accordion | The page height jumps to its full size at once; only the new content's opacity fades | `components/ui/Appear.tsx:231,273`; `ChecklistSection.tsx:12-16` ("No height animation") |
| J4 | Close a section | Content is unmounted in one frame; everything below jumps up | same (`{open && <Appear …>}`) |
| J5 | A section completes | Rail turns the success colour in one frame, 600 ms hold, then J4 | `ChecklistSection.tsx:59-61,75`; `CaseSections.tsx:206-222` |
| J6 | Stage switch Prep / In room / Log, and Cases / Progress | The lifted segment jumps; the page body is replaced in one frame | `components/ui/Segmented.tsx:95`; `features/case/CasePage.tsx:143-156` |
| J7 | Log questions | An answered question is replaced by the next in one frame (the design system promised "the answered question slides away and the next one rises", `04-DESIGN-SYSTEM.md:166-168`) | `components/flow/QuestionCard.tsx` and `features/LogFlow.tsx:290-305` contain no `Animated`, `Appear` or `Rise` |
| J8 | Saved receipt | The toast fades in; it leaves by unmounting | `components/ui/Toast.tsx:61-72` (entrance only) |
| J9 | Counts after a log | Progress bars, the Pace ring and week bars are drawn at the new value; numbers are replaced | `features/today/TodayCharts.tsx:44-56,78-90` |
| J10 | Filing steps (open → filled → submitted → filed) | Notices and the status line are replaced in place with no `appear`; the Filed state holds 1,200 ms and then the next case opens | `app/file/[id].tsx:167-168,416-440,931-986` |
| J11 | Loading → loaded | Skeleton bars are replaced by content in one frame | `app/(tabs)/plan/index.tsx:201`, `app/(tabs)/today/index.tsx:274` |
| J12 | Favourite star | Outline to filled in one frame after the write | `features/FavoriteIcon.tsx:70-76` |
| J13 | Tool result | The pinned result line changes text in one frame (correct for a clinical number; see 8.11) | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/tool-local-max__se__dark.png` |
| J14 | Swipe delete | The row slides back to 0 while it is removed | `components/flow/SwipeRow.tsx:49-54` |

## 6. Reduce Motion as built

One hook (`components/ui/useReducedMotion.ts`), starting at "reduced" until the system answers and caching the answer.
Two source tests hold every `<Stack>` and every file that calls `Animated.timing|spring|decay|loop|sequence`,
`LayoutAnimation.` or Reanimated's `withTiming|withSpring|entering=|exiting=` to it
(`tests/reduced-motion.test.ts:27-45`). Each of the eight animated components repeats the same branch by hand
(`if (reduced) { value.setValue(final); return; }`, or a duration of 0). This is sound; the cost is eight copies of
one idea.

## 7. The Reanimated question

### 7.1 Why it was stubbed

Ledger row B-06i (`ops/LEDGER.md:1144`, commit `2be13c6`), found during the SDK 55 → 58 upgrade. From SDK 56,
expo-router brings in react-native-reanimated and react-native-worklets, and gesture-handler then loads both at
start-up through optional `require`s (`reanimatedWrapper.ts:104,112`, `ReanimatedNativeDetector.tsx:21`) although Gas
used neither. Measured in that row, SDK 58:

| Measure | With Reanimated loaded | With the stub | Change |
|---|---|---|---|
| iOS Hermes bytecode | 9,725,981 bytes | 8,651,694 bytes | −1,074,287 (−11.0%) |
| Reanimated + Worklets source in the bundle | 1,025 KB | 0 | |
| Web JS | 6,104,245 bytes | 5,384,634 bytes | −719,611 |
| Web Today first content, median, 4× CPU throttle | 1,561 ms | 1,473 ms | −88 ms (S-052 puts the noise near 400 ms) |
| JS heap (web) | 22.0 MB | 19.6 MB | −2.4 MB |

Start-up on a phone was never measured (ops/TESTFLIGHT-REVIEW.md row 212 is open).

`ops/DECISIONS.md` has no entry about it (`rg "B-06i|[Rr]eanimated|worklets" ops/DECISIONS.md` returns nothing). The
rule lives in the ledger row, in `ops/prompts/ULTRACODE-PROGRAM.md:429` (rules block, item 6: "Never import
react-native-reanimated (metro.config.js stubs it; the screen goes blank)") and in the reviewer's brief (`:262`).
D-58 says "Prefer … purposeful motion" and does not name a library.

One correction to the rule's wording, from reading `expo/metro.config.js:16-19`: only requests that come **from inside
gesture-handler** resolve to the throwing shim. A direct `import … from "react-native-reanimated"` in app code would
resolve to the real package (the test says so: `tests/metro-reanimated.test.ts:33-37`). What blanked the case page in
S-052 was importing gesture-handler's `ReanimatedSwipeable`, whose own imports hit the shim (`ops/LEDGER.md:349`).
Whether a direct import renders correctly is not verified: nothing was run.

### 7.2 What is installed

| Package | Version in `expo/node_modules` | How it got there |
|---|---|---|
| react-native-reanimated | 4.7.1 | Pinned in `expo/package.json` `overrides`; peer of `react-native-drawer-layout@4.2.14` (required) and of `expo-router@58.0.35` (optional). Not in `dependencies` |
| react-native-worklets | 0.13.0 | Pinned in `overrides`; peer of Reanimated 4.7.1 (`0.13.x`), optional peer of `expo-modules-core@58.2.3` |
| react-native-gesture-handler | 3.3.0 | Direct dependency |
| react-native-screens | 4.31.0 | Direct dependency |
| expo-symbols / expo-haptics / expo-glass-effect | 58.0.5 / 58.0.8 / 58.0.6 | Direct, direct, transitive |
| Not installed | `expo-blur`, `expo-linear-gradient`, `@shopify/react-native-skia`, `lottie-react-native`, `react-native-keyboard-controller` | |

Compatibility: `expo/node_modules/react-native-reanimated/compatibility.json` lists 4.7.x for React Native 0.86, 0.87
and 0.88 with worklets 0.13.x; the published table agrees and adds that Reanimated 4 "works only with the React Native
New Architecture" (https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/). Gas has
`"newArchEnabled": true` (`expo/app.json:13`). Current upstream is 4.10.x with worklets 0.16.x (same page), so the pin
is three minors behind.

Native side: the local `expo/ios/Podfile.lock` already has `RNReanimated (4.7.1)` and `RNWorklets (0.13.0)`, and
`RNGestureHandler (3.3.0)` depends on `RNWorklets (>= 0.8.0)` (lines 2112-2136, 2335). So in that build the native
code is linked and only the JavaScript is missing. Babel: `babel-preset-expo` adds the worklets plugin by itself when
`react-native-worklets/plugin` resolves (`expo/node_modules/babel-preset-expo/build/configs/expo.js:104-110`), so it is
already running on every file today.

### 7.3 What lifting the rule would cost

| Cost or risk | Size | Evidence |
|---|---|---|
| Start-up bytecode | About +1.07 MB (+12% on today's stubbed size) if gesture-handler's integration is restored; less if only app code imports Reanimated (not measured) | B-06i |
| Start-up time on a phone | Unknown | Row 212 open |
| Pinned assertions to change through §4.4 | 5: `tests/today-screen.test.ts:134`, `tests/motion.test.ts:104`, `tests/keyboard-reveal-s138.test.ts:306`, `tests/capture-when-u32.test.ts:211`, `tests/swipe-row.test.ts:49`; plus `tests/metro-reanimated.test.ts` if the stub goes | `rg "doesNotMatch\([^)]*reanimated" expo/tests` |
| Program rules to change | Rules block items 5 (no new dependency) and 6, and the reviewer brief | `ULTRACODE-PROGRAM.md:427-430,262` |
| Two animation systems | Eight components on `Animated`, new ones on shared values; Reduce Motion would need a second path beside the one hook | section 6 |
| Web gate | The automated gate runs on the web export; Reanimated's web path is a different implementation and adds to web JS | B-06i web numbers |
| A split state | With the stub kept and app code importing Reanimated, gesture-handler believes Reanimated is absent while it is present. Fine for plain animations, unusable for UI-thread gestures, and a trap for the next model | `metro.config.js:6-11` |
| Timing | Feature freeze after session 7 (`ULTRACODE-PROGRAM.md:613`); a new animation runtime is not a wrap-up change | |

### 7.4 What only Reanimated would give

1. Gestures and their animation entirely on the UI thread (a swipe that cannot stutter when JavaScript is busy).
   React Native's own `Animated.event` on the native driver "does not work with `PanResponder`"
   (https://reactnative.dev/docs/animations).
2. Declarative enter, exit and layout transitions per component, including exit animations of unmounting views.
3. Animated layout properties (height, width) and text without a JavaScript frame loop.

### 7.5 What can be done to a very high standard without it

| Need | Tool | Note |
|---|---|---|
| Press, fade, rise, pop, rotate, slide, fill | `Animated.timing` / `Animated.spring` with `useNativeDriver: true` | The native driver animates "non-layout properties: things like `transform` and `opacity`" (https://reactnative.dev/docs/animations). `Animated.spring` takes stiffness, damping and mass and "uses an analytical spring model" (https://reactnative.dev/docs/animated) |
| Height changes: fold, unfold, a deleted row collapsing, a notice pushing content down | `LayoutAnimation.configureNext` just before the state change | "On the New Architecture, layout animations are enabled automatically" (https://reactnative.dev/docs/layoutanimation). It is global to the next layout pass and "provides much less control than `Animated`", so it is used only at four named places. The program already allows it (rule 6: "Use RN Animated, LayoutAnimation with useReducedMotion") and `tests/reduced-motion.test.ts:38` already polices it |
| Sheets | Native form sheet with detents (`sheetAllowedDetents: number[] \| 'fitToContents'`, `sheetGrabberVisible`, `sheetInitialDetentIndex`, `sheetExpandsWhenScrolledToEdge`, `sheetCornerRadius`: `expo/node_modules/expo-router/build/react-navigation/native-stack/types.d.ts:661-727`) | Already used for `/capture` |
| Navigation | Native push; `animation: 'fade'` for a few modal-like routes | System timing and gestures for free |
| Icon feedback | `SymbolView` `animationSpec` with `bounce`, `pulse` or `scale`, iOS only (`expo/node_modules/expo-symbols/build/SymbolModule.types.d.ts:61-133`; https://docs.expo.dev/versions/latest/sdk/symbols/) | Three effect types only; `repeating` must stay false |
| Swipe rows | `PanResponder` as now, with a spring settle that takes the release velocity, an armed state at the threshold and a collapse on delete | JS-driven; acceptable on a light screen, to be checked on a phone (7.6) |
| Ring and bars | Bars as `View`s with native `scaleY`; the 36 pt ring by a JS-driven `strokeDasharray` for 240 ms, or drawn at its value | A 240 ms JS-driven change of one SVG attribute is small; not measured |

Not recommended although available: the Apple zoom transition (`Link.AppleZoom`). Expo documents it as "an alpha API",
says to avoid it between screens that have a header, and reports a delay of about one second on open or dismiss from
an upstream issue (https://docs.expo.dev/router/advanced/zoom-transition/). Gas uses native headers on every pushed
screen. Also not available: animated SF Symbols in the native tab bar (the native-tabs page describes no such API,
https://docs.expo.dev/router/advanced/native-tabs/).

### 7.6 Decision

**Keep Reanimated out for the rest of V2.** The measured cost is certain, the feel benefit is confined to two places
(swipe rows and interruptible height), the rule change would land after the freeze, and the specification below
reaches every moment of the core loop with tools already in the bundle.

**Tripwire (needs an owner decision: program rules 5 and 6, ledger B-06i; no D-nn exists).** Reopen the question if a
phone check of row 293 plus the new fold shows visible stutter (a 120 fps screen recording with two or more
consecutive dropped frames during a swipe or a fold on the oldest supported phone). If reopened, do it whole: remove
the Metro stub, add both packages to `dependencies`, move `SwipeRow` to `ReanimatedSwipeable`, measure cold start on a
phone before and after, and change the five pinned assertions through §4.4. Do not take the half step of importing
Reanimated from app code while the stub stays.

**For 3.0:** put the question in `ops/v3/PLAN-INBOX/` with the phone cold-start number as its entry condition.

## 8. Motion and haptics specification ("Flowline motion")

### 8.1 Principles

1. **Motion explains one change.** Where something came from, where it went, or that a write succeeded. (HIG: "Add
   motion purposefully, supporting the experience without overshadowing it",
   https://developer.apple.com/design/human-interface-guidelines/motion.)
2. **Never wait for it.** No tap is blocked by an animation; every animation can be overtaken by the next tap. (HIG:
   "don't make people wait for an animation to complete before they can do anything".)
3. **Short.** Feedback near 100 ms, changes of a region 160 to 240 ms, one celebration up to 480 ms. (NN/g: "the
   duration of most animations should be in the range of 100–500 ms"; feedback "roughly 100 ms"; exits shorter than
   entrances, https://www.nngroup.com/articles/animation-duration/.)
4. **Ease out to arrive, ease in to leave.** (NN/g: "Most frequently, you'll want to use an ease-out animation".)
5. **A number is never shown at a value it never had.** No count-up through intermediate values for doses, results or
   case counts; a changed number is replaced with a short rise.
6. **Nothing loops, nothing plays by itself.** Skeletons stay still.
7. **The system decides first.** Reduce Motion makes every motion below instant or a plain cross-fade (WCAG 2.2 SC
   2.3.3, level AAA: "Motion animation triggered by interaction can be disabled",
   https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
8. **Haptics keep their documented meaning** and are never the only signal. (HIG: "Use system-provided haptic patterns
   according to their documented meanings"; "Avoid overusing haptics"; "Make haptics optional",
   https://developer.apple.com/design/human-interface-guidelines/playing-haptics.)
9. **Crisis is still.** Section 8.11.

### 8.2 Tokens

Durations (existing values keep their numbers; three are added; this changes the pinned list in
`tests/motion.test.ts:34-41`, so it goes through §4.4 as an additive row):

| Token | Value | Status |
|---|---|---|
| `pressMs` | 90 | existing |
| `exitMs` | 120 | new |
| `settleMs` | 160 | existing |
| `swapMs` | 180 | new |
| `expandMs` | 200 | existing |
| `fillMs` | 240 | existing |
| `staggerMs` | 60 (at most 6 steps) | existing; the cap is new |
| `foldDelayMs` | 600 | existing |
| `sealMs` | 480 (whole sequence) | new |

Curves (`Easing` from react-native; today none is passed):

| Name | Definition | Used for |
|---|---|---|
| `enter` | `Easing.out(Easing.cubic)` | Anything arriving or filling |
| `exit` | `Easing.in(Easing.cubic)` | Anything leaving |
| `move` | `Easing.inOut(Easing.cubic)` | Rotation, a layout change |

Springs (`Animated.spring`, stiffness / damping / mass, native driver). The ratios are computed from
ζ = damping / (2·√(stiffness·mass)) and settle ≈ 4 / (ζ·√(stiffness/mass)); they are starting values to tune on a
phone, not measurements.

| Name | Stiffness | Damping | Mass | Damping ratio | Settles in about | Overshoot | Used for |
|---|---|---|---|---|---|---|---|
| `spring.press` | 400 | 40 | 1 | 1.00 | 0.20 s | none | Release of a press |
| `spring.move` | 260 | 30 | 1 | 0.93 | 0.27 s | under 1% | Segmented thumb, swipe settle, toast |
| `spring.pop` | 300 | 26 | 1 | 0.75 | 0.31 s | about 3% | Check mark, Filed seal, star |

`ops/design/MOTION-HAPTICS.md:29` says no animation longer than 200 ms outside navigation, with the 240 ms rail as the
one exception. `sealMs` and the springs are further exceptions and that sentence must be rewritten with the spec (a
design-document rule, not a D-nn).

### 8.3 Twelve named motions

| Name | What moves | Timing | Driver | Reduce Motion |
|---|---|---|---|---|
| **Press** | Opacity 1 → 0.75; scale 0.98 on filled primaries, 0.97 on cards and tappable rows; no scale on bar, text and inline buttons | In: `pressMs`, `enter`. Out: `spring.press` | native | Opacity only, instant |
| **Appear** | Opacity 0 → 1 | `settleMs`, `enter` | native | There at once |
| **Rise** | Opacity 0 → 1 and 6 pt up | `settleMs`, `enter` | native | There at once |
| **Leave** | Opacity 1 → 0 | `exitMs`, `exit` | native | Gone at once |
| **Tick** | Box fill opacity 0 → 1 (`pressMs`); check mark scale 0.6 → 1 (`spring.pop`); label colour changes at once | about 0.3 s in all | native | State changes at once |
| **Fold** | Height of the region (LayoutAnimation, `expandMs`, ease-in-ease-out, opacity for created and deleted views) with the chevron's turn | `expandMs` | native layout animation | No height animation, content shown or hidden at once (as `04-DESIGN-SYSTEM.md:250,593` requires) |
| **Fill** | Rail, bar or ring from its old value to its new one | `fillMs`, `enter` | native (`scaleY`); JS for the ring | Drawn at the new value |
| **Slide** | The selected segment's lifted plate moves under the labels (`translateX`) | `spring.move` | native | Jumps |
| **Advance** | Old question: Leave plus 8 pt up. New question: Rise. Total `swapMs` + `settleMs` overlapped to about 220 ms | `exitMs` then `settleMs` | native | Replaced at once |
| **Assemble** | Each section Rises, delay index × `staggerMs`, capped at index 5 | at most 300 ms of delay + 160 ms | native | All there at once |
| **Settle** | A dragged row returns, or a toast arrives 8 pt from below | `spring.move`, with release velocity for the row | JS for the row, native for the toast | Instant |
| **Seal** | Once: the rail Fills to full in the success role, then the check glyph pops (`spring.pop`; on iOS the SF Symbol `bounce` effect, played once) | `sealMs` in all | native | Final state at once; the haptic still plays |

### 8.4 The core loop, step by step

| Step | Today | Specified | Haptic |
|---|---|---|---|
| 1. Open capture | Native form sheet | Unchanged | none |
| 2. Build | Button disabled; route replaced | Button label changes to its busy title (as `AsyncButton` does); no spinner | `caseBuilt` Light at the write (existing) |
| 3. Case assembles | Fade per section, one-case builds only, no cap | **Assemble** with Rise and the 6-step cap. For a board that builds several cases, the new cards Assemble on Plan the same way (one-shot mark per build, as `caseMotion.ts:50-76` does for one case) | none |
| 4. Tick | One-frame swap (J2) | **Tick**; the rail **Fills** (existing); the section count swaps with **Rise** | none (see open question 1) |
| 5. Section completes | Colour jump, 600 ms hold, vanish (J5) | Rail Fill reaches full and takes the success role; the "5/5" count gives way to a check glyph with a small pop; hold `foldDelayMs`; **Fold** closed; the next unfinished section's header is not moved by anything but the fold | `sectionComplete` Light (existing) |
| 6. Stage to Log | Body replaced (J6) | **Slide** on the control; the body cross-fades (Leave then Appear, about 220 ms), no sideways travel | none |
| 7. Answer questions | One-frame swap (J7) | **Advance**; the chosen chip shows selected for one `pressMs` before the swap | `answerChosen` Selection (existing) |
| 8. Confirm and log | Success haptic; sheet closes; toast fades in | The toast **Settles** in with a success check that pops once; "Counts toward" keeps **Rise** (existing); the toast **Leaves** on dismissal | `caseSaved` Success (existing) |
| 9. Count | New values drawn (J9) | On the first show after a save: Progress bars and Today's week bar **Fill** from the last value seen in this session (memory only, nothing stored); the changed number **Rises**; the Pace ring Fills. A milestone line gets a still card with one **Seal**, on Progress and in the receipt | none beyond step 8 |
| 10. File | Notices swap; 1,200 ms hold on Filed (J10) | Each step's status line is keyed by step and **Rises**; when the read-back finds the case, **Seal** plays inside the existing 1,200 ms hold (`NEXT_CASE_DELAY_MS`), then the next case pushes natively. A mismatch notice **Appears** in amber, no shake | `caseFiled` Success, `filingMismatch` Warning (both existing) |

"Filed" stays tied to the read-back (D-13): the Seal is triggered by the same state change that plays `caseFiled`
(`app/file/[id].tsx:468`), never by the Submit tap.

### 8.5 Press and selection feedback

| Control | Press | Selection |
|---|---|---|
| Filled primary (one per screen) | Press with scale 0.98 | n/a |
| Outline and subtle buttons, chips, tool chips | Press, no scale under 44 pt of height, 0.98 above | Selected fill cross-fades in `pressMs` |
| Rows in a grouped list | The row's ground takes the `raised` colour while pressed (the iOS list highlight) and returns in `settleMs`; no whole-row opacity, so text contrast holds | Trailing tick Appears |
| Cards (case card, Plan hero) | Press with scale 0.97 (existing) | n/a |
| Tick boxes and `Check` | Press on the row, then **Tick** | as Tick |
| Segmented | Press on the segment | **Slide** |
| Star | Press | SF Symbol `bounce` once on becoming saved (fallback: `spring.pop` scale); none on removing |
| Bar buttons (Back, Crisis, star, settings) | Opacity only, instant, as the system's | n/a |
| Glove mode | Same motions; targets already 64 pt | same |
| Anything on a crisis page | Instant opacity only | Instant |

Implementation shape: give the kit `Button` the `PressableScale` press (it already owns 427 uses), and make the eight
flow components with hand-written `pressed ? 0.75 : 1` use the same primitive, so "Press" is defined once.

### 8.6 Sheets and navigation

| Transition | Specified |
|---|---|
| Push and pop | Native default, unchanged. Reduce Motion: `animation: "none"` (existing) |
| Tab change | Native, instant; the Liquid Glass bar supplies its own selection motion |
| Capture | Native form sheet, full height (existing) |
| Short sheets (log questions, Wrap up, info, starting totals, quick log) | Move from the transparent RN `Modal` with `slide` to native sheets with a grabber and detents: `[0.5, 1]` or `'fitToContents'`, opening at the smaller detent, so dragging replaces the "Expand" button. Each must still be hidden by the lock cover (B-14b; `GuardedSheet` already does this for `/capture`) and keep its Crisis control. Per sheet, with a web fallback, since the gate runs on the web export |
| Full-screen image viewer (block images) | `fade` (existing) |
| Zoom transition, shared elements | Not used (7.5) |

### 8.7 Numbers and charts

- A changed count is replaced with **Rise**, keyed by its text (the pattern `LogConfirmCard.tsx:117` already uses).
  Tabular numerals stay on, so nothing shifts sideways.
- Bars (`WeekBars`, weekly review, Progress): **Fill** by `scaleY` from the previous height, origin bottom, native.
  On first show of a screen they are drawn at their value (as `RailFill` does: "The first show is drawn full, with no
  motion", `SectionMotion.tsx:38-42`). Only a change the resident just caused animates.
- Pace ring: **Fill** along the stroke, or drawn at its value under Reduce Motion. Never red, never a pulse.
- No count-up, no odometer, no animated dose, no animated calculator result.

### 8.8 Celebration

One real celebration, **Filed**, and one small one, **a section finished**. Both are a Seal: a fill and a single pop.
A milestone ("100th case", from `services/milestones.ts`) gets a still card with one Seal when it is first shown.
Never: confetti, particles, sound, a full-screen takeover, a streak flame, anything that replays on revisit, anything
that loops. Each plays once per event, inside time the flow already spends (the 600 ms fold hold, the 1,200 ms Filed
hold), so it adds no waiting.

### 8.9 Haptic map

Existing eleven events stay exactly as in section 3. Two additions and one document fix:

| Event | Pattern | Where | Visible counterpart | Status |
|---|---|---|---|---|
| `swipeArmed` | Selection, once each time the drag crosses the 72 px threshold | `SwipeRow` (not on crisis pages; none use it) | The panel label turns bold and the panel reaches full opacity | new |
| `stepChanged` | Selection, at most 10 per second while held | The glove-mode stepper in `AdaptiveSlider`, outside `app/(tabs)/or/crisis` | The value changes | new |
| `caseBuilt` | Light (keep) | Capture | The case page opening | fix `04-DESIGN-SYSTEM.md:176`, which says Success |
| A checklist tick | none (keep) | Case page | Tick | open question 1 |
| Tabs, filters, stage control, navigation, toggles | none (the system switch has its own) | | | keep |
| Any Gas 2.0 crisis page | none | | | keep; test exists |

Both additions use Selection, whose documented meaning is "a UI element's values are changing" (HIG, Playing
haptics). They need two rows in `HapticEvent` and no new kind, so `tests/haptics.test.ts:105-124` (five kinds) does
not change; the event tests gain two lines.

### 8.10 Reduce Motion equivalents

Given per motion in 8.3. In one sentence: opacity changes of a pressed control stay (they are not movement), every
translate, scale, rotation, fill and height animation becomes a one-frame change, sheets and pushes follow the system,
and every haptic still plays. One helper should own the branch so a new motion cannot forget it; the two source tests
in `tests/reduced-motion.test.ts` keep policing files.

### 8.11 What never animates

| Thing | Why |
|---|---|
| Everything under `app/(tabs)/or/crisis` and the crisis list: steps, acknowledgement boxes, pinned safety strings, timers if any are added | A screen in motion cannot be read; program rule 6 and 7; no haptics (tested) |
| The v1 `/appstore` screens beyond what v1.0.0 does | D-12 |
| A dose, a maximum, a caution, a source line, a calculator or score result | D-86 and principle 5: shown complete in one frame |
| Error and not-saved text | It Appears (opacity) at most; it never slides, shakes or delays |
| The lock cover and anything it hides | Privacy (B-14b): it must be there in the first frame |
| OR-dim, dark, contrast and glove switches | A scheme change is one frame |
| Skeletons | Nothing loops (`Skeleton.tsx:9-10`) |
| Text at the largest sizes | No motion may depend on a fixed height; Fold uses the layout the text gives |
| The tab bar badge and bottom accessory | Native |

### 8.12 Build notes for the session that implements it

- **One module.** `expo/components/ui/motion.ts`: the curves, the springs, and three helpers (`fadeTo`, `springTo`,
  `layoutNext(reduced)`), each taking the reduced flag. Tokens stay in `constants/theme.ts`.
- **Fold.** `layoutNext` calls `LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut',
  'opacity'))` only when not reduced and only on iOS. Call it at exactly four places: section open/close, accordion
  open/close, a swiped row's removal, the fold after a section completes. `tests/case-view.test.ts:112` forbids
  `LayoutAnimation|Animated\.|height:` in `ChecklistSection.tsx` under the title "no section height animation". That
  is a pinned assertion whose intent this changes: use the §4.4 table, do not hide the call in another file.
  Behaviour of `LayoutAnimation` on the web export is not verified; treat it as "no animation" and assert only that
  the final layout is right.
- **Tokens.** `tests/motion.test.ts:34-41` compares the whole object: additive change through §4.4.
- **Tests to add (source tests, Node runner, as the existing ones):** every `Animated.timing` names a curve; no
  `Animated`, `LayoutAnimation` or `animationSpec` under `app/(tabs)/or/crisis`; `repeating` never appears with
  `animationSpec`; `Animated.loop` nowhere in `app`, `components`, `features`; Seal is reached only from the `filed`
  step and the section-complete path.
- **Measure before and after (AGENTS.md Part 2 §2).** Web: sample opacity and transform with Playwright at 0, 80 and
  400 ms, motion on and Reduce Motion on, as Y-12 did (`MOTION-HAPTICS.md:67-72`). Bundle: web JS bytes and iOS
  bytecode bytes before and after (B-06i's method). Phone: a 120 fps recording of tick, fold, swipe, log and file.
- **Budgets.** Nothing here adds a control or a word, so the surface budgets (D-61) are untouched.
- **Checks.** `cd expo && npm run check`, then `npx expo export --platform web` (the numbers to match are in
  `ops/HANDOFF.md` "Starting checks").
- **Build advice.** All of it is JavaScript; no `app.json` change and no new native module (expo-symbols and
  expo-haptics are already linked). The dev build shows it. Springs, layout animation on a real phone, SF Symbol
  effects and haptics cannot be judged on the web preview, so a TestFlight build is worth making once the batch is in.

## 9. Recommendations, ranked

| # | Recommendation | Effort | Risk | Needs |
|---|---|---|---|---|
| 1 | Keep Reanimated out for V2; record the tripwire in 7.6 | none | none | owner's nod; tripwire needs program rules 5, 6 |
| 2 | `motion.ts`: curves, springs, helpers; pass a curve to every existing timing (fixes the ease-out the spec asked for) | S | low | §4.4 for the token list |
| 3 | Animated Press on the kit `Button` and the eight hand-written press styles | S–M | low; 427 uses, so check the largest text and bar buttons | |
| 4 | Tick on `TodoItem` and `Check` (not on crisis pages) | S | low | |
| 5 | Fold: height animation at the four named places | M | medium: LayoutAnimation is global to a layout pass; a phone check | §4.4 for `case-view.test.ts:112` |
| 6 | Section-complete choreography (rail to success, count to check, hold, Fold) | S after 5 | low | |
| 7 | Advance for log and Wrap up questions | S–M | low | |
| 8 | Filed Seal inside the existing 1,200 ms; step lines Rise | S | low; must hang off the read-back state only (D-13) | |
| 9 | Toast: Settle in, Leave out, success check pop | S | low; exit needs the parent to keep it mounted for 120 ms | |
| 10 | Slide for `Segmented` (case stage, Cases / Progress) | M | medium: segments wrap and stack at large text (`Segmented.tsx:50`); Slide only in the one-row layout | |
| 11 | Fill for bars and ring, Rise for changed numbers; no count-up | M | low | |
| 12 | SwipeRow: spring settle with velocity, armed state, collapse on delete, `swipeArmed` | M | medium: JS-driven; row 293 on a phone | |
| 13 | Assemble: add Rise, cap at 6, and play it for a multi-case build on Plan | S | low | |
| 14 | Native detent sheets for the short sheets; remove "Expand" | L | medium: lock cover (B-14b), keyboard, web fallback, one sheet at a time | |
| 15 | SF Symbol `bounce` once: star saved, Filed check; scale fallback on web | S | low; iOS only | |
| 16 | Row highlight instead of whole-row opacity in grouped lists | S | low | |
| 17 | Skeleton → content: first loaded content Appears | S | low | |
| 18 | Haptics: add `swipeArmed` and `stepChanged`; correct the `caseBuilt` line in the design system | S | low | |
| 19 | Rewrite `ops/design/MOTION-HAPTICS.md` from sections 2, 3 and 8 so it is the one specification; add the tests in 8.12 | S | none | |
| 20 | A phone pass: rows 212, 221, 293 plus one new row per named motion, with a 120 fps recording | owner time | none | TestFlight build |

Order for a build session: 2, 3, 4 (foundation and the most-touched surfaces), then 5 to 9 (the core loop), then 10
to 13, then 14 on its own.

## 10. Open questions

1. **A haptic on each checklist tick?** Where: case page to-dos only, never crisis. Choices: (a) none, as now
   (`MOTION-HAPTICS.md:48-49`, program rule 6 "haptics on commitments only"); (b) a Selection tick, which helps a
   gloved hand that cannot feel the glass. If nothing is decided: (a).
2. **Is the 200 ms ceiling in `MOTION-HAPTICS.md:29` binding?** The Seal (480 ms, once) and the springs (about 0.3 s)
   exceed it. Choices: amend the sentence, or cut Seal to 240 ms with no pop. If nothing is decided: amend, since the
   rail already has an exception and the time is inside holds the flow already has.
3. **Reanimated tripwire.** Does the owner accept "revisit only on a measured phone stutter, and then whole"? If
   nothing is decided: the rule stays as written.
4. **Native detent sheets (recommendation 14).** It changes how five sheets present and removes the "Expand" button.
   Choices: do it in V2, or leave the drawn sheets and move it to 3.0. If nothing is decided: 3.0, since it is the
   only large item here.
5. **Milestone card.** A still card with one Seal on Progress is a small addition to a budgeted surface; it adds
   words. If nothing is decided: keep the milestone as the toast line it is today and give that line the check pop.
6. **Does the shipped TestFlight build link the Reanimated pods?** Inferred from the local `Podfile.lock`; not
   verified against an EAS build log.

## 11. Sources

Outside: React Native Animations (https://reactnative.dev/docs/animations), Animated
(https://reactnative.dev/docs/animated), LayoutAnimation (https://reactnative.dev/docs/layoutanimation); Reanimated
compatibility (https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/) and getting started
(https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started/); Apple HIG Motion
(https://developer.apple.com/design/human-interface-guidelines/motion) and Playing haptics
(https://developer.apple.com/design/human-interface-guidelines/playing-haptics), both read through Apple's JSON
endpoints because the pages render by script; WCAG 2.2 Understanding 2.3.3
(https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html); NN/g animation duration
(https://www.nngroup.com/articles/animation-duration/); Expo Symbols
(https://docs.expo.dev/versions/latest/sdk/symbols/), Haptics (https://docs.expo.dev/versions/latest/sdk/haptics/),
zoom transition (https://docs.expo.dev/router/advanced/zoom-transition/), native tabs
(https://docs.expo.dev/router/advanced/native-tabs/).

Not verified: any frame rate; phone start-up with or without Reanimated; `LayoutAnimation` on the web export;
whether a direct app import of Reanimated renders under the current Metro rule; the spring values (computed, not
tuned); SwiftUI's preset spring numbers (Apple's page gives no numbers, so none are quoted).
