# Phone pack

**What this is:** the checks only a real iPhone can settle, in the order to do them, each with the row or list item it
closes. Unit U5.8 (row M-09). Details of each item are in `ops/TESTFLIGHT-REVIEW.md` under the same number. Use synthetic
cases only: no patient, no real name.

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
| 4 | Lock on, leave Gas longer than the lock time, open Log. Cancel Face ID; then tap Unlock and pass it | One prompt; Cancel stays on the Unlock card with no second prompt; cases open and stay open between tabs | Item 287; B-14b |
| 5 | Crisis → Malignant hyperthermia: tick a step, watch the timer, untick within ten seconds | Digits whole, first step reachable at once, OR shows no active event | Items 411, 415; S-089 |
| 6 | Tools: Apfel, blood volume and local anesthetic maximum, once at your normal text size and once at the largest | Every number shows with its label and unit; the result is reachable with the keyboard up | Item 412; S-090 |
| 7 | Start a case, press Home with half a note typed, come back within a minute | The text is still there | Item 404; S-159 |
| 8 | Log a case, then kill Gas from the app switcher straight away and reopen | The case is in the log once | L-06 |
| 9 | Preferences: turn the weekly filing reminder on; look for any question about the local network | The reminder arrives; Gas never asks about the local network | Item 382; L-07a |
| 10 | Preferences → Account: ask for the email code and sign in (after GAS2-34) | A six-digit code arrives and signs you in | Item 174; C-06a |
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

## Part 2. With a consenting resident (about 20 minutes, D-31)

The resident signs in themselves, on their own phone or yours. Gas never sees the password. Submit only if their program
allows a test entry.

| Step | Do | Passes when | Closes |
|---|---|---|---|
| 1 | Sign in on ACGME's page inside Gas, open the anesthesia entry form, tap "This is the case entry form" | Gas recognises the form | Item 176; walk-through check 1 |
| 2 | Log one synthetic case in Gas, then File now | Every field on the match card is what ACGME's form shows; write down any that is empty or wrong | Walk-through checks 2 and 3; D-31 |
| 3 | If a test entry is allowed: Submit | The case is on ACGME's own list, and Gas then reads it as Filed, not before. Delete the test entry on ACGME afterwards | Walk-through check 4; S-058 |
| 4 | File a second case | No teaching step this time | Item 178 |
| 5 | Close Gas from the app switcher, open it, file again | Write down whether ACGME asked for the sign-in, and whether the keyboard offered the saved password | Item 188; W-11 |
| 5a | On a case whose site or attending ACGME writes in another way: pick ACGME's word on its page and touch nothing in Gas | The card offers "Use ACGME's spelling" by itself; one tap, and the next case with that name is filled by it | Items 439, 448; S-360, S-529 |
| 5b | Only if test entries are allowed: on one case tap ACGME's own Submit instead of Gas's | Gas says "Check your ACGME list first", does not offer the case again, and marks it Filed once the list shows it | Item 433; S-491 |
| 6 | Send the notes | The field map is corrected from them | Walk-through check 5; D-31 |
