# Audit: system, states and settings (Gas 2.0, HEAD of 24 Dec 2026)

Area: Preferences and About, account, app lock and its cover, safety net and recovery, loading / empty / error /
offline states, toasts, sheets and their gestures, keyboard, +not-found, AI consent, Feedback, notifications, the
kit gallery, dark / OR-dim / increased contrast, app icon and splash, and the widget, Siri and recap notes.
Read-only. Nothing in the repository was changed.

Where this file is: plan mode allowed one writable file, so the report is here and not under
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/` as the task asked. One `mkdir -p` of that scratch
folder ran before the plan-mode notice arrived; nothing was written into it.

Paths: `expo/...` is under `/Users/viren/Developer/Gas-TestFlight/`. `WEB/` is
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/`. `NAT/` is
`/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/`.

---

## 0. One-screen summary

- The engineering under this area is the strongest in the app: a lock that keeps crisis two taps away, a safety net
  that proves its ways out, storage recovery per case, a restore that checks every part before it writes. None of
  that is in question.
- The design of this area is the weakest in the app. It is where Flowline was not applied. Preferences is six boxed
  folds titled with sentences and a "+" glyph; inside them, settings are chip pairs and paragraphs; Data is a column
  of about ten full-width buttons followed by up to about 58 more in Recovery.
- The first and last things a resident sees are off-system: an icon in neon blue with a glow (the app is teal and
  flat), a splash that shows that icon as an opaque dark tile on white, and a lock that shows a blank page under the
  Face ID prompt.
- States are safe but plain: eight screens still load as a line of text, empty states share one grey icon box,
  toasts fade in and vanish, the crash fallback is an undesigned column.
- The drawn sheet (log sheet, Quick Log, case tools) is the main "web-like" tell left in the product: its dim
  backdrop slides up with it, it has no grabber and cannot be dragged, and it resizes with a text button.
- Biggest wins, in order: a native grouped Preferences with switch rows and sub-screens; launch, icon and lock cover
  as one brand system; one sheet primitive with detents; a state kit (skeleton, empty, error) shown in /catalogue;
  a Backup card that makes the trust work visible.

## 1. What was looked at

Screenshots opened first-hand (28):
- Preferences folded: `WEB/today-about__se__light.png`, `WEB/today-about__promax__dark.png`.
- Account: `WEB/account__se__light.png`, `WEB/account__promax__dark.png`,
  `NAT/s5/end2-041809f3/w-contrast-inc/increased-dark-_account.png`.
- Kit gallery: `WEB/catalogue__se__light.png`, `WEB/catalogue__promax__dark.png`.
- Lock: `NAT/s5/lock1.png`, `NAT/s5/lock3.png`, `NAT/s6/shots/native/s7/prefs.png`,
  `NAT/s6/shots/native/s7/progress.png`, `NAT/s6/shots/native/s7/sheet1.png`.
- Sheets: `NAT/s4/native/logsheet.png`, `NAT/s5/native/end/pro_light_default_capture.png`,
  `NAT/s5/native/end/se_dark_largest_capture.png`.
- Not found (native): `NAT/s10/shots/sheet-t.png`.
- Headers, tab bar, largest text, dark, OR-dim: `NAT/s10/shots/sheet-u.png`, `NAT/s10/shots/sheet-b1.png`,
  `NAT/s6/shots/native/s7/sheet4.png`, `NAT/s6/shots/native/s7/y3.png`, `NAT/s6/shots/native/s7/u1.png`,
  `NAT/s6/shots/native/s7/w1.png`, `NAT/s5/native/end/se_light_largest_today.png`,
  `NAT/s5/native/end/pro_dark_default_plan.png`, `NAT/s4/contrast-u4-2/ordim-light-_or.png`,
  `NAT/s6/shots/native/held-notfound-se.png`, `NAT/s6/shots/native/held-notfound-se-ax5-dark.png`.
- Empty state and data display: `WEB/my-checklists__se__dark.png`, `WEB/attending__promax__light.png`,
  `WEB/weekly-review__se__dark.png`.
- Icon and splash art: `expo/assets/images/icon.png`, `expo/assets/images/splash-icon.png`.
- First run (older pack): `ops/review-pack/screens/first-launch__se__light.png`.

Not seen in any screenshot, so judged from code only (each is marked "not verified visually" below): every opened
Preferences fold, the signed-in and code-entry Account states, the lock cover with its card drawn, the safety-net
fallback, the Recovery list, the AI consent cards in their askable state, the reminder notification, the keyboard
accessory bar, glove mode on these screens. The first capture pass of the next session should photograph these on
the simulator (see section 6, step 0).

## 2. Scores (1 to 5; 3 or below is a must-fix by the program's own rubric)

| Line | Score | One-line reason |
|---|---|---|
| Hierarchy | 2 | No focal element in Preferences or Data; six equal boxes, then equal buttons |
| Typography | 3 | Roles are on scale, but fold titles are bold sentences and notes are 13 pt paragraphs of 100+ words |
| Colour | 3 | Teal / purple / red discipline holds inside the app; icon and splash are a different palette |
| Native feel | 2 | Chip pairs for On/Off, "+" folds, drawn sheets with a sliding scrim, Lucide glyphs in the iOS bar |
| Motion | 2 | One 160 ms fade is the whole vocabulary here; no exits, no sheet physics, no unlock transition |
| States | 3 | Every state exists and is safe; few are designed (8 text-only loads, 1 empty-state look, plain crash screen) |
| Craft | 3 | Careful at the largest text and under the lock; rule 2 and the glyph anti-pattern broken in the kit's own Accordion |
| Delight | 1 | No moment in this area rewards the resident; backup, unlock, first launch and About are all flat |

## 3. Flows walked

| Flow | Steps | Taps | Reading load and dead time |
|---|---|---|---|
| Change appearance from Plan, Log, OR or Library | gear, "Appearance: theme, contrast, glove mode, haptics", chip | 3 | 45 words of fold titles to scan first (`about.tsx:279,433,507,543,752,758`); no preview |
| Same from Today | scroll to the foot of Today, "Preferences, backups & about", fold, chip | 3 plus a full scroll | Today has no gear (`content/routes.ts:48-50`, `app/(tabs)/today/index.tsx:725-730`) |
| Turn on the app lock | gear, Privacy fold, "On" chip | 3 | Lock is under a fold named "Privacy & suggestions" beside 240 words of policy text (`about.tsx:513-541`) |
| Turn on the end-of-shift reminder | gear, "You" fold, scroll past role, dates, use, view, site, attending, ask-preferences, a button, five local-notes controls, then "On", then the iOS prompt, then a time chip | 4 to 5 plus a long scroll | The reminder is the last item of the longest fold (`about.tsx:420`) |
| Back up Gas | gear, Data fold, "Back up Gas", share sheet, destination | 4 to 5 | "Making the file…" is the only feedback; success is silent unless something was left out (`about.tsx:548-556`) |
| Restore a backup | gear, Data, "Restore a Gas backup" fold, "Choose a backup file", pick | 5 | The result is one run-on sentence at the foot of the page (`about.tsx:271,795-799`) |
| Unlock | open Gas | 0 | Cover card draws, Face ID prompt takes over, page goes blank, content appears with no transition (`AppLock.tsx:286-308`, `NAT/s5/lock1.png`) |
| Crisis while locked | "Crisis protocols", protocol | 2 | Good; keep |
| Sign in | email, "Email me a code", code, "Sign in" | 2 plus typing | Default keyboard for email, no code autofill (`account.tsx:184,206-211`; `Field.tsx:31`) |
| Recover from a crash | "Try again" | 1 | Good; the screen itself is plain |
| Send feedback (tester build) | bubble icon, "Open the feedback form" | 2 | Leaves Gas for a web form that needs a GitHub account (`content/feedback.ts:92-101`) |

## 4. Per-screen audit

Each proposal ends with impact (1 to 5 for the resident), effort (S, M, L) and any decision it needs.

### 4.1 Preferences: the index (`expo/app/(tabs)/today/about.tsx`)

Works: one screen for everything; Back returns to the tab that opened it (`about.tsx:81-89`); feedback deep-links to
its fold; nothing personal draws while locked (`Private`, `about.tsx:295,339,376,545`).

Does not work:
- The index is six boxes with a border and a fill (`Appear.tsx:244-248`), which rule 2 forbids ("a border or a fill,
  never both"), each titled "+ Title: list, of, contents" with a text "+" / "−" (`Appear.tsx:205-209`), which is on
  the program's anti-pattern list ("glyph controls"). On an SE the first title wraps to three lines
  (`WEB/today-about__se__light.png`).
- No icons, no current values, no hierarchy. A resident cannot see whether the lock is on or when the last backup
  was without opening a fold.
- The page title is "Preferences & data", Today's button says "Preferences, backups & about", the gear says
  "Preferences". Three names for one place.
- While preferences load the screen is titled "Loading preferences" with the line "Checking local storage…"
  (`about.tsx:810-813`): text-only loading and a title that changes under the reader.
- Opening a fold is a 160 ms opacity fade of the body (`Appear.tsx:231`); the content below jumps down. There is no
  height animation and no chevron turn, although `metrics.motion.expandMs: 200` exists for it (`theme.ts:110`).

Proposal P1, a native grouped settings home. Impact 4, effort L. Needs: the owner's word that S-057's "collapsible
groups" may become pushed sub-screens (S-057 was owner feedback, run 137).
- Layout: title "Settings" (one name everywhere). Under it, in order:
  1. Profile card (one surface, no border): role and year as the title ("Resident · CA-2", body semibold), main site
     and residency dates as one footnote line, chevron. Opens "You".
  2. Status group, a `RowGroup` of three rows with leading icons in slate and trailing values:
     "App lock · On, 5 min", "Backup · 3 days ago", "Suggestions · Off". Each row pushes its sub-screen. The Backup
     value turns to the caution role (amber ink with the caution glyph, never colour alone) when
     `lastBackupLine` is a month old.
  3. Group "App": Appearance, Reminders, In the room (glove mode, OR-dim, slider input, haptics).
  4. Group "Your data": Backup and restore, Export, Advanced recovery.
  5. Group "Gas": Send feedback, What's new, About.
- Component: the existing `Row` already has `icon`, `value`, `chevron`, `detail` (`Row.tsx:34-76`); no new kit
  piece is needed for the home. Row height 48 pt (64 in glove mode), title in body 17, value in subhead 15 muted.
- Sub-screens are ordinary stack screens under `today/about/` so the native header, Back and swipe-back come free.
  `prefsBackTarget` keeps working for the home.
- Type: screen title in title1; group headers in footnote 13 semibold muted, sentence case (as "Tomorrow" and "Get
  ready" on Plan, `NAT/s5/native/end/pro_dark_default_plan.png`).
- Motion: native push. Row press is `PressableScale` opacity 1 to 0.75 over 90 ms (`PressableScale.tsx:17-24`).
- Loading: draw the home's skeleton (card bar 64 pt, three 48 pt row bars) under the final title; never retitle.
- Largest text: rows stack value under title from the accessibility sizes, as `Row` already does.
- If the owner keeps folds: use the kit's own quiet `disclosure` variant (`Appear.tsx:210-233`: no box, chevron) with
  a one-word title, a muted summary line, a 200 ms height-and-fade open and a 200 ms chevron turn.

### 4.2 Preferences: "You" (`about.tsx:279-432`)

Works: role moves checklist depth with it; site and attending save on blur under the identifier rules and say why a
name was refused directly under the field.

Does not work:
- 9 unrelated things in one fold: role, residency dates, use mode, default view, site, attending, ask-preferences,
  a link to the case log, local institution notes (a heading, a paragraph, a "Load saved local notes into editor"
  button, three fields, a Save button), the reminder, the account link.
- "How you use Gas" is four chips whose labels are sentences (`ops/review-pack/screens/first-launch__se__light.png`
  shows the same component: bold centred sentences in boxes).
- "Load saved local notes into editor" exposes an implementation detail: the fields could simply show what is saved.
- "Open case log (all roles)" is navigation, not a setting.

Proposal P2. Impact 3, effort M.
- "You" sub-screen with three groups: Training (Role as a value row that opens a tick list, the kit's
  `Choice list` at `Choice.tsx:98-124`; Residency dates as a value row "Jul 2025 to Jun 2028"), Defaults (Main site,
  Usual attending as inline-edit rows; "Ask what the attending prefers" as a switch row), How Gas opens (Use mode as
  a tick list where each row has a title and a one-line detail; Default view as a two-segment `Segmented`).
- Local institution notes become their own row "Room notes" that opens an editor with the saved text already in it
  and one "Save" in the bar; drop the Load button.
- Remove the case-log link.

### 4.3 Preferences: Appearance (`about.tsx:433-505`)

Works: theme, contrast and glove mode apply at once; the haptics line explains the iOS switch.

Does not work:
- Every binary setting is a pair of chips "On | Off" (10 `Choice` uses in this file). iOS uses a switch in a list
  row, and Gas already does so on the log sheet ("Emergency", `NAT/s4/native/logsheet.png`,
  `LogConfirmCard.tsx:255`). Apple: "Use the switch toggle style only in a list row"
  (https://developer.apple.com/design/human-interface-guidelines/toggles).
- 113 words of 13 pt notes follow the controls (`about.tsx:481-504`), one paragraph covering haptics, glove mode and
  slider input together.
- Two things here are not appearance: "Slider input" and "Offer these values in other tools". The second has its
  full rule 60 lines away in the Privacy fold (`about.tsx:531-541`).
- OR-dim is missing. It is set only from the OR tab's room control (`app/(tabs)/or/index.tsx:437`), which is the
  right place to change it in the room, but a resident looking for it in Appearance will not find it.
- Increased contrast is a manual choice only (`components/ui/theme.tsx:18-36`). It does not follow iOS Settings →
  Accessibility → Increase Contrast, though React Native 0.88 exposes it
  (`AccessibilityInfo.isDarkerSystemColorsEnabled`, present in
  `expo/node_modules/react-native/types_generated/.../AccessibilityInfo.d.ts`).
- No preview: the resident changes the theme and judges it from a settings page.

Proposal P3. Impact 3, effort M.
- Appearance sub-screen: a preview strip at the top, 132 pt tall, drawing three real kit pieces in the chosen
  palette (a dose line in numeral role, a Row, the Crisis chip), then Theme as a three-segment control (System,
  Light, Dark), Contrast as a tick list (System, Standard, Increased; "System" follows
  `isDarkerSystemColorsEnabled`), OR-dim as a tick list (Follows dark, On, Off) with the detail "Used on the OR tab".
- Motion: the preview cross-fades between palettes over 160 ms; instant with Reduce Motion.
- "In the room" sub-screen: Glove mode (switch), Slider input (two-segment), Haptics (switch), each with one
  footnote of at most 20 words under its own row. The native `Switch` plays the system haptic itself, so no call to
  `feel` is added (Apple: standard switches "play Apple-designed system haptics by default",
  https://developer.apple.com/design/human-interface-guidelines/playing-haptics).
- "Offer these values in other tools" moves to Privacy with its rule under it.

### 4.4 Preferences: Privacy and suggestions (`about.tsx:506-542`, `features/AppLock.tsx:286-341`, `features/AiConsent.tsx`)

Works: weakening the lock asks for Face ID first (`AppLock.tsx:76-87`); consent is per feature, off by default, and
can be withdrawn; when nothing can send, the screen says so plainly.

Does not work:
- The lock, the consent cards and 240 words of privacy prose share one fold. The prose includes "stored locally
  with AsyncStorage, which is not encrypted storage" and "Native SDK, backup and network behavior require
  release-specific verification; this build does not promise zero transmission or PHI compliance"
  (`about.tsx:513-520`). That is developer language on a resident's screen. `ops/design/MICROCOPY.md` records that
  this first paragraph was left on purpose as a compliance line, so a rewrite needs the owner (see P4).
- "App lock (Face ID or passcode)" is an "on | off" chip pair with lower-case options (`AppLock.tsx:307-312`; no
  `display={sentence}`), unlike every other choice on the page.
- A refused lock change is said in muted 13 pt text (`AppLock.tsx:335-339`), the quietest style, for a security
  message.
- A consent card is a slate `Card` holding a title "Feature: not allowed" and three "Label: text" lines
  (`AiConsent.tsx:44-50`), then a full-width button. It is a card of text, not a designed consent.

Proposal P4, a Privacy sub-screen. Impact 3, effort M. Needs: the owner's wording check on the privacy paragraphs
(row L-23 covers policy wording).
- Group "App lock": switch row "Require Face ID" (the title reads Face ID, Touch ID or Passcode from
  `LocalAuthentication.supportedAuthenticationTypesAsync`); when on, a value row "Lock after · 5 minutes" opening a
  tick list. Footnote: "Crisis protocols, calculators and the library stay open." A refused change draws an error
  `Notice` with `appear` and plays the existing `saveFailed` haptic.
- Group "Suggestions": one row per feature with the purple "Suggested" tag as its leading mark (this is the one
  place in Settings where purple is correct under D-60), value "Off" or "Allowed", chevron. The row pushes a consent
  screen: title, three labelled blocks (What is sent, Where it goes, What is kept) each with a slate icon, then one
  teal "Allow" pinned in the footer, or "Stop sending" as a plain destructive text button when allowed.
  No vendor name appears on the row; the consent screen is where D-51 allows the disclosure.
- Group "What leaves this phone": three short rows with a tick or a dash, not paragraphs: "Your cases: never",
  "Your email: only if you sign in", "A plan you ask suggestions for: after identifiers are removed". A last row,
  "How Gas keeps your data", opens an `InfoSheet` with the full text (today's three paragraphs, edited). The privacy
  policy link sits here too (see P6).

### 4.5 Preferences: Data (`about.tsx:543-750`, `features/Recovery.tsx`)

Works: one file holds everything; exports say what they left out under their own button; restore adds only what is
missing and reports per kind; recovery keeps three previous copies.

Does not work:
- No hierarchy. In order: a teal "Back up Gas", three lines of text, a heading, an amber notice, a paragraph, two
  export buttons, a fold, an export button, a fold, a fold, a fold. The one thing most residents need (back up, and
  know it worked) looks like the ten things almost none need.
- Vocabulary: "Export case backup (JSON)", "Export plans and checklists (JSON)", "Validate and merge case backup",
  "Export raw recovery data", "Recover or reset a local store", "Confirm recovery action".
- "Recover or reset a local store" draws "Restore previous X" and "Reset X" for each of 29 named stores
  (`services/data.ts` `allStores`; `Recovery.tsx:153-183`): up to about 58 full-width buttons, including "open
  sections by page type" and "recent searches".
- Backup success is silent. `backUpGas` returns and the only change is the "Last backup" line.
- The restore result is one sentence built by joining strings ("Cases: added 3, already here 209. Checklists: …",
  `about.tsx:227-271`) and drawn at the very foot of the page (`about.tsx:795-799`), far from the button.
- A resident cannot see what a file holds before it is written to the phone.

Proposal P5, Backup and restore as a designed surface. Impact 4, effort M. Unit U6.6 (Backup) is in the program;
this is its design.
- Backup card (the focal element, one surface): leading icon, the age as the hero in the numeral role ("3" with
  "days ago" in the lighter unit weight, rule 3), a footnote "Tue 21 Dec · 212 cases", and the screen's one filled
  teal button "Back up now". Never-backed-up state: "No backup yet" and the same button.
- On success: the card's hairline rail fills left to right over 240 ms (`fillMs`), the age becomes "Today", the
  `caseSaved`-class success haptic plays (a backup is "your record is safe", in keeping with the haptic table's
  meaning; this adds one event, `backupMade`, to `utils/hapticRules.ts`). Reduce Motion: the state swaps.
- Under it, one footnote: "A backup stays where you save it. Keep it off this phone."
- "Restore from a file" row. After a file is picked, show a preview sheet before anything is written: a `RowGroup`
  of counts in numeral role ("Cases 212 · 3 new", "Checklists 4 · 0 new"), a caution line when cases will need a
  check on ACGME, then "Add 3 cases" as the one primary and Cancel. `readBackupFile` already parses and checks every
  part before the first write (`about.tsx:203-216`), so the preview is a dry run of logic that exists.
- After restore: the same sheet turns into a receipt with the same rows and a Done; no run-on sentence.
- "Export for a spreadsheet (CSV)" as one secondary row.
- "Advanced" row pushing a screen that holds everything else: partial JSON exports, paste-to-restore, raw export,
  and recovery. In recovery, show only stores that have a read error first; put the rest behind "All stored data"
  as a `RowGroup` where each row pushes a detail with "Restore previous" and "Reset" (destructive, with the existing
  confirm). No store name changes; only where they are drawn.

### 4.6 Preferences: Feedback and About (`about.tsx:751-789`, `features/Feedback.tsx`)

Does not work:
- Feedback's primary opens a GitHub issue form (`content/feedback.ts:92-101`). That suits testers. A resident on
  the public build without a GitHub account has only "Share a feedback note".
- The header feedback and gear icons are Lucide (`MessageSquare`, `Settings` at `components/ui/index.tsx:387,410`)
  inside a native iOS 26 glass bar (`NAT/s10/shots/sheet-t.png`), while the tab bar uses SF Symbols. Stroke weight
  and optical size differ from every system bar item.
- About is five lines of body text: "Gas Anesthesia • {contentVersion}", the build label, the ACGME host label, a
  disclaimer, the judgment reminder, then a nested fold for image credits. No mark, no link to the privacy policy
  (no in-app link exists: `rg "privacy-policy" expo/app expo/features` finds none), no "what's new", no count of
  what the resident is holding (664 references), no acknowledgement of sources.

Proposal P6, About as the one brand page. Impact 3, effort M.
- Header block, centred: the Gas mark at 72 pt (vector, section 4.8), "Gas" in title1, "Anesthesia Companion" in
  subhead muted, version as "2.0 (41)" in footnote with tabular figures. Long-press the version to copy the build
  label (commit, profile) for a bug report; the host label moves into that copied text and off the screen.
- Rows: What's new (opens an `InfoSheet` with the release's five lines), Sources and credits (the 664 references'
  source registry count and the image credits list), Privacy policy (opens the hosted page), Send feedback, and on a
  build where the owner allows it, Rate Gas (needs `expo-store-review`; needs owner decision: D-97).
- Footer, footnote muted: the two disclaimer sentences as they are today (`about.tsx:770-774`). They are not
  clinical content, but they say what Gas is not, so the words stay.
- Feedback: on a production profile make "Share a feedback note" the primary and the form the secondary
  (`feedbackInHeader` already tells the profiles apart, `content/feedback.ts:81-90`).
- Bar icons: draw them through `Symbol.ios.tsx` (`gearshape`, `bubble.left`) on iOS, Lucide on the web, as the rest
  of the app does.

### 4.7 Account (`expo/app/account.tsx`)

Works: one step at a time; delete account says what is deleted and what stays; the erase choice is off by default.

Does not work:
- With no backend the screen is a title, "Optional", and two sentences on an empty page
  (`WEB/account__se__light.png`, `WEB/account__promax__dark.png`). It is a dead end with no action.
- The email field uses the default keyboard and the code field a decimal pad (`account.tsx:184,206-211`); `Field`
  offers only `default | decimal-pad | number-pad` (`Field.tsx:31`). No email keyboard, no autocapitalise-off, no
  one-time-code autofill. Unit U6.2 lists "Field types (email, one-time code…)" but sits in Overflow.
- "Checking this phone…" is muted text (`account.tsx:176`).
- The resend button counts down in its own title ("Send a new code in 42 s"), re-rendering a full-width button each
  second.
- Delete account unfolds in place as a heading, two paragraphs, a checkbox and two buttons under "Sign out".

Proposal P7. Impact 3 (2 while sign-in is tester-only), effort S to M.
- No-backend state: do not offer the row at all (it is already hidden when `account.available` is false,
  `about.tsx:422`), and make the route's fallback an `EmptyState` with the action "Back to Settings".
- `Field` gains `kind: "email" | "code"` mapping to `keyboardType="email-address"`, `autoCapitalize="none"`,
  `autoCorrect={false}`, `textContentType="emailAddress"` and to `textContentType="oneTimeCode"`,
  `autoComplete="one-time-code"`. Pull U6.2's field types out of Overflow.
- Code entry: one field drawn as six cells in the numeral role (28 pt, tabular); it submits itself on the sixth
  digit; error plays `saveFailed` and the cells clear. Resend is a plain text button with the countdown as a muted
  footnote beside it.
- Signed in: a profile row (email, "Signed in"), then "Sign out" as a plain row and "Delete account" as a
  destructive row that pushes a confirm screen with the two facts as rows ("Deleted: your account and profile",
  "Kept: everything on this phone"), the erase switch, and one destructive primary.

### 4.8 App icon and splash (`expo/assets/images/`, `expo/app.json`, `ops/design/icon/PROMPTS.md`)

Seen: the icon is a glowing electric-blue laryngoscope over a neon ECG trace on navy (`icon.png`, 1024 px,
1,377,102 bytes). The app is teal `#006D66` on `#F3F5FA` with no glow anywhere (`theme.ts:113-124`). The icon has
fine detail, a soft glow and a trace that runs edge to edge. Apple: "Embrace simplicity", and "there's no need to
include specular highlights, drop shadows between layers, beveled edges, blurs, glows, and other effects"
(https://developer.apple.com/design/human-interface-guidelines/app-icons).

Splash: `app.json` shows `splash-icon.png` at 200 pt on `#ffffff` (light) and on `#0C1220` (dark). That file has no
alpha channel (`sips -g hasAlpha`: no), so the launch screen is an opaque navy square on white, then the first
screen arrives on `#F3F5FA`. Apple: "Design a launch screen that's nearly identical to the first screen of your
app", and "The launch screen isn't a branding opportunity… don't include logos or other branding elements unless
they're a fixed part of your app's first screen" (https://developer.apple.com/design/human-interface-guidelines/launching).
The splash also hides with no fade; `SplashScreen.setOptions({ fade, duration })` exists in the installed
`expo-splash-screen` (`node_modules/expo-splash-screen/build/SplashScreen.types.d.ts:4-16`) and is not called
(`app/_layout.tsx:38,48`).

Status: the icon is decided and waiting on the owner's art (D-64 concept A the breathing bag, D-65 ships in 2.0;
rows K-38 in progress, K-39 and K-40 todo, unit U9.3). The splash has no row that I found.

Proposal P8, launch. Impact 4, effort S. Needs an `app.json` change, so a new TestFlight build.
- Splash background `#F3F5FA` light and `#0C1220` dark (the page colours), image a transparent 1 px PNG or the mark
  as a hairline outline at 8 percent opacity, so launch reads as the first screen arriving, not a logo card.
- `SplashScreen.setOptions({ fade: true, duration: 200 })`; with Reduce Motion, no fade.
- Today's first frame draws its skeleton under the real date title, so launch, skeleton and content are three
  frames of one screen.

Proposal P9, a Gas mark that exists in code. Impact 4, effort M. Needs owner decision: D-64 (the owner picks the
art; this proposes that the pick be reduced to a vector too).
- One mark drawn in `react-native-svg` (already a dependency, used by `components/ui/PlanArt.tsx`): the breathing
  bag as a rounded teardrop with three neck ridges, the "S9 minimal vector" of `PROMPTS.md`. One path set, three
  inks: teal on surface, white on teal, slate outline.
- Used at: About header (72 pt), lock cover (56 pt), safety-net fallback (40 pt, slate), the empty-state family,
  the splash hint, the favicon (`favicon.png` is 723 bytes today), and as the tinted and clear icon layers for K-39.
- Recompress the icon PNG (U9.3 already notes 1.38 MB).

### 4.9 App lock and the cover (`expo/features/AppLock.tsx`)

Works: crisis and room tools on the cover; the sheet covers itself; drafts survive a lock; turning the lock off or
lengthening it asks first; at accessibility sizes the card drops its second line so Crisis stays in view.

Does not work:
- During the automatic Face ID check Gas goes inactive, `hidden` becomes true and the cover draws nothing
  (`AppLock.tsx:292`): the resident sees the system's Face ID tile over an empty page (`NAT/s5/lock1.png`) or the
  Touch ID alert over grey (`NAT/s6/shots/native/s7/prefs.png`). The same empty page is the app-switcher snapshot.
  An empty page reads as "the app is broken" more than "the app is private".
- When Face ID is cancelled the cover is a slate `Card` ("Your cases are locked", a line, a teal "Unlock"), then a
  full-width filled red "Crisis protocols", then an outlined "Tools in the room" (`AppLock.tsx:294-308`). Filled
  teal and filled red, both full width, stacked: two primaries. (Not verified visually; no screenshot of this state.)
- Unlock has no transition: the cover unmounts and the page is there.
- No haptic or message when the check fails; the card simply stays.

Proposal P10, a designed cover. Impact 4 for residents with the lock on, effort M. `app-lock.test.ts` and
`crisis-chip.test.ts` read the two buttons where they are, so they stay written out in each cover.
- Always draw the mark, hidden or not: centred at 40 percent of the height, 56 pt, slate ink on the page colour. It
  shows nothing personal, so the app-switcher snapshot becomes "Gas, locked" instead of a blank card.
- Not hidden: under the mark, "Locked" in title3 and one footnote "Crisis, calculators and the library stay open."
  Then the unlock control as the one teal primary with the biometric symbol (`faceid` or `touchid` through
  expo-symbols) and "Unlock with Face ID". No card box.
- Pinned at the bottom safe area, a two-up row: the existing Crisis chip (subtle rose, the same chip as everywhere,
  not a filled red bar) and "Tools" as a subtle button, equal heights (`Button fill`).
- Motion: on success the cover fades out over 160 ms (opacity, native driver); instant with Reduce Motion. No scale.
- Failure: the footnote changes to "Face ID did not match. Try again or use the passcode." and plays the `saveFailed`
  error haptic once. Not on a crisis page (the cover is not one).
- Largest text: keep the S-513 rule: the footnote drops first, the mark second.

### 4.10 Safety net, StoreHealth and Recovery (`features/SafetyNet.tsx`, `StoreHealth.tsx`, `Recovery.tsx`)

Works: the fallback text is exactly right in voice ("Nothing you saved has changed. Crisis protocols still open
from here.", `safetyNetModel.ts:90-92`); Crisis is first; recovery draws in place when its own screen is the one
that failed.

Does not work:
- It is an undesigned column: chip, heading, paragraph, teal button, outlined button, centred vertically
  (`SafetyNet.tsx:112-147`). No icon, no visual signal that this is a different kind of screen. (Not verified
  visually.)
- There is no way to tell the developer. The error message is shown only in development (`showDetail`), and a
  production resident can only retry.
- `StoreHealth` on Today and Log is one or two rose `Notice`s followed by a full-width "Open storage recovery"
  button (`StoreHealth.tsx:48-57`): an alert and a detached button, not one unit.

Proposal P11. Impact 3, effort S.
- Fallback layout, top to bottom: Crisis chip at the top safe area (unchanged, first in order); then, centred, the
  mark in slate at 40 pt, "This screen stopped working" in title3, the existing text in callout muted, "Try again"
  as the one primary, then two plain text buttons: "Open storage recovery" and "Send a report".
- "Send a report" opens the share sheet with `feedbackNote(build)` plus the route and the error's name and message
  (never state, never case text). This reuses `content/feedback.ts`; it adds no network path.
- StoreHealth: one notice whose trailing action is the recovery link, using the `Toast`'s action layout (message at
  60 percent, a teal text button on the trailing side), so the problem and its way out are one surface.

### 4.11 Loading, empty, error and offline states

Loading. 11 `Skeleton` uses, and 8 places that still load as words: Preferences (`about.tsx:810-813`), the filing
screen (`app/file/[id].tsx:198`), new case (`app/(tabs)/log/new-case.tsx:410`, title "Loading case log"), pediatric
setup (`pediatric-setup.tsx:444`), an attending (`app/attending/[id].tsx:42`), a checklist
(`app/my-checklists/[id].tsx:531`), a missing case (`StoreHealth.tsx:78`), account (`account.tsx:176`). "Text-only
loading" is on the program's anti-pattern list. `Skeleton` itself is static bars on the raised colour
(`Skeleton.tsx:27-41`) that swap to content with no transition.

Proposal P12a. Impact 3, effort M.
- `ScreenSkeleton` variants shaped like what loads: `rows(n)` (48 pt bars in one `RowGroup` surface with hairlines),
  `card` (a 22-radius surface with a title bar and two lines), `form` (label bar plus 48 pt field bar). Replace the
  8 text loads. Never change the screen title while loading.
- Arrival: content fades in over 160 ms as the skeleton fades out (a cross-fade of opacity; nothing loops, so the
  "nothing loops" rule holds and there is no shimmer). Reduce Motion: swap.
- A skeleton shows only after 150 ms of waiting, so a fast local read never flashes one. Local reads are usually
  faster than that (not measured here; measure on the SE before choosing the number).
- A test beside `tests/store-health.test.ts` that fails on a `<Txt>` whose text starts with "Loading" or "Checking".

Empty. One look for all: a 46 pt slate icon box, bold title, muted detail, optional subtle button, left-aligned
(`EmptyState.tsx:29-49`, `WEB/my-checklists__se__dark.png`). Used on 5 screens. Several empty lists are a single
muted sentence with no state at all ("Tap the star at the top of a case setup to keep it here.", same screenshot).
The app owns a distinct illustration style (`PlanArt`, the anesthesia machine on Plan,
`NAT/s5/native/end/pro_dark_default_plan.png`) and does not use it here.

Proposal P12b. Impact 3, effort M. Images are original and code-drawn, so D-10 holds with a credits line each.
- `EmptyState` v2: a 96 pt spot illustration in the PlanArt style (slate and teal only, no purple, no rose), title
  in body semibold, one line of detail in subhead muted, one action. Centred when it is the whole screen, leading
  when it sits inside a section.
- Six spots cover the app: a clipboard (no plans, no checklists), a logbook (no cases), a star (no favourites), a
  person card (no attendings), a magnifier (no search results), a tray (nothing to file).
- The action is the screen's primary only when the screen has no other filled button (rule 1).
- An inventory pass: every list that can be empty gets the component; a one-line muted sentence is not a state.

Error and not-saved. The rules in `ops/design/MOTION-HAPTICS.md` §4 are sound. Visually an error is a rose-edged
`Notice`. Keep. Two gaps: `AsyncButton` failures appear under the button with no scroll guarantee on long pages
(the `Revealed` wrapper fixes this where it is used, `features/Refused.tsx`; use it for every action result on the
new sub-screens), and refusals in settings fall back to Today's notice (MOTION-HAPTICS §5), which the resident will
not see while in Settings. On the new sub-screens, show the not-saved notice in place.

Offline. Only the ACGME tab and pending suggestions know about it (`content/acgme/webError.ts:11`). That is correct
for an offline-first app: do not add a global banner. One addition: the Suggestions row in Settings and "Suggestions
pending" on a case (`CasePage.tsx:185`) can say "Waiting for a connection" when that is the reason, with the same
slate tone.

### 4.12 Toasts and notices (`components/ui/Toast.tsx`, `Appear.tsx`)

Works: one floating surface, borderless teal actions, spoken on arrival, sizes hold at the largest text, a cross to
put it away.

Does not work:
- Entrance is opacity only over 160 ms (`Toast.tsx:61-74`). There is no exit: when the owner unmounts it, it is
  gone in one frame, and whatever was under it jumps.
- It is not a floating layer. "The screen places it (above a footer, or at the end of the content)"
  (`Toast.tsx:42-43`), so the same message can be a pinned bar on one screen and an inline block at the end of a
  list on another (`app/(tabs)/plan/index.tsx:156-162`). The name promises one behaviour and delivers two.
- It never times out. An Undo that stays forever stops reading as "just happened".

Proposal P12c. Impact 3, effort M.
- Split the two uses by name: `Toast` is always pinned in `ScreenFooter` above the tab bar; an inline result is a
  `Notice appear`. Move the Plan and attending list uses to the footer.
- Motion: in, rise 8 pt and fade over 160 ms (`Rise` already does 6 pt, `Appear.tsx:45-70`); out, fade over 120 ms
  before unmount. Reduce Motion: neither.
- Life: a message with Undo stays 6 s, then leaves; one without an action stays 3 s. While VoiceOver is running, or
  at accessibility text sizes, it stays until closed (time limits must be adjustable, WCAG 2.2 SC 2.2.1,
  https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable). An error never times out.
- No haptic of its own: the action that produced it already played one.

### 4.13 Sheets and their gestures (`features/CaseEditorSheet.tsx`, `useSheetGesture.ts`, `InfoSheet.tsx`, `app/_layout.tsx`)

Works: Start a case is a real iOS form sheet with a grabber (`app/_layout.tsx:52-61`,
`NAT/s5/native/end/pro_light_default_capture.png`); the swipe is switched off during a save
(`useSheetGesture.ts`); a dirty draft asks Keep editing or Discard and is never lost to a backdrop tap; Crisis is
always in the bar; the sheet covers itself under the lock.

Does not work:
- Two sheet systems. Capture is native; the log sheet, Quick Log, case tools, Suggestions and the first-run sheet
  are a React Native `Modal` with `transparent` and `animationType="slide"` over a `rgba(12,18,32,0.55)` ground
  (`CaseEditorSheet.tsx:512-528`). With that combination the dim ground is part of the sliding view, so the scrim
  travels up with the sheet instead of fading in behind it. It is the clearest non-native motion in the app.
- The drawn sheet has no grabber and cannot be dragged or flicked away; it resizes with a centred text button
  "Expand" / "Shrink" (`CaseEditorSheet.tsx:367-371`, `NAT/s4/native/logsheet.png`). Apple: "Include a grabber in a
  resizable sheet", "Support swiping to dismiss a sheet", and "consider supporting the medium detent to allow
  progressive disclosure" (https://developer.apple.com/design/human-interface-guidelines/sheets).
- Its bar is three text items, "Cancel · Expand · Crisis", where iOS puts Cancel leading and the confirming action
  trailing (same page).
- On the native sheet the Crisis button is filled red (`CaseEditorSheet.tsx:374-390`, deliberate and pinned by
  `editor-layout.test.ts`), while everywhere else Crisis is the subtle rose chip. In
  `NAT/s5/native/end/se_dark_largest_capture.png` the filled rose block is the loudest thing on a sheet whose job is
  typing a note.
- At the largest text on an SE the capture sheet's title is scrolled away and only the last word of the field label
  ("board") shows above the field (`NAT/s5/native/end/se_dark_largest_capture.png`).
- `InfoSheet` is a third variant: a native page sheet with a heading in the scroll and a full-width "Done" pinned
  in a surface bar (`InfoSheet.tsx:24-58`), no grabber set.

Proposal P13, one sheet primitive. Impact 4, effort L. Risk is real and named in the code: a screen pushed from a
presented native sheet opens under it (`AppLock.tsx:225-227`, `CaseEditorSheet.tsx:41-45`), which is why
`useSheetExit` exists. Build it behind the existing `NATIVE_SHEET` flag, one sheet at a time, the log sheet first.
- Target: every editor sheet is a `presentation: "formSheet"` route with `sheetGrabberVisible: true` and
  `sheetAllowedDetents: [0.6, 1]` for short forms (Quick Log, tools) or `[1]` for long ones, as capture is today.
  Options as documented: https://docs.expo.dev/router/advanced/modals/. Expand and Shrink go away: the detent is
  the control, and the grabber is its VoiceOver handle.
- Bar: Cancel leading as a plain teal text button; the title centred in headline 17 semibold; Crisis trailing as
  the subtle chip. The sheet's primary stays pinned in the footer above the keyboard.
- Dirty draft: keep `gestureEnabled: false` while dirty or busy (the hook exists); a swipe attempt or Cancel shows
  the existing inline "Discard your changes?" row. Do not move this to an alert: the inline row keeps Crisis on
  screen.
- If a sheet must stay drawn for now: render the scrim as a separate absolutely-filled `Animated.View` that fades
  0 to 1 over 200 ms while only the panel translates (`animationType="none"` on the Modal, panel
  `translateY` from its height to 0 over 320 ms with `Easing.bezier(0.2, 0.8, 0.2, 1)`, native driver); add a 36 by
  5 pt grabber; add a `PanResponder` on the bar that follows the finger and dismisses past 120 pt or 800 pt/s when
  the draft is clean. This is RN Animated only, no reanimated import. The 320 ms length is above MOTION-HAPTICS'
  200 ms rule for non-navigation motion; a sheet presenting is navigation, but record the exception as U2.4 did.
- Native capture Crisis: make it the same subtle chip. Needs: a change to the U2.2 rule pinned in
  `editor-layout.test.ts`; put it to the owner with the two screenshots side by side.
- `InfoSheet`: grabber on, detents `[0.5, 1]`, "Done" as a trailing bar item, not a pinned full-width bar.

### 4.14 Keyboard (`features/KeyboardDone.tsx`, `useKeyboardReveal.ts`)

Works: a Done bar for the number pad, Next between number fields, the typed field kept in view, interactive
dismissal on sheets.

Does not work: the accessory bar is a surface strip with a top border holding two bordered kit buttons
(`KeyboardDone.tsx:26-41`); on iOS 26 the keyboard has its own glass material and the strip reads as a web toolbar
above it (`NAT/s5/native/end/se_dark_largest_capture.png` shows the system keyboard's look). Not verified visually:
no screenshot shows the bar.

Proposal P14. Impact 2, effort S. Draw Next and Done as plain teal text buttons (`Button plain`), 44 pt, trailing,
on a transparent strip with no border, Done in semibold. Glove mode keeps 64 pt.

### 4.15 +not-found (`expo/app/+not-found.tsx`, `NAT/s10/shots/sheet-t.png`)

Seen: title "Page not found", "The reference may have moved. Search the current bundled library.", a filled teal
"Open library", and a bar with Feedback, gear and Crisis. No Back. The rest of the screen is empty.

Proposal P15. Impact 2, effort S. Use `EmptyState` v2 centred: the magnifier spot, "This page is not here", "It may
have moved. Search the library, or go back.", primary "Search the library" (opening Library with the search field
focused), plain "Go back" when there is history. Drop "bundled".

### 4.16 Notifications (`features/FilingReminder.tsx`)

Works: local only, opt-in, counts only, rebuilt on each open so a clear day sends nothing; a denied permission is
explained with the way to fix it.

Does not work:
- The switch is a chip pair buried in "You"; the time is a row of chips, one per hour.
- The permission prompt appears the moment "On" is tapped, with no line first about what will be sent.
- The denied state is 13 pt text (`FilingReminder.tsx:432-436`) with no button to iOS Settings.
- The notification has no actions; a tap opens the app.

Proposal P16. Impact 3, effort M.
- A "Reminders" sub-screen: switch row "End-of-shift reminder" with the footnote "Weekdays, only when cases are not
  logged yet. It says how many and nothing else." (today's words); when on, a value row "Time · 5:00 PM" opening
  the tick list; a second switch row for the Sunday filing reminder if the owner wants it switchable (today it has
  no switch that I found; not verified).
- Denied: a caution `Notice` with the action "Open iOS Settings" (`Linking.openSettings()`).
- Offer the reminder in context, once: after the third logged case, the saved toast's action is "Remind me at 5".
  Apple: "prefer letting people modify task-specific options without going to your settings area"
  (https://developer.apple.com/design/human-interface-guidelines/settings).
- Notification actions ("Log now", "Tomorrow") through a notification category. This is a feature after the
  session 7 freeze: needs the owner's word.

### 4.17 Kit gallery (`expo/app/catalogue.tsx`)

Works: type, colour, corners and every exported component in its states; a test fails when a component is missing.

Gaps: it shows components, not states of the system. Add four sections so critics and screenshot gates can see
them: States (each `ScreenSkeleton`, each empty spot, the error fallback, the not-saved notice), Lock (the cover in
hidden and locked forms, drawn inert), Sheets (the bar, grabber and discard row), Motion (a button per token that
plays `pressMs`, `settleMs`, `expandMs`, `fillMs` once, with its number). Impact 2 for the resident, 4 for build
quality. Effort S after the pieces exist.

### 4.18 Dark, OR-dim, increased contrast

- Dark holds on every screenshot opened; surfaces separate by fill, not shadow, as 04 §2.5 says.
- OR-dim is warm and low (`NAT/s4/contrast-u4-2/ordim-light-_or.png`), but in it cards carry a hairline and a
  fill together and the last control is "+ All crisis protocols (7)" in a rose outline with the "+" glyph: the same
  two rule breaks as Preferences, on the screen that matters most. That screen belongs to the OR audit; the fix is
  the shared `Accordion`, so it lands with P1.
- Increased contrast follows nothing but its own switch (section 4.3).
- Preferences and Account opened from the OR tab draw in the app's palette, not OR-dim. In a dim room the gear on
  the OR tab opens a bright page. `OrOriginPalette` exists for root stack screens opened from OR
  (`components/shell/OrOriginPalette.tsx`); whether Settings takes it was not verified.

### 4.19 Widget, Siri and recap notes (`ops/design/WIDGETS.md`, `SIRI.md`, `RECAP.md`)

- Widgets and Live Activity: the memo's answer is no-go for 2.0 and it is well argued (App Group UserDefaults,
  not a protected file; the lock cover cannot hide a widget). Agree. Design note for 2.1: the Lock Screen widget
  should be counts only and use the mark, and the Live Activity should use the checklist rail as its one visual.
- Siri: planned, nothing built; the "N cases from Siri" card and its Yes / Edit / Discard rows should be the
  `LogConfirmCard` and nothing new.
- Recap: conditional on the owner's approval (U7.5). It is the one planned moment of delight in the product. If it
  is built, its card and the Backup card should share one numeral-led layout so "what you did" and "it is safe"
  look like the same family.

## 5. Findings, ranked (the 15 returned)

| ID | Kind | Finding | Impact | Effort | Decision |
|---|---|---|---|---|---|
| system-states-settings-01 | visual | Preferences index is six bordered-and-filled boxes with "+" glyph sentence titles; make it a native grouped list with status values and sub-screens (P1) | 4 | L | Owner: S-057 asked for collapsible groups |
| system-states-settings-02 | interaction | The drawn sheet's scrim slides with it, no grabber, no drag, "Expand" text button; one native form-sheet primitive with detents (P13) | 4 | L | None; exception to the 200 ms rule recorded |
| system-states-settings-03 | visual | Splash shows an opaque navy icon tile on white, then a pale first screen, with no fade (P8) | 4 | S | app.json change, new build |
| system-states-settings-04 | visual | App icon is neon blue with a glow; the app is flat teal; no vector mark exists anywhere (P9) | 4 | M | D-64 (owner picks the art) |
| system-states-settings-05 | state | Lock: blank page under Face ID and in the app switcher; fallback cover stacks a teal and a red full-width bar; no unlock transition (P10) | 4 | M | None |
| system-states-settings-06 | flow | Data fold has no focal element, ten equal buttons, then up to about 58 recovery buttons; silent backup success; no restore preview (P5) | 4 | M | None (U6.6 exists) |
| system-states-settings-07 | interaction | On/Off settings are chip pairs (10 in Preferences, plus lock and reminder); use switch rows and value rows (P3, P4) | 3 | M | None |
| system-states-settings-08 | state | Eight screens load as a line of text; skeletons are static and swap with no transition (P12a) | 3 | M | None |
| system-states-settings-09 | state | One generic empty state on 5 screens; other empty lists are a muted sentence; PlanArt style unused (P12b) | 3 | M | None (D-10: original art, credited) |
| system-states-settings-10 | motion | Toast fades in, has no exit, no lifetime, and is sometimes inline and sometimes pinned (P12c) | 3 | M | None |
| system-states-settings-11 | copy | 240 words of privacy prose with "AsyncStorage" and "release-specific verification"; 113 words of appearance notes; JSON / raw / store vocabulary in Data (P4, P5) | 3 | S | Owner: first privacy paragraph was kept on purpose (MICROCOPY.md); L-23 |
| system-states-settings-12 | state | Crash fallback is an undesigned column with no way to report; StoreHealth is a notice plus a detached button (P11) | 3 | S | None |
| system-states-settings-13 | a11y | Increased contrast ignores the iOS setting; OR-dim absent from Appearance; no preview (P3) | 3 | S | None |
| system-states-settings-14 | feature | About has no mark, no privacy-policy link, no what's new, no sources count; feedback's primary needs a GitHub account (P6) | 3 | M | D-97 only for Rate Gas |
| system-states-settings-15 | flow | Reminder is the last item of the longest fold, asks permission with no lead-in, and Today has no gear (P16, P1) | 3 | M | Owner: U2.6 rule keeps the gear off Today |

Further findings in this report, below the cut: account field types and code cells (P7), keyboard accessory bar
(P14), +not-found (P15), bar icons in Lucide on iOS (P6), filled red Crisis on the native capture sheet (P13),
capture title clipped at the largest text on SE (4.13), kit gallery state sections (4.17).

## 6. Suggested order for the remaining sessions

The program froze features after session 7 (§7: "No feature unit starts after this session"). Most of this is
redesign of existing surfaces, not new function; the items that are new function are marked and need the owner's
word against the freeze: restore preview, Send a report, notification actions, Rate Gas.

0. Capture pass (lead, 30 min): simulator screenshots of every state this audit could not see: each opened fold,
   the lock cover in both forms, the safety-net fallback, Recovery, consent cards, the accessory bar, glove mode,
   OR-dim on Settings. Light and dark, SE and Pro, default and largest. These are the "before" numbers.
1. Foundation (one round): the Gas mark in SVG; `Accordion` loses the "+" glyph and the border-plus-fill;
   `ScreenSkeleton`, `EmptyState` v2 and the toast motion; `Field kind`; catalogue sections for all of them.
2. Settings (two rounds): home and sub-screens (P1 to P4, P16), then Backup and Advanced (P5), About (P6).
   Close tests: 0 `Choice` with options on/off in `about/`; fold-title words 45 to at most 14; taps to change theme
   stay 3; taps to the reminder switch 4-plus-scroll to 3; axe 0; largest-text matrix clean.
3. Trust surfaces (one round): lock cover (P10), safety-net fallback (P11), splash (P8). Close tests: app-switcher
   snapshot shows the mark in both schemes; `app-lock.test.ts` and `crisis-chip.test.ts` unchanged and green; the
   safety-net check script still lands on a drawing screen from each fallback.
4. Sheets (one or two rounds, behind `NATIVE_SHEET`): log sheet to a form sheet with detents, then Quick Log and
   tools (P13). Close tests: Crisis reachable at every detent and text size; a dirty draft survives a swipe, a lock
   and a Crisis round trip; kill tests re-run.
5. Launch prep (session 9 as planned): icon layers from the owner's art plus the vector mark for tinted and clear.

Build advice: steps 1, 2 and 4 are JavaScript only and can be judged on the dev build; step 3's splash and step 5's
icon change `app.json` or assets and need a TestFlight build. Screens to look at afterwards: Settings home and each
sub-screen, the lock cover from a cold start and from the app switcher, a forced crash, the log sheet, first launch.

## 7. Big ideas

1. Settings as a status page. The home answers three questions before any tap: is my record locked, is it backed
   up, is anything leaving the phone. Values on rows, a profile card, sub-screens with switch rows.
2. One Gas mark, drawn in code, as the spine of launch, lock, About, empty states and the crash screen, and as the
   tinted and clear icon layers. It replaces the neon icon's borrowed look with something the app can draw itself.
3. One sheet primitive: native form sheets with a grabber and detents for every editor, the subtle Crisis chip in
   every bar, the inline discard row kept. It removes the largest remaining web-like behaviour.
4. Backup you can feel: a Backup card with the age as the hero number, a rail that fills on success with the
   success haptic, a restore preview that shows counts before it writes, and a receipt after.
5. A state kit with a gate: shaped skeletons, six original spot illustrations, a designed error screen, all shown in
   /catalogue, and a test that fails on text-only loading.

## 8. Not verified

- How any opened Preferences fold, the lock cover with its card, the safety-net fallback, Recovery, the consent
  cards, the keyboard accessory bar or the reminder notification look on a phone: no screenshot exists.
- Whether Settings takes the OR-dim palette when opened from the OR tab.
- Whether the Sunday filing reminder has a switch anywhere.
- Whether the first privacy paragraph's statement about AsyncStorage is still true after the ADR-007 case store.
- The state of unit U6.6 (Backup) in the ledger; only its line in the program was read.
- Skeleton timing (the 150 ms threshold) and every motion length proposed here: none was measured on a device.
- `expo-store-review` and notification categories on SDK 58: not read; both need D-97 or the owner's word first.
- Apple's Lock Screen accessory-family floor and Icon Composer behaviour: not read in this audit.

## 9. Sources

- Apple HIG, Launching: https://developer.apple.com/design/human-interface-guidelines/launching
- Apple HIG, App icons: https://developer.apple.com/design/human-interface-guidelines/app-icons
- Apple HIG, Settings: https://developer.apple.com/design/human-interface-guidelines/settings
- Apple HIG, Sheets: https://developer.apple.com/design/human-interface-guidelines/sheets
- Apple HIG, Toggles: https://developer.apple.com/design/human-interface-guidelines/toggles
- Apple HIG, Loading: https://developer.apple.com/design/human-interface-guidelines/loading
- Apple HIG, Playing haptics: https://developer.apple.com/design/human-interface-guidelines/playing-haptics
- Apple HIG, Managing notifications: https://developer.apple.com/design/human-interface-guidelines/managing-notifications
- Expo Router, Modals and form sheets: https://docs.expo.dev/router/advanced/modals/
- WCAG 2.2, SC 2.2.1 Timing Adjustable: https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable (cited from
  memory of the criterion; the page was not fetched in this audit)

The Apple pages were read through their JSON form (`https://developer.apple.com/tutorials/data/design/human-interface-guidelines/<page>.json`)
on 24 Dec 2026; the quotations above are from those reads.
