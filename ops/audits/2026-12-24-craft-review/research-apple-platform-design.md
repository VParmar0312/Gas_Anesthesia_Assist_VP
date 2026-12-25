# Apple platform design, late 2026: guidance for Gas

Read-only research, 24 Dec 2026. Nothing in the repository was changed. Paths are repository-relative unless absolute.

## 1. One-screen summary

- Gas already runs on the right foundation: a native `UITabBarController` through `expo-router/native-tabs`, a bottom
  accessory for the case in the room, native stack bars, a native form sheet for Capture, SF Symbols, system font,
  Dynamic Type roles with caps, and a strict motion and haptics table.
- The gap is that the native parts are **fed custom views**, so the system cannot do its job. The header's right side
  is one React view (`expo/components/ui/index.tsx:333`), so iOS 26 wraps a text button and two icons in one glass
  capsule; the bars carry an opaque colour (`expo/components/ui/MotionStack.tsx:35`); Back carries a "Back" label
  (`MotionStack.tsx:51`); pinned bars are opaque strips with a hairline; info sheets are JavaScript modals.
- iOS 27 (released Sept 2026; 27.3 on 14 Dec 2026) rewards standard components more: a uniform toolbar under floating
  bars for standard toolbars only, a user slider from "ultra clear" to "fully tinted" glass, a prominent tab role,
  landscape Dynamic Island, sharper layered icons. All of it arrives free for system bars and not for custom ones.
- Biggest look-and-feel wins, in order: (1) native bar items with correct grouping and one prominent action,
  (2) scroll edge effects in place of opaque chrome and dividers, (3) a layered Icon Composer icon, (4) native
  detent sheets and context menus, (5) symbol weight, rendering mode and three effects, (6) a Live Activity for the
  case in the room, (7) widgets and one or two Controls.
- Three recommendations touch recorded decisions and are marked: large titles (D-103), a search tab (five tabs,
  `ops/design/IA.md` B-16), and any new native module (D-97, which the owner has said the plan may lift).
- Not verified here: anything that needs a phone or a build. Every "how in Gas" below is a proposal read from
  documentation and installed type files, not a tested change.

## 2. Method and what was read

Apple's Human Interface Guidelines were fetched as JSON from `developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json`
and read in full or by section: tab bars, toolbars, sheets, search fields, materials, color, typography, SF Symbols,
motion, playing haptics, app icons, widgets, Live Activities, controls, App Shortcuts, layout, accessibility, lists and
tables, charts, buttons, segmented controls, progress indicators, action sheets, context menus, menus, loading,
feedback, branding, activity rings, gauges. Their change logs show edits through 28 Oct 2026 (app icons), 13 Oct 2026
(widgets, Live Activities), 9 Sept 2026 (layout), 8 June 2026 (tab bars, search fields, app icons, App Shortcuts),
24 Mar 2026 (sheets).

WWDC sessions read through their transcripts: WWDC25 219 "Meet Liquid Glass", 356 "Get to know the new design
system", 337 "What's new in SF Symbols 7"; WWDC26 102 "Platforms State of the Union", 250 "Principles of great
design", 251 "Communicate your brand identity on iOS", 292 "Design intuitive search experiences", 277 "WidgetKit
foundations", 223 "Live Activities essentials". Expo SDK 58 documentation for native tabs, stack, stack toolbar,
glass effect, symbols, haptics. Installed type files in `expo/node_modules` for prop names.

Gas evidence: iPhone 17 Pro simulator shots on iOS 26.2 in `ops/audits/shots/ultracode/` (19 Dec 2026), web-export
shots in `ops/review-pack/screens/` (16 Dec 2026, older and not native), and source files cited by line.

## 3. What changed on the platform, 2025 to 2026

### iOS 26 (Liquid Glass)

| Fact | Source |
|---|---|
| Liquid Glass is a functional layer for controls and navigation that floats above content. It does not belong in the content layer. | https://developer.apple.com/design/human-interface-guidelines/materials |
| Never stack glass on glass. Two variants, regular and clear; clear only over media with a dimming layer. | https://developer.apple.com/videos/play/wwdc2025/219/ |
| Tint only primary elements; put brand colour in the content layer, where glass picks it up. | https://developer.apple.com/videos/play/wwdc2025/219/ , https://developer.apple.com/design/human-interface-guidelines/color |
| Tab bars float; they may minimise on scroll; a bottom accessory can sit above them; a search tab sits at the trailing end. | https://developer.apple.com/design/human-interface-guidelines/tab-bars |
| Toolbars: remove custom backgrounds, group items by function, do not group a symbol with text, one prominent action on the trailing side. | https://developer.apple.com/design/human-interface-guidelines/toolbars , https://developer.apple.com/videos/play/wwdc2025/356/ |
| Scroll edge effects replace dividers: soft by default on iOS, hard for pinned accessory views and interactive text; one per view. | https://developer.apple.com/videos/play/wwdc2025/356/ |
| Shapes are fixed, capsule or concentric (inner radius = parent radius minus padding). | https://developer.apple.com/videos/play/wwdc2025/356/ |
| Action sheets spring from the control that was tapped. | https://developer.apple.com/videos/play/wwdc2025/356/ |
| App icons are layered; default, dark, clear and tinted appearances; built in Icon Composer. | https://developer.apple.com/design/human-interface-guidelines/app-icons |
| SF Symbols 7: Draw On and Draw Off, variable draw, gradients, better Magic Replace. | https://developer.apple.com/videos/play/wwdc2025/337/ |
| Reduce Transparency makes glass frostier, Increase Contrast makes it black or white with a border, Reduce Motion removes its elastic behaviour; all automatic for system glass. | https://developer.apple.com/videos/play/wwdc2025/219/ |

### iOS 27

| Fact | Source |
|---|---|
| Glass diffuses complex content better, with a darker edge and brighter highlights. A Settings slider runs from "ultra clear" to "fully tinted". Apps using system glass get this without recompiling. | https://developer.apple.com/videos/play/wwdc2026/102/ , https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/ |
| When content scrolls under floating bars a uniform toolbar appears. Automatic for standard toolbars; adjustable with the scroll edge effect APIs. | same two sources |
| A `prominent` tab role pins one tab on its own surface at the trailing edge; it stays visible when the bar minimises. UIKit: `UITabBarController.prominentTabIdentifier`. | https://developer.apple.com/videos/play/wwdc2026/102/ , https://swiftjectivec.com/iOS-27-Notable-UIKit-Additions/ , https://docs.expo.dev/versions/latest/sdk/router-native-tabs/ |
| Search tab has two styles: standard (landing page) and prominent button (keyboard at once, as in Phone). | https://developer.apple.com/videos/play/wwdc2026/292 , https://developer.apple.com/design/human-interface-guidelines/search-fields |
| Toolbar items take a `visibilityPriority`; an overflow menu container; a pinned trailing item; navigation bars can minimise on scroll. | https://developer.apple.com/videos/play/wwdc2026/102/ , https://swiftjectivec.com/iOS-27-Notable-UIKit-Additions/ |
| Live Activities show in the Dynamic Island in landscape, where compact views cannot grow in width. | https://developer.apple.com/videos/play/wwdc2026/223/ |
| Icon Composer builds icons from several glass layers, adds refraction annotations and previews earlier OS releases. The HIG added "icon format options" on 28 Oct 2026. | https://developer.apple.com/videos/play/wwdc2026/102/ , https://developer.apple.com/design/human-interface-guidelines/app-icons |
| App Intents gain schemas, View Annotations and Spotlight indexing; the HIG now says to prefer app schemas for common domains and App Shortcuts for unique features. | https://developer.apple.com/wwdc26/guides/ios/ , https://developer.apple.com/design/human-interface-guidelines/app-shortcuts |
| iOS apps resize on iPad and in iPhone Mirroring; iPhone Duo (foldable) has a compact outer and regular inner display, asymmetric safe areas, and an inner display that ignores supported orientations. | https://developer.apple.com/videos/play/wwdc2026/102/ ; Duo details from a search summary of Apple Tech Talk 111466, **not read directly** |
| `UIDesignRequiresCompatibility` (the opt-out from Liquid Glass) is removed in iOS 27. | https://docs.expo.dev/router/advanced/stack/ |
| The redesigned Health app (iOS 27.3, 14 Dec 2026) reorders its Insights summary by time of day and by what changed. | https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/ |

Not found: a WWDC26 session dedicated to the design system or to SF Symbols 8. The WWDC26 iOS guide lists 250, 251,
290 and 292 as its design sessions. Session 290 ("Craft clear names for features and labels") was not read.

## 4. Where Gas stands today

| Observation | Evidence |
|---|---|
| Native tab bar with a bottom accessory, never minimising. | `expo/components/shell/NativeShellTabs.ios.tsx:86-106` |
| `backgroundColor={t.chrome}` on the native tabs. Expo's reference says this prop has no effect on iOS 26 and later. | `NativeShellTabs.ios.tsx:88`; https://docs.expo.dev/versions/latest/sdk/router-native-tabs/ |
| Two of five tab icons have no filled selected form (`calendar`, `square.and.pencil`). The OR icon is a rasterised vector-icon image in fixed rose, not an SF Symbol. | `NativeShellTabs.ios.tsx:108`, `:133`, `:118-123` |
| Stack bars carry an opaque colour, an empty title until scroll, and "Back" as the back title. | `expo/components/ui/MotionStack.tsx:35`, `:50-51` |
| The header's right side is a custom React view passed as `headerRight`. On the drug page the note icon, the star and the text "Crisis" sit in one glass capsule. | `expo/components/ui/index.tsx:333`; `ops/audits/shots/ultracode/library-drug-1_dark_default_after.png` |
| Today's root shows a tall empty bar band with one glass button above an in-page title. | `ops/audits/shots/ultracode/today_light_default_after.png` |
| The case page's "Case done · log it" sits in an opaque white strip with a hairline. Cards nest three deep (section card, outlined "Edit list", railed item). | `ops/audits/shots/ultracode/case-case-demo-lap-chole_light_default_after.png` |
| Capture is a native form sheet, full height only. Cancel is leading; the trailing position, where a sheet's confirming action belongs, holds a filled red "Crisis". | `expo/app/_layout.tsx:54-62`; `ops/audits/shots/ultracode/capture_light_default_after.png` |
| Info and editor sheets are React Native modals, not native detent sheets. | `expo/components/ui/InfoSheet.tsx:23-27`, `expo/features/CaseEditorSheet.tsx:513-517` |
| SF Symbols draw in one weight (regular), monochrome, with no effects. | `expo/components/ui/Symbol.ios.tsx:17-25` |
| At the largest text size the text grows but the leading icon does not. | `ops/audits/shots/ultracode/today_light_largest_after.png` |
| Large Content Viewer is offered on capped buttons only. | `expo/components/ui/Button.tsx:157-160` |
| No context menus or link previews anywhere; swipe rows are a PanResponder. | `rg` found no `Link.Menu`, `Link.Preview` or `ContextMenu` in `expo/app`, `components`, `features`; `expo/components/flow/SwipeRow.tsx:8-16` |
| No dynamic system colours on native bars; tints come from the JavaScript palette. | `rg` found no `DynamicColorIOS` or `PlatformColor` |
| Haptics: eleven events mapped to success, warning, error, light, selection. | `expo/utils/hapticRules.ts:11-47` |
| The app icon is one PNG with a baked glow and highlights. | `expo/assets/images/icon.png`; `expo/app.json:7` |
| Portrait only; no iPad. | `expo/app.json:6`, `:20` |
| Installed: expo-router 58.0.35 with `Stack.Toolbar`, `Stack.SearchBar`, `Link.AppleZoom`; react-native-screens 4.31.0. `expo-glass-effect` and `@expo/ui` are dependencies of expo-router and `expo-keep-awake` of expo, so they are in `node_modules` but not declared in `expo/package.json`. | `expo/node_modules/expo-router/package.json:286`, `:299`; `expo/node_modules/expo/package.json:232` |
| React Native 0.88.2 maps `fontFamily: "ui-rounded"` and `"ui-serif"` to the system rounded and serif designs. | `expo/node_modules/react-native/ReactCommon/react/renderer/textlayoutmanager/platform/ios/react/renderer/textlayoutmanager/RCTFontUtils.mm:380-381` |

The crisis protocol, log list and progress screens have no simulator shot in the repository. The only images are the
web export of 16 Dec (`ops/review-pack/screens/or-crisis-malignant-hyperthermia__promax__light.png`,
`log__promax__light.png`), so their current native look is **not verified**.

## 5. Rules for Gas

Each rule: what, why, how in Gas, source, confidence. "Module" means a native module or `app.json` change and so a
new TestFlight build.

### Shell and tab bar

**R1. Hand bar items to the system as bar items, not as a view.** *(all stack screens; drug page, case page)*
- What: icon actions that belong together share one glass background; a text action gets its own; the screen's one
  confirming action is `prominent` and trailing.
- Why: Apple says not to group a symbol with text because it reads as one button, to give text buttons their own
  container, and to separate and tint the primary action. iOS 26 draws one capsule round any custom `headerRight`.
- How: replace `headerRight: () => <BarRight/>` (`components/ui/index.tsx:333`) with `Stack.Toolbar placement="right"`
  items. Installed types show `variant?: 'plain' | 'done' | 'prominent'`, `separateBackground`,
  `hidesSharedBackground` (`node_modules/expo-router/build/layouts/stack-utils/toolbar/shared.d.ts:9-10`, `:40`).
  Drug page: note and star share; Crisis is a separate item with a rose label and no filled background.
- Source: https://developer.apple.com/design/human-interface-guidelines/toolbars ,
  https://developer.apple.com/videos/play/wwdc2025/356/ , https://docs.expo.dev/router/advanced/stack-toolbar/
- Confidence: high on the rule; medium on the API (Expo calls the composition API alpha).

**R2. Use the system Back: a chevron, no "Back" word.** *(every pushed screen)*
- Why: "don't use a text label that says Back or Close".
- How: `headerBackButtonDisplayMode: "minimal"` in `MotionStack.tsx` in place of `headerBackTitle: "Back"` (`:51`);
  keep the long-press back menu. `BarBack.tsx:30-32` draws the word for first-in-stack screens: draw the chevron only.
- Source: https://developer.apple.com/design/human-interface-guidelines/toolbars , https://docs.expo.dev/router/advanced/stack/
- Confidence: high.

**R3. No custom bar backgrounds; scroll edge effects instead of opaque chrome and hairlines.** *(all screens; case page pinned action)*
- What: the top bar is transparent with the soft effect; a pinned bottom action sits in a native bottom toolbar.
- Why: custom backgrounds "overlay or interfere with" system effects; effects replace dividers; iOS 27's uniform
  toolbar under floating bars is applied to standard toolbars only.
- How: drop `headerStyle.backgroundColor` (`MotionStack.tsx:35`); set `scrollEdgeEffects` per edge (iOS 26+). On the
  case page (a root-level stack screen, so no tab bar) move "Case done · log it" to `Stack.Toolbar` with no
  placement (bottom) and `variant="prominent"`. Crisis pages keep a hard edge (R24).
- Source: https://developer.apple.com/design/human-interface-guidelines/toolbars ,
  https://developer.apple.com/videos/play/wwdc2025/356/ , https://developer.apple.com/videos/play/wwdc2026/102/
- Confidence: high on the rule; a bottom toolbar inside a tab screen needs a device check.

**R4. Titles: a native large title on the five tab roots, inline on scroll.** *(tab roots)* **Needs owner decision: D-103** (large titles were cut).
- Why: "Use a large title to help people stay oriented as they navigate and scroll"; iOS 26 type is bolder and
  left-aligned. Today's bar is currently an empty band (`today_light_default_after.png`).
- How: `Stack.Title large` or `headerLargeTitleEnabled`, with the scroll view's
  `contentInsetAdjustmentBehavior="automatic"`. Titles under 15 characters: "Today", "Plan", "OR", "Log", "Library".
  The date moves to a subtitle line. If D-103 stands, apply R3 so the band is at least not an opaque strip.
- Source: https://developer.apple.com/design/human-interface-guidelines/toolbars , https://docs.expo.dev/router/advanced/stack/
- Confidence: medium (surface budgets, D-61, must be re-measured).

**R5. Tab icons: SF Symbols for all five, filled when selected, no fixed-colour image.** *(tab bar)*
- Why: "Prefer filled symbols or icons for consistency with the platform"; glass tab bars flip their symbols light
  and dark with the content behind, which a pre-coloured raster cannot do, nor follow the iOS 27 tint slider.
- How: `NativeShellTabs.ios.tsx`: give Today and Log `{default, selected}` pairs; set `OR_ROSE_UNSELECTED = false`
  (`:31`) so OR is the SF Symbol already written at `:125-128`, rose only when selected. Check the symbol names in
  the SF Symbols app before use.
- Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars , https://developer.apple.com/videos/play/wwdc2025/219/
- Confidence: high on fills; medium on the rose change (an owner taste call; D-60 still holds either way).

**R6. One badge in the whole app.** *(Log tab)*
- Why: "Reserve badges for critical information so you don't dilute their impact."
- How: keep the ready-to-file count (`NativeShellTabs.ios.tsx:136-138`); add no second badge anywhere.
- Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Confidence: high.

**R7. The bottom accessory is for the one persistent thing: the case in the room.** *(tab bar)*
- What: stage, elapsed time and checklist count, in two layouts; never a screen's own action.
- Why: Apple: accessory views for persistent features such as playback; "keep screen-specific actions … with the
  content they support".
- How: `NativeShellTabs.ios.tsx:92-105` shows one line of text. Use `NativeTabs.BottomAccessory.usePlacement()`
  (`'regular' | 'inline'`) for a short inline form; add Large Content Viewer props to the capped text (`:101`).
  Two instances render, so state stays outside the component (Expo's note).
- Source: https://developer.apple.com/videos/play/wwdc2025/356/ , https://docs.expo.dev/router/advanced/native-tabs/
- Confidence: high.

**R8. Keep the tab bar from minimising in the OR; try it only on long reading pages.** *(tab bar)*
- Why: "Make sure the tab bar is visible"; minimising is offered for bars with an accessory, which then moves inline.
- How: `minimizeBehavior="never"` stays the default (`:89`). A trial of `onScrollDown` while a Library page is in
  front needs a phone. Expo notes minimise needs the ScrollView as the screen's first child and does not work with
  FlatList.
- Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars , https://docs.expo.dev/versions/latest/sdk/router-native-tabs/
- Confidence: medium.

### Search

**R9. Library search is a native search field with scope, recents and a designed empty state.** *(Library root)*
- What: an inline field under the title whose placeholder states the scope; a scope bar of at most five; recent
  searches inline on focus, removable by swipe with a clear-all; an empty state that repeats the query.
- Why: WWDC26 292 and the HIG: inline search for scoped search; start broad then narrow; show recents; show the
  search text in the no-results state.
- How: `features/Discovery.tsx:6` uses a `TextInput`. Move to `Stack.SearchBar` / `headerSearchBarOptions`
  (placements include `integrated`, `stacked`). Recents exist (`Discovery.tsx:406-409`, `:477`).
- Source: https://developer.apple.com/videos/play/wwdc2026/292 , https://developer.apple.com/design/human-interface-guidelines/search-fields
- Confidence: high.

**R10. Option: a prominent search tab.** *(tab bar)* **Needs owner decision: five tabs (`ops/design/IA.md`, B-16).**
- What: a sixth trigger with `role="search"`; on iOS 27, `prominent`, so it sits on its own surface and brings up
  the keyboard at once.
- Why: Apple recommends the button style "when people generally know what they're looking for", which is a drug
  lookup; Phone is the model. It would replace Today's in-content search row (`app/(tabs)/today/index.tsx:617`).
- How: `NativeTabs.Trigger role="search"` (iOS 26.1+), `prominent` (iOS 27+, Xcode 27+).
- Source: https://developer.apple.com/videos/play/wwdc2026/292 , https://docs.expo.dev/versions/latest/sdk/router-native-tabs/
- Confidence: medium. An Apple forum thread reports the iOS 27 morph not working in one setup
  (https://developer.apple.com/forums/thread/834952).

### Sheets and menus

**R11. A sheet has Cancel leading and one confirming action trailing; Crisis is neither.** *(Capture sheet)*
- Why: HIG sheets: Cancel on the leading edge, Done on the trailing edge; a primary role never goes to a red,
  destructive-looking button. A filled red control in the Done position reads as "destroy".
- How: trailing: a `prominent` teal item ("Build" or the checkmark) that is disabled until there is text. Crisis
  stays reachable as its own plain item with a rose label. Swiping down with text typed asks through an action sheet.
- Source: https://developer.apple.com/design/human-interface-guidelines/sheets , https://developer.apple.com/design/human-interface-guidelines/buttons
- Confidence: medium-high (the placement of Crisis is a safety choice for the owner).

**R12. Short sheets are native, with detents and a grabber; one sheet at a time.** *(InfoSheet, quick-log answers, a tool over a case)*
- What: medium detent for explanations and pickers; full height for composing; a non-modal medium sheet for a tool
  opened from a case, so the checklist stays visible and usable behind it.
- Why: HIG: support the medium detent for progressive disclosure, include a grabber, compose at full height,
  one sheet at a time, non-modal sheets for supplementary items that affect the parent.
- How: `InfoSheet.tsx:23-27` and `CaseEditorSheet.tsx:513` are modals. Use `presentation: "formSheet"` routes with
  `sheetAllowedDetents`, `sheetGrabberVisible`, `sheetLargestUndimmedDetentIndex`. The lock cover rule (B-14b) applies
  to every native sheet, as it does to Capture (`app/_layout.tsx:49-52`). D-75 is kept: tools stay one tap away.
- Source: https://developer.apple.com/design/human-interface-guidelines/sheets , https://docs.expo.dev/router/advanced/stack/
- Confidence: medium (Expo's page lists some sheet options under Android only; check on iOS).

**R13. Context menus and swipe actions say the same thing, everywhere or nowhere.** *(log list, Plan cards, Library rows)*
- Why: "Match top menu actions to swipe actions"; "Support context menus consistently"; every menu item is also in
  the main interface; destructive items last and marked; a preview that shows the real content.
- How: `Link.Preview` with `Link.Menu` on case cards and library rows (iOS only); the same two actions as
  `SwipeRow` (`components/flow/SwipeRow.tsx`). Expo notes previews are clunky under JavaScript tabs, so glove mode
  may need them off.
- Source: https://developer.apple.com/design/human-interface-guidelines/context-menus ,
  https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass , https://docs.expo.dev/router/reference/link-preview/
- Confidence: medium-high.

### Content layer

**R14. No glass in content; at most three custom glass surfaces in the app.** *(all)*
- Why: "Don't use Liquid Glass in the content layer"; "Limit these effects to the most important functional
  elements"; never glass on glass.
- How: candidates are floating, functional and transient: the Undo toast (`components/ui/Toast.tsx`) and a floating
  action. Use `GlassView` behind `isLiquidGlassAvailable()`, with an opaque fallback and
  `AccessibilityInfo.isReduceTransparencyEnabled()`. Do not animate its opacity (Expo's known issue). Cards, tiles,
  dose blocks and crisis steps stay opaque.
- Source: https://developer.apple.com/design/human-interface-guidelines/materials , https://docs.expo.dev/versions/latest/sdk/glass-effect/
- Confidence: high on the rule. Module: `expo-glass-effect` is already a dependency of expo-router; declaring it is
  still an owner-visible change.

**R15. One container level, concentric corners.** *(case page checklist, Today cards)*
- What: inner radius = outer radius minus padding; a card does not hold a bordered card that holds a bordered button.
- Why: Apple's concentricity rule; nested shapes with unrelated radii look "pinched or flared".
- How: tokens are badge 8, control 12, card 22 (`ops/design/TOKENS.md`). Inside a 22 pt card with 12 pt padding the
  inner radius is 10; with 16 pt it is 6. Add a concentric token, and in a section card replace the outlined
  "Edit list" button with a plain text action in the section header.
- Source: https://developer.apple.com/videos/play/wwdc2025/356/
- Confidence: medium-high.

**R16. Lists read as lists.** *(log list, Library results, Preferences)*
- What: leading symbol, title, one secondary line, trailing value or chevron; grouped sections with headers; text
  wraps instead of truncating; an info button only reveals information.
- Source: https://developer.apple.com/design/human-interface-guidelines/lists-and-tables
- How: `components/ui/Row.tsx` already has a numeral role for counts (`:56`, `:97`); make it the only row anatomy.
- Confidence: high.

**R17. Colour keeps one meaning each, and is tested under every glass setting.** *(all)*
- Why: "Avoid using the same color to mean different things"; tint only what needs emphasis; the HIG asks for light,
  dark and increased-contrast variants of every custom colour. D-60 already matches this.
- How: add to the gate matrix: iOS 27 slider at "ultra clear" and at "fully tinted", Reduce Transparency, Increase
  Contrast, OR-dim. Consider `DynamicColorIOS` for native bar tints so they change with the scheme without a render.
- Source: https://developer.apple.com/design/human-interface-guidelines/color , https://developer.apple.com/videos/play/wwdc2026/102/
- Confidence: high on the matrix; medium on `DynamicColorIOS`.

### Type and symbols

**R18. System type, one optional second voice for numerals.** *(pace number, dose numbers, timers)*
- Why: Apple names SF Rounded as a way to "provide an alternative typographic voice"; WWDC26 251 shows an app
  getting variety from system variants alone. Custom fonts cost Dynamic Type work.
- How: `fontFamily: "ui-rounded"` on `numeral`, `numeralLarge`, `numeralHero` (`constants/theme.ts:41-44`) keeps
  tabular figures. No New York in clinical text. Avoid weights under Regular. Needs an owner look on a phone.
- Source: https://developer.apple.com/design/human-interface-guidelines/typography , https://developer.apple.com/videos/play/wwdc2026/251
- Confidence: medium (taste).

**R19. At large text, icons grow and rows stack; what cannot grow gets the Large Content Viewer.** *(all; Today at AX5)*
- Why: "Increase the size of meaningful interface icons as font size increases"; "consider using a stacked layout";
  Apple: use the viewer only where items must stay small, never in place of Dynamic Type.
- How: size symbols from the text role and font scale (`today_light_largest_after.png` shows a 22 pt icon beside
  very large text). Add `accessibilityShowsLargeContentViewer` and `accessibilityLargeContentTitle` to every capped
  element: segmented control, chips, accessory text, the crisis timer footer. `Button.tsx:157-160` is the pattern.
- Source: https://developer.apple.com/design/human-interface-guidelines/typography ,
  https://developer.apple.com/documentation/uikit/uilargecontentviewerinteraction , https://reactnative.dev/docs/accessibility
- Confidence: high.

**R20. Symbols match their text and use three effects, each with one meaning.** *(all; checklist, favourite, save)*
- What: weight follows the adjacent text weight; hierarchical rendering for status glyphs; bounce once for "it
  happened", scale for "selected"; pulse is not used because nothing loops.
- Why: HIG: confirm the rendering mode in every context; "Apply symbol animations judiciously".
- How: `Symbol.ios.tsx:17-25` fixes `weight="regular"`, `type="monochrome"`. Pass weight, `type` and
  `animationSpec`. expo-symbols documents only `bounce`, `pulse`, `scale`; Draw On, Magic Replace and variable draw
  are **not** available there. Gate every effect on `useReducedMotion()`; none on crisis pages.
- Source: https://developer.apple.com/design/human-interface-guidelines/sf-symbols , https://docs.expo.dev/versions/latest/sdk/symbols/
- Confidence: high on weight and mode; medium on effects.

### Feel

**R21. Haptics by documented meaning, and a soft tick for the checklist.** *(case checklist, stage control, swipe rows)*
- What: notification for outcomes (as now); selection when a value changes (stage, stepper); impact when something
  lands (a swipe passing its threshold, a sheet reaching a detent, a ticked item). Crisis pages stay silent.
- Why: "Use system-provided haptic patterns according to their documented meanings"; "Avoid overusing haptics".
- How: add events to `utils/hapticRules.ts:11-22`. expo-haptics has impact styles Light, Medium, Heavy, Rigid, Soft.
  It plays nothing in Low Power Mode, during dictation or with the camera active, so the visible change stays the
  signal. Custom Core Haptics patterns are not in expo-haptics.
- Source: https://developer.apple.com/design/human-interface-guidelines/playing-haptics , https://docs.expo.dev/versions/latest/sdk/haptics/
- Confidence: high on the mapping; the checklist tick reverses a recorded choice in `ops/design/MOTION-HAPTICS.md` §3, so it is an owner call.

**R22. Motion comes from the system first; custom motion is brief, cancellable and rare.** *(navigation, case card to case page)*
- Why: "In apps, generally avoid adding motion to UI interactions that occur frequently"; "Let people cancel
  motion"; glass appears by changing its light, not by fading.
- How: keep native push and sheet motion. A zoom from a case card to its page (`Link.AppleZoom`, iOS 18+) is the
  one flourish worth testing; Expo marks it alpha with known header glitches. Reduce Motion stays instant
  (`MotionStack.tsx:48`).
- Source: https://developer.apple.com/design/human-interface-guidelines/motion , https://docs.expo.dev/router/advanced/zoom-transition/
- Confidence: medium.

### Screens with their own rules

**R23. The stage control is a real segmented control.** *(case page: Prep / In room / Log)*
- Why: a segmented control is right for "closely related subviews"; nouns, equal widths, five or fewer, text or
  icons but not both. The system control gets the glass knob during interaction.
- How: `components/ui/Segmented.tsx` is custom. A native one needs a module (`@expo/ui` or the community segmented
  control). If it stays custom, add the selection haptic and the Large Content Viewer.
- Source: https://developer.apple.com/design/human-interface-guidelines/segmented-controls
- Confidence: medium. Module.

**R24. Crisis pages take stability over polish.** *(crisis protocol)*
- What: opaque content, no custom glass, no symbol effects, no haptics, no minimising bar; the pinned timer bar is
  opaque or uses the hard edge effect; the screen stays awake.
- Why: Apple reserves the hard effect for pinned accessory views and interactive text; "avoid steady-state overlap
  between content and glass". The existing rules (pinned strings, no loops, Reduce Motion instant) already agree.
- How: the timer footer is at `app/(tabs)/or/crisis/[protocolId].tsx:572-627`. `expo-keep-awake` is present through
  expo but undeclared.
- Source: https://developer.apple.com/videos/play/wwdc2025/219/ , https://developer.apple.com/videos/play/wwdc2025/356/
- Confidence: medium-high; the page's native look was not seen.

**R25. Progress leads with a sentence, then a chart; the ring must not pass for an Activity ring.** *(Log → Progress, Today's Pace tile)*
- Why: HIG charts: summarise the main message, never colour alone, accessible labels, do not require interaction
  for critical information. HIG activity rings: "Don't replicate or modify Activity rings for other purposes".
- How: `features/today/TodayCharts.tsx:28` draws one teal ring; keep it single, flat-ended and labelled, or use a
  capacity bar per minimum. Headline first ("3 categories behind pace"). Health's redesign reorders its summary by
  time of day; Today can order tiles by the stage of the day.
- Source: https://developer.apple.com/design/human-interface-guidelines/charts ,
  https://developer.apple.com/design/human-interface-guidelines/activity-rings ,
  https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/
- Confidence: medium-high.

### Outside the app

**R26. A layered Icon Composer icon, flat vector layers, no baked light.** *(Home Screen)*
- Why: "Let the system handle blurring and other visual effects … no need to include specular highlights, drop
  shadows … glows"; prefer vector layers with defined edges; keep features the same across default, dark, clear
  and tinted. A bitmap is segmented by the system and only large simple shapes get glass.
- How: `assets/images/icon.png` is a glowing bitmap. The planned replacement (`ops/design/icon/PROMPTS.md`) asks an
  image model for a soft 3D render, which is again raster with soft edges. Redraw the chosen concept as 2 to 4
  vector layers, set the background in Icon Composer, and point `ios.icon` at the `.icon` bundle (Expo SDK 54+).
  D-10 needs the licence recorded.
- Source: https://developer.apple.com/design/human-interface-guidelines/app-icons ,
  https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/ , https://developer.apple.com/videos/play/wwdc2026/102/
- Confidence: high. `app.json` change, so a build.

**R27. A Live Activity for the case in the room.** *(Lock Screen, Dynamic Island)*
- What: starts when a case moves to "In room", ends the moment it is logged. Compact: stage glyph and a system
  timer. Minimal: the timer. Expanded and Lock Screen: stage, checklist count, at most one button ("Log it").
- Why: for tasks with "a defined beginning and end" under eight hours; avoid sensitive information; "end a Live
  Activity immediately when the task or event ends"; buttons only for essential actions. iOS 27: fit compact and
  minimal views in a 28 pt circle for landscape; check StandBy at 200% and Night Mode's red tint.
- How: feasibility is written up in `ops/design/WIDGETS.md` (`expo-widgets`, timer text with no per-second update,
  privacy modifiers). Private case label only (D-07); nothing a bystander could tie to a patient. No alerts.
  A crisis elapsed timer on the Lock Screen is a separate owner question.
- Source: https://developer.apple.com/design/human-interface-guidelines/live-activities , https://developer.apple.com/videos/play/wwdc2026/223/
- Confidence: high on design; medium on build (EAS credentials, see `WIDGETS.md` §3). Module.

**R28. Two or three widgets that change during the day.** *(Home and Lock Screen)*
- What: small: next case and prep progress. Medium: today's cases. Lock Screen: pace or next case.
- Why: glanceable, relevant, dynamic; deep link "at the right location"; text at 11 pt or more; 16 pt margins;
  meaning without colour; test full colour, tinted and clear; set the container background so the system can
  swap in glass; a realistic gallery snapshot and a redacted placeholder; do not copy the widget's look in the app.
- How: `widgetURL` to the case page; reload on background; redact on the Lock Screen.
- Source: https://developer.apple.com/design/human-interface-guidelines/widgets , https://developer.apple.com/videos/play/wwdc2026/277
- Confidence: high on design. Module.

**R29. Controls and App Shortcuts for the two things worth doing without opening Gas.** *(Control Center, Lock Screen, Action button)*
- What: "Start a case" and "Crisis protocols". Each has a symbol that says what it does, verb-first hint text for
  the Action button, and opens Gas at the right place.
- Why: "Offer controls for actions that provide the most benefit without having to launch your app"; "Offer an App
  Shortcut that starts your Live Activity"; order shortcuts by importance. App schemas are for common domains; case
  logging is Gas's own, so App Shortcuts fit.
- How: `ops/design/SIRI.md` holds the planned intents. Whether an Expo module can declare a Control was **not
  verified**; it may need Swift in the widget target.
- Source: https://developer.apple.com/design/human-interface-guidelines/controls , https://developer.apple.com/design/human-interface-guidelines/app-shortcuts
- Confidence: medium on design fit; low on build path.

**R30. Lay out by width, not by device.** *(all)*
- Why: iOS 27 resizes iPhone apps on iPad and in iPhone Mirroring; the iPhone Duo's inner display ignores supported
  orientations and has asymmetric safe areas. HIG: "Determine layout based on size classes, not device type or
  orientation."
- How: `app.json:6` locks portrait. Keep every screen driven by measured width (`components/ui/usePageWidth.ts`)
  and safe-area insets per side; run the set once at a wide, short size.
- Source: https://developer.apple.com/design/human-interface-guidelines/layout , https://developer.apple.com/videos/play/wwdc2026/102/
- Confidence: medium (Duo specifics not read first-hand).

## 6. Apple's own apps as models

| App | Pattern | For Gas | Source |
|---|---|---|---|
| Health (27.3) | A summary that reorders by time of day and by what changed; a sentence before a chart | Today's tile order; Progress headline | https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/ |
| Fitness / Activity | Rings mean Move, Exercise, Stand only | Keep Pace visibly different | https://developer.apple.com/design/human-interface-guidelines/activity-rings |
| Music | MiniPlayer as the bottom accessory, inline when the bar minimises; inline library search with a scoped placeholder | "In room" accessory; Library search | https://developer.apple.com/design/human-interface-guidelines/tab-bars , https://developer.apple.com/videos/play/wwdc2026/292 |
| Phone | Prominent search tab, keyboard at once | R10 | https://developer.apple.com/videos/play/wwdc2026/292 |
| Notes | Non-modal sheet for formatting; no title when the first line says it | A tool over the case page; no redundant titles | https://developer.apple.com/design/human-interface-guidelines/sheets , https://developer.apple.com/design/human-interface-guidelines/toolbars |
| Mail, Messages | Compose at full height; context menu items also in the toolbar; swipe matches menu | Capture at full height; R13 | https://developer.apple.com/design/human-interface-guidelines/sheets , https://developer.apple.com/design/human-interface-guidelines/context-menus |
| Calendar | Segmented control switching related subviews in a sheet | Stage control | https://developer.apple.com/design/human-interface-guidelines/segmented-controls |
| Wallet (iOS 26) | Boarding pass as a Live Activity | Case in the room | https://www.macrumors.com/2025/06/10/ios-26-includes-these-100-changes/ |
| Reminders (iOS 26) | A "New Reminder" control for Control Center, Lock Screen and Action button | "Start a case" control | https://9to5mac.com/2025/06/17/heres-everything-new-in-reminders-with-ios-26/ |
| Timer | Minimal Live Activity shows the time left, not a logo | Minimal presentation | https://developer.apple.com/design/human-interface-guidelines/live-activities |
| Journal | Not researched beyond feature lists | — | not verified |

## 7. Pitfalls

1. Custom views inside system bars. iOS 26 wraps them in glass as one item and iOS 27's legibility fixes skip them.
2. Glass in the content layer, glass on glass, or animating a glass view's opacity.
3. Tinting more than one control per screen. D-60 gives three colours meanings; a fourth use breaks all three.
4. A fixed-colour raster tab icon on an adaptive glass bar.
5. A red filled button where a sheet's confirming action goes.
6. Using the Large Content Viewer to avoid Dynamic Type work.
7. A ring that looks like Activity rings.
8. A Live Activity or widget that shows anything a bystander could read as a patient; Lock Screen content is public.
9. Looping pulse or breathe effects, and any effect or haptic on a crisis page.
10. Relying on `UIDesignRequiresCompatibility`: gone in iOS 27.
11. Expo's composition API (`Stack.Toolbar`, `Stack.Title`), zoom transition and `unstable_headerRightItems` are
    alpha or unstable. Pin versions and keep the current header as a fallback until a phone confirms each.
12. Native tabs limits: no FlatList for minimise or scroll-to-top; tabs cannot change at run time without a
    remount; a tab role change to or from search remounts that tab.
13. The web export cannot show any of this. Gates that read the web export will not catch a glass or bar regression;
    simulator shots at iOS 26 and iOS 27 are the evidence.
14. An AI-rendered icon is a soft-edged bitmap; it repeats the problem the new icon is meant to fix.
15. Large titles and a search tab both change measured surface budgets (D-61) and recorded decisions.

## 8. Not verified

- Anything on a phone or in a build: every "how in Gas".
- The current native look of the crisis protocol, log list and progress screens.
- iPhone Duo guidance (read as a search summary of Apple Tech Talk 111466, not the talk).
- Whether medium-detent sheets on iOS 26 are inset glass (not in the transcripts read).
- Whether a Control can be declared through `expo-widgets`.
- Whether `scrollEdgeEffects` and a bottom `Stack.Toolbar` behave inside a native-tabs screen.
- WWDC26 session 290 and the HIG "Design principles" page were not read.
- Apple's Journal, Fitness and Notes apps in iOS 27 beyond what the HIG and feature lists say.

## 9. Sources

Apple, Human Interface Guidelines (each also read as JSON):
https://developer.apple.com/design/human-interface-guidelines/tab-bars ·
/toolbars · /sheets · /search-fields · /materials · /color · /typography · /sf-symbols · /motion ·
/playing-haptics · /app-icons · /widgets · /live-activities · /controls · /app-shortcuts · /layout ·
/accessibility · /lists-and-tables · /charts · /buttons · /segmented-controls · /progress-indicators ·
/action-sheets · /context-menus · /menus · /branding · /activity-rings · /gauges

Apple, other:
- https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass
- https://developer.apple.com/documentation/uikit/uilargecontentviewerinteraction
- https://developer.apple.com/videos/play/wwdc2025/219/ · /wwdc2025/356/ · /wwdc2025/337/
- https://developer.apple.com/videos/play/wwdc2026/102/ · /250 · /251 · /292 · /277 · /223/
- https://developer.apple.com/wwdc26/guides/ios/
- https://developer.apple.com/forums/thread/834952
- https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/

Expo and React Native:
- https://docs.expo.dev/router/advanced/native-tabs/ · https://docs.expo.dev/versions/latest/sdk/router-native-tabs/
- https://docs.expo.dev/router/advanced/stack/ · https://docs.expo.dev/router/advanced/stack-toolbar/
- https://docs.expo.dev/router/advanced/zoom-transition/ · https://docs.expo.dev/router/reference/link-preview/
- https://docs.expo.dev/versions/latest/sdk/glass-effect/ · /symbols/ · /haptics/
- https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/
- https://reactnative.dev/docs/accessibility

Third party (secondary):
- https://www.macrumors.com/2026/06/10/how-liquid-glass-is-changing-in-ios-27/
- https://swiftjectivec.com/iOS-27-Notable-UIKit-Additions/
- https://www.macrumors.com/2025/06/10/ios-26-includes-these-100-changes/
- https://9to5mac.com/2025/06/17/heres-everything-new-in-reminders-with-ios-26/
