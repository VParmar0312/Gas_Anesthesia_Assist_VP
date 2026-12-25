# Features and functions: what would most raise Gas in the remaining V2 sessions

Planning report, read-only. Written 24 Dec 2026 from the repository at `claude/ultracode-s6` (app code f718a0eb),
16 screenshots viewed first-hand, the planning documents under `ops/`, and six outside pages (URLs in section 10).
Nothing in the repository was changed, built or run except read-only shell and `python3 scripts/finish_line.py --list`.

**Where this file is.** The task asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/cross-features-gaps.md`.
Plan mode was switched on during the run and allows a write to this plan file only, so the full report is here instead.

---

## 1. One-screen summary

- **The engine is complete; the reach of it is not.** Capture, the prepared case page, ask-to-finish logging, tally,
  wrap-up, filing with read-back, Progress with deficit guidance, the attending card, backup as a file and a 664-page
  cited library are all built. What a resident cannot yet do is reach any of it without opening Gas and walking to it:
  no Siri, no widget, no Live Activity, no Home Screen quick action, no Spotlight, no share-into-Gas, and search lives
  on two screens only.
- **Six features are half-built with the hard half done.** Siri (inbox, review queue and a 55-phrase golden set exist;
  the native intent does not), widgets and Live Activity (a full memo, no code), the handoff card (the cited content
  exists, no card), the recap (memo, milestones and the year picture exist; no card or image), quick actions and the
  rating prompt (rows waiting only for a module answer), and the In-room stage (a view that hides ticked lines, with no
  clock and a test that forbids keep-awake).
- **The owner's new answers unblock exactly these.** Native modules are allowed, the feature freeze is lifted for a
  named short list, and the plan is sized for quality. This report names that short list: 14 items for V2, in three
  groups (the room, outside the app, daily ends), and says what stays in 2.x and 3.0.
- **One native build train carries all of it.** Seven feature modules or targets, one App Group shared by the widget,
  the Live Activity, Siri and the share extension, and one owner step (an interactive Apple sign-in for the first
  build with an extension, `ops/design/WIDGETS.md` §3 and §8).
- **Three personas are thin.** A student gets a personal log and full-depth checklists but nothing that teaches after
  the case, and one mislabelled button (S-440). An attending gets a role and a shorter checklist and nothing else. A
  senior resident with a backlog has no multi-case edit.
- **Leave out of V2:** accounts and sync, reconciliation against the ACGME list, dictation (D-82), model-written
  features, the review deck, the program side, Apple Watch, iPad and Android. Each depends on a person, a live service
  or a decision that a build session cannot supply.

---

## 2. What was looked at

**Screens viewed first-hand (16 PNGs; synthetic data).**

| Screen | File |
|---|---|
| Today, Pro, light, native | `scratch/ultracode/s5/native/end/pro_light_default_today.png` |
| Today, SE, dark, web export of HEAD | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/today__se__dark.png` |
| OR tab, SE, dark (OR-dim), native | `scratch/ultracode/s5/native/end/se_dark_default_or.png` |
| OR tab, Pro Max, light, web | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/or__promax__light.png` |
| Case page, Pro, dark, native | `scratch/ultracode/s5/native/end/pro_dark_default_case-case-demo-lap-chole.png` |
| Log tab, SE, light, native | `scratch/ultracode/s5/native/end/se_light_default_log.png` |
| Library, Pro, light, native | `scratch/ultracode/s5/native/end/pro_light_default_library.png` |
| Plan, SE, light, native | `scratch/ultracode/s5/native/end/se_light_default_plan.png` |
| Capture sheet, SE, light, native | `scratch/ultracode/s5/native/end/se_light_default_capture.png` |
| Crisis, malignant hyperthermia, Pro, dark, native | `scratch/ultracode/s5/native/end/pro_dark_default_or-crisis-mh.png` |
| Weekly review, Pro Max, dark, web | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/weekly-review__promax__dark.png` |
| Attending preferences, SE, light, web | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/attending__se__light.png` |
| Drug page (propofol), SE, light, web | `/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/library-drug-1__se__light.png` |
| Drug page (albuterol), SE, light, native | `scratch/ultracode/s10/shots/p1.png` |
| "Progress" and "Preferences" of session 7 | `scratch/ultracode/s6/shots/native/s7/progress.png`, `prefs.png` |

The last two show only the Touch ID prompt over a grey screen, so Progress and Preferences were **not seen** in a
native shot; what is said about them below comes from code and the ledger.

**Documents read in full:** `ops/PARITY.md`, `ops/review-pack/COMPETITORS.md`, `INVENTORY.md`, `FLOWS.md`,
`ops/v3/ROADMAP.md`, `ops/v3/fable/00-EXECUTIVE.md`, `02-MARKET-AND-CAPNOLOG.md`, `03-VISION-AND-IA.md`,
`06-FEATURES.md`, `BUILD-PACKETS/INDEX.md`, `ops/design/WIDGETS.md`, `SIRI.md`, `RECAP.md`, `ops/FEEDBACK.md`,
`ops/BATON.md`, `ops/prompts/ULTRACODE-PROGRAM.md` §1 to §3 and §7, two plan-inbox files. Headings only:
`ops/TESTFLIGHT-REVIEW.md`, `ops/design/CASE-WORKSPACE.md`. `ops/LEDGER.md`, `ops/HANDOFF.md`,
`ops/DECISIONS.md` and `ops/OWNER-REVIEW.md` were searched, not read whole.

**Caveat on the older documents.** `INVENTORY.md` and `FLOWS.md` describe the app of 13 Dec 2026, before the
UltraCode redesign. Their numbers are used only where the code still agrees.

**Open ledger rows by release tag** (`python3 scripts/finish_line.py --list`, 24 Dec 2026): 2.0: 286; 2.x: 31;
3.0-1: 34; 3.0-2: 31; 3.0-3: 29; 3.0-4: 20; later: 8; cut: 14; total 453. Most of the 286 are small ends of parsing,
names, filing and large-text layout; the feature rows among them are named in section 6.

---

## 3. Inventory: what exists, per persona, and how complete

Completeness words: **done** (built, tested, in the shots or the ledger with evidence), **built, unproven** (code
exists; a phone, a person or a live service has not confirmed it), **half** (one layer built), **off** (built or
stubbed and switched off), **none**.

"Done" here means built and tested in code. Several parent rows stay open in the ledger for a phone check or an owner
choice, not for missing function: S-004 (case page), S-005 (log sheet), S-006 (Today), S-007 (Log tab), S-089 (crisis
pages at the largest text) and S-090 (calculators).

### 3.1 The shared core (every persona)

| Feature | State | Evidence |
|---|---|---|
| Capture: one native sheet for a pasted or typed note or a board, on-device identifier check | done | `expo/features/capture/CaptureSheet.tsx`; shot `se_light_default_capture.png` ("Paste", "On-device identifier check") |
| Dictation into Capture | off (D-82: 3.0-1) | `expo/features/capture/CaptureSheet.tsx:202` |
| Case page: stages Prep, In room, Log; cited checklist in sections; tool row; depth Full, Focused, Minimal | done | `expo/features/case/caseView.ts:16-84`; shot `pro_dark_default_case-case-demo-lap-chole.png` |
| In-room stage | half: it only hides ticked lines; no clock, no keep-awake | `expo/features/case/caseView.ts:53-61`; `expo/tests/or-room.test.ts:186-187` ("No keep-awake (D-97)") |
| "In room · <case>" accessory above the native tab bar | done | `expo/components/shell/NativeShellTabs.ios.tsx:91-105` |
| OR tab: one Crisis chip first, one Display control (glove mode, OR-dim), the case now | done | ledger S-086 (`ops/LEDGER.md:384`); shot `se_dark_default_or.png` |
| Crisis: 13 protocols, ticks, pinned elapsed time, copied summary | done | `expo/app/(tabs)/or/crisis/[protocolId].tsx:453,572,290`; shot `pro_dark_default_or-crisis-mh.png` |
| Library: 664 references, alias search, tiles, favourites, recents, recent searches | done | shot `pro_light_default_library.png`; `expo/features/Discovery.tsx:399-408,460` |
| Favourites: header star on library, drug and tool pages; six on Today's foot | done | `expo/features/FavoriteIcon.tsx`; `expo/app/(tabs)/today/index.tsx:520-528` |
| Personal note per reference, searched with the page | done | `expo/features/EntryNote.tsx`; `expo/services/search.ts:101-120` |
| Search over cases as well as references | done | `expo/services/search.ts:242` (`searchCases`) |
| Search reachable from anywhere | half: Today's bar and Library only | shots `pro_light_default_today.png`, `pro_light_default_library.png`; no native search bar (`rg headerSearchBarOptions` finds none) |
| Calculators and tools with live results, formula shown, "Result to case notes" | done (row S-090 still in progress) | program units U4.6 and U4.7; `expo/features/case/DoseToNotes.tsx`; `expo/features/ToolPanel.tsx` |
| Shared patient values across tools (opt-in, memory only) | done | `expo/features/SharedValueChips.tsx`; D-108 |
| Dose arithmetic for the case weight | off until an attending's review | `expo/content/flags.ts:18-19`; D-109 |
| Face ID lock with a cover | done | `expo/features/AppLock.tsx` |
| Backup as a file, restore, CSV and JSON export, summary as PDF | done | ledger S-097; `expo/features/ExportCases.tsx`; `expo/services/export.ts:23` |
| Accounts, sync, encrypted store | off | `expo/app/account.tsx:67` ("Sign-in is not available in this version") |
| Feedback note with the build filled in | done | `expo/features/Feedback.tsx:48` |
| Welcome demo and first-run sheet | done | `expo/app/(tabs)/today/index.tsx:53-54` |
| Siri: import, de-identify, parse, "Yes, Yes, Yes" queue, golden set | half: no native source | `expo/services/siriBridge.ts:19` (`nativeSpokenSource … = null`); ledger B-29k, l, m done; B-29c to j todo (`ops/LEDGER.md:1186-1193`) |
| Widgets, Live Activity | none (memo only) | `ops/design/WIDGETS.md`; `expo-widgets` not in `expo/node_modules` |
| Home Screen quick actions, rating prompt | none (rows wait for a module) | `ops/LEDGER.md:398-399` |
| Spotlight, Handoff, share-into-Gas, context menus, link previews | none | no `Link.Preview`, `Link.Menu` or `Head` use under `expo/app`, `features`, `components` |

### 3.2 Student

| Need | What Gas gives | State |
|---|---|---|
| Understand tomorrow's case | Case page at Full depth (`expo/content/onboarding.ts:111`), 455 setups, drug and block pages | done |
| Keep a personal log (no ACGME) | Log tab in a student form (`expo/app/(tabs)/log/index.tsx:34`) | done, with a fault: the pinned button of a logged case reads "Finish the log (2 to answer)" though a student has nothing to finish (S-440, `ops/LEDGER.md:737`) |
| Learn from the case just done | Nothing after logging: no key points, no questions, no review | none (K-22, K-25 tagged 3.0-2) |
| Know what to read first | Library tiles and search; no "for your next case" row (`rg -i "next case" expo/features/Discovery.tsx` finds nothing) | none |

### 3.3 CA-1

| Need | What Gas gives | State |
|---|---|---|
| "What do I set up?" at 9 pm | Note to prepared case in three taps; MS MAIDS room list (`expo/content/caseRoom.ts:14-22`); cited checklist | done |
| A nudge to prepare | End-of-shift reminder to log (opt-in, `expo/content/shiftReminder.ts:1-6`) and a weekly filing reminder (`expo/features/FilingReminder.tsx:70,108`); nothing about tomorrow's unprepared cases | half |
| "Did I forget anything?" at 7 am | In-room stage shows what is unticked; the screen sleeps; no clock | half |
| Doses for this patient | Per-kilogram doses with a source line; the product for the case weight is switched off | off (attending review) |
| What the attending wants | Private attending card, post-log prompt, preferences as to-dos, "Text my attending" draft (`expo/features/attending/`, shot `attending__se__light.png`) | done; the row sits about three screens down the case page (S-570, in progress) |
| Log without the ACGME site | Ask-to-finish sheet, count line, toast, File now | done; live filing proved on the mock only (D-31, D-73) |
| Hand the patient over | PACU page with the admission report (`expo/content/pacu.ts:8-12`); no card built from the case | half (K-20, `ops/LEDGER.md:2099`) |

### 3.4 Senior resident (CA-2, CA-3)

| Need | What Gas gives | State |
|---|---|---|
| Two-tap logging | Repeat last, tap or hold; shortcuts; tally "× N"; wrap-up for any day | done (shots `pro_light_default_today.png`, `se_light_default_log.png`) |
| Clear a backlog | Import of a case list, older-log handling, starting totals, "already on ACGME" | done; no way to select several cases and change one detail (not found in `expo/features/log/LogLists.tsx`) |
| "Am I getting my numbers?" | Progress with deficits first, pace, straight-line forecast (`expo/content/acgme/pace.ts:1-5,42`), what fills each deficit (S-095), year picture (`expo/features/log/YearInGas.tsx:1-5`), weekly review | done; national averages blocked (D-17) |
| Reward and sharing | One milestone line in the toast (K-29a); no recap card or image | half (K-29, `ops/LEDGER.md:2109`) |
| Schedule from the calendar | Feed link, day line, attending suggestion (K-32 to K-35) | done; vendor formats unverified (K-31 blocked); schedule-aware Log and background refresh are 3.0-1 (K-36, K-41) |
| Fellowship minimums | None | none (K-10, 2.x) |
| Check Gas against ACGME's list | `ReconcileView` exists with no caller (`expo/features/filing/ReconcileView.tsx:13`; D-28a, `ops/LEDGER.md:1316`) | off |

### 3.5 Attending

| Need | What Gas gives | State |
|---|---|---|
| A role | "attending" in the profile (`expo/services/data.ts:256`), Minimal checklist depth (`expo/content/onboarding.ts:112`) | done |
| A personal log for credentialing | The same log; "Summary as PDF" export | built, unproven for this use; no date-range credentialing layout was checked |
| See a resident is prepared; correct a preference card | Nothing (needs accounts and sharing) | none (Phase F, 3.0-3) |
| CME or board reminders | Nothing | none (Anesto 3.11 has them, `ops/v3/PLAN-INBOX/2026-12-16-claude-monthly-read-december.md` §2) |

**Reading of the inventory.** The resident loop is the product and it is done. The student and the attending are
served by the reference half only. The cheapest real gain for both is small: fix S-440, add a "from this case" card
for the student, and leave attending mode (K-04) where it is tagged.

---

## 4. A resident's day against what Gas does

| Moment | What the resident does | Gas today | Gap |
|---|---|---|---|
| **Evening before** | Reads the board, texts the attending a plan, reads up | Capture, prepared case, attending card, "Text my attending" draft | No evening nudge when tomorrow has unprepared cases. The note has to be copied out of Messages by hand: there is no Share to Gas. No Lock Screen or Home Screen view of tomorrow |
| **Morning, before the case** | Sets up the room, checks doses, glances at the list with gloves on | In-room stage, OR tab, glove mode, OR-dim, tools | The phone sleeps on the anesthesia machine. Nothing shows without unlocking and opening Gas. The dose product for the case weight is off |
| **In the room** | Glances for the next unticked item; wants the elapsed time; may need a crisis card in two taps | Unticked lines, crisis in two taps, "In room" accessory | No case clock. No Live Activity or Dynamic Island. No Siri "Open malignant hyperthermia in Gas". No Home Screen long-press to Crisis |
| **End of the case** | Hands over in PACU; logs before forgetting | Ask-to-finish log, count line, toast | No handoff card. No voice path for a resident still pushing a bed ("log the same as my last case") |
| **End of the day** | Clears the day's cases, files | Wrap-up, File all ready, end-of-shift reminder | The reminder and the filing strip are inside the app; no widget shows "2 to finish, 3 ready to file" |
| **Weekly** | Checks pace, files the backlog | Weekly review, Progress, deficit guidance | No recap worth showing a co-resident. No multi-case edit for a week logged with the wrong site |
| **Before a milestone or CCC review** | Wants totals that match ACGME, a clean printout, gaps named | Progress counts fileable cases only (D-88), PDF summary, starting totals | Gas's totals have never been checked against ACGME's own list (reconciliation is off; live filing unproven). National averages are missing (D-17) |

---

## 5. Gaps against competitors

Competitor facts are from the repository's own reads of public pages, with their URLs; none was re-read in this run.

| Capability | Capnolog | Anesto | Gas | Source |
|---|---|---|---|---|
| Home Screen log widget, Lock Screen note widget | Yes | Widget, Siri, Control Center, Action Button | None | `ops/PARITY.md` §1 [S7], [S11]: https://capnolog.com/help/ , https://apps.apple.com/us/app/anesto-anesthesia-case-log/id6759203365 |
| Say a case | On-device speech and parse | Say or type; "correction" drops the last item | Typed and pasted only; Siri half-built | `ops/PARITY.md` §1; December read §2 |
| Select several cases, change one detail | Yes (1.5.6) | Not stated | None | December read §2: https://capnolog.com/changelog/ |
| Schedule month from a calendar link; call days grouped | Yes (1.5.7 to 1.5.8) | Not stated | Day line and suggestions only | same |
| Read-back into three buckets | Yes | Imports totals | View built, not connected | `ops/PARITY.md` §2 [S4]: https://capnolog.com/help/acgme-submit/ |
| National average beside each minimum | Yes | No | No (D-17) | `ops/PARITY.md` §4 |
| Encrypted iCloud backup, recovery passphrase | Yes | Automatic backup | A file the resident exports | `ops/PARITY.md` §5; December read §2 |
| A teaching line after a logged case | No | One optional pearl (3.11) | None | December read §2 |
| Fellowship minimums | Yes | Cardiothoracic, TEE log | None | `ops/PARITY.md` §4 |
| Case-specific preparation, cited | No clinical content | Pref cards | **Yes, and nobody else has it** | `ops/review-pack/COMPETITORS.md` §d |
| Crisis protocols, drugs, blocks and calculators in the same app | No | No | **Yes** | `ops/review-pack/COMPETITORS.md` §c, §d |
| On-device identifier removal, measured | Identifiers "left out" on import | Not stated | **Yes (252 of 252 on the golden set)** | `ops/review-pack/INVENTORY.md` "Features that are not routes" |

**What this says.** Gas is behind the two ACGME-focused logs on exactly the things the owner has just allowed:
surfaces outside the app and voice. It is ahead on everything inside a case. The remaining sessions should spend
their feature budget carrying the case outward, not adding a new kind of content.

The reference shelf (Master Anesthesia 4.9 from 2,024 ratings, Vargo 4.7 from 178, NYSORA 4.9 from 1,172;
`ops/review-pack/COMPETITORS.md` §c) is rated on lookup speed, and its common complaints are purchases and sign-in.
Gas answers both already (free, no account). The one lookup gap is that search is two screens, not a habit
available everywhere.

---

## 6. Interaction-level functions, one by one

| Function | State today | What V2 should do | Module |
|---|---|---|---|
| **Global search or command bar** | Engine is strong: aliases with sources, typo tolerance, cases, notes (`expo/services/search.ts:102,242`). Entry points: Today's bar and Library only | One search surface opened the same way from every tab root, with **actions as results** ("Log a case", "File 3 ready cases", "Start a case", a crisis name always first). No sixth tab (the installed router has a tab `role`, `expo/node_modules/expo-router/build/native-tabs/index.d.ts:2`, but five tabs are fixed) | none |
| **Quick actions (Home Screen)** | None; row S-100 | Four at most (iOS limit): Crisis, Log a case, Paste a case, Repeat last. Crisis opens without the lock, as in the app | `expo-quick-actions` |
| **Context menus and previews** | None. The installed router has `Link.Preview` and `Link.Menu` (`expo/node_modules/expo-router/build/link/Link.d.ts:7-10`) | Press and hold a case card: Log it, File, Repeat, Text my attending, Delete (Undo). Press and hold a library row: Favourite, Add to case, Add a note. Every action keeps a visible tap twin (VoiceOver, gloves) | none |
| **Share and export** | Text share for the attending draft, feedback and exports (`expo/features/attending/MessageAttending.tsx:69`, `expo/services/export.ts:23`); PDF summary | Add the recap image; a "Share this page's source line" is not needed | none, or `expo-sharing` if the image spike fails |
| **Share into Gas** | None | Select a note in Messages or Notes, Share, Gas: Capture opens with the text, through the same identifier check | `expo-sharing` (receiving is marked experimental) |
| **Widgets** | Memo only | Small and Lock Screen accessory: next case time and count, to finish, ready to file. Counts only by default | `expo-widgets`, `@expo/ui` |
| **Live Activity** | Memo only | "Case in room", elapsed clock, "n of m". Never a drug, dose or prompt; no red | same |
| **Timers** | Crisis pages have a pinned elapsed time, "not a dosing alarm" (`expo/app/(tabs)/or/crisis/[protocolId].tsx:453`). A case has none | One case clock started by entering In room. Named count-up clocks need a decision (section 9) | none |
| **Handoff card** | Content only | A read-aloud outline from the case, nothing stored | none |
| **Favourites** | done | Add favourites to the widget's medium size later; nothing in V2 | none |
| **Personal notes** | Per reference page, searched; local institution notes in Preferences (`expo/app/(tabs)/today/about.tsx:377`) | A single "My notes" list in Library (the notes exist; there is no place that lists them). Small | none |
| **Recents** | Recently opened and recent searches in Library | Show the same recents in the search surface; nothing else | none |
| **Spotlight** | None | Comes with the Siri work if entities are indexed through App Intents. **Not verified** which API the local module should use; Expo Router's `Head` documents Handoff only and needs a web domain (https://docs.expo.dev/router/advanced/apple-handoff/) | local module |
| **Siri and Shortcuts** | TypeScript half done | The native half: Log, Repeat last, Open, Count | local Expo module (Swift App Intents) |
| **Keep-awake** | In the binary (`expo/node_modules/expo-keep-awake` 58.0.4), forbidden by a test | On while In room is in front and on crisis pages | `expo-keep-awake` declared |
| **Rating prompt** | None; row S-101 | Once, after the tenth filed case | `expo-store-review` |

---

## 7. Ranked candidates

Ranked by gain to a resident in a day, times how much already exists, over effort. Effort: **S** one unit (a round),
**M** two or three units, **L** a session. "Decision" names what the item touches; "needs owner decision" is written
where an existing decision would have to change.

### 7.1 Finish what is half-built

| # | Item | Who | Why it matters | What exists | Effort | Native | Privacy or clinical risk | Decision | Where |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **In room becomes a real mode**: a case clock started on entering In room, screen kept awake, larger rows, the accessory shows the clock | CA-1, seniors | The phone on the machine is the moment Gas is looked at most and it sleeps today | Stage and view (`caseView.ts:53-61`), accessory (`NativeShellTabs.ios.tsx:91-105`), OR-dim, glove mode | S to M | `expo-keep-awake` declared (already in the binary) | The clock is elapsed time only, with the crisis page's own words ("not a dosing alarm"). One new stored value, a start time: not an identifier | D-97 (module asked at the pause, default yes); D-05; rewrite `or-room.test.ts:186-187` by the table procedure, not by deleting it | **V2** |
| 2 | **Search everywhere, with actions** | All | Lookup speed is what the reference apps are rated on; Gas's engine is hidden on two screens | `services/search.ts`, `features/Discovery.tsx` (1,014 lines), recents, favourites | M | none | Recent searches already hold no patient details (`Discovery.tsx:377`) | D-61: a new header control on Plan and Log would add one control to a tab-root fold. A pull-down or the existing Today bar adds none. If a control is wanted on tab roots: **needs owner decision: D-61** | **V2** |
| 3 | **Siri and Shortcuts, native half** (B-29c to j): Log in Gas, Log the same as my last case, Open … in Gas, How many … | All, hands busy | Capnolog and Anesto both have voice; Gas has the tested inbox and no way in | Inbox, review queue, 55-phrase golden set (53 to 55 of 55 per field), memo with Apple facts | L | A local Expo module in Swift, a config plugin, the App Group | Speech reaches Apple before Gas can remove a name (`SIRI.md` §3, accepted in D-39). Log, Repeat and Count require the phone unlocked. "Open" never speaks a computed dose (D-14) | D-39 (built as decided); tag moves from 3.0-1 to 2.0: part of the lifted freeze | **V2** |
| 4 | **Home Screen and Lock Screen widget** (K-01): next case, to finish, ready to file | All | The day's state without opening the app; both rivals have one | `WIDGETS.md` (data path, App Group, lock rules), the count functions the Log tab uses | M | `expo-widgets`, `@expo/ui`; a second signed target | Lock Screen exposure. Counts only by default; titles opt-in and never when the app lock is on; snapshot zeroed on erase | D-97; `WIDGETS.md` §8 storage choice (a), (b) or (c), default (a); threat-model row first | **V2** |
| 5 | **Live Activity for the case in the room** (K-03) | CA-1, seniors | The glance in the room with no unlock | Item 1's clock, item 4's target | M, after 1 and 4 | same | A clock and "n of m" only. No drug, dose or prompt (D-05), no red (D-60). The system ends it at 8 hours (`WIDGETS.md` §5); the words must not promise more | D-05, D-60, D-97 | **V2** |
| 6 | **Handoff card** (K-20) | CA-1, seniors | The one daily task of the case Gas does not touch | PACU page's admission report (`content/pacu.ts`, Barash 9e ch 54), the case record, the copied-summary pattern on crisis pages | S to M | none | Read aloud and discarded: nothing stored, nothing sent, built from de-identified fields. Its outline is existing cited content; no new clinical statement | K-20 is on the 2.0 finish line already (D-95) | **V2** |
| 7 | **Recap card and share image** (K-29) | Seniors, all | The owner's own request (9 Dec 2026); the only "shareable" thing Gas would have | `RECAP.md` (privacy rules, ten tests), milestones, `YearInGas` | M | none if `react-native-svg` `toDataURL` works on SDK 58 (**not verified**, `RECAP.md` §6); otherwise `react-native-view-shot` | The fold rule (a category under 3 becomes "Other"), no date, site or attending on the image, exact preview before the share sheet | `RECAP.md` §8 choice (a), (b) or (c) is still unanswered | **V2**, card first |
| 8 | **Quick actions and rating prompt** (S-100, S-101) | All | Two taps to Crisis from the Home Screen; ratings are 2 today | Rows with close tests | S each | `expo-quick-actions`, `expo-store-review` | Crisis from a cold start must not wait for Face ID (crisis is never gated). The rating prompt is not shown in TestFlight installs (https://docs.expo.dev/versions/latest/sdk/storereview/) | D-97 (both default no at the pause; the new answer allows them) | **V2** |
| 9 | **Library pages and the small batch** (U6.1 with M-12, U6.2 with S-094) | Students, all | Overflow units that never ran: block pages lead with the image, add-to-case leaves the reading path, a searchable block chooser, buttons on dead ends | Rows, `DeepDive`, `EvidenceBadge`, glance chips with a blind set | M | none | No clinical string changes (the close test says so); D-86 holds on drug pages | none | **V2** |
| 10 | **Persona ends**: S-440 for students; S-570 (the attending's preferences reachable from the name at the top) | Students, CA-1 | Two visible faults on features that are otherwise done | Rows | S | none | none | GAS2-S7-6 for S-570 | **V2** |
| 11 | **Dose for the case weight** (S-098) | CA-1 | The most asked-for arithmetic, already built | Feature, weight-basis map, tests | none (a review) | none | Clinical: stays off until the attending's review is recorded | D-109; owner list rank 14 | **V2 if the review arrives**; no build work |
| 12 | **Reconciliation against the ACGME list** (D-28a) | Seniors | The only honest answer to "do my totals match ACGME?" | `ReconcileView`, import row logic | M | none | Needs the live form verified first (D-31) and a consenting resident (D-73) | D-13, D-73 | **2.x** |
| 13 | **Accounts, encrypted store, sync** (Phase C, 12 of 41) | All | New phone, lost phone | Supabase auth code, account screen (off) | L | encrypted database (D-60 FR6) | Key recovery needs an independent review (`ROADMAP.md` §4) | GAS2-34 (email code), GAS2-PROD-2 | **2.x** |
| 14 | **Dictation in Capture** (E-06a) | Planners | Rivals have it | Field, rules parser, golden set | M | a speech module | Audio to text on device; the owner chose to wait for quality | **needs owner decision: D-82** | **3.0-1** |

### 7.2 New

| # | Item | Who | Why it matters | What to build on | Effort | Native | Privacy or clinical risk | Decision | Where |
|---|---|---|---|---|---|---|---|---|---|
| 15 | **Tomorrow brief**: one opt-in evening notification, "3 cases tomorrow, 1 not prepared" | CA-1, planners | The nudge to prepare is the missing half of the reminder pair | `expo-notifications`, `content/shiftReminder.ts`, the Plan model | S | none | Counts only, names no case (as the shift reminder, D-07); off by default | F07 is tagged 3.0-1; lifted | **V2** |
| 16 | **Press-and-hold menus and previews** on case cards and library rows | All | The quickest way to make lists feel native, and it removes trips into a page for one action | `Link.Preview`, `Link.Menu` in the installed router; existing actions (log, file, favourite, add to case) | S to M | none | Every action keeps a tap twin; none on crisis pages | none | **V2** |
| 17 | **Select several cases, change one detail** | Seniors with a backlog | Capnolog 1.5.6 has it; a week logged at the wrong site is 20 edits today | Case editor sheet, `caseChange.ts`, undo receipts | M | none | A filed case is never changed in bulk (rule 13 of filing: an edited filed case is "changed", not refiled) | Named in the program's Overflow, so inside scope | **V2** |
| 18 | **Learned templates**: after three like cases, "Save as your usual?" | Seniors | Zero-typing logging without building a template | Templates, `repeat.ts`, known names | S to M | none | Templates hold no notes or patient values (`ROADMAP.md` durable decisions) | Named in Overflow | **V2** |
| 19 | **"From this case"**: after logging, up to three cited key points from the case's own setup page, with "Read more" | Students, CA-1 | The only learner feature a student gets after the case; Anesto ships one pearl | Setup key points (M-12, in progress), the 34 curated setups, the toast and receipt | M | none | Existing cited content only, no model, no new clinical text; shown only where a curated point exists. Not on crisis pages | K-22 is tagged 3.0-2: on the short list only if the owner names it | **V2 stretch** |
| 20 | **"For your next case" row** at the top of Library and in search | Students, CA-1 | 03 §4.1 planned it; one tap from Library to the pages tomorrow needs | `caseTools`, the case's linked pages (`content/caseNow.ts` W-21) | S | none | none | D-61: the row adds controls to Library's fold; build it below the tiles or record the miss | **V2** |
| 21 | **Share into Gas** | Planners | Removes the copy-and-paste between Messages and Gas | Capture, `+native-intent.tsx`, the identifier check | M | `expo-sharing` ~58.0.25 with `ios.enabled`, an extension bundle ID and the App Group | The docs call receiving "experimental" and say the iOS path opens the main app from the extension, "which Apple doesn't officially support" (https://docs.expo.dev/versions/latest/sdk/sharing/). Shared text waits in the App Group until Gas opens: threat-model row, short life, same check before anything is kept | F12 tagged 3.0-1 | **V2 only if a one-day spike passes**; else 3.0-1 |
| 22 | **Emergency procedure cards beside the crisis list** (K-17) | All | Four cards (cricothyrotomy, pericardiocentesis, needle thoracostomy, IO) already exist as setups and are not where a crisis is looked for | Existing pages; the one crisis list of 13 | S | none | Placement only; no wording change. The crisis page pins and "13 of 13 within 2 taps" must hold | TESTFLIGHT-REVIEW item 104 asked the owner (ledger K-17); no answer was found in this read | **V2 if the owner says yes** |
| 23 | **"My notes" list and a What's new sheet** | All | The notes exist with no index; an update that changes the look should say so once | `content/entryNotes.ts`; the uncommitted `expo-updates` change in the working tree | S | `expo-updates` (already being added; see open questions) | none | K-30 for updates | **V2** |
| 24 | **Named count-up clocks in the room** (for example a tourniquet clock) | Seniors | Asked for in every OR app; cheap once item 1 exists | Item 1 | S | none | A clock that alerts is a directive on a time-critical path (06 §3 rules out "drug or redose alarms") | **needs owner decision: D-05** if any alert is wanted; a silent clock does not | **3.0-1** unless the owner asks |

### 7.3 Looked at and left out

| Idea | Why not now |
|---|---|
| Case event marks (induction, incision, emergence times) | It starts to be an anesthesia record: regulatory surface and a pull toward patient detail (D-05, D-07) |
| A chat assistant | 06 §3; distrusted when agreeable; hard to hold to D-05 and D-09 |
| Review deck, Anki export, likely questions (K-06, K-25) | New clinical text at volume needs checking against sources and the final attending review (D-93); 3.0-2 |
| Laryngospasm and hyperkalemia crisis cards (K-18) | New crisis content; needs cited drafting and an attending; 3.0-2 |
| Board photo (K-28), voice in the room (K-26), voice debrief (K-19) | Camera and speech modules with their own golden sets; 3.0-1 |
| Fellowship minimums (K-10), attending mode (K-04) | Need ACGME tables read and cited per fellowship; 2.x and later |
| Schedule-aware Log, feed reminder, background refresh (K-36, K-37, K-41) | Vendor feed formats are still unverified (K-31 blocked) |
| Alternate app icons (K-43) | Waits for the icon art (K-39) |
| Apple Watch, iPad, Android, program side | Tagged later or cut; nothing in V2 depends on them |

---

## 8. What to put in V2, in what order, and why

**The named short list for the lifted freeze (14 items):** 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 16, 17, 18, with 19 and
21 as stretch and 20, 22, 23 as fill-ins when a round has room.

| Group | Items | Sessions (estimate) | Why together |
|---|---|---|---|
| **A. The room** | 1 In-room mode, 6 Handoff card, 16 menus and previews, 10 persona ends | 1 | No new signed target. Everything is JavaScript plus `expo-keep-awake`, so it can be gated on the web export and the simulator at once |
| **B. Find and finish** | 2 Search with actions, 9 Library pages and small batch, 17 multi-case edit, 18 learned templates, 15 Tomorrow brief, 20, 23 | 1 to 2 | All on existing stores; no native code |
| **C. Outside the app** | 8 Quick actions and rating, 4 Widget, 5 Live Activity, 3 Siri, 21 Share (spike first) | 2 | One App Group, one extra signed target for widgets, one local Swift module. Built on a branch that is not merged until one EAS build with the extension succeeds (`WIDGETS.md` §8) |
| **D. Reward** | 7 Recap card and image, 19 From this case | 1 | Both sit on the log receipt and the weekly review; both need their privacy tests written first |

Order: A, then B, then C, then D. A and B change no native configuration, so they can be tested on the current
development build while C's first build waits for the owner's Apple sign-in. C must land before the last proof
session, because a widget and a Live Activity need their own phone sitting (`WIDGETS.md` §8 owner step 4).

**Why these and not the 2.x items.** Items 12 to 14 each wait on something a session cannot produce: a live filing
with a consenting resident, an email provider set up by the owner, a decision the owner made nine days ago. Building
their screens now would add surfaces that cannot be proved. The V2 list, by contrast, is provable on a simulator and
one phone.

**Why Siri is in V2 despite its size.** It is the largest item, but its risky half (parsing, review, accuracy) is
done and measured. The native half is a thin intent that writes text to the App Group. It shares that group with the
widget, so doing both in one build train costs one credentials step, not two.

### Feature modules for the build train

| Module or target | For | State today | Source |
|---|---|---|---|
| `expo-keep-awake` ~58.0.4 | In room, crisis pages | In `node_modules` transitively; not declared | https://docs.expo.dev/versions/latest/sdk/keep-awake/ |
| `expo-quick-actions` | Home Screen actions | Not installed; a community package with a config plugin and an `expo-router` hook; iOS shows at most four actions | https://expo.dev/blog/expo-quick-actions |
| `expo-store-review` ~58.0.3 | Rating prompt | Not installed; no config plugin needed | https://docs.expo.dev/versions/latest/sdk/storereview/ |
| `expo-widgets` 58.0.34 with `@expo/ui` | Widget, Live Activity | Not installed; adds a second signed target and an App Group | `ops/design/WIDGETS.md` §1 to §3; https://docs.expo.dev/versions/latest/sdk/widgets/ |
| Local Expo module, Swift App Intents | Siri, Shortcuts, Spotlight | Not written | `ops/design/SIRI.md` §5, §6; https://developer.apple.com/documentation/appintents |
| `expo-sharing` ~58.0.25 (receive) | Share into Gas | Not installed; receiving is experimental | https://docs.expo.dev/versions/latest/sdk/sharing/ |
| `expo-updates` ~58.0.25 | Fixes between builds (K-30) | In the uncommitted working tree (`expo/package.json`, `expo/app.json`) | `git diff` at the start of this run |

Modules for look and motion (gestures, glass, blur, haptics) are outside this report. One fact for whoever plans them:
`expo-glass-effect` 58.0.6 is already in `expo/node_modules`.

---

## 9. Decisions each item touches

| Decision | Items | What must hold, or what must be asked |
|---|---|---|
| D-05 (no directive on a time-critical screen) | 1, 5, 24 | Clocks show elapsed time and never alert. An alerting clock: needs owner decision |
| D-07 (no patient identifiers) | 3, 4, 5, 7, 15, 21 | Counts by default outside the app; titles only after the on-device check and an opt-in; nothing when the app lock is on |
| D-12 (v1 content verbatim) | 22 | Placement only; parity test unchanged |
| D-13 (filed only after read-back) | 4, 7 | "Ready to file" and "filed" on a widget or recap come from the same functions as the Log tab |
| D-51 (no model or vendor names) | 2, 19 | Search actions and "From this case" use no model; nothing new to label |
| D-60 (colour meaning; module by module) | 4, 5, 7 | No red on a widget, Live Activity or recap; no purple |
| D-61 (budgets never raised) | 2, 20 | Add no control to a tab-root fold, or record the miss; a header search control on tab roots needs owner decision |
| D-74 (one Crisis chip) | 8 | A Home Screen Crisis action is outside the app's screens, as `WIDGETS.md` §6 reads D-74; say so in the row |
| D-75 (case tools directly reachable) | 1 | The in-room clock must not push the tool row down |
| D-82 (dictation in 3.0-1) | 14 | Unchanged unless the owner reopens it |
| D-86 (dose source line, nothing behind a fold) | 9, 16 | A preview or menu on a drug row is a shortcut, never the only way to a dose |
| D-97 (modules) | 1, 3, 4, 5, 8, 21 | Superseded for the named modules by the owner's new answer; record it under the next free D-number with his words |
| Crisis page rules (pins, no haptics, nothing loops) | 1, 16, 19, 22 | Keep-awake is the only change on a crisis page; the pins test stays byte-identical |

---

## 10. Outside sources read in this run (24 Dec 2026)

| Claim | URL |
|---|---|
| `expo-sharing` can receive shares on iOS and Android; experimental; plugin options; ~58.0.25 | https://docs.expo.dev/versions/latest/sdk/sharing/ |
| `expo-store-review` API; `isAvailableAsync` is false for TestFlight installs; ~58.0.3; no plugin | https://docs.expo.dev/versions/latest/sdk/storereview/ |
| `expo-keep-awake` API and tags; ~58.0.4; no plugin or permission | https://docs.expo.dev/versions/latest/sdk/keep-awake/ |
| Expo Router `Head` supports Handoff (`expo:handoff`) and needs associated domains and an `https` origin; the page does not mention Spotlight | https://docs.expo.dev/router/advanced/apple-handoff/ |
| `expo-quick-actions`: static (iOS) and dynamic actions, router hook, SF Symbol icons, four actions at most on iOS | https://expo.dev/blog/expo-quick-actions |

**Not verified in this run.**
- Apple's Live Activities and App Store review pages returned a title only. The 8-hour limit is taken from
  `ops/design/WIDGETS.md` §5 (read 17 Dec 2026). The "three prompts in 365 days" limit for the rating dialog is from
  memory and is not cited.
- No competitor page was opened; competitor facts are the repository's reads of 28 Nov, 12 to 13 Dec and 16 Dec 2026.
- Whether `react-native-svg` `toDataURL` works on SDK 58 with the new architecture (`RECAP.md` §6 says nobody has run it).
- Which App Intents API should index library pages for Spotlight, and whether it works from a local Expo module.
- Whether EAS can register the App Group with an API key alone (`WIDGETS.md` "Not confirmed").
- Progress and Preferences were not seen in a native screenshot (the two session 7 files show the Touch ID prompt).
- Effort sizes are estimates; no item was prototyped.

---

## 11. Open questions for the owner

1. **The short list.** Are the 14 items of section 8 the named list for the lifted freeze? Default if nothing is
   said: groups A and B only (no new signed target), and C waits.
2. **Widget storage** (`WIDGETS.md` §8): (a) counts only, (b) opted-in titles too, (c) a custom extension that shows
   nothing while locked. Default (a).
3. **Recap** (`RECAP.md` §8): (a) card and image, (b) card only, (c) not in 2.0. Default per the memo: not built.
4. **"From this case" (item 19).** It is tagged 3.0-2. In V2 for the 34 curated setups only, or left? Default: left.
5. **Emergency procedure cards beside crisis (item 22).** Yes or no. Default: no change.
6. **Search on tab roots.** A pull-down (no new control) or a header control on Plan and Log (one more control against
   a budget that is never raised, D-61)? Default: pull-down and the Today bar.
7. **Share into Gas.** Accept an API the Expo docs call experimental, after a spike? Default: spike, then decide.
8. **Clocks that alert** (item 24). Default: none; silent clocks only.
9. **The uncommitted change in the working tree.** `expo/package.json` adds `expo-updates` and `expo/app.json` adds
   `runtimeVersion` and `updates`. The same diff repeats four Android `blockedPermissions` entries. Whose change is
   it, and should a session commit it with the build train? Until answered, no session should stage it.

## 12. Files this report leans on

- `/Users/viren/Developer/Gas-TestFlight/ops/design/WIDGETS.md`, `SIRI.md`, `RECAP.md`
- `/Users/viren/Developer/Gas-TestFlight/ops/v3/fable/06-FEATURES.md`, `02-MARKET-AND-CAPNOLOG.md`, `03-VISION-AND-IA.md`
- `/Users/viren/Developer/Gas-TestFlight/ops/v3/PLAN-INBOX/2026-12-16-claude-monthly-read-december.md`
- `/Users/viren/Developer/Gas-TestFlight/ops/prompts/ULTRACODE-PROGRAM.md` (§7 units and Overflow)
- `/Users/viren/Developer/Gas-TestFlight/expo/features/case/caseView.ts`
- `/Users/viren/Developer/Gas-TestFlight/expo/components/shell/NativeShellTabs.ios.tsx`
- `/Users/viren/Developer/Gas-TestFlight/expo/services/siriBridge.ts`, `search.ts`
- `/Users/viren/Developer/Gas-TestFlight/expo/features/Discovery.tsx`
- `/Users/viren/Developer/Gas-TestFlight/expo/content/flags.ts`, `pacu.ts`, `shiftReminder.ts`, `onboarding.ts`
- `/Users/viren/Developer/Gas-TestFlight/expo/tests/or-room.test.ts`
