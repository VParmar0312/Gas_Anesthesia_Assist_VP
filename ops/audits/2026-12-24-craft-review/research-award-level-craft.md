# Award-level craft: what the best iOS apps of 2024-2026 do, and how it transfers to Gas

Written 24 Dec 2026 by a read-only research agent. No repository file was changed. Every claim about Gas cites
`file:line`; every outside claim cites a URL. Sources older than 2024 are marked "(older)".

## 1. One-screen summary

- The award write-ups of 2024-2026 reward the same few things: **clear hierarchy that keeps eyes on the task** (Crouton,
  2024 Interaction), **calm, non-pushing tone with progress shown against your own history** (Gentler Streak, 2024
  Social Impact), **charts as the hero, with custom animation and scrubbing** (Tide Guide, 2026 Visuals and Graphics),
  **system-native adoption done very well** (Moonlitt, 2026 Interaction) and **accessibility as craft** (Guitar Wiz,
  2026 Inclusivity).
- The design-engineering literature agrees on numbers: interaction animation under 200-300 ms, ease-out or a
  no-bounce spring, press scale 0.96-0.97, nothing animated from scale 0, no animation on actions used hundreds of
  times a day, every animation interruptible, tabular numerals wherever digits change.
- Gas already holds most of the restraint rules (160 ms notices, 0.97 press scale, tabular numerals, a pinned haptic
  table, Reduce Motion paths). What it lacks is the **layer above restraint**: springs with velocity hand-off,
  gesture-driven rows and sheets, a completion moment, number and ring transitions, live read-back while typing a
  note, a glanceable Live Activity and widget, and one share card.
- The single most transferable idea is Family's rule: **delight is inversely proportional to frequency.** Ticking a
  prep item (20 times a case) gets a 120 ms draw and a soft tick. Filing a case to ACGME after read-back (once a
  case) gets the one real moment. Reaching a minimum (a few dozen times in a residency) gets the largest.
- Clinical limits are not negotiable and the research supports them: a human-factors layout made clinicians find
  crisis information faster (median 6 s against 10.5 s in one small simulation study), so crisis pages get layout
  work and no motion, haptics or sound. A dose number never rolls through intermediate values. No streaks.
- 36 techniques are listed in section 5, each with the app that shows it, the source, the Gas application, and what
  to avoid. Section 7 ranks the 20 strongest. Section 6 proposes a concrete "feel" specification (spring tokens,
  haptic table additions, sound policy).
- Three items need the owner or a rule change: a soft haptic on non-crisis checklist ticks (changes
  `ops/design/MOTION-HAPTICS.md:48`), replacing the planned "streak of days opened" counter
  (`ops/design/RECAP.md:19`), and a formatting pass on 56 content lines with trailing-zero doses (each a Corrections
  row under AGENTS.md section 6).
- Not verified: several vendor claims come through a summarising fetch tool, two essays carry no publication date, and
  no Things 3 source for its completion animation was found. Section 10 lists every gap.

## 2. Method and limits

- Read: Apple's award pages for 2024, 2025 and 2026; Apple "Behind the Design" pieces (Crouton, Gentler Streak,
  Flighty, (Not Boring) Habits, CapWords, Copilot Money); the "Liquid Glass showcase: Tide Guide" session; WWDC
  sessions on springs (2023), the new design system (2025), SF Symbols 7 (2025), audio-haptic design (2021) and fluid
  interfaces (2018, older); 20 Human Interface Guidelines pages fetched as JSON; essays by Rauno Freiberg, Emil
  Kowalski, Benji Taylor, Jakub Krehel, Karri Saarinen and Tuomas Artman; Vercel's interface guidelines; Superhuman's
  speed post; the ISMP 2024 error-prone abbreviation list (PDF text extracted with PDFKit); four PubMed records on
  crisis cognitive aids.
- Gas code read: `expo/components/ui/*`, `expo/components/flow/*`, `expo/features/{capture,log,today,welcome}`,
  `expo/utils/hapticRules.ts`, `expo/constants/theme.ts`, `ops/design/{MOTION-HAPTICS,TOKENS,WIDGETS,RECAP}.md`.
- Limits: web pages were read through a fetch tool that summarises, so wording is paraphrased throughout and exact
  quotations are avoided. Nothing was built or run. No app was installed or opened; app behaviour is as the vendor or
  Apple describes it.

## 3. Where Gas stands today (anchors for every recommendation)

| Area | What exists | Evidence |
|---|---|---|
| Motion tokens | press 90 ms, settle 160 ms, expand 200 ms, rail fill 240 ms, stagger 60 ms, fold delay 600 ms; timing curves only, no spring | `expo/constants/theme.ts:110` |
| Motion rule | Nothing over 200 ms outside navigation; no looping; no parallax; Reduce Motion path required | `ops/design/MOTION-HAPTICS.md:29` |
| Press feedback | Opacity to 0.75 and optional scale to 0.97, RN Animated timing, instant under Reduce Motion | `expo/components/ui/PressableScale.tsx:17-24`, `:43-48` |
| Check mark | The icon swaps between `square` and `square-check` with no transition; press dims to 0.75 | `expo/components/ui/Check.tsx:72-76`, `:70` |
| Checklist haptic | None per item, on purpose; light tap when a section completes | `ops/design/MOTION-HAPTICS.md:48`, `expo/utils/hapticRules.ts:38` |
| Haptic table | 11 events to 5 system patterns; success reserved for case-log changes | `expo/utils/hapticRules.ts:11-45` |
| Swipe rows | PanResponder with a 160 ms timing settle on the JS thread (`useNativeDriver: false`); no velocity projection | `expo/components/flow/SwipeRow.tsx:36-40` |
| Sheets | Native form sheet, grabber on, one detent (full height) | `expo/app/_layout.tsx:58-60` |
| Progress ring | Static SVG arc, 36 pt, no animation; teal, never red | `expo/features/today/TodayCharts.tsx:24-60`, `:10` |
| Numerals | Tabular figures in three numeral roles | `expo/constants/theme.ts:41-44` |
| Skeleton | Static bars, nothing moves, no show delay | `expo/components/ui/Skeleton.tsx:10` |
| Empty state | 46 pt icon box, title, detail, one optional action, left aligned | `expo/components/ui/EmptyState.tsx:15-49` |
| First run | A sample note typed into Capture, Build assembles a real case page | `expo/features/welcome/WelcomeDemo.tsx:1-6` |
| Capture read-back | A "Read as" choice (Few words, Note, Board) after text is entered; an identifier strip | `expo/features/capture/CaptureSheet.tsx:838-844`, `:907` |
| Receipt | Toast with Undo plus what the save moved in the counts | `expo/features/log/Receipt.tsx:1-5` |
| Recap card | Design memo only (counts-only image, exact preview) | `ops/design/RECAP.md:1-25` |
| Widget and Live Activity | Memo says no-go for 2.0, feasible on `expo-widgets` | `ops/design/WIDGETS.md:3-5` |
| Native modules | Only `expo-symbols` approved under D-97; the owner has since allowed more (planning Q&A, 24 Dec 2026) | `ops/DECISIONS.md:110` |
| Keep-awake | Not used anywhere in `app`, `features` or `services` (search returned no file) | `rg keep-awake` over `expo/app expo/features expo/services` |
| App icon | Single bitmap `icon.png`; no layered icon | `expo/app.json:7` |

## 4. The award landscape, 2024-2026 (apps only)

| Year | App (category, result) | What Apple cites | Source |
|---|---|---|---|
| 2026 | Moonlitt (Interaction, winner) | Best-in-class Liquid Glass adoption, easy onboarding, wide platform support | https://developer.apple.com/design/awards/ |
| 2026 | Tide Guide (Visuals and Graphics winner; Interaction finalist) | Full-screen charts with custom animation, palette that follows the sky, Home Screen widgets | same |
| 2026 | The Outsiders (Interaction, finalist) | One readiness score drawn from training load, sleep and resting heart rate | same |
| 2026 | Guitar Wiz (Inclusivity, winner) | VoiceOver, Dynamic Type, Increased Contrast, Differentiate Without Colour | same |
| 2026 | Structured (Inclusivity, finalist) | Sharp, easy-to-scan day layout; suggested and pre-filled tasks | same |
| 2026 | (Not Boring) Camera (Visuals, finalist) | Large tactile controls, haptic scroll wheels | same |
| 2026 | grug (Delight and Fun, winner) | Hand-drawn everything; no login, nothing extraneous | same |
| 2025 | Mela (Interaction, finalist) | Cook mode that dims all but the current step; timers in the Dynamic Island | https://developer.apple.com/design/awards/2025/ |
| 2025 | iA Writer (Interaction, finalist) | Distraction-free; swipe right for the library, left for preview | same |
| 2025 | Opal (Social Impact, finalist) | Haptics on milestones, widgets, Shortcuts | same |
| 2025 | Denim, Vocabulary, Lumy (finalists) | Custom haptics, balanced typography, widgets and Live Activities | same |
| 2025 | Speechify (Inclusivity, winner) | Reduced cognitive load throughout; Dynamic Type and VoiceOver | same |
| 2024 | Crouton (Interaction, winner) | Hierarchy; the next step is always where you need it; eyes stay on the counter | https://developer.apple.com/design/awards/2024/ |
| 2024 | Gentler Streak (Social Impact, winner) | Encouraging, not insistent; monthly summary shows progress against your own history | same |
| 2024 | Procreate Dreams (Innovation, winner) | Every interaction polished and ready out of the box | same |
| 2024 | Copilot Money, Arc Search, Sunlitt, Tiimo (finalists) | No rationale published for finalists that year | same |

## 5. Thirty-six techniques

Each entry: the technique, where it is seen, the source, how it applies to Gas, what to avoid in a clinical tool.
"Animated-only" means it can be built with React Native Animated under today's rule; "module" means it needs one of
the native modules the owner has now allowed.

### A. Onboarding that teaches by doing

**T1. The product working is the tutorial.** Apple's guidance is to teach through interactivity, keep any required
flow short, and prefer context-specific tips over one long flow. Things ships a tutorial project of real to-dos on
first launch that can be recreated from Help.
Sources: https://developer.apple.com/design/human-interface-guidelines/onboarding ;
http://culturedcode.com/things/support/articles/2803553/
Gas: already done in spirit (`expo/features/welcome/WelcomeDemo.tsx:1-6`). Extend it: make the sample case carry
three self-teaching checklist lines ("Tick me", "Hold me to edit", "Swipe me to log") so each gesture is learned by
doing, then removed with the sample.
Avoid: a carousel of feature slides; any sign-in, permission or rating request before the first case exists.

**T2. One tip, at the control, once.** Apple recommends contextual tips shown beside the area they describe, one
action at a time.
Source: https://developer.apple.com/design/human-interface-guidelines/onboarding
Gas: a small tip primitive (one line, anchored to its control, dismissed for good, at most one per screen per
session) for: hold-to-edit on a checklist line, Repeat last on Today, read-back on the first filing. Animated-only.
Avoid: tips on crisis pages or over a dose; a tip that covers the Crisis chip (D-74).

**T3. Introduce a novel chart by animating it once, with words.** Apple's example is the Activity rings being
introduced one ring at a time when a Watch pairs.
Source: https://developer.apple.com/design/human-interface-guidelines/charting-data
Gas: the first time Progress opens with at least one case, sweep the pace ring from 0 to its value once and show the
sentence it stands for. After that it animates only when the value changes.

**T4. Animation that teaches the syntax.** Fantastical moves recognised words into event fields as you type; a
reviewer argued in 2013 (older) that this is feedback that teaches the input language.
Source: https://daringfireball.net/u/l6s
Gas: see T6.

### B. Quick capture and natural-language entry

**T5. One capture control, reachable everywhere, that you can aim.** Things' Magic Plus creates a to-do on tap and can
be dragged to a position, a heading, a day or the inbox. Typed dates are parsed as you type.
Source: https://culturedcode.com/things/features/
Gas: keep one teal capture control. Add two aimed forms that cost no new surface: a Home Screen quick action and an
App Intent ("New case from clipboard"), and long-press on the control for "Paste and build". Module:
`expo-quick-actions` for the Home Screen action.
Avoid: a second primary colour or a floating button that covers the tab bar or the Crisis chip (D-60, D-74).

**T6. Show what was understood, live, and let each part be corrected in place.** Fantastical highlights recognised
words and sends them to fields before you commit (older; see T4).
Gas: under the note field, a row of "read-back" tokens that appear as the note is typed or pasted: age, weight, ASA,
procedure, technique, day. Each token fades in over 160 ms when first recognised and is tappable to correct. The
de-identification strip stays the first row (D-07). Today the only live read-back is the "Read as" kind
(`expo/features/capture/CaptureSheet.tsx:838-844`).
Avoid: showing a patient name or MRN as a recognised token even for a frame (the strip already removes them);
labelling tokens with a model name (D-51). Parsed values are "Suggested" until Build.

**T7. Import from where the text already is.** Crouton takes recipes from the share sheet or a photo; Mela has a
share extension and a scanner.
Sources: https://developer.apple.com/news/?id=9x75y43e ; https://mela.recipes/
Gas: a share extension ("Send to Gas") for selected text from Notes, Mail or a schedule page, de-identified on
device before anything is kept. Photo-of-the-board capture already has a board mode; the share extension is the
missing entry. Module: a share-extension config plugin (new target, new TestFlight build).
Avoid: keeping the raw shared text anywhere (D-07).

**T8. A confirm step that hides latency.** CapWords inserts a confirmation between capture and result, which gives the
network call time to return without a visible wait.
Source: https://developer.apple.com/articles/capwords
Gas: when Build asks for suggestions, show the locally built case page at once and let suggested items arrive into a
reserved "Suggested" slot. Never block the page on the network.

### C. Lists and cards

**T9. Hierarchy is the feature.** Apple's reason for Crouton's award is organisation: the next step and the missing
item are always where you need them, and the developer spent most of his time deciding what to leave out.
Sources: https://developer.apple.com/design/awards/2024/ ; https://developer.apple.com/news/?id=9x75y43e
Gas: on the case page, one focal element per screen height (the next unticked item), everything else quieter.
Measure: count of distinct text styles and filled surfaces visible at 393 x 852 before and after, as Y-09 did
(`ops/design/TOKENS.md:51-58`).

**T10. A focus mode for the room.** Mela's cook mode goes full screen, enlarges type, dims every step but the current
one and keeps timers in view.
Source: https://mela.recipes/ ; https://developer.apple.com/design/awards/2025/
Gas: the In room stage is the direct analogue. Dim completed lines to the muted colour, keep the current line at full
contrast and body size, and keep the screen awake. Module: `expo-keep-awake` (not used today, section 3).
Avoid: dimming a dose, a maximum or a caution (D-86); dimming anything on a crisis page.

**T11. Leading-edge alignment and concentric corners.** Tide Guide's developer credits a clean leading edge for lower
scanning effort, and concentric corners for making screens feel at home on any device. Apple's rule: an inner radius
equals the outer radius minus the padding.
Sources: https://developer.apple.com/videos/play/meet-with-apple/257 ;
https://developer.apple.com/videos/play/wwdc2025/356/
Gas: radii are 8, 12, 22 and pill (`ops/design/TOKENS.md:36`). A 22 pt card with 12 pt padding wants a 10 pt inner
radius; the control radius of 12 is close but not derived. Add a `concentric(outer, padding)` helper and audit nested
shapes.

**T12. Remove dead space between rows; widen the rows instead.** A touch target with a gap between rows produces taps
that do nothing.
Source: https://interfaces.rauno.me/
Gas: checklist lines and library rows should tile with no untappable gap; the 48 pt and 64 pt glove targets already
exist (`expo/components/flow/TodoItem.tsx:57`).

### D. Check marks and completion moments

**T13. Layer the feedback: motion, then touch, then (rarely) sound.** The Not Boring team built its checkbox from six
or seven layered cues and notes that feel matters most on routine, repeated actions (about 2022, older).
Sources: https://notbor.ing/words/the-most-satisfying-checkbox ; https://developer.apple.com/news/?id=9ab1g4r3
Gas: the tick today is an icon swap with no transition (`expo/components/ui/Check.tsx:72-76`). Give it three quiet
layers: the box fills teal and the check draws on over about 120 ms; the label eases to the muted colour; a soft
impact plays on touch-up. On iOS the draw can be the SF Symbols 7 Draw On effect; on web an SVG stroke-dashoffset.
Avoid: a long-press-to-complete (Not Boring uses one; in a room it is slower and fails with gloves); particles;
anything on a crisis step.

**T14. Scale celebration inversely with frequency.** Family's "delight-impact curve": rarely used features can carry
pronounced delight, frequent ones only subtle touches. Family shows confetti once, after a wallet backup.
Source: https://benji.org/family-values (July 2024)
Gas: three tiers. Tick (many per case): 120 ms draw, soft tick. Section or stage complete (a few per case): rail
fills, section folds, light tap (exists, `expo/utils/hapticRules.ts:38`). Filed after read-back (once per case): the
one real moment, a seal that draws on, a success haptic (exists) and the counts it moved rolling up. Minimum reached
(rare): a full-card moment with the ring closing, shown once, shareable.
Avoid: confetti anywhere; any celebration when read-back found a mismatch (D-13).

**T15. Use symbol effects that mean something.** Apple's guidance: Bounce says an action occurred, Replace or Magic
Replace says state changed, Draw On reinforces meaning or progress, and symbol animation should be used sparingly.
Sources: https://developer.apple.com/design/human-interface-guidelines/sf-symbols ;
https://developer.apple.com/videos/play/wwdc2025/337/
Gas: one effect per meaning, in a table like the haptic table: Replace for favourite on or off, Draw On for
tick and Filed, Variable Draw for a determinate progress glyph. `expo-symbols` is already installed; whether its
SDK 58 build exposes Draw effects was not verified.

### E. Number transitions

**T16. Digits roll in the direction of change, with tabular figures.** Family shifts commas as an amount is typed and
animates the price and its arrow together; NumberFlow (web) rolls each digit up for an increase and down for a
decrease, depends on tabular numerals, and honours reduced motion by default. SwiftUI has a numeric text content
transition since iOS 17.
Sources: https://benji.org/family-values ; https://number-flow.barvian.me/ ;
https://developer.apple.com/documentation/swiftui/contenttransition/numerictext(value:)
Gas: apply to counts the resident's own action just changed: the receipt's moved counts
(`expo/features/log/Receipt.tsx:3`), a minimum's "12 of 40", the weekly total. Tabular roles exist
(`expo/constants/theme.ts:41-44`). Build a small `RollingNumber` (one Animated translateY per digit, 240 ms).
Avoid, firmly: **never roll a dose, a rate, a volume, a weight or a calculator result.** A rolling number is briefly
a wrong number. Clinical values change in one frame. A slider-driven result follows the finger with no easing.

**T17. Update live values without re-rendering the screen.** Guideline: write real-time values straight to the view,
bypassing the render cycle.
Source: https://interfaces.rauno.me/
Gas: the crisis timer and the dose-for-weight slider result should update a single text node.

### F. Progress rings and charts

**T18. The chart is the hero, and it answers touch.** Tide Guide: full-screen charts; while scrubbing, a highlight
follows the selected value and the container responds; day buttons give a small haptic.
Sources: https://developer.apple.com/design/awards/ ; https://developer.apple.com/videos/play/meet-with-apple/257
Gas: Progress deserves one hero chart: the academic year (`expo/features/log/YearInGas.tsx:1-5`) made scrubbable,
with a selection tick per day that has a case and the day's count in a fixed readout above the finger. Module for
60 fps scrubbing: gesture-handler with Reanimated, or a native chart through `@expo/ui`.

**T19. Say the chart's message in a sentence above it.** Apple: a headline that summarises the chart makes it
approachable; do not require interaction to reveal critical information; expand the hit target to the whole plot.
Sources: https://developer.apple.com/design/human-interface-guidelines/charting-data ;
https://developer.apple.com/design/human-interface-guidelines/charts
Gas: every chart gets one plain sentence ("On pace for 31 of 38 minimums"). Charts stay hidden from VoiceOver only
when that sentence carries the same numbers (already the rule, `expo/features/today/TodayCharts.tsx:8-10`).

**T20. Progress against your own history, not against a wall.** Gentler Streak's monthly summary is about progress
relative to your history; the team wanted the app to guide without pushing.
Sources: https://developer.apple.com/design/awards/2024/ ; https://developer.apple.com/news/?id=3m0ht22s
Gas: the ring is already teal and never red (`expo/features/today/TodayCharts.tsx:10`). Add "this month against your
last three months" as a quiet comparison, and word deficits as what the next rotation is likely to bring.

**T21. One composite score, with its parts visible.** The Outsiders shows a readiness score beside the inputs it is
made from.
Source: https://developer.apple.com/design/awards/
Gas: "Minimums on pace" is that score. Tapping the ring should show the three or four minimums that most affect it.

**T22. Do not copy Apple's Activity rings.** Apple restricts that element to Move, Exercise and Stand.
Source: https://developer.apple.com/design/human-interface-guidelines/activity-rings
Gas: keep a single ring in the Flowline teal; no three-ring red, green and blue arrangement.

### G. Empty states

**T23. An empty state is the first step, not an apology.** Guidelines: prompt creation and offer templates; design
empty, sparse, dense and error states; no dead ends. Family animates an arrow toward the create control and keeps
unchanged words in place when text changes.
Sources: https://interfaces.rauno.me/ ; https://vercel.com/design/guidelines ; https://benji.org/family-values
Gas: `EmptyState` is a grey icon box with a subtle button (`expo/components/ui/EmptyState.tsx:31-48`). Give each of
the five tabs an original line illustration drawn once (not looping) and two real starters: "Paste a note" and "Try
the sample case" on Plan; "Log a case in two taps" on Log.
Avoid: mascots and jokes; an empty state on a crisis list (it is never empty).

**T24. First-run setup can be the most beautiful screen.** Tide Guide puts its refraction effect on the station
finder's empty state.
Source: https://developer.apple.com/videos/play/meet-with-apple/257
Gas: the "About your training" card and sheet (`expo/features/welcome/FirstRunSheet.tsx:1-11`) is the equivalent.

### H. Pull and swipe gestures

**T25. Track the finger 1:1, project momentum, and commit destructive actions only on release.** Apple's fluid
interface principles (2018, older): touch and content move together, use velocity as well as position to choose the
target, and reward a gesture that had momentum with slight overshoot (80% damping against 100% for a tap). Rauno:
destructive actions fire on gesture end so a change of mind loses nothing.
Sources: https://developer.apple.com/videos/play/wwdc2018/803/ ; https://rauno.me/craft/interaction-design
Gas: `SwipeRow` settles with a 160 ms timing on the JS thread and ignores release velocity
(`expo/components/flow/SwipeRow.tsx:36-40`). Rebuild it gesture-driven with a spring that takes the release velocity,
a detent tick when the threshold is crossed, and commit on release. Module: Reanimated (worklets), which reverses
the current no-import rule (`expo/components/flow/SwipeRow.tsx:15-16`); or native swipe actions through `@expo/ui`.
Avoid: swipe as the only route to an action (already the rule, B-10); swipe-to-delete without Undo.

**T26. Pull down for the most frequent second action.** Things: pull down in any list to reveal search, with a small
animation and a haptic; tapping the list title does the same (2019, older).
Source: https://www.macstories.net/reviews/things-quick-find-feature-upgraded-across-iphone-ipad-and-mac/
Gas: in Library, pull down to focus search with one selection tick at the trigger point. The iOS 26 search tab
placement should be checked first so the two do not compete.

**T27. Every gesture also has a button.** Source: https://vercel.com/design/guidelines
Gas: already policy. Keep it for every new gesture; it is what makes glove mode and VoiceOver hold.

### I. Sheets

**T28. Sheets with detents, a grabber and height that follows content.** Apple: support the medium detent for
progressive disclosure, show a grabber, and in iOS 26 a sheet becomes more opaque and grows as it is dragged up.
Family: consecutive trays differ in height so each step reads as a step, and each tray carries a title and a
dismiss or back icon.
Sources: https://developer.apple.com/design/human-interface-guidelines/sheets ;
https://developer.apple.com/videos/play/wwdc2025/356/ ; https://benji.org/family-values
Gas: the form sheet allows one detent, full height (`expo/app/_layout.tsx:60`). Quick Log and Info sheets should
open at a medium or fitted detent so Today stays visible behind them, and expand on drag. `react-native-screens`
already exposes `sheetAllowedDetents`; no new module.
Avoid: a sheet that covers the Crisis chip on Today or OR at its resting detent (D-74). The first-run sheet already
records this constraint (`expo/features/welcome/FirstRunSheet.tsx:10-11`).

**T29. Menus and action sheets grow from the control that opened them.** Apple, iOS 26. Tide Guide replaced a deep
context menu with a popover that keeps open while options change and collapses back into its ellipsis.
Sources: https://developer.apple.com/videos/play/wwdc2025/356/ ;
https://developer.apple.com/videos/play/meet-with-apple/257
Gas: display options (sort, filter, which minimums show) belong in a popover from an ellipsis on the screen they
affect, not in Settings (see T35).

### J. Context menus

**T30. Few items, most likely first, all also available on screen.** Apple: a short menu, at most about three groups,
one level of submenu, hide unavailable items.
Source: https://developer.apple.com/design/human-interface-guidelines/context-menus
Gas: long-press a case card for Log, Duplicate for tomorrow, Delete (with Undo); long-press a drug row for Add to
this case, Favourite, Copy dose with its source line. Whether expo-router 58 exposes native link previews and menus
in this project was not verified.
Avoid: hiding a dose, maximum or caution behind a menu (D-86).

### K. Haptic choreography

**T31. Three rules: causality, harmony, utility; and system patterns keep their documented meaning.** Apple: each
haptic must have an obvious cause, match the intensity and sharpness of what is seen, and exist only where it adds
value; overuse wears it out; make it optional. Notification patterns are for outcomes, impacts for physical
metaphors, selection for values changing.
Sources: https://developer.apple.com/design/human-interface-guidelines/playing-haptics ;
https://developer.apple.com/videos/play/wwdc2021/10278/ (older)
Gas: the table already follows this (`expo/utils/hapticRules.ts:1-9`). Add four events, each with a visible
counterpart: `itemTicked` soft impact (non-crisis only); `detentCrossed` selection (swipe threshold, sheet detent,
chart scrub landing on a day with a case); `minimumReached` success; `sliderStop` rigid impact at clinically
meaningful stops on the weight slider. Fire the haptic on the same frame as the visual change.
Avoid: any haptic on a crisis page (binding rule); a haptic per scroll row; using success for anything that did not
change the case log.

**T32. Haptics as the texture of a control.** (Not Boring) Camera uses haptic scroll wheels for precise settings;
Denim and Opal are cited for custom haptics and milestone haptics.
Sources: https://developer.apple.com/design/awards/ ; https://developer.apple.com/design/awards/2025/
Gas: the weight and age sliders (`expo/components/ui/AdaptiveSlider.tsx`) are the place: one selection tick per
whole kilogram, so a value can be set by feel through a glove.

### L. Sound

**T33. Default to silence; if sound exists, pair it with a haptic and obey the silent switch.** Apple: in silent mode
only explicitly requested audio plays; choose an audio category that never interrupts other audio. Not Boring pairs
every sound with a haptic derived from it.
Sources: https://developer.apple.com/design/human-interface-guidelines/playing-audio ;
https://notbor.ing/words/the-most-satisfying-checkbox
Gas: ship no interface sounds in 2.0. An operating room already has monitor tones and alarms, and a phone that adds
to them is a hazard, not a delight. A metronome or rhythm-check cue on a crisis page would be a clinical feature
with its own evidence and decision, not a polish item.

### M. Typography and numerals

**T34. Tabular figures, a few weights, and medication-safe number formatting.** Guidelines: tabular numerals wherever
digits change or align; never change weight on a state change; balance titles. The ISMP 2024 list: a leading zero
before a decimal dose, no trailing zero on a whole-number dose, "mcg" not the micro sign, a space between number
and unit, commas at or above 1,000, "units" spelled out.
Sources: https://interfaces.rauno.me/ ; https://jakub.kr/writing/details-that-make-interfaces-feel-better ;
https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ErrorProneAbbreviation_List.pdf (ISMP, 2024)
Gas: tabular roles exist. Measured today outside `content/appstore` (which D-12 keeps verbatim): 0 doses missing a
leading zero, 0 number-unit run-togethers, 56 non-comment lines matching a trailing-zero dose such as "1.0 mg/kg"
(for example `expo/content/drugChecks.ts:532`, `:1534`), and the micro sign in two source titles
(`expo/content/sources.ts:3515`, `:3520`). Add a content-check rule for the ISMP patterns and review the 56 lines;
many are ranges quoted from a textbook, so each change is a formatting correction with ISMP as the source and a
Corrections row.
Avoid: light weights under 400 for any number; colour as the only carrier of a caution.

### N. Dark mode

**T35a. Two levels of dark, 7:1 for small custom text, soften white images.** Apple: base and elevated backgrounds
give depth; aim for 7:1 on small custom-colour text; dim images with white backgrounds; do not add an in-app
appearance switch.
Source: https://developer.apple.com/design/human-interface-guidelines/dark-mode
Gas: palettes and a 7:1 increased-contrast variant exist (`ops/design/TOKENS.md:41`). Check that sheets and toasts
use an elevated surface in dark, and dim block and atlas images with white grounds. OR-dim is a clinical mode, not a
duplicate appearance switch, so it does not conflict with Apple's advice.

### O. Icon and widget craft

**T35b. A layered icon and a widget that changes through the day.** Apple: provide the icon as layers through Icon
Composer so it takes light, dark, tinted and clear treatments; widgets should be glanceable, change during the day,
and not be a larger app icon; Live Activities suit tasks with a start and an end up to about eight hours, must not
show sensitive detail on the Lock Screen, and use heavier text. Flighty models its Live Activity on an airport
board: one line, the one fact needed now, switching content by phase, and its stated aim is to feel
"boringly obvious" (Ryan Jones, via Apple).
Sources: https://developer.apple.com/design/human-interface-guidelines/app-icons ;
https://developer.apple.com/design/human-interface-guidelines/widgets ;
https://developer.apple.com/design/human-interface-guidelines/live-activities ;
https://developer.apple.com/news/?id=970ncww4
Gas: (1) rebuild `icon.png` (`expo/app.json:7`) as a layered icon. (2) Two widgets: "Next case" (small and medium)
and "Minimums on pace" (small, Lock Screen circular). (3) One Live Activity, "Case in room": a system-drawn elapsed
timer, the stage, and the count of items left; ended on Log. `ops/design/WIDGETS.md:3-28` already maps the package
and the App Group; its no-go was a scheduling call the owner has since reversed.
Avoid: procedure text on the Lock Screen by default (show "Case in room" and a timer; detail after unlock); a Live
Activity for cases expected to run past eight hours without an end and restart path; drawing a widget look-alike
inside the app (Apple advises against it).

### P. Sharing cards

**T36a. A share card is a designed object with an exact preview.** Flighty's Passport turns flights and distance into
shareable artwork.
Source: https://developer.apple.com/news/?id=970ncww4
Gas: the recap memo already has the right privacy rules (counts only, rare categories folded, exact preview before
the share sheet, `ops/design/RECAP.md:11-25`). Build one card, "My month", with real typographic care: one hero
numeral, three supporting counts, the Flowline rail as the only ornament.
Avoid: dates, sites, attendings, firsts (already excluded); any comparison with other residents.

### Q. Settings

**T36b. Fewer settings; task options live where the task is.** Apple: good defaults, few settings, no duplicates of
system settings, and view options on the screen they affect.
Source: https://developer.apple.com/design/human-interface-guidelines/settings
Gas: glove mode and OR-dim should be switchable from the OR tab in one tap. Audit Settings for anything that
repeats a system setting (text size, appearance, haptics) and keep only the Gas-specific switch.

### R. Speed and perceived performance

**T36c. A 100 ms budget, local data first, and no flicker.** Response-time limits: 0.1 s feels instant, 1 s keeps the
train of thought (1993, older). Superhuman treats 100 ms as a ceiling and aims under 50 ms using a local cache and
preloading (2022, older). Copilot Money credits local storage for its responsiveness. Vercel: delay a spinner or
skeleton 150-300 ms and, once shown, keep it 300-500 ms; skeletons must match final layout. Apple: launch instantly
and restore the previous state.
Sources: https://www.nngroup.com/articles/response-times-3-important-limits/ ;
https://blog.superhuman.com/superhuman-is-built-for-speed/ ; https://developer.apple.com/articles/copilot-money ;
https://vercel.com/design/guidelines ; https://developer.apple.com/design/human-interface-guidelines/launching
Gas: it is offline-first, so the budget is reachable. Add four measured budgets to the gates: tap to visible tick
under 100 ms; Library keystroke to first result under 100 ms; Save to receipt under 150 ms; cold start to
interactive Today (measure first, then set). Add the show-delay and minimum-visible rule to `Skeleton`
(`expo/components/ui/Skeleton.tsx:10`). Reopen to the in-room case page if a case was in room when the app closed.

### S. Process

**T36d. A standing polish habit, and many concepts before one build.** Linear's engineers each fix one small
imperfection a week, most in under 30 minutes, over 1,000 in two years; issues are fixed within seven days. Flighty
draws about 20 concepts per feature before choosing. Saarinen: reduce scope to raise quality; the spec is the
minimum.
Sources: https://linear.app/now/quality-wednesdays (Aug 2025) ; https://linear.app/blog/why-is-quality-so-rare
(May 2025) ; https://developer.apple.com/news/?id=970ncww4 ;
https://www.figma.com/blog/karri-saarinens-10-rules-for-crafting-products-that-stand-out/ (Mar 2025)
Gas: every remaining session ends with a "ten papercuts" row: walk five tabs at three sizes, in dark and at the
largest text size, and fix ten things that are each under 30 minutes. For each hero surface (case page, Filed
moment, Progress, widget), have a design subagent produce six or more distinct variants as static mocks before any
code.

## 6. A proposed "feel" specification for Gas

### 6.1 Springs (new tokens beside the timing tokens at `expo/constants/theme.ts:110`)

Apple's 2023 guidance: springs keep position and velocity continuous, so they hand off from a gesture and can be
retargeted mid-flight; start with bounce 0; about 0.15 is brisk without reading as bouncy; above about 0.4 looks
exaggerated; bounce suits the end of a gesture.
Source: https://developer.apple.com/videos/play/wwdc2023/10158/

| Token | Duration, bounce | Use | RN Animated.spring (mass 1) |
|---|---|---|---|
| `spring.snap` | 0.25 s, 0 | press release, tick fill, chip select | stiffness about 632, damping about 50 |
| `spring.settle` | 0.35 s, 0 | sheet detent, row settle after a tap | stiffness about 322, damping about 36 |
| `spring.toss` | 0.40 s, 0.15 | row or sheet released with velocity | stiffness about 247, damping about 27 |

The conversion uses stiffness = (2 pi / duration) squared and critical damping at bounce 0, reduced in proportion to
bounce. The summarised page garbled the damping formula, so check the three rows against the session slide before
they become tokens. React Native's own `Animated.spring` accepts stiffness, damping, mass and an initial velocity
and runs on the native driver for transform and opacity, so tap-triggered springs need no new module. Only
finger-tracking (T18, T25) needs Reanimated or a native view.

Under Reduce Motion every spring becomes an instant change, and Apple also suggests tightening springs to remove
bounce. Source: https://developer.apple.com/design/human-interface-guidelines/accessibility

### 6.2 Rules carried over from the literature (most already hold)

| Rule | Source | Gas today |
|---|---|---|
| Interaction animation under 200 ms (Rauno) or 300 ms (Kowalski) | https://interfaces.rauno.me/ ; https://emilkowal.ski/ui/7-practical-animation-tips | Holds: 200 ms cap (`ops/design/MOTION-HAPTICS.md:29`) |
| Press scale 0.96-0.97, never 0.8 | same | Holds: 0.97 (`expo/components/ui/PressableScale.tsx:24`) |
| Enter from scale 0.9 or more with opacity, never from 0 | https://emilkowal.ski/ui/7-practical-animation-tips | Fade only today; adopt 0.96 to 1 for toasts and popovers |
| Ease-out for anything entering or leaving | same | Verify the default curve used by `Appear` (`expo/components/ui/Appear.tsx:37-41`) |
| Exits quieter than entrances | https://jakub.kr/writing/details-that-make-interfaces-feel-better | No exit animation today |
| No animation on very frequent actions | https://rauno.me/craft/interaction-design (2023) ; https://emilkowal.ski/ui/great-animations | Holds for tabs (instant) |
| Transform origin at the trigger | https://emilkowal.ski/ui/7-practical-animation-tips | Not applied; matters for popovers and menus |
| Theme switch triggers no transition | https://interfaces.rauno.me/ | Check OR-dim and dark switching |
| Feedback appears next to its trigger | https://interfaces.rauno.me/ | Holds for AsyncButton notices |

### 6.3 Haptic table additions (extends `expo/utils/hapticRules.ts:25-45`)

| Event | Pattern | Where | Never |
|---|---|---|---|
| `itemTicked` | soft impact | Prep and In room checklist lines | crisis steps |
| `detentCrossed` | selection | swipe threshold, sheet detent, chart scrub on a day with a case | per pixel |
| `sliderStop` | selection | each whole kilogram or year on the sliders | on crisis dose tools if they sit on a crisis page |
| `minimumReached` | success | the receipt that takes a minimum to its target | when the count came from an import of old cases |

### 6.4 Sound

None in 2.0 (T33).

## 7. The 20 strongest recommendations, ranked

| # | Recommendation | Why it ranks here | Confidence |
|---|---|---|---|
| 1 | Three-tier completion: tick draw, stage fold, a real Filed moment (T13, T14) | The core loop is tick, log, file; today none of the three has a designed moment | high |
| 2 | Clinical numbers never animate; counts do (T16) | Protects safety and adds the most visible polish to Log and Progress | high |
| 3 | Live read-back tokens in Capture (T6) | Makes the smartest part of the app visible and correctable | high |
| 4 | Spring tokens and velocity hand-off (6.1, T25) | The difference between "animated" and "physical"; cheap for tap-triggered cases | high |
| 5 | Gesture-driven swipe rows with detent tick and release commit (T25) | Current row is JS-thread timing; this is the most felt interaction on Plan and Log | high |
| 6 | "Case in room" Live Activity and two widgets (T35b) | The award pattern for time-bound tasks; owner has allowed the modules | high |
| 7 | In-room focus mode with keep-awake (T10) | Direct analogue of two award-cited cooking modes | high |
| 8 | Sheets with medium or fitted detents (T28) | No new module; keeps context and the Crisis chip visible | high |
| 9 | Haptic table additions, including a soft tick off crisis pages (T31, 6.3) | Completes the choreography; needs a rule change | medium |
| 10 | Progress hero chart with scrubbing and a headline sentence (T18, T19) | 2026 Visuals winner's main technique | medium |
| 11 | Ring and count introduction, then change-only animation (T3, T16) | Teaches the one novel chart once | high |
| 12 | Performance budgets in the gates (T36c) | Speed is the most reliable signal of quality | high |
| 13 | Empty states as first steps, with original one-shot illustration (T23) | Five tabs, each seen first when empty | medium |
| 14 | ISMP number-format check in `content:check` (T34) | Clinical typography; measurable today (56 lines) | high |
| 15 | No streaks; progress against own history (T20) | Evidence and award precedent agree | high |
| 16 | "My month" share card (T36a) | Memo exists; one designed object | medium |
| 17 | Layered app icon (T35b) | First thing seen; iOS 26 expects it | medium |
| 18 | Context menus on case cards and drug rows (T30) | Native speed for experts, no new surface | medium |
| 19 | Share extension into Capture (T7) | Removes the copy step from the core loop | medium |
| 20 | Ten-papercuts row every session and variants before build (T36d) | How the cited teams actually reach the bar | high |

## 8. Pitfalls: what a clinical tool must not copy

1. **Streaks and loss framing.** Design reviews report abandonment after a broken streak and guilt tied to the
   counter (https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/, Feb 2026; the underlying
   consumer-research paper was not read here). A resident's caseload is set by the schedule, not by will. The recap
   memo allows a "streak of days opened" counter on the phone (`ops/design/RECAP.md:19`); replace it with tallies
   that cannot be broken.
2. **Celebration near harm.** No confetti, particles, bounce, haptic or sound on a crisis page, and no celebration
   when read-back found a mismatch.
3. **Rolling clinical numbers.** A dose that animates is a dose that is wrong for 200 ms.
4. **Delight that delays.** According to PubMed, a human-factors layout of a crisis app cut time to find information
   from a median of 10.5 s to 6 s in a low-fidelity simulation with 8 clinicians
   ([DOI](https://doi.org/10.1111/pan.15037)); the Pedi Crisis app grouped content by why clinicians open an aid
   (a dose, more treatment ideas, a check that nothing was missed) and added weight-based dosing and larger type
   ([DOI](https://doi.org/10.1213/ANE.0000000000003935)); in an earlier simulation about one trainee in three given
   an aid did not use it, and paper was preferred to the electronic version
   ([DOI](https://doi.org/10.1007/s10877-015-9714-7)); in real use an emergency manual was opened in about 0.2% of
   cases but in over half of cardiac-arrest cases ([DOI](https://doi.org/10.1016/j.jclinane.2023.111111)). The
   lesson for Gas: on crisis pages spend the craft on grouping, type size and one-tap reach, not on motion.
5. **Long-press as the only way.** Slow, undiscoverable, unreliable in gloves.
6. **Glass over content that must be read.** Apple places glass on controls and navigation, not on content, and asks
   for one scroll-edge effect per view (https://developer.apple.com/videos/play/wwdc2025/356/). Doses, cautions and
   crisis steps stay on opaque surfaces; test with Reduce Transparency and Increase Contrast.
7. **Haptic inflation.** Each added haptic lowers the meaning of success. Keep success for case-log changes.
8. **Sound in an operating room.** None.
9. **Lock Screen leakage.** No procedure text or site on a widget or Live Activity by default.
10. **Dimming or folding clinical cautions for the sake of focus** (D-86).
11. **Mascots and jokes.** Right for Gentler Streak and grug; wrong beside a dose.
12. **Skeleton shimmer.** It loops; the program forbids loops. Use a show delay instead.
13. **Looping empty-state or symbol animation** (Pulse, Breathe, Wiggle on repeat). One-shot only.
14. **Animating the v1.0.0 screens' content.** Style may follow tokens; content stays verbatim (D-12).
15. **A second accent colour for celebration.** Teal is the action, purple is Suggested, red is crisis (D-60). The
    Filed seal is teal.

## 9. Needs the owner, or changes a written rule

| Item | Where it lives | Choices | If nothing is decided |
|---|---|---|---|
| Soft haptic on a non-crisis checklist tick | `ops/design/MOTION-HAPTICS.md:48` says none, on purpose | (a) add `itemTicked` soft impact, non-crisis only; (b) keep none | Stays silent; the tick still gets its draw |
| Reanimated import for finger-tracked gestures | Program rule; `expo/components/flow/SwipeRow.tsx:15-16` records the reason (about 1 MB at start-up) | (a) allow it and measure start-up before and after; (b) native views through `@expo/ui`; (c) keep PanResponder and add only the spring settle | (c): better settle, no 1:1 velocity hand-off |
| Streak counter in the recap | `ops/design/RECAP.md:19` (allowed under D-60 FR3) | (a) drop "streak of days opened"; (b) keep it on the phone only | Kept as written |
| Trailing-zero dose formatting | 56 lines outside `content/appstore`; AGENTS.md section 6 | (a) review and correct with ISMP 2024 as source, one Corrections row per change; (b) add the check as report-only | Unchanged |
| Lock Screen wording for the Live Activity | `ops/design/WIDGETS.md` | (a) generic "Case in room" plus timer; (b) procedure name after an opt-in | (a) |
| Detents under the Crisis chip | D-74 | Resting detent must leave the chip visible on Today and OR | Sheets stay full height on those two tabs |

No recommendation here requires changing D-07, D-12, D-13, D-51, D-60, D-61, D-74, D-75 or D-86.

## 10. Not verified

- Emil Kowalski's two pages and Jakub Krehel's page show no publication date.
- The Not Boring checkbox essay is undated (it links to 2022 material); Fantastical commentary is from 2013; the
  Things search gesture review is from 2019; Superhuman's post is from 2022; Nielsen's limits are from 1993.
- No source was found for a Things 3 completion animation, so none is claimed.
- Moonlitt's onboarding and Liquid Glass work are praised by Apple without detail; no specifics are claimed.
- Opal's milestone haptics and Mela's Dynamic Island timers come from Apple's 2025 award page as summarised by the
  fetch tool; Mela's own site does not mention the Dynamic Island.
- The WWDC23 damping formula was garbled in the summary; the spring table in 6.1 uses the standard critical-damping
  relation and should be checked against the session.
- Whether `expo-symbols` on SDK 58 exposes SF Symbols 7 Draw effects, whether expo-router 58 exposes native link
  menus here, and the start-up cost of Reanimated in this app were not checked.
- The Silverman and Barasch consumer-research paper on broken streaks was reached only through secondary coverage.
- Apple's Human Interface Guidelines text was read on 24 Dec 2026 from the JSON behind each page; page URLs are
  cited.
- The 56-line count is a regular-expression match, not a clinical review; some matches are ranges quoted from a
  source.

## 11. Sources

Apple awards and stories
- https://developer.apple.com/design/awards/ (2026)
- https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/
- https://developer.apple.com/design/awards/2025/
- https://developer.apple.com/design/awards/2024/
- https://developer.apple.com/news/?id=9x75y43e (Crouton, Nov 2024)
- https://developer.apple.com/news/?id=3m0ht22s (Gentler Streak, Jul 2024)
- https://developer.apple.com/news/?id=970ncww4 (Flighty)
- https://developer.apple.com/news/?id=9ab1g4r3 ((Not Boring) Habits)
- https://developer.apple.com/articles/capwords (Dec 2025)
- https://developer.apple.com/articles/copilot-money (Jun 2025)
- https://developer.apple.com/videos/play/meet-with-apple/257 (Tide Guide showcase)

Apple guidance
- https://developer.apple.com/videos/play/wwdc2023/10158/ (springs)
- https://developer.apple.com/videos/play/wwdc2025/356/ (new design system)
- https://developer.apple.com/videos/play/wwdc2025/337/ (SF Symbols 7)
- https://developer.apple.com/videos/play/wwdc2021/10278/ (audio-haptic design)
- https://developer.apple.com/videos/play/wwdc2018/803/ (fluid interfaces)
- https://developer.apple.com/documentation/swiftui/contenttransition/numerictext(value:)
- Human Interface Guidelines pages under https://developer.apple.com/design/human-interface-guidelines/ :
  playing-haptics, motion, feedback, loading, onboarding, launching, charts, charting-data, activity-rings, widgets,
  live-activities, sheets, context-menus, dark-mode, typography, entering-data, settings, playing-audio, app-icons,
  sf-symbols, accessibility, progress-indicators, gestures

Design engineering
- https://rauno.me/craft/interaction-design (Jul 2023)
- https://interfaces.rauno.me/
- https://emilkowal.ski/ui/great-animations
- https://emilkowal.ski/ui/7-practical-animation-tips
- https://benji.org/family-values (Jul 2024)
- https://jakub.kr/writing/details-that-make-interfaces-feel-better
- https://vercel.com/design/guidelines
- https://notbor.ing/words/the-most-satisfying-checkbox
- https://number-flow.barvian.me/
- https://linear.app/blog/why-is-quality-so-rare (May 2025)
- https://linear.app/now/quality-wednesdays (Aug 2025)
- https://www.figma.com/blog/karri-saarinens-10-rules-for-crafting-products-that-stand-out/ (Mar 2025)
- https://blog.superhuman.com/superhuman-is-built-for-speed/ (Jun 2022)
- https://www.nngroup.com/articles/response-times-3-important-limits/ (1993)
- https://smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/ (Feb 2026)

Apps
- https://culturedcode.com/things/features/
- http://culturedcode.com/things/support/articles/2803553/
- https://www.macstories.net/reviews/things-quick-find-feature-upgraded-across-iphone-ipad-and-mac/
- https://daringfireball.net/u/l6s
- https://mela.recipes/

Clinical
- ISMP List of Error-Prone Abbreviations, Symbols, and Dose Designations, 2024:
  https://online.ecri.org/hubfs/ISMP/Resources/ISMP_ErrorProneAbbreviation_List.pdf
- According to PubMed: Still and Clebone, Paediatr Anaesth 2025, [DOI](https://doi.org/10.1111/pan.15037)
- According to PubMed: Clebone et al., Anesth Analg 2019, [DOI](https://doi.org/10.1213/ANE.0000000000003935)
- According to PubMed: Watkins et al., J Clin Monit Comput 2016, [DOI](https://doi.org/10.1007/s10877-015-9714-7)
- According to PubMed: Goldhaber-Fiebert et al., J Clin Anesth 2023,
  [DOI](https://doi.org/10.1016/j.jclinane.2023.111111)
- According to PubMed: Clebone et al., Anesth Analg 2017, [DOI](https://doi.org/10.1213/ANE.0000000000001746)
- According to PubMed: Agarwala et al., Jt Comm J Qual Patient Saf 2019,
  [DOI](https://doi.org/10.1016/j.jcjq.2018.08.012)
