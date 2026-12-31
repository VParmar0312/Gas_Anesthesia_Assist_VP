# What needs the owner (29 November 2026, second update)

Every open question and decision for the owner in this repository. **Nothing here is shown in the product.** Each item
says where it lives, what the choice is, and what happens if nothing is decided. When the owner answers, move the item
to `ops/DECISIONS.md` (with the date and his words) and delete it here. (studio-hq is retired, D-94; this file is the only copy.)

Grouped by what the owner has to do. Newest first within each group. Answered on 29 Nov 2026 and moved to
`ops/DECISIONS.md`: GAS2-01 (D-11), GAS2-02, GAS2-09, GAS2-10 (D-12, D-14), GAS2-03 and GAS2-04 (D-13), GAS2-06 (D-15),
GAS2-11 provider (D-16), GAS2-16 (D-17). Answered later on 29 Nov 2026: GAS2-11 cost ceilings and AI scope (D-21–D-24),
GAS2-14 names before launch (D-25), GAS2-15 build tooling (D-26, ADR-004). Answered 30 Nov 2026: GAS2-21 (D-27, the owner
stays the account holder). Answered 30 Nov 2026 (third and fourth runs): GAS2-C3 (D-29); GAS2-C2 reopened for a pediatric anesthesiologist (D-30 supersedes D-28), GAS2-22 (ASRA PDF in the Drive).
Resolved 30 Nov 2026: GAS2-C1 (the ACGME minimums, corrected in D-04/D-42 with the PR
citation). GAS2-15 and GAS2-20 are in progress on the owner's side (later this week, D-36). Answered 1 Dec 2026: GAS2-23 (D-33, merged to `main`), research rows (D-34), TestFlight review approach (D-35). Answered 1 Dec 2026 (twenty-third run): GAS2-24 (D-37 environment, D-38 PONV PDF). Answered 3 Dec 2026 (thirty-fourth run): GAS2-26 (D-39, Siri takes free text). Nothing open blocks building.

---

**Answered 15 Dec 2026 (run 139), moved to `ops/DECISIONS.md` D-66 to D-84:** GAS2-S041-1, GAS2-S008-1, GAS2-FB-1, GAS2-S020-1, GAS2-CAL-3, GAS2-AI-1, GAS2-DICT-1, GAS2-FILE-1, GAS2-PROD-1, GAS2-ZDR-1, GAS2-C31-1, GAS2-C14-1, GAS2-C08-1, GAS2-C08A-1, GAS2-C19-1, GAS2-C28-1, GAS2-CL-1, GAS2-ICON-3, GAS2-S004-2, GAS2-S005-1. Open: GAS2-34 (sign-in email: Supabase now requires custom SMTP to edit templates; see the SMTP item below), GAS2-S007-1 (clarification asked), D-31 (after V2 is complete, D-73).

**GAS2-PROD-2: set up gas-prod before any production build (L-27).** `expo/eas.json`'s production profile now points at gas-prod (D-68), but gas-prod has none of Gas's migrations, functions or Anthropic key yet, so a production build would fail sign-in and suggestions. TestFlight testing uses the new `testflight` profile on gas-dev and is not affected. Choices: (a) a session applies the 10 migrations (checking afterwards that `cron.job` holds `gas-purge-delinked-usage`, C-08c) and deploys case-build and delete-account to gas-prod with the saved access token, and you add gas-prod's Anthropic key as an Edge Function secret in the dashboard; (b) you do it all by hand. Recommended: (a), just before the App Store submission. Default if nothing is decided: nothing is done to gas-prod, and only `testflight` builds are made.

## The pause after Build A: what to look at and what to decide • written 31 December 2026

Build A is the next big test build. It is made after session K1 (typed text and privacy). When it is on your phone, look at it
for 15 minutes, then answer below. Session K2 (filing and storage) can run meanwhile. Session C4 (Today and capture) waits for your
word. Anything you do not mention takes its default.

Codes in brackets are search words. GAS2-… is an older question in this file, S-… a row in `ops/LEDGER.md`, D-… a decision in `ops/DECISIONS.md`.
"Needed by" names the session that builds the answer. What was built since the last TestFlight build has been seen on simulators and in a browser only, never on a phone.

**Reply to paste** (the letters are the defaults; change what you want. P17 has no default that can ship: P17a is what I recommend):

```text
P1a P2a P3a P4a P5a P6a P7a P8a P9a P10a P11a P12a (credit) P12a (small pictures) P13a P14a P15a P16a P17a P18a P19a P20c P22a P23a
P21 engine: (numbers, or "not measured")
```

### Crisis

**P1. The Crisis button on Today and OR.** Where: `expo/features/CrisisChip.tsx:19`, drawn on Today and at the top of OR.
- Choices: (a) as now, a pale rose button; (b) a filled row, which stands out more.
- If you say nothing: (a). A test holds today's look (`expo/tests/crisis-chip.test.ts:16`). It stays one button on each screen either way (D-74).
- Needed by: C4 for Today, C5 for OR.

**P2. The Crisis button on sheets.** Where: four sheets on the iPhone draw it solid red: Start a case, Starting totals, Wrap up and About your training
(`expo/app/_layout.tsx:60`, `:75`; `expo/features/CaseEditorSheet.tsx:518`). The other sheets, such as the log sheet, already draw it pale rose.
- Choices: (a) solid red on those four, as now; (b) pale rose there too, as in the bar at the top of a page.
- If you say nothing: (a). A test holds it (`expo/tests/editor-layout.test.ts:155`).

**P3. "Action acknowledged (clinical reassessment still required)".** Where: every step of a crisis page (`expo/app/(tabs)/or/crisis/[protocolId].tsx:441`).
- Choices: (a) under every step, as now; (b) once above step 1 and beside the clock.
- If you say nothing: (a). Needed by: C9.

**P4. Cautions beside their steps, and the word "Next".** Where: the cautions stand after the last step (same file, line 455).
- Choices: (a) neither; (b) only the word "Next" on the first step without a tick; (c) both.
- (b) and (c) need an attending's look first. (c) also changes the order of clinical statements, which your decision D-129 rules out for the crisis
  redesign. Choosing (c) means changing D-129.
- If you say nothing: (a). Session C9 then marks the first open step with a grey mark and no word. Needed by: C9.

**P5. Crisis pressed while a sheet slides (new, found in session C3).** Where: every sheet the iPhone draws (S-899). iOS gives no app any touch while a
sheet slides: 601 ms coming up and 528 ms going away, measured on an iPhone SE simulator. A new press on Crisis in that time is lost; a second press works.
- Choices: (a) keep the slide, as other iPhone apps do; (b) Gas's sheets come and go at once, without a slide.
- If you say nothing: (a), and the lost half second stays.

### Calculators

**P6. The caution above the inputs.** Where: every tool page of 2.0 (`expo/features/ToolPanel.tsx:250`). At the largest text size on an iPhone SE you scroll past several
screens of caution before the first input (GAS2-S9-17, S-423).
- Choices: (a) leave it; (b) at large text sizes only, a button above the caution that goes to the first input; (c) the caution under the inputs.
- If you say nothing: (a). Needed by: C9.

**P7. How many digits a result shows.** Where: every tool page of 2.0 (`expo/content/tools.ts:170`). Up to six digits now, for example BMI 24.2215 (GAS2-S4-2, S-194).
- Choices: (a) keep them; (b) round what is shown and leave the calculation alone; (c) a rule for each tool, set with an attending.
- If you say nothing: (a). The unit that would change it (C9.7) is blocked until you answer.

### Look and feel

**P8. Rounded digits on dose lines.** Where: drug pages and other dose lines. Counts on Today, Plan, Log, the case page and weekly review are rounded already;
doses are not (`expo/constants/theme.ts:133`).
- Choices: (a) no; (b) yes. If you say nothing: (a).

**P9. A soft tap in the hand for each checklist tick.** Where: checklists, never crisis pages (`expo/utils/hapticRules.ts:11`). A finished section already gives a light tap.
- Choices: (a) none for a single tick; (b) a soft one. If you say nothing: (a).

**P10. Long page titles at the largest text sizes.** Where: every page title (GAS2-U16-1, then GAS2-C1-2).
- Choices: (a) a title with a very long word is drawn smaller so that the word stays whole, never under 30 pt (built); (b) full size, and the word may split.
- If you say nothing: (a). Four titles still split on an iPhone SE at the largest size (S-857).

**P11. Plan when cases are planned.** Where: the dark "Start a case" card at the top of Plan (`expo/app/(tabs)/plan/index.tsx:327`).
- Choices: (a) the card stays on top; (b) the days lead, and the card shows only when nothing is planned.
- If you say nothing: (a). Needed by: C5.

**P12. Pictures on nerve block pages.** Two questions. Where: `expo/features/BlockImages.tsx:266` and `:374`.
- The credit line: (a) under each picture, as now; (b) one for all pictures on a page. Small pictures in lists: (a) none, as now; (b) add them.
- (b) for the credit changes your decision D-40, which says each picture keeps its author credit.
- If you say nothing: (a) for both. Needed by: C8.

**P13. The number on the Log tab (cases ready to file).** Where: `expo/components/shell/NativeShellTabs.ios.tsx:144`. iOS draws it red, but in Gas red
means crisis or delete (D-60).
- Choices: (a) keep red; (b) grey-blue; (c) teal; (d) no number on the tab, the count inside Log instead.
- If you say nothing: red stays. A colour looks possible: the installed library has a setting for it
  (`expo/node_modules/expo-router/build/native-tabs/types.d.ts:281`). Nobody has tried it on a simulator or a phone.

**P14. A tab bar that shrinks as you scroll.** Where: Library and Log (`expo/components/shell/NativeShellTabs.ios.tsx:99`).
- Choices: (a) never; (b) on those two. If you say nothing: (a). With (b), iOS could move the "In room" line into the bar.

### Words and places

**P15. "What Dr A prefers" on the case page.** Where: about three screens down (`expo/features/case/CaseSetupList.tsx:71`; GAS2-S7-6 part 1, S-570).
- Choices: (a) leave it; (b) move it up, which adds a control to a page already over its limit.
- If you say nothing: (a). Session C10 plans to open the same page from the attending's name at the top.

**P16. Three airway tools with almost the same name.** Where: the Tools list (S-197): "Airway assessment before induction" (`expo/content/tools.ts:1820`),
"Airway & OSA assessment" (`expo/content/catalog.ts:852`) and "Airway assessment" (`expo/content/appstore/library.ts:117`).
- Choices: (a) keep the names; (b) session C9 proposes clearer names and you approve them. The third is from version 1.0.0, whose text does not change
  without your word and a source (D-12).
- If you say nothing: (a), three near-twins in one list.

**P17. The card that asks before a plan goes to the AI.** Where: `expo/content/aiConsent.ts:55` (GAS2-S8-1, S-549). It says the text goes "as you accepted it on the
review screen". A pasted plan has that screen; the plan form does not.
- Choices: (a) correct the words and ask everyone once more (recommended); (b) correct them without asking again; (c) add the review step.
- If you say nothing: the card stays wrong for the plan form, and it must not reach the App Store like that.

**P18. Erase without an account.** Where: the Account page, the only place that offers it (`expo/app/account.tsx:130`; GAS2-S8-3, S-551).
- Choices: (a) as now: erase is offered only while you delete an account, so without one you delete the app; (b) add Erase to Preferences, Data, for everyone.
- If you say nothing: (a). Needed by: C10.

**P22. A ticked checklist line in the room.** Where: the case page while the case is in the room (S-924, item 26 of the old S-888).
- Today a ticked line leaves the list at once, so you never see its tick there. Choices: (a) as now; (b) it stays a moment, ticked, then leaves.
- If you say nothing: (a). Needed by: C5.

**P23. The keyboard in Library.** Where: Library, search (S-924, item 105 of the old S-888).
- Leave Library with the keyboard up and it is up again each time you come back. Choices: (a) as now; (b) Gas puts it away as you leave the tab.
- If you say nothing: (a). Needed by: C8.

### Updates sent to tester phones

**P19. Should updates be signed?** Where: `ops/guides/TESTFLIGHT-LOOP.md:113`. A signature lets a phone refuse an update that did not come from you. It needs a paid Expo plan; the price
was not looked up.
- Choices: (a) unsigned, for tester builds only; the App Store build takes no updates (D-142); (b) signed.
- If you say nothing: (a). Settle it before anyone else gets a build.

**P20. The Expo sign-in on this Mac.** While you are signed in, any program here could send an update to tester phones (GAS2-C0A-1, S-825).
- Choices: (a) sign out after each build and each update; (b) a rule in the coding tool that blocks the update command, which you set; (c) rely on the written rule.
- If you say nothing: (c).

### To measure

**P21. Which motion engine ships (D-133).** Where: Preferences, "About Gas: version and image credits" shows the launch times and the memory. The session prepares two updates of one commit; you publish them.
- For each, first the present engine and then the newer one: publish, open Gas twice, then force-quit and open it ten times. Note the middle launch time and the memory.
  Keep the app lock the same throughout.
- The newer one ships only if launch is at most 100 ms slower, memory at most 25 MB higher, the code at most 1.2 MB larger, and all checks pass on both.
- Known so far (row T-C3.1): the code is 1.08 MB larger and memory 3 to 5 MB higher. Launch on simulators: SE 1,064 against 1,085 ms; 17 Pro 1,133 against
  1,264 ms, which is 131 ms and over the limit, but a second 17 Pro set went the other way. So the phone decides.
- If you say nothing: the present engine ships. It is a complete product.

### To look at in the 15 minutes

- Crisis from every tab and from a sheet; Face ID and the app switcher; sheets with the keyboard up; how taps and swipes feel; VoiceOver on one case and one crisis page.
- The new page colours, light and dark. You approved them on the condition that you judge them in Build A (D-135).
- The eight points of GAS2-C1-8. Two are questions: should the tint return to the heads of amber and rose boxes, and should Gas follow the iPhone's
  Increase Contrast setting? If you say nothing: both stay as they are.
- The five tab icons (GAS2-C2-3). If you say nothing: they stay.

### Not asked, because it is settled

- **Case titles in widgets: counts only.** The plan would ask only if the test of widgets passed for titles. It did not: hiding a title on a locked phone was never shown, and the
  title stayed readable in the shared storage (`ops/spikes/c0b/S7.md:23`, `:78`; D-141).
- **Crisis list and crisis titles at the largest text** (GAS2-S4-4): answered by D-137.
- **When the first live ACGME filing happens:** after session C7 (D-145).
- **The fourteen points approved with the plan** are D-132 to D-145. Three leave something for this pause: the colours (D-135), signing (D-142), the engine (D-133).

## From craft session C2, rounds 4 and 5 (bars, launch, signatures) • 27 December 2026

Nothing here blocks the next session. Everything below was seen on simulators only, never on a phone.

**GAS2-C2-3: the tab bar's new pictures (rows T-C2.5, Y-11a).** Where: the tab bar on an iPhone. All five icons are now
Apple's own symbols and fill in when chosen: Today is a sun, OR a heart trace in a frame, Log a page. OR is rose only
while OR is open; before, it was rose all the time. Crisis in the bar at the top stays rose everywhere. Choices: (a) keep;
(b) name an icon to change, or ask for OR to be rose all the time again (the system's bar has no setting for that, so it
needs a drawn picture in place of the symbol). If nothing is decided: (a).

**GAS2-C2-4: Crisis tapped at the same moment as Back (row S-873).** Where: the bar at the top, on every iPhone. A tap on
Crisis made while the page is still sliding back can do nothing; a second tap works. This is older than C2 and is in
the version on `main`. Counted on simulators (Release builds, iOS 26.2), this version and `main` alike: iPhone SE 0 of 10
opened Crisis, iPhone 17 Pro 10 of 10. The system's own buttons opened it 10 of 10 on the SE,
but on the clear bar that is now off. Choices: (a) C5.2 tries them on a solid bar; (b) accept it. If nothing is decided: (a).

**GAS2-C2-6: the bar at the top stays solid (rows T-C2.5, S-878).** Where: every page on an iPhone. C2 built the system's
glass buttons and a clear bar, then switched them off. On iOS 26, after the phone changed between light and dark, Crisis could be left
almost unreadable, and a dose passing behind the title could be read in part. Three fixes each left a case open.
Choices: (a) keep the solid bar until neither can happen; (b) try the clear bar on iOS 27 and later only, where Crisis stayed
readable in every try (the dose behind the title would still need a cure). If nothing is decided: (a).

**GAS2-C2-5: iOS 18 has not been run (row S-840).** Where: this Mac has no iOS 18 simulator. On iOS 18 Gas is built to
draw the solid bar it draws today; a test holds that, no picture does. What you can do: install the iOS 18 runtime in
Xcode, Settings, Components (several GB; this disk has about 23 GB free). If nothing is done, S-840 stays open.

## From craft session C2, round 1 (fixes and papercuts) • 26 December 2026

**What waits for you, from this and all earlier lists, is one ranked ledger row, S-865:** things to do, to decide, for an
attending, and to skim. The lists below hold the choices and defaults. Nothing below blocks the next session (C2 rounds 2 to 5).

**GAS2-C2-1: the icon squares on the big tiles (rows T-C2.1, S-855 item 9).** Where: the four large tiles on Library
and the tiles on OR. The plan takes the grey square off list rows; it does not say what happens to the tiles, where the
square is most of the drawing. Choices: (a) tiles keep the square, rows lose it; (b) it goes everywhere. If nothing is
decided: (a), in C2.1 (round 2).

**GAS2-C2-2: the navy icon square on the launch screen (row T-C2.6).** Where: the launch screen, light and dark. C2.6
changes the ground behind it to the page colours and adds the fade. Choices: (a) keep the square until the new icon art
is ready; (b) a drawn mark with no square now. If nothing is decided: (a), in C2.6 (round 5).

**Settled, for GAS2-C1-3 below:** two notes from C1 seemed to disagree about ipratropium. Both are right: the page's
highlighted dose is the adult nebulizer's 0.5 mg; "4 puffs" is the pediatric line in the data, which the page does not
draw as its highlighted dose. The choice under GAS2-C1-3 is unchanged.

**Seen for the first time, for GAS2-C1-8 item 1 below:** the large-text bubble works. On an iPhone SE simulator (iOS
26.2) at the largest text, holding "⋯" on the Log tab shows "More". The tool-tray label and a Library tag have still
not been tried.

## From craft session C1 (surface and type) • 25 December 2026

**Ranked, after the C1 end (26 Dec 2026).** Nothing here blocks craft session C2. 1. K1 (typed text and privacy) has
not run and must close before Build A; S-821 (severity 4) is open. 2. GAS2-C1-3, the highlighted number on three drug
pages: for you or an attending. 3. GAS2-C1-1, review-status wording. 4. GAS2-C1-6 and GAS2-C1-7, text sizes.
5. GAS2-C1-2, GAS2-C1-4, GAS2-C1-5: built on their defaults. 6. GAS2-C1-8: the look list for Build A. The C0b
questions GAS2-C0B-1 to GAS2-C0B-6 were taken on their written defaults.

**GAS2-C1-1: review-status wording on Library pages (rows T-C1.R, S-849).** Where: Labs, drug pages, the
Anticoagulation page. Removed in C1 round 1, each a deletion with nothing put in its place: the badge "ADULT REFERENCE
DRAFT" and the sentence "Source reconciliation is not independent clinical approval." (Labs), the line end "Source
reconciliation only." (drug pages, In-depth), and the sentence "Guided source-review checklist." that opened the
Anticoagulation page's amber notice (the rest of that notice is word for word as before). Two things are yours:
1. The Anticoagulation sentence: the plan counts it among the four, but one review report said removing it needs you.
   Choices: (a) it stays removed; (b) put it back until C8.7. If nothing is decided: (a).
2. Five wordings that read like work in progress and need new words rather than a deletion: the button "Summarize
   scenario for source review" and "This build does not infer absent drug effect..." (Anticoagulation), "Other ranges
   await exact assay reconciliation." (a lab range line, clinical content), the section title "Review limits" on drug
   topic pages, and "this build does not promise zero transmission or PHI compliance" (Preferences). Choices for each:
   (a) leave it; (b) give the sentence you want. If nothing is decided: all five stay as they are until C8.7 and
   C10.3 rebuild those screens, where any new sentence is shown to you first.

**GAS2-C1-2: a long screen title at the largest text sizes (rows S-131, S-857; tied to GAS2-U16-1).** Where: every
screen title, at accessibility text sizes only. Built in C1.3: a title whose longest word cannot fit the page is drawn
smaller so the word stays whole, never under 30 pt. On an iPhone SE at the largest size that is 404 of 665 Library
titles; the lap chole setup title is 39 px above 57 px text. Choices: (a) whole word, smaller title (built); (b) full
size and let a long word split, as before. If nothing is decided: (a). Look at it on a phone with and without Bold
Text: the letter widths were measured in a browser on the Mac, not on a phone.

**GAS2-C1-3: which number is highlighted on three drug lines (row S-123). For you or an attending.** No dose text
changed; only which number is drawn large and which is the page's chip.
1. Gabapentin ("no more than 300 mg PO ... (100–300 mg over 65 years)"): before, 300 mg was the highlighted dose. Now
   no number is highlighted and the page has no chip, because both amounts are limits. Choices: (a) none (built);
   (b) highlight 100–300 mg.
2. Albuterol: the chip is "4–6 puffs" (the inhaler row), was "2.5 mg" (the nebulizer row). Ipratropium's adult inhaler
   row has no strength in brackets, so its chip is still the nebulizer's "0.5 mg": the two sibling pages differ.
   Choices: (a) keep as built; (b) the first mg dose is always the chip.
If nothing is decided: (a) for both.

**GAS2-C1-4: "1 Jan" for "1 January" (row S-135).** Where: the note shown when suggestions are paused for the month.
It now reads "Suggestions paused for this month; they resume 1 Jan. Everything on the phone still works." because the
app has one date formatter. Choices: (a) keep; (b) the long month back in this sentence. If nothing is decided: (a).

**GAS2-C1-5: bold text on crisis pages (row T-C1.3).** Everywhere else the app's bold went from weight 700 to 600. On
crisis pages it stays 700, and crisis dose lines break exactly as before at every text size, because no C1 unit may
change a crisis page. Choices: (a) crisis keeps 700 until the crisis units (C9) decide under their own picture tests
(built); (b) crisis takes 600 with the rest in C9. If nothing is decided: (a).

**GAS2-C1-6: ordinary sentences are 16 pt, were 15 pt (row T-C1.4).** Where: 67 lines across Today, Plan, the case
page, sheets and Library. The role sweep gave every text a named role, and the plan's body role is 16 pt on a 23 pt
line. Tab-root budgets did not move and no measured line gained a line at 375 pt; on the Pro Max the empty Plan
sentence now wraps to two lines and the last "Get ready" row sits behind the tab bar until scrolled (S-860 item 1).
Choices: (a) keep 16 pt and fix the Plan spacing in C2 round 1 (built); (b) name screens that go back to 15 pt.
If nothing is decided: (a).

**GAS2-C1-7: seven texts keep a hand-set size (rows T-C1.4, S-860 item 6, S-862 item 3).** The plan's close test
says none. Kept, each with a reason in `expo/tests/txt-roles-sweep.test.ts`: two on the 2.0 crisis page (no C1 unit
edits a crisis page; C9 decides), the 11 pt picture credit twice (13 pt wraps under 3 of 4 pictures), the acid-base
result line (22 pt bold; it shows words as often as numbers), one 17 pt row title and one computed tile title. Also
not built from the plan: the system text-size ramp per role (it scales 3.118x where React Native scales 3.571x, so
nothing uses it). Choices: (a) accept and let C2 and C9 settle each; (b) say which must take a role now. If nothing is
decided: (a).

**GAS2-C1-8: what to look at in Build A that no simulator or browser could show (rows S-851, S-853, S-857, S-859).**
Not questions; a list for your ten-minute look once Build A exists.
1. At an accessibility text size, long-press a small capped label (a tool tray label such as "First 24 h", a Library
   kind tag): the large-text bubble should appear. Never seen on any device.
2. Rounded numerals on Today, Plan, Log, the case page and weekly review, whose headline count has them too since C2
   (44d2e341).
3. A long title with Bold Text on (GAS2-C1-2).
4. A drug page at the largest text: a dose line should not flicker or re-wrap as it settles.
5. Toned panels (amber, rose) lost their tinted heads in C1.2 and read as plain panels with a coloured icon. Say if
   the tint should come back.
6. The home indicator: drawn on a fresh launch, missing after opening a link on the Pro and Pro Max simulators.
7. Gas's own Contrast preference draws lines on tiles and panels; the system's Increase Contrast setting is not read.
   Say if it should be.
8. The lock card and the "See Gas build a case" card: the coloured bar is now a straight strip.

## Ranked list for the owner • after craft session C0b (spikes) • 25 December 2026

This list goes above the C0a list, which follows it unchanged and still holds (Build 0, GAS2-C0A-1, Maestro and the
rest). Spike records: `ops/spikes/c0b/<id>.md` (the lead's reading first, then the result, then an independent
checker's notes). Nothing here is built into the app yet: C0b only measured.

| Rank | Item | What you do | What it holds up |
|---|---|---|---|
| 1 | **GAS2-C0B-1: lists after spike S13** (S-831) | Choose (a), (b) or (c) below | The briefs of C1.1, C6.1 and C8.1 |
| 2 | **GAS2-C0B-2: which baseline the engine's 1.2 MB limit means** (T-S1) | Choose (a) or (b) below | Whether C3.1 may ship the `reanimated` engine at all |
| 3 | **GAS2-C0B-3 to GAS2-C0B-6: four smaller choices** | Each has a default below; say nothing to take the defaults | C3.7 (toast), K1 (switcher cover), C1.0 (TypeScript), C3.1 (Worklets under `legacy`) |
| 4 | **Install one iOS 18 simulator runtime** ("Gas 18"; Xcode, Settings, Components) | Still not on this Mac | Every iOS 18 step of all thirteen spikes is open: none was run (S-840 lists the order once it is installed) |
| 5 | **Phone checks the spikes leave to you** (none is ever marked done by a session) | Listed under "Phone checks from C0b" below; most wait for Build A | The conditions on S1, S2, S3, S4b, S5, S6, S7, S8 |
| 6 | **Reanimated 4.7.2 and Worklets 0.13.4, and `expo-image`'s `disableLibdav1d`** (drops the AV1 decoder; saving not measured) (newer patches, off Expo's exact pins; `ops/spikes/c0b/STACK-PLAN.md` item 8) | Say at C1.0 if you want them; the spikes measured Expo's pins, 4.7.1 and 0.13.3, with the decoder left in | Nothing: the defaults are Expo's pins and the option not set (S-843) |

**GAS2-C0B-1: lists after spike S13.** Where: plan units C1.1 (the `VirtualList` pair), C6.1 (logbook), C8.1; the
plan file is fixed by D-123, so a change to it is yours. What was measured (`ops/spikes/c0b/S13.md`): neither
`@shopify/flash-list` nor the core `FlatList` met the plan's rule of at most 40 mounted rows with pinned month headers
on React Native 0.88.2; `FlatList` with sticky headers mounted up to 509 of 1,000 rows and lost its pinned header after
a data change (12 of 12 pictures). Choices: (a) no `VirtualList` in 2.0: the logbook and the other long lists keep
today's paging, with month sections drawn by the page; (b) FlashList on iOS only, with a cap on its recycle pool and a
guard for the pinned header, and paging on the web: needs a second spike before a builder starts; (c) core `FlatList`
without sticky headers, the month header drawn apart: also needs a second spike. Recommended: (a). If nothing is
decided: (a); C1.1 builds no list pair and adds no package.

**GAS2-C0B-2: which baseline the engine's 1.2 MB limit means.** Where: plan section 3.4 and unit C3.1; spike S1
(`ops/spikes/c0b/S1.md`). Three baselines were measured, iOS bytecode in the export, `reanimated` minus each:
- `legacy` (the candidate with `@expo/ui` and `expo-image`, the bundle Build A ships by default): +925,000 bytes
  (+1,082,986 embedded in the app). Inside 1,200,000.
- the spike's label `today` (the candidate tree with no new import; not the app at HEAD): +1,180,304 (19,696 to
  spare); embedded +1,396,876 (196,876 over).
- the app at HEAD: +1,206,752, which is 6,752 over (embedded against HEAD was not built).
The measured `reanimated` bundle includes the keyboard library (about 150,000 bytes of source), which spike S3 now
keeps out of Build A, so the engine as it would ship is smaller than these figures; that bundle was not measured.
Choices: (a) the limit is measured against `legacy` (how the spike protocol reads it): the engine passes on bytes and
your phone decides on launch time; (b) the limit is measured against the app at HEAD: the engine is over on the export
as measured and C3.1 measures again without the keyboard library before anything ships. Recommended: (a), because
`legacy` already carries `@expo/ui` and `expo-image`, which the plan adds whatever the engine. If nothing is decided:
(a), and C3.1 ships with `legacy` as the code default, as planned.

**GAS2-C0B-3: the Undo toast on glass (S5, unit C3.7).** Glass passed in light appearance on a 3:1 bar that the spike's
own protocol proposed. The word Undo (16 pt, weight 600: normal-size text) over the app's teal and rose rows reads
3.15 to 3.82:1 on glass against 6.21:1 on today's opaque toast; at the 4.5:1 the program asks of normal text, glass is
a no-go. In dark it is 1.72 to 3.03:1 and stays opaque either way. Choices: (a) the toast stays opaque in both
appearances and only its movement changes; (b) glass in light appearance, accepting 3:1 for Undo. Recommended: (a). If
nothing is decided: (a).

**GAS2-C0B-4: the app switcher when the app lock is off (S-834).** With the lock off, an open sheet is readable in the
app-switcher card: the spike sheet 2 of 2 times and the shipped Start a case sheet once (Gas SE simulator, iOS 26.2).
The note being typed there has not been de-identified yet. This is how the app behaves today, not something new.
Choices: (a) the cover comes up in the switcher for sheets that hold typed text, whatever the lock setting; (b) leave
it: the lock is the user's choice. Recommended: (a). If nothing is decided: nothing changes in the app, and K1 puts the
question again with a picture taken at HEAD.

**GAS2-C0B-5: TypeScript and `npx expo install --check` (S-843).** After the candidate install the check still exits 1
because Expo 58.1.5 wants `typescript` and `@types/react` at ~6.0.3; C1.0's close test says the check is clean.
Choices: (a) a recorded waiver for those two packages in C1.0; (b) move TypeScript a major version in C1.0. Recommended:
(a); the move is its own row. If nothing is decided: (a).

**GAS2-C0B-6: Worklets under the `legacy` engine (S-844 point 5).** Plan section 3.4 says that under `legacy` the
Worklets package resolves to the stub. Through `@expo/ui` the `legacy` bundle holds 52 real Worklets files (about
177,000 bytes of source; `legacy-stub` is 116,564 bytes of bytecode smaller). Choices: (a) leave `@expo/ui`'s require
unanswered, as measured (the default bundle of the spikes); (b) answer it with the stub too. Recommended: (a) until
C3.1 shows `@expo/ui` works with the stub. If nothing is decided: (a), with a bundle test that pins whichever holds.

**What the spikes decided (no choice needed; say so if you disagree).** Go: S10 (the recap image), S12 (the launch
readout, with a few lines of Swift). Go with conditions: S1 (the engine switch as planned), S2 (the native Crisis bar
item; the React twin stays for glove mode), S3 sheets (native form sheets with two detents), S4b, S5 (glass in light
appearance only, and see GAS2-C0B-3), S6 (tabular digits; rounded dose numerals only once the line-break code knows
each face's digit width, S-830), S7 (widgets and the Live Activity), S8 (share-in, switched off until a Release build
lands from a killed app), S9 (the local module: quick actions and text recognition; passed on iOS 26.2 and 27.2), S11
(App Intents). No-go: S13 (`VirtualList`), S4 (the zoom from a card to its case page: the system push stays), and the
keyboard library inside sheets (S3: C3.6 keeps today's keyboard handling). Four things in these that differ from what
the plan expected:
- **S2 and plan section 3.3 (bars).** The plan has the soft scroll-edge effect replace opaque bands, with no text
  legible behind a bar at rest. On iOS 26.2 with the soft edge, row text is partly readable behind the tab bar at rest
  and the top effect is not dependable inside tabs. C2.5 uses the hard edge or the page's own inset at the bottom on
  iOS 26.
- **S4b (menus on private rows).** The plain check failed: the menu's label is readable in the app-switcher card and
  above the lock cover. The go rests on unmounting those rows while the app is hidden or locked, shown once per state
  on a simulator. Until your phone check passes, private rows get no menu (swipe and a "more" button instead).
- **S7 (case titles in a widget).** Whether a marked title is hidden on a locked phone was not tested (the passcode
  step was skipped on the shared simulator). Titles are left out of 2.0 for a stronger reason that was measured: text
  put in a widget's timeline rests in clear in the App Group and stays after the widget is removed.
- **S8 (share-in) carries a patch.** The `expo-sharing` package as shipped keeps the shared text in a preferences file
  and fails the rule, so share-in needs a patch to an experimental Expo template, carried in `app.config.ts`. The stack
  plan marks that cost as yours to accept. If nothing is decided: the patch is carried and share-in ships only when its
  gates (S-837) are met; say so if you would rather leave share-in out of 2.0.

**Phone checks from C0b** (simulators cannot show these; each is in its spike record under "open"; this list is the
part that gates a decision):
- S1: ten launches per engine as updates of one commit on Build A, alternating engines, all in one lock state (with
  the app lock on, the readout times the locked Today card); this decides the engine. Not measurable on a simulator:
  what the added native libraries cost against today's binary.
- S5: look at light-appearance glass on a phone on iOS 27.
- S6: rounded numerals beside system-face units, at the Build A pause.
- S2: the Crisis bar item's touch height (the accessibility frame reads 36 pt, the capsule 43 to 44 pt).
- S4b: the app-switcher card with a menu open on a private row, and that the rows are gone before the snapshot.
- S7: the widget and Live Activity on a locked phone, StandBy, Always-On; the App Group registered by EAS on your
  interactive build.
- S8: the shared-text file reports complete protection; a share made while the phone is locked fails closed or waits;
  whether the phone's log redacts what the share sheet writes (S-841).
- S10: the share-sheet preview of the recap image.
- S11: the phrase by voice, the Action Button, Spotlight with Gas closed, a locked phone.
- S3: detent feel, real keyboard height, Face ID over a sheet, VoiceOver focus.

Carried into the next builds without a choice: the speech-recognition usage strings are C12's (the throwaway build
used placeholder sentences; nothing ships).

## Ranked list for the owner • after craft session C0a • 24 December 2026 (25 Dec UTC)

This list replaces the one from 24 December UTC (sessions 6 to 8), which follows it unchanged. Most important first.

| Rank | Item | What you do | What it holds up |
|---|---|---|---|
| 1 | **Build 0 and the ten-minute look** | Export a full backup on the phone first. Then `python3 scripts/testflight.py build` from `main` (`ops/guides/TESTFLIGHT-LOOP.md` steps 1 to 4). Look for ten minutes; run phone checks 461 and 463 (`ops/TESTFLIGHT-REVIEW.md`). Publish no update to this build. **Build 0 carries S-821 (open, severity 4, privacy): after a fatal error near start-up a tester build can send up to 1,024 characters of the error's text to Expo with its next update check. Install it on your own phone only; add no tester or group until K1 round 1 closes S-821** | The first build of the native shell and of the update module on a phone. Findings go to K1's first round |
| 2 | **GAS2-C0A-1: the Expo sign-in on this Mac** (S-825) | Choose: (a) `eas logout` after each build and each publish; (b) a deny rule for `eas update` in the coding tool's settings; (c) leave it to the rule (default) | Until updates are signed, any process on the Mac can publish JavaScript to tester builds |
| 3 | **Install Maestro** | `curl -fsSL "https://get.maestro.mobile.dev" \| bash` (not on this Mac on 24 Dec) | The smoke flows of C7 and C13 |
| 4 | **GAS2-HQ-2: the textbook folder in Drive** (S-103) | As before: Restricted access, then decide about the IDs in this repository | Privacy and copyright; nothing in the build |
| 5 | **Two letters to send** (S-362) | ASRA and MHAUS, both ready | The answers can take weeks |
| 6 | **Redeploy `case-build` to gas-dev** | When convenient: `_shared/deidentify.ts` changed in sessions 9 and 10 | A deployed function with older rules can refuse text Gas now allows |
| 7 | **The icon art** (D-64) | Generate the candidates from `ops/design/icon/PROMPTS.md` and pick | Unit C10.4 |
| 8 | **Skim the 2.1 list** | `ops/release/FINISH-LINE-MAP.md`, "Moved to 2.1": 24 rows (and L-33, the Expo SDK 59 upgrade, written there from the start). Say an id to pull it back | Nothing |
| 9 | **Nine rows a checker read as more severe than their own rating** | Same file, "Read as more severe by a checker". If you read the four typed-text ones as severity 4, they join K1's gate | Nothing: all sit in K1 or K2 |
| 10 | **C0b: stay for the first prebuild; install one iOS 18 simulator runtime** ("Gas 18") | At the start of the next session | Spikes S2, S7 and the version-gated twins |

Answered with the craft program (D-123) and moved to `ops/DECISIONS.md`: GAS2-S4-4 (crisis screens at the largest text:
D-137). Asked at the Build A pause, each with its default in the plan's §9: the pause list, and with it S-823 (should Gas
take an update only when no case is in the room).

**GAS2-C0A-1: the Expo sign-in on this Mac (S-825).** Where: `eas login` keeps a session on the Mac; coding sessions
run here with a shell; updates are unsigned until you decide at the Build A pause. Choices: (a) `eas logout` after each
build and each publish, signing in again for the next; (b) a deny rule for `eas update` in the coding tool's settings
(you set it; a session must not change its own permissions); (c) leave it to rule 25 of the rules block. If nothing is
decided: (c). Nothing is published for Build 0 either way.

## Ranked list for the owner • after UltraCode sessions 6, 7 and 8 (one sitting) • 24 December 2026 UTC

This list replaces the one from the end of session 5. Most important first; each line names the item that holds the
choices and the default.

| Rank | Item | What you do | What it holds up |
|---|---|---|---|
| 1 | **GAS2-HQ-2: the textbook folder in Drive** | Open the Drive folder's Share settings and make sure General access reads Restricted; then choose what happens to the IDs in this repository | Privacy and copyright; nothing in the build |
| 2 | **A TestFlight build and the ten-minute look** (item 403, items 404 to 439, and S-444) | First export both backups on the phone you use now (phone pack step 1a). Then build with `ops/guides/TESTFLIGHT-LOOP.md` and note what looks wrong | The move of your cases to the new store is proved on simulators only; S-002, S-004, S-013, S-005, S-089, S-090, S-099, S-444 and B-14b close only on a phone |
| 3 | **Two letters to send** (S-362) | Read, fill in and send: ASRA and MHAUS, both ready | The answers can take weeks |
| 4 | **GAS2-S5-12: two lines on the malignant hyperthermia page** (S-367) | Ask one attending: cold gastric and bladder lavage; the urine output target | Both lines stay as they are until then |
| 5 | **GAS2-34: the email sign-in code** | Custom SMTP in Supabase, then one sign-in on the phone (C-06a) | Accounts, sync and AI suggestions for anyone but you |
| 6 | **GAS2-S8-1: the AI suggestions card** | Choose (a), (b) or (c) for its words | The App Store build: the card is inaccurate for the plan form |
| 7 | **GAS2-S8-2: sign-in records after an account is deleted** | Look at Authentication, Audit Logs in Supabase and turn the database copy off | The privacy policy's promise |
| 8 | **GAS2-S8-4: should the phone's own backup hold your cases** | Choose (a) no, as now, or (b) yes | Nothing; the default is (a) |
| 9 | **GAS2-S6-1 to S6-8, S7-1 to S7-8, S8-3: defaults from this sitting** | Skim; silence keeps each default | Nothing |
| 10 | **GAS2-S4-4: crisis screens at the largest text size** | Choose (a), (b) or (c) for the list, (a) or (b) for the title | S-192, S-199, and with them S-089 |
| 11 | **GAS2-S4-2: how many digits a calculator shows** | Choose (a), (b) or (c) | S-194 |
| 12 | **GAS2-PROD-2: set up gas-prod** | Say yes to (a) before session 9 and add the Anthropic key | The App Store build |
| 13 | **A consenting resident for the first live filing** (D-31, D-73) | Name one, after V2 is complete | Filing is proved on the mock only until then |
| 14 | **Other attending rulings** (TestFlight list items 388 to 390 and 417: babies under 1 year; GAS2-S2-14 the focal dose; GAS2-S5-6 the burn age cut-off; the weight map of S-098, which stays off until then) | Ask one attending | S-152 and the dose for a typed weight |
| 15 | **The answers asked for at the pause** (session 2's section: keep-awake, store review, quick actions, widgets, recap memo, CA-year chip) | One word each | Nothing; the defaults hold |
| 16 | **GAS2-L17-1: the App Store wording and icon art** | Read the draft, choose the art | Session 9 |
| 17 | **Design defaults to confirm** (GAS2-S2-1 to S2-13, GAS2-S3-1 to S3-5, GAS2-S4-1, S4-3, S4-5) | Skim; silence keeps the default | Nothing |
| 18 | **This Mac:** Maestro, if you want the smoke flows to run by one command; the iOS 18 runtime (GAS2-C2-5) | Install | S-014; S-840 |
| 19 | **Low:** GAS2-Y05B-1, GAS2-S030-1, GAS2-C23-2, GAS2-K31-1, GAS2-D91-1, GAS2-ACGME-1, GAS2-HQ-1, GAS2-U16-1 | When you have time | Nothing |

## From UltraCode session 9 (24 December 2026)

**GAS2-S9-1: asthma doses from GINA 2026 (V-D52z; for an attending).** Where: Library, albuterol and ipratropium. Gas now shows GINA's
emergency department schedule from 6 years up, which is written for asthma attacks, not for bronchospasm under anesthesia. Four
points to confirm: (1) albuterol leads with the moderate dose (4–6 puffs) without the word "moderate"; (2) ipratropium leads with
0.5 mg nebulized (M&M 7e ch 13) and shows GINA's 0.25 mg beside it; (3) its inhaler dose is now 4 puffs, where v1.0.0 said 2–4;
(4) IV albuterol 0.25–0.5 mg stays on the page, marked as not in GINA or Stoelting. If nothing is decided, all four stay so.

**GAS2-S9-2: lowest systolic pressure in children (S-403; for an attending).** Where: Pediatric sizing and doses, Vitals. Now 60 mmHg to
28 days, 70 to 12 months, 70 + 2 × age to 10 years, 90 from 10 years. The source is a review that adapts the PALS table (Sinton 2022,
Table 2); the AHA page could not be opened (error 403). If nothing is decided, the new limits stay with that source.

**GAS2-S9-3: damaged data of v1.0.0 (S-490).** Where: Today and Storage recovery, only on a phone whose older cases cannot be read.
Gas offers no Reset there, because it would hide those cases for good; the notice stays, and a full backup restores all but the
older log. Choices: (a) keep it so; (b) offer Reset for damaged data, with words saying that the old data stays in the raw export.
Default: (a).

**GAS2-S9-4: three doses where two sources differ (for an attending).** Lidocaine IV during surgery: Barash 9e ch 55 gives a
0.5–1.5 mg/kg bolus, ch 56 1.5–2 mg/kg; Gas shows 1–1.5. Acetaminophen IV under 2 years: the label's doses there are for fever, not
pain; Gas does not say so. Magnesium reversal: see S-673. If nothing is decided, the shown values stay.

**GAS2-S9-5: a mark in Gas's log file (S-564).** Where: Today, About, Back up. Restoring a newer log file beside an older
plans file asks the ASA class or age band again for some cases. A mark in the file that says its rows name what is still owed
would end that. Choices: (a) keep asking, (b) add the mark. If nothing is decided: (a); no value is lost.

**GAS2-S9-6: a site column Gas does not recognise (S-683).** Where: Log, Import a list. A column headed "Mercy hospital" or
with a hospital's initials is left for the resident to set on each case, since it could be another place. Choices: (a) keep
that, (b) one tap on the import card to say "this column is the site". If nothing is decided: (a).

**GAS2-S9-7: a drug page opened through the header while on a case (S-654).** Where: the Crisis button and Search the library
on a case page. Should a drug page reached that way belong to the case you came from? If nothing is decided, its button keeps
offering the current case by name.

**GAS2-S9-8: a board line that ends in a whole name.** Where: pasting an OR board. "0730, 45 yo F, D&C, MAC, Okafor, Grace J",
with an Okafor saved, names no attending; the last person may be the patient. Choices: (a) take the saved surname as the
attending, as now; (b) leave the attending empty and ask whenever nothing on the line marks who is who. (b) removes most
of the wrong attendings left in our made-up boards, and asks on some ordinary boards that end in the attending. If
nothing is decided: (a) stays.

**GAS2-S9-9: doses for an attending, from the drug pages of 24 Dec 2026.** If nothing is decided, each stays as shown.
(1) Calcium gluconate 1 g for magnesium toxicity: over 3 min (Gaba 3e Event 88) or 10 min (Chestnut 6e ch 35); the page
shows both. (2) Glycopyrrolate for bradycardia: the page leads with the label's 0.1 mg and notes Gaba's 0.2 mg (Event 22).
(3) Severe bronchospasm crisis page, ipratropium 0.5 mg nebulized: its source (M&M 7e ch 13) gives it for COPD; under
anesthesia Gaba gives 8 puffs of ipratropium combined with albuterol. (4) The same page's epinephrine bolus (0.1–1 mcg/kg),
epinephrine infusion (0.02–0.1 mcg/kg/min) and ketamine (0.5–1 mg/kg) are higher than Gaba's Event 29 (0.1 mcg/kg;
5–20 ng/kg/min; 10 mg every 3 min). (5) Some case setups pair neostigmine 0.07 mg/kg with glycopyrrolate 0.01 mg/kg, less
than the label's ratio (S-721).

**GAS2-S9-10: titles at the largest text sizes** (case cards, crisis steps, panels, rows, OR → Tools; with GAS2-U16-1 and
GAS2-S4-4 (2)). Built: (a) a title shrinks until its longest word is whole, never below the first accessibility size
("Tonsillectomy" 42 px above 54 px text). Other choice: (b) full size, and long words break. If nothing is decided: (a).

**GAS2-S9-11: two waits and limits on the case page and cards.** "Ticked ... Undo" comes 1.5 s after the last tick; taps
1.6 to 2.2 s apart on one spot can still meet Undo. A press on a case card that slides more than 12 pt sideways does
nothing, a gloved one too. Choices: keep both, or a longer wait and a wider limit. If nothing is decided: kept.

**GAS2-S9-12: a damaged case that reads again and is both in the log and in Trash** (services/workspaceLog.ts, onePlace).
Built: the log entry counts and the deleted copy goes, its different details named in the page's history. Other choice: the
delete wins. If nothing is decided: the case stays in the log, where it can be deleted again.
Added 31 Dec 2026 (S-747): when the case was already sent and the two copies differ, Gas shows the log's copy, not the one that was sent
(for example ASA 2 in the log where ASA 3 went to ACGME). Choices: (a) keep the log's copy and name the other value in the history;
(b) the copy that was sent takes its place in the log (recommended; ready to build, it changes one test on purpose). If nothing is decided: (a).

**GAS2-S9-13: the ASA class in the name of a case from the board** (content/acgme/board.ts). "Start a case" takes it out of
the name; the board keeps it, because its "Confirm ASA 3" question reads it there. Choices: (a) keep it; (b) give the board's
case its own field for the class it read. If nothing is decided: (a).

**GAS2-S9-14: Edit on a held case with no case page** (features/log/logListsModel.ts offersEdit). The row S-397 took it away,
as Gas is still looking for the entry. Choices: (a) no Edit; Already on ACGME on its filing screen brings it back; (b) keep Edit,
for example to correct a wrong date that stops Gas finding the entry. If nothing is decided: (a).

**GAS2-S9-15: how your real ACGME case list looks** (content/acgme/fillScript.ts). When you are next signed in: is there a total
under the table ("Showing 1 to 10 of 240 entries"), and does the page show an academic year, a date range, a filter, tabs or a
menu? If nothing is decided: Gas offers "Not on ACGME" for a deleted entry only when the list gives a total and shows none of those.

**GAS2-S9-16: glycopyrrolate beside neostigmine** (content/caseSetupBodies.ts, 15 set-up pages). Jaffe 6e gives 0.01 mg/kg with
neostigmine 0.07 mg/kg; the label ratio on Gas's glycopyrrolate page (0.2 mg for each 1 mg) would give 0.014 mg/kg. Choices: (a)
keep each as its source says; (b) add the label ratio on those pages. For an attending. If nothing is decided: (a).

**GAS2-S9-17: calculators at the largest text** (S-423). Several screens of caution stand before the first input (y 1920 to 3943 on
an iPhone SE). Choices: (a) leave it; (b) at those sizes only, a button above the caution that goes to the first input; (c) the
caution under the inputs, where the pinned result can be read first. If nothing is decided: (a).

**GAS2-S9-18: a plan line with the weight is removed from the checklist** (content/planRead.ts). Choices: (a) the calculators keep
that weight, as taking a line off a list does not say the number is wrong; (b) they forget it. If nothing is decided: (a).

**GAS2-S4-4, measured again:** at the largest text the first crisis protocol starts at y 2010 on an iPhone SE, about three screens
down, not one. The default (c), leave it, holds until you choose.

## From UltraCode session 6a (22 December 2026)

Each is built with the default named; silence keeps it.

**GAS2-S6-1: after how long a crisis event is an earlier one (S-237).** Where: OR, Crisis, every protocol page. An event
left for this long opens with no ticks and no timer, with one row to resume it. Choices: (a) 6 hours, (b) 12, (c) 24.
Default: (a). It is a product value, not a clinical one. Know this too: ticking a step instead of tapping Resume starts a
new event, and the earlier one can be brought back only by taking that tick back within 10 seconds.

**GAS2-S6-2: what a restored case may do (S-238).** Where: Preferences, Restore a Gas backup; Log. A case from a backup
without a sent receipt is held under "Check your ACGME list first", also one the backup called ready, because it may have
been filed after the backup was made. Each is released by a list read or by "Not on ACGME", one at a time. Choices: (a) as
built; (b) add one button that releases them all. Default: (a). Cases restored by an earlier build cannot be told apart.

**GAS2-S6-3: the note kept from Start a case (S-346).** Where: Start a case, after iOS closes Gas. The kept copy has names
Gas does not know, dates and spoken numbers taken out. A surname that is also a word (Stone, Power) can stay on the phone
until the case is started, cancelled or the next day; the full list is `ops/THREAT-MODEL.md` T22. Some notes for one patient
are taken for a list and not kept (numbered plans, for example), as before. Choices: (a) keep the note with that limit; (b)
keep nothing until S-460 (session 6b) improves the name rules. Default: (a).

**GAS2-S6-4: the dose button on a crisis page (S-352).** Where: OR, Crisis, malignant hyperthermia, local anesthetic toxicity
and anaphylaxis. The button under the red badge moves step 1 down 64 px, so on the smallest iPhone the last line of step 1's text is
under the tab bar (38 px on local anesthetic toxicity, 2 px on anaphylaxis). Choices: (a) as built; (b) the button goes under
step 1. Default: (a), the approved place.

**GAS2-S6-5: deploy the case builder again on gas-dev (S-498).** Where: `supabase/functions/case-build`. The app now takes
out more dates of birth, record numbers and ages over 89 before it sends a plan. The server reads the text a second time
with its own copy of the rules; that copy is regenerated in the repository but the running function (v13) still has the
older one. The names rules of S-572, S-627 to S-631 and S-640 wait for the same deploy. The phone's reading comes first, so nothing more is sent than before. Choices: (a) a session deploys it on your
yes, as for v12 and v13; (b) leave it to the next deploy. Default: (b).

**GAS2-S6-6: "dec 8" typed alone between commas (S-498).** Where: any typed plan or note. It can be 8 December or 8 mg of
Decadron. Beside a drug, a vital or another number it stays; alone between commas it is taken out as a date, and the
"Looks right" step shows that. Choices: (a) as built; (b) keep it, and accept that a day without a year stays in the case.
Default: (a).

**GAS2-S6-7: what counts when you say a case is on ACGME (S-353, S-518, S-519).** Where: Log, importing a list or bringing in
older cases. (1) A case from the older log has no site or attending: after "Yes, all" it is under To finish and counts in
Progress too, because D-88 lets older cases count and D-119 says an unfinished case adds 0. Choices: (a) it keeps counting;
(b) it adds 0 until finished. Default: (a). (2) A Gas list whose ASA class or age band may never have been given counts with
ASA 2 and the adult band. Choices: (a) as built; (b) it stays under To finish and adds 0. Default: (b), built 23 Dec 2026
(S-518); a date after today adds 0 too until you confirm it. (3) A case that is on ACGME but incomplete has no right answer: after No, Gas offers to file it once you confirm it.
Choices: (a) the approved words; (b) add a line that says so. Default: (a).

**GAS2-K2-1: what ACGME shows when the case list is empty (S-666 part 3).** Where: the filing screen, reading the list back. Gas knows no
sure words for an empty list, so it reads such a page as "could not be read" and does not offer "Not on ACGME". Needed: the words on the
page of a resident with no cases in the chosen dates, typed out, without names. If nothing is decided: it stays careful, as now.

**GAS2-K1-1: a word that may be a name or a clinical word (K1, names).** Where: every typed, dictated or pasted line. Graves, Bland, Dye and
Parker are surnames and clinical words; each rule that hides more names also hides more clinical words. Choices: (a) when in doubt, hide it;
(b) when in doubt, hide it in all that leaves the phone (the message to the attending, files, the AI) and keep it on your own screens with a mark, so
that one tap hides or keeps it; (c) when in doubt, keep it. Recommended: (b), which adds a mark to the note and is new work. If nothing is decided:
today's rule, the name is hidden first and at most one more clinical word in 1,000 is lost.

**GAS2-S6-8: opening the ACGME totals again (S-355).** Where: Log, Progress, ACGME totals. The sheet opens with your saved numbers and
today's date, and says to check them all. Saved without a change, cases finished since the old date add 0 until Gas files
them (35 becomes 31). Choices: (a) as built, low and never double; (b) open it with blank fields. Default: (a).

(GAS2-S6-9 is gone: since S-523 an airway, line or monitor word can be edited in Gas, so its question no longer arises.)

**GAS2-S8-1: the AI suggestions card (S-549).** Where: the card that asks before a plan is sent for suggestions. It says the text goes
"as you accepted it on the review screen". That is true for a pasted plan. The plan form cleans the text on Save, sends it, and then says
what was removed; the titles of matching Gas setups go too. Choices: (a) correct the words and ask everyone once more; (b) correct the
words without asking again, as in D-70; (c) add a review step to the plan form. Recommended: (a). If nothing is decided the card stays
inaccurate for the plan form; it should not reach the App Store that way.

**GAS2-S8-2: sign-in records after an account is deleted (S-550).** Where: Supabase, gas-prod and gas-dev, Authentication, Audit Logs. If
"write audit logs to the database" is on, sign-in events with the email address stay after deletion, and the draft policy's promise is
false. Choices: (a) turn it off; (b) say in the policy that they stay. Recommended: (a). Only you can look at gas-prod.

**GAS2-S8-3: Erase without an account (S-551).** Choices: (a) as now, delete the app; (b) add Erase to Preferences, Data. Default: (a).

**GAS2-S8-4: phone backups (S-548).** Gas's cases are not in iCloud or computer backups, so a new phone starts empty unless a file from
Back up Gas is restored. Gas now says so. Choices: (a) keep them out, which is more private; (b) let the phone back them up (one app.json
key and a new build), so a new phone has them, and say so in the policy. Default: (a).

**GAS2-S7-1: a site or attending that only the case page had (S-356, S-539).** Where: a logged case that still owes its site or
attending. Where its page and its log entry differed, the log entry counts, and the page's word is now named in the case history
only, so the case still asks. Choices: (a) as built; (b) offer that word as one Suggested tap. Default: (a) until S-539.

**GAS2-S7-2: when intracerebral is behind (S-471, S-542).** Where: Progress, Today, Weekly review. ACGME asks for 20 with a majority
open. Read as 11 open of those 20, so more endovascular cases never undo it. Choices: (a) it is behind as soon as 20 can no longer be
enough, that is with 10 or more that were not open and fewer than 11 open; (b) only once 20 is reached. Default: (a), as built.

**GAS2-S7-3: the first screen of Progress (S-096).** Where: Log, Progress, on a small iPhone. The minimums met, the three furthest
behind and the workday line come first, so the first bar is below the screen edge (874 px against 691 before). Choices: (a) as
built; (b) move "What these counts are, and are not" and "Start from your ACGME totals" below the minimums that are behind. Default: (a).

**GAS2-S7-4: the workday line (K-36a).** Where: Log, Progress, only with a connected calendar: "3 workdays on your calendar without
a case logged in Gas, last 14 days." ICU, vacation, home call and post-call days are left out. Choices: (a) as built; (b) another
period; (c) no line. Default: (a).

**GAS2-S7-5: what category these titles have (S-546; for you or an attending).** Where: typing or pasting a case title, the board
photo, the case list import. The ACGME requirements in `ops/ACGME-RULES.md` do not decide them, so Gas gives none and asks:
TAVR, MitraClip, PDA closure, coarctation repair, pericardial window; "CABG + TAVR" on one line (was Cardiac with CPB on the
board); lung transplant on bypass (was Cardiac with CPB); "Labor epidural, laceration repair" and "Labor epidural c/b PPH"
(were Vaginal delivery on the board). Choices for each: a category, or keep asking. Default: Gas keeps asking.

**GAS2-S7-6: attending preferences (U7.3).** Where: the case page row "What Dr A prefers", Library, More, and one line after you log a
case. (1) The row is about three screens down the case page. Choices: (a) leave it; (b) move it up, one more control on a page
that is over its budget. Default: (a). (2) Reading preferences out of a pasted plan (F-09a) was built, measured and left out: 25
found, 7 missed, and 2 wrong in 30 plans that held none, against a bar of 1 in 20 ("Pt of Dr X wants spinal" was read as Dr X's
wish). Choices: (a) it stays out; (b) try a new rule later on new test plans. Default: (a).

**GAS2-S7-7: hospital names in an imported list (S-566).** Where: Log, Import a case list, a column headed site. The name check takes
"Memorial Hospital", "Mayo Clinic" and similar out as places, as in any typed text. Choices: (a) the site is left empty and is set once
by hand, unless that site is already in Gas; (b) a hospital name in a column headed site is kept. Default: (a), as built.

**GAS2-S7-8: words beside a record number, phone or birth date (S-572).** Where: every note and typed field. Gas now takes a name
there out ("MRN 1234567 J. Smith"). A single word it does not know goes too, so a rare trade name or eponym can be lost (about 8 of
1,000 clinical words in lines that hold such a number). After "pt" a capital letter and an unknown word can go too, as an initial and a surname. Choices: (a) as built, hide it; (b) keep a lone unknown
word, and with it a lone surname. Default: (a), because a missed name cannot be taken back.

## From the end of session 5 (22 December 2026)

**[Answered, D-121] GAS2-S5-13: what the built-in starters may assume (S-436).** Where: Log, Shortcuts (Labor epidural, Cesarean, spinal
and the others Gas ships). Press-and-hold logs the case at once with ASA 2 and 12 to <65 years, which nobody chose; a
starter you saved yourself now asks for what you left open. Choices: (a) the hold opens the sheet with ASA and age
unanswered, one or two more taps a case; (b) keep the values, and name them in the message that follows with a way to
change them; (c) leave it. Recommended: (a), because a wrong ASA class reaches ACGME. If nothing is decided: (c).

**[Answered, D-121] GAS2-S5-14: the Log tab when many cases wait to be filed (S-446).** Where: Log, Cases. Ready to file shows up to ten
cards before the shortcuts, so on the small iPhone one waiting case already puts them off the first screen, and from ten
cases a template needs two or three swipes. Choices: (a) three cards, then "Show all"; (b) the shortcuts above the lists;
(c) leave it. Recommended: (a). If nothing is decided: (c).

**[Answered, D-121] GAS2-S5-15: put the newer name rules on the test server.** Where: `supabase/functions/_shared/deidentify.ts`, the server's
second check of a case text. The phone removes names first with the new rules (S-338, S-455), so nothing is less safe than before;
the server's copy on gas-dev is the version of 18 December. Choices: (a) a session deploys `case-build` to gas-dev, as on 18
December, and compares the source; (b) wait for the next change to that function. Recommended: (a). If nothing is decided: (b).

**[Answered, D-121] GAS2-S5-16: remove more names, or keep more words (S-460).** Where: every place a case is typed, pasted or imported. A name in
lower case can stay ("Colette kowalczyk 62F CABG" keeps "kowalczyk"): about 15 % of invented lines with a name, nearly all in lower or
mixed case. Choices: (a) an unknown word that touches a removed name goes with it, so now and then a word of the operation goes too and has
to be typed again; (b) the same, with a tap to put the word back; (c) leave it. Recommended: (b), in session 6b, measured before
it is kept. If nothing is decided: (c).

## After the approval of 21 December 2026 (D-118)

**[Answered, D-119] GAS2-S5-7: two more sessions.** Where: the program. The eight approved changes bring session 6 to 30 units; a session
holds 8. Sessions 6 and 7 are therefore each split in two (6a, 6b, 7a, 7b), so six sessions remain after session 5
instead of four. Four older units moved to the overflow list: U6.1 library pages, U6.2 small batch, U6.5 milestones and
U6.7 the message to an attending. Choices: (a) this plan; (b) keep four sessions and move the case store, or the
starting totals and the spelling work, to 2.1. If nothing is decided: (a).

**[Answered, D-119] GAS2-S5-8: the dantrolene limit on the older malignant hyperthermia page (S-364).** Where: OR, Crisis, the older
Malignant Hyperthermia page kept from v1.0.0. Step 4 says "up to 10 mg/kg" and its calculator shows a "Max Total". The
newer page says 10 mg/kg is not a hard maximum. Choices: (a) make the older page say the same, with the MHAUS page as
source and a Corrections row; (b) ask an attending first; (c) leave it. Recommended: (a). If nothing is decided: (c),
because D-12 keeps v1.0.0 content.

**[Answered, D-119] GAS2-S5-9: a case on ACGME by your word, with no site or attending.** Where: Log, Progress. D-88 counts a case only when
both are present. Choices: (a) count it, because you said ACGME already has it; (b) leave it out until both are added. If
nothing is decided: (a), in session 6b.

**[Answered, D-119] GAS2-S5-10: when drug pages get one row per use (S-361).** Choices: (a) session 7b, so the last proof session covers it;
(b) session 9, as approved. Recommended: (a). If nothing is decided: (b), with every drug page checked again.

**GAS2-S5-11: the dantrolene limit on the drug page (S-366).** Answered 21 Dec 2026: (a), correct it (D-120).

**GAS2-S5-12: two lines on the malignant hyperthermia page for an attending (S-367).** Step 5 lists cold gastric and bladder
lavage; Rosenberg 2015, cited on the same page, calls both contraindicated. Step 8 aims for urine output above 2 mL/kg/h,
as two of its sources do; the Japanese 2025 guideline says 1. If nothing is decided: both stay.

**The two permission letters (S-362).** They were handed to you in chat. Both can go now: the pages
they offer screenshots of are corrected (S-363, S-364, S-365). A "no" from either society would
conflict with D-12 for those pages.

## UltraCode session 4 • 21 December 2026 UTC

**GAS2-S4-1: where My checklists sits on Plan (U4.1, S-085, S-046a).** Where: Plan tab. Before U4.1 My checklists was in
Plan's top row beside Tonight's board, on the first screen. Since U4.1 the board manager folds under the plans, so My
checklists is the third row of Plan's "Get ready" list (Tonight's board, Paste a plan, My checklists, Room preparation,
Find a procedure); on a clean 375x667 phone it is one scroll down. Choices: (a) keep it in the list; (b) put a My
checklists row back on the first screen (Plan's fold goes from 9 to 10 controls); (c) reach it only from Today or the
case page. If nothing is decided: (a); the case page's "Use one of mine" still opens it in one tap.

**GAS2-S4-2: how many digits a calculator result shows (U4.6, S-194).** Where: every tool page (`/tool/<id>`). Results
show up to six significant digits, for example BMI 24.2215 kg/m², BSA 1.81812 m², drip 0.0266667 mcg/kg/min, while
the formula block says results are rounded for readability. Choices: (a) keep the raw digits; (b) round on display
only, for example BMI and kg to 0.1, m² to 0.01, mcg/kg/min and mcg/min to three significant digits (the calculation
and its tests unchanged); (c) a per-tool rule set with an attending. If nothing is decided: (a).

**GAS2-S4-3: how much of a summary a Library result row shows (U4.4, S-088).** Where: Library search results. Five
build passes tried to shorten each summary to a line or two at a clause end; every rule found still dropped a caution
or a limit from somewhere in the catalog (for example a glucose target in the kidney-pancreas setup, 'avoid ketorolac
in the first 24 h' in breast reduction). Since then rows show each summary whole, as before U4.4, so a few setups take
9 to 11 lines at iPhone SE width. Choices: (a) keep summaries whole; (b) cut only at a sentence end, and accept that a
later sentence may carry a caution; (c) rewrite every setup summary to lead with the technique in under 70 characters
(a content change, cited and logged). If nothing is decided: (a).

**GAS2-S4-4: the crisis screens at the largest text size (S-192, S-199).** Where: OR → Crisis, on a small iPhone with
the largest accessibility text. (1) The crisis list: the title, the safety sentence and the amber caution notice fill
the first screen, so the first protocol starts after one scroll (the notice alone is about two screens tall at that
size). Choices: (a) stop the notice and the subtitle growing past a set size at accessibility sizes; (b) at those
sizes only, put the notice after the list; (c) leave it, one scroll to the first protocol. The OR tab's Crisis chip and
each protocol's own page are unaffected. (2) A protocol's title splits inside a word ('hypertherm / ia',
'Perioperative' on anaphylaxis) because the title may not shrink below body size at the largest text (GAS2-U16-1 (a)).
Choices: (a) let a title shrink to fit its longest word, as an exception to GAS2-U16-1; (b) leave the split. If nothing
is decided: (c) for the list and (b) for the title.

**GAS2-S4-5: the Tools screen's first-screen budget (U4.7, S-091).** The program set /or/tools to 10 or fewer controls
on a 375x667 first screen; once the subtitle and eyebrow went, a third tool row fits, which makes 11. The lead restated
the bound to 11 (the program file records it). Choices: (a) keep 11; (b) back to 10, by taller rows or one fewer tool
row above the fold. If nothing is decided: (a).

**[Approved, D-118] GAS2-S4-6: cases that are already on ACGME (larger change, proposed for session 6, size M).** Where: the case import
and the Log tab. An imported or older case becomes "ready to file" once it is complete, and nothing lets the resident
say it is already on ACGME, so someone who starts using Gas mid-training could file duplicates. Proposal: the import asks
"Are these already on ACGME?" (Yes, all / No / Some, nothing preselected); Yes means "On ACGME, by your word": counted in
Progress, never offered for filing, never shown as filed (D-13 keeps that for read-back). It adds a filing state, so
ADR-001 would get a line. Choices: (a) add it to session 6; (b) leave it for 2.1. If nothing is decided: (b).

**[Approved, D-118] GAS2-S4-7: starting totals (larger change, proposed for session 6, size M).** Where: Log, Progress. Progress counts only
cases in Gas, but pace counts from the residency start, so a CA-2 or CA-3 who installs Gas reads "behind" on nearly every
row. Proposal: one optional sheet, "Totals ACGME shows today": one number per minimum and an as-of date; each row then
shows "31 from ACGME on 21 Dec + 4 in Gas", and Gas cases dated on or before that date are not added twice. It changes
what Progress means under D-88. Choices: (a) add it to session 6, before U6.3; (b) leave it for 2.1. If nothing is
decided: (b), and session 6's deficit guidance will be right only for someone who logged in Gas from the start.

**[Approved, D-118] GAS2-S4-8: use ACGME's own spelling of a site or attending (larger change, proposed for session 7, size M).** Where: the
filing screen's match card. The form accepts only its own spelling, so a name typed another way stops Submit, and the
next case stops the same way. Proposal: when the page's name differs, one tap ("Use ACGME's spelling") writes it into the
Gas case and remembers the pair on the phone; nothing pairs without a tap, and the card still compares exact text.
The same stop happens for airway, line and monitor words (S-329, seen 21 Dec 2026): when the form has no box with Gas's
label, ticking the right box on the page does not open Submit. The approval would cover both.
Choices: (a) add it to session 7, proved on the mock; (b) wait for the live form (D-31). If nothing is decided: (b).

**[Approved, D-118] GAS2-S4-9: permission for the society-derived tables (needs you, before session 9).** Where: the anticoagulation table
(summarized from the ASRA guideline), and the MHAUS and LAST crisis summaries. Every line is cited and in our own words,
but no session has asked the societies whether they want permission for use in an app. Choices: (a) write to ASRA and
MHAUS now, since an answer can take weeks; (b) take legal advice first; (c) publish with citations as now. Nothing in the
app changes meanwhile (D-12). If nothing is decided: (c), and the question is asked again at session 9.

**[Approved, D-118] GAS2-S5-1: keep a typed note when iOS closes Gas (larger change; needs your yes).** Where: Start a case. A note typed
there lives in memory only, because it has not yet passed the identifier check (D-07). iOS closes apps it has not shown
for a while, so a resident who types half a note, answers a page and returns can find the field empty (seen in the kill
test of 21 December 2026). Choices: (a) when Gas leaves the screen, run the on-device identifier check and keep only the
cleaned text, for the same day, deleted once the case is started or the draft is discarded; (b) leave it as it is. (a)
recommended for session 6: nothing unchecked is ever stored, but it is a new place where text rests on the phone, so it
gets a threat-model row and an adversarial review first. If nothing is decided: (b).

**[Approved, D-118] GAS2-S5-2: one record per case (larger change; needs your yes).** Where: under every case screen. A prepared case and its
log entry are kept in two separate stores, each saved as one block. Several faults found this week come from that split: a
case that reads Planned after it was logged (S-252), a delete that leaves the log entry behind (S-263), cases missing from
To finish (S-303), and every checklist tick rewriting all prepared cases (3.5 MB a tick with 300 of them, S-321). Each is
being fixed on its own now. Choices: (a) plan a single record per case, prepared then logged then filed, saved on its own,
in session 6, with a design note, a migration that keeps the old stores as a backup, and the kill tests run again; (b)
keep the two stores and go on fixing faults one at a time. (a) recommended, before the App Store build: a migration is
easier while the testers are few. If nothing is decided: (b).

**GAS2-S5-3: a persona bug bash at the end of every session (process; default yes).** One round on 21 December 2026 found
62 defects that 2,397 tests and 31 browser checks had passed; six were wrong numbers or lost cases. Choices: (a) one
round per remaining session, its severity 3 and 4 findings fixed before the session closes; (b) only sessions 5 and 8, as
planned. If nothing is decided: (a).

**[Approved, D-118] GAS2-S5-4: one line per use on drug pages (larger change, proposed for session 9, size M).** Where: the dose card of the
drug pages. Today a drug with several uses is one flowing sentence: sugammadex reads "Moderate block (TOF count ≥ 2): 2
mg/kg IV; deep block (count 0–1, post-tetanic count ≥ 1): 4 mg/kg IV; immediate reversal: 16 mg/kg IV". Proposal: each use
on its own row, use on the left and amount on the right, cut only at the semicolons already in the text, so no word or
number changes. Choices: (a) add it to session 9; (b) only for drugs with three or more uses; (c) keep the sentence. If
nothing is decided: (c), with every amount of a list in bold (S-332, done).

**[Approved, D-118] GAS2-S5-5: the first dose is easier to find on a crisis page (larger change, proposed for session 6, size S).** Where: the
crisis protocol pages. Seen on the iPhone 17 Pro simulator, 21 December 2026: on malignant hyperthermia the first screen
holds no dose, and in step 3 "2.5 mg/kg" is plain text, though a dose is bold everywhere else in Gas. Proposal, no word or
number changed: (1) doses in the steps are drawn as on drug pages; (2) under the title, one tap ("Step 3: dantrolene") goes
to the step that holds the first drug, on pages where that step is not on the first screen. The step order, the notices
and the confirm-weight step stay. Choices: (a) both; (b) only the bold doses; (c) leave the pages as they are. If nothing
is decided: (c), because these pages were pinned on purpose (U4.5). Recommended: (a).

**GAS2-S5-6: from what age does a burn patient under 30 kg get the adult urine target?** Where: Library → Burn
resuscitation. The cited chapter (Morgan & Mikhail 7e ch 39) gives the higher target to "children weighing less than
30 kg" and names no age; an 80-year-old of 29 kg was getting the child's line. Choices: (a) under 18 is a child
(built, S-296); (b) another age you name; (c) ask an attending first. If nothing is decided: (a) stays.

## UltraCode session 2 • 18 December 2026 UTC

Session 2 reached the pause on 19 Dec 2026 (fourth sitting): Capture opens as a native iOS sheet (U2.2b, S-138),
colour means one thing (U2.3c), and all 68 drug pages share one layout (U2.8c). The before and after gallery is
`ops/audits/shots/ultracode/index.md`. Next is yours: build A and the ten-minute phone look, step by step in
`ops/TESTFLIGHT-REVIEW.md` item 403. Session 3 starts after that. The running log is
`ops/audits/ultracode-s1-needs-owner.md`.

**Asked at the pause (program §2; answer any time; each default holds until you say otherwise).**
- Native modules: `expo-keep-awake` declared (already in the binary; used on crisis and in-room pages): default yes.
  `expo-store-review` (U7.7): default no. `expo-quick-actions` (U7.6): default no. `expo-widgets` (optional track):
  default 2.1 (memo `ops/design/WIDGETS.md`).
- The recap memo `ops/design/RECAP.md`: U7.5 builds it only if you approve; default not built.
- GAS2-PROD-2 (above, in session 1's section): who sets up gas-prod; it must be done before session 9.
- GAS2-L17-1 (session 1's section): the listing's filing wording before a live filing exists.
- D-73: may a consenting resident try the read-only half of the filing walkthrough on build 1? Default: D-73 stands
  (after the final test build), and a field-map fix then needs a follow-up session.
- May a CA-year chip set a 1 July residency start? Default yes, editable.
- The standing defaults of GAS2-31, GAS2-S007-1, GAS2-S030-1, GAS2-Y05B-1, GAS2-D91-1 and GAS2-K31-1 stay unless you
  change them.

**GAS2-S2-1: where Preferences lives on Today (U2.6b, S-006).** Where: Today, top right and the foot of the page.
The program says Today's duplicate Preferences entry goes and the one that stays keeps the title "Preferences, backups
& about", which is the foot link, so Today has no header gear now (Plan, OR, Log and Library keep theirs). S-049 came
from your feedback that settings were hard to find with only that link, and on the small phone it is below the fold.
Choices: (a) as built; (b) keep the gear on Today too (one more control on the first screen). Default (a).

**GAS2-S2-2: Today's first-screen budget (U2.6b, S-006).** Target 9 controls and 40 words with no case ready (10 with
the filing strip); measured 12 controls and 62 words (12 / 63 with the strip, 13 / 58 for a learner) at 375x667. Most
words are the next case's two-line "Next:" clinical line, which is never clipped. Choices: (a) accept these numbers
as Today's budget; (b) a later unit makes Pace and This week display-only or moves them below the fold; (c) shorten
the hero. Default: the miss is recorded and S-006 stays in progress.

**GAS2-S2-3: the colour of three warnings (U2.3, S-077; D-60).** (1) The ACGME read-back mismatch card: default rose
(amber would look like the "set" state). (2) A drug page's standing warning (for example propofol's apnea line): the
U2.3 rebuild makes it the amber notice with the caution icon, because D-60 keeps red for crisis and destructive
actions; say if you want it rose. (3) A slider's typed-value error: default rose. Choices for each: rose or amber with
the caution icon.

**GAS2-S2-4: rebuilding a unit after a failed review (extends GAS2-S1-1).** Under program §4.5 a unit whose review
fails after its fix is not applied. This session rebuilt such units from their last patch with only the reviewer's
fixes, then reviewed them fresh: U1.6c, U2.6b, U2.7b (applied) and U2.2b, U2.3b (in progress). Each rebuild found and
fixed a real problem (a weight threshold shown larger than the dose, a delete that no longer went back, a duplicate
case on a Crisis detour). Two more readings to confirm: U2.6b was applied although its last review failed, because the
only item was a missing record of changed test assertions (now written into S-006); and U2.4, U1.7 and U2.7 each got
one fix pass more than the program's one. Choices: (a) keep doing this; (b) leave such units for you. Default (a).

**GAS2-S2-5: the case page's first screen (S-118, S-004).** Measured 12 controls and 42 words above the fold at
375x667 against 7 / 40; the tool row must stay in place (D-75). Choices: (a) accept 12 / 42; (b) a later unit moves
Edit list and the first checklist row's source button below the fold. Default: recorded, S-004 stays in progress.

**GAS2-S2-6: the dose's size on drug pages (S-110, 04-DESIGN-SYSTEM §2.4).** The design system's hero number is
34 pt; drug pages use 22 pt (the size the propofol line had before) because 34 pt would add a ninth font size and,
capped as specified, shrank below the text beside it at the largest sizes. Choices: (a) 22 pt as built; (b) 34 pt
uncapped. Default (a).

**GAS2-S2-7: inhaled agents have no large number (S-110).** For sevoflurane, desflurane, isoflurane and nitrous oxide,
the MAC values are percentages, not doses, so no number is drawn large; every number is still shown. Choices: (a) as
built; (b) make the MAC value the large number. Default (a). (Not a clinical value change; display only.)

**GAS2-S2-8: Crisis from Capture when Capture is a native sheet (Y-11b, S-138).** With the native sheet on, tapping
Crisis closes the sheet and keeps the draft in memory only (it is gone if Gas is closed); the alternative is a new
crisis screen that opens over the sheet. Choices: (a) memory hold as built; (b) a crisis screen over the sheet.
Default (a); the native sheet stays off until its simulator check.

**GAS2-S2-9: the edge of Today's "ready to file" strip in light mode (S-134).** The strip is now an amber fill with no
border (the design rule: a border or a fill, never both). In light mode it separates from the page by colour only
(warm cream on cool grey, 1.01:1 in brightness), also in Increase Contrast; its icon, bold title and chevron are above
7:1. Choices: (a) as built; (b) a deeper amber fill in Increase Contrast only. Default (a). Related: S-141 (4) asks whether the strip should be amber at all (it is not a hazard); a choice (c) is to make it slate or teal.

**GAS2-S2-10: the v1 airway summary against STOP-BANG (S-142; D-12, may need an attending).** On the v1 Airway screen
the summary card reads "Airway: LOW RISK" while STOP-BANG shows 5 of 8, "High Risk OSA" (found by a design critic,
present before this session). The summary may be meant to score the airway exam only. Choices: (a) keep as is and
say so; (b) a cited correction (Phase V row) so the summary mentions the STOP-BANG result. Default (a); nothing changes
without a source (D-12).

**GAS2-S2-11: colours that the colour unit kept or decided (U2.3c, S-077 with S-133; D-60).** (1) The evidence scale
(Guideline teal, Strong green, Moderate amber, no caution icon), because a test needs four distinct tones and the badge
also shows bars and words: default keep; or slate with the bar count only. (2) v1 PONV tiers: Low green, Moderate plain,
High amber with the caution icon (were green, orange, red; words and numbers unchanged): default keep; or Moderate
amber too. (3) The v1 crisis list: every protocol card and header red (was each protocol's own colour, red, orange or
yellow): default keep; or slate cards with a red icon. (4) Green for results such as "LOW RISK" and lab "NORMAL" (S-141):
default keep as a severity scale.

**GAS2-S2-12: the native Capture sheet at the largest text (S-138).** The Cancel and Crisis row is now pinned above the
scroll area and 16 pt below the sheet's top, so it never scrolls away and the grabber never covers a button; at the
largest text it takes about 75 pt. Closing Capture after Crisis from a case page lands on OR, not the case page; the
note stays held. Choices: (a) as built; (b) a later unit keeps the case page under the sheet (needs a pinned crisis
test changed through the table procedure). Default (a). Also found at the pause (S-156): at the largest text with the keyboard up, the Capture primary is under the keyboard on the Pro.

**GAS2-S2-13: Crisis on Today at the largest text size (S-145; D-74).** On the small iPhone at the largest Larger Text
size, Today's one Crisis chip is below the first screen (the date, the capture bar and the next case fill it). D-74
keeps one Crisis chip on Today and no Crisis in Today's header. Choices: (a) move the chip above the next-case card at
accessibility sizes only; (b) at accessibility sizes put Crisis in Today's header instead of the chip (a narrow
exception to D-74); (c) leave it (one scroll). Default (a). At the pause the iPhone 17 Pro at the largest text shows the same (gallery image today_light_largest_after.png), so it is not only the small phone. Default (a) built (9f1cc91, S-145) and seen on the SE at the largest text (scratch/ultracode/s3/native/r1/se_today.png); choosing (b) or (c) reopens S-145.

**GAS2-S2-14: Which dose a drug page makes the focal number (S-152; needs an attending).** Since U2.8 the first dose of
the dose line is drawn as the large number. On three pages that emphasis needs a clinical look (no value changed):
drug-8 Succinylcholine shows the v1 '1–1.5 mg/kg IV (RSI)' large, under a label line giving 0.3–1.1 mg/kg (average
0.6); drug-11 Epinephrine shows the v1 'Bolus: 10–20 mcg IV' (not verified in the drug check) large, under the note
that no universal push-dose value is shown; drug-4 Midazolam shows the 1 mg increment, not the 2.5 mg ceiling.
Choices: (a) keep the first dose as the focal number everywhere; (b) a per-drug choice of which dose is drawn large,
set by an attending; (c) no large number on drug-8 and drug-11 until an attending rules. Default (a).

## UltraCode session 3 • 19 to 20 December 2026 UTC

**GAS2-S3-1: Start a case within its 9-control first screen (U3.2, S-082; D-61).** Where: Start a case (Today → Paste or
type a case), on the small iPhone. The program asked for Yesterday and date chips, one chip row for When, Read as and
Suggestions, and Starters behind one row; all of it on the first screen measured 11 controls against the enforced 9.
As built (U3.2, S-082): the Suggestions chip shows only once you have typed something (always when adding to a case); Starters sits
inside More options; More options is hidden on a board. Every capture screen measures 9 controls. Choices: (a) as
built; (b) Suggestions always visible, moved into More options; (c) Yesterday moves into the opened day row (two day
chips plus Other day). Default (a). The day Start a case picks first stays Tomorrow, as before. Also on the board sheet with nothing typed yet:
More options (Detailed plan review, Starters) shows only once text is typed, because Manage board takes the ninth
control. Choices: (a) as built; (b) drop one day chip on the board sheet so More options fits; (c) move Manage board
into More options. Default (a).

**GAS2-S3-2: filing a case dated after today (S-163).** Where: Quick Log's File now on ACGME, Ready to file, Submit all,
the log sheet's Log and file now and the weekly review. As built (43b4a6f, S-163, default a): a case dated after today
is logged but not offered for filing until its day; its filing screen says "Can be filed from <day>" with no Submit.
Choices: (a) as built; (b) allow filing early. Default (a), because an ACGME entry for a case that has not happened yet
would need editing on ACGME if the case is cancelled.

**GAS2-S3-4: when the first-run sheet opens (U3.7, S-083; D-74).** After the sample case, Gas asks your year, main
site and usual attending once. As built: a card on Today under the Crisis chip, and the sheet opens only from its Set
up button, so Crisis stays one tap away. Choices: (a) as built (one tap more on first run); (b) the sheet opens by
itself with Crisis in its bar; (c) opens by itself with no Crisis (not recommended: a protocol is then 3 taps away).
Default (a).

**GAS2-S3-5: what the day's wrap-up shows (U3.6, K-23a).** Where: Log tab, Wrap up. As built (a346f7c, 85b252c): open cases from
the last 7 days in one list with a header per day and one Log button; days after today are left out (a wrap-up is for
cases already done; planned cases stay on Plan and OR); a case that owes nothing shows the values it will log, suggested
ones marked Suggested, and is logged only after you tick it; an open case older than seven days is offered by
Today's "Log earlier cases (n)" (session 4 found that button, like "Log all of today's cases", logs suggested values without showing them: S-185, fixed before the default stands). Two more suggested fields (airway, lines, monitoring) were not shown in the wrap-up either (S-189). Choices: (a) as built; (b) include planned
future days behind their own header. Default (a).

**GAS2-S3-6 (closed 27 Dec 2026, nothing needed from you):** the simulated Face ID of the iPhone 18 Pro Max can be set
from the command line, so the Pro Max is in the picture matrix since C2, and S-166 is done.

**GAS2-S3-3: the glass tab bar at the largest text (S-160).** At the largest Larger Text size the native tab bar's
Liquid Glass shows the large text behind it blurred (scratch/ultracode/s3/native/r1/se_today.png). It is the system
material of the native tab bar. Choices: (a) accept; (b) an opaque bar at accessibility sizes (needs a check that the
native tabs allow it). Default (a).

## UltraCode session 1 • 18 December 2026 UTC

**GAS2-U18-1: may U1.8 (native shell) be rebuilt in the next session (Y-11)?** U1.8 passed the web gate but its
review failed after its fix pass (an iOS keyboard offset under the new header, a flag pin widened outside the table,
the v1 bar's Crisis inset on the web), so it was not applied and session 1 stopped (program §4.7). Choices: (a) the
next session rebuilds it from scratch with the review's items in its brief, as U1.3 was (default); (b) it waits for a
decision like D-112 first; (c) native tabs move to 2.1. Default if nothing is decided: (a).

**GAS2-S1-1: three readings to confirm (low).** (1) U1.3 failed review after its fix, was not applied, and was rebuilt
from scratch in a later round with the reviewer's fix (S-073); the session treated that as allowed without asking.
(2) U1.7 got two small fix passes after its first build (critic on the Row at the largest size, then the reviewer on
the check mark and stepper sign) instead of being left out (B-15). (3) When typing from a refused notes save is
dropped because newer notes were saved, the dropped text is not shown (S-111, S-113). Defaults: all three stand as done;
say if you want such cases to wait for you.

**GAS2-U16-1: how big titles may grow at the largest text sizes (S-110, U1.6).** Settings → Accessibility → Larger Text
lets a user make text very large. Today a screen title such as "Resident case log" grows until a word breaks in the
middle on an iPhone SE. The design system (`ops/v3/fable/04-DESIGN-SYSTEM.md` §2.4) caps titles (screen title 1.5x,
section 1.6x, card 1.8x) and drops screen and section titles to the card-title size at accessibility sizes. Built that
way, titles stop at about 31 px while body text keeps growing to 57 px, so a title ends up smaller than the text under it.
Choices: (a) no cap on titles at accessibility sizes, keep only the drop to the card-title size, which alone stops the
mid-word break (the design critic's recommendation; departs from 04 §2.4); (b) keep the 04 §2.4 caps and also cap body
text at accessibility sizes (smaller text for people who asked for large text); (c) keep 04 §2.4 as written and accept
titles smaller than body text. Recommended and default: (a). If nothing is decided, the next UltraCode session rebuilds U1.6 with (a) first.

**GAS2-HQ-2: textbook Drive IDs are now in a public repository (urgent; S-103).** This repository is public on GitHub
(`gh repo view`: visibility PUBLIC). D-94 (commit 4bbe3ba) moved the textbook index from the private studio-hq into it:
`ops/knowledge/anesthesia/DRIVE-FILES.csv` (about 313 Google Drive file and folder IDs for the textbook PDFs, Morgan &
Mikhail, Barash, Miller, Jaffe and others), the "Anesthesia Reference" folder link in `REFERENCE-INDEX.md` and one ID
in `scripts/fetch.md`. If any of those files or folders is shared as "anyone with the link", anyone can now download the
books; even if not, the library list is public. Removing the files now does not unpublish them: they stay in git
history, and only you can approve a history rewrite (sessions never rewrite `main`). Choices: (a) make this repository
private (GitHub → Settings → Danger Zone → Change visibility; first check that nothing public is served from it, such
as GitHub Pages for `docs/privacy-policy.html`, which the App Store listing links); (b) keep it public, check in Drive
that every textbook file and the folder are "Restricted" (not "anyone with the link"), and let a session move the IDs
to a private place and leave a pointer here; (c) (b) plus a history rewrite you run or approve. Recommended: (b) now,
because it closes the download risk in minutes whatever else you choose, then (a) or (c). Default if you say nothing:
nothing changes in the repository, sessions add no more Drive IDs here, and the GAS2-HQ-1 step that deletes studio-hq
waits (studio-hq still holds S-01 to S-05, GUIDE.md, drive-kb/ and find_source.py, which were not copied, S-104).

## Run 146 • Y-05b first batch (lap chole), 17 December 2026 UTC

**GAS2-Y05B-1: two lap chole "Watch for" items stay over three lines (Y-05b, low priority).** Library → Lap chole →
Case checklist → Watch for: the capnothorax item and the CO₂ embolism item each draw six lines at iPhone 15 width. Each
holds three signs, a diagnosis and three to six steps with a condition ("needle decompression or chest tube if
unstable"; "ACLS if the heart stops"). Cut to 120 characters they still draw four lines and lose a step, so under D-91
they stay unchanged. Choices: (a) leave them as they are (what the app does now); (b) split each into two items, signs
and diagnosis on one line, what to do on the next, with a Corrections row each; (c) clamp them to three lines with a
More, as Quick lines are. Recommended and default: (a), because these are crisis steps that should stay in one place
and whole; (b) is the fallback if long items bother you on the phone. The same question will come up on every setup's
Watch for list, so one answer covers later batches.

## Run 145 • Unattended loop, 16 December 2026 UTC

Answered 17 Dec 2026: GAS2-M12-1 (option a), now D-90; GAS2-Y05A-1 (option c), now D-91. 18 Dec 2026: GAS2-L11-1 resolved (D-92, ops/CONSIDERATIONS.md); GAS2-VD52-3, GAS2-VD52-4 and the attending read of item 355 moved to the final attending review in ops/TESTFLIGHT-REVIEW.md (D-93); GAS2-SMTP-1 done (custom sender saved by the owner, code templates written by the session); GAS2-C23-3 done (case-build v12 deployed to gas-dev by the session, source identical to main).

**GAS2-D91-1: drug-page dose lines stay whole (Y-05a, low priority).** Under D-91 every Quick line on a library page
now shows three lines with a More, except on the 67 drug pages: their 47 long Quick lines are label doses and cautions
(for example "Usual induction dose in the label: 0.3 mg/kg IV over 30–60 seconds, …"), and cutting them could put a dose
ceiling behind a tap. Choices: (a) keep drug-page dose and caution lines whole (what the app does now); (b) clamp them
like other Quick lines. Recommended and default: (a); nothing to do unless you want (b).

## Run 144 • Label sweep, 16 December 2026 UTC

**GAS2-L17-1: the 2.0 App Store listing (L-17a).** The live description still says "AnesthAssist", "80+ drugs" (the app has 67 monographs) and "15+ crisis protocols" (13), and says nothing about filing to ACGME or AI. A draft with a source for every claim is in `ops/drafts/appstore-listing-2.0.md` (name, subtitle, promotional text, keywords, description, What's New; all within App Store Connect's limits). Two choices in it: (1) describe filing inside Gas before a resident has filed one real case on the live ACGME site (D-31), or word it as "designed to"; (2) keep "CRNA" in the keywords. Recommended: (1) "designed to" until D-31; (2) keep. Default: the draft waits, and nothing changes until you submit 2.0.

**GAS2-HQ-1: two GitHub steps to finish retiring studio-hq (D-94; yours, about 5 minutes).** Everything Gas used is now
in this repository. (1) The claude.ai plugin marketplace "vparmar-studio" was served from studio-hq; its file is now in
this repository. In claude.ai → Customize → Plugins, remove the `VParmar0312/studio-hq` marketplace, add
`VParmar0312/Gas_Anesthesia_Assist_VP` instead, and re-add the plugins you use (`ops/standards/CLAUDE-PLUGINS.md` §3).
(2) Then delete studio-hq: GitHub → VParmar0312/studio-hq → Settings → Danger Zone → Delete this repository. Do (1)
first, or the plugins stop updating. lag-anesthesia-subi and Residency Wrapped carry their own copy of the studio
rules and do not need studio-hq to build. Default: studio-hq stays on GitHub, unused.

**GAS2-VD52-2: answered 16 Dec 2026 (run 144).** The owner saved "Part 9: Adult Advanced Life Support" to the anesthesia Drive folder. It is a browser print of the article: the supportive text reads, but the numbered recommendation tables with their Class and Level of Evidence, and the figures (including the drug figure and the bradycardia and tachycardia algorithms), carry no text in it, and lines are cut at the right margin. What it settled is in V-D52j and V-D52f3; the numbered bicarbonate recommendation is still unreadable and is listed as not verified on the page. If you want that last item closed, the publisher's own PDF (the "PDF" button on ahajournals, not a print of the web page) would do it; otherwise nothing further is needed.

**GAS2-R12-1: answered 16 Dec 2026 (run 144, D-88): (a).** Progress counts only cases that could be filed and names the rest; cases carried over from the older log keep counting.

**GAS2-K31-1: allow four help-page hosts for the calendar-format check (K-31).** K-31 must read each vendor's help
page on subscription links before `ops/design/CALENDAR.md` can drop its [UNSOURCED] marks. The research environment
does not allow qgenda.com, amion.com, support.google.com or support.microsoft.com, and a session cannot add hosts
without your approval. Choices: (a) approve adding those four hosts to "Anesthesia studio research" when a session
asks (one prompt); (b) paste the four pages' text into a session; (c) leave K-31 open; the parser already handles the
formats from synthetic fixtures. Recommended: (a). Default: (c).

**GAS2-VD52-1:** answered in run 143 (D-87): the WHO host was approved and v1's 25 stays.

## Run 140 • Server route table, review fixes, carotid category • 16 December 2026 UTC

**GAS2-C23-1:** done by the owner on 16 Dec 2026 (run 143): `scripts/testflight.py deploy` from main 00e6372 deployed case-build (prompt case-build-2026-12-16a) to gas-dev; the CLI printed "Deployed Functions on project ahcrfvhhxblbvpfqkjov: case-build". P-09d can now run.

**GAS2-S030-1: four tool-row choices the cited review left to you (S-030c).** Jaffe 6e and the STOP-Bang papers disagree with some fixture labels, and changing them would lower a held-out recall floor, so nothing was changed. (1) Cesarean: Jaffe §8.3 gives neuraxial doses and no labor pump; swap labor-epidural for neuraxial-dose (recall 56/64 -> 55/64 unless the "0900 Cesarean delivery epidural" label is changed with it)? (2) Lap splenectomy: drop block-by-surgery (§7.7 names no block)? (3) Children: hide block-by-surgery on a child's case (its pairings come from adult sources)? (4) Known OSA with hypertension: stop showing STOP-Bang (Chung 2008/2012 screen undiagnosed OSA)? Choices per item: (a) change it and relabel the fixture to match the source; (b) keep as is. Recommended: (a) for 1, 2 and 4; (b) for 3 until a paediatric regional source is read. Default: (b) for all four.

**GAS2-C23-2: the escalation costs (C-23).** A resident's case build now retries once on Haiku and then once on Sonnet when the answer fails the schema (most often a stop at the token limit). Worst case per tap: 3 calls, 3 of the 60 daily requests, about 20 times one Haiku call; every attempt is held and charged against the ceilings. Choices: (a) keep; (b) escalate after one failure, not two; (c) no escalation. Recommended: (a). Default: (a). Takes effect only after GAS2-C23-1.

**GAS2-C06A-1: one phone check before Supabase's `lock` option goes (C-06a).** The library warns that the option leaves in v3. This run dropped it, the stranger review found that a read could overlap a multi-part Keychain write, so the store now writes each key in turn and the option stays. To drop it later: on a TestFlight build, sign in, leave Gas in the background for over an hour, reopen it, and build a case with suggestions; it should not ask you to sign in again. Default: the option stays (a warning in the test output only).

**GAS2-ACGME-1: the ACGME's residents' Case Log guidelines (V-D52i caudal, D-02a CSE).** The program requirements on acgme.org do not say how a caudal or a combined spinal-epidural is logged, and no residents' Case Log guidelines document is published there (checked 16 Dec 2026; it may exist only inside ADS). Choices: (a) you or your program coordinator send the current Case Log guidelines PDF or a link from ADS; (b) ask the ACGME Anesthesiology Review Committee staff; (c) keep Gas's current convention (caudal logged as Epidural, ops/ACGME-RULES.md §4, D-52). Default: (c), and the rows stay open.

## S-041 • Populated OR tab • 15 December 2026 UTC



## Run 139 • Library page layout (S-008) • 14 December 2026 UTC





## Run 137 • Walk-through feedback on the build from main • 13 December 2026 UTC

**Sign-in (GAS2-34, still open, 3 minutes, no new build needed).** The app asks for a 6-digit code; Supabase sends a
link because the gas-dev email templates still use the link. Supabase dashboard → gas-dev → Authentication → Emails:
in **Magic Link** and **Confirm signup**, put `{{ .Token }}` in the body (text in `ops/guides/SIGN-IN-SETUP.md`
Step 1). Then sign in with the address you use for Supabase. If not done: AI suggestions and anything needing an
account stay off; everything on the phone still works.
Run 139 (14 Dec 2026): you asked for this to be done from the session. The connected Supabase tools can read projects
and run SQL but cannot change auth settings; email templates change only in the dashboard or through the Management
API (`PATCH https://api.supabase.com/v1/projects/ahcrfvhhxblbvpfqkjov/config/auth`, fields
`mailer_templates_magic_link_content` and `mailer_templates_confirmation_content`, Supabase docs "Customizing email
templates", read 14 Dec 2026), which needs a personal access token. The session asked for one through the secure
form and the request was declined, so nothing on gas-dev changed. Choices: (a) the dashboard steps above, 3 minutes
(default); (b) save a Supabase personal access token for api.supabase.com in the environment's settings and ask a
session to apply the same template text through the API.




## Run 136 • TestFlight feedback on 543a38f • 13 December 2026 UTC

The installed build 543a38f is from run 121; the Face ID loop it shows was fixed in run 123 (B-14a). Build from current
`main` (commands in `ops/guides/TESTFLIGHT-LOOP.md`) and check item 287. Roadmap answers: `ops/guides/V2-TO-V3.md`.











**GAS2-S007-1: a tally of cases that differ in age band or ASA.** Where: packet 007 (Repeat last × N), row S-007.
Plain version (asked 15 Dec): on Log, "Repeat last × N" saves N more cases that are copies of the last one, for days
with many similar cases (for example 4 epidurals). Today every copy gets the same age band and ASA; if one patient was
ASA 3 instead of 2, you fix that case afterwards. 06-FEATURES F16 suggested a step before saving that asks "Same age
band and ASA for all?" and lets you set each case's values when they differ. Choices: (a) keep the plain copy for 2.0 and add "same for all?"
in 2.x (default); (b) add the per-case question to the tally before 2.0 ships (about half a session). If nothing is
decided: (a).

## Run 135 • Today redesign (S-006) • 13 December 2026 UTC

Answered in run 135 and moved to `ops/DECISIONS.md`: GAS2-S006-1 (D-61), GAS2-CAL-1 (D-62), GAS2-CAL-2 (D-63),
GAS2-ICON-1 (D-64), GAS2-ICON-2 (D-65).

## Run 134 • Case page and device checks • 13 December 2026 UTC

FR1–6 were resolved in D-59 and D-60. S-004 and S-005 finished this pass below target.
See [measurements](audits/run-134.md). A new signed TestFlight batch is worthwhile for
[284–286](TESTFLIGHT-REVIEW.md), plus skipped 246–283. Default is to keep device evidence
open pending the owner’s build. Use synthetic cases for interruptions and test data.



Also: packet 016 (dose arithmetic for this patient) needs a clinician to review its weight-basis table before its
flag is turned on; one supervised filing on the real ACGME site is still the main thing only you can arrange.

3. **GAS2-S004-1: should the checklist depth default by training year?** Where: the case page, "Checklist depth"
   (Full · Focused · Minimal), `expo/features/CaseSections.tsx`. Today every resident starts at Full and Gas
   remembers what they pick. The spec (05 §4.4) wanted CA-1 Full, CA-2 Focused, CA-3 Minimal, taken from the ACGME
   "year in program" on the case. Not verified: whether year 1 on your ACGME form is the clinical base year or CA-1.
   Choices: (a) keep Full for everyone (default, nothing hidden unless chosen); (b) default by year, once you say
   which number is CA-1. If nothing is decided: (a) stays.

## Run 132 • Review pack ready for the final review, 13 December 2026 UTC

- `ops/review-pack/` is ready for Z-03 (README lists the files). Run the Fable session with `ops/prompts/FINAL-REVIEW.md`
  §3. If `main` changes before then, the next session re-runs the two pack scripts so screens and timings match.
- Optional, one host: competitor App Store screenshots come from `is1-ssl.mzstatic.com`, which this cloud environment
  refuses, so `COMPETITORS.md` describes listing text instead of images (Capnolog's web demo was walked in full).
  Choices: allow that host in the research environment for a later refresh, or leave it. Nothing waits on it.
- Five findings from the timed walks became rows Z-02a–e (typed attending lost without Save, Start-from-plan with
  missing fields, unknown "Dr X" hidden in a first detail, largest Dynamic Type, first-launch choice under the tab bar).
  No decision needed now; Z-04 or the build order picks them up.

## Run 131 • ACGME confirmation, 13 December 2026 UTC

- A new signed TestFlight build is worthwhile. Install over the existing app. Check [281–283](TESTFLIGHT-REVIEW.md) and any skipped items from 246–280. On iPhone, compare Log → Your cases, the case preparation, File to ACGME and Weekly review. A pending case should lead back to confirmation even when fields are missing. Keep interruption and ambiguous list tests on the offline mock.
- D-31 still needs a consenting resident to verify the real page structure and iOS sign-in during ordinary use. If delivery is uncertain, check the actual ACGME list. Gas cannot establish non-delivery from an empty page. Do not deliberately interrupt a live submission.
- No new decision or clinical correction. Keep the gas-dev check for `case-build-2026-12-12d`, L-27 and faculty review open. See [run 131](audits/run-131.md) for what was tested.

## Run 130 • Typing, editor and privacy checks, 12 December 2026

- A signed TestFlight build is worthwhile for [276–280](TESTFLIGHT-REVIEW.md) alongside any missed checks from 246–275. On a small iPhone, check first-time typing, repeated Today shortcuts, Start a case, Quick Log, Crisis and return, Face ID, the app switcher and VoiceOver. Try the result details and atlas zoom as well. Record whether the explicit height controls work with the keyboard. Check a day boundary with synthetic drafts. Earlier records are unchanged.
- No new owner choice. Keep existing decisions and outstanding reviews below. [H-35b](design/IMAGE-POLICY.md) checks exported files on the owner's machine. It never grants rights or replaces consent and visual review. This run added no clinical images.

## Run 129 • Device review and planning, 12 December 2026

- A new signed TestFlight build is worthwhile for [checks 265–275](TESTFLIGHT-REVIEW.md). Follow [the sequence](design/RELEASE-2.md) for device, mock and resident checks. No native dependency or app identity changed. Keep 246–264 on the list if missed.
- Verify the deployed development prompt against `case-build-2026-12-12d`. [The offline report](evals/accuracy.md) shows four below-target fields and two evidence gaps. The public profile still inherits gas-dev. See [release recovery](guides/RELEASE-RECOVERY.md) before any release decision.

- Y-16. Review [the illustrated study](design/welcome-study.html). Approve [the six scenes](design/WELCOME-TOUR.md) or mark scenes to change. The study stays outside the app until approval. Y-18 waits for review.
- X-14. [V3 roadmap](v3/ROADMAP.md) follows D-58. Approve specific themes for phase tables or leave them proposed. Default is to keep building V2. No new cloud writes or pilots.

## Run 142 • D-52 drug rulings, and one session in the research environment

- **Where:** [TESTFLIGHT-REVIEW](TESTFLIGHT-REVIEW.md) items 340–353; ledger rows V-D52f1–f9, V-D52i, V-D52j, V-D52m.
- **What changed:** cited "Gas follows" notes beside v1 values for 20 drugs, two checklist differences and the v1
  pediatric succinylcholine card. One v1 value was corrected (sugammadex dose by depth, Corrections row, item 340);
  every other v1 value is unchanged.
- **Choice 1, for each of items 349–353:** keep the v1 figure with the cited note beside it (default), or change the v1
  figure to the cited one (a Corrections row each): amiodarone half-life names long-term use; neostigmine range stops
  at 0.05 mg/kg; etomidate adrenal suppression "12 h or more" instead of "about 8 h"; pediatric propofol top 3 mg/kg;
  methadone half-life shows 5–130 h. If nothing is decided, the notes stay beside the unchanged v1 figures.
- **Choice 2:** start one session in the "Anesthesia studio (research access)" environment for the rows that need a
  product label (DailyMed), the AHA 2025 adult text or GINA: V-D52f3 (epinephrine bolus, vasopressin note), f4, f5
  (ACLS regimens), f8 (ketorolac and acetaminophen maximums), f9, j, m. Default: they stay open; nothing in the app
  waits on them.
- **Choice 3 (V-D52i):** how your program logs a caudal (items 108 and 168). Default: Epidural with the Suggested
  marker, as built.

## Run 128 • D-52 rulings on v1 drugs and crisis protocols, and sources on the crisis screens

Nine Corrections rows to v1 wording, each with a literature or textbook source ([checks 261–264](TESTFLIGHT-REVIEW.md)): lipid bolus over 2–3 min and the TXA 8 h infusion (drug reference); LAST ventilation goal, midazolam 0.5–1 mg increments and the 2–3 min bolus (crisis); venous air embolism monitor ranking, needle decompression at the 4th–5th intercostal space anterior axillary line, ephedrine 5–10 mg in high spinal, and a 10 mg ceiling on extubation dexamethasone. Kept after a literature check: failed-airway 3 + 1 attempts (DAS 2015), weight-based heparin, magnesium 2 g over 20 min, calcium for MH hyperkalemia, idarucizumab 5 g, lipid maximum 12 mL/kg. Every v1 crisis protocol now shows its sources in a collapsed panel under the steps.

Nothing new to decide. Two rows need the research environment ("Anesthesia studio (research access)"): V-D52j (protamine label wording and bicarbonate in arrest: FDA label and AHA 2025 adult text) and V-D52m (PEEP in massive PE, bronchospasm epinephrine and ketamine doses). If no source turns up there, D-52 adopts Gaba 3e for V-D52m. Two rulings rest on Gaba 3e alone for want of a trial dose (LAST midazolam, high-spinal ephedrine); they stay on the attending review list.

## Run 127 • Three v1 calculator labels and the last cheat sheet

Three Corrections rows to v1 labels, no change to any calculated number ([checks 258–260](TESTFLIGHT-REVIEW.md)). The blood volume card now names the neonatal bands (under 1 year 80 mL/kg; term neonate 85, premature 95); men stay at 70 mL/kg after a literature check (D-52). The pediatric epinephrine and defibrillation labels add the 2025 PALS limits (max 1 mg; later shocks up to 10 J/kg or the adult dose); the arithmetic stays uncapped (D-14). New Library page and cheat sheet: adult airway equipment (Morgan & Mikhail 7e ch 19). The case-build prompt did not change; the pending redeploy (prompt 12d) is unchanged. Nothing new to decide. For the attending panel, when convenient: the infant blood volume band (the v1 arithmetic still uses 80 mL/kg for every age under 1 year).

## Run 126 • Antibiotic prophylaxis, two v1 dose corrections, two cheat sheets

New pages: antibiotic prophylaxis by procedure and pediatric airway sizes, with their cheat sheets ([checks 253–257](TESTFLIGHT-REVIEW.md)). Four Corrections rows in the ledger: the v1 antibiotic calculator's allergy alternatives now give clindamycin 900 mg and gentamicin 5 mg/kg (ASHP 2013), and the case setups give pediatric cefazolin 30 mg/kg instead of Jaffe's 25 (D-52) and adult 2 g instead of 1–2 g. The case-build prompt did not change; the pending redeploy (prompt 12d) is unchanged. Nothing new to decide. For the attending panel, when convenient: the pediatric cefazolin ruling and the extra dose at bypass start for children (page only).

## Run 125 • New Library pages; the case-build redeploy now carries prompt 12d

Four textbook rows: a PACU page with the modified Aldrete and PADS tools, a temperature page and an electrolyte page ([checks 249–252](TESTFLIGHT-REVIEW.md)). One de-identifier fix (L-31: lower-case "miss" no longer removes the next clinical words). Because the tool list and the de-identifier are copied to the server, the pending `case-build` redeploy (step 3 of the Mac guide, from the repository root) now deploys prompt `case-build-2026-12-12d`. Nothing new to decide. For an attending, when convenient: the calcium chloride volume for hyperkalemia differs between Morgan & Mikhail (3–5 mL of 10%) and the v1 drug page (5–10 mL); both are shown with their book, nothing was changed.

## Run 124 • Two small changes to look at on the next build

The case page now has "Procedure at a glance" under each matched case setup ([check 247](TESTFLIGHT-REVIEW.md)). The app lock no longer stays shut on a phone with no passcode (L-30; check 248 only on a spare phone). Both ride on the same build as check 246; no Supabase change. Nothing new to decide. Still open: redeploy `case-build` from the repository root (prompt 12c), J-K33a A/B, X-10 A/B.

## Run 123 • Check Face ID on the iPhone

Build the updated app from a clean copy of main using steps 1 and 3 of [the Mac guide](guides/TESTFLIGHT-LOOP.md). Install over the existing TestFlight app to keep local cases. No Supabase change is needed for this fix. Try [check 246](TESTFLIGHT-REVIEW.md) first. The simulated prompt stopped repeating. A physical device still needs to confirm Face ID, passcode fallback and the app switcher.

## Run 122 • Resume a blocked TestFlight build

The CLI wrote two untracked files under `supabase/.temp/`. The new helper ignores that cache and reports unrelated edits by name. If you already started the 543a38f build, let it finish. Otherwise update the separate TestFlight checkout using [the Mac guide](guides/TESTFLIGHT-LOOP.md). The project and version printed by the helper refer to local files. Check the gas-dev deployment in the dashboard and skip deployment if already successful. No change to the app, function or content in this run.

## Run 121 • Mac deployment and TestFlight

The Terminal prompt showed the home directory. Git could not find the repository there. The empty substitution left the shell at home and Supabase could not find the function. Use [steps 1–4 from home](guides/TESTFLIGHT-LOOP.md). The clean checkout is separate from your coding folder. Confirm gas-dev and the prompt version before the build. This run made no live deployment or Apple upload.

Test [rows 240–245](TESTFLIGHT-REVIEW.md) and the previous airway additions on the next signed build. The [two-week checklist and store copy](design/RELEASE-2.md) and [3.0 proposal](v3/PLAN-INBOX/2026-12-12-codex-companion.md) are ready for review. Keep one model active at a time. Existing choices J-K33a and X-10 keep their defaults below.

## Previous, 120th run • two-model workflow and airway assessment

- **Working with two models (Phase X):** your guide is `ops/guides/MULTI-MODEL.md`. It has a hand-over prompt for
  the model about to hit its limit and a pick-up prompt that works in Claude Code, Codex and Gemini CLI. It also
  lists which work needs which tool: live evaluation needs the gas-dev evaluation credential. Drive and PubMed depend on the connected tools.
  Xcode work needs any tool on the Mac.
  - `ops/BATON.md` is one screen of live state; `python3 scripts/pickup.py` shows what changed since the last review
    and flags removed test lines, clinical files changed without a correction row, and secret-like strings.
  - `GEMINI.md` points Gemini to `AGENTS.md`; Codex reads `AGENTS.md` itself.
  - The handoff fell from 644 to about 400 lines; the run history is in `ops/RUNLOG.md`.
- **Planning 3.0:** run `python3 scripts/state_brief.py`, then paste `ops/prompts/V3-PLAN.md` into each planning
  model. Each writes one file in `ops/v3/PLAN-INBOX/`; `ops/prompts/V3-INTAKE.md` merges them into
  `ops/v3/ROADMAP.md` and your questions. Themes you approve become decisions and ledger phases. Nothing in 2.0
  waits on this.
- **Studio kit proposal (X-10):** give every studio repository `GEMINI.md`, `ops/BATON.md` and the pick-up script.
  Choices: **A** copy them into studio-hq `standards/REPO-KIT/` now; **B** keep them in Gas until 3.0 has tried them
  for a few weeks. **If nothing is decided:** B.
- **New, all additive (no existing clinical wording changed):** the airway assessment tool (Barash 9e ch 28, Tables
  28-7 and 28-8B), prefilled from the case's plan when it states an airway finding; and "Add the airway plan
  (Plans A–D)" on each case. TestFlight rows 237–239.
- **New TestFlight build recommended:** rows 211–239.

## New, 12 December 2026 (119th run): machine checkout, fire risk, positioning, reversal guide, antiemetics, airway plan

- **Your TestFlight guide is in:** the copy-paste version is at the top of `ops/guides/TESTFLIGHT-LOOP.md`. `main` is
  current, so `git pull` on `main` then `eas build --platform ios --profile production --auto-submit` gets everything.
  The production build calls gas-dev (`ahcrfvhhxblbvpfqkjov`; checked in `eas.json`), so deploy `case-build` there.
- **Redeploy `case-build` on gas-dev:** it now carries prompt version `case-build-2026-12-12b` (the tool list gained the
  OR fire risk tool). Rows J-K33, J-K35a and J-K30 changed no tool, so no further bump.
- **New features (all additive; no existing clinical wording changed):**
  - Anesthesia machine checkout on Today → Room preparation (J-K07; Ehrenwerth 2e ch 32, the 2008 ASA checkout).
  - OR fire risk tool (J-K32; Barash 9e ch 5, Tables 5-5 and 5-6).
  - Positioning injuries checklist in Library (J-K31; Miller's Basics 8e ch 19, the ASA 2018 advisory).
  - Neuromuscular monitoring and reversal sections on the Reversal page (J-K33; Barash 9e ch 21).
  - Four antiemetics in the drug library, the PONV plan section and a PONV cheat sheet (J-K35a; 4th consensus PONV
    guideline, 2020).
  - Difficult-airway plan page, DAS 2015 Plans A–D (J-K30). Like the failed-airway crisis card, it teaches no surgical
    airway technique. The exam fields and an interactive per-case plan are a new row, J-K30b.
- **For an attending (no change made; Gas keeps both sources visible):** 5 case setup texts (Jaffe-based) give
  neostigmine 0.07 mg/kg, one of them "once the first twitch has returned". Barash 9e ch 21, summarizing current guidance, says
  neostigmine is reliable only at minimal block and that doses above 50 mcg/kg add nothing. 0.07 mg/kg is inside the US
  label range (0.03–0.07 mg/kg), so the texts are not label errors.
  - **Choice A:** leave the case texts as Jaffe prints them. The Reversal page now carries the depth-based guidance.
  - **Choice B:** open Phase V correction rows to align those case lines with Barash 9e.
  - **If nothing is decided:** A. Logged as row J-K33a.
- **Sources Gas could not read in full here:** the ASA 2023 neuromuscular and ASA 2022 airway guidelines (the journal
  site was not reachable from the cloud). Gas cites them only for what Barash quotes, and cites the ESAIC 2023 and DAS
  2015 papers, whose recommendations were read on PubMed or PMC. The existing `das` source points to DAS's current
  algorithm collection ("2025"); if DAS has replaced the 2015 intubation guideline, the airway page should be checked
  against it. Row J-K30c.
- **New TestFlight build recommended:** rows 211–236 (new this run: 231–236).

## New, 12 December 2026 (118th run): clearer wording, one type scale, onboarding, case search, notes, ARISCAT

- **One small question, GAS2-38 (B-19a): should Gas accept pounds and inches?** Gas is metric only: every dose is per
  kg and the v1 calculators take kg and cm. The settings row (B-19) listed "units".
  - **Choice A:** keep metric only and close B-19a (a pound entry adds a conversion where a slip is a dosing error).
  - **Choice B:** add lb and in entry that converts at the field and shows both values.
  - **If nothing is decided:** Gas stays metric only; B-19a stays blocked and nothing else waits on it.
- Design rows Y-08, Y-09, Y-03f, Y-10, Y-12 and Y-13; B-17 and B-19 closed by audit. No existing clinical content
  changed.
- **Later in the run, features:** a second onboarding card, "About your training" (B-18), now with a **student** role
  whose Log tab is a personal log without ACGME filing or minimums (B-18a, as IA §6 says); a Planner now opens on the
  Plan tab (W-13a); Library search also finds **your own cases** (B-30); **your own note on any Library page**, kept on
  the phone and in the plans-and-checklists backup (B-31).
- **New calculator, ARISCAT (G-28):** the weights come from two open-access papers read through PubMed Central (Gupta
  2020, Chikkala 2025). One published table (J Clin Med 2024) gives 15 points for a peripheral incision; Gas uses 0, as
  Gupta prints it and as the reference level implies. An attending may want to glance at the tool's formula line.
- **Wording (Y-08):** Preferences' privacy paragraph used to say there was no account and no patient-specific AI; both
  stopped being true with sign-in and suggestions. It now says what leaves the phone. Developer wording ("not set up in
  this build", "About this build") is gone from 9 screens; option chips read in sentence case. Full old → new list:
  `ops/design/MICROCOPY.md`.
- **Type and spacing (Y-09):** every Gas 2.0 screen now uses the iOS text sizes, one 4-point spacing grid and four
  corner roundings (`ops/design/TOKENS.md`). Screen titles are a little smaller (30 → 28 pt), small grey lines a little
  larger (14 → 15 pt). Today shows its tagline only before the first question is answered, so the cases card starts
  62 px higher afterwards. The five v1 screens move to the same sizes with the re-skin (Y-13).
- **Component catalogue (Y-10):** open `/catalogue` in the web preview to see every shared control in each state, light
  and dark. It is not linked from the tabs. The design plan said "hidden in production"; it ships unlinked instead,
  because the audits run on the production web build. Say so if you want it removed from release builds.
- **New TestFlight build still needed** (SDK 58). Rows 211–230; new this run: 219–226 (design, onboarding) and 227
  (your cases in search), 228 (student role), 229 (Planner start), 230 (notes and ARISCAT).
- **Still waiting on you:** redeploy `case-build` on gas-dev (117th-run section; it now also carries prompt version
  2026-12-12, whose tool list adds ARISCAT), GAS2-37 privacy label, W-03e (carotid category, research environment),
  L-25b rate limits, GAS2-31 (c).

## New, 11 December 2026 (117th run): Gas is on the latest Expo; suggestions for Start a case; clearer storage problems

- **Done under GAS2-36's default (A):** `main` is on Expo SDK 58 (React Native 0.88). **The next build needs iOS 16.4 or later**; phones on iOS 15 keep the version they have. All checks pass; high-severity dependency warnings 6 → 0 (9 moderate left, all in build tools or the SVG library). The start-up bundle grew with the new navigation library; part of that was won back (B-06i), and the web preview's Today screen still opens about 0.3 s slower than on SDK 55 (B-06j: measure on your phone, TestFlight row 212). If you would rather keep iOS 15 users on updates, say so and the next session moves `main` back to SDK 55 (GAS2-36 Choice B), losing the security fixes.
- **New TestFlight build needed** (SDK 58 is a native change). Rows 211–218: VoiceOver states, SDK 58 checks (ACGME tab, Face ID, the end-of-shift reminder must not pop up while Gas is open, sliders), "Before the case", Start a case suggestions, storage recovery list, ACGME tab offline, dark mode behind screens and v1 text size, increased contrast.
- **Start a case now asks for suggestions** (E-33h), like Paste a plan: measured first on 24 synthetic first details, the rules alone got every field right on 8 of 21, with suggestions on 17 of 21 (cost $0.008 for the 24). Three rule fixes from the misses (W-03c, W-03d, W-03f) bring the rules alone to 11 of 21.
- **For an attending or you (W-03e):** Gas's board rules count a carotid endarterectomy as "Major vessel, open"; the plan rules and the case builder give it no category. The ACGME requirement text says "procedures on major vessels" without listing carotids. The next session with the research environment reads ACGME's Anesthesiology case log guidelines and settles it with a citation; if you know your program's practice, say so.
- **Later in this run:** ages over 89 written the board way ("94F", "pt 91 M") are now removed from pasted plans before anything is sent (W-03g); dark mode no longer shows a light grey flash behind screens; v1 screens' smallest text is 12 px (11 px on the calculator tabs); Contrast: increased now reaches the stricter 7:1 level everywhere. TestFlight rows 217–218.
- **One step for you (no decision): redeploy `case-build` on gas-dev.** It now carries three de-identifier changes (E-11a, L-19c from the 116th run, and W-03g); the phone already has them.
- **Still waiting on you:** GAS2-37 (privacy label, 116th-run section), L-25b rate limits, GAS2-31 (c).

## New, 11 December 2026 (116th run): Expo upgrade under way; questions on the minimum iOS version and the privacy label

- **Done under GAS2-35's default (A):** `main` is on Expo SDK 55 (React Native 0.83). Every check passes; nothing visible should change. The minimum iOS version is still 15.1.
- **Question GAS2-36 (B-06a): may the update require iOS 16.4 or later?** Expo SDK 56 and later need iOS 16.4 for every module (from Expo's own build files). iPhones that stop at iOS 15 (iPhone 6s, 7, first-generation SE) could no longer install updates of Gas; they keep the version they have. Every iPhone from the iPhone 8 on can run iOS 16.4 or newer.
  - **Choice A:** accept iOS 16.4; the upgrade continues to SDK 58, which clears all five high-severity dependency warnings.
  - **Choice B:** stay on SDK 55 (iOS 15.1) for now; the warnings stay until a later decision.
  - **If nothing is decided:** the next session takes Choice A and says so.
- **Question GAS2-37 (L-13): does the App Store privacy label need updating?** Gas 2.0 sends an email address, an account ID and an AI-usage record (task, model, tokens, cost) to Supabase when a resident signs in or asks for suggestions. The proposed label is in `ops/audits/2026-12-11-privacy-inventory.md`. Please open App Store Connect → Gas → App Privacy and compare. **Run 144:** the public listing answers the comparison: the live label says "Data Not Collected" (`ops/APPSTORE-LISTING.md`), so it must change before 2.0 is submitted. What is left for you: enter the answers in `ops/drafts/app-privacy-label-2.0.md` in App Store Connect when you submit 2.0, and confirm the copyright holder shown on the listing ("© Medical Design Collective Inc.").
  - **Choice A:** update the label to the proposal (email, user ID, other usage data; all linked, app functionality; no tracking) before the 2.0 store release.
  - **Choice B:** also list the de-identified plan text as user content, though it is not kept.
  - **If nothing is decided:** L-13 stays blocked; the release checklist (L-07) lists it, so 2.0 is not submitted with a label that says "Data Not Collected".
- **One step for you (no decision): redeploy `case-build` on gas-dev.** This run changed the de-identifier twice (E-11a: a titled staff name such as "Dr. Patel" is kept when a capitalised word follows it; L-19c: an untitled "John Smith is the patient" is now hidden). The phone has the new rules; the server's second check (`supabase/functions/_shared/deidentify.ts`, regenerated by `npm run gen:case-build`) only takes effect after a redeploy from the dashboard or `supabase functions deploy case-build`. Until then the server check is the older, slightly weaker one; the phone's check still runs first.
- **For TestFlight (rows 204–210):** VoiceOver and Voice Control, the SDK 55 build, Reduce Motion, risk scores, OR tab crisis chips, calculators and MS MAIDS room setup from the case, offline plan and "Other". A new build is needed (SDK 55 is a native change).
- **Still waiting on you:** GAS2-35 (answered by its default for now), L-25b rate limits, GAS2-31 (c).

## New, 11 December 2026 (115th run): Expo upgrade planned; one question on when it lands

- **Built, no decision needed:** an audit of the Expo upgrade (P-03, `ops/audits/2026-12-11-expo-upgrade-audit.md`). Moving from SDK 54 to the current SDK 58 passes every check here and removes all five high-severity dependency warnings (29 → 9). Code the newer rules flag was fixed first (B-06h), with no visible change.
- **Question GAS2-35 (B-06a): should the SDK upgrade go into `main` before you test it on a phone?** The upgrade changes native code (the ACGME web view, Face ID, notifications and sliders move to new major versions), and none of that can be tested in the cloud.
  - **Choice A:** land it on `main` one SDK step at a time; your next TestFlight build carries it, and you check the ACGME tab, Face ID, notifications and sliders (TestFlight rows will list them).
  - **Choice B:** keep it on a separate branch until you build that branch for TestFlight and say it works; `main` stays on SDK 54 meanwhile.
  - **If nothing is decided:** the next session uses Choice A, because `main` holds all work (D-33) and the upgrade clears the high-severity warnings; it will say so in its final message.
- **New idea for later (K-30):** over-the-air updates for text and content fixes between store builds (EAS Update). A memo first; nothing changes until you decide.
- **Still waiting on you:** L-25b rate limits (110th-run section), GAS2-31 (c) (104th-run section).

## New, 11 December 2026 (114th run): start-up work trimmed; one idea tried and dropped

- **Built, no decision needed (B-40):** the text of the 457 case setups (1.8 MB) no longer loads when the app opens; it loads the first time a setup page or checklist is opened. On a slowed phone profile, Today opens in 0.94 s instead of 1.06 s and Plan in 1.08 s instead of 1.24 s, using less memory. Nothing in the content changed (checked setup by setup).
- **Tried and dropped (B-41):** loading the web preview screen by screen made every screen about 20% slower, so it was not kept.
- **Worth a look on the next build (TestFlight row 202):** open a few case setups from Plan and Library, in Quick and In-depth.
- **Still waiting on you:** L-25b rate limits (110th-run section), GAS2-31 (c) (104th-run section).

## New, 11 December 2026 (113th run): your deploy verified; long lists and start-up made faster

- **Verified:** gas-dev runs case-build v8; requests sent at the same moment can no longer pass the monthly or daily limit together (L-29 done; the check was a synthetic text refused before any AI call, $0).
- **Built, no decision needed:** the Log history, the Plan and Library lists and the OR tools list now show 50 (Log) or 40 (lists) at a time with a "Show N more" button, and search waits for a pause in typing. With 1,000 synthetic cases the Log opens in 1.8 s instead of 4.2 s on a slowed phone profile; Plan opens in 1.3 s instead of 2.6 s. Icons are now loaded one by one, which cut the iOS app's script by 1.26 MB (about 16%). Nothing changed in content or values.
- **Worth a look on the next build (TestFlight rows 199–201):** Log history, Plan, Library and OR tools; tap "Show more" and search.
- **Still waiting on you:** L-25b rate limits (110th-run section), GAS2-31 (c) (104th-run section).

## New, 11 December 2026 (112th run): your deploy verified; one more redeploy closes the budget race

- **Verified:** gas-dev runs case-build v7 with the daily ceiling and the server-side place check (L-25a done; a synthetic "they farm in Elsmere" was refused before any AI call).
- **One more redeploy, same command as before (L-29):** requests sent at the same moment can no longer pass the monthly or daily limit together. The database part is on gas-dev; the function needs your redeploy from `main` (`git checkout main && git pull`, then `supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`). Until then v7 works as before.
- **For your information:** a check meant to show that an unsigned request is refused ran on the evaluation path instead, because this cloud session's network adds the evaluation token for gas-dev automatically. One small AI call, $0.0008, logged in `ops/evals/ai-spend.md` (running total $0.0768).
- **Still waiting on you:** L-25b rate limits (110th-run section), GAS2-31 (c) (104th-run section).

## New, 11 December 2026 (111th run): database review; towns after "in" and "from" removed

- **Your redeploy now carries two changes (same command as the 110th-run section):** the daily spend ceiling (L-25a) and the server's copy of the improved name-and-place remover (L-19b). gas-dev still runs v6.
- **Built, no decision needed:** the database review (P-08) found nothing open to the public. It added an index so the daily total stays fast, and made the server, not the app, set a profile's "updated" time. Both were applied to gas-dev only; gas-prod gets them with the other migrations at your word. One finding is a new row: requests sent at the same moment can each pass the budget check, so a limit can be overshot by about $0.05 per request in flight (L-29, low).
- **Built, no decision needed (L-19b):** a town after a plain "in" or "from" ("they farm in Elsmere") is now removed on the phone: 19 of 20 in a test set written first, nothing of Gas's own text flagged. Towns that share a word with a medical term or a book author (for example Allen, Davis, Junction) can still pass.
- **Still waiting on you:** the redeploy and L-25b rate limits (110th-run section), GAS2-31 (c) (104th-run section).

## New, 11 December 2026 (110th run): a daily spend ceiling for the AI function; Siri entries expire; threat model rows

- **One command from your Mac (L-25a).** The case builder now also stops for everyone once the whole project's AI spend today (UTC) would pass a ceiling, so a burst of new accounts cannot run up a bill before any one of them reaches its $15 monthly limit. The database part is already on gas-dev; the function needs your redeploy, from the same folder as last time:
  `cd` into your `Gas_Anesthesia_Assist_VP` folder, then `git checkout main && git pull`, then
  `supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`.
  Until you do, gas-dev keeps running v6 (per-resident limit only). When case-build first goes to gas-prod, its two migrations go first, or the function refuses every call with 503.
- **A value you can change:** the ceiling is $10 a day across all accounts, chosen by the session. To change it, add the secret `GAS_DAILY_CEILING_USD` (for example `20`) in the Supabase dashboard, Edge Functions → Secrets, or with `supabase secrets set GAS_DAILY_CEILING_USD=20 --project-ref ahcrfvhhxblbvpfqkjov`. If nothing is decided, $10 applies. Residents who hit it see "Suggestions from the plan are paused for the rest of today … Everything on the phone still works."
- **A dashboard setting only you can check (L-25b):** Supabase → Authentication → Rate limits, on gas-dev and gas-prod: the limits on sign-ups and on email codes per hour. Choices: keep the defaults, or lower them (for example 30 sign-ups per hour per IP). Write the numbers in the L-25b row or tell the next session. If nothing is decided, the defaults apply and the daily ceiling above is the only limit on cost.
- **A value you can change (L-24):** raw Siri entries now expire after 7 days unread (the app side is built; the Siri module itself is B-29c). If nothing is decided, 7 days stays.
- **Found, for C-19 (no change made):** `docs/privacy-policy.html` is still the v1.0.0 text. It says nothing leaves the device and does not mention device backups, accounts, or the AI suggestions. It needs the C-19 rewrite before Gas 2.0 goes to the App Store; L-23 (private log in iCloud and computer backups) depends on it. The session did not edit the live policy, because it is legal text linked from the App Store.
- **Still waiting on you:** GAS2-31 (c) (104th-run section).

## New, 10 December 2026 (109th run): server recheck live; book-based views; five differences for an attending

- **Done, thanks to your deploy:** gas-dev runs case-build v6. The server now refuses all-capital and lower-case names, dates without a year and towns before any AI call (C-22e).
- **Built under your D-52 (M-18a):** where no trial or guideline settles a textbook difference, the app now follows the more specialized book (Jaffe, the procedure-specific manual; Chestnut for obstetrics) and labels it "Gas follows (book-based)". 18 differences, 90 of 95 in all. Row 196.
- **For an attending (no app change waits on it):** five differences still show both books with no adopted view: hip fracture mortality (Jaffe 10–30% at 1 year vs M&M over 20%), TURP blood loss (about 500 mL vs 200–300 mL), grading aortic stenosis (both books' cutoffs differ from the current ACC/AHA valve guideline, which Gas could not read here), beta-blockers in aortic stenosis (Jaffe none vs M&M for tachycardia), and nitrous oxide for craniotomy (Jaffe uses 50:50 N₂O; M&M warns about air and pneumocephalus). Choices: an attending rules on each, or a later session adopts the specialized book for them too. If nothing is decided they stay shown as two views.
- **Still waiting on you:** GAS2-31 (c) (104th-run section).

## New, 10 December 2026 (108th run): one more checklist difference settled; the rest mostly have no literature (M-18, M-18a)

- **Built:** craniotomy head elevation now shows the view Gas follows (about 15° head up while CPP stays at 60 mm Hg or more), 72 of 95 differences. Row 195.
- **Coming, no decision needed:** most of the 23 left (for example heparin dose for carotid endarterectomy, PA catheter withdrawal on bypass, TURP sensory level) have no trial or guideline that settles them. Your D-52 already says to follow the more specialized book when the literature is equivocal, so the next session applies that rule (row M-18a) and marks those views as book-based. If you would rather leave such differences open, say so; until then M-18a goes ahead.
- **Still waiting on you:** C-22e (Mac deploy command, 103rd-run section) and GAS2-31 (c) (104th-run section).

## New, 10 December 2026 (107th run): two more checklist differences settled (M-18)

- **No decision needed.** Lumbar fusion now shows the view Gas follows on blood pressure (avoid MAP falls over 20%; deliberate hypotension only when essential, ASA 2019 advisory) and on spinal anesthesia (reasonable for one- to three-level lumbar surgery; two meta-analyses, mostly nonrandomized). 71 of 95 differences settled. Row 194 of `ops/TESTFLIGHT-REVIEW.md`.
- **Still waiting on you:** C-22e (Mac deploy command, 103rd-run section) and GAS2-31 (c) (104th-run section).

## New, 10 December 2026 (106th run): seven more checklist differences settled (M-18)

- **No decision needed.** Under D-52 the app now shows the view Gas follows on 69 of 95 differences (was 62): fascia iliaca volume (two checklists), tonsillectomy admission, carotid sinus bradycardia, checking the cords after thyroidectomy, the block for a local hernia repair, and the cataract topical regimen. Each cites the book it follows and PubMed papers; checklist items are unchanged. An attending may want to look at the fascia iliaca view, which rests on two cadaver studies, not a clinical trial (`ops/TESTFLIGHT-REVIEW.md` row 193).
- **Still waiting on you:** C-22e (Mac deploy command, 103rd-run section) and GAS2-31 (c) (104th-run section).

## New, 10 December 2026 (105th run): end-of-shift reminder (D-15)

- **Built, off by default.** Preferences → "Remind me to log the day's cases": Off, or 4 pm to 9 pm. It fires only on days with unlogged cases, shows a count and no case detail, and opens the OR tab. Nothing for you to decide; to check it, see `ops/TESTFLIGHT-REVIEW.md` row 192. If you want a different range of times (for example night-shift hours), say which; until then 4 pm to 9 pm stands.
- **Still waiting on you:** C-22e (run the deploy command in the 103rd-run section on your Mac) and GAS2-31 (c) (104th-run section). Nothing else new.

## New, 10 December 2026 (104th run): board cases ask ASA before logging; towns removed (D-33a, L-19a)

- **Board (D-33a, your GAS2-28 (a) as recommended):** a case planned from tonight's board used to log ASA 2 and "12 to <65 years" when the board did not say. Now the card asks, and the case waits until you answer. Cases started from a board line ask the same two questions on the case page, under "Set before logging". TestFlight review row 190.
- **Towns (L-19a):** before anything leaves the phone, Gas now also removes a town or county named after words like "lives in", "drove in from" or "near", "Harlan County", and "Elkton, MD" (the state stays). Measured: 0 of 20, then 19 of 20, with no clinical line flagged. Row 191.
- **Still your call (GAS2-31):** conditional mentions ("LMA if needed") fill nothing, as recommended. Choice (c) would also show them on the case with one tap to add (ledger E-06q). Say "(c)" and it gets built; if nothing is decided, (a) stays.

## New, 10 December 2026 (103rd run): more kinds of identifier removed; one command for the server (L-19, C-22e)

- **What changed:** before anything leaves the phone, Gas now also removes dates without a year after a date word ("DOS 3/4"), month and year ("12/2026"), named hospitals and clinics, initials ("J.S. 45M") and plate or serial numbers. Clinical fractions stay ("TOF 3/4", "BP 120/80"). Measured on a new set written before the change: 5 of 22, then 22 of 22, with no clinical line flagged. TestFlight review row 189.
- **One command, when you are at the Mac (optional, about 1 minute):** the gas-dev server's own second check still runs the older rules, because the connector deploy failed from the cloud session. From the repository root, run `supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt`. If you do nothing, the phone still removes identifiers first, and a later session retries the deploy.

## New, 10 December 2026 (102nd run): Gas now locks your cases with Face ID (B-14)

- **What changed:** an app lock, on by default (5 minutes), because the ACGME sign-in stays on the phone (D-50). It
  covers only your own record (case log, case pages, File to ACGME, weekly review, board, pre-chart, pasted plans,
  account). Crisis protocols, calculators and the library never lock: in an emergency, Face ID fails through a mask.
- **Nothing to decide.** If you would rather lock the whole app, say so; the default stays as built. Needs the next
  build (a native module, like the Sunday reminder). TestFlight review rows 183-187.

## New, 10 December 2026 (101st run): the Sunday reminder needs the next build (W-10)

- **What changed:** a "N cases are ready to file" card on Today (works in the current build), and an opt-in phone
  reminder on Sundays at 6 pm when cases wait (needs a new build: expo-notifications is a native module).
- **One thing to watch on the next EAS build:** the notifications module adds Apple's push capability to the app's
  entitlements, although Gas sends only local notifications. EAS normally turns the capability on for the App ID by
  itself. If the build stops at a capabilities or provisioning step, allow EAS to update the App ID when it asks (or
  enable Push Notifications for `app.rork.anesthassist-medical-suite` in the Apple developer account). Nothing to
  decide; if nothing is done, the build either passes as usual or stops at that step.
- TestFlight review rows 180-182.

## New, 10 December 2026 (100th run): File to ACGME is in the build; two things only your phone can check (D-22b)

Log → a case → **File to ACGME** opens ACGME's own site inside Gas. The first time, sign in as usual and tap "This is
the case entry form" on the anesthesia case entry page, then "This page is my case list" after Submit; Gas remembers
both on the phone. Steps: `ops/TESTFLIGHT-REVIEW.md` 176-179.

1. **Start page:** Gas opens `https://apps.acgme.org/ads/`. If that is not where you sign in, tell me the address
   you use. If nothing is said, the tab stays on that address and you navigate from there.
2. **Sign-in hosts:** if your sign-in passes through a site that is not acgme.org (university single sign-on), tell
   me its host. If nothing is said, such a sign-in opens in Safari and filing inside Gas cannot see that session;
   Copy the values still works.

## New, 9 December 2026 (100th run): AI suggestions are on in TestFlight; one switch left for sign-in (GAS2-34)

Recorded as D-57: zero data retention is confirmed, and TestFlight ships every built feature. The build now carries the
gas-dev address and key itself (`expo/eas.json`), so the EAS variables step is gone. Left for you, step by step in
`ops/guides/SIGN-IN-SETUP.md`:

1. **Supabase gas-dev → Authentication → Emails → Magic Link** (and **Confirm signup**): put `{{ .Token }}` in the
   email body so it carries a 6-digit code instead of a link.
2. Sign in with the email you use for Supabase (the default sender delivers only to your organization's members, about
   2 emails an hour, until C-32's custom sender).
3. `eas build --platform ios --profile production`, then `eas submit --platform ios --latest`.

If not done: Account still opens, but no code arrives; everything that runs on the phone works.

## New, 9 December 2026 (98th run): the middle tab is your case (D-55)

Built from your message: the OR tab opens today's case (or tomorrow's the night before) with crisis chips on top,
the case's drugs, reading, calculators, notes, and "Case done · log it", which asks for any missing ACGME field in
place; "Log all of today's cases" logs the day in one tap. The tab keeps the name "OR" (D-56).

## New, 9 December 2026 (96th run): AI case builder is live on gas-dev

The case builder works end to end on gas-dev: on anesthesia technique it scores 51 of 52 golden plans, against 49 for
the rules alone, and every other field 52/52. It costs $0.00037 per plan; total spend so far is $0.0497 of the $20
limit (`ops/evals/ai-spend.md`). What needs you:

Answered 9 Dec 2026 (D-54): C-29 the pasted key is revoked and deleted; C-30 keep connector deploys. Run 97: the first database tables (`profiles`, `ai_usage`, with row-level security) are on gas-dev only; they go to gas-prod when you say so. Nothing new needs you.

1. **C-24 / GAS2-20, when you are ready for production:** zero data retention requested by email on 9 Dec 2026 (D-56);
   waiting on Anthropic's answer. Put a gas-prod key only in Supabase gas-prod's Edge Function secrets.
   Never give gas-prod a `GAS_EVAL_TOKEN`. If not done: nothing breaks now; release (L rows) waits on it.
2. **HQ-11, partly done:** the Supabase plugin is now in sessions. The Expo, Callstack React Native, App Intents,
   widgets, Swift, Security Guidance and DeepEval skills are still missing (Customize → Plugins). If not done: Phase P
   stays blocked; building continues.

## New, 7 December 2026: Claude Code plugins (5 minutes)

**HQ-11 (studio-hq OWNER-QUEUE)** — add the studio's plugins to your claude.ai account: Customize → Plugins → Add
marketplace `VParmar0312/studio-hq` (grant the Claude GitHub App access to studio-hq when asked), add its plugins, and
add expo, supabase, Cloudflare, Security Guidance, typescript-lsp, DeepEval and context7 from the directory. Steps:
studio-hq `standards/CLAUDE-PLUGINS.md` §2. If not done: sessions work as before without the skills; Phase P stays
blocked. Then run `ops/prompts/PLUGIN-AUDIT.md` once.

**Checked 7 Dec 2026 (plugin-audit session): not done yet.** The session's plugin list was empty and none of the
expected skills (expo, Callstack, app-intents, widgets, swiftui-pro, swift-concurrency-pro, supabase, DeepEval,
Security Guidance) were present. The audit ran only its parts that need no plugin (performance baseline, manual
security pass: `ops/audits/2026-12-07-plugin-audit.md`). After adding the plugins, start a **new** session and run
`ops/prompts/PLUGIN-AUDIT.md` again; it picks up P-03, P-05, P-06, P-08, P-09 and the skill halves of P-04 and P-07.
If you added them already: they may be on a different account than the one this session runs under, or the session
was started before they synced. Nothing in the security pass is critical; the two high items (L-18, L-20) are
build rows, not questions for you.

## Earlier ranking (8 December 2026, 91st run; replaced by the list at the end of UltraCode session 4)

Under D-52 no content question blocks building: sessions research the literature, build the supported textbook view
with an in-app citation, and keep the item on the review list for your attending panel before publishing. What is
left below needs your accounts, files, builds or people.

| Rank | Item | What you do | What it blocks now |
|---|---|---|---|
| 1 | **GAS2-20 Anthropic organization and C-02 Supabase projects** | Follow `ops/guides/CLAUDE-INTEGRATION.md` Parts 1–2 (rechecked 9 Dec 2026): Console organization at platform.claude.com with gas-dev and gas-prod workspaces, credit, spend limits, keys, a zero-data-retention request (per organization); Supabase gas-dev and gas-prod projects with Email codes and the key in Edge Function secrets; then send the non-secret values in chat and the gas-dev key and a Supabase access token through the credential form | All of phase C (26 open rows: accounts, encrypted store C-09, sync, the model proxy); through C, the Claude half of paste-to-plan and dictation (E-06a2 and the E model rows), the case workspace's Claude half (W), the attending knowledge base (F, 14 rows), the program director side (I, 20 rows) and the guideline watch (N, 14 rows). This is most of the unbuilt roadmap |
| 2 | **A TestFlight build from `main`, and the `EXPO_TOKEN` secret** | Run the EAS build from `main` (`ops/guides/TESTFLIGHT-LOOP.md`), tell a session the build number; add `EXPO_TOKEN` as a GitHub secret | W-08 and W-15 (on-device dictation and weekly review checks), GAS-02 real-device verification, B-03b builds from CI |
| 3 | **HQ-11 studio plugins on your claude.ai account** | Customize → Plugins → add the `VParmar0312/studio-hq` marketplace and the directory plugins (studio-hq `standards/CLAUDE-PLUGINS.md` §2), then start a new session | Phase P (P-01–P-09: Expo, React Native performance, Swift, Supabase, security and evaluation audits with the expert skills) |
| 4 | **Attending panel review before publishing (D-52)** | Go through `ops/TESTFLIGHT-REVIEW.md` (167 items), ledger M-18 (the view Gas follows on each of the 95 checklist differences) and V-D52 (drug and value rulings) with your anesthesiologists; record reviewer names (D-25) | Launch only: L-08 reviewer names, E-08 golden-set approval (GAS2-14). Nothing in the build waits for it |
| 5 | **Sources a session cannot reach** | Add pubs.asahq.org, www.sciencedirect.com, www.apple.com and developer.apple.com to the research environment, or drop the PDFs into the studio Drive: ARISCAT (Canet 2010), DASI (Hlatky 1989), AHA 2025 resuscitation, ASHP/IDSA/SIS/SHEA prophylaxis, DAS 2015 and 2012, ASRA LAST 2020, MHAUS, a ROTEM or TEG algorithm, FDA labels for esmolol, clevidipine, nitroprusside, protamine | G-28 ARISCAT, G-29 DASI VO₂, G-39b viscoelastic algorithm, V-calc antibiotic prophylaxis cross-check, B-29b Siri platform facts (then B-29c onward on the Mac). Sessions now also have a PubMed connector and will use it for whatever PubMed Central holds |
| 6 | **GAS2-27 unlabeled ultrasound frames** | Send unlabeled frames for adductor canal, PENG, TAP, lumbar ESP, stellate, clavipectoral, genicular and transgluteal sciatic (atlas authors or your own consented scans) | H-39: the labeled/unlabeled slider on those eight blocks (labeled images show meanwhile, D-41) |
| 7 | **GAS2-13 ACGME national Case Log report** | Find the public "Case Log Graduate Statistics" report or ask a coordinator for it | D-17: national averages beside the minimums |
| 8 | **GAS2-18 shared content with lag-anesthesia-subi (studio HQ-02)** | Decide studio proposal D2 in studio-hq | G-31 shared calculator package (Gas keeps its own calculators meanwhile) |
| 9 | **Built as recommended under D-52; reverse any if you disagree** | Nothing, unless you want a different choice | GAS2-28 (a) board cards ask for ASA and age band before logging (D-33a); GAS2-31 (a) conditional mentions fill no ACGME field; GAS2-32 (b) three-line target for checklist and Quick lines (Y-05a); GAS2-07 thresholds as proposed (E-24); GAS2-05 ADR-001 and ADR-002 as written; GAS2-12 shows 20 cardiac / 10 on bypass; GAS2-17 keeps the name |
| 10 | **Low urgency** | When convenient | GAS2-08 regulatory counsel read of `ops/REGULATORY.md`; GAS2-19 AHA figure licence (link and summarize meanwhile); B-03d company move (D-27: not now) |

**95th run note:** seven more curated checklists (GI endoscopy, ERCP, mastectomy, tracheostomy, laparoscopic inguinal
hernia, aortic and mitral valve surgery; TESTFLIGHT-REVIEW 165–167), finishing M-08c: 34 in all. 62 of 95 differences
show the view Gas follows. Two aortic stenosis differences (grading thresholds, beta-blockers) have no adopted view yet:
no paper read this run settles them.

**94th run note:** knee arthroscopy and ACL reconstruction now have curated checklists (TESTFLIGHT-REVIEW 164); 52 of 83
differences show the view Gas follows. `ops/guides/CLAUDE-INTEGRATION.md` Parts 1–2 now give the exact Console and
Supabase steps and what to send to a session (rechecked against both vendors' docs on 9 Dec 2026).

**93rd run note:** 50 of the 81 checklist differences now show the view Gas follows (TESTFLIGHT-REVIEW 162–163).
Intrathecal morphine on the TKA and hip fracture checklists changed from 0.2 mg to about 0.1 mg (Gonvers 2021 meta-analysis;
ledger Corrections). The remaining 31 are mostly numbers no trial has compared (CEA heparin dose, PA catheter withdrawal,
head-up angle, retrobulbar volume); they stay as "sources differ" for your attending panel.

**92nd run note:** 42 of the 81 checklist differences now show the view Gas follows with its papers (TESTFLIGHT-REVIEW
160–161). Three more items changed to the adopted view (CABG bypass flow, hysterectomy gabapentin, bariatric rapid
sequence; ledger Corrections). Still waiting on full texts: CPB heparin and ACT (STS/SCA/AmSECT 2018), LAST lipid timing
(ASRA 2020).

**91st run note:** 14 of the 81 checklist differences now show the view Gas follows with its papers (TESTFLIGHT-REVIEW
158–159). Three items changed to the adopted view (cesarean oxytocin, bariatric tidal volume, CABG protamine; ledger
Corrections). Not resolvable from PubMed abstracts yet: CPB heparin and ACT (STS/SCA/AmSECT 2018), phenylephrine
dosing (Kinsella 2018 consensus), LAST lipid timing (ASRA 2020); a session needs their full texts (rank 5 above).

## Earlier ranking and run notes (6 Dec 2026, sixtieth run)

Owner, 6 Dec 2026: EAS is done (D-42); the Anthropic back end (GAS2-20) is in progress; new split textbooks arrive by the next run.

1. **Done 6 Dec 2026 (D-42): EAS build working on the owner's phone.** Still useful: tell a session the TestFlight
   build number (recorded under B-03a) and add an `EXPO_TOKEN` GitHub secret for CI builds (B-03b).
   **Which build to test (D-45, D-46; updated 6 Dec 2026, 68th run).** Your first TestFlight build came from the old
   branch `claude/gas-2-0-plan-vpqc9l` (the 1 December app) because the migration guide named it; your EAS link is
   now on `main` too. Follow `ops/guides/TESTFLIGHT-LOOP.md`: find your folder (Step 0), switch to `main` once, then
   use the web preview or "Gas (dev)" after sessions and TestFlight every 1–2 weeks. Builds show their commit under
   Today → Preferences, backups & about → About this build. Send feedback with the GitHub "App feedback" form.

   **90th run:** written checklists for laparoscopic appendectomy (with a phase for the pregnant patient), open
   inguinal hernia and thyroidectomy (twenty-five cases now). TestFlight review 155–157 list where the books disagree
   (nitrous oxide in laparoscopy, which block for a hernia under local, thyroid storm doses, whether to look at the
   cords after extubation). No new questions; the web preview is enough.
   **89th run:** written checklists for ureteroscopy, cataract and retinal surgery (twenty-two cases now; M-08b done,
   more cases in M-08c). TestFlight review 152–154 list where the books disagree (how long to avoid nitrous oxide after
   an intraocular gas bubble: Jaffe 14, 30 and 90 days for air, SF₆ and C₃F₈ vs M&M 5 and 10 days or never; eye block
   volumes; T8 vs T10 for ureteroscopy). No new questions; the web preview is enough.
   **87th–88th runs:** written checklists for cystoscopy, hysterectomy, laparoscopic bariatric surgery and shoulder
   arthroplasty (nineteen cases now). TestFlight review 148–151 list where the books disagree (bariatric tidal volume
   10–12 mL/kg ideal weight vs 6–8 mL/kg predicted weight, rapid sequence for every obese patient or case by case,
   lumbar vs thoracic epidural for abdominal hysterectomy). No new questions; the web preview is enough.
   **86th run:** written checklists for colectomy and laparoscopic hysterectomy (fifteen cases now; M-08a done, more
   cases in M-08b). TestFlight review 146–147 list where the books disagree (thoracic epidural after laparoscopy,
   chewing gum, insufflation pressure 14–22 vs 15 mm Hg). No new questions; the web preview is enough.
   **85th run:** written checklists for TURP and pediatric inguinal hernia (thirteen cases now). TestFlight review
   144–145 list where Jaffe and Morgan & Mikhail disagree (spinal level T9 vs T10, TURP syndrome 2–5% vs under 1%,
   ex-premature apnea monitoring to 60 vs 50 weeks). No new questions; the web preview is enough.
   **84th run:** written checklists for carotid endarterectomy and lumbar fusion (eleven cases now). TestFlight review
   142–143 list where Jaffe and Morgan & Mikhail disagree (heparin 100 U/kg vs 5000–7500 units, stump pressure 40 vs
   50 mm Hg, blood pressure goals and visual-loss risk in spine surgery). No new questions; the web preview is enough.
   **83rd run:** new setup pages for the labor epidural (Chestnut 6e ch 23, M&M 7e ch 41; the "Labor epidural" log
   template now opens it) and adult EGD and colonoscopy (M&M 7e ch 44, Barash 9e ch 32–33; "EGD MAC" on the board finds
   it for an adult). Doses and numbers now stand out in bold colour on every library page, not only on checklists.
   A new measure shows 5,009 of 13,338 library lines wrap past two lines on an iPhone 15: question GAS2-32 below. The
   board name rule passed a third held-out set after fixes (56/56 names removed). TestFlight review 138–141; the web
   preview is enough.
   **82nd run:** CABG, VATS and tonsillectomy now have written checklists, which completes the first list of nine
   cases (TestFlight review 135–137 list where Jaffe and Morgan & Mikhail disagree: bypass flow and MAP, heparin and
   ACT, FiO₂ on one-lung ventilation, deep or awake extubation, URI timing and others). The web preview is enough.
   **81st run:** no library block is now longer than 40 words (long sentences split at their list joints; every value
   kept; TestFlight review 133). A plan that says "LMA if needed" or "a-line only if hypotensive" no longer fills those
   ACGME fields (question GAS2-31 below, default: fill nothing). Craniotomy for tumor has a written checklist (TestFlight
   review 134 asks about PaCO₂ targets and an esmolol dose).
   **80th run:** total hip arthroplasty and hip fracture now have written checklists with the places the books differ
   (TestFlight review 130 and 131; 130 asks which epidural bupivacaine strength your service uses, since Jaffe prints
   0.0125%). A case whose plan gives an age under 18 lists Pediatric preparation first, filled in (review 132).
   **79th run:** Today asks once "How will you use Gas?" (log fast, prepare tomorrow, read and learn, all of it, or
   Skip); it only changes what comes first and whether pages open Quick or In-depth (Preferences changes it). Long
   paragraphs in the library now show as bullets and long setup summaries as Key points, same words. On a case, a
   weight and height in the plan open the calculators filled in. Nothing here needs a decision.
   **78th run:** on a case whose plan form is saved, "Keep only the form's lines" drops the plan sentences the form
   already says (Undo puts them back). Block pages show the shared "Choosing the local anesthetic" panel as five
   bullets, same words. A new check counts long text blocks (208 left over 40 words); shortening them is next, with
   sources. Nothing here needs a decision.
   **77th run:** the plan form on a case can fill itself from your pasted or dictated plan (drugs into their sections,
   destination; "No sux" stays off), and a dictated plan added to a case goes straight on to that. Typing "." in a
   note also offers your saved phrases. The quick log keeps "N of 7 required fields set" and Save pinned at the bottom
   of the screen. Today → "Weekly review" shows this week against last, what is owed, what is ready to file, minimums
   behind pace and the next seven days. Nothing here needs a decision.
   **76th run:** Today → Repeat last now opens the quick log with a copy of your last case (last run it opened the
   old long form; that was my mistake). Press and hold Repeat last to log the copy at once, with Undo. On a case,
   "Write the plan (form)" opens a Capnolog-style plan: sections with drug chips, your own drugs, saved drug sets and
   plan templates (templates never keep the patient or history sections), and typing "." plus a word adds one of your
   checklists. Nothing here needs a decision.
   **75th run:** a case now starts from anything (Plan → Start a case: a name, board line, pasted plan, dictation,
   template or one of your checklists) and later details add to it with Undo ("What was added" on the case). Today
   opens with your cases (Repeat last, To finish with what is owed). Backups now include plans, checklists and attending
   notes, and both backups can be restored (Today → Preferences, backups & about).
   **74th run:** the Claude set-up guide is `ops/guides/CLAUDE-INTEGRATION.md` (Parts 1, 2 and 4 are yours). New
   in the app: Plan → **Start a case** (type "lap chole" or a board line) opens a case with its checklist.
   **73rd run:** your answers are D-49 and D-50; the design audit (Phase Y, `ops/design/DESIGN-AUDIT.md`, with
   tool recommendations) and the final review (Phase Z, prompt in `ops/prompts/FINAL-REVIEW.md` §3) are planned.
   **72nd run (plan only):** your feedback is now Phase W in the ledger and `ops/design/CASE-WORKSPACE.md`; two
   questions, GAS2-29 (filing) and GAS2-30 (ACGME password), were answered on 7 Dec (D-49, D-50).
   **Also new (71st run):** total knee arthroplasty has a written checklist (TestFlight review 125). Your Drive
   Knowledge Base is now the first route for textbook reading (D-47); suggestions for it are in the session's final
   message.
   **Also new (70th run):** tonight's board shows "Checklist: …" buttons on each planned case; laparoscopic
   cholecystectomy has a written checklist (TestFlight review 124).
   **New since your test (69th run, 7 Dec):** case setups now open in Quick view (tools for the case, then a
   colour-coded checklist with highlighted doses) with an In-depth switch; Favorite checklist; Copy to my checklists
   (edit, tick, untick all); import a checklist by pasting (Today → Keep close → My checklists). Feedback on the
   colours and the Quick/In-depth split is most useful now (M-10, M-11).

   **What is real in that build, and what is not yet (so feedback lands on real features):**
   - Real: the library (drugs, calculators, 455 Jaffe case setups now with checklists, 28 block pages, crisis), the
     case log (quick log, templates, rotations, import from CSV or .ics, export, minimums and pace), tonight's board,
     Paste a plan (on-device rules, no AI call), Siri inbox (in-app), POCUS and block compare tools.
   - Not yet: live ACGME filing (works only on mock pages until D-22 and the consenting-resident check, D-31); any
     Claude/AI call (waits on GAS2-20 and phase C); accounts and sync (phase C); Siri voice commands (B-29c); program
     director and attending features (phases F, I); guideline watch badges (phase N); curated checklists beyond
     cesarean (M-08 continues; other setups show Jaffe's own text as a checklist).
   - Feedback: send it in any form; each item becomes a ledger row (M-09, D-19). Naming the screen and the commit
     helps.

2. **Backend and model accounts (C-02 Supabase dev and prod; GAS2-20 / C-24 Anthropic organization).** Unblocks phase C
   (accounts, encrypted store C-09, which also closes GAS-05, sync, proxy) and through it the model half of paste-to-plan
   (E), the guideline watch (N), the program side (I) and the shared knowledge base (F).
3. **Three quick decisions:** GAS2-28 board defaults (recommended (a): ask on each card), GAS2-07 AI release thresholds
   (unblocks E-24), GAS2-05 accept ADR-001 and ADR-002.
4. **A named clinical reviewer and attending answers.** GAS2-14 names the reviewer (E-08 golden-set approval, L-08).
   Answers that unblock rows now: TESTFLIGHT-REVIEW 108 (caudal: epidural or nerve block; E-06g), V-calc-b (blood volume
   bands, item 119), GAS2-C2 (pediatric succinylcholine), GAS2-C4 (anticoagulation table). Then items 109–122: the
   six drug corrections and the STOP-Bang change to confirm, and the textbook differences to rule on.
5. **Guidelines the sandbox cannot reach.** Run a session in the research environment or put PDFs in the studio Drive:
   AHA 2025 adult and pediatric resuscitation, ASHP/IDSA/SIS/SHEA surgical prophylaxis, DAS intubation (2015) and
   extubation (2012), ASRA LAST checklist (2020), the MHAUS protocol, a ROTEM or kaolin-TEG algorithm (G-39b), ARISCAT
   (G-28), DASI (Hlatky 1989) and the FDA labels for esmolol, clevidipine, nitroprusside and protamine.
6. **Images:** unlabeled ultrasound frames (GAS2-27, H-39) and a size budget for cine clips (H-37).
7. **ACGME national case log report (GAS2-13, D-17).**
8. **Low urgency (defaults are safe):** GAS2-12 off-pump number, GAS2-17 name, GAS2-18 shared content (G-31), GAS2-08
   regulatory counsel, GAS2-19 AHA figure licence; L-08 reviewer names at launch.

## A. Decide

| ID | Raised | Item | Choices | If undecided | Evidence |
|---|---|---|---|---|---|
| GAS2-28 | 2026-12-05 | Tonight's board fills ASA 2 and age band "12 to <65 years" when a board line does not give them, and "Log all ready" logs those values without a confirm step (D-33a) | (a) leave them blank and ask on each board card before the case can be logged (recommended; Paste a plan already works this way); (b) keep "Log all ready" as it is but skip cases with unconfirmed defaults; (c) keep current behaviour | Current behaviour stays: a guessed ASA or age band can reach the ACGME log | `expo/content/acgme/board.ts` `planFromLines`, `readyToLog`; ledger D-33a |
| GAS2-31 | 2026-12-08 | A plan that mentions something only conditionally ("LMA if needed", "a-line only if hypotensive", "TEE on standby", "convert to GA if the block fails") now fills no ACGME field (E-06p, rules-2026-12-12) | (a) fill nothing; the resident adds it if it happened (current, recommended: it usually does not happen, and a false entry reaches the ACGME form); (b) fill it as planned, as Gas did before; (c) fill nothing but show "mentioned if needed: LMA" on the case so one tap adds it (ledger E-06q) | (a) stays | `expo/content/acgme/parseCaseText.ts` `conditional`; `expo/tests/fixtures/negation-heldout.json`; ledger E-06p, E-06q |
| GAS2-32 | 2026-12-08 | Y-05 measured how library lines wrap on an iPhone 15 (393 px): 5,009 of 13,338 Tool-view lines run past two lines (checklist items 3,869, Quick lines 601, Key points 478, At a glance 61); two lines hold about 9–12 words. The design audit's target is two lines or less | (a) keep two lines and reword in batches, each line with a source and a Corrections row (about 5,000 lines, many runs); (b) a looser target, e.g. three lines for checklist items and Quick lines (2,989 over three lines); (c) keep the 40-word rule and report lines only | Nothing is reworded; the report is rerun after design changes (Y-05a stays blocked) | `ops/design/DESIGN-AUDIT.md` "Y-05 report", `ops/design/Y-05-LINES.csv` |
| GAS2-35 | 2026-12-11 | The Expo SDK 54 → 58 upgrade (B-06a) changes native code (ACGME web view 14, gesture-handler 3, Face ID, notifications); the cloud can check everything but the phone | (A) land on `main` step by step, test with the next TestFlight build; (B) keep on a branch until a TestFlight build of that branch is checked | The next session uses (A) and says so | `ops/audits/2026-12-11-expo-upgrade-audit.md` §4–5; 115th-run section above |
| GAS2-36 | 2026-12-11 | Expo SDK 56+ requires iOS 16.4 (Expo podspecs; SDK 54/55 need 15.1). Phones that stop at iOS 15 (iPhone 6s, 7, SE 1st gen) would no longer get Gas updates | (A) accept 16.4, continue B-06a to SDK 58; (B) stay on SDK 55 | The next session takes (A) and says so | B-06a notes; 116th-run section above |
| GAS2-37 | 2026-12-11 | App Store privacy label for Gas 2.0 (accounts and AI calls send email, user ID and usage records to Supabase); the current label is only visible in App Store Connect | (A) update to the proposal in ops/audits/2026-12-11-privacy-inventory.md; (B) also list the de-identified plan text | L-13 stays blocked; not submitted with "Data Not Collected" | L-13; 116th-run section above |
| GAS2-05 | 2026-11-28 | Accept ADR-001 (filing) and ADR-002 (privacy, de-identification) | Accept / change | They guide the build as proposals; changes later cost rework | `ops/adr/` |
| GAS2-07 | 2026-11-28 | Release thresholds for AI features | D-52 uses the recommended thresholds. [Offline report](evals/accuracy.md) showed paste anesthesia 49/52 below 95% (28 Nov); regenerated 16 Dec 2026 (P-09f) it shows 51/52, which meets 95%. Start a case keeps explicit ASA confirmation separate. The board falls short on automatic anesthesia, ASA and emergency extraction. On 23 Dec 2026 (U7.2) that was found to be the old scorer reading typed lines with the pasted-board reader: scored through the steps Start a case uses, a blind set of 80 lines gives 79, 80 and 80. Identifier recall was 252/252 and 27/27 on the two synthetic sets. | Keep the targets. Clinical review, evidence for the deployed model and literature validation remain open. | ADR-002 §4, D-09, E-24 |
| GAS2-12 | 2026-11-28 | Off-pump cardiac minimum | Capnolog shows "off-pump (no CPB) 10"; the 2026 PR text states 20 cardiac with 10 on bypass and no off-pump number. Gas shows only what the PR states, unless you know a Review Committee document that says otherwise | Gas shows 20 / 10 only | `ops/ACGME-RULES.md` §2 |
| GAS2-17 | 2026-11-28 | Product name: keep "Gas: Anesthesia Companion" for 2.0 | Keep / change | Kept | `app.json` |
| GAS2-18 | 2026-11-28 | Shared content with lag-anesthesia-subi (studio D2, HQ-02) | Decide in studio-hq | G-31 blocked; Gas keeps its own calculators | studio-hq `ops/DECISIONS.md` |
| GAS-06 | 2026-11-27 | Gas 2.0 scope relative to D1/D2 | Answered in part by the 2.0 prompt; D1/D2 still open | — | studio-hq HQ-07 |

## B. Switch on or set up (owner accounts, keys, people)

| ID | Raised | Item | Steps for the owner | If not done | Evidence |
|---|---|---|---|---|---|
| GAS2-27 | 2026-12-03 | **In progress (owner, this week; D-41: labeled-only is fine meanwhile).** Get unlabeled ultrasound frames. Regional images from The POCUS Atlas (D-40). (1) Unlabeled ultrasound frames: the atlas gives labeled-only images for adductor canal, PENG, TAP, lumbar ESP, stellate, clavipectoral, genicular and transgluteal sciatic, so the labeled/unlabeled slider works only on interscalene, supraclavicular, infraclavicular, median and radial until unlabeled frames exist (H-39). (2) Their licence is CC BY-NC 4.0: fine while Gas is free; any paid feature or ads later means replacing them | (1) Send unlabeled frames for those blocks (from the atlas authors, who list emails on thepocusatlas.com/about, or your own consented scans, H-35), or say "labeled only is fine". (2) Nothing to do now; say so if a paid tier is planned | (1) Those blocks show the labeled image with a structures list and no slider. (2) Images stay while Gas is free | `ops/DECISIONS.md` D-40; LEDGER H-03a, H-39 |
| GAS2-20 | 2026-11-29 | Anthropic Console organization for Gas. **Partly done (9 Dec 2026, D-53): gas-dev works through Supabase; left: revoke the pasted key (C-29), gas-prod key, zero data retention** | Create (or use) an Anthropic Console organization; make `gas-dev` and `gas-prod` workspaces; set spend limits (dev $50, prod per D-21); ask Anthropic for zero data retention on the prod workspace; keys go into the backend secret store only (a session can request them with the credential tool) | C-24 blocked; no model calls from the app | ADR-005 §5 |
| GAS2-13 | 2026-11-28 | ACGME national Case Log report for anesthesiology (for "national average beside the minimum") | Find out whether it is public (ACGME "Case Log Graduate Statistics") or ask a program coordinator for the current report; give a session the file or URL | D-17 blocked; Gas shows minimums without national averages | `ops/ACGME-RULES.md` §6 |
| GAS2-08 | 2026-11-28 | Regulatory check: FDA's mobile medical apps policy (not re-read) and, if you want certainty, a short regulatory counsel review of `ops/REGULATORY.md` | Say "re-read it" (a session) or name counsel | Memo stands as written | `ops/REGULATORY.md` |
| GAS2-25 | 2026-12-01 | Optional: two journal hosts for source rows. ARISCAT's point weights (G-28) are in neither studio book; the paper is at pubs.asahq.org (refused by this environment's proxy) and journals.lww.com (answers 403 to scripts). Elsevier (linkinghub.elsevier.com) is also refused, which blocks the DASI → VO₂ equation (Hlatky 1989) | Either add pubs.asahq.org and www.sciencedirect.com to "Anesthesia studio research" in Settings → Environments, or drop the ARISCAT paper (Canet et al., Anesthesiology 2010;113:1338–50) and the DASI paper (Hlatky et al., Am J Cardiol 1989;64:651–4) into the studio Drive | G-28 stays todo; DASI shows the score, the 34 threshold and METs bands but no VO₂ estimate. Nothing else is affected | ledger G-28, G-29 |
| GAS2-19 | 2026-11-28 | Licences: AHA algorithm figures; any atlas image not openly licensed | Ask AHA for permission or accept link-and-summarize | Link and summarize only | `ops/REGULATORY.md` |
| GAS-02 | 2026-09-26 | Real-device verification with a signed build | Devices and Apple signing | No submission of 2.0 | refurb `VERIFICATION.md` |
| GAS-03 | 2026-09-26 | Dependency remediation | Approve (now row B-06) | — | — |
| GAS-05 | 2026-11-27 | Case log privacy (unencrypted AsyncStorage) | Planned fix: row C-09 (encrypted store) | — | ADR-002 §6 |
| GAS-01 | 2026-09-26 | Clinical approval for the 110 entries | D-25: names recorded before launch (L-08) | — | — |

## C. Clinical content for an attending to review

D-32: these are reviewed with attendings in the TestFlight build. The full list, with where each item is in the app, is
`ops/TESTFLIGHT-REVIEW.md`; this section keeps only the items that need a decision.

| ID | Raised | Unit | Site says | Source says | Note |
|---|---|---|---|---|---|
| GAS2-C2 | 2026-11-30 | Pediatric sizing and doses (v1 screen and 2.0 workspace): succinylcholine | 2 mg/kg when weight < 2 kg, otherwise 1.5 mg/kg (kept, D-30) | Morgan & Mikhail 7e ch 42: infants (1–12 months) 2–3 mg/kg, children and adults 1–1.5 mg/kg | The owner will ask a pediatric anesthesiologist. If nothing is decided the v1 rule stays. Since run 142 (V-D52h, D-52) the v1 Pediatric screen also shows Gas's adopted literature view beside the rule: about 3 mg/kg for neonates and infants, 2 mg/kg for children (Meakin 1989) |
| GAS2-C4 | 2026-11-30 | Anticoagulation table (all screens), corrected against ASRA 5th edition (D-29, D-31) | `expo/content/anticoagulants.ts` | Kopp et al., Reg Anesth Pain Med 2026;51:1233–1261 | On the owner's review list for an attending; every change is in the ledger's Corrections table |

## D. Known and deliberate (no action unless the owner wants one)

- No product code changed in the Phase 0 session (studio rules §8, plan before build). Building began 29 Nov 2026.
- The Capnolog comparison cites Capnolog's own pages, including its comparison table; those cells are its claims.
- Analytics will be opt-in (stricter than Capnolog's on-by-default) per ADR-002 §7.
- ACGME filing runs on the device (D-13 note): the resident's ACGME session never reaches a Gas server.

## E. Features worth paying for later (D-03: nothing is paywalled now)

Owner's pricing intent (D-24, 29 Nov 2026): at least $50 per user seat and $200–1,000 for the institutional seat and
data, possibly freemium later, all free at the start. Packaging memo: row K-15.

**Resident side** (individual willingness to pay is low while competitors are free; Capnolog and Anesto are free for
residents): attending-mode credentialing reports after graduation (Anesto charges attendings for this); board-prep
question bank (Follie charges $4.99/month for practitioners); unlimited paste-to-plan model calls beyond a fair-use
ceiling; fellowship packs.

**Program side** (where Capnolog charges): program console with class grid, pace and gaps; OR-board photo to proposed
assignments; CCC and milestone packets; case-mix heatmaps and rotation balancing; chase list and reminders; program
templates and institution knowledge base administration; audit trail exports; an assistant connection (MCP) for
coordinators; onboarding and roster import.
