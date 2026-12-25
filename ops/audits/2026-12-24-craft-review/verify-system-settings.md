# Verification: audit "system-states-settings" (Gas 2.0, HEAD 9226b725, 24 Dec 2026)

Adversarial check of
`/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-abf1ef0c078ab4c2d.md`.
Read-only. Nothing in the repository was changed.

Where this file is: plan mode allowed one writable file, so the table is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-system-states-settings.md` as the task asked. One
`mkdir -p` of that folder ran before the plan-mode notice arrived; nothing was written into it.

Paths: `expo/...` is under `/Users/viren/Developer/Gas-TestFlight/`. `WEB/` is
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/`. `NAT/` is
`/Users/viren/Developer/Gas-TestFlight/scratch/ultracode/`.

## 0. One-screen summary

- 15 ranked findings, 5 big ideas and 8 below-the-cut items checked. Every problem the auditor named exists at HEAD
  in some form. None is invented.
- Four claims are wrong in detail: the toast "never times out" (it leaves after 6 s on the case page); "10 On/Off
  chip pairs" (10 `Choice` controls, 4 of them On/Off, 7 in the app); the reminder "asks permission with no line
  first" (the line is under the control before the tap); `Field` "has no autocapitalise-off" (it does).
- The auditor's biggest gap is test pins. About 39 test files read `app/(tabs)/today/about.tsx` as text. P1, P4,
  P5, P6, P10, P11 and P13 each change a pinned string, so each needs the program's table procedure (§4.4, rule 11).
  The auditor said `app-lock.test.ts` stays "unchanged and green" under P10; it does not.
- Already rows: the sheet (Y-11b, B-15), the icon (K-38 to K-40), the lock cover's two primaries (S-107), field
  types (S-094), the clipped capture title (S-184), the safety net's function (S-079, S-116).
- New, no row found: splash art, Settings as a grouped list, switch rows, the state kit, toast exit, system
  Increase Contrast, the About page, the Lucide bar icons, the not-found screen.
- One stance is out of date: section 4.19 agrees with "no widgets or Live Activity in 2.0". The owner has since
  asked the plan to add both.
- Missed by the auditor (section 4): Preferences lives inside the Today tab, so the gear on Log switches tabs and
  drops OR-dim; recovery copy and the safety net name the present screen; an uncommitted `expo-updates` change in the
  working tree; no in-app Erase; timed messages with no VoiceOver allowance; a red badge on the Log tab.

## 1. Screenshots opened first-hand (20)

`WEB/today-about__se__light.png`, `WEB/today-about__promax__dark.png`, `WEB/account__se__light.png`,
`WEB/my-checklists__se__dark.png`, `WEB/catalogue__se__light.png`,
`NAT/s5/lock1.png`, `NAT/s5/lock3.png`, `NAT/s6/shots/native/s7/prefs.png`, `NAT/s6/shots/native/s7/sheet1.png`,
`NAT/s6/shots/native/end/lock-ax5-after.png`, `NAT/s6/shots/native/held-notfound-se-ax5-dark.png`,
`NAT/s4/native/logsheet.png`, `NAT/s4/contrast-u4-2/ordim-light-_or.png`,
`NAT/s5/native/end/se_dark_largest_capture.png`, `NAT/s5/native/end/pro_light_default_capture.png`,
`NAT/s5/native/end/se_light_largest_today.png`, `NAT/s5/end2-041809f3/w-contrast-inc/increased-dark-_account.png`,
`NAT/s10/shots/sheet-t.png`, `NAT/s10/shots/share-after.png`, `expo/assets/images/splash-icon.png`.

Not seen by me either, because no screenshot exists: any opened Preferences fold, the lock cover with its card, the
safety-net fallback, Recovery, the keyboard Done bar. `WEB/` shots are one viewport tall (750 by 1334 px on the SE), so
the sixth fold on the SE is under the tab bar and nothing below the first screen is pictured.

## 2. Verdicts: the 15 ranked findings

Verdict words: confirmed-new (true, no row), confirmed-has-row (true, a row covers it), partly (part true or part
covered), refuted, conflicts (true, but the proposal as written breaks a decision, a program rule or a pinned test).

| ID | Verdict | True at HEAD? | Ledger row | Decision, rule or pinned test the proposal touches |
|---|---|---|---|---|
| 01 Preferences index | conflicts | Yes. Border plus fill at `expo/components/ui/Appear.tsx:241-248`; "+" and "−" glyph at `Appear.tsx:205-209`; six sentence titles at `about.tsx:279,433,507,543,752,758`; first title on three lines in `WEB/today-about__se__light.png`. Text-only loading with a changed title at `about.tsx:810-813` | S-057 (done) is the row that built these folds on the owner's feedback; S-570 (in progress) relies on the fold's name; no open row for a redesign | Owner's word on S-057. `tests/preferences-groups.test.ts` pins the five fold titles in order, 8 control labels and three nested fold titles. `tests/find-preferences-s570.test.ts:17-20` needs a fold whose title holds "attending preferences" and contains the switch. `tests/microcopy.test.ts:44-46`. `tests/prefs-follow-s219.test.ts:19`. Renaming to "Settings" also hits `today-screen.test.ts:84,106`, `large-text-s9r.test.ts:141`, `crisis-chip.test.ts:45`, `prefs-entry.test.ts:35`, the recovery sentences in `content/storeHealth.ts:36,63,94,96` (pinned in `case-records.test.ts:745-751`, `store-health.test.ts:42`) and D-45's wording |
| 02 Drawn sheet | confirmed-has-row | Yes. `transparent` with `animationType="slide"` and the dim ground on the sliding view at `features/CaseEditorSheet.tsx:513-527`; Expand and Shrink at `:365-372`; no grabber; seen in `NAT/s4/native/logsheet.png` and `NAT/s10/shots/share-after.png` | Y-11b (in progress: "Bottom sheet for create and edit (Start a case, quick log)"; only Start a case is native) and B-15 (in progress). The sliding scrim itself is in no row | `tests/sheet-bar-u33.test.ts:15-21` pins the Expand and Shrink button. `tests/motion.test.ts:34-41` pins the motion tokens by `deepEqual`, so a 320 ms token changes a pinned assertion. `ops/design/MOTION-HAPTICS.md:29` (200 ms outside navigation). Rule 12: each new native sheet needs `GuardedSheet`. Rule 6 if the drag is built with reanimated |
| 03 Splash | confirmed-new | Yes. `expo/app.json:60-71`: 200 pt image on `#ffffff`, dark `#0C1220`; `splash-icon.png` is 512 px with no alpha (`sips`); `SplashScreen.setOptions` is not called in `app/_layout.tsx` or `services/splash.ts` | S-079 (in progress) covers holding the splash and the dark white-frame check only. No row for the opaque tile on white | Rule 5 (an `app.json` change must be approved; D-104 approved the dark variant only). Needs a TestFlight build. Whether the tile's navy equals `#0C1220` in dark was not measured |
| 04 App icon, no vector mark | confirmed-has-row | Yes for the art (same artwork seen in `splash-icon.png`; `icon.png` 1,377,102 bytes). No mark exists in code | K-38 (in progress), K-39 (todo), K-40 (todo); unit U9.3. The code-drawn mark has no row | D-64 (the owner picks the art) and D-65. A mark drawn before the pick risks a second identity. D-10: original art still needs a credits entry |
| 05 Lock cover | partly | Yes. Nothing drawn while `hidden` at `features/AppLock.tsx:269`; blank page in `NAT/s5/lock1.png` and `NAT/s6/shots/native/s7/prefs.png`; teal Unlock, filled red bar, outlined bar at `:271-283`; no transition | S-107 (todo) already covers the stacked bars, "one primary on it" and the inline card. The blank page and the unlock fade have no row | The auditor says the two tests stay unchanged; they do not. `tests/app-lock.test.ts:419` pins the sheet's blank view; `:425-435` pins `<UnlockCard />` and `<Button danger title="Crisis protocols"`; `:547-557` pins `sheetCover(true, true) === "blank"`. `tests/crisis-chip.test.ts:104-108` pins both titles and targets. The cover with its card was not seen in any screenshot |
| 06 Data fold | confirmed-new | Yes. `about.tsx:543-750`; two buttons per store at `features/Recovery.tsx:153-183` over 29 stores (`services/data.ts:501-530`); success draws nothing unless something was left out (`about.tsx:548-556`). One part is half right: the restore result is scrolled into view and spoken by `Revealed` (`features/Refused.tsx:40-52`), so it is not left at the foot unseen | S-097 (done) built U6.6; S-551 (todo) is the missing Erase. No row for the redesign | `preferences-groups.test.ts` pins three export titles, two fold titles and `<Recovery />`. `features/safetyNetModel.ts:10` (`RECOVERY`) and `content/storeHealth.ts` name the present screen. A new `backupMade` success haptic goes against `utils/hapticRules.ts:2-5` (success is kept for changes to the case log) and `tests/haptics.test.ts`. Restore preview is new function: needs a place on the owner's short list |
| 07 Chip pairs for On/Off | partly | The problem is real; the count is not. `about.tsx` has 10 `Choice` controls, 4 of them On/Off (`:365,451,473,488`); with `AppLock.tsx:310`, `FilingReminder.tsx:420` and `app/attending/index.tsx:46` the app has 7. One `Switch` in the app (`components/flow/LogConfirmCard.tsx:255`) | None found | `tests/microcopy.test.ts:44-46` pins `label="…" display={sentence}` for six labels. `find-preferences-s570.test.ts:47-51` drives the control through `onChange("off")`. A native switch ticks even when Gas's own Haptics setting is off |
| 08 Text-only loading | confirmed-new | Yes, 8 places: `about.tsx:811-812`, `app/file/[id].tsx:198`, `app/(tabs)/log/new-case.tsx:410`, `app/(tabs)/today/pediatric-setup.tsx:444`, `app/attending/[id].tsx:42`, `app/my-checklists/[id].tsx:531`, `features/StoreHealth.tsx:78`, `app/account.tsx:176`. `Skeleton` is static (`components/ui/Skeleton.tsx:27-41`). Skeleton uses outside the gallery: 10, not 11 | S-084 (in progress) covers load gates on other screens; B-20b (done). Neither covers these 8 | No test pins the 8 strings. `ops/design/MOTION-HAPTICS.md` §4 still allows "Loading …" text and must change with it. `ops/v3/fable/04-DESIGN-SYSTEM.md` §5.11 says no text for under 400 ms; the proposal says 150 ms. Any new token meets `motion.test.ts:34-41` |
| 09 One empty state | confirmed-new | Yes. `components/ui/EmptyState.tsx:29-49`; used on 5 screens (`my-checklists/index.tsx:158`, `attending/index.tsx:40`, `features/Discovery.tsx:740`, `or/tools.tsx:140`, `plan/index.tsx:210`); the bare sentence in `WEB/my-checklists__se__dark.png` | None (Y-19, cut, only says a screen that needs a tip gets an empty state) | `tests/wrap-up.test.ts:246` forbids `EmptyState` on wrap-up, so "every list gets the component" cannot be literal. 04 §5.11 budget: 14 words, 1 button. D-10 credits per drawing |
| 10 Toast | partly | No exit and two placements: yes (`components/ui/Toast.tsx:61-72`; inline at `app/(tabs)/plan/index.tsx:156-162`). "It never times out": no. Case-page messages leave after 6 s (`features/case/usePageState.ts:12`), Undo-delete after 6 s (`features/case/undoDelete.ts:17`), and the Log receipt has a close cross | S-127 item 3 (todo) is about notices that now vanish after 6 s | Toast placement was fixed and pinned by S-393, S-441 and S-445 (`log-truth-s376.test.ts`, `large-text-s9r.test.ts`, `reduced-motion.test.ts`); moving every toast to a footer must re-run them |
| 11 Copy | conflicts | Yes. `about.tsx:513-541` and `:492-504`; Data titles at `:574,601,709,728` | L-23 and C-19 (in progress) for policy wording; S-549 (todo) for consent wording | `ops/design/MICROCOPY.md:27-29` keeps the first Privacy paragraph on purpose. `tests/about-privacy.test.ts:16-25` pins the second paragraph's sentence inside `about.tsx`. `preferences-groups.test.ts` pins the export titles. D-70 (the owner decides consent wording) |
| 12 Crash fallback, StoreHealth | confirmed-new | Yes from code (`features/SafetyNet.tsx:109-148`, `features/StoreHealth.tsx:50-55`). Not seen: no screenshot exists | S-079 and S-116 (both in progress) cover what it does, not how it looks; C-18 (todo, moved to 2.x) is crash reports | `tests/safety-net.test.ts:81-82` pins both button lines; `:127` pins that the recovery words equal StoreHealth's. "Send a report" is new function, and an error's message can carry a case label (`about.tsx:206` and `Recovery.tsx` throw `caseText(...)`), so D-07 needs a scrub before it is shared |
| 13 Contrast, OR-dim, preview | confirmed-new | Yes. `components/ui/theme.tsx:18-36` reads only the stored choice; `isDarkerSystemColorsEnabled` exists (`expo/node_modules/react-native/types_generated/Libraries/Components/AccessibilityInfo/AccessibilityInfo.d.ts:88`); no OR-dim control in `about.tsx` | None found | No decision broken. A third value "system" changes the stored type and the pins on `label="Contrast"` |
| 14 About, feedback, bar icons | confirmed-new | Yes. `about.tsx:758-789`; no privacy link under `expo/app`, `features` or `content`; `content/feedback.ts:92-101`; Lucide at `components/ui/index.tsx:389,413` although `components/ui/Icon.tsx:92-93` already maps `gearshape` and `message` | B-23 and C-19 (in progress) are the hosted pages, not an in-app link; S-101 (todo) is the rating prompt; L-17a is the store text | D-97 for `expo-store-review`. D-46 (feedback goes through the issue form) and D-69 (a support address exists and suits a public build better). D-45 says the app shows the commit it was built from; hiding it behind a long-press needs the owner. `preferences-groups.test.ts` pins "About Gas:", the Image credits fold and `{judgmentReminder}` |
| 15 Reminder placement, no gear on Today | partly | Last item of the longest fold: yes (`about.tsx:420`). "No line first about what will be sent": no, it is under the control before the tap (`features/FilingReminder.tsx:436-440`). No link to iOS Settings when denied: yes (`:375,395`). No gear on Today: yes (`content/routes.ts:48-50`) | S-099 (done), S-476 (done), S-006 (in progress). The gear on Today is open owner question GAS2-S2-1, default "as built" | Notification actions and the in-context offer are new function. The gear on Today adds a control to a tab-root budget (D-61) |

## 3. Verdicts: big ideas and below-the-cut items

| ID | Verdict | Row | Note |
|---|---|---|---|
| big-1 Settings as a status page | conflicts | S-057 (done) | Same pins and owner's word as 01 and 07. Rows with values need the lock, backup and consent stores read on the home; nothing personal may draw while locked (`Private`, `tests/lock-preferences-s499.test.ts`) |
| big-2 One Gas mark in code | partly | K-38, K-39, K-40 | New idea, no row. Gated on D-64: build it after the owner's pick, from the pick |
| big-3 One sheet primitive | confirmed-has-row | Y-11b, B-15 | Pins as in 02. The known fault stays: a page pushed from a native sheet opens under it (`CaseEditorSheet.tsx:41-45`) |
| big-4 Backup you can feel | confirmed-new | S-097 (done) built the function | The success haptic breaks the rule in `utils/hapticRules.ts:2-5`; use the rail and the words, or ask the owner |
| big-5 State kit with a gate | confirmed-new | B-15 (in progress) is the gallery's row | Update `MOTION-HAPTICS.md` §4 in the same unit |
| x1 Account field types (P7) | confirmed-has-row | S-094 (todo, U6.2, Overflow) | One claim wrong: `components/ui/Field.tsx:110-111` already sets `autoCapitalize="none"` and `autoCorrect={false}`. Email keyboard and one-time-code autofill are missing, as said |
| x2 Keyboard bar (P14) | confirmed-new | S-526, S-530, S-648 (done) cover what it does | True from code (`features/KeyboardDone.tsx:26-41`); never seen in a screenshot. Check `tests/keyboard-done-s526.test.ts` before restyling |
| x3 Not-found (P15) | confirmed-new | None | `expo/app/+not-found.tsx`; `NAT/s10/shots/sheet-t.png` shows no Back and the word "bundled" |
| x4 Lucide icons in the iOS bar | confirmed-new | None | Same evidence as 14; a small change |
| x5 Filled red Crisis on the native capture sheet | conflicts | Y-11b | Deliberate: `CaseEditorSheet.tsx:385-390`, pinned by `tests/editor-layout.test.ts:148`. Seen in `NAT/s5/native/end/pro_light_default_capture.png`. Owner's word plus the table procedure |
| x6 Capture title clipped at the largest text | confirmed-has-row | S-184 (todo) | Seen in `NAT/s5/native/end/se_dark_largest_capture.png` |
| x7 Kit gallery state sections | confirmed-new | B-15 (in progress) | No conflict |
| x8 "No widgets or Live Activity in 2.0" (4.19) | conflicts | K-01, K-03 (todo, moved to 3.0-1 by D-59) | Out of date: the owner has since asked the plan to add widgets and Live Activity. Needs D-59 and D-97 changed on that answer, and a threat-model row first (program, optional track) |
| x9 "Do not add an offline banner" (4.11) | partly | B-20c (done) | 04 §5.11 specifies a one-line offline banner. The auditor's advice differs from the specification; one of the two should be changed on purpose |

## 4. Problems the auditor missed

1. **Preferences is a screen of the Today tab.** The gear on Plan, Log, OR and Library pushes
   `/(tabs)/today/about` (`expo/components/ui/index.tsx:397-400`), so the tab bar jumps to Today (Today is lit in
   `WEB/today-about__se__light.png`). The header Back calls `router.navigate` to the opening tab (`about.tsx:81-89`)
   while a swipe-back pops the Today stack; whether they end in different places was not verified on a phone. OR-dim
   is lost on the way: `OrOriginPalette` is used only in `app/tool/[id].tsx` and `app/appstore/_layout.tsx`. P1 puts
   the new sub-screens under `today/about/`, which keeps all three. No row found.
2. **Recovery copy and the safety net name the present screen.** `content/storeHealth.ts:36,63,94,96` says "In
   Preferences & data, Storage recovery…"; `features/safetyNetModel.ts:10` sets `RECOVERY = "/(tabs)/today/about"`;
   `features/StoreHealth.tsx:54` pushes `/about`. A rename or an "Advanced" screen breaks them unless changed in the
   same unit (`case-records.test.ts:745-751`, `store-health.test.ts:42`, `safety-net.test.ts`,
   `scripts/safety-net-check.js`).
3. **An uncommitted native change is in the working tree.** `git diff` shows `expo-updates ~58.0.25` added to
   `expo/package.json`, and `runtimeVersion`, `updates.url`, Android biometric permissions and four duplicated
   `blockedPermissions` entries added to `expo/app.json`. It is in no commit and outside D-97. The plan should say
   whether over-the-air updates are in (it changes the "needs a TestFlight build" advice) or the change is dropped.
4. **No Erase in the app without an account.** S-551 (todo), owner question GAS2-S8-3. The Data redesign (P5) gives
   it no place.
5. **Timed messages have no accessibility allowance.** Case-page messages and Undo-delete leave after 6 s
   (`features/case/usePageState.ts:12`, `features/case/undoDelete.ts:17`); nothing under `features`, `components` or
   `services` reads the screen-reader state. The auditor claimed the opposite fault. S-127 item 3 (todo) is close.
6. **A red badge on the Log tab.** `components/shell/NativeShellTabs.ios.tsx:136-138` draws the system badge for
   "ready to file"; it is red in `NAT/s5/native/end/se_light_largest_today.png`. Under D-60 red means crisis or
   destructive only. No row found.
7. **A native switch ignores Gas's Haptics setting.** P3 relies on the system tick; with Haptics set to Off in Gas
   the switch still ticks. Small, but the footnote in Appearance would then be untrue.
8. **Long titles split inside a word at the largest text on root-stack screens.** "Tonsillecto / my" in
   `NAT/s6/shots/native/held-notfound-se-ax5-dark.png` (the filing screen). S-131 (todo) covers it. The new Settings
   titles and value rows must be checked against it.

## 5. Not verified

- Anything on a real phone: swipe-back from Preferences, the Face ID failure haptic, the keyboard bar's look.
- Whether the splash tile's navy matches `#0C1220` in dark mode.
- `icon.png` itself was not opened; `splash-icon.png` (the same artwork at 512 px) was.
- Apple's pages cited by the auditor were not re-read.
- Whether `tests/keyboard-done-s526.test.ts` pins the bar's button style.
