# Adversarial check of the "materials-visuals" report (native modules for Gas 2.0)

Read-only check, 24 Dec 2026. No repository file was changed, nothing was installed, built or prebuilt.
Report checked: `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a188452459598c7cf.md`.

**Where this file is.** The task asked for
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-verify-materials-visuals.md`. This session ran in
plan mode, which allows writing only this plan file, so the check is here. One `cp` puts it at the other path.

**How each line was checked**
- **installed**: read in `/Users/viren/Developer/Gas-TestFlight/expo/node_modules`, the app source, or `expo/ios/Podfile.lock` (local prebuild of 17 Dec 2026).
- **registry**: `npm view <pkg> version time peerDependencies` on 24 Dec 2026, or the published files on unpkg.
- **docs**: the SDK 58 page on docs.expo.dev or the library's own docs, fetched 24 Dec 2026.
- **not verified**: could not confirm.

---

## 1. One-screen result

The report's package names, versions, dates and API names are almost all right. Of 30 claims checked, 13 hold,
10 hold in part, 6 do not hold and 1 could not be checked. The six that fail are about build and repository facts,
not about the libraries. What needs correcting before it goes into a plan:

1. **"Ships over-the-air / no build needed" is wrong for testers.** `expo-updates` is not in the committed app
   (ledger K-30 is `todo`), so every JavaScript change reaches a tester only in a new TestFlight build. "No build"
   can only mean "no new native code".
2. **The B-06i Metro stub does not block Reanimated in app code.** It only redirects requests that come from inside
   gesture-handler. What blocks the rings is the program rule and six tests, one of which names the exact file the
   report wants to animate (`tests/today-screen.test.ts:134`). The stub should stay unless a Reanimated gesture is wanted.
3. **Reanimated has a measured cost the report leaves out** (B-06i): about +1,074 KB iOS bytecode, +720 KB web
   JavaScript, +2.4 MB heap when it loads at start-up.
4. **Zoom transitions are an alpha API** in Expo's own guide, with a known delay of about 1 s. Not "adopt now, low risk".
5. **`Stack.SearchBar` and `Stack.Toolbar` force the native header on.** Every Gas stack sets `headerShown: false`
   and draws its own bar, so the Library search item is not a no-build, adopt-now change.
6. **`sheetBackgroundEffect` has nothing to "try".** Its values are `automatic` (the default, already Liquid Glass
   on iOS 26.1+) and `color` (opaque). Its only use for Gas is turning the glass off.
7. **Gas has its own theme setting (system, light, dark) and never tells iOS about it.** Glass, SwiftUI hosts,
   menus, date pickers and `PlatformColor("label")` all follow the system appearance, not the app's palette. The
   report's rule 9 breaks when the two differ.
8. **Skia: SDK 59 pins both names** (`@shopify/react-native-skia` 2.14.0 and `react-native-skia` 2.15.7); the scoped
   name has had no release since 1 Oct 2026.
9. **`expo-keep-awake` is not "declared for crisis and in-room pages"**: nothing imports it and
   `tests/or-room.test.ts:187` forbids it.
10. **The working tree is not the committed tree.** `expo/app.json`, `package.json` and `package-lock.json` were
    changed on 24 Dec 2026 at 10:35 and not committed: they add `expo-updates` 58.0.25, `runtimeVersion`
    (`appVersion` policy), `updates.url`, Android biometric permissions, and the duplicated `blockedPermissions` the
    report tells the builder to fix. `HEAD` has four `blockedPermissions` entries and no `expo-updates`.

---

## 2. Check by check

| # | Claim in the report | Holds | Correction | Source |
|---|---|---|---|---|
| 1 | Glass, keep-awake, Reanimated and Worklets are already in the iOS binary | partly | Autolinking and the local pod lock confirm all four (ExpoGlassEffect 58.0.6, ExpoKeepAwake 58.0.4, RNReanimated 4.7.1, RNWorklets 0.13.0). The owner's TestFlight build 543a38f (11 Dec 2026) was cut after the SDK 58 commit f7a264c, so it very likely has them; the binary itself was not inspected. Moving Worklets from 0.13.0 to the pinned 0.13.3 is a native change: the JavaScript and native parts must match or Worklets throws at start (`react-native-worklets/src/debug/checkCppVersion.ts:18`). | installed (`expo-modules-autolinking resolve -p ios`, `react-native-config -p ios`, `expo/ios/Podfile.lock`), git |
| 2 | "none" builds: these ship over-the-air or in any build | no | No over-the-air path exists at `HEAD`: `expo-updates` is not a dependency (K-30 todo). Testers get JavaScript changes only through a new TestFlight build. The uncommitted working tree adds `expo-updates`, itself a new native module. | `git diff`, `ops/LEDGER.md` K-30 |
| 3 | Reanimated needs the B-06i Metro stub lifted | no | `metro.config.js` redirects only requests whose origin is inside `react-native-gesture-handler`; `tests/metro-reanimated.test.ts:34` asserts every other importer gets the real package. App code can import Reanimated today. Blocking it: the program rule (`ops/BATON.md:47`) and tests `today-screen.test.ts:134` (`TodayCharts.tsx` must not match `/reanimated/`), `motion.test.ts:104`, `swipe-row.test.ts:46`, `capture-when-u32.test.ts:211`, `keyboard-reveal-s138.test.ts:306`. Keep the stub unless a Reanimated-driven gesture is wanted. | installed, tests |
| 4 | Reanimated rings cost nothing | no | B-06i measured Reanimated and Worklets in the start-up bundle: iOS bytecode 8,651,694 to 9,725,981 bytes, web JS 5,384,634 to 6,104,245, heap 19.6 to 22.0 MB, web Today first content 1,473 to 1,561 ms. Measure again before and after. | `ops/LEDGER.md` B-06i |
| 5 | Reanimated versions: stay on 4.7.1 | yes | 4.7.1 (2 Oct 2026) peers RN 0.86 to 0.88 and Worklets 0.13.x. Latest 4.9.0 (23 Dec 2026) needs Worklets 0.15.x and must not be taken on SDK 58. `babel-preset-expo` already adds the Worklets plugin when the package is present (`build/configs/expo.js:104-110`). Latest Worklets 0.13.x is 0.13.4 (22 Dec 2026); expo 58.1.5 pins 0.13.3. | registry, installed |
| 6 | `strokeDashoffset` cannot run on Animated's native thread; Reanimated can drive it on iOS, Android, web | yes | Allow-list confirmed (`NativeAnimatedAllowlist.js`: style keys only). Reanimated docs list `strokeDasharray`, `strokeDashoffset`, `r`, `cx`, `d`; CSS transitions on SVG are experimental, on by default from 4.4 (flag true in installed 4.7.1). Missed: a JavaScript-driven Animated fill, once, on a 36 to 64-pt ring needs no rule change at all. | installed, docs |
| 7 | expo-glass-effect 58.0.6: API, iOS 26+, plain View on web | yes | `GlassView`, `GlassContainer`, both availability functions, props and the iOS 27 SDK behaviour (`GlassEffectModule.swift:12-16`) confirmed. `isLiquidGlassAvailable()` on iOS uses `requireNativeModule` and throws if the module is absent, so guard with `requireOptionalNativeModule("ExpoGlassEffect")` first. | installed, docs |
| 8 | Glass rules 6 and 9 (no opacity; system label colours) | partly | Docs say Apple "does not recommend" opacity below 1 and that glass fails "at very low opacity", not at any value below 1; the workaround is headed iOS 26.1+. Rule 9 fails when the app theme differs from the system: `GlassView` has a `colorScheme` prop for exactly that. | docs, `components/ui/theme.tsx:18-31`, `services/data.ts:228` |
| 9 | @expo/ui 58.2.1, stable since SDK 56, component and modifier list, iOS 16.4 | yes | Published 22 Dec 2026. SDK 56 post (21 May 2026): "the Jetpack Compose (Android) and SwiftUI (iOS) APIs in Expo UI are stable". Every named component and modifier is in the 58.2.1 files. Podspec minimum 16.4. Native module name `ExpoUI`. If expo-router moves to 58.1.2 its optional peer is `@expo/ui ^58.2.1`, so install ~58.2.1, not ~58.2.0 (raise `expo` to 58.1.5 first so `npx expo install` picks matched pins). expo-router uses @expo/ui only in `.android` files. | registry, docs, installed |
| 10 | Swift Charts through @expo/ui `Chart`, later in v2 | partly | In the 58.2.1 package (`ios/ChartView.swift`) but the v58 docs page returns 404; only v59 documents it. Props confirmed. "Single series" is stated for line and area only. Accessibility is undocumented. | registry, docs |
| 11 | @expo/ui menus and date pickers are safe for the lock cover | partly | A Host is inside the React tree and is covered. What it presents is not: `Menu`, `Picker` (menu style) and the compact `DatePicker` open system windows above `AppLockCover`. Not verified whether they close when Gas goes to the background. `Host` needs `colorScheme` from the app palette; text in a Host ignores the app's `maxFontSizeMultiplier` caps. | docs, `features/AppLock.tsx:163-176` |
| 12 | The community date picker lacks `minuteInterval` | could not check | No `minuteInterval` found in the community or SwiftUI `DatePicker` type files of 58.2.1, yet the 58.2.1 changelog fixes a `minuteInterval` bug. Where the prop lives was not found. | registry |
| 13 | expo-image 58.0.19: `sf:` sources, `sfEffect`, symbol transitions, `skipOnCacheHit`, blurhash, web | partly | All APIs and iOS minimums confirmed. The image half of the case is weak: Gas images are bundled (D-10) and the docs count bundled assets as in-memory cache hits, so a placeholder or cross-dissolve will rarely be seen. The symbol effects are the real reason to add it. Native module name `ExpoImage`. | docs, registry |
| 14 | `Link.Menu`, `Link.MenuAction`, `Link.Preview` on rows, adopt now | partly | APIs confirmed in installed 58.0.35, iOS only, no experimental label, `destructive` and `isOn` present. On Today, Plan and Log rows the lifted row shows the private label in a system window above the cover; the report lists that as "not verified" yet still says adopt now. Ship on Library rows first; private rows only after a simulator check with the app sent to the background while a menu is open. | installed, docs |
| 15 | Zoom transition, adopt now, low risk | no | Expo's guide: "Zoom transition is an alpha API", "subject to breaking changes", a delay of "approximately 1 second" from react-native-screens, native Stack only, iOS 18+. It adds a drag-to-dismiss gesture that can fight `SwipeRow` (PanResponder) and scroll views. `MotionStack.tsx:48` sets `animation: "none"` under Reduce Motion; whether zoom obeys is not verified. Move to later in v2, behind a flag. | docs, installed |
| 16 | `Stack.Toolbar`, `Stack.SearchBar` | partly | Exist; SDK 58 post calls native tabs and toolbars stable. Both "automatically make the header visible (`headerShown: true`)" (`StackSearchBar.d.ts:9`, `StackToolbarClient.d.ts:81`); every Gas stack sets `headerShown: false` (`MotionStack.tsx:47`). Library search therefore means moving Library to the native header, which the report itself rates medium risk. | installed, docs |
| 17 | `sheetBackgroundEffect`: try it for the system material | no | Type is `'automatic' \| 'color'`; default `automatic` is already Liquid Glass on iOS 26.1+, no effect below. Use `color` only to force an opaque sheet (OR-dim, Reduce Transparency). "New in 4.31.0" not verified. | installed (`react-native-screens/src/types.tsx:78, 465-477`) |
| 18 | Bottom accessory rework | partly | `usePlacement()`, the two-copies rule, `minimizeBehavior`, `role="search"` (iOS 26.1+) confirmed. `PlatformColor("label")` conflicts with the app theme and OR-dim; the Expo guide's own example uses `DynamicColorIOS`. `tests/or-room.test.ts` pins source lines of `NativeShellTabs.ios.tsx`, so the rework must keep them or change the test with a ledger row. | installed, docs, tests |
| 19 | `ui-rounded` gives SF Pro Rounded with no font file | yes | `RCTFontUtils.mm` maps `system-ui`, `ui-sans-serif`, `ui-serif`, `ui-rounded`, `ui-monospace`. The lookup is exact, so iOS needs the bare string and web the stack (use `Platform.select`). No test pins `fontFamily`. Tabular figures in the rounded design: not verified on a device. | installed |
| 20 | `backgroundImage`, `boxShadow`, `filter`, `mixBlendMode` are plain style keys in 0.88.2 | yes | `StyleSheetTypes.js:891-894`; `radial-gradient` is parsed (`processBackgroundImage.js`). Use the string form so react-native-web passes it through as CSS; the object form on web was not verified. | installed |
| 21 | Skia: stay on scoped 2.14.0; v3 is Graphite; CanvasKit 2.9 MB | partly | 2.14.0 (1 Oct 2026) is the SDK 58 pin and the last scoped release. SDK 59 (expo 59.0.7) pins both `@shopify/react-native-skia` 2.14.0 and `react-native-skia` 2.15.7. SDK 58 has no pin for the unscoped name, so `npx expo install react-native-skia` there would take 3.15.1. v3 needs (RN 0.79+, new architecture, iOS 15.1, Android API 26, Vulkan 1.1) and CanvasKit "2.9MB when gzipped" confirmed. v3 went 3.0.0 (2 Oct) to 3.15.1 (23 Dec): fifteen minor releases in under twelve weeks, not sixteen in ten. | registry, docs |
| 22 | victory-native 45, gifted-charts, graph, wagmi verdicts | yes | Versions, dates and peers match the registry. | registry |
| 23 | expo-mesh-gradient 58.0.4, iOS 18+, no web | yes | `ios/MeshGradientView.swift:11` checks iOS 18 and falls back to `EmptyView`; no web file is published. It also has an Android implementation. | registry |
| 24 | expo-symbols 58.0.5 has only bounce, pulse, scale, variable colour | yes | `AnimationType = 'bounce' \| 'pulse' \| 'scale'`; `SymbolType` includes `hierarchical`. | installed |
| 25 | Icon Composer `.icon` through `ios.icon` | yes | `withIosIcons.js:87-139, 249`. `eas.json` names no image, so the SDK 58 default applies. `expo/ios` is ignored by git (EAS prebuilds fresh); the local copy dates from 17 Dec and needs `prebuild --clean` before a local build. The duplicated `blockedPermissions` exist only in the uncommitted working tree. | installed, git |
| 26 | Splash: `setOptions({ duration, fade })` | yes | In installed 58.0.15 types; latest 58.0.16. `app.json` sets the splash colour twice (top-level `splash` and the plugin); change both. | installed, registry |
| 27 | `expo-keep-awake` "declared for crisis and in-room pages" | no | No import in `app`, `components`, `features` or `services`; `tests/or-room.test.ts:186-187` asserts there is none (D-97). | installed, tests |
| 28 | Avoid list (zeego, @callstack/liquid-glass, datetimepicker, lottie, Rive, icon switchers) | yes | Versions, dates and peers match the registry (zeego 3.0.6, 21 Mar 2025, exact-pinned peers). | registry |
| 29 | Web gate pattern: platform file split plus a switch | partly | Keeps native packages out of the web export. But the gate then never runs the `.ios.tsx` twin, and the source tests read files by name (`TodayCharts.tsx`), so the screen residents see is the untested one. | tests |
| 30 | Apple's guidance quoted in §3 | yes | Both sentences are in the Human Interface Guidelines, Materials. | docs (local copy `scratchpad/higtxt/materials.md:9-10`) |

---

## 3. What the report missed

1. **No update channel.** Decide K-30 (`expo-updates`) with the first build, since it is a native module. If it is
   added, `runtimeVersion: { policy: "appVersion" }` (as in the uncommitted `app.json`) would let a JavaScript
   update written for build B reach build A with the same version 2.0.0 and a different set of native modules.
   Use the `fingerprint` policy, or keep every native import behind `requireOptionalNativeModule`.
2. **Theme mismatch on every native surface.** One `Appearance.setColorScheme(theme)` at the root when the setting
   is not "system" makes UIKit and SwiftUI follow the app; OR-dim still needs `colorScheme="dark"` on `GlassView`
   and `Host`. Needs a simulator check with app theme and system theme opposite.
3. **Tests that must change, by name.** `today-screen.test.ts:134`, `motion.test.ts:104`, `swipe-row.test.ts:46`,
   `capture-when-u32.test.ts:211`, `keyboard-reveal-s138.test.ts:306`, `metro-reanimated.test.ts`,
   `or-room.test.ts:187`. AGENTS.md §4 forbids weakening a test for a green run, so each change needs a ledger row
   and the owner's decision recorded (the 24 Dec answer covers native modules; D-97 and `ops/BATON.md:47` still
   say otherwise in the files).
4. **The native twin is ungated.** Add source tests that read both twins, a test that crisis routes import none of
   the new modules, and a simulator screenshot pass per screen in light, dark and OR-dim.
5. **Privacy in the app switcher.** Context menus, SwiftUI menus and date-picker popovers are separate system
   windows. The concrete test: open one on a private row, press Home, look at the app switcher card.
6. **Worklets version is a build-time fact.** Bump 0.13.0 to 0.13.3 only in the commit a new binary is built from.
7. **Skia naming.** If Skia is taken in 2.0, choose between the frozen scoped 2.14.0 (Expo's SDK 58 pin) and the
   maintained unscoped 2.15.7 pinned exactly (Expo's SDK 59 pin); never the unpinned unscoped install.
8. **A cheaper ring.** A one-shot JavaScript-driven Animated fill keeps the Reanimated rule and costs no bundle.
9. **Module names for the guards:** `ExpoGlassEffect`, `ExpoUI`, `ExpoImage`, `SymbolModule`.
10. **Uncommitted changes in the working tree** (24 Dec 10:35) should be committed or reverted by whoever made
    them before any plan is built on `app.json`.

---

## 4. Not verified

- Whether the installed TestFlight binary contains the four modules (inferred from git and the local pod lock).
- Whether system menus and popovers close when the app goes to the background.
- Whether zoom transitions obey `animation: "none"` and Reduce Motion.
- Where `minuteInterval` lives in @expo/ui 58.2.1.
- `fontVariant: ["tabular-nums"]` with `ui-rounded` on a device.
- That `sheetBackgroundEffect` first shipped in react-native-screens 4.31.0.
- The object form of `backgroundImage` on react-native-web 0.21.4.
- Skia's binary size (no figure in the current docs).

## 5. Sources

- Registry: `npm view` for 31 packages, 24 Dec 2026; unpkg files of `@expo/ui@58.2.1`, `expo-image@58.0.19`,
  `expo-mesh-gradient@58.0.4`, `expo@58.1.5` and `expo@59.0.7` (`bundledNativeModules.json`).
- https://docs.expo.dev/versions/latest/sdk/glass-effect/
- https://docs.expo.dev/versions/latest/sdk/ui/
- https://docs.expo.dev/versions/v59.0.0/sdk/ui/swift-ui/chart/ (v58 page: 404)
- https://docs.expo.dev/versions/latest/sdk/image/
- https://docs.expo.dev/versions/latest/sdk/router/link/
- https://docs.expo.dev/router/advanced/zoom-transition/
- https://docs.expo.dev/router/advanced/native-tabs/
- https://docs.expo.dev/versions/latest/sdk/skia/
- https://expo.dev/changelog/sdk-58 , https://expo.dev/changelog/sdk-56
- https://docs.swmansion.com/react-native-reanimated/docs/guides/animating-svg
- https://wcandillon.github.io/react-native-skia/docs/getting-started/installation/
- https://wcandillon.github.io/react-native-skia/docs/getting-started/web/
- Installed code and repository files as cited in the table.
