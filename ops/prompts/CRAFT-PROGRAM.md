# Gas 2.0 craft program: the remaining UltraCode sessions

**Written:** 24 Dec 2026 by the planning session (Claude Fable) for Claude Opus 5.6 sessions run with UltraCode on the
owner's Mac. **Extends** `ops/prompts/ULTRACODE-PROGRAM.md` (D-100, "the program"): its §4 (how a session runs) and §5
(rules block) stay in force with the changes in §5 below; its session 9 becomes session C15 here.
**Basis:** 33 read-only agents on HEAD `9226b725` (six screen-area audits, each re-checked by a verifier against the
code, the ledger and the decisions; six cross-cutting audits; seven outside research threads; a four-family
native-module study with a technical checker per family), then seven independent checkers who tried to break a first
draft (rules and decisions, technical feasibility, sequencing, executability, design quality, clinical safety and
privacy, completeness). Their 20 blockers and about 150 major findings are folded in. Nothing was built or run;
numbers are the repository's recorded ones or read from installed code and current documentation.

## One-screen summary

- **Where Gas stands.** Program sessions 1 to 8 are done on simulators. Gate 13 of 13 at `f718a0eb`, 4,143 tests. 286
  rows tagged 2.0 are open: 9 at severity 4 and 27 at severity 3 (mostly typed-text reading and privacy), 89 about
  design, large text, layout or copy. **No TestFlight build since 11 Dec** (`543a38f`): 478 commits are
  simulator-proven only.
- **Finding 1: correct, careful, and generic.** Every area scored 3 of 5 for hierarchy and craft, 2 for motion, 1 to 2
  for delight. Every object is the same white rounded box with a hairline; the app has nine animations, no spring, no
  exit, no moving chart; the payoff moments (logged, filed after read-back) are a text toast and a small card.
- **Finding 2: the native parts are fed custom views.** A custom bar background switches off the iOS 26 glass header
  on every screen; header buttons are React views, so Crisis sits in a pill inside a pill; every sheet but Capture is
  a sliding JavaScript modal; there is no context menu, detent or symbol effect anywhere.
- **Finding 3: most of what is needed is already linked.** Reanimated 4.7.1, Worklets, Liquid Glass views and
  keep-awake are in the local iOS build and unused; expo-router 58 already has native bar items, menus, zoom and sheet
  detents. The motion ban (B-06i) was a measured size cost (about 1 MB of bytecode), not a breakage.
- **Finding 4: the best trick is invisible and the worst moment is slow.** What Gas read from a note is never shown
  before the commit. A crisis page shows one step on an iPhone SE, loses tick times on Back, and the phone can sleep.
- **Finding 5: nothing of Gas exists outside the app,** while the two logging competitors have widgets and shortcuts.

| # | Session | Outcome | You |
|---|---|---|---|
| C0a | Ground | Plan and reports committed; decisions; the update change made safe; 286 rows triaged; ledger table | **Build 0** from `main` and a phone look |
| C0b | Spikes | Candidate native stack built once; thirteen spikes, each go or no-go; native baseline at HEAD | Stay for the first prebuild; one iOS 18 simulator runtime |
| K1 | Typed text and privacy | The typed-text severity 4 rows and the typed-text and privacy severity 3 rows closed | |
| C1 | Surface and type | Flowline 2 tokens; fills not borders; roles everywhere; native modules installed | |
| C2 | Kit and chrome | Controls, icons, notices, native bars, state kit, the three signatures on real screens | |
| C3 | Motion and sheets | Motion engine and kit; native sheets; swipe and menus; glass under the toast | **Build A**, 15-minute look, engine measurement, the pause list |
| K2 | Filing, storage and two tool rows | Severity 3 and 4 rows under filing, the case store and the calculators closed | (runs during the pause; your pause answers are not due until C4) |
| C4 | Capture and Today | Chart kit; the read; Today as a timeline; first minute; search from every tab | Update to Build A and a look after each of C4 to C10 |
| C5 | Case, room, Plan | The case page; In-room mode; Plan; the OR tab root | |
| C6 | Log and Progress | The logbook; receipt; Progress board; weekly close-out | |
| C7 | Filing and proof 1 | Filing rail, pane and seal; then largest text, kill tests and a bug bash over C1 to C7 | A resident's supervised live filing (D-31) |
| C8 | Library | Pushed lists; the answer in search; dose table; block atlas | |
| C9 | Tools and crisis | Calculator kit; crisis grid; crisis run mode | An attending's look at the crisis pages |
| C10 | Settings, identity, export | Settings home; backup card; icon and mark; recap; PDF export | Icon art choice (D-64) |
| C11 | System surfaces | Widgets, Live Activity, shortcuts, Spotlight, quick actions | |
| C12 | Capture inputs | Board scanner, dictation, Open in Gas, share-in if its spike passed; security pass | **Build B**, sitting on an iPhone 14 Pro or later |
| C13 | Proof 2a | Largest text and modes, smoke flows, kill and upgrade, performance, reviews | |
| C14 | Proof 2b | Bug bash to two dry rounds, fixes, phone pack | **Build C**, second sitting, residents invited |
| C15 | Launch prep | Program session 9: store screenshots after the redesign, listing, finish-line map | Final test build, then the release steps |

- **Stop lines.** After C7 and after C10 you may end feature work. The program then runs C13 to C15 on what is built
  and the rest goes to 2.1 with its rows, except that every open severity 3 or 4 row whose unit was cut (S-795,
  S-796, S-798 if C8 or C9 is cut) is fixed in round 1 of C13. `main` is green at every round boundary; it is shippable only after a proof
  session, a build and a sitting. C3 is a pause, not a stop line.
- **Cost to expect.** Four TestFlight builds (a fifth if C15 changes the app) and about eight over-the-air updates
  you publish; each UI session takes
  two to four sittings and about half its units need one rebuild (`ops/RUNLOG.md`).

## 1. Context

**Why now.** On 24 Dec 2026 the owner asked for a thorough review of design, UI/UX, features and functions, and a
plan to make Gas "a high quality, thoughtfully designed, modern anesthesia application which looks extremely high
quality", built with Opus 5.6 UltraCode.

**Owner's answers in this planning session (24 Dec 2026).** C0a records each as a new row in `ops/DECISIONS.md` from
D-123, quoting these words. A new row says what it supersedes; the old row gains only "Superseded in part on <date>
by D-nnn". No session edits an old decision.

| Topic | Owner's words or choice | Built as |
|---|---|---|
| Native modules | "thoroughly research and add the best, high quality native modules, each named with its reason and shipped over new TestFlight build(s), as well as widgets and Live Activity features. Do not limit the ideation, addition, or scope, and focus on adding the highest quality, most well designed, innovative, unique, and sleek modules for the greatest gains in look, motion, feel, and design." | Supersedes D-97, D-60 FR6 and the pause defaults for quick actions and widgets, for the modules named in §4 only. Program rule 6 is replaced by the motion-engine rule of §3.4 |
| Feature freeze | "Lift it for a named short list" | The list in §2. Rows it pulls in from 2.x or 3.0 are retagged by id, citing this answer |
| Number of sessions | "Quality over date" | Sessions in priority order with two stop lines |
| Boldness | "Evolve Flowline" | Five tabs, colour meanings (D-60), surface budgets (D-61), large titles cut (D-103) and every safety rule stay |
| The uncommitted expo-updates change | "Keep it, made safe" | C0a step 3 |
| Crisis redesign | "Speed and layout" | Session C9. No new clinical number, no computed dose, no stored patient value (D-108); every pinned sentence stays **visible** |
| Preferences | "Status home with sub-screens" | Supersedes the folds of S-057. Unit C10.1 |
| Capture inputs | Scan Text tip, in-app board scanner, on-device dictation, share a note into Gas | Supersedes D-82 for on-device dictation only. Session C12; share-in only if spike S8 passes |

**Measured state the plan starts from** (web export at 375 x 667 from the last gate unless marked; each unit's scout
re-measures and its baseline is the one recorded):

| Measure | Now | Target |
|---|---|---|
| Animated things / with a spring / with an exit | 9 / 0 / 0 | every state change in the core loop has a named motion (§3.4) |
| Kit Button uses with an animated press | 0 of 427 | all outside crisis routes |
| Text set through a role | 92 of 677 | all outside v1 screens (guard test) |
| Screens whose bar carries a custom background (iOS 26+) | all | 0 |
| Sheets that are native | 1 (Capture) | every editor and info sheet |
| Today fold: controls / words | 12 / 57 | ≤ 9 / ≤ 40 (budget 7 / 40 recorded beside it) |
| Case page fold controls | 13 | ≤ 10 (D-75 accepts the tool row) |
| Log fold: controls / words | 15 / 55 | ≤ 8 / ≤ 40 |
| Clipboard note to prepared case (nothing removed / with removals) | 3 / 4 taps | 2 / 3 taps |
| Crisis step titles on an iPhone SE first screen (MH) | 1 | ≥ 2, with the tag and the whole scope notice still above step 1 |
| Crisis tick times after Back or relaunch | lost | kept for the event |
| Logged cases visible on the Log tab without a tap | 0 | the month in view |
| Text-only loading screens | 8 | 0 (guard test) |
| Review-status wording on Library pages ("ADULT REFERENCE DRAFT" and three like it) | 4 | 0, in C1 round 1 |
| Surfaces outside the app | 0 | widgets, Live Activity, shortcuts, quick actions |

## 2. The named short list (the freeze lifts for exactly these)

| # | Feature | Session | Builds on |
|---|---|---|---|
| F1 | Capture shows what Gas read, as tokens, before the commit; Paste on Today | C4 | `readCapture`; the parse in `CaptureSheet.tsx:346-355` |
| F2 | First minute: a designed empty state, the sample through the real flow, one "Make Gas yours" sheet | C4 | `content/onboarding.ts`, `WelcomeDemo.tsx` |
| F3 | One search from every tab root, with actions as results ("Log a case", "File 3 ready cases"), a crisis name always first | C4 | `services/search.ts` |
| F4 | In-room mode: a case clock from a new `roomStartedAt`, screen kept awake within limits, larger rows, a "Resume at" line | C5 | the tab-bar accessory (`roomAt` is last-worked time and cannot be the clock) |
| F5 | A native case menu and inline quick-add per checklist section | C5 | 04-DESIGN-SYSTEM §6.3, never built |
| F6 | The Log tab as a logbook: month sections, search, row actions, multi-case edit of unfiled cases | C6 | `services/search.ts:242`, `CaseList.tsx` |
| F7 | Quick-log tiles with hold-to-log; a receipt that moves the minimums it changed; "+1 same"; a private entry time and a timeliness line (no streaks); mark a day or block "not an OR day" | C6 | `Receipt.tsx`, `milestones.ts`, rotations |
| F8 | Progress board: "Next for you", bullet rows with a pace tick, a detail screen per minimum, a tappable year grid with catch-up logging | C6 | `ProgressView.tsx`, `MinimumCard.tsx`, `YearInGas.tsx` |
| F9 | Weekly review as a three-step close-out that ends | C6 | `content/weeklyReview.ts` |
| F10 | Filing with a step rail, ACGME's page in its own pane, both values on one line, triage before Submit all, a read-back seal | C7 | `app/file/[id].tsx`, `MatchCardView.tsx` (mock host only) |
| F11 | Library: pushed browse lists, the answer on an exact-match search hit, "For your next case" | C8 | `Discovery.tsx`, `drugPage().chip` |
| F12 | Clinical display kit: dose table, facts strip, onset and duration bar, real tables, score scale, limit bar, block atlas with a paged zoom viewer | C8, C9 | `doseRows.ts`, typed content records; no new clinical claim |
| F13 | Calculator kit: two-segment answers, a tray that fills, pinned and recent tools | C9 | `ToolPanel.tsx`, `content/toolLive.ts` |
| F14 | Crisis grid and crisis run mode; tick times kept for the event; Share summary | C9 | `content/crises.ts` unchanged |
| F15 | Settings home with status rows; a backup card and restore preview; About with the privacy policy link; contrast follows iOS; notification actions | C10 | `today/about.tsx`, `ExportCases.tsx` |
| F16 | Handoff card (K-20); the attending as a card with a half-sheet | C10 | `content/pacu.ts`, `features/attending/*` |
| F17 | Recap: a month card and one counts-only share image (K-29), no streak | C10 | `ops/design/RECAP.md` with a stricter fold |
| F18 | Review and credentialing exports as typeset PDFs through the share sheet; the rating prompt (S-101) | C10 | `expo-print`, `exportCases.ts` |
| F19 | Home and Lock Screen widgets; a "Case in room" Live Activity and Dynamic Island (K-01, K-03) | C11 | `ops/design/WIDGETS.md` with the corrections of §4 |
| F20 | App Shortcuts that open Gas (Log a case, Paste a plan, Crisis, Open a page), Spotlight for library pages, Home Screen quick actions (S-100) | C11 | `ops/design/SIRI.md`; no free-text intent |
| F21 | Capture inputs: Scan Text tip, in-app board scanner, on-device dictation, Open in Gas for text files, share-in after spike S8 | C12 | packets 021 and 023 |

**Considered and left out** (C0a files each in `ops/v3/PLAN-INBOX/` with its reason): one confirmed weight per crisis
event with computed doses, and any stored helper value on a crisis page (D-108, REGULATORY.md:55); a crisis summary
written into a case's notes; cautions moved beside crisis steps and a worded "Next" marker (clinical ordering: ask an
attending first); a crisis Live Activity, reader view, practice mode, read-aloud; an Anticoagulation chooser by block
type (Gas holds no interval per block type); Siri free-text logging, Repeat-last and count intents (B-29d, e, g; D-39
stays for 2.1 with SIRI.md's storage rules); feature tips beyond the one Scan Text tip; a case arc on setup pages;
learned templates; "From this case"; a class comparison page; a coverage map drawn by Gas; emergency procedure cards
beside the crisis list (K-17); Control Center controls; an Apple Watch app; iPad as a listed device; Skia, Lottie,
Rive; background calendar refresh (D-63); accounts and sync; reconciliation; any alerting clock (D-05); any streak;
complete Data Protection (a launch while locked could fail to read the store).

## 3. Design direction: Flowline 2

`ops/v3/fable/04-DESIGN-SYSTEM.md` stays the specification ("Gas is a calm instrument"). Flowline 2 is the layer the
audits found missing. The lead writes it into `ops/design/FLOWLINE-2.md`, `TOKENS.md` and `MOTION-HAPTICS.md` from the tables
the C1 to C3 units return (builders do not edit `ops/`), and every piece is shown on `/catalogue`. **Precedence:** this section over a review report; a verification report over its audit;
a proposal a verifier marked "conflicts" or "partly" is out unless a unit row here names it.

### 3.1 Three signatures (built on real screens in C2.7, so Build A shows them)

1. **The flow tube: one geometry for every how-far-along object.** Track 6 pt, radius 3, `raised`. Fill in slate ink;
   the success ink when whole. Float: a 10-pt disc in teal with a 2-pt ring in the surface colour at the end of the
   fill; it is the "now" mark and is always teal. At zero the float rests at the start, so an untouched case shows a
   teal bead, not a grey line. Vertical on case cards and sections (the rail), horizontal as `FlowBar` on the case
   page (one segment per checklist section, 2-pt gaps, not interactive), as `BulletBar` on a minimum (plus a 2 x 14 pt
   tick at "expected by today"), and as the stage track on Today's hero. The float moves on `fill` (240 ms).
2. **Instrument numerals: one numeral face per screen.** Rounded (`fontFamily: "ui-rounded"`, tabular, value 600, unit
   400 muted, never split): counts, fractions, percentages, scores, elapsed time and chart labels on Today, Plan, the
   case page, Log, Progress, weekly review, the recap and widgets. System face: every screen under Library, every
   tool and every crisis page, so a dose and a calculator result never change face. `numeralHero` (34/41) is finally
   used: the In-room clock, the Progress headline count, the weekly count. Rounded dose numerals are asked at the
   Build A pause (default no).
3. **The instrument panel: `hero` fill, `onHero` text, radius 22, no border, never glass.** It holds the one number or
   state a screen exists for. Homes: the In-room header of the case page (clock in `numeralHero`, stage word, n of m,
   the horizontal tube); the head of Progress (headline sentence and count); the head of the weekly review; Plan's
   empty state (exists). At most one per screen; never on Today (the capture bar is Today's focal object), a Library
   page, a tool or a crisis page.

Also **`GasMark`**: a float in a tube drawn in SVG from item 1's geometry, independent of the icon art (C10.4 may
replace it), used on the lock cover, About, the crash screen and empty states.

### 3.2 Surface, shape and rhythm

- **Containers are a fill, never a border.** Card, CaseCard, Tile and the kit Accordion lose their hairline in light
  and dark; the 1-pt line returns only in increased contrast and OR-dim. Light page `#F3F5FA` → `#EEF1F6`, raised
  `#EAF0F8` → `#E2E8F1`. Dark elevation by lightness (page L 0.18, surface 0.25, raised 0.30, floating 0.35) at hue
  262 and chroma 0.02; C0b computes the hexes, adds `separator`, `controlLine` (≥ 3:1) and a dark `accentFill`
  (`#3CC4AE` with `#04211E` text), runs the contrast suite in four schemes and writes the table into `FLOWLINE-2.md`.
- **Like things are rows in one grouped surface; a card is for a single object.** Row anatomy: one line 48 pt, two
  lines 64 pt, icon 20 pt in a 28-pt slot, trailing value in the numeral role; at AX sizes the row grows and the
  value drops under the title.
- **Pills, three kinds only.** Capsule (48 pt, 52 for a filled primary): a control that acts or navigates. Token
  (28 pt, no press state unless it is owed): a fact that was read. Segment: inside a segmented control. A screen's
  header never stacks more than two rows of pill shapes. A capsule is one line; a button whose label wraps and every
  text field take radius 12; the docked primary is always one line (label capped at 1.35x with the Large Content
  Viewer).
- **Radius:** containers 22, nested shapes concentric (22 minus the inset, snapped to 12 or 8), `borderCurve:
  "continuous"` on iOS.
- **Rhythm:** 8 inside one thing, 12 between siblings, 24 above a section with a `groupLabel` (13/19, 600, muted),
  through one `Section` component; 20 where 24 pushes a budgeted control down. One- and two-line rows take iOS
  leading (`lineTight`); AX sizes and crisis steps keep the loose leading.
- **Weights:** 400 and 600; 700 for the screen title and hero numerals (test).
- **Icons:** one family per platform through `Icon`; sizes 16, 20, 24, 28; SF weight follows the adjacent text;
  hierarchical rendering for status glyphs; the grey square behind row icons goes.
- **Notices, three tones, no leading bar:** note (`raised` fill, muted glyph; scope and context), caution (amber, only
  for something to check before proceeding), danger (rose). Crisis pages keep their pinned amber notice as it is.
- **Budgets:** every tappable token, chip and segment counts as a control. A unit measures its screens against D-61
  before and after with the scout's baseline; height gained is paid for inside the unit.

### 3.3 Native chrome (iOS; the web keeps today's twins)

- **Bars.** No custom bar background on iOS 26 and later; the soft scroll-edge effect replaces opaque bands. Solid bars
  stay on older iOS, the web, OR-dim, increased contrast and glove mode. Every scrolling screen under the tab bar or a
  docked primary has the bottom edge effect and a content inset of the bar's height plus 12 pt (crisis pages use the
  hard style), so no text is legible behind a bar at rest.
- **Bar items** are native (`Stack.Toolbar`): star and note share a group; overflow actions are a native menu; Back is
  the system chevron with no word. **Crisis in a bar:** on iOS 26+ a native item on its own background, the word
  Crisis, 17/600, danger ink, no fill; on the opaque twins a rose capsule. On a native sheet it stays filled as today
  (a test pins it) until the owner chooses otherwise at the pause. The one Crisis chip on Today and OR keeps its
  place and size (D-74).
- **Sheets.** Every editor and info sheet is a native form sheet with a grabber and detents, wrapped in `GuardedSheet`
  (B-14b), Cancel leading and one confirming action. A link inside a sheet lands on a visible page.
- **Menus.** Press-and-hold menus (`Link.Menu`) repeat the swipe actions and always have a visible tap twin. Previews
  only on public Library pages. Private rows get a menu only if the app-switcher check passes; otherwise swipe and a
  "more" button.
- **Glass** through one kit component `FloatingSurface`, on two things: the toast and the log receipt. Each has an
  opaque twin (web, iOS below 26, Reduce Transparency, increased contrast, OR-dim, glove mode). On glass, things
  enter and leave by an 8-pt translate only (opacity on glass is never animated). The docked primary is the teal
  capsule, not glass; the room bar is the system's own tab accessory. No glass in content, on crisis pages or on the
  lock cover.
- **Appearance.** Gas tells iOS its own appearance (`Appearance.setColorScheme` when the theme is not "system";
  `colorScheme` on glass and SwiftUI hosts; `DynamicColorIOS` for bar tints), so system-drawn pieces match the
  palette.

### 3.4 Motion and haptics

**Engine.** React Native 0.88 cannot animate layout or follow a finger off the JavaScript thread. Reanimated 4.7.x
with Worklets (already linked natively) is adopted behind one build-time switch `GAS_MOTION_ENGINE` (`reanimated` or
`legacy`), read by `metro.config.js`, set in the `eas.json` profiles and in the update script, defaulting in code to
`legacy`, and asserted in every exported bundle. Reanimated, Worklets, the gesture-handler hook API and
`react-native-keyboard-controller` (which imports Reanimated) are imported only inside `expo/components/motion/`
(ESLint `no-restricted-imports`; `app/appstore/**` keeps its own Animated use, D-12). Under `legacy` Metro resolves
them to the stub, and the kit draws end states with opacity and transform timings; the swipe row stays on
`SwipeRow.tsx` and the keyboard handling stays today's.

**Go rule, measured on the owner's phone on one binary.** C3.1 adds a tester-only readout on About this build: launch
time (process start to Today's first layout, the last 10 launches and their median) and memory at Today, never sent
(D-60 FR3), shown beside the engine name and the update id and kept per update id. Build A embeds `legacy`. Both
engines are measured **as updates of one commit** on Build A, so the comparison is like for like: the owner publishes
`scripts/testflight.py update --engine legacy`, opens twice (the first launch still runs the old bundle), then
force-quits and opens ten times and reads the median; then the same with `--engine reanimated`. **Go:** launch within
+100 ms, memory within +25 MB, iOS bytecode within +1.2 MB, gate green on both exports. On a go, round 1 of C4 sets
`reanimated` as the code default and in the testflight and production profiles of `eas.json` in one commit that
records the numbers (a test asserts the three agree); a no-go ships `legacy`, a complete product. Stay on 4.7.x (4.8 needs Worklets 0.14, off Expo's pin). The kit zeroes its own CSS transitions under
Reduce Motion (Reanimated 4.7.1 does not).

**Tokens** (the pinned set changes by the table procedure): `press` 90, `exit` 120, `settle` 160, `swap` 180,
`expand` 200, `fill` 240, `sweep` 480, `stagger` 60 (unchanged, at most 6), `foldDelay` 600. Curves: enter out-cubic,
exit in-cubic, move in-out-cubic. Springs (stiffness/damping/mass; tuned on a phone at the pause): press 400/40/1,
move 260/30/1, pop 300/28/1 (overshoot under 2%), toss 250/27/1 only for a row or sheet released with velocity.

| Motion | Where | Spec |
|---|---|---|
| Appear / Leave | anything arriving or going in place | opacity 0 → 1 in 160 ms enter / to 0 in 120 ms exit; on glass an 8-pt translate instead |
| Press | every pressable outside crisis routes | opacity to 0.75 in 90 ms, release on the press spring; scale 0.97 on cards and filled primaries, none on chips, bar and text buttons |
| Highlight | rows in grouped lists | raised ground in 90 ms, out in 160 ms |
| Tick | checklist items, never crisis | box fill 90 ms, check pops 0.6 → 1, label ink eases to muted by colour (6.36:1), never by opacity |
| Fold | section and accordion open or close; a removed row | `reanimated`: a layout transition, 200 ms move; `legacy`: the body fades and the layout cuts, as today |
| Complete | a section's last tick | the float reaches the end and the tube takes the success ink, the count gives way to a check that pops, hold 600 ms, Fold; the existing light haptic |
| Assemble | a case built from a capture, once | each section rises 6 pt and fades, 60 ms apart, cap 6; the FlowBar draws with it |
| Advance | log and wrap-up questions | the answered question leaves up 8 pt in 120 ms while the next rises in 160 ms |
| Slide | segmented controls | one thumb on the move spring; body cross-fades 180 ms; off when the control wraps or stacks |
| Fill | bars, the ring, the tube | 240 ms enter, 60 ms apart, only from the last value seen this session; first show is drawn at its value |
| Roll | counts the resident's own action just changed | digits roll 240 ms, tabular. **A dose, rate, volume, weight or calculator result never animates** (test) |
| Hold | hold-to-log controls | a fill sweeps the control over the long-press delay, linear; early release plays Leave; one haptic at the end; always a tap twin |
| Swipe | case and log rows | follows the finger, one selection tick at the threshold, the icon pops, commit on release (toss), the row leaves with Fold |
| Receipt | a case logged | rises 8 pt on the move spring with a check that pops; up to two BulletBars fill; leaves in 120 ms |
| Seal | a case filed after read-back; a minimum met | `checkmark.seal.fill` in the success role with its word, 0.8 → 1 on pop within `sweep`; once per event; never on a mismatch, never for an import |
| Zoom | case card → case page | `Link.AppleZoom` only if spike S4 passes; otherwise the system push |

Rules: delight is inversely proportional to frequency; nothing loops; no motion, symbol effect or haptic on a crisis
page; Reduce Motion draws the end state on the first frame. `MOTION-HAPTICS.md:29` is superseded by a new decision:
"interaction motion at most 240 ms; excepted: springs, a fill that tracks a held finger (Hold), and the one-shot
moments Assemble and Seal".

**Haptics.** Added: `swipeArmed`, `detentCrossed`, `stepChanged` (all selection; never on crisis pages), `backupMade`
(light). Success stays reserved for changes to the case log. A soft tick per checklist item is asked at the pause
(default none). Up to five Core Haptics patterns come in C11 through the local module, with the system patterns as
fallback.

### 3.5 Clinical display contract (every builder of a clinical screen gets these)

1. A dose sentence is replaced by a table only through `doseRows` (rows rejoin to the verbatim string; a v1 line keeps
   its written word order). Every other graphic is a second drawing of a string that stays where it is. Each drawn
   dose maps to exactly one visible source line equal to today's; one foot only when every row's source is the same
   string (test over all pages).
2. A graphic is drawn from a hand-checked parse table with a test (every drawn number equals the number in its source
   string). A string that does not parse draws nothing. No zone, band or colour ramp the source does not define; a
   ceiling is never the hero; slate marks; never red outside crisis.
3. Graphics are hidden from VoiceOver and the words are read; at accessibility text sizes graphics are not drawn.
4. Nothing clinical moves behind a tap or fold on a drug page, a tool or the Anticoagulation page. v1.0.0 strings are
   verbatim (D-12). Changed ordering of clinical statements is a correction (CLINICAL-CONTENT §2) and is out of scope.
5. A reporting lint, `npm run content:format` (built in C8.6; 2.0 content only; exits 0; counts per rule), lists
   ISMP-format misses: trailing zeros, "U", ratio strengths, uncommaed thousands, shortened drug names. Each fix is a
   Corrections row, never a rewrite.

### 3.6 Design rules 11 to 16 (they continue the ten design rules of the program's §3)

11. A native surface has a web twin, a named switch in `content/native.ts`, an optional-module lookup before any
    import that would throw on an older binary, and, if it can show private text, the lock cover (B-14b).
12. Kit components never import `expo/components/motion`. The root layout installs the engine through a
    `MotionProvider`; crisis routes (`app/(tabs)/or/crisis/**`, `app/appstore/crisis/**`) mount a `StaticScope` that
    installs none, so the static branch (immediate opacity press, no worklet, no glass, no symbol effect) is the
    default code path of Button, Check, Row, Symbol and Toast. A module-graph test on the `reanimated` export walks
    every import reachable from those routes and fails on Reanimated, `expo-glass-effect`, `@expo/ui`, `expo-image`
    effects or the provider's engine file; a render test asserts no animated component mounts under `StaticScope`.
13. One sheet primitive, one toast (pinned, with an exit), one skeleton per shape, one empty state per list.
14. A chart has a headline sentence and one of five forms: ring (Today's pace only), bars, bullet bar with a pace
    tick, sparkline, year grid.
15. Every gesture has a button. Nothing important is long-press only.
16. Words about progress never punish: "3 short of pace", never a streak, never red.

## 4. Native modules (pins are re-read with `npx expo install --check` in C0b; one checker confirmed each on 24 Dec)

Stay on Expo SDK 58. SDK 59 (stable expected early January 2027: React Native 0.89, Reanimated 4.8) is a 2.1 row.

**Build A (foundation; installed by C1.0, the only unit that may; lead only)**

| Module | Reason | Used for | Risk and guard |
|---|---|---|---|
| `react-native-reanimated` 4.7.x, `react-native-worklets` at the pin S1 confirms (0.13.3 is Expo's; 0.13.0 is installed through `overrides`) | UI-thread gestures, layout transitions, springs; already linked | the motion kit only | the engine switch and go rule of §3.4; JavaScript and native versions move only in the commit a build is made from |
| `expo-glass-effect` 58.0.6 (already linked) | the system's Liquid Glass | `FloatingSurface` only | opaque twin |
| `expo-keep-awake` 58.0.4 (already linked) | a phone that sleeps mid-case or mid-crisis | In room and crisis protocol pages, within the limits of C5.4 | `or-room.test.ts:187` changes with the decision |
| `@expo/ui` ~58.2.1, with `expo-router` moved to Expo's pin | native date picker and pull-down menus | date fields (S-202), single-control menus | its popovers open above the lock cover: on private screens only after the app-switcher check; S1 measures the bundle with it under `legacy` |
| `expo-image` ~58.0.19 | SF Symbol effects beyond bounce | star, tick and Filed symbol changes; block images | off in `StaticScope` and under Reduce Motion |
| `react-native-keyboard-controller` 1.22.7 | keyboard-synced footers and sheets (S-611, S-617) | Capture, log sheet, quick-log fields | only if spike S3 passes **and** the engine is `reanimated`; else today's handling |
| `expo-sharing` ~58.0.25 | a real share sheet for files | PDF export, recap image (never a crisis route) | files it shares are deleted when the sheet closes and at every launch |
| `expo-store-review` ~58.0.3 | the system rating dialog (S-101) | once per version after the third filed read-back, never on OR or crisis screens | cannot be seen under TestFlight |
| `expo-updates` ~58.0.25 | fast fixes and phone looks during testing | the rule of C0a step 3 | hand-set runtime string; only the owner publishes; switched off in the store profile |
| A list primitive `VirtualList` (core `FlatList`, or `@shopify/flash-list` ~2.3.2 if spike S13 says so; JavaScript only) | 457 setups and 1,000 cases without hand paging | Log, Trash, drug, block and setup lists | mounted rows ≤ 40 (test) |
| Splash colours and fade | a launch that reads as one motion | C2.6 | none |
| `gas-system` local module, launch-readout part only, only if S12 says Swift is needed | process start time and memory for the go rule | C3.1 | created in C1.0; C11.0 extends it |
| `react-native-view-shot`, only if spike S10 fails | the recap image | C10.6 | else SVG `toDataURL` |

**Build B (system surfaces; installed by C11.0)**

| Module | Reason | Used for | Risk and guard |
|---|---|---|---|
| `expo-widgets` 58.0.35 (brings the widget target and an App Group) | first-party widgets, Live Activity and Dynamic Island in JSX | F19 | the owner's interactive EAS build registers the App Group and target; names, families and `initialLayout` fixed for that binary; lazy import after an optional lookup; the snapshot rule of C11 |
| `expo-app-intents` 0.5.24 (alpha; pinned exactly; needs Expo's experimental inline modules) | App Shortcuts, Action Button, Spotlight without a new target | F20 | intents carry an intent name and an entity id only, never text |
| The local Expo module `gas-system` (Swift), extended | things no maintained package does on SDK 58 | Home Screen quick actions (the community package reads a launch option that is empty under SDK 58's scene life cycle), the board scanner (VisionKit document camera + Vision; the image stays in memory), up to five Core Haptics patterns | one module; lands alone in a round; a Swift error fails the build |
| `expo-speech-recognition` 58.2.0 | on-device dictation | a mic in Capture, `requiresOnDeviceRecognition: true`, no audio kept | microphone and speech strings; the scoring of C12.2 before it is switched on (D-09) |
| `CFBundleDocumentTypes` for plain text; the layered `.icon` entry when the art is ready | Open in Gas; the icon (K-39) | C12.3, C10.4 | the document type lands with a launch step that empties Documents/Inbox (source test) |
| `expo-sharing` receive side | share a note into Gas | C12.3 | only if S8 passes: no raw text in `UserDefaults`, both URL schemes kept (ADR-004) |

**Not adopted, with the reason:** Skia and Skia charts (SVG with the motion kit covers 2.0; the package is
mid-rename); Lottie and Rive (need authored files, tend to loop); `moti`, `@gorhom/bottom-sheet`, `zeego`,
`expo-blur`, `expo-linear-gradient` (stale, or React Native 0.88 already has `backgroundImage` and `boxShadow`);
`expo-quick-actions` (no SDK 58 release; fails from a cold start); `expo-camera` or ML Kit for OCR (write image
files); device calendar access; time-sensitive notifications; push-driven Live Activities; Voltra; update code signing
(needs a paid Expo plan; asked at the pause).

## 5. How every session runs

The program's §4 and §5 apply as written, with these changes. C0a step 4 edits the program file accordingly.

1. **Names.** Session keys are `c0a`, `c0b`, `k1`, `c1` … `c15`, `k2`; branches `claude/craft-<key>`; scratch
   `scratch/ultracode/<key>/`. In the round workflow `s${session}` becomes `${session}`.
2. **Ledger.** A new phase "T. Craft program", whole table filled in C0a before any other file changes, rows `T-<unit>`
   tagged `[D-59: 2.0 finish line]`, Notes naming the session and the close test. A unit that an existing open row
   already names (S-100, S-101, K-20, K-29, K-01, K-03, S-094 and the like) uses that row, retagged by the freeze
   answer where D-59 had placed it outside 2.0. **Closes:** an id is closed by the last unit that names it; earlier
   units write "part: <what>" in its Notes; the lead reads each row with `grep -n '^| <id> '` and appends the row's
   own close test to the unit's. A row that is already done is never reopened: the unit's `T-` row cites it.
3. **Rules block.** Rule 5: "no new dependency and no app.json change except by the lead in C0a step 3, C1.0 and
   C11.0 from the craft program's §4 (C0b installs only in throwaway worktrees)". Rule 6 (replaced in the commit of
   C3.1; today's text holds until then): "import Reanimated, Worklets, gesture-handler hooks and keyboard-controller only
   inside expo/components/motion/". Appended as items 18 to 24: design rules 11 to 16 and the contract of §3.5. The
   reviewer brief gains: a private value stored or shown outside its guard; a crisis pin that is green while its
   sentence is not on screen; raw text at rest before de-identification.
4. **Cap.** A session starts at most 8 units, counting the one round-1 unit (fixes and papercuts together). Each session table
   has a "Rounds" line; units that share a file run in the order given, one worktree at a time.
5. **Round 1** of every session: the owner's notes, any severity 3 or 4 row found since, and the last session's
   papercut list (ten small imperfections found by one read-only agent on the last native matrix, each under 30
   minutes) as one unit.
6. **Design variants for units marked ◆.** After Scout and before Build: three agents that write only under the
   session's scratch (hierarchy-first, density-first, motion-first) each get the rules block, the scout's brief and pinned tests, the unit's row, the
   named report sections and `FLOWLINE-2.md`, and deliver a static mock: one throwaway HTML file in the session's
   scratch, rendered to PNG at SE and Pro, light and dark, synthetic data. One judge scores the PNGs with the §3
   rubric and the unit's budget numbers and returns a merged brief (at most 40 lines) that follows the scout's brief
   in the builder's prompt. Schema: `{ pick, brief, rejected: [reason] }`.
7. **Two critics.** In the round the critic scores the builder's web shots (SE and Pro Max, light and dark, default
   and largest text through a `--text` option the lead adds to `scripts/screenshots.js` in C0a step 4). After apply and gate the lead's native check is mandatory for every unit that changes a screen: the
   touched screens on the SE and Pro simulators (plus OR-dim for OR-reachable screens, glove mode where the unit
   names it, and the iOS 18 device for a unit that names an iOS version), scored by a second critic. The native
   matrix gains Progress, Preferences, the filing screen, the log sheet, a block page, a setup page and a calculator
   with a result, with the app unlocked.
8. **Specs.** The scout pastes the named report sections into the builder's brief with the verification rows for them,
   and lists every test that pins the unit's files. Pinned assertions change only by the table procedure. **Never
   rewritten:** `crisis-chip.test.ts` (D-74), D-13 read-back, D-88, D-12 parity, the content hash, the
   de-identification pins, the app-lock modal guard, `crisis-page-pins.test.ts`. Where a unit moves a pinned thing to
   an iOS twin, it adds source tests over the twin beside the old ones.
9. **Gate.** `scripts/gate.sh <checkout> <out dir> [engine]` (C0a rewrites the scratch script with no absolute path)
   runs the 13 steps; from C3 it runs both engines and adds a motion check that samples one mid-state per named
   motion without reduced motion (27 of the 48 browser scripts set it); from C8 it adds `content:format`.
10. **Close-test marks.** S = checked by the session on the web export or simulator; P = phone list; O = owner;
    A = attending. A P, O or A check is never marked done by a session (rules-block rule 16). The simulator has no
    auto-lock, camera, microphone path worth trusting, or haptics: those are P.
11. **Reads.** After the last apply of a round and before `main` moves, one read-only reviewer reads the round's whole
    diff; every edit the lead made after a unit's last review is in it.
12. **Phone looks.** C4 to C10 make no native change. After each END gate the lead prepares, and the owner publishes,
    one update to Build A (`python3 scripts/testflight.py update`); the final message names three screens for a
    ten-minute look. A new surface outside the app never ships over the air. An update that adds a stored field is
    never rolled back, only fixed forward.

## 6. Sessions C0a, C0b and K1

### C0a: ground (lead and read-only agents; no spike, no screen change)

| # | Step | Done when |
|---|---|---|
| 1 | Program §4.2 start with three changes: no §4.7 recovery and never a stash (the dirty files below, the 28 old worktrees and the one stash are expected; step 6 clears the worktrees); branch `claude/craft-c0a` from `origin/main` (= HEAD `9226b725`; local `main` is 66 commits behind until step 6); D-123 is written here. The working tree holds this plan at `ops/prompts/CRAFT-PROGRAM.md` and 33 reports under `ops/audits/2026-12-24-craft-review/` (placed by the planning session, uncommitted) beside the three changed `expo/` files: these are expected, not a cut-off session. If a report is missing, stop and tell the owner. Scan the reports for secrets and identifiers; commit plan and reports; record the plan's `shasum -a 256` in the D-123 row | One commit, pushed |
| 2 | **Ledger first** (after the step 1 commit, before any other change): Phase T, whole table (one row per step, spike and unit of every session, K1 and K2 as unit rows); the left-out ideas of §2 to `ops/v3/PLAN-INBOX/`; retags by id | `ledger.py check` and `finish_line.py` exit 0 |
| 3 | **The update change, as the owner's.** Keep `expo-updates` ~58.0.25. Remove the four duplicated `blockedPermissions` lines; drop the two added `android.permissions` lines unless prebuild regenerates them (say which in the commit). `runtimeVersion: "2.0.0-n0"`; the lead raises the suffix in the same commit as any change to dependencies, plugins, `infoPlist`, `app.config.ts` or a local module, and `tests/runtime-version.test.ts` fails when the dependency list changes without it. `updates.fallbackToCacheTimeout: 0`. Add `scripts/testflight.py update [--engine …]`: refuses a dirty tree, runs the gate, exports with the testflight variables and the engine, runs the mock-origin check and the engine assertion on that export, and prints a command that publishes that checked export itself (no second bundling) for the owner. **Rule, written into `ops/guides/TESTFLIGHT-LOOP.md` and the rules block:** only the owner publishes; channel `testflight` only, and `app.config.ts` sets `updates.enabled` false and drops `updates.url` unless the build profile is testflight or development (a config test asserts the production config has updates off); on the testflight channel a whole session's JavaScript may ship when the session made no native change, the END gate is green and the runtime string is unchanged; never a surface outside the app; never a reload during a case, a filing or a crisis event; updates are unsigned until the pause answer. The store channel, if a later decision opens it, takes fixes, copy, layout and sourced corrections only. `TESTFLIGHT-LOOP.md:53` and `:276` are rewritten to match. Threat rows T5 and T14 rewritten. A script proves cold start to a crisis page offline with the lock on within the tap budget | One commit; `testflight.py check` exits 0; the offline script passes |
| 4 | Decisions from D-124: the eight answers of §1; each item of §9 "approved with the plan" citing the approval sentence; the motion ceiling and keep-awake as new rows. **Edit `ULTRACODE-PROGRAM.md` §4 and §5 per §5 of this plan:** session keys and branch names; rule 5; items 18 to 24 and the update rule as item 25; the reviewer brief's additions (its Reanimated line changes only with C3.1); the variants stage; the cap; in §4.7 "U1.1, U1.4 or U1.8" becomes "C1.0, C1.1, C3.1 or C11.0"; regenerate `scratch/ultracode/rules.txt`. Add `--text default,largest` to `scripts/screenshots.js` | Committed; a grep for `ultracode-s` in §4 and §5 returns only history |
| 5 | **Triage of the 286 open rows** by read-only agents over ranges of 40 ids (each row read with grep), merged by the lead. First give every unrated row a severity. Places: a named unit · K1 · K2 · C13 (umbrella large-text and proof rows) · owner, phone, resident or attending · 2.1 (severity 1 or 2 that no unit touches). **No severity 3 or 4 row leaves 2.0.** Regenerate `ops/release/FINISH-LINE-MAP.md` | Rows with no place: 0; the 2.1 list and every severity 3 or 4 placement shown to the owner |
| 6 | Clean-up, after a backup: `git bundle` of every `wt/*` branch and a patch of every dirty worktree into `scratch/ultracode/c0a/`, named in BATON; then remove worktrees per §4.8; the stash equals HEAD (D-101) and stays; fast-forward local `main`; `scripts/gate.sh` | `git worktree list` shows one line; gate GREEN 13 of 13 on `scripts/gate.sh` |
| 7 | `maestro --version` recorded; if absent the owner is told now (C7 and C13 smoke flows need it) | In the final message |

**Then the owner makes Build 0** from `main` (it carries `expo-updates`, runtime `2.0.0-n0`; no update is ever
published to it): the ten-minute look and the phone pack. It is the first build of the native shell on a phone, it
goes to the owner's phone only, and it still carries the open typed-text rows that K1 closes. Findings are rows;
severity 3 and 4 go to K1's first round.

### C0b: spikes (lead; throwaway worktrees, never merged; results into the Phase T rows)

Two worktrees. **A, JavaScript only on today's dev client:** S1 (bytecode and web first content), S5, S6, S10, S13.
**B, the candidate Build A stack:** `npx expo install` of the whole §4 Build A list plus the Build B list, one
prebuild and one simulator build at a time, then S1's simulator cold start and memory, S2, S3, S4, S7, S8, S9, S11,
S12. The owner installs one iOS 18 simulator runtime ("Gas 18") for the
version-gated twins. C0b also takes the **native baseline at HEAD** (three devices, unlocked, the screens of §5 item
7) and computes the dark hexes of §3.2. A no-go rewrites the unit that depends on it before any builder starts.

| Spike | Question | Decides |
|---|---|---|
| S1 | Engine: bytecode, web first content, simulator cold start and memory for three bundles (today; `legacy` with `@expo/ui` and `expo-image`; `reanimated` with all); the six tests that pin the stub | C3.1 |
| S2 | Bars: no header background, `scrollEdgeEffects`, `Stack.Toolbar` with Crisis as its own item, inside native tabs; OR-dim, glove, largest text (the item must stay whole and read "Crisis"), iOS 18 | C2.5 |
| S3 | Sheets: the log sheet as a form sheet with detents, `GuardedSheet`, a dirty-state guard, a link inside it landing on a visible page, keyboard-controller inside it | C3.6 |
| S4 | `Link.AppleZoom` card → case page: delay, header glitch, clash with swipe rows, Reduce Motion. S4b: a `Link.Menu` on a private row, then Home: is the label in the app-switcher card | Zoom; C3.5 |
| S5 | `GlassView` under the toast: light, dark, OR-dim, Reduce Transparency, increased contrast; translate-only entry | C3.7 |
| S6 | `ui-rounded` digits: tabular widths at 600 and 700 against the line-break code | §3.1 item 2 |
| S7 | `expo-widgets`: extension target, App Group, the build time of its second Metro export, web export and transform numbers after install, the optional-module guard, Live Activity on iOS 18 (iOS 17 only if the owner installs that runtime); can a text in a widget layout be marked privacy-sensitive, and is it redacted in the locked Today view and StandBy | C11.0 to C11.2; no-go on redaction means titles are not built in 2.0 |
| S8 | Share-in: where the extension writes the text and at what protection class; pass only if raw text never sits in `UserDefaults` (a complete-protection file deleted on read and after 24 hours, or memory only) and both URL schemes stay | C12.3 |
| S9 | The local module: a quick action from a killed app; Vision text recognition on a bundled synthetic board image with a file-system spy (the document camera itself is a Build B phone check) | C11.4, C12.1 |
| S10 | Recap image: SVG `toDataURL` on SE and Pro, light and dark | C10.6 |
| S11 | `expo-app-intents`: inline modules build; a shortcut opening a route from a cold start; what a pending invocation holds | C11.3 |
| S12 | The launch readout: process start to Today's first layout and memory, from Expo's APIs or a few lines of Swift | C3.1 |
| S13 | Lists: 1,000 cases and 457 setups with sticky headers in `FlatList` against FlashList; a web scroll script (p95 frame interval at 4x throttle) | `VirtualList` |

### K1: typed text and privacy (no screen redesign; closed before Build A)

**Why first:** nine severity 4 rows are open, one keeps a surname (S-771, D-07), and C4.1 later shows these readings
as confident tokens. Method of sessions 9 and 10: old against new on generated lines, each reviewer with their own
generator, every earlier line set re-scored. At most two review rounds per unit; a new severity 4 found here is fixed here, a new
severity 3 goes to round 1 of C1, lower to 2.1.

| Unit | Rows |
|---|---|
| K1.1 Ages and weights | S-817, S-819, S-820, S-751 to S-753, S-816 |
| K1.2 Surnames | S-771, S-769, S-779, S-780, S-613 |
| K1.3 Names in sentences | S-777, S-778 |
| K1.4 Who is the attending | S-776, S-781 |
| K1.5 Rooms and lost words | S-770, S-782, S-775 |
| K1.6 Whose numbers | the open parts of S-760, S-460, S-461 |

Close test: each row's own; `eval:deid` pin unchanged or lower; **C4.1 starts only when no severity 4 typed-text row
is open.** Rounds: R1 fixes · then K1.1 → K1.2 → K1.3 → K1.4 → K1.5 → K1.6, one at a time (one reader, one
de-identifier). S-676, S-742 and S-791 are closed in K2.

## 7. Sessions C1 to C15 and K2

"Spec" names the review report (after C0a: `ops/audits/2026-12-24-craft-review/<name>.md`) and the part to read; its
verification report is read with it. Close tests are S unless marked.

### C1: surface and type

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C1.R Round 1 | Build 0 findings | Fixes from Build 0 and K1; **review-status wording removed from Library pages under AGENTS Part 2 §5** ("ADULT REFERENCE DRAFT", "Source reconciliation only." and two like them; `tests/product-copy.test.ts` extended); any replacement sentence is shown to the owner before it lands | No review-status text on any page (test) |
| C1.0 Native set A (lead, alone) | new | Install §4 Build A at the pins C0b confirmed (the `gas-system` shell if S12 needs Swift; view-shot if S10 failed); `overrides` aligned; `app.json`, `eas.json` engine variable, splash colours; runtime string bumped; prebuild `--clean`; dev client on three simulators; native matrix retaken | Gate 13 of 13; `npx expo install --check` clean; the older runtime strings refuse the new bundle (test) |
| C1.1 Registry and guards | new | `content/native.ts` (one entry per native feature: build constant, minimum iOS, module name) and one pure `nativeOn(feature, env)`; kit pairs (`Glass`, `KeepAwake`, `BarItems`, `PreviewLink`, `DateField`, `VirtualList`); `tests/helpers/nativeBinary.ts` (a module-registry mock that throws for absent names); `StaticScope` and the module-graph test of design rule 12; `about.tsx` split behind `tests/helpers/source.ts` with no visible change (39 tests read it); `scripts/scroll-check.js` (new, from S13) | Truth-table test; each kit pair imported under the mock without each module does not throw; every regex and count of the 39 tests unchanged |
| C1.2 Surface model | S-134 part, S-126 part, S-141 | §3.2: fills not borders, the new page and raised colours, dark elevation, `separator` and `controlLine`, concentric radii, `borderCurve`; the Accordion draws a chevron that turns, no "+" or "−" glyph. Spec: `cross-design-system` recommendations 1, 14, 19 | Contrast suite 0 failures in four schemes, before and after recorded; a container with both border and fill outside increased contrast and OR-dim: 0 (test); glyph fold markers in `components/ui`: 0 (test); budgets unchanged |
| C1.3 Type and rhythm | S-135, S-123, S-131 | Rounded numeral roles per S6 and the one-face-per-screen rule; weights; `lineTight`; `unit` and `groupLabel` roles; `Section` and the tiers; `dynamicTypeRamp`; Large Content Viewer on every capped text. Spec: `cross-design-system` 2, 8, 11; `research-visual-craft-dataviz` | fontWeight outside 400/600/700: 0 (test); `scripts/unit-wrap-check.js` (new, in the gate): no line starts with a unit at the largest text; tab-root budgets unchanged |
| C1.4 Role sweep (alone, by folder) | S-002 part | The 263 raw `Txt` sizes (the scout's count is the baseline) become roles; mechanical; no layout change intended | A raw size passed to `Txt` in a route file: 0 (test); screenshots differ only where a role's leading differs (list attached) |

Rounds: R1 C1.R · R2 C1.0 · R3 C1.1 · R4 C1.2 → C1.3 (both edit `theme.ts`) · R5 C1.4.

### C2: kit and chrome

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C2.1 Icons | S-130 | One family per platform through `Icon`; four sizes; weight from the text role; hierarchical status glyphs; the grey icon square leaves rows; an `effect` prop on `Symbol` (off in `StaticScope`). Spec: `cross-design-system` 3 | Lucide on an iOS screen outside v1: 0 (source test over both twins); every SF name passes the catalogue test |
| C2.2 Controls and pills | S-146 part, S-119 part | Capsule primary 52 and the one-line rule; tinted secondary; search well; fields with a ≥ 3:1 edge and a teal caret; a `Choice` two-segment variant with an unanswered state (radio semantics); switch rows; the pill rule of §3.2; the dark `Segmented` thumb lighter than its track; the Crisis family of §3.3 (the sheet's filled Crisis unchanged until the owner answers). Spec: `cross-design-system` 4, 16 | Dark segmented thumb over track ≥ 1.3:1; a capsule label on two lines: 0 at the largest text on the SE; glove heights kept |
| C2.3 Notice and Panel | S-134 part | Notice v2 in three tones with no leading bar; every one of the 138 uses assigned a tone in a table the clinical reviewer reads. **Stay amber, unchanged in tone, place and words:** every notice on a tool, the Anticoagulation page, the crisis list and protocol pages, a drug page, the filing screen and every v1 screen. Only context notes on Today, Plan, Log, Settings and Library lists become "note". Panel loses its tinted header band and icon tile (a `groupLabel` or `sectionTitle` over paper); crisis pages untouched. Spec: `cross-design-system` 13, 15 | No dose, maximum or caution moved behind a tap (D-86 pages listed and checked); the count of amber notices on the listed routes is the same before and after; `colour-meaning` tests changed only by the table |
| C2.4 State kit (static) | S-127 part, S-116 part, S-112, B-15 part | Shaped skeletons (shown after 150 ms, at least 400 ms); `GasMark` (SVG, from the geometry of §3.1 item 1); `EmptyState` v2 with it and six original spot drawings in PlanArt's hand (credits recorded, D-10); toast v2 structure (pinned, 6 s with Undo and 3 s without, stays for VoiceOver and at AX sizes); the designed crash screen. Motion comes in C3.2. Spec: `audit-system-settings` (loading, empty, toast, fallback) | Text-only loading 8 → 0 (test); every list that can be empty has the component (inventory in the row); axe 0 |
| C2.5 Native bars | S-122, S-166, S-201, S-724, Y-11a, Y-11 part | §3.3 bars per S2: no background on iOS 26+, edge effects and the bottom inset, minimal Back, `Stack.Toolbar` items and a menu, filled selected tab icons, `DynamicColorIOS`, appearance sync, the accessory's inline placement; glove mode and OR-dim keep today's React controls. New source tests over the iOS twin, beside the D-74 tests: no Crisis item where `headerCrisisOnRoot(path)` is false, exactly one where true, the Feedback item on the testflight profile (D-80). Spec: `research-apple-platform-design` R1 to R8; `cross-native-capabilities` | Simulator, three devices plus Gas 18: no opaque band on iOS 26+; no text legible behind the tab bar at rest; Crisis whole at every scroll offset and at the largest text; edge swipe-back works; tab labels whole at default text on the SE; web gate unchanged |
| C2.6 Splash and launch | S-079 part | Splash on the page colours with a 200 ms fade into Today's skeleton | A dark cold-start recording shows no white frame |
| C2.7 Signatures on real screens ◆ | S-126 part | (1) `Rail` becomes the tube of §3.1 in `CaseCard` and `ChecklistSection` on Today, Plan, Log and the case page, with the count as a fraction (done part in numeral, "/19" as unit); (2) `FlowBar`; (3) the `panel` token set and `InstrumentPanel`, used on Plan's empty state and the weekly review head. Spec: `cross-design-system` 6, 7 | At 0 done the float is visible at SE in four schemes (contrast ≥ 3:1 against the track); the old rail's collapsed-section height bug (`Rail.tsx:39-41`) does not return (test); budgets unchanged |

Rounds: R1 fixes and papercuts · R2 C2.1, C2.4 · R3 C2.2 → C2.3 · R4 C2.5 alone · R5 C2.6, C2.7.

### C3: motion and sheets, then Build A

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C3.1 Engine and kit | T-row citing B-06i | `components/motion/`: tokens, curves, springs, the named motions of §3.4 as components and hooks; the engine switch in `metro.config.js` (its resolver behaviour for gesture-handler kept, `tests/metro-reanimated.test.ts` changed by the table with the other five pins); the ESLint rule; Reduce Motion for CSS transitions; the launch readout per S12, with the update id and the engine name on About this build and launches kept per update id; the motion gate. The rules block's rule 6 is replaced in this commit. Spec: `native-motion`, `native-verify-motion`, `cross-motion` (specification) | The `legacy` export passes the whole gate and contains no Reanimated or keyboard-controller module (bundle test); with `reanimated` every named motion samples a mid-state and the end state under Reduce Motion; S1's numbers re-measured on the real tree |
| C3.2 Touch language | new | The kit press on `Button` and the 41 hand-written press styles; Highlight; toast and receipt motion; skeleton cross-fade; haptic map v2; `MOTION-HAPTICS.md` rewritten as the one specification; guard tests (every timing names a curve; no loop; a module-graph check that crisis routes resolve no engine) | Pressables without the kit press outside `StaticScope`: 0 (test); haptics table test |
| C3.3 Tick, Fold, Complete, Assemble | S-126 part | On the case checklist and accordions, with the tube and FlowBar of C2.7; ticked text dims by colour | Reduced-motion test; `perf-check` Today and case page first content within 5%; a simulator recording per motion |
| C3.4 Slide and Advance | S-005 part | The segmented thumb; the question swap in the log flow and Wrap up; VoiceOver focus lands on the new question | Journey taps unchanged; e2e green |
| C3.5 Swipe v2 and menus | S-115 | Swipe on gesture-handler hooks (`legacy`: `SwipeRow.tsx` gains the armed state); rows that gain a menu become `<Link asChild>` through `PreviewLink` (the app has 0 `<Link>` today; the scout lists the rows); menus on Library rows; on case and log rows only if S4b passed; if S4 passed, `Link.AppleZoom` on the case card on Today, Plan and Log | `swipe-check` 11 of 11 with Reduce Motion on and off, both engines; a cancelled pan and a mid-gesture disable tested; no private text in the app-switcher with a menu open |
| C3.6 One sheet ◆ | Y-11b, S-611, S-617, S-161, S-184, S-132, S-801, K-23a | Per S3: log sheet, quick log, info sheets, case editor, Wrap up and first-run as form sheets with detents and a grabber; Expand/Shrink go; the discard guard kept; an exiting animation never keeps private text mounted under the cover. Spec: `audit-system-settings` (drawn sheets) | Extended `app-lock` test (every presentation other than `card` uses the guard); simulator: the cover hides each sheet in the switcher; the primary is visible with the keyboard up on the SE; a link inside a sheet lands on a visible page |
| C3.7 Floating surface | new | Per S5: `FloatingSurface` under the toast and the receipt, with opaque twins | Simulator matrix: light, dark, OR-dim, Reduce Transparency, increased contrast; contrast audit unchanged on the twins |

Rounds: R1 fixes and papercuts · R2 C3.1 alone · R3 C3.2 → C3.3 · R4 C3.4 · R5 C3.5 · R6 C3.6 → C3.7.

**Checkpoint.** Build A (embedded engine `legacy`). Package: before and after pairs from the simulator (Today, the
case page, a drug page, Log, a sheet, a toast), one recording per named motion, the engine measurement steps of
§3.4, and the pause list of §9. C3 tags the Build A commit `build-a`. BATON's next step reads: "Craft session k2
(runs during the pause; the pause list stays open). Then paused for the owner, then c4." **C4 waits** for the
owner's word.

### K2: filing and storage correctness (runs during the pause; before C6 and C7 rebuild these screens)

| Unit | Rows |
|---|---|
| K2.1 False matches | S-657, S-762 (a switched-off or unnamed ACGME field reads as a match) |
| K2.2 The one tap | S-524 (simulator half) |
| K2.3 Older-log copies | S-519 |
| K2.4 Unreadable records | S-743, S-744 |
| K2.5 Case-change rules | S-482, S-459 |
| K2.6 Counts and two tool rows | S-791; S-676 and S-742 by the smallest fix on today's `ToolPanel` (C9.1 then cites them as done) |

Mock host only; the reviewer is mandatory; kill tests at each write. Rounds: R1 fixes · then one unit a round in
that order. Close test: each row's own; e2e ≥ 208.

### C4: Capture and Today

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C4.0 Chart kit | new | `Ring` (Today only), `Bars`, `BulletBar` (pace tick, forecast extension, spoken value), `Sparkline`, `YearGrid`; `Roll` with the "no clinical number animates" test. Spec: `research-visual-craft-dataviz` (charts) | Each on `/catalogue` with its headline sentence; axe 0; a met bar reads as met without colour |
| C4.1 The read ◆ (F1) | S-147, S-383 | A strip under the Capture field: one row, 36 pt (48 in glove mode), scrolling sideways, never wrapping, its height reserved from the first character. Order: "n removed", procedure, technique, ASA, age band, day, attending (logged names only, D-79), then owed facts. A read fact is a slate token; an owed ACGME fact is a dashed token that opens its one question; a doubtful reading is marked and never shown as sure; only model output is purple and "Suggested". The last settled read stays while typing, but "nothing to remove" is never shown over text it was not computed from. When anything was removed the first commit tap still stops on the removed list. One slot in the input row is reserved for Scan and the mic (a single menu). Spec: `audit-today-capture` (read strip, capture anatomy, twitch) | The empty sheet stays at ≤ 9 controls and ≤ 30 words (ENFORCED), also with Scan and mic present; token text equals what the case page then shows, over K1's line sets (test) |
| C4.2 Today ◆ (F1) | S-006, S-134 | A composer with the system paste control beside it, not inside it (fallback: a Paste text button), handing text in memory through `holdCapture`; "Next": the hero (title, facts as one secondary line that never cuts, the stage track with the tube) and further cases as rows in the same grouped surface; "Log": one group (ready to file; Repeat last with Hold and a toast with Undo; today's cases); one week module (day letters, today marked, filed solid and logged outlined; needs a filed count per day in `todayView`); the Crisis chip in its slot (D-74). Places for the rest: calendar line under the date; store health and the Siri inbox as notes above "Next"; favourites as one strip under search; the learner order unchanged. Preferences stays at the foot (the U2.6 pins). Spec: `audit-today-capture` (Today zones, hero, stat tiles, Repeat last) | Clipboard to prepared case 3 → 2 taps with nothing removed, 4 → 3 with removals (journey); fold ≤ 9 controls and ≤ 40 words (recorded against 7 / 40); next case still 1 tap |
| C4.3 First minute (F2) | S-447, S-107, S-173 | A designed empty Today with "Try a sample note"; the sample through the real sheet and page; one two-page "Make Gas yours" sheet opened only by a tap; the lock cover's condition is unchanged and only its words change when there is no case ("Gas is locked"); the cover draws `GasMark`, one primary, and both pinned buttons. Spec: `audit-today-capture` (first run); `audit-system-settings` (lock cover) | First real countable case ≤ 5 taps plus names typed once (journey); an empty store with the lock on still covers every private route and the ACGME tab (test); `crisis-chip` and `app-lock` pins unchanged |
| C4.4 Search everywhere ◆ (F3) | new | One search surface opened the same way from every tab root by pulling down (no new control on a fold) and from Today's bar: references, cases, recents, and actions ("Log a case", "File 3 ready cases"); a crisis name is always first. **While Gas is locked the surface shows references and crisis only:** no case, recent, note text, count or action row, and nothing typed is recorded. An action result opens its screen and changes nothing. Spec: `cross-features` recommendation 2 | A crisis protocol in ≤ 2 taps from every tab root (flow audit); locked, from OR and Library: 0 private rows (test over the result builder); "File n" opens the filing screen with nothing sent (mock counts 0); no tab-root budget changes |

Rounds: R1 fixes, papercuts and the engine default on a go · R2 C4.0, C4.1 · R3 C4.2 → C4.3 (both edit
`today/index.tsx`) · R4 C4.4.

### C5: case, room, Plan

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C5.1 Case page I ◆ | S-004, S-118, S-126, S-137, S-146 parts | One header block: day and status word, facts as one secondary line (the attending drops first), an owed fact as a token; the FlowBar replaces the two checklist counts (the prep line stays as the adders' row, reworded per S-126); rows lose the per-item rail and the repeated "Gas" tag (a rail only for Suggested; a tag only when the source differs); checkbox edge ≥ 3:1; one near-day rule shared with OR. Checked in the OR tab (`place="or"`). Spec: `audit-case-plan` (header, progress, rows) | Fold ≤ 10 controls (recorded against 7); `case-stage-audit` unchanged; the D-75 tool row in place |
| C5.2 Case page II (F5) | S-127, S-570 part, S-763 | A native header menu (Add item, Add a pasted plan, Notes, Message the attending, Depth, Save as mine, Edit, Delete), each action still on the page; an inline quick-add row per open section; the tail shrinks; "Suggestions pending" as a skeleton line; a case with no matched setup gets an empty state with one action. Spec: `audit-case-plan` (case menu, tail) | Notes and Add item: about four screens → 2 taps; the pins of `log-flow`, `case-item-edit`, `lock-checklists`, `refused-saves` kept or changed by the table |
| C5.3 Room start | new | A new field `roomStartedAt` (ISO time, written once on first entering In room, cleared by Log or by going back to Prep with a confirm); in `isGasCases` validation and the backup format with a migration; `roomAt` and the current-case tests untouched | Ticking items does not move the start (test); backup round-trip; kill test at the write and the upgrade from Build A's storage: 0 inconsistent cases |
| C5.4 In-room mode ◆ (F4) | S-510, S-507 | The In-room header is the instrument panel: elapsed time from `roomStartedAt` (never a prompt, D-05), stage, n of m, the tube; rows at glove size; a pinned "Resume at" line. **Keep-awake with limits:** held only while the case is In room and the screen was touched in the last 30 minutes (crisis: an active event under 6 hours, or the page touched in the last 10 minutes), then released so iOS auto-lock resumes; while it is held Gas runs a foreground idle lock, covering private routes after the lock's own timeout with no touch (crisis, tools and Library stay open). The accessory shows stage, clock and count in both placements, with a twin in the JavaScript shell for glove mode. One "Room mode" control for gloves, OR-dim and awake, honest that the glove tab bar applies at the next launch. Spec: `audit-or-crisis-tools` (room mode); `native-verify-system` (keep-awake) | Spy tests: activated on focus of In room, released on blur, lock cover, background, unmount and the idle limit, never on another route; idle on In room covers the case after the timeout and Log then asks for Face ID. P: no dim in 2 minutes In room; dims after leaving |
| C5.5 Plan | T-row citing S-085 | Day headers with date and count, sticky; Get ready rows with icons and values, clear of the glass tab bar. Whether day sections lead and the hero shows only when empty is asked at the pause (default: the hero stays, D-58). Spec: `audit-case-plan` (Plan) | Fold no higher than the scout's baseline; words ≤ 40; the planned case above the fold on the SE |
| C5.6 The four legacy plan screens | S-084 part, S-202 part | Manage board, Detailed plan review, the plan form, My checklists in Flowline: grouped lists, one primary, no filled destructive, dates through `dayTitle`; their real routes (`?manage=1`, `?fields=1`) join the screenshot matrix and the budget and date checks. Spec: `audit-case-plan` (legacy routes); `verify-case-plan` | No ISO date on any of the four (the date check now reaches them); filled buttons per screen ≤ 1 |
| C5.7 OR tab root | S-119 part | The only tab root with no redesign: the Crisis chip first (D-74), an active-event strip with elapsed time when a crisis event is running, the empty OR as grouped lists, no filled teal competing with Crisis (Unlock keeps its fill only on the lock card). Spec: `audit-or-crisis-tools` (OR root); `verify-or-crisis-tools` | `or-compact` and `crisis-chip` unchanged; `/or` within 10 / 30 or the miss recorded; OR-dim contrast audit |

Rounds: R1 fixes and papercuts · R2 C5.3, C5.5 · R3 C5.1 → C5.2 → C5.4 (`CasePage.tsx`) · R4 C5.6, C5.7.

### C6: Log and Progress

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C6.1 The logbook ◆ (F6) | S-007, S-726, S-767, S-714, S-440 | Logged is the tab's body through `VirtualList`: month sections with sticky headers and counts, one row per case (status glyph, title, one facts line, day), search, swipe plus a "more" menu (Repeat, Edit, Delete); the filing queue as one group on top (three shown, D-121); the "⋯" card becomes a header menu linking to the existing Data place; Trash as rows; a student's Log has no stray control and a student's logged case reads "Open the case log". **Select mode** changes date, site or attending on several cases; it leaves out filed, sent, held and "already on ACGME" cases and says "n filed cases not changed"; one Undo restores every record. Spec: `audit-log-filing` (Log tab); `verify-log-filing` | Fold ≤ 8 controls and ≤ 40 words; 1,000 cases: first content within the session 5 number, mounted rows ≤ 40 (test), `scripts/scroll-check.js` p95 frame interval ≤ 33 ms at 4x throttle; one filled button. P: no visible stutter |
| C6.2 Quick-log tiles (F7) | new | One row of tiles (Same as last, Usual for rotation, templates, starters); Hold on a complete tile logs; "Will count" or "Counts once you add ASA and age" before saving. Spec: `audit-log-filing` (shortcuts) | Two-tap log kept (journey); a starter without ASA or age still asks (D-121) |
| C6.3 Receipt and entry time (F7) | S-604 | Receipt per §3.4 with up to two minimum movers (counts move at logging, D-88); "+1 same" for a few seconds with its own Undo, up to the existing cap. **`AcgmeCase.enteredAt`** (ISO time written once when the entry is first created; `GasCase.loggedAt` already exists with another meaning and is not touched), in the backup format with a migration, absent from the CSV, both PDFs, the recap, the ACGME fill, the case-build request, a template, Repeat and "+1 same" (tests), removed by Erase; threat row T18 amended. "Logged within a day: 9 of 11 this week" replaces an existing line and counts only cases that have a time. Spec: `research-logging-progress-ux`; `audit-log-filing` (after a save) | Receipt names the procedure, not the machine label; kill test at the write and the upgrade: 0 inconsistent cases; no word budget raised |
| C6.4 Not an OR day (F7) | new | A day or a rotation block can be marked "not an OR day" (ICU, leave, post-call); it explains an empty workday and leaves the timeliness line and the year grid alone | An ICU month shows no "missed" day and no worse timeliness (test) |
| C6.5 Progress board ◆ (F8) | S-543, S-579, S-105 part | Order: the panel (headline sentence, count in `numeralHero`, a strip of one cell per minimum: met solid, on pace part-filled, short outlined); "Next for you" (at most three deficits, each with one lever and one action); minimums as one grouped list of bullet rows; the year grid, where an unexplained empty workday opens the log sheet for that day. A detail screen per minimum holds everything the card says today plus what fills it and the citation. "Met · 31 logged". Pace words name the cause. No ring on Progress. Spec: `audit-log-filing` (Progress); `research-logging-progress-ux` | Progress equals fileable cases (D-88 tests unchanged); first content with 1,000 cases at or under the session 5 number; every fact on today's card reachable in ≤ 1 tap |
| C6.6 Weekly close-out (F9) | S-182 | Three steps (Finish, File, Look ahead) with an end state "This week is logged and filed."; the panel head with the week's count; a 72-pt chart with counts, last week outlined, today marked, no zero bars for future days; week paging. Spec: `audit-log-filing` (weekly review) | 5 cases over 3 days still close in 2 taps plus one per question (journey) |
| C6.7 Dates without typing | S-202, S-084 | `DateField`: the native date picker on iOS, a month grid on the web; rotations with a 13-block year strip; "Add an older case" worded plainly | Typed ISO date fields: 0 (the date check extended to forms) |

Rounds: R1 fixes and papercuts · R2 C6.3, C6.7 · R3 C6.1 → C6.2 · R4 C6.4 → C6.5 · R5 C6.6.

### C7: filing, then proof 1

Mock host only; the reviewer is mandatory; "ACGME host: mock" is read before any Submit. K2 is closed first.

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C7.1 Filing rail and pane ◆ (F10) | S-058, S-511, S-645, S-646, S-658 | Order: the rail (Fill, Review, Submit, Read back) pinned under the bar; one state card with one primary; lesser actions in a header menu; the match card as one comparison list with Gas's value and the page's value on one line and "Show me" (match-row colours unchanged). ACGME's page in a bottom pane with three heights: **a view inside the filing screen, not a native sheet**, so the root cover hides it and the web view stays mounted; the host line visible at all three heights. Skeleton and a slow-page line. Spec: `audit-log-filing` (filing); `verify-log-filing` | e2e ≥ 208; 0 filed without read-back; the mock counts exactly n submissions; kill and background during Submit at each pane height: 0 duplicates |
| C7.2 Seal, triage, backlog (F10) | S-512, S-615 | Seal on a confirmed read-back with the entry number and the stored read-back time (no minimums: counts moved at logging); before Submit all, "Files untouched · n" and "Needs you · m"; a large backlog in sets of 10. Submit all still stops at the first case that does not read back (D-72) | Seal never plays on a mismatch (test); mock, case 3 of 5 mismatched: 2 filed, 3 untouched. P: the time estimate on the live form |
| C7.3 Proof 1 | S-013 part, S-014 part | Over everything C1 to C7 changed: real Dynamic Type through `simctl` (an action above the fold on Today, Plan, Log, Library and the case page on SE and Pro Max); the Maestro flows plus bar menu, sheet detents and swipe; kill, background and upgrade from Build A's own storage over `roomStartedAt`, `enteredAt` and the new sheets; one bug-bash round by persona | Same pass marks as program session 5; severity 3 and 4 fixed here |

Rounds: R1 fixes and papercuts · R2 C7.1 → C7.2 · R3 C7.3.

Then an update to Build A, a look, and **the resident's supervised live filing** (D-31; item 14 of §9) on that
update. **Stop line.**

### C8: Library

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C8.1 Root and lists (F11) | T-row citing S-088 | Each way in pushes a real list screen with a title, Back and scoped search: drugs by class with sticky headers; blocks by region; the 457 setups grouped by `jaffeSection` with collapsed groups (rows keep the whole catalog summary, a pinned lead decision). The root: field, a pinned strip of favourites (bounded), four compact tiles with Crisis on the first screen, recents, "For Lap chole · Tomorrow" from links the app already holds (hidden when locked). Block thumbnails only from images whose credit record allows a crop, with the credit rule the owner chose (D-40). Spec: `audit-library` (root, facet lists); `verify-library` | Fold ≤ 10 controls and ≤ 30 words; `scroll-check` on the setups list; the pinned order tests changed by the table |
| C8.2 Answer in search ◆ (F11) | S-233 | An answer card is drawn only when the query equals a drug's name, brand or alias exactly and exactly one drug matches; it shows the full drug name and the whole first row of the page's dose table (use, amount, route) with its source line; a one-edit or two-meaning hit is a plain row; the three S-152 drugs and every page with no focal dose show the title and source only. A block's card shows its volume line; a tool's, Open. Sections with counts; kinds in sentence case | No dose appears without its use and its source line (test over every alias); "fentanil" and a two-drug abbreviation give plain rows (test); first result top ≤ 300 px |
| C8.3 Drug page ◆ (F12) | S-153, S-149, S-796 | `DoseTable`: one grouped surface; each row stacks the use, the amount on its own line (`numeralLarge`, unit 400 muted, system face) and the note; 2.0 label rows whose record holds use and amount separately may sit use left, amount right when both fit one line; a v1 line keeps its word order; sources per §3.5 item 1. The context band becomes a caption (stored words unchanged). `FactStrip` (class, route, onset, duration; no dose). `TimeBar` from a parsed, tested table of the 67 monographs (qualitative values draw nothing). The source tag opens the full reference. An "On this page" strip (hidden at AX sizes). One footer action while a case is open. Spec: `audit-library` (drug page); `cross-content-visuals` 1 to 4 | Content hash and parity unchanged; SE at the largest text: the first dose numeral on the first screen; parse-table test; no dose, maximum or caution behind a tap; the four `drug-page` pins changed only by the table |
| C8.4 Block atlas ◆ (F12) | T-row citing H-40 | The image first, edge to edge, paged (scan, probe, area), toggles on the image, a numbered legend, a facts strip (no chip where a short form would cut a volume sentence); a full-screen viewer with paging, double-tap and pinch zoom, drag to dismiss, behind the lock guard; designed pages for the 7 image sets with no scan and the 8 blocks with no image; every image keeps its credit (one line per gallery only if the owner agrees). Spec: `audit-library` (block page, viewer); `cross-content-visuals` 6, 12 | 22 pages with images and 6 without checked on the simulator; a credit visible for every image (test) |
| C8.5 Setup page | S-154, S-795, M-12 | Overline and a shorter title; a glance strip; tool chips replacing the tools card one for one; the view switch replacing the existing View control; nothing added above the fold | Still 6 controls and 60 words (ENFORCED; the scout lists the six before and after); no sideways scroll at the largest text on the 457 pages (script) |
| C8.6 Tables, labs, format lint (F12) | S-143 | `RefTable` for the seven table-shaped records (pinned first column, stacked at AX sizes, a source line per table); lab intervals as aligned rows with no zones; `content:format` built with its baseline counts recorded. Spec: `cross-content-visuals` 7, 18, 19 | Each table keeps its source line; the lint runs in the gate and exits 0 |
| C8.7 Anticoagulation | S-094 parts | Agent search first (brand or generic, exact match); the answer card shows that agent's existing fields word for word (hold before neuraxial placement, restart, lab, notes) with its citation, none behind a tap; the full table one tap away; the scenario builder and its "TIMING NOT GENERATED" card stay, folded under the answer. No block-type control. Also closed here from S-094, neither on the Anticoagulation page: the searchable chooser in the nerve-block list and a button on each dead-end screen (the scout names them) | Every string on the card equals a field of the table (test); every agent and regimen reachable (count equals the table's); content hash unchanged; 0 Corrections rows |

Rounds: R1 fixes and papercuts · R2 C8.3, C8.6 · R3 C8.1 → C8.2 (`Discovery.tsx`) · R4 C8.4, C8.5 · R5 C8.7.

### C9: tools and crisis

Crisis units start with the pins: `crisis-page-pins.test.ts` gains assertions on the **rendered** page (web export at
SE default and largest text), not only the source; the content hash is unchanged; `crisis-chip.test.ts` is never
rewritten. A clinical reviewer agent reads every crisis diff for a changed, hidden, delayed or re-ordered meaning.
The line-split table and the look of these pages go on the "Final attending review" list (D-93).

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C9.1 Calculator kit ◆ (F12, F13) | S-090, S-423, S-205 | The order stays today's (scope, inputs, result) and the scope notice keeps its amber style until the owner answers GAS2-S9-17. Two-option answers as one row with the two-segment `Choice` and an unanswered state; the tray shows "2 of 4 answered" then the result, its height on Fold; `ScoreScale` in slate under the eleven score tools, never a partial score, words-first values stay words (the `tool-live` pins); `LimitBar` only for one agent with a cited maximum, words leading when over; tool source lines without "+N". Spec: `audit-or-crisis-tools` (tools); `cross-content-visuals` 5, 8 | Apfel: four answers and the result on one SE screen; tool unit tests untouched; D-14 formula open; a result never animates (test) |
| C9.2 Tools list and workspaces (F13) | S-109, S-431 | Pinned and recent tools first, within the bound of 11 fold controls; quieter group headers; the airway, pediatric and room-prep workspaces on the kit (`AssessRow` on `Choice`, `NumeralField`, a pinned result bar) with every visible string and output unchanged. The three airway catalog entries keep their ids and titles (content hash); all three open one screen. Distinct titles (S-197) are proposed to the owner as a content change. Spec: `audit-today-capture` (workspaces); `audit-or-crisis-tools` (tools list) | `/or/tools` fold ≤ 11; airway questions 45 chips → 15 rows; a script renders each route before and after and the visible strings are identical |
| C9.3 Crisis list (F14) | S-192, S-464, S-732, S-094 part | `EntryRow` gains a tile layout inside the pinned `crisisEntries.map` (two columns; tile ≥ 88 pt, 104 in glove mode; the protocol's existing short name on at most 2 lines, a longer name spans both columns; a distinct glyph each; from AX1 one column with the cue line visible). The subtitle "Call for help. Use the locally adopted emergency pathway." stays above the grid; the amber notice follows the list word for word (item 6 of §9). A local-contact row that dials only when the stored text parses as a phone number; "Add your local emergency number" when empty. No hotline number (it needs a source). Spec: `audit-or-crisis-tools` (crisis list); `research-anesthesia-apps` | SE default text: ≥ 6 whole tiles on the first screen; largest text: a protocol on the first screen; 13 of 13 within 2 taps; `crisis-large-text-check` exits 0; `crisis-chip` unchanged |
| C9.4 Crisis run mode ◆ (F14) | S-089 part, S-199, S-424, S-798 to S-800 | **Top of page, in order:** the title (never broken inside a word; at the largest sizes it takes the `cardTitle` size), the tag, the whole scope notice, then step 1. **Step:** the number in a 44-pt circle (rose fill, danger ink); the whole header row is the tick target, full width, ≥ 56 pt (64 in glove mode, circle 56), ≥ 12 pt between targets; the sentence "Action acknowledged (clinical reassessment still required)" stays visible, word for word, under each step's title (once per page instead is asked at the pause); a ticked step keeps full-contrast text and shows its time; the first unticked step has a slate position mark with no word. **Lines:** one action per line from a hand-checked table `content/crisisLines.ts` (indexes into the verbatim detail; a limit, a condition or a "then" stays on the line of the dose it belongs to; never a rule). Cautions stay in their block, in place. A jump row of the page's existing anchors. **Footer:** before an event "No event started" and no running time; the clock starts by the first tick or Start with today's confirm and double-tap guard; during an event the elapsed time at 28 pt tabular with the start time and the pinned caveat beside the digits, Copy, and a menu (End, New, Share summary); the clock is its own component. The dantrolene helper sits outside the tick target with all three gates. Spec: `audit-or-crisis-tools` (protocol page, footer); `research-clinical-human-factors`; `verify-or-crisis-tools` | Rendered at SE default: the tag and the whole scope notice above step 1, step 1's title in the top 50%, ≥ 2 step titles on the first screen (today 1); the acknowledgement sentence on screen with the first tick; lines joined equal the detail string, every number is in exactly one line and no line is only a limit, a maximum or a condition (test); End and New keep their confirm sentences and the Undo word for word (rendered test); smallest target ≥ 56 pt, 64 in glove mode (script); no line starts with a unit at any size; a gate script records screens to step 1 and to the first dose step per protocol, before and after; pins, hash and parity green. A: the attending's look |
| C9.5 Crisis event memory (F14) | S-089 | `tickedAt` per step (step ids and clock times only) joins the stored session; `or-crisis-steps.test.ts:83` changes by the table to "the session's keys are protocol, startedAt, checked, resumedAt, tickedAt and nothing else". **The dantrolene weight, formulation, confirm tick and result stay page memory and are never written (D-108):** after Back, lock or relaunch the helper is empty and all three gates must be passed again. End and New clear `tickedAt` in the same write; the summary offered after End is held in memory only. "Share summary" passes the same text Copy writes to the system share sheet as a message (React Native `Share.share`), never as a file; `expo-sharing` is not imported by a crisis route | Kill test keeps the times; a storage spy shows ids and times only; a file-system spy shows no file written by Copy or Share summary; after a relaunch no dose is drawn until the gates are passed (render test) |
| C9.6 Awake on crisis; v1 look | new | Keep-awake on a 2.0 protocol page within the limits of C5.4 (the v1 crisis routes are not held awake). Before any v1 restyle, a rendered-order pin: the visible text of the six v1 crisis screens and the v1 calculator, pediatric, airway and references screens in reading order at SE default and largest text. Then the Flowline 2 surface, controls and icon family through the legacy style layer; no string, order, input, output or numeral size rank changes; the two v1 crisis haptic calls stay (D-12) | The rendered-order pin identical before and after; parity test unchanged. With the lock on and an event running, after the lock's timeout with no touch on a protocol page the lock state is locked while the page stays open, and a tap on Log, Today's case or the ACGME tab shows the cover and asks for Face ID (test); keep-awake is released at the 6-hour limit and 10 minutes after the last touch when no event runs (spy). P: no dim on a protocol page |
| C9.7 Calculator digits | S-194 | Per the owner's answer to GAS2-S4-2 | Blocked until answered; default unchanged |

Rounds: R1 fixes and papercuts · R2 C9.1 → C9.2 (`ToolPanel.tsx`) · R3 C9.3 · R4 C9.4 → C9.5 (`[protocolId].tsx`) · R5 C9.6 ·
C9.7 joins R2 only if the owner has answered.

### C10: Settings, identity, export

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C10.1 Settings home ◆ (F15) | T-row citing S-057; S-570 part; S-715 | A grouped home: profile card, status rows with values (App lock, Backup age, Suggestions), groups that push sub-screens; switches for On/Off (Gas's own haptic setting honoured); tick lists for three or more; one footnote per setting; contrast gains "System" (follows iOS Increase Contrast) and OR-dim becomes a setting, with a live preview strip. A sub-screen that shows the profile, backup, data, attendings or account is a private route. Preferences opened from another tab returns there and keeps OR-dim. Recovery copy and `safetyNetModel` paths stay true. Spec: `audit-system-settings` (Preferences); `verify-system-settings` | Every setting reachable in ≤ 2 taps from the home (list in the row); pins changed only by the table; the stored contrast type migrates (test) |
| C10.2 Backup and data (F15) | S-466, S-504, S-501 | A backup card with the age as the hero, one "Back up now", a check that Appears and the `backupMade` haptic on success; "Restore from a file" previews counts before any write; plain labels. Erase without an account stays as recorded (GAS2-S8-3 default: no) unless the owner answers | 1,000 synthetic cases exported and restored twice with identical hashes (existing test); nothing exported while locked (S-499 test) |
| C10.3 Privacy, About, reminders (F15) | L-23, C-19 parts | Three privacy rows with the full text one tap away (the owner's wording; the compliance paragraph kept); About with `GasMark`, version (the build label stays visible, D-45), What's new, Sources and credits, the privacy policy link, feedback; a Reminders screen (switch, time row, "Open iOS Settings" when denied); notification actions "File now" and "Tonight", both opening the app | No claim without a ledger row; a denied permission shows the way to Settings |
| C10.4 Icon and mark | K-38 to K-40 | When the owner's art exists: redrawn as 2 to 4 flat vector layers in Icon Composer (this unit prepares the `.icon` file only; the `app.json` line lands in C11.0), licence recorded (D-10); `GasMark` aligned to it if the owner wishes | Icon in default, dark, clear and tinted in Icon Composer's preview; on the simulator after C11.0 |
| C10.5 Attending and handoff (F16) | K-20, S-570, K-44 part | The attending as a card (monogram, cases together from the local log, preference count), preferences grouped under the checklist's sections, a half-sheet from the case header behind the lock guard; "Hand off" on In room opens a one-screen outline filled from the case and cited content, nothing stored or sent. Spec: `audit-case-plan` (attending); `cross-features` 6 | A preference added in ≤ 2 taps from the case; a storage spy shows no write for the handoff card; de-identified output (test) |
| C10.6 Recap (F17) | K-29 | A month card in the weekly review and one share image per S10: one hero numeral, three counts, the tube as the only ornament; counts only, no date, site, attending or first; a category under 5 folds into "Other"; the exact image previewed before the share sheet; the streak allowance of `RECAP.md:19` superseded; if no image route works the card ships with a text share | A synthetic month with one rare case yields an image that does not name it (test) |
| C10.7 Exports and rating (F18) | S-766, S-105, S-101 | A typeset one-page review export and a credentialing export with a date range, as PDFs through the share sheet; the CSV gains the older app's columns and says why a logged case is not counted. The file is deleted when the sheet closes and at every launch; nothing is made while locked; no free-text note, no `enteredAt`, no ACGME case number; the preview is a private route; the first page says the file holds case dates and sites. The rating dialog per §4 | File-system test: no export file after the sheet closes or after a kill; the prompt never shows twice in a version (test) |

Rounds: R1 fixes and papercuts · R2 C10.1 alone (`about.tsx` parts) · R3 C10.2 → C10.3 · R4 C10.5, C10.6 · R5 C10.4, C10.7.
**Stop line** after the update and look.

### C11: system surfaces

First commit: threat-model rows for every surface and one written privacy model, with `docs/privacy-policy.html` and
the in-app privacy rows updated. **Counts and times only on every surface a locked phone can show: Lock Screen
widgets, the Live Activity in all its presentations, StandBy, a paired Watch, notifications. A case title only if
spike S7 showed the system redacts it on a locked phone, and then only by opt-in, only on Home Screen widgets, never
while the app lock setting is on, with an opt-in sentence that says where it shows; otherwise no title is built in
2.0. The snapshot sits in App Group defaults readable while locked (complete
protection would blank a Lock Screen widget) and holds counts, times and stage words, and titles only under that
opt-in. Deep links open a screen and change nothing. Never a drug, dose or prompt (D-05); no red (D-60).**

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C11.0 Native set B (lead, alone) | new | Install §4 Build B per S7, S8, S9 and S11; the widget target with names, families and `initialLayout`; `CFBundleDocumentTypes` with the launch step that empties Documents/Inbox; the share extension if S8 passed (both switched off in `content/native.ts` until C12.3); the `.icon` entry if C10.4's art is ready; usage strings; the runtime string bumped; prebuild; dev client. Threat rows for each first | Gate green on both engines; web export and transform numbers recorded before and after |
| C11.1 Snapshot and widgets (F19) | K-01, P-06 | Pure snapshot code with tests (what may be written, keyed to the lock setting, not the moment of locking); widgets: Next case (small, medium), Logbook (to finish, ready to file), Pace; Lock Screen circular, rectangular and inline; a timeline ends in a neutral "Open Gas" entry and drops past entries. A `+native-intent` allow-list over both URL schemes: only listed paths open; the only parameter read is an id that must exist; no URL can fill Capture, log, file, delete, submit or erase, or open `dev/*` in a release bundle. Spec: `native-widgets`, `native-verify-widgets` | Snapshot tests: no title without the opt-in, none with the lock on, no string field in the Live Activity type other than the stage word; allow-list test; the widget gallery in three Home Screen styles on the simulator. P: locked, unlocked, after a restart; with a title opted in, the locked Today view and StandBy show none |
| C11.2 Live Activity (F19) | K-03 | "Case in room": starts on In room (asked once, then a preference), a system-drawn timer from `roomStartedAt`, the stage word, "n of m"; no title; a tap opens the case behind the cover; ends when logged or after 8 hours; iOS 18+ unless S7 showed iOS 17 sound; `start()` after the stage animation, in try/catch | Simulator: Lock Screen and the Dynamic Island's compact, minimal and expanded forms, StandBy; ends on Log. P: a real Lock Screen and a paired Watch show counts only |
| C11.3 Shortcuts and Spotlight (F20) | B-29c part | App Shortcuts that only open Gas: Log a case, Paste a plan, Crisis (optional protocol), Open a library page. They take no free text and return no spoken or shown dose. Library and crisis pages indexed for Spotlight, never a case | A pending invocation holds an intent name and an entity id only (test); each opens its screen from a cold start; Crisis does not wait for Face ID. P: Spotlight finds a page with Gas closed |
| C11.4 Quick actions and haptic patterns (F20) | S-100 | In `gas-system`: four static quick actions (Start a case, Crisis, To finish, Search), never a case title; up to five Core Haptics patterns behind `feel()` (filed, checklist complete, hold armed, refused, backup), system patterns as fallback, off in `StaticScope` and when Haptics is off | Each action from a killed app on the simulator. P: the feel of each pattern |

Rounds: R1 fixes and papercuts · R2 C11.0 · R3 C11.1 · R4 C11.2, C11.3 · R5 C11.4.

### C12: capture inputs, then Build B

| Unit | Closes | What changes | Close test |
|---|---|---|---|
| C12.1 Scan Text and the board scanner (F21) | new (T-row citing build packet 021) | A one-time tip for iOS Scan Text in the Capture field. "Scan board" in the reserved input slot: the document camera, recognition on the device, lines of text to the same reader and de-identifier, the image never written, what was removed shown. A golden set of at least 30 synthetic board images (all-capital "LAST, FIRST", MRN-shaped numbers, dates of birth, rooms) with identifier lists, half held out; the scanner is switched on only when 0 identifiers survive on the blind half, scored once | Simulator: a bundled synthetic image → lines → cases, a file-system spy shows no image written; `/capture` still ≤ 9 controls. P: the camera path on a printed synthetic board |
| C12.2 Dictation (F21) | W-08a and F-11 (both retagged), W-08 | A new flag `ON_DEVICE_DICTATION`; `DICTATION_ENABLED` and the dictation AI feature stay false, and `tests/dictation-off.test.ts` changes only by the table (the D-82 assertions on the AI feature and the pre-chart routes stay). A mic in the reserved slot, on-device only (refuses rather than fall back to the network), no audio kept, text through the de-identifier. Build B carries the mic behind a tester-only switch on About this build (testflight profile only, off by default) for the sitting | Session: 30 synthetic transcripts (20 open, 10 held out) through the reader and de-identifier, scored once. P/O: the owner reads the 10 held-out notes aloud in airplane mode at the Build B sitting; `ON_DEVICE_DICTATION` turns on for everyone only in the commit that records both scores, and reaches phones in Build C |
| C12.3 Open in Gas and share-in (F21) | new (T-row citing build packet 021) | A `.txt` (only; 200 KB cap) opened from Mail or Files is read into memory, its copy under Documents/Inbox deleted at once, and every file there deleted at each launch; the text passes the de-identifier before anything is kept. Share-in only if S8 passed, text-only activation, the payload removed on first read and at every launch, on Erase and Delete account | File-system spy: Documents/Inbox empty after open, after Cancel, after a cancelled unlock and after a kill during Capture; no payload in App Group storage after the next launch (test) |
| C12.4 Security and privacy pass | new | An independent reviewer over every C11 and C12 surface: threat rows against the code, storage and network spies, the allow-list, the snapshot, the scanner, dictation, share-in, the update rule | Severity 3 and 4 fixed before Build B is offered |

Rounds: R1 fixes and papercuts · R2 C12.1 alone (Swift) · R3 C12.2 → C12.3 · R4 C12.4.

Then **Build B** (the owner's interactive EAS build registers the App Group and the widget target) and a sitting.

### C13 and C14: proof 2 (never cut)

| Unit | What | Close test |
|---|---|---|
| C13.1 Largest text and modes | Real Dynamic Type over every changed screen; OR-dim, glove, increased contrast; the iOS 27 glass slider at both ends with Reduce Transparency | An action above the fold on five screens on SE and Pro Max; the umbrella rows S-013, S-375, S-449, S-794 closed or placed |
| C13.2 Smoke flows | The Maestro flows plus long-press menu, widget deep link, quick action, scanner on the bundled image | All pass; command and output committed |
| C13.3 Kill, background, upgrade | Program U5.4 over every new field and store, the snapshot, the Inbox; the upgrade from Build B's own storage and from v1.0.0; a launch while locked | 0 duplicate submissions, 0 inconsistent cases |
| C13.4 Performance | Release build: cold start; `scroll-check`; tap to visible tick, Library keystroke to first result and Save to receipt measured by new Playwright probes at 4x throttle, baselines recorded first | Numbers with device and build. P: the launch readout on Build C |
| C13.5 Reviews | Stranger review of the whole diff since `9226b725`; the second security and privacy pass; the "Final attending review" list complete and numbered | Findings are rows |
| C14.1 Bug bash | Personas as before plus a "first week with widgets" tester and a largest-text crisis user; loop until two dry rounds | Severity 3 and 4 fixed |
| C14.2 Phone pack | Every P, O and A check from C1 to C13 in two ordered lists (owner alone; with a consenting resident) | Every step names its row |

Then **Build C** and the second sitting; residents invited.

### C15: launch prep

Program session 9 as written: U9.1 store screenshots from the redesigned demo scene; U9.2 listing, privacy label and
App Review notes updated for camera, microphone, widgets, shortcuts and updates; U9.3 the icon if not done in C10.4;
U9.4 the finish-line map and hand-over. The program's §8 release steps follow, unchanged.

## 8. Critical files

`expo/constants/theme.ts` · `expo/components/ui/*` (`Button`, `Txt`, `Row`, `Card`, `Segmented`, `Toast`, `Skeleton`,
`EmptyState`, `MotionStack`, `Screen`, `Symbol.ios.tsx`, `Icon`, `Appear.tsx` for the Accordion) ·
`expo/components/flow/*` (`CaseCard`, `TodoItem`, `ChecklistSection`, `SwipeRow`, `Rail`) ·
`expo/components/shell/NativeShellTabs.ios.tsx` · `expo/components/motion/` (new) · `expo/content/native.ts` (new),
`content/shell.ts`, `content/flags.ts` · `expo/metro.config.js`, `expo/eas.json`, `expo/app.json`,
`expo/app.config.ts`, `expo/package.json` (lead only) · `scripts/testflight.py`, `scripts/gate.sh` (new) ·
`expo/app/(tabs)/today/index.tsx`, `today/about.tsx` · `expo/features/capture/CaptureSheet.tsx` ·
`expo/features/case/*`, `content/caseWorkspace.ts` · `expo/app/(tabs)/log/*`, `expo/features/log/*`,
`content/acgme/caseModel.ts` · `expo/app/file/[id].tsx`, `expo/features/filing/*` · `expo/features/Discovery.tsx`,
`DrugDetail.tsx`, `doseRows.ts`, `BlockImages.tsx`, `ToolPanel.tsx`, `Anticoagulation.tsx`, `Labs.tsx` ·
`expo/app/(tabs)/or/crisis/*`, `content/crisisList.ts`, `content/crisisLines.ts` (new) · `expo/features/AppLock.tsx` ·
`expo/utils/hapticRules.ts`, `services/haptics.ts` · `expo/tests/helpers/source.ts` · `ops/design/FLOWLINE-2.md`
(new), `TOKENS.md`, `MOTION-HAPTICS.md`, `WIDGETS.md` · `ops/THREAT-MODEL.md` · `ops/guides/TESTFLIGHT-LOOP.md`.

**Reuse, do not rebuild:** `PressableScale`, `Appear`, `Rise`, `TurnChevron`, `RailFill`, `Assemble` (the legacy
engine's pieces) · `roles()` and `contrastRatio` · `NumberChip`, `EvidenceBadge`, `DeepDive` (adopt or retire) ·
`PlanArt` · `dayTitle` · `readCapture` and the de-identifier · `holdCapture` · `countsTowardProgress` · `paceLine`,
`plannedLine`, `rotationLine` · `doseRows()` and `splitUse()` · `drugPage().chip` · `blocksForSetup`, `caseForPage` ·
`GuardedSheet`, `GuardedModal`, `Private` · the existing case search (`services/search.ts:242`) · the Data place of
S-057 · the mock ACGME host and `npm run sim:metro` · `scripts/screenshots.js`, `surface-budget.js`, `flow-audit.js`,
`dynamic-type-check.js`, `kill-test.py`.

## 9. Decisions carried by this plan

**Approved by approving this plan** (C0a records each as "approved with the craft program" with the approval
sentence; strike any you do not want):
1. The module list of §4 by name, including `expo-store-review` (the pause default was no), and the two-build train.
2. Reanimated behind the engine switch with the go rule of §3.4; the six stub tests change by the table procedure.
3. Keep-awake on In room and crisis protocol pages, with the idle limits and the foreground idle lock of C5.4.
4. The Flowline 2 values of §3.2, including the light page colour shift and the dark values, judged in Build A.
5. The motion ceiling of §3.4 as a new decision; four new haptic events.
6. The crisis list's amber notice after the list at every text size, with the "Call for help" line kept above it.
   This is wider than choice (b) of GAS2-S4-4, whose recorded default is (c) leave it; striking this keeps (c). For
   the title: a crisis title may shrink to the `cardTitle` size at the largest text so no word breaks; striking
   that leaves S-199 blocked and C9.4 keeps today's title.
7. Crisis tick times (step ids and clock times, no typed value) kept for the event.
8. The v1 crisis, calculator, pediatric, airway and references screens restyled by style only behind a
   rendered-order pin; every visible string, order and output stays (D-12).
9. Preferences as a status home; the fold tests change by the table procedure.
10. The widget snapshot in App Group defaults readable while locked, holding counts, times and stage words only, and
    titles only under the opt-in with the app lock off.
11. Over-the-air updates under the rule of C0a step 3: only you publish; on the testflight channel a session's
    JavaScript may ship after its END gate; updates are switched off in the store profile; unsigned until the pause
    answer.
12. The C0a triage: severity 1 and 2 rows that no unit touches move to 2.1, listed for you; no severity 3 or 4 moves.
13. Rows D-59 placed outside 2.0 that the short list pulls in are retagged by id.
14. The supervised live filing moves from after the 2.0 build is complete (D-73) to after C7, on Build A with that
    session's update; striking this keeps D-73 and the filing happens at Build C.

**Asked at the Build A pause** (each written into `ops/OWNER-REVIEW.md` with its default):
- Rounded numerals on dose lines (default: no).
- A soft haptic on each checklist tick outside crisis pages (default: none).
- The Crisis chip on Today and OR as a filled row (default: today's look; a test pins it). Crisis on a native sheet:
  filled as now, or the bar's rose capsule (default: filled as now).
- The crisis acknowledgement sentence under every step, or once above step 1 and beside the clock (default: every
  step). Cautions beside their steps and a worded "Next" marker, after an attending's look (default: neither).
- Calculator scope text after the inputs (GAS2-S9-17; default: unchanged). Calculator digits (GAS2-S4-2), titles at
  large sizes (GAS2-U16-1), the attending row's place (GAS2-S7-6) and AI consent words (GAS2-S8-1): each keeps the
  default written in `ops/OWNER-REVIEW.md`. Erase without an account (GAS2-S8-3; default: no). Distinct titles for the three airway tools (S-197; a content change).
- Plan with cases: day sections lead and the hero shows only when empty (default: the hero stays).
- One credit line per image gallery and thumbnails in lists (D-40; default: per image, no thumbnail).
- Widget titles, only if spike S7 passed: counts only, or opt-in titles on Home Screen widgets (default: counts only).
- The Log tab badge: slate or teal if the native tabs take a colour; if not, keep the system red as an open row
  citing D-60 (default), or drop the badge and show the count in the tab's content.
- Whether the tab bar may minimise on Library and Log (default: never).
- Update code signing (needs a paid Expo plan; default: unsigned on the testflight channel only).

**Standing answers that do not change:** D-05, D-07, D-10, D-12, D-13, D-14, D-31, D-39, D-40, D-45, D-51, D-58,
D-60, D-61, D-72, D-73 (amended by item 14), D-74, D-75, D-76, D-77, D-79, D-80, D-86, D-88, D-93, D-103, D-108, D-109, D-121.

## 10. Verification

- **Per unit:** its close test, measured before and after by the scout's count rule, in the ledger row, with its S, P,
  O or A mark.
- **Per round:** `scripts/gate.sh` (13 steps; both engines from C3; `content:format` from C8), the round's whole-diff
  read, then the native check with the second critic.
- **Per session:** END checks, the native matrix against the C0b baseline, a stranger review, a completeness critic,
  the papercut list.
- **End to end on the simulator** (`npm run sim:metro`, mock ACGME only, "ACGME host: mock" read before any Submit):
  paste a synthetic note on Today → tokens appear → the case assembles → tick a section to Complete → In room (clock,
  awake spy) → Case done → receipt with movers → File → rail → seal; then Progress, a drug by exact name from search,
  the MH page at the largest text, Settings → Back up now.
- **The program is done when** (measured): every row of the §1 table meets its target or its miss is recorded; one
  filled primary per screen; no budget raised; axe 0; contrast 0 under 4.5:1 in four schemes; crisis pins (source
  and rendered), content hash and parity green; de-identification 0 missed; smoke flows pass; kill tests show 0
  duplicates; the upgrade loses nothing; both sittings have no open severity 3 or 4; every open 2.0 row has a place
  in the finish-line map.

## 11. Risks

| Risk | Mitigation |
|---|---|
| Reanimated costs start-up time or memory on a phone | One binary, two bundles, the readout, the go rule; `legacy` is a complete product |
| A native surface shows private text above the lock cover | Design rule 11; the extended `app-lock` test; an app-switcher check per sheet and menu; previews on public pages only; the filing pane is a view |
| Keep-awake defeats the app lock | Idle limits; the foreground idle lock; spy tests; a phone check |
| Raw note text at rest (share-in, opened files, exports) | Spike S8's pass rule; Inbox and export files deleted at once and at launch; file-system spies; C12.4 before Build B |
| A crisis change alters meaning or hides a sentence | "Speed and layout" only; rendered pins; the hand-checked line table; cautions and order untouched; the clinical reviewer; the attending's look |
| Alpha or experimental pieces (`Stack.Toolbar` composition, zoom, `expo-app-intents`, inline modules, share-in) | Each behind a spike and a switch with today's behaviour as the fallback; exact pins |
| An update reaches a binary without a module | Hand-set runtime string and its test; optional-module guards; only the owner publishes; no new surface over the air |
| Design work drifts clinical content | The contract of §3.5; parse-table tests; UI units cannot touch the content hash |
| The web gate cannot see native twins | Source tests over both twins; the mandatory native check; Maestro; the motion check without reduced motion; the iOS 18 device |
| 39 tests read one file; hundreds match JSX text | The split in C1.1; the table procedure; safety pins never rewritten |
| Scope: about 80 units over 19 sessions | Priority order; two stop lines; a cap of 8 counting fixes and papercuts; anything unbuilt at a stop line goes to 2.1 with its row |
| Open rows keep growing (89 → 286) | The C0a triage; K1 and K2 with caps; new findings below severity 3 go to 2.1 unless a unit touches the screen |
| EAS credentials for the extension | The owner runs Build B interactively; S7 rehearses the target |
| 16 GB RAM | Three builders at most; no Xcode build during a round; audits one at a time |

## 12. The owner's list

- **Before C0a:** nothing. **After C0a:** Build 0 from `main` and the ten-minute look (export a full backup first).
  Install Maestro if absent. Send the ASRA and MHAUS letters (S-362). Choose the icon art (D-64). Redeploy
  `case-build` to gas-dev when convenient (`_shared/deidentify.ts` changed).
- **C0b:** stay for the first prebuild; install one iOS 18 simulator runtime.
- **After C3:** Build A; the 15-minute look; the engine measurement (ten launches, publish the `reanimated` update, ten
  more); the pause list of §9.
- **After each of C4 to C10:** publish the prepared update and look at the three named screens. After C7: a resident's
  supervised live filing. During C9: an attending's look at the crisis pages.
- **After C12:** Build B, run interactively; a sitting on an iPhone 14 Pro or later (widgets locked and unlocked, the
  Live Activity, the Action Button, Spotlight, the scanner on a printed synthetic board, the ten dictated notes in
  airplane mode).
- **After C14:** Build C, second sitting, invite residents. Then C15, the final test build if the app changed, and
  the release steps.

## 13. Run it

**Hand-off by this planning session, as its first action after approval** (as the program's own hand-off did; the
five research files sit in a temporary folder until then): copy this plan to
`ops/prompts/CRAFT-PROGRAM.md` and the 33 reports to `ops/audits/2026-12-24-craft-review/`, uncommitted, under the
names below. Nothing else is changed; C0a step 1 commits them.

| Source | Copied as |
|---|---|
| `~/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-<id>.md`: | |
| `a4e59750d9de8c5f8` · `a16fd7d7c575ccb1a` | `audit-today-capture.md` · `verify-today-capture.md` |
| `a60e19d6a76db974c` · `a2489d0b9f44843cb` | `audit-case-plan.md` · `verify-case-plan.md` |
| `a8fa333f5f9e4c792` · `a562d847afea58f48` | `audit-log-filing.md` · `verify-log-filing.md` |
| `a28b493b17ff6320a` · `a66ae1677e4180f2c` | `audit-or-crisis-tools.md` · `verify-or-crisis-tools.md` |
| `a44491aa4f5a0531b` · `aee4102904921a9b6` | `audit-library.md` · `verify-library.md` |
| `abf1ef0c078ab4c2d` · `a02118660910e7fc0` | `audit-system-settings.md` · `verify-system-settings.md` |
| `ab4f3c52461b37bb3` · `aa2b0693860ab8339` · `a3e5c6436ff7f59c8` | `cross-design-system.md` · `cross-motion.md` · `cross-native-capabilities.md` |
| `ab15e38bf97131f0e` · `a79b7d4ee5d8bc04b` · `a99336d3099034ed7` | `cross-program-state.md` · `cross-features.md` · `cross-content-visuals.md` |
| `af86a7254958f3487` · `a41fe3253508fec9b` | `research-anesthesia-apps.md` · `research-rn-expo.md` |
| `ae826a1a982762c79` · `a3e5b67d7dfa3e592` | `native-motion.md` · `native-verify-motion.md` |
| `a188452459598c7cf` · `afc198c8f733e72d0` | `native-materials.md` · `native-verify-materials.md` |
| `a05ec12f2637c0210` · `af0d67fee1a700457` | `native-widgets.md` · `native-verify-widgets.md` |
| `aee9551d4c725ab36` · `afbd62a703c91729d` | `native-system.md` · `native-verify-system.md` |
| `/private/tmp/claude-501/s/886859442005/scratchpad/reports/research-{apple-platform-design,award-level-craft,clinical-human-factors,logging-progress-ux,visual-craft-dataviz}.md` | same names |

**Session C0a.** New session in `/Users/viren/Developer/Gas-TestFlight`, model Opus 5.6, then paste:

```text
ultracode

Gas 2.0, on this Mac. I approved the craft program in ops/prompts/CRAFT-PROGRAM.md, including the fourteen items
under "Approved by approving this plan" in its section 9 and the eight answers in its section 1. Record this
sentence as my words in ops/DECISIONS.md with today's date.

Read AGENTS.md, ops/BATON.md, ops/prompts/ULTRACODE-PROGRAM.md sections 4 and 5, and the craft program whole. The
working tree holds, uncommitted and expected: the craft program, 33 reports under ops/audits/2026-12-24-craft-review/
and three changed files under expo/ (app.json, package.json, package-lock.json). If any of the 33 reports is
missing, stop and tell me. Do not read ops/LEDGER.md or ops/HANDOFF.md whole. Run session C0a only: its seven steps,
in order, ledger table before any other change. Run no spike and change no screen. End with AGENTS.md "End of every
session" and the program's section 4.8, on main and clean, and tell me the triage (every severity 3 and 4 row's
place and the 2.1 list), the build advice for Build 0 and the next session.
```

**Every later session** (C0b, K1, C1 to C15, K2). New session each time:

```text
ultracode

Continue Gas 2.0 from ops/prompts/CRAFT-PROGRAM.md. Read AGENTS.md, ops/BATON.md, ULTRACODE-PROGRAM.md sections 4
and 5, the craft program's sections 1 to 5, 8 and 9, and the section for the session BATON names. Do not read ops/LEDGER.md or
ops/HANDOFF.md whole. Run the one session BATON names; if it is part-done, finish only that session from the round
it names, then stop. If BATON says the program is paused for me and names no session to run first, this message is
my go; my answers and notes follow this line, and anything I do not mention takes its written default. If BATON
names K2, run K2 only: my answers are not due until C4. Turn each note into a row before building.
```

## 14. Assumptions (correct any that are wrong)

- The last TestFlight binary (11 Dec) predates `expo-symbols` and the dark splash, so Build 0 is the first build of
  the native shell on a phone. That an EAS build links Reanimated, Worklets, glass and keep-awake is expected from
  the local `Podfile.lock` (17 Dec), not verified; C0b reads a build log.
- Version numbers and library states were read on 24 Dec 2026 from the registry, installed code and current docs by
  agents and one checker each; upstream issues were read by title only. C0b re-reads them before any install.
- Fold numbers come from the last gate's budget log; each unit's scout re-measures and its baseline is recorded.
- No competitor screenshot was viewed; competitor claims rest on listings, vendor pages and two papers.
- Human-factors evidence for cognitive aids is almost all simulation; nothing here claims a patient outcome.
- The native screenshots used for the audits are from 22 Dec; C0b's baseline replaces them before any pixel is
  specified.
- The owner runs every TestFlight build and publishes every update; sessions prepare and advise. A simulator result
  is never recorded as a phone check.
- Session sizes are estimates against the repository's own yardstick; a session that runs short stops at a round
  boundary and BATON carries the rest.
