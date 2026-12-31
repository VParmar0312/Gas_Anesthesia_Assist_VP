# Phone pack

**What this is:** every check only a real iPhone, a Mac or a person can settle. Part 1 (about 40 minutes) and Part 1b (about 40)
come first; Part 2 needs a resident; Part 3 is a list to pick from. Numbers such as "item 461" are lasting names used in the
code and the ledger. Use invented cases only: no patient, no real name.

**Before you start.** Run the build with `ops/guides/TESTFLIGHT-LOOP.md`, wait for TestFlight to offer it, and keep the
v1.0.0 app on the phone until step 2. To report: a sentence and a screenshot per fault, as an issue labelled `feedback`
or in chat. "Fine" is a useful answer too.

## Part 1. You alone, no ACGME account (about 40 minutes)

If tabs, headers or sheets misbehave at any point, open `gas-anesthesia://catalogue`, turn **Classic shell** on, write
down what failed, and carry on.

| Step | Do | Passes when | Closes |
|---|---|---|---|
| 1a | **First, if this phone already has a TestFlight build with cases in it:** in that build, Log → ⋯ → Export → Export full backup (JSON), and Preferences → Export plans and checklists (JSON). Keep both files; the first holds the log only, the second the open cases. Then skip steps 1 and 2: install the new build over it and compare the number of cases. A backup made in an older build says nothing about filing, so if you ever restore it, sent cases come back under "Check your ACGME list first" | The same number of logged and open cases before and after | S-349, item 420 |
| 1 | Only on a phone with v1.0.0 from the App Store: in v1.0.0, log three synthetic cases. Write down the count and what Progress shows | You have the numbers to compare | L-06, upgrade |
| 2 | Install the TestFlight build over v1.0.0 and open it. Do not go back to an older build after this: it shows the cases as they were before the move | The three cases are there; the offer to bring older cases in appears once and not again after a relaunch; Progress counts match | L-06, upgrade |
| 2a | In the new build: Preferences → Data → Back up Gas → Save to Files. From now on this one file is the backup | The file is in Files; the line under the button says "Last backup: … today" | Item 428; S-097 |
| 3 | The ten-minute look: five tabs, tap a tab again to reach its top, swipe back, Crisis from every tab, Start a case with the keyboard up, glove mode, the largest text size, Face ID while Start a case is open | Nothing cut off, stuck or hidden | Item 403; S-002, S-004 |
| 4 | Lock on, leave Gas longer than the lock time, open Log. Cancel Face ID; then tap Unlock and pass it | One prompt; Cancel stays on the Unlock card with no second prompt; cases open and stay open between tabs | Item 287; B-14c |
| 5 | Crisis → Malignant hyperthermia: tick a step, watch the timer, untick within ten seconds | Digits whole, first step reachable at once, OR shows no active event | Items 411, 415; S-089 |
| 6 | Tools: Apfel, blood volume and local anesthetic maximum, once at your normal text size and once at the largest | Every number shows with its label and unit; the result is reachable with the keyboard up | Item 412; S-090 |
| 7 | Start a case, press Home with half a note typed, come back within a minute | The text is still there | Item 404; S-159 |
| 8 | Log a case, then kill Gas from the app switcher straight away and reopen | The case is in the log once | L-06 |
| 9 | Preferences: turn the weekly filing reminder on; look for any question about the local network | The reminder arrives; Gas never asks about the local network | Item 382; L-07a |
| 10 | Preferences → Account: ask for the email code and sign in. The sender is set up | An 8-digit code arrives and signs you in | Item 174; rows C-06b, C-32 |
| 11 | Signed in, Airplane Mode on, paste a synthetic plan and start the case; Airplane Mode off, leave Gas, come back | The phone fills the case at once and asks for suggestions when it is online again | Item 210; E-25, E-27 |
| 12 | With a throwaway email only: Account → Delete account, leave "Also erase" off | The phone is signed out and the cases stay | Item 334; C-08 |
| 13 | Log → Rotations → Connect your schedule with a published calendar link | It loads. The simulator already shows Gas checking each redirect (K-53) | Item 328 |
| 14 | Log → a complete case → File to ACGME, then stop at the sign-in page | ACGME's sign-in page opens inside Gas. Write down the host if it sends you to another site. Do not sign in | Item 176, first half |

Only after the owner redeploys case-build with a tiny daily ceiling, and not needed for this build: item 197.

## Part 1b. What sessions 6 and 7 changed (about 40 minutes, no ACGME account)

Do these after Part 1, on the same phone. Invented cases only. If time is short, do steps 15 to 19: they touch how cases
are kept and counted.

| Step | Do | Passes when | Closes |
|---|---|---|---|
| 15 | Before updating, write down four numbers: cases in the log, Ready to file, filed, and one minimum on Progress. Update, open Gas, compare | The four are the same. Progress may count fewer only where a case still lacks a detail, and then a line says so | Items 420, 444; S-349, S-356 |
| 16 | Open a logged case that is not filed, change its anesthesia on the case page, look at its row in Log; change it back in Log | Each change shows in the other place at once | Item 444; S-356 |
| 17 | Delete a case, restore both backup files, then Trash → Restore | The case is in one place at a time | Item 430; S-487 to S-489 |
| 18 | Lock on. Cancel Face ID and look at Preferences → Data, My checklists and an attending's page | Only Unlock shows; no name, note or export button | Items 435, 436, 434; S-499, S-514 |
| 19 | Import one small CSV of cases; answer which are on ACGME. Import it again with one row more | The second time only the new row is offered; none said to be on ACGME is ever offered for filing | Items 437, 441, 450; S-353, S-516, S-531 |
| 20 | Log → Progress: the top, two minimums' Find cases, Your year in Gas. Then ACGME totals, going down with Next | Furthest behind first; Next reaches the last field; the numbers saved are the ones shown | Items 438, 445, 446, 452; S-095, S-096, S-354, S-530 |
| 21 | Start a case with a half-typed note, leave Gas until iOS closes it or swipe it away, come back the same day | The note is back with "Kept from" and the time | Item 422; S-346 |
| 22 | Wrap up with three cases, one a colleague's: Not my case on that one | It leaves OR, Today and Log all, is not deleted, and Undo brings it back | Item 432; S-244 |
| 23 | Paste "62F wt 110 kg IBW 60 kg", then "62F 110 kg IBW 60 kg"; open Body size from each | The first fills 110 kg, the second fills nothing | Item 424; S-477 |
| 24 | Log one case, tap "Anything … prefers?", type half a note, lock, unlock, save. Then open the attending from the case page, remove it, Undo | The half note survives the lock; Undo brings the saved one back | Item 451; U7.3 |
| 25 | OR → Crisis → anaphylaxis: tap the button under the red badge. Come back to a ticked protocol more than 6 hours later | The first dose stands under the bar, nothing is ticked and no timer starts; later there are no old ticks, and one row offers to resume | Items 421, 427; S-352, S-237 |
| 26 | Leave a case In room overnight; open OR, Today and a drug page after midnight | All three name the same case, with Yesterday beside it | Item 429; S-241 |

## Part 2. With a consenting resident (about 20 minutes, row D-31)

The resident signs in themselves, on their own phone or yours. Gas never sees the password, and the sign-in stays on the phone
(D-13). Submit only if their program allows a test entry; otherwise stop before it.

**"ACGME's form has changed since Gas's field map was made, so Gas will not fill it"** does not mean that the form changed. Gas
checks each page against its map and fills nothing when the page is not the case entry form, for example the sign-in page. It
then offers a Copy button per field. Expect this until a resident has signed in. The map was made from a guide to the form and has
never met the live form (`expo/content/acgme/fieldmap.v1.json`, `verified: false`).

| Step | Do | Passes when | Closes |
|---|---|---|---|
| 1 | Log one invented case, tap File now on ACGME. On ACGME's page inside Gas, sign in, open the form for adding a case, tap "This is the case entry form" | Gas recognizes the form. Write down whether the start page led to the sign-in, and any site on the way that is not acgme.org | Item 176; D-22b |
| 2 | Look at the match card | Every field on it is what ACGME's form shows. Write down any that is empty or in the wrong place | Row D-31 |
| 2a | Before any Submit: leave one required answer out on ACGME's page | The card names the field and Submit stays shut | Item 460 |
| 2b | Change one field by hand on ACGME's form, then tap "Use ACGME's spelling" for another. Then Change in Gas: take a line or airway word off | Your field stays and says To check; the word's box is unticked; the rest is untouched | Item 454 |
| 2c | At the largest text: the line for a name that ACGME lists twice. Then leave Gas a long time on a filled form and come back | The reason can be read whole. If iOS closed the page, Gas opens it again, says so, and has sent nothing | Item 423; S-357 |
| 3 | If a test entry is allowed: Submit in Gas once | The case is on ACGME's own list exactly once with the right values and date; only then does Gas say Filed. Delete the test entry on ACGME afterwards | Items 177, 273; S-058 |
| 4 | File a second case | No teaching step this time; the form opens blank by itself | Item 178 |
| 4a | Leave Gas right after Submit, then open that case from Log | Gas asks you to check the list and never offers a second entry | Item 266 |
| 4b | Two or more ready cases: File ready cases on ACGME | The count is right; after one is filed the next opens by itself. Weekly review counts the filing | Items 179, 186 |
| 5 | Close Gas from the app switcher, open it, file again | Write down whether ACGME asked for the sign-in, and whether the keyboard offered the saved password | Item 188; W-11 |
| 5a | On a case whose site or attending ACGME writes in another way: pick ACGME's word on its page and touch nothing in Gas | The card offers "Use ACGME's spelling" by itself; one tap, and the next case with that name is filled by it | Items 439, 448; S-360, S-529 |
| 5b | Only if test entries are allowed: on one case tap ACGME's own Submit instead of Gas's | Gas says "Check your ACGME list first", does not offer the case again, and marks it Filed once the list shows it | Item 433; S-491 |
| 6 | Send the notes. If the page stopped responding, say at which step (item 180) | The field map is corrected from them, as version 2 | Row D-31 |

**Three things nobody knows until then:** whether ACGME goes to the case list after Submit (if not, open the list and tap Check
again; Submit all stops there); whether the remembered address opens a blank form (Gas keeps the path without its query string);
whether the attending list reloads after another field changes, or can hold one name twice (S-357: then the pick cannot stay and
that case is submitted on ACGME's page by hand).

## Part 3. The rest, by what you do with the phone

Not needed for any one build. Each line stands until someone has done it on a phone; "ok" or a sentence closes it.

**Look (Build A)**
- S-857: Bold Text on, largest text, a long title: the longest word stays whole.
- S-833: hold a small label, for example "First 24 h" in the tool tray: a large bubble shows it.
- S-851, S-929: the home indicator shows on Today; ticking the last line of a checklist section does not throw the page (known fault).
- S6: round numerals beside plain units on Today, Plan, Log, a case page and Weekly review look right. A drug page at the largest text does
  not flicker as it settles. The colored bar of the lock card is a straight strip.
- 399: Today has no empty band above the date and no header button that pops in when you change tabs.
- 396: Today, Room preparation: the check boxes grow with the largest text.
- 268: a block page, Images, full screen: pinch, then Plain and Labeled: the zoom stays put. Say how it is in landscape.

**Fingers, gloves, vibration**
- 385: the tick of a checklist line is easy to hit with a glove; 409: so are the rows of the OR tab in the room.
- 292, 293: swipe a case item and a logged case each way: the named action happens, a short drag does nothing, scrolling never deletes.
- 400: on Today and OR, open a page and swipe back slowly: no Crisis button flashes in the header.
- S-899, S-873: press Crisis just after Save while the sheet slides away, and Crisis together with Back: Crisis opens.
- S-924 (20): after a start, how often is the first touch ignored?
- 221: saving and Undo feel different, not excessive; with Gas's Haptics off nothing plays.
- 206: iOS Reduce Motion on: pages change without sliding.
- 383: tap a calculator chip on a case: is the sheet high enough, or would you rather have the full page?
- S-924 (88): Progress, Starting totals: does it open fast enough?

**Keyboard and small phone**
- 277: Start a case and Quick Log on a small iPhone: rotate with the keyboard up, Cancel, Keep editing, Discard: no character lost.
- 401: at the largest text, type a long note: the line you type stays above the keyboard, and Cancel and Crisis are in reach.
- 219: with your own site and attending saved, repeat your last case and save it, with a stopwatch: two taps, under 10 s.
- 284: Start a case, Paste, the first time: iOS asks once whether Gas may paste; after Allow the text is there, after Don't Allow Gas goes on.
- 455: Log, Import a case list: paste a long list, type more: the last line stays above the keyboard. "Anything … prefers?" opens with
  the cursor in it.
- 440: every number field has one Done; the In room bar covers neither Crisis nor a first step.

**Face ID, the app switcher, leaving Gas**
- 183, 246: start Gas closed, open Log: one Face ID, then the cases. Crisis and tools open without it.
- 184: lock after 1 minute, leave for 2, come back to a case page: covered, one prompt; the switcher shows no case.
- 278, D-151, D-153: open the switcher from Start a case with half a note, from a sheet and from a picture: nothing private in the
  snapshot, also with the lock off. Your text is still there.
- 185: turning the lock off, or to a longer time, asks first; cancel keeps the setting.
- 248 (spare phone without a passcode only): Log opens, and Preferences says Gas cannot lock.
- 393: Delete this case, then lock the phone, or swipe home, within 6 seconds: the case is still there.
- 394: type in a case's Notes and leave without Save: the notes are there.
- 404 (1): Start a case, half a note, then tap an old Gas notice: the note is not lost (S-132).
- 406: locked, on Today and in Preferences: no training card, no Repeat last, no site or attending name.
- 413: a weight offered from another tool is gone after the lock and after a long time away.
- 442: a half-filled training card survives a lock.
- 280: begin a case for Tomorrow before midnight, go on after it: the date stays, the word becomes Today.
- C-06a: signed in, leave Gas for over an hour, build a case with suggestions: no new sign-in is asked.

**VoiceOver and Voice Control**
- 204, eight steps: (1) Today: each card reads its title and subtitle, then "button". (2) OR: the first swipe after the heading reaches MH,
  read with its words. (3) Log a case: each ASA chip reads its class and "selected". (4) older Calculators: a slider reads its field and
  number, a swipe up or down changes it by one step. (5) older Pediatric and an older crisis page: the same for age and weight. (6) Library
  search: a card reads kind, title and summary. (7) Voice Control, "Tap Malignant hyperthermia" on OR opens it. (8) The largest text: no
  clipped button on Today, OR or Log a case.
- 208: Voice Control, "Tap MH" opens Malignant hyperthermia.
- 211: older Calculators, Airway, References and a crisis page: selected, checked and expanded are spoken.
- 397, 398: the case page's three stages, a case row's expanded state and dose ranges are read naturally.
- 402: Propofol and Ketorolac, Dosing: each line is read whole, with number and unit.
- 387: a long line on a block page reads "More, show the whole line".
- 405, 407, 408: the log sheet's rows, Wrap up's suggested values, and the saved notice with Undo.
- 409, 410: Display on OR reads its state; Clear search and Your cases read clearly.
- 281: Your cases and Weekly review name a case that awaits confirmation.
- 414: the button "Finish later for N" is read once.
- S-444: a double tap opens a crisis page once, and the dantrolene dose is spoken.
- S-924 (55, 69, 84): "Saved to Favorites" is heard; where the focus lands after Control Center or Face ID; Log case can be pressed
  during its half-second wait; the reason is heard when the button changes back from Saving.
- S3, C3.4: focus lands on a sheet as it opens; the next question of the log sheet and of Wrap up is read once.

**Network, sign-in, suggestions**
- **461, on every build:** lock on, airplane mode on, force-quit. Open Gas, Crisis, Malignant hyperthermia; then High spinal. It opens at
  once, with no Face ID and no word about an update, and the protocol is 2 taps away. Again from Log: cancel Face ID, Crisis protocols
  on the cover. Again at the largest text. Once on Wi-Fi with no internet behind it.
- 462, from Build A on, after an update you published: force-quit, open for a minute on Wi-Fi, force-quit, open: About Gas shows the
  update's commit. Then airplane mode and item 461 again.
- 175, then 173: open a plan before allowing suggestions: the card says what is sent and where. Sign in, allow, and paste "62 yo M, 90 kg, lap
  chole, ASA 3, GETA, BIS": suggestions in about 10 seconds, none invented. Tell the session the time, so it checks that one ai_usage row
  exists (C-22c).
- 392: Preferences, Stop sending: the next plan brings no suggestion, and Gas asks again before any send.
- 214, 270: Start a case with "ACL recon GA + adductor canal catheter": it opens at once. Cut the connection, save another plan, connect:
  suggestions belong to the last plan, ticks stay.
- 216: airplane mode, the ACGME tab: "No connection…" and Try again, not a blank page.
- 320, 321: your own QGenda or Amion link: counts and the next 7 days match; offline the last copy stays; Disconnect removes it. Today and Plan
  show the day line, not while locked.

**Notices**
- 182: a weekly reminder with cases waiting arrives Sunday at 6 pm, says only how many, and opens filing. None when nothing waits.
- 192: the end-of-shift reminder arrives once at its hour without case details. No simulator ever showed it.
- 212: a reminder that fires while Gas is open; the start time against v1.0.0, three tries each, no slower.

**Text and lists you bring in (invented details)**
- 431: "45M lap chole GETA, 25/12/1962, will do b/l TAP blocks 20 mL", then "chart # 48213": the date and number are shown at "Looks
  right" and are not in the case; the block stays word for word.
- 457: with an attending named Lee saved, "gastric sleeve GETA 45F" gives no attending.
- 453: your program's own list, names taken out first: attendings are the list's; a date that can be two days is asked about.
- 456, 459: cells for site or attending that hold an age or a name come in empty. "8, months" is 3 months to under 3 years.
- 458: from a drug opened on one case, after starting another, Add to case names the first case and lands there. A weight changed in Peds
  sizes is back when you open it from the case.
- 449: paste a plan into a case already sent: items are added, the log details are not changed, and Gas says so.
- 425: Already on ACGME, then Not on ACGME after all: the words and the counts follow.
- 395: Just log it gives today's date. 426: change a case's date to last year: the year follows until you pick one.
- 443: the full backup says that remembered ACGME spellings are not in it.

**A fresh install, or old cases**
- 226, 316, 317, 324: one card at a time on Today. A wrong date cannot be saved; an attending gets Minimal, a resident in year two Focused;
  the main site is filled in the first log. Say if being asked on Today feels intrusive.
- 380: "N older cases can move into this log": Not now removes it for good. Should it come back once, for example after a week?

**A second iPhone**
- 447, only once S-962 is in the build (D-152 turned this check round): restore the phone's own backup to the other phone. The cases are
  there; the ACGME sign-in and the keys are not. Until then the old result holds: Gas starts empty and Back up Gas brings all back.

**On the Mac**
- **463, on the build chosen for review, before any Submit for Review (L-34):** download its `.ipa` from EAS and run
  `unzip -p <file>.ipa 'Payload/*.app/Expo.plist' | plutil -p -`. For review (production profile): EXUpdatesEnabled 0, no EXUpdatesURL, and
  About Gas reads "production build". A testflight build shows EXUpdatesEnabled 1, a URL, EXUpdatesRuntimeVersion equal to
  `runtimeVersion` in `expo/app.json`, channel testflight: never submit that one.
- S1: the two motion engines, `ops/guides/MEASURE-ENGINES.md`.

**Build B, after the native set**
- S4b: a menu open on a private row, then the app switcher: the rows are gone before the picture is taken.
- S7: the widget and Live Activity on a locked phone, in StandBy and Always-On.
- S8, S-841: a share made while the phone is locked fails closed or waits; the shared text has complete file protection; the phone's log does not
  hold it.
- S10: the share sheet's preview of the recap picture. S11: the phrase by voice, the Action Button, Spotlight with Gas closed, a locked phone.

Clinical questions are in `ops/CLINICAL-REVIEW.md`.
