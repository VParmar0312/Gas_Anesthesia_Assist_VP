# Gas 2.0: materials, graphics and native UI components (research report)

Read-only research, 24 Dec 2026. Nothing in the repository was changed, installed or built.
App: `/Users/viren/Developer/Gas-TestFlight/expo` (Expo 58.1.4 installed, React Native 0.88.2, expo-router 58.0.35,
react-native-screens 4.31.0, iOS deployment target 16.4).

**Where this file is.** The task asked for
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/native-materials-visuals.md`. This session ran in plan
mode, which allows writing only this plan file, so the full report is here. Copy it across with one `cp` if the
orchestrator needs it at the other path.

**How each fact was checked** (the "verified" word used below):
- **installed code**: read in `expo/node_modules` or the app source on this Mac.
- **registry**: `npm view` on 24 Dec 2026, or the published package files on unpkg.
- **docs**: the SDK 58 page on docs.expo.dev or the library's own docs, fetched 24 Dec 2026.
- **not verified**: could not confirm; do not build on it without a check.

---

## 1. One-screen summary

1. **Four of the modules in question are already in the iOS binary.** `expo-glass-effect` 58.0.6 and
   `expo-keep-awake` 58.0.4 are autolinked through `expo-router` and `expo`; `react-native-reanimated` 4.7.1 and
   `react-native-worklets` 0.13.0 are autolinked as React Native modules (installed code:
   `npx expo-modules-autolinking resolve -p ios` and `react-native-config -p ios`). Using them needs a direct
   dependency line and the lifting of the B-06i Metro stub, not new native code.
2. **Glass belongs to one layer only.** Apple's guidance is explicit: Liquid Glass is for controls and navigation
   floating above content, never the content layer, and custom glass is to be used sparingly. That matches
   Flowline's third elevation level ("Floating": sheets, the sticky action bar, toasts). Recommendation: glass on
   that level only, opaque everywhere else, and never on a crisis page.
3. **Two new native modules carry most of the gain:** `@expo/ui` 58.2.1 (SwiftUI menus, date pickers, Swift Charts,
   numeric text transitions; stable since SDK 56) and `expo-image` 58.0.19 (SF Symbol effects up to draw-on,
   symbol replace transitions, blurhash placeholders). Both in the first new TestFlight build.
4. **Gradients and rounded numerals need no module.** React Native 0.88.2 has `backgroundImage`
   (`linear-gradient()`, `radial-gradient()`), `boxShadow`, `filter` and `mixBlendMode` as plain style keys, and
   `fontFamily: "ui-rounded"` maps to SF Pro Rounded (installed code). `expo-linear-gradient` is not needed.
5. **Rings: Reanimated plus react-native-svg first, Skia second.** React Native's own Animated cannot drive
   `strokeDashoffset` on the native thread (not in its allow-list); Reanimated 4 can, on iOS, Android and web.
   Skia (`@shopify/react-native-skia` 2.14.0, the SDK 58 pin) is worth a second build only if the designed ring
   needs an angular gradient or glow that SVG cannot draw.
6. **Skia is mid-rename.** The library moved to the unscoped `react-native-skia` (v3.15.1 on Graphite, v2.15.7 on
   the old backend); Expo SDK 58 and SDK 59 both still pin the scoped 2.14.0; `victory-native` 45 accepts only the
   unscoped 2.15.5+. So Skia charts (victory-native) are a 3.0 item; Swift Charts through `@expo/ui` covers 2.0.
7. **Avoid:** zeego (last publish Mar 2025, pinned old peers), `@callstack/liquid-glass` (duplicates
   expo-glass-effect), gifted-charts (no web), `expo-blur` and `expo-linear-gradient` (not needed), SwiftUI sheets
   for private content (they sit above the app-lock cover), Lottie and Rive (loops, authored assets).
8. **Owner steps:** build the layered icon in Icon Composer (one `.icon` file gives default, dark, clear and tinted),
   approve lifting the Reanimated rule (B-06i), approve the two-build split, and look at glass in the room under
   OR-dim before it is switched on there.

---

## 2. What is already installed (installed code)

| Package | Installed | In the iOS binary today | Used by Gas today |
|---|---|---|---|
| `expo-glass-effect` | 58.0.6 | Yes (autolinked, dependency of expo-router) | No |
| `expo-keep-awake` | 58.0.4 | Yes (dependency of expo) | Declared for crisis and in-room pages |
| `react-native-reanimated` | 4.7.1 (override) | Yes (`react-native-config` lists it) | No; stubbed for gesture-handler in `metro.config.js` |
| `react-native-worklets` | 0.13.0 (override; SDK 58.1 pins 0.13.3) | Yes | No |
| `expo-symbols` | 58.0.5 | Yes | `components/ui/Symbol.ios.tsx`, static monochrome only |
| `expo-router` | 58.0.35 (latest 58.1.2) | Yes | `NativeTabs`, `BottomAccessory`, form sheet for `/capture` |
| `react-native-screens` | 4.31.0 | Yes | Stack, native tabs, form sheet |
| `react-native-svg` | 15.16.0 (latest 15.16.2) | Yes | `features/today/TodayCharts.tsx`, `features/log/YearInGas.tsx`, `components/ui/PlanArt.tsx`, `components/ui/CaseDateBanner.tsx` |
| `expo-font` | 58.0.12 | Yes | Plugin only; the app uses the system font |
| `expo-splash-screen` | 58.0.15 | Yes | Light `#ffffff`, dark `#0C1220`, static image |
| `expo-image`, `@expo/ui`, `expo-blur`, `expo-linear-gradient`, `expo-mesh-gradient`, Skia | not installed | No | - |

Facts read in the app that shape the recommendations:
- Sheets are React Native `Modal` inside `GuardedModal` (`features/AppLock.tsx:172`), which unmounts while Gas is
  locked or covered, because a native modal sits above `AppLockCover` (B-14b). `/capture` is a native form sheet at
  one full-height detent (`app/_layout.tsx:55-62`) that covers itself (`GuardedSheet`).
- The tab bar accessory exists: `components/shell/NativeShellTabs.ios.tsx` renders one line of text ("In room ·
  ...") in `NativeTabs.BottomAccessory`, hidden while locked, with `minimizeBehavior="never"`.
- The only ring today is Today's 36-pt `PaceRing` (static SVG, `features/today/TodayCharts.tsx`). Log's Progress
  draws bars (`features/log/MinimumCard.tsx`), not rings. "Progress rings" would be a new component.
- Dose heroes use `textRoles.numeralHero` (34/41, weight 700, tabular figures) in `features/DoseLine.tsx` and
  `components/ui/Result.tsx`; no font family is set anywhere, so everything is SF Pro.
- `components/ui/Appear.tsx` and `MotionStack` fade content in by animating `opacity`. This matters for glass (§4.1).
- Flags follow one pattern already: a constant in `content/shell.ts` (`NATIVE_SHELL`, `NATIVE_SHEET`), a platform
  file split (`X.ios.tsx` beside `X.tsx`), and `requireOptionalNativeModule(...)` so a binary built before the
  module was added draws the fallback (`components/ui/Symbol.ios.tsx`).

---

## 3. Ground rules for materials in Gas

These come from Apple's materials page (read 24 Dec 2026) and Flowline's ten rules, and they decide most verdicts.

1. **Glass is the Floating level and nothing else.** Allowed: the sticky action bar, toasts, the capture sheet's
   bottom action row, a floating "in room" pill where the system accessory does not exist. Not allowed: cards,
   rows, list backgrounds, dose heroes, the lock cover. Apple: "Don't use Liquid Glass in the content layer" and
   "Use Liquid Glass effects sparingly."
2. **Regular variant only.** The clear variant is for media backgrounds; Gas has none.
3. **No glass on glass.** Group neighbouring glass controls in one `GlassContainer`; never put a glass button on a
   glass bar.
4. **Crisis pages stay plain.** No glass, blur, gradient, SwiftUI host, canvas, symbol effect or transition on
   `app/(tabs)/or/crisis/*` and the crisis list. Static SF Symbols, opaque surfaces, the existing press state.
   Add a test like `tests/metro-reanimated.test.ts` that fails if a crisis route imports any module in §4.
5. **Every glass surface has an opaque twin.** Draw the opaque Floating style (surface plus one shadow, or the
   1-pt border in dark and OR-dim) when any of these holds: iOS below 26, web, Reduce Transparency on
   (`AccessibilityInfo.isReduceTransparencyEnabled()`), Increase Contrast on, glove mode if legibility drops.
   OR-dim: decide on the device (owner step); the default until then is opaque.
6. **Never animate opacity on glass or its parents.** The docs say glass stops rendering below opacity 1. A glass
   view inside `Appear` or a fading `MotionStack` screen must instead switch `glassEffectStyle` between `"none"`
   and `"regular"` with `animate: true`.
7. **The lock cover stays opaque.** A blur of private text can still be read at large type sizes. No blur or
   glass on `AppLockCover`.
8. **Nothing native may hold private text above the cover.** SwiftUI sheets, popovers, alerts, link previews and
   context-menu previews are native presentations outside the React tree's cover. Use them only for public content
   (Library, tools), or unmount them while covered exactly as `GuardedModal` does.
9. **Text over glass uses system label colours** (`PlatformColor("label")`, `DynamicColorIOS`), because the system
   flips glass between light and dark by what is behind it and gives no callback (docs, native tabs guide).

---

## 4. Module by module

Effort: S under a day, M one to three days, L more. Builds: **A** is the first new TestFlight build, **B** the
second; "none" means it ships over-the-air or in any build because the native code is already there.

### 4.1 expo-glass-effect: adopt now
- **Package:** `expo-glass-effect` ~58.0.6 (installed; registry latest 58.0.6, 10 Dec 2026). Add it to
  `package.json` with `npx expo install expo-glass-effect` so the dependency is direct. Build: none in principle
  (already autolinked); confirm with `requireOptionalNativeModule("ExpoGlassEffect")` as `Symbol.ios.tsx` does.
- **API (docs, installed code):** `GlassView` (`glassEffectStyle` `"regular" | "clear" | "none"` or
  `{ style, animate, animationDuration }`, `tintColor`, `isInteractive`, `colorScheme`), `GlassContainer`
  (`spacing`), `isLiquidGlassAvailable()`, `isGlassEffectAPIAvailable()`.
- **iOS minimum:** renders glass on iOS 26+; a plain `View` below that and on web (`build/GlassView.js`). In an app
  built with the iOS 27 SDK, `isLiquidGlassAvailable()` is true on iOS 27 regardless of
  `UIDesignRequiresCompatibility` (`ios/GlassEffectModule.swift:12-16`).
- **Gas use:** one kit component, `FloatingSurface` (`.ios.tsx` glass, `.tsx` opaque), used by: the sticky action
  bar on the case page and the log confirm step; `components/ui/Toast.tsx`; the bottom action row of the capture
  sheet; a floating "In room" pill above the JavaScript tab bar where `BottomAccessory` does not exist (glove mode,
  iOS 16.4 to 18). Teal primary button inside the bar stays a filled button, not a tinted glass button (rule 1 of
  Flowline: one filled teal primary).
- **Web fallback:** the opaque Floating style. Switch: `GLASS_FLOATING` constant beside `NATIVE_SHELL`.
- **Cost:** none in binary size; one `UIVisualEffectView` per surface, so at most two on a screen.
- **Avoid:** glass cards or rows; `tintColor` as decoration (tint carries meaning; teal means action);
  `isInteractive` on non-controls; opacity animation (§3 rule 6); glass in OR-dim before the owner has seen it;
  anything on crisis pages.
- **Risk:** low. Known rough edge: legibility over busy scrolling content; the regular variant handles it.
- **Source:** https://docs.expo.dev/versions/latest/sdk/glass-effect/ . Verified: docs, installed code.

### 4.2 @expo/ui (SwiftUI): adopt now, for a short list
- **Package:** `@expo/ui` ~58.2.0 by the SDK 58.1 pin (registry latest 58.2.1, 22 Dec 2026). New native module:
  build A. Peer `react-native-worklets` is optional. SwiftUI and Compose APIs were declared stable in SDK 56
  (May 2026); the SDK 58 pages carry no alpha or beta label.
- **What it has (registry file list of 58.2.1):** `Host`, `RNHostView`, `Menu`, `ContextMenu`, `Picker`,
  `DatePicker`, `Gauge`, `Slider`, `Stepper`, `Toggle`, `BottomSheet`, `Popover`, `Alert`, `ConfirmationDialog`,
  `Chart` (Swift Charts), `Form`, `List`, `Section`, `SwipeActions`, `Toolbar`, `ShareLink`,
  `ContentUnavailableView`, `GlassEffectContainer`, `Namespace`, shapes, and modifiers including `glassEffect`,
  `glassEffectId`, `matchedGeometryEffect`, `animation`, `contentTransition("numericText")`, `symbolEffect`
  (bounce, pulse, breathe, rotate, scale, variableColor, appear, disappear, drawOn, drawOff), `font({ design:
  "rounded" })`, `monospacedDigit`, `buttonStyle("glass" | "glassProminent")`, `redacted`, `privacySensitive`,
  `presentationDetents`. Drop-in replacements under `@expo/ui/community/*`: `datetime-picker`, `menu`,
  `segmented-control`, `picker`, `slider`, `bottom-sheet`, `masked-view`, `pager-view`.
- **iOS minimum:** the package builds at 16.4; glass modifiers and glass button styles need iOS 26; `Chart` iOS 16
  (pie 17); `symbolEffect` 17; `scrollEdgeEffectStyle` 26.
- **Web:** `@expo/ui/swift-ui` does not exist on web. Every use goes in an `.ios.tsx` file with the current
  JavaScript control as the `.tsx` twin. The "universal" layer (`import from "@expo/ui"`) does run on web, but it
  is a generic kit; Gas has its own, so do not adopt it.
- **Gas use in 2.0 (in order of value):**
  1. **Pull-down menus on single controls:** Log's sort and filter chip, the case page's "more" button, the
     rotation picker (`Menu` with `Button`, `Toggle` for check marks, `Picker` with `pickerStyle("menu")`).
  2. **Date and time:** `DatePicker` (compact and graphical styles through `datePickerStyle`) for the case date
     (`components/ui/CaseDateBanner.tsx`), rotation dates (`app/(tabs)/log/rotations.tsx`), residency start and the
     shift reminder time. The community drop-in lacks `minuteInterval`; the SwiftUI component is the better base.
  3. **Swift Charts on Progress** (§4.9).
  4. **Dose hero digit roll** (later in v2): `Text` with `contentTransition("numericText")`, `monospacedDigit()`
     and `font({ design: "rounded" })` when the case weight changes. Instant under Reduce Motion. Never on a crisis
     page. Needs a device check that the hosted text keeps its baseline and scales with Dynamic Type.
  5. **Inside widgets and Live Activities** `Gauge` (`circularCapacity`) is the right ring, since only SwiftUI
     draws there (the widgets research owns this).
- **Avoid:** `BottomSheet`, `Popover`, `Alert`, `ConfirmationDialog` for anything private (§3 rule 8); `Form`,
  `List`, `NavigationStack`, `TabView` as screen replacements (the router owns navigation; surface budgets and the
  web gate are measured on the React Native screens); one `Host` per list row (each is a `UIHostingController`;
  use `Link.Menu` for rows, §4.4); native segmented control and slider in glove mode (system heights are fixed,
  about 32 pt, under the glove target); `Gauge` as an app-screen ring (system-sized, tint only).
- **Cost:** one native module; each `Host` is a hosting controller, so keep them to a handful per screen.
- **Risk:** medium. `Chart` ships in 58.2.1 but is documented only from the v59 pages; Yoga does not lay out
  inside a `Host`; SDK 58 changed `Host` to top-align its content.
- **Sources:** https://docs.expo.dev/versions/latest/sdk/ui/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/modifiers/ ,
  https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/ , https://expo.dev/changelog/sdk-56 ,
  https://unpkg.com/@expo/ui@58.2.1/CHANGELOG.md . Verified: docs, registry.

### 4.3 expo-image: adopt now
- **Package:** `expo-image` ~58.0.19 (registry, 22 Dec 2026). New native module: build A. Web supported.
- **What it adds:** SF Symbols as an image source (`source="sf:checkmark.seal.fill"`); `sfEffect` (iOS 17+:
  `bounce`, `pulse`, `variable-color`, `scale`, `appear`, `disappear`; iOS 18+: `wiggle`, `rotate`, `breathe`;
  iOS 26+: `draw/on`, `draw/off`); symbol transitions (`transition.effect: "sf:replace" | "sf:down-up" | "sf:up-up"
  | "sf:off-up"`, iOS 17+); `placeholder={{ blurhash }}` or `thumbhash`; cross-dissolve `transition`;
  `transition.skipOnCacheHit` (new in SDK 58); disk and memory cache.
- **Gas use:** (a) regional block and atlas images (`features/BlockImages.tsx`, `assets/images/regional`): a
  blurhash placeholder computed at build time and a 150 ms cross-dissolve instead of a pop-in; (b) symbol state
  changes: a to-do's circle to `checkmark.circle.fill` with `sf:replace`; "Filed" with one `draw/on` (iOS 26) or
  one `bounce` (iOS 17) on the receipt; the Log tab's ready-to-file state. One-shot effects only (Flowline rule 7:
  nothing loops), none under Reduce Motion, none on crisis pages.
- **Web fallback:** the Lucide icon the `Symbol` wrapper already takes; images render with the same component.
- **Avoid:** repeating effects (`repeat: -1`), `variable-color` as a spinner, Live Text and HDR props (not needed),
  remote images (D-10 keeps images in the bundle).
- **Risk:** low. Check `utils/imageFlip.ts` still applies to the new component.
- **Source:** https://docs.expo.dev/versions/latest/sdk/image/ . Verified: docs, registry.

### 4.4 expo-router native header items, menus, previews, zoom: adopt now (no new module)
- **Installed:** `expo-router` 58.0.35 has `Stack.Toolbar` (`placement` `"left" | "right" | "bottom"`),
  `Stack.Toolbar.Button` (`icon` SF Symbol, `variant` `"plain" | "prominent" | "done"`, `tintColor`,
  `hidesSharedBackground` iOS 26+, `separateBackground`), `Stack.Toolbar.Menu` and `MenuAction` (`isOn`,
  `destructive`, `subtitle`), `Stack.Toolbar.Spacer`, `Stack.Toolbar.View`, `Stack.Toolbar.SearchBarSlot`,
  `Stack.Header`, `Stack.Title`, `Stack.SearchBar`, `Link.Menu`, `Link.MenuAction`, `Link.Preview`,
  `Link.Trigger withAppleZoom`, `Link.AppleZoom`, `Link.AppleZoomTarget` (installed code:
  `build/layouts/stack-utils/toolbar`, `build/link/zoom`). SDK 58's changelog calls native tabs and toolbars
  stable. react-native-screens 4.31.0 types include search bar placements `integrated`, `integratedButton`,
  `integratedCentered`, and `sheetBackgroundEffect` (new in 4.31.0).
- **Gas use:**
  1. **Row long-press menus with `Link.Menu`** (UIKit context menu, no SwiftUI host per row): case cards on Today
     and Plan (Open, Edit, Move to tomorrow, Duplicate, Delete as destructive), Log rows (Open, File, Not mine),
     Library rows (Open, Pin, Copy link). Every action must also exist on screen (the swipe row or the page), so
     VoiceOver, web and the gate lose nothing.
  2. **`Link.Preview` on public pages only** (Library, tools). Not on case pages (§3 rule 8).
  3. **Zoom transition** from a case card to its case page and from a Library card to its page (iOS 18+; below
     that the normal push). One flag; check Reduce Motion on the device (not verified how the system degrades).
  4. **Header items:** the header Crisis button as a `Stack.Toolbar.Button` with `tintColor` rose and
     `separateBackground`, so on iOS 26 it sits in its own glass capsule apart from other items; an overflow
     `Stack.Toolbar.Menu` on the case page. This only applies where a screen uses the native header; the app
     draws its own compact bar today (MotionStack, program §3 rule 5, Y-11d), so treat this as later in v2 and
     keep the drawn bar on web.
  5. **Library search:** `Stack.SearchBar` in the Library header gives the iOS 26 bottom-integrated search field.
     Making Library a `role="search"` tab is possible (iOS 26.1+), keeps five tabs, but changes how the tab looks
     and remounts it; that is an owner decision, default no.
  6. **Capture sheet:** keep the router form sheet. Try `sheetBackgroundEffect` (4.31.0) for the system sheet
     material on iOS 26.1+ (values not verified), and two detents only if the keyboard case still works.
- **Web fallback:** all of these are iOS-only tags in the docs; the link, the drawn bar and the existing search
  field remain.
- **Avoid:** `unstable_sheetFooter`, `unstable_nativeProps`, `ExperimentalStack`, react-native-screens 5.0 beta.
- **Risk:** low for menus and zoom; medium for moving headers to native (a layout change on every screen).
- **Sources:** https://docs.expo.dev/versions/latest/sdk/router/stack/ ,
  https://docs.expo.dev/versions/latest/sdk/router/link/ , https://expo.dev/changelog/sdk-58 ,
  https://github.com/software-mansion/react-native-screens/releases . Verified: docs, installed code.

### 4.5 Tab bar bottom accessory (the case in the room): improve now (no new module)
- **Installed:** `NativeTabs.BottomAccessory` (iOS 26+) with `NativeTabs.BottomAccessory.usePlacement()` returning
  `"regular" | "inline"`. Two copies of the child render at once and share no state, so state must come from
  props or a store (installed code: `build/native-tabs/hooks.d.ts`). The system draws the glass; `backgroundColor`
  and `blurEffect` on `NativeTabs` do nothing on iOS 26+.
- **Recommendation:** keep it one line and private-label only, and give it the shape of a system accessory:
  a leading static SF Symbol (`heart.text.square`, rose, as the OR tab), the label, and a trailing short state
  (for example "3 of 7 ready" from the prep checklist, tabular figures). Use `usePlacement()`: full line in
  `regular`, symbol plus shortened label in `inline`. Text colour from `PlatformColor("label")` rather than the
  theme, since the glass adapts on its own; OR-dim keeps its palette as now. Try
  `minimizeBehavior="onScrollDown"` behind a flag so the accessory folds beside the tab bar while reading long
  pages; the current value is `"never"`, and Flowline rule 5 says chrome stays put, so default off.
- **Fallback:** iOS 16.4 to 18, glove mode (JavaScript tabs) and web have no accessory. Optional: a `RoomPill`
  drawn above the JavaScript tab bar with `FloatingSurface`. The OR tab stays the real route.
- **Privacy:** unchanged: nothing while locked or covered (the tab bar is above the cover).
- **Avoid:** timers or anything that ticks every second in both copies; a pulsing or breathing symbol (nothing
  loops); patient detail beyond the private label.
- **Source:** https://docs.expo.dev/router/advanced/native-tabs/ . Verified: docs, installed code.

### 4.6 Typography through the system font API: adopt now (no module)
- **Fact (installed code):** `RCTFontUtils.mm:378-382` maps `fontFamily` `"system-ui"`, `"ui-serif"`,
  `"ui-rounded"` and `"ui-monospace"` to the system font designs. So SF Pro Rounded and New York need no
  font file and keep Dynamic Type and all weights.
- **Recommendation:** `ui-rounded` for the numeral roles only (`numeral`, `numeralLarge`, `numeralHero` in
  `constants/theme.ts`): dose heroes, ring centres, counts, the Log badge-like tallies. Body and titles stay SF
  Pro. This is the single cheapest change that makes numbers read as Gas's own. On web use
  `ui-rounded, system-ui, sans-serif` (Safari draws SF Rounded; other browsers fall back). Check on a device that
  `fontVariant: ["tabular-nums"]` still holds in the rounded design (not verified).
- **Avoid:** New York (`ui-serif`) on working surfaces; custom font files; variable fonts. `expo-font` 58 does
  support variable fonts (SDK 58 changelog), but a bundled font loses the system's optical sizes and adds launch
  work for no gain here.
- **Source:** https://docs.expo.dev/versions/latest/sdk/font/ , https://expo.dev/changelog/sdk-58 . Verified:
  installed code (system designs), docs (variable fonts).

### 4.7 Gradients, shadows and blur as style keys: adopt now (no module)
- **Fact (installed code):** `react-native/Libraries/StyleSheet/StyleSheetTypes.js:891-895` lists `boxShadow`,
  `filter`, `mixBlendMode` and `backgroundImage` (un-prefixed) on `ViewStyle` in 0.88.2. The Expo linear-gradient
  page itself points to `backgroundImage` as the no-dependency route.
- **Gas use:** scroll-edge fades above the sticky action bar and under headers; a faint radial wash behind the
  Year in Gas hero; the Floating level's single shadow through `boxShadow` (one definition for iOS, Android, web).
- **Verdicts:** `expo-linear-gradient` 58.0.4: **avoid** (nothing it does is missing). `expo-blur` 58.0.7:
  **avoid in 2.0** (the only use would be a backdrop blur for the Floating level on iOS below 26, where the
  opaque style is fine; known issue: the blur does not update when it renders before dynamic content).
- **Source:** https://docs.expo.dev/versions/latest/sdk/linear-gradient/ ,
  https://docs.expo.dev/versions/latest/sdk/blur-view/ , https://reactnative.dev/docs/0.88/view-style-props .
  Verified: installed code, docs.

### 4.8 Rings: Reanimated 4 with react-native-svg now; Skia later in v2
- **Why not Animated:** `NativeAnimatedAllowlist.js` allows only style keys such as `opacity` and `transform`;
  `strokeDashoffset` is not there, so an Animated ring runs on the JavaScript thread (installed code).
- **Reanimated route (no new native code):** `Animated.createAnimatedComponent(Circle)` with `useAnimatedProps`,
  or CSS transitions on SVG props (Reanimated 4.4+, experimental, on by default). `strokeDasharray`,
  `strokeDashoffset`, `r`, `cx`, `d` animate on iOS, Android and web (docs). Needs the B-06i stub and the "no
  Reanimated import" program rule lifted (the motion research owns that decision); versions stay at the SDK pins
  (reanimated 4.7.1; worklets should move from the 0.13.0 override to the pinned 0.13.3).
- **Gas use:** `PaceRing` on Today grows to a hero (about 64 pt) that fills once on first appearance and animates
  on change; a new `MinimumRing` for the top three or four ACGME minimums at the head of Progress, with the bars
  kept below as the detail; ring centre numeral in `ui-rounded`. Round caps, hairline track, teal only (being
  behind pace is not red, as the code comment already says). Reduce Motion: drawn at the final value.
- **Skia (`@shopify/react-native-skia`), adopt later in v2 (build B), only if needed:**
  - **Version:** 2.14.0, which is what `npx expo install` gives on SDK 58 and what SDK 59 still pins (registry;
    published 1 Oct 2026, the last scoped release). The library has moved to unscoped `react-native-skia`
    (`release-2.x` 2.15.7, `latest` 3.15.1 on Graphite, 23 Dec 2026). Stay on the Expo pin for 2.0; do not take
    v3 (sixteen minor releases in ten weeks, new backend, needs iOS 15.1+, Android API 26 and Vulkan).
  - **What only Skia gives:** a sweep (angular) gradient along the ring, a soft end-cap shadow and glow, shader
    backgrounds, and an off-screen image of a drawn card (a shareable Year in Gas card).
  - **Web:** CanvasKit WASM is about 2.9 MB gzipped and loads asynchronously. Do not load it: `Ring.ios.tsx` uses
    Skia, `Ring.tsx` keeps SVG, so the web export never imports Skia.
  - **Cost:** a prebuilt Skia library in the binary. The docs no longer state the size; earlier docs said about
    6 MB on iOS (not verified). Measure the build A and build B `.ipa` sizes and record both.
  - **Avoid:** a canvas per list row; Skia on crisis pages; Skia text for clinical numbers (keep real `Text` for
    Dynamic Type and VoiceOver); `victory-native` in 2.0.
- **Sources:** https://docs.swmansion.com/react-native-reanimated/docs/guides/animating-svg ,
  https://docs.expo.dev/versions/latest/sdk/skia/ ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/installation/ ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/migration/ ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/web/ . Verified: docs, registry, installed
  code.

### 4.9 Charts
| Option | Version read | Verdict | Why |
|---|---|---|---|
| Keep SVG, animate with Reanimated | svg 15.16.0 | adopt now | Today's week bars and the Year in Gas calendar are pictures of numbers the card already says; they only need to draw in once. Web keeps working. |
| Swift Charts via `@expo/ui` `Chart` | 58.2.1 | adopt later in v2 | Native bar, line, area, point, pie (iOS 17+) and rectangle marks, `referenceLines`, `animate`. Good for "cases per month" bars with the ACGME pace as a reference line, and a category donut on Progress. Limits (v59 docs): single series, no axis control beyond `showGrid`, no selection or scrubbing. In the 58.2.1 package but documented only from v59. SVG twin for web. |
| `victory-native` (Skia) | 45.0.0, 16 Dec 2026 | 3.0 | Peers: unscoped `react-native-skia` >=2.15.5 <3, reanimated >=4.5, worklets >=0.10, RN >=0.86. Conflicts with Expo's scoped Skia pin; the two Skia packages cannot be installed together. Best choice if interactive scrubbing charts are wanted in 3.0. |
| `react-native-gifted-charts` | 1.4.83, 17 Nov 2026 | avoid | SVG plus Animated, no web support (separate web library), 86 open issues, its look is not Gas's. |
| `react-native-graph`, `react-native-wagmi-charts` | 1.6.1, 3.1.0 | avoid | Finance line charts; not Gas's data. |

Sources: https://docs.expo.dev/versions/v59.0.0/sdk/ui/swift-ui/chart/ ,
https://unpkg.com/@expo/ui@58.2.1/build/swift-ui/Chart/index.d.ts ,
https://github.com/FormidableLabs/victory-native-xl ,
https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts .

### 4.10 expo-symbols: keep, and route effects through one wrapper
- **Installed 58.0.5.** `animationSpec` supports only `bounce`, `pulse`, `scale` and variable colour (installed
  code: `SymbolModule.types.d.ts:133`). Draw-on, replace, wiggle, rotate and breathe are not there.
- **Recommendation:** keep `SymbolView` for static symbols; add an `effect` prop to `components/ui/Symbol` that on
  iOS renders `expo-image` with `sf:` (§4.3) when an effect or a replace transition is asked for. Also use
  hierarchical rendering (`type="hierarchical"`) for the larger empty-state symbols; the wrapper pins
  `monochrome` today.
- **Source:** https://docs.expo.dev/versions/latest/sdk/symbols/ . Verified: docs, installed code.

### 4.11 expo-mesh-gradient: adopt later in v2, two places at most
- **Package:** `expo-mesh-gradient` ~58.0.4 (registry). New native module: build B. `MeshGradientView` wraps
  SwiftUI `MeshGradient`: iOS 18+, an empty view below that (published `ios/MeshGradientView.swift`), no web
  build.
- **Gas use:** the weekly review hero (`app/weekly-review.tsx`) and the Year in Gas or welcome hero, static, in
  the teal-to-ink range of the icon, with a `backgroundImage` gradient underneath as the fallback for iOS 16.4 to
  17 and web.
- **Avoid:** working surfaces (Flowline: matte, calm instrument); animated points; `mask` (child gestures are
  ignored).
- **Source:** https://docs.expo.dev/versions/latest/sdk/mesh-gradient/ . Verified: docs, registry.

### 4.12 Native menus and context menus: which library
- **Use:** `Link.Menu` for rows (§4.4), `Stack.Toolbar.Menu` for header menus, `@expo/ui` `Menu` for a single
  in-page control (§4.2).
- **Avoid:** `zeego` 3.0.6 (last publish 21 Mar 2025; exact-pinned peers `react-native-ios-context-menu` 3.1.0,
  `react-native-ios-utilities` 5.1.2, `@react-native-menu/menu` 1.2.2, all behind current releases; compatibility
  with React Native 0.88 not verified); `@react-native-menu/menu` 2.4.0 and `react-native-ios-context-menu` 3.2.1
  (extra native modules for what the router and `@expo/ui` already do).
- **Source:** https://github.com/nandorojo/zeego . Verified: registry.

### 4.13 Date, wheel, segmented, slider, toggle
- **Date and time:** `@expo/ui` `DatePicker` (§4.2). `@react-native-community/datetimepicker` 9.3.1 (SDK pin
  9.2.1): avoid, a second module for the same control.
- **Wheel picker:** avoid for weight and age; the stepper and `AdaptiveSlider` are faster with gloves.
- **Segmented control:** keep `components/ui/Segmented.tsx` and give it a sliding thumb with Reanimated; the
  native control cannot meet the glove target.
- **Slider:** keep `@react-native-community/slider` 5.2.1 (already native, picks up the system look).
- **Toggle:** React Native `Switch` is `UISwitch` and takes the iOS 26 look with no work.

### 4.14 App icon: Icon Composer, adopt now (asset work, build A)
- **Fact (installed code):** `@expo/prebuild-config` `withIosIcons.js:87-139,248` handles a `.icon` path given as
  a string in `ios.icon` ("Liquid glass icons (.icon) should be provided as a string to the ios.icon property").
  Docs: supported from SDK 54; the `.icon` holds its own dark variant. SDK 58 builds with the iOS 27 SDK, so the
  EAS image has a new enough Xcode.
- **Recommendation:** `"ios": { "icon": "./assets/gas.icon" }` in `app.json`, built from concept A (the breathing
  bag, `ops/design/icon/PROMPTS.md`, rows K-38 to K-40): background layer (ink to dark teal), bag as the
  foreground layer, set default, dark, clear and tinted appearances in Icon Composer. Keep the top-level `icon`
  PNG for Android and web; add `android.adaptiveIcon.monochromeImage` for themed icons. Fix the duplicated
  entries in `android.blockedPermissions` while `app.json` is open.
- **Avoid:** alternate (user-selectable) icons in 2.0: `expo-dynamic-app-icon` 1.2.0 dates from Jul 2023 and
  `expo-app-icon` 1.7.0 peers on Expo 52 to 56 only.
- **Not verified:** how iOS 18 and earlier render the `.icon` (Apple says Xcode generates a matching flat icon);
  check on an iOS 18 simulator.
- **Source:** https://docs.expo.dev/guides/app-icons/ ,
  https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer . Verified: docs,
  installed code.

### 4.15 Splash: static native image with a short handoff, adopt now
- **Fact (docs):** `expo-splash-screen` ~58.0.16; the native splash is a static image plus background (light and
  dark); `SplashScreen.setOptions({ duration, fade })` controls the fade-out (the `fade` option is listed as iOS
  only). No native Lottie or video splash.
- **Recommendation:** make the splash backgrounds the theme's page colours (light is `#ffffff` today; the dark
  `#0C1220` already matches), keep the icon mark at the same size and position as the first frame of the app's
  own launch mark, call `setOptions({ duration: 250, fade: true })`, and let the first screen's `Appear` do the
  rest. That reads as one continuous motion without an animation library.
- **Avoid:** `lottie-react-native` 7.5.3 and Rive (`@rive-app/react-native` 0.5.20, needs Nitro modules) in 2.0:
  both need authored assets, tend to loop, and add native code for one second of launch.
- **Source:** https://docs.expo.dev/versions/latest/sdk/splash-screen/ . Verified: docs, registry.

### 4.16 @callstack/liquid-glass: avoid
`@callstack/liquid-glass` 0.8.2 (18 Dec 2026) offers the same `UIGlassEffect` view as expo-glass-effect, which
is already in the binary. Source: https://github.com/callstack/liquid-glass . Verified: docs, registry.

---

## 5. Screen by screen

| Screen | Change | Modules | Fallback (web, old iOS, Reduce settings) |
|---|---|---|---|
| Tab bar accessory, case in the room | Symbol, label, trailing prep count; `usePlacement()`; system label colours | expo-router (installed) | None on web and iOS below 26; optional `RoomPill` |
| Today, pace ring | 64-pt animated ring, rounded numeral in the centre, fills once | reanimated, svg, `ui-rounded` | Same SVG drawn at the final value |
| Log, Progress | Three or four `MinimumRing`s above the existing bars; later a month bar chart with a pace line | reanimated, svg; later `@expo/ui` `Chart`; Skia only for an angular gradient | SVG twin |
| Drug and tool pages, dose hero | Rounded tabular numerals; later a native digit roll on weight change | `ui-rounded`; later `@expo/ui` `Text` | Plain `Text`; instant under Reduce Motion |
| Capture sheet | Glass bottom action row; one-shot symbol confirmation; try `sheetBackgroundEffect` | expo-glass-effect, expo-image, screens 4.31 | Opaque row; static icon |
| Case page | Glass sticky action bar; zoom in from the card; "more" menu | expo-glass-effect, expo-router, `@expo/ui` `Menu` | Opaque bar; push; existing buttons |
| Today and Plan case cards, Log rows | Long-press `Link.Menu`; `sf:replace` on check-off | expo-router, expo-image | Swipe row and on-screen buttons stay |
| Library | `Stack.SearchBar`; `Link.Preview` and menu on rows; blurhash on images | expo-router, expo-image | Existing search field and rows |
| Dates (case date, rotations, reminder) | Native `DatePicker` | `@expo/ui` | Current control |
| Weekly review, Year in Gas, welcome | Static mesh hero; shareable card (if Skia is in) | expo-mesh-gradient, Skia | `backgroundImage` gradient |
| Crisis list and crisis pages | Nothing. Opaque, static, no host views. Import-ban test | none | - |
| App lock cover | Nothing. Opaque | none | - |
| Icon and splash | Layered `.icon`; matched splash and first frame | Icon Composer, expo-splash-screen | PNG icon on Android and web |

---

## 6. Builds

**No build needed (native code already in the binary; dev build or web preview is enough to look):**
expo-glass-effect, Reanimated-driven SVG rings, `ui-rounded` numerals, `backgroundImage` and `boxShadow`,
`Link.Menu`, `Link.Preview`, zoom transitions, `Stack.Toolbar`, `Stack.SearchBar`, the accessory rework. One
caution: confirm the last TestFlight binary really contains `ExpoGlassEffect` and Reanimated (they are autolinked
in the current tree; a binary built before they arrived would draw the fallbacks).

**TestFlight build A (new native modules and `app.json` changes):** `@expo/ui` ~58.2.0, `expo-image` ~58.0.19,
the Icon Composer `.icon` in `ios.icon`, splash colour change, plus whatever the motion, haptics and widgets
research adds. Bump `expo-router` to the SDK pin ~58.1.1 in the same build.

**TestFlight build B (only if build A shows the need):** `@shopify/react-native-skia` 2.14.0 for the angular
gradient rings and the share card, `expo-mesh-gradient` ~58.0.4 for the two heroes. Record the `.ipa` size before
and after.

**Web gate pattern for every item:** platform file split (`X.ios.tsx` native, `X.tsx` fallback) so the web export
never imports the native package; a named constant switch beside `NATIVE_SHELL` in `content/shell.ts`; the
`requireOptionalNativeModule` guard so an older binary draws the fallback; a test that the web bundle contains no
`@expo/ui/swift-ui`, Skia or CanvasKit import, and that crisis routes import none of the modules in §4.

---

## 7. Owner steps

1. Approve lifting the Reanimated import rule and the B-06i Metro stub (the native code is already in the binary;
   rings, the segmented thumb and Skia all depend on it).
2. Approve the two-build split in §6 and the short list in build A (`@expo/ui`, `expo-image`).
3. Build the layered icon in Apple's Icon Composer from concept A and export `gas.icon` (default, dark, clear,
   tinted); record the image licence as D-10 requires.
4. On an iPhone with iOS 26 or 27, look at the glass sticky bar and toast in light, dark and OR-dim, with Reduce
   Transparency and Increase Contrast on, and with gloves; say whether OR-dim gets glass or stays opaque.
5. Decide: may the tab bar minimise on scroll (`minimizeBehavior="onScrollDown"`)? Default no (chrome stays put).
6. Decide: should Library become the system search tab (`role="search"`)? Default no.
7. After build A, decide whether the rings need Skia's angular gradient (build B) or the SVG rings are enough.

---

## 8. Not verified

- Skia's current binary size on iOS (the docs no longer state it).
- That `fontVariant: ["tabular-nums"]` holds with `ui-rounded` on device.
- The accepted values of react-native-screens' `sheetBackgroundEffect`.
- How zoom transitions degrade under Reduce Motion, and whether an open context menu is dismissed when the app
  goes to the background (matters for the lock cover; test before menus ship on private rows).
- How an Icon Composer icon renders on iOS 18 and earlier, and the exact list of appearances a `.icon` carries
  (the Expo guide confirms dark is handled inside Icon Composer; clear and tinted are from Apple's tool, whose
  page was not fetched).
- zeego's behaviour on React Native 0.88 (not tested; judged on its publish date and pinned peers).
- `@expo/ui` `Chart` behaviour in 58.2.1 beyond its type definitions (documented only from v59).
- Whether the last shipped TestFlight binary contains `ExpoGlassEffect`, Reanimated and Worklets.
- VoiceOver output of Swift Charts through `@expo/ui`.

---

## 9. Sources

- Expo SDK 58 changelog (15 Oct 2026): https://expo.dev/changelog/sdk-58
- Expo SDK 56 changelog (Expo UI stable): https://expo.dev/changelog/sdk-56
- expo-glass-effect: https://docs.expo.dev/versions/latest/sdk/glass-effect/
- Expo UI: https://docs.expo.dev/versions/latest/sdk/ui/ , https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/modifiers/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/gauge/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/bottomsheet/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/contextmenu/ ,
  https://docs.expo.dev/versions/latest/sdk/ui/universal/ ,
  https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/ ,
  https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/menu/ ,
  https://docs.expo.dev/versions/v58.0.0/sdk/ui/drop-in-replacements/datetimepicker/ ,
  https://docs.expo.dev/versions/v59.0.0/sdk/ui/swift-ui/chart/ ,
  https://docs.expo.dev/guides/expo-ui-swift-ui/ ,
  https://expo.dev/blog/liquid-glass-app-with-expo-ui-and-swiftui
- expo-router: https://docs.expo.dev/versions/latest/sdk/router/ ,
  https://docs.expo.dev/versions/latest/sdk/router/stack/ , https://docs.expo.dev/versions/latest/sdk/router/link/ ,
  https://docs.expo.dev/versions/latest/sdk/router/native-tabs/ , https://docs.expo.dev/router/advanced/native-tabs/
- react-native-screens releases: https://github.com/software-mansion/react-native-screens/releases
- expo-image: https://docs.expo.dev/versions/latest/sdk/image/
- expo-symbols: https://docs.expo.dev/versions/latest/sdk/symbols/
- expo-blur: https://docs.expo.dev/versions/latest/sdk/blur-view/
- expo-linear-gradient: https://docs.expo.dev/versions/latest/sdk/linear-gradient/
- expo-mesh-gradient: https://docs.expo.dev/versions/latest/sdk/mesh-gradient/
- expo-font: https://docs.expo.dev/versions/latest/sdk/font/
- expo-splash-screen: https://docs.expo.dev/versions/latest/sdk/splash-screen/
- App icons: https://docs.expo.dev/guides/app-icons/ ,
  https://developer.apple.com/documentation/xcode/creating-your-app-icon-using-icon-composer
- Skia: https://docs.expo.dev/versions/latest/sdk/skia/ , https://github.com/wcandillon/react-native-skia ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/installation/ ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/web/ ,
  https://wcandillon.github.io/react-native-skia/docs/getting-started/migration/
- Reanimated, animating SVG: https://docs.swmansion.com/react-native-reanimated/docs/guides/animating-svg
- Charts: https://github.com/FormidableLabs/victory-native-xl , https://nearform.com/open-source/victory-native/docs/ ,
  https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts
- Menus: https://github.com/nandorojo/zeego
- Liquid Glass alternatives: https://github.com/callstack/liquid-glass
- Apple, Materials (Human Interface Guidelines): https://developer.apple.com/design/human-interface-guidelines/materials
- React Native 0.88 view style props: https://reactnative.dev/docs/0.88/view-style-props
- Registry reads (`npm view`, 24 Dec 2026) for every version and date quoted above.
