# Finish-line map: every open 2.0 row and where it gets done

**Regenerated in craft session C0a, 24 Dec 2026 (step 5 of `ops/prompts/CRAFT-PROGRAM.md`, D-123 and D-143), at commit b7bc13dd plus the step 5 edits.** It replaces the map of 18 Dec 2026 (UltraCode session 1). C15.4 regenerates it again.

What this is: one line for every ledger row that was open and placed in 2.0 before this session (287 rows: `finish_line.py` printed 286, because row S-779 held real bar characters and was skipped), plus the 13 rows this session added or pulled into 2.0, each with exactly one place. The rows of Phase T (the craft program's own units) are their own place and are not listed again: the ledger holds them in session order.

How it was made: eight read-only agents each read 36 rows whole (a frozen copy of the ledger, by line number) against the plan's unit tables and gave each row a severity where it had none and one place; a second agent per batch tried to prove each placement or severity wrong (24 changes proposed); the lead merged them. Where the plan itself names a row, the plan's unit wins. A severity the row states is kept; where a checker read a stated severity as too low, the row keeps its own and says so (listed below). The record of the merge is in `scratch/ultracode/c0a/work/` on the owner's Mac (not in the repository).

Severity scale: 4 = a wrong clinical number, a lost or duplicated case, or privacy (an identifier kept, shown or sent); 3 = blocks a task or misleads; 2 = confusing or slow; 1 = polish. A feature, check or release step is rated by what happens if 2.0 ships without it.

Places: **unit** (a craft unit, K1 and K2 and the proof and launch sessions included; the unit's `T-` row in the ledger names the rows the triage placed with it as their first place; a row's own `[Place: …]` tag also lists, after the word also, other units that do part, and those units' rows do not repeat it) · **owner** (an account, a decision still open, a letter, App Store Connect, gas-prod) · **phone list** (the build work is done; a check on a real iPhone is left) · **resident** (the supervised live filing, after C7) · **attending** (the final attending review, D-93) · **2.1** (severity 1 or 2 and no unit touches it; it left 2.0 with this triage).

## Counts

| Place | Rows |
|---|---|
| a craft unit | 215 |
| owner | 36 |
| phone list | 12 |
| resident | 4 |
| attending | 9 |
| moved to 2.1 | 24 |
| Total | 300 |

| Severity | Rows | Of them moved to 2.1 |
|---|---|---|
| 4 | 11 | 0 |
| 3 | 66 | 0 |
| 2 | 144 | 6 |
| 1 | 79 | 18 |

Rows per session (units of that session): K1 48, C1 5, C2 12, C3 16, K2 20, C4 9, C5 12, C6 11, C7 10, C8 8, C9 17, C10 16, C11 4, C12 4, C13 15, C14 1, C15 7.

Rows with no place: 0. Rows that block App Store submission: 96. Phase T rows: 139, of them open: 132.

## Every severity 4 and 3 row and its place

None of them leaves 2.0. If a session is cut at a stop line, an open severity 3 or 4 row of a cut unit is fixed in round 1 of C13 (the plan's stop-line rule).

| Row | Sev | Place | What it is |
|---|---|---|---|
| S-817 | 4 | unit K1.1 | Removing a relative's name takes the "yo" of the patie |
| S-819 | 4 | unit K1.1 | A duration, or months written "m", is read as the age |
| S-820 | 4 | unit K1.1 | A relative's weight in a paragraph of its own is taken |
| S-771 | 4 | unit K1.2 | A surname after the ASA class or the weight, with no a |
| S-775 | 4 | unit K1.5 | Small word faults of the plan check |
| S-760 | 4 | unit K1.6 | Whose weight and age, once a case is added to, undone, |
| S-821 | 4 | unit K1.R | A fatal error's text can leave the phone with the next update check (tester builds) |
| S-676 | 4 | unit K2.6 | Source lines of the tools still end in "+N" and repeat |
| S-742 | 4 | unit K2.6 | A calculator's option set taller than 40% of the windo |
| S-791 | 4 | unit K2.6 | "1 case not counted" can be untrue |
| V-D52y | 4 | attending | Calcium chloride in cardiac arrest: the FDA label con |
| S-654 | 3 | unit K1.1 | Weights still read wrong, and small ends of the case p |
| S-751 | 3 | unit K1.1 | "2.5 yo" is read as 5 years |
| S-752 | 3 | unit K1.1 | A relative's age at an illness is taken as the patient |
| S-753 | 3 | unit K1.1 | The board gives 3 months to <3 years for a premature b |
| S-816 | 3 | unit K1.1 | Whose weight: what an independent read still found wro |
| S-613 | 3 | unit K1.2 | Names the check still misreads beside a number |
| S-769 | 3 | unit K1.2 | A surname with an initial, or before the operation, st |
| S-779 | 3 | unit K1.2 | A surname with an initial and no comma stays in a cell |
| S-780 | 3 | unit K1.2 | A small-letter or unlisted name on a line without an a |
| S-777 | 3 | unit K1.3 | A patient with a saved surname stays and is taken as t |
| S-778 | 3 | unit K1.3 | A patient named in a sentence stays |
| S-776 | 3 | unit K1.4 | A service or role outside the lists is taken as the at |
| S-781 | 3 | unit K1.4 | A relative who is a doctor is taken as the attending |
| S-770 | 3 | unit K1.5 | Rooms in lower case or with a colon stay |
| S-782 | 3 | unit K1.5 | Drug names the Library lacks, and equipment in capital |
| S-460 | 3 | unit K1.6 | Names the typed-line and import rules still keep |
| S-461 | 3 | unit K1.6 | Typed-line and board readings still left blank or wron |
| S-823 | 3 | unit C3.1 | An update downloaded earlier is taken at any cold start, also mid-case after iOS ends Gas in the background |
| S-657 | 3 | unit K2.1 | A field Gas fills that ACGME's page has switched off r |
| S-762 | 3 | unit K2.1 | A field with no name on ACGME's form is filled, matche |
| S-524 | 3 | unit K2.2 | The one tap depends on trusted events, seen in Chromiu |
| S-519 | 3 | unit K2.3 | An older-log copy on ACGME by word without a site or a |
| S-743 | 3 | unit K2.4 | While a case record cannot be read, the TestFlight log |
| S-744 | 3 | unit K2.4 | A page not in the log loses its answer to a restored T |
| S-459 | 3 | unit K2.5 | Rare ways a case page and its log row can still disagr |
| S-482 | 3 | unit K2.5 | Rules of the case change that no test guards |
| S-822 | 3 | unit K2.R | v1 MAC tab: MAC-awake for desflurane and isoflurane does not follow the formula printed on the page |
| S-173 | 3 | unit C4.3 | The first-run sheet and Preferences' usual attending s |
| S-058 | 3 | unit C7.1 | Log and file a backlog in one or two taps; walk-throug |
| S-796 | 3 | unit C8.3 | In-depth drug pages part an amount from its unit thoug |
| S-795 | 3 | unit C8.5 | Set-up pages at the largest text scroll sideways |
| S-798 | 3 | unit C9.4 | Crisis pages above the default text: amounts parted an |
| C-20 | 3 | unit C13.5 | Backend security review |
| P-07 | 3 | unit C13.5 | Security review |
| C-19 | 3 | unit C15.2 | Privacy policy rewritten to match the code |
| C-28 | 3 | unit C15.2 | How the AI appears: no model names in everyday screens, |
| L-13 | 3 | unit C15.2 | Privacy label matches the code |
| L-17a | 3 | unit C15.2 | Draft the 2.0 App Store listing (name, subtitle, promo |
| L-34 | 3 | unit C15.4 | Before Submit for Review: the build chosen is a production-profile build with updates off |
| S-152 | 3 | attending | Attending look at three focal doses on drug pages |
| S-367 | 3 | attending | Malignant hyperthermia page: stomach and bladder lavag |
| V-D52 | 3 | attending | Resolve the content rulings in TESTFLIGHT-REVIEW under |
| V-D52m | 3 | attending | Item 122 remainder, part 2: PEEP in massive PE, bronc |
| V-D52x | 3 | attending | High spinal with profound bradycardia: Gaba 3e Event |
| B-23 | 3 | owner | Support and privacy pages current |
| C-21 | 3 | owner | Separate environments and server backups |
| C-24 | 3 | owner | Anthropic organization set-up: dev and prod workspaces, |
| D-02a | 3 | owner | Confirm how the ACGME counts a combined spinal-epidura |
| E-23a | 3 | owner | Measure field agreement on the exact deployed case bui |
| L-15 | 3 | owner | LLM accuracy re-measured on the release model |
| L-27 | 3 | owner | Point the production build at gas-prod before App Store |
| P-09d | 3 | owner | Score the current case-build prompt on fresh-2026-q4 a |
| S-103 | 3 | owner | Textbook Drive IDs in a public repository (owner) |
| S-142 | 3 | owner | v1 airway summary says LOW RISK while STOP-BANG reads |
| S-362 | 3 | owner | Permission letters to ASRA and MHAUS |
| S-549 | 3 | owner | The AI consent card says the plan is sent as accepted |
| S-550 | 3 | owner | Supabase Auth may keep sign-in events with the email a |
| S-825 | 3 | owner | The Expo sign-in on the Mac lets any process publish an update (owner) |
| B-14b | 3 | phone list | Owner report: Face ID loop on unlocking cases, TestFli |
| C-06a | 3 | phone list | Real-inbox sign-in on a phone with the gas-dev code te |
| C-08 | 3 | phone list | In-app account deletion, end to end |
| C-32 | 3 | phone list | Custom SMTP for Auth email before testers |
| L-05 | 3 | phone list | Offline device test |
| L-06 | 3 | phone list | Interruption, background and kill tests |
| D-22b | 3 | resident | ACGME start page and sign-in hosts checked on a device |
| D-31 | 3 | resident | Live-form verification by a consenting resident |

## Read as more severe by a checker

These rows state their own severity, given by the session that found them. A checker in this triage read them as higher by the scale. The rows keep their rating and say so; all of them sit in K1 or K2, so none is at risk of leaving 2.0. If the owner reads the four typed-text rows as severity 4, they join K1's gate ("C4.1 starts only when no severity 4 typed-text row is open").

| Row | Stated | Checker | Place | What it is |
|---|---|---|---|---|
| S-426 | 2 | 4 | unit K1.2 | Names after the age: line shapes still kept or lost |
| S-428 | 2 | 4 | unit K1.1 | '24M asa 2 tubes, 2 y' reads as an adult |
| S-433 | 2 | 3 | unit K1.6 | Short lines: a technique or line that is hedged, remov |
| S-439 | 2 | 3 | unit K2.4 | Erasing the case pages in storage recovery loses which |
| S-460 | 3 | 4 | unit K1.6 | Names the typed-line and import rules still keep |
| S-613 | 3 | 4 | unit K1.2 | Names the check still misreads beside a number |
| S-783 | 2 | 4 | unit K1.3 | A second pass over the own note still finds a name on |
| S-809 | 2 | 4 | unit K1.1 | On a birth "mom, 66 kg, at bedside" is read as the pat |
| S-816 | 3 | 4 | unit K1.1 | Whose weight: what an independent read still found wro |

## Moved to 2.1

Severity 1 or 2, and no unit touches them (D-143). Each row's tag in the ledger now reads `[D-59: Moved to 2.1: C0a triage, D-143; was …]`. To pull one back, say its id.

| Row | Sev | What it is | Why no unit takes it |
|---|---|---|---|
| S-030c | 2 | Owner call on the setup lists and fixture labels the | D-59 already tags it 2.x. Tool-chip labels wait for the owner's call GAS2-S030-1 (cesarean pump, splenectomy and child blocks, known OSA); no unit relabels the fixtures. |
| S-432 | 2 | Boards: service and area names alone on a line still b | Board heading rule (board.ts isHeading) is in no unit; K1.5 covers room removal only. Pull back if C12.1's scanner ships: it feeds the same reader. |
| S-435 | 1 | A note that opens with an age is never a to-do, even w | Note or to-do sorting, the Airway-only typed line and a rotation named 'Block' are in no unit's work; C4.1 shows the read but changes no sorting. |
| S-505 | 1 | Paired names: what S-359 leaves for S-360 | Capture not reading spelling pairs, one pair kept per ACGME name and an attending list never reading as added are in no unit's work; never a wrong person. |
| S-509 | 1 | 'Not my case': small leftovers of S-244 | Six small 'Not my case' leftovers (seven-day limit, Undo on Log and OR, Wrap up attending) are in no unit's work; each needs a test or a stated choice. |
| S-525 | 1 | On the old stores two refused writes in a row leave th | Only phones still on the old stores, after two refused writes in a row; no unit touches the old-store put-back, and Gas already stops and says so. |
| S-554 | 1 | With the phone far east of the calendar's zone a logge | Needs the call shift to keep its own zone's date, a stored-format fix no unit makes; C6.4 and C6.5 only read the empty-workday line. Rare, cosmetic. |
| S-610 | 1 | One of two words taken off while the other is not on t | Fix is in the fill logic (untick a box Gas ticked); no unit changes how Gas fills ACGME's form. Row reads To check, nothing wrong sent. |
| S-643 | 1 | Small ends of refused saves and kept notes | Three unrelated small ends (refused-tick sentence off screen, a kept note lost after two failed reads, a note wrongly counted as used); no unit's changes cover them. |
| S-665 | 1 | Three small ends of names and sites | Only speed is left (mask 0.80 to 1.12-1.20 ms a line); no unit measures reader speed and the cost is not felt. Same work as S-710, S-786. |
| S-710 | 1 | The names readers are slower than before S-670 | Reader speed only (mask 1.12-1.20 against 0.82 ms a line); the rest is carried by S-786. No unit measures it; C13.4 times other paths. |
| S-745 | 2 | Case list: a room beside an unread hospital column is | Case-list reader takes a room or city as the site when the hospital column goes unread. No K1 unit's rule covers column headers; K1.5 is nearest (rooms). |
| S-748 | 1 | Two copies of one older case: Log case on the second's | Log case offers a second copy until relaunch; very rare. K2.3 changes how older-log copies count, not this stale offer, and no screen unit covers it. |
| S-749 | 1 | A damaged record that reads again: what is left of a s | Needs a pick-one step for two differing copies and a history line; S-687 names GAS2-S9-12 for which copy wins. No unit builds it. |
| S-764 | 2 | A held case found on ACGME's list before S-495 never r | Only held receipts made before S-495 lack the record; a re-read of the list should restore it. No unit covers it; K2.5 is the nearest rule. |
| S-786 | 1 | findProcedure and withoutPast build their patterns on | Speed only (mask 1.2 to 0.82 ms a line, answers byte-equal). No K1 rule and no C13.4 probe covers it; no user effect. Closes S-710 with it. |
| S-802 | 1 | On the web a copy the browser refuses is said to be do | Web only: expo-clipboard answers true when the browser refuses the copy. The iPhone app is not affected and no unit touches the web copy path. |
| W-14 | 2 | Readability pass: Tool view first on every content page | Left is only 'bullets of two lines or less', now Y-05b's sourced rewording (D-91). No craft unit rewrites clinical wording, so it leaves with Y-05b. |
| Y-05b | 2 | Checklist items to three lines at phone width: reworde | About 1,830 long checklist items still need sourced rewording, one setup per commit with the textbook open (D-91). No craft unit changes checklist wording; batch 1 (lap chole) is done. |
| P-02 | 1 | Plugin audit plan session | Rescoped: no separate plan session. Its child rows carry the work (P-04 in C13.4, P-06 in C11.1, P-07 in C13.5); nothing of its own is left. |
| R-2027-01 | 1 | Monthly loop | Standing monthly research and feedback loop (D-19), tagged process and not part of the finish line; no craft unit runs it. It continues outside the 2.0 line. |
| R-2027-02 | 1 | Monthly loop | Standing monthly research and feedback loop (D-19), tagged process and not part of the finish line; no craft unit runs it. It continues outside the 2.0 line. |
| K-23 | 1 | Day wrap-up: one request for all of today's cases at en | The model half of the wrap-up (one case-builder call per day) is in no unit and not on the short list; the rules half K-23a ships in C3.6. |
| L-24 | 1 | Siri App Group entries expire | App side done. The native delete-on-write belongs to the free-text Siri intent, left out of 2.0 (D-39); C11.3's shortcuts keep an intent name and id only, no spoken text. |

## Pulled into 2.0 in this session

K-01, K-03, W-08a and F-11 (the plan names them) and K-28 and Y-11e (found by the triage: a unit builds exactly what the row describes) were retagged from 2.x or 3.0 (D-144). Rows of which a unit builds only part keep their tag and carry a note: K-30, K-44, B-29c, B-29f, E-06a, I-08, P-05. New rows: S-821 to S-826 and L-34; and L-33 (Expo SDK 59), which was written into 2.1 from the start, so `finish_line.py` counts 25 rows in 2.1: the 24 below and L-33.

## Rows

| Row | Status | Sev | Place | Blocks submission | Why |
|---|---|---|---|---|---|
| S-002 | in progress | 1 (C0a) | unit C1.4 | no | C1.4 turns raw text sizes into roles, the last build part. Then only the owner's iPhone look at the components remains (with Y-11b, Build A). |
| S-004 | in progress | 2 (C0a) | unit C5.1 | no | C5.1 rebuilds the header and fold (12 controls, 42 words against 7/40). Held-out placement accuracy stays with S-028; VoiceOver on the stage control is a phone item. |
| S-005 | in progress | 2 (C0a) | unit C3.4 | no | C3.4 animates the question swap and lands VoiceOver focus. Open copy item ("Changed since filing" twice on the case header) fits C5.1; then iPhone VoiceOver and haptics. |
| S-006 | in progress | 2 (C0a) | unit C4.2 | no | C4.2 rebuilds Today with the fold at 9 controls and 40 words against 7/40. Row stays open for GAS2-S2-1 and GAS2-S2-2, which I did not read; lead to confirm. |
| S-007 | in progress | 2 (C0a) | unit C6.1 | no | C6.1 rebuilds the Log tab as the logbook with a fold of 8 controls and 40 words (today 15/55). VoiceOver on the receipt toast and Undo is phone item 408. |
| S-013 | in progress | 2 (C0a) | unit C13.1 | yes | Emulated half measured; real Dynamic Type on changed screens is C13.1's umbrella, with C7.3 covering C1 to C7. The owner's iPhone look follows on the phone pack. |
| S-014 | in progress | 2 (C0a) | unit C13.2 | yes | The six Maestro flows have never run; the row says Maestro was not installed. C13.2 runs them, C7.3 a first pass; interruption checks are C13.3. iPad flow 1 undone. |
| S-023 | todo | 2 (C0a) | phone list | yes | Nothing to build: the owner checks on a TestFlight install that the account screen's sign-in state matches what the case builder needs, recorded in ops/TESTFLIGHT-REVIEW.md. No unit names it. |
| S-030c | todo | 2 (C0a) | 2.1 | no | D-59 already tags it 2.x. Tool-chip labels wait for the owner's call GAS2-S030-1 (cesarean pump, splenectomy and child blocks, known OSA); no unit relabels the fixtures. |
| S-058 | in progress | 3 (C0a) | unit C7.1 | yes | Batch filing is built and proven on the mock; C7.1 and C7.2 rebuild the screen. The open item, the live ACGME check, is the resident's supervised filing after C7 (D-31). |
| S-079 | in progress | 2 (C0a) | unit C2.6 | no | Boundaries and held splash are built and tested. C2.6 records the dark cold start with no white frame (needs a release build); fallback VoiceOver and real-iPhone splash stay phone items. |
| S-084 | in progress | 2 (C0a) | unit C6.7 | no | Close test met on the scanned routes; /log still draws raw dates (S-172) and is not scanned. C6.7 extends the date check to forms, C5.6 to the four plan screens. |
| S-089 | in progress | 2 (C0a) | unit C9.5 | no | Built; open because the critic had not passed (S-199, title split at largest text, answered by §9 item 6). C9.4 rebuilds the page, C9.5 keeps tick times; attending's look follows. |
| S-090 | in progress | 2 (C0a) | unit C9.1 | no | Built; open until critic items in S-207. C9.1 rebuilds the calculator kit. Precision waits for GAS2-S4-2 (C9.7); Done bar at largest text and VoiceOver on the live result: phone. |
| S-093 | in progress | 2 (C0a) | unit C14.1 | yes | Round 1 done (62 defects, each a row); two dry rounds never reached. C7.3 runs one persona round, C14.1 loops to two dry rounds. Plan does not name it. |
| S-094 | todo | 2 (C0a) | unit C9.3 | no | C9.3 adds the emergency-contact row; C8.7 the Anticoagulation card, block chooser and dead-end buttons; C5.6 My checklists; C6.7 dates. Field types (email, one-time code, notes autocorrect) are in no unit. |
| S-100 | todo | 1 (C0a) | unit C11.4 | no | C11.4 builds four static quick actions in the local module (Start a case, Crisis, To finish, Search). The owner's native-modules answer replaces the pause default of no (D-97). |
| S-101 | todo | 1 (C0a) | unit C10.7 | no | C10.7 adds the rating dialog per the plan's §4; its close test: never shown twice in a version. expo-store-review is approved with the plan (§9 item 1). |
| S-103 | blocked | 3 (C0a) | owner | no | Blocked on GAS2-HQ-2: the owner makes the repository private, or checks every Drive file is Restricted and moves the IDs. Rated 3: possible copyright exposure, not an app defect. |
| S-104 | todo | 2 (C0a) | owner | no | Repository records after D-94; items 1 and 2 ride on GAS2-HQ-1 and GAS2-HQ-2 (S-103) and item 9 needs the owner's words. No app change. |
| S-105 | todo | 2 (C0a) | unit C10.7 | no | C10.7's exports say why a logged case is not counted (finding 18); C6.5 does the Progress part. Nits 19 to 21, including chip rounding (1.25 shown 1.3), have no unit. |
| S-107 | todo | 2 (C0a) | unit C4.3 | no | C4.3 redraws the lock cover with one primary and both pinned buttons. The row's fixes ride with it: safe-area heading at largest text, inline lock card as a row. |
| S-109 | todo | 2 (C0a) | unit C9.2 | no | C9.2 moves the pediatric workspace onto the kit with every visible string unchanged; the row's layout fixes (primary below its fields, no card in a card) ride with it. |
| S-112 | todo | 2 (C0a) | unit C2.4 | no | The plan lists it under C2.4, whose text does not mention Tile, Grid or the clip detector; the lead should append this row's close test there. C13.1 re-checks largest text. |
| S-115 | todo | 2 (C0a) | unit C3.5 | no | C3.5 rebuilds swipe on gesture-handler and its close test is this row's: swipe-check 11 of 11 with Reduce Motion on and off. Cause (app timing or the check) still unknown. |
| S-116 | in progress | 2 (C0a) | unit C2.4 | no | Items 1 and 2 done. Item 3 stays: a screen that crashes after in-app navigation falls back to Today or OR with no message. C2.4's designed crash screen fits. |
| S-118 | todo | 2 (C0a) | unit C5.1 | no | C5.1 cuts the case-page fold to 10 controls or fewer. The row's own test asks 9 or fewer and 40 words, or the owner's acceptance (GAS2-S2-5); lead to reconcile. |
| S-119 | todo | 2 (C0a) | unit C5.7 | no | C5.7 removes the filled teal primary on OR; C5.1 joins the two header lines; C2.2 and C2.5 handle the chips and Crisis cut at the largest text. |
| S-122 | todo | 1 (C0a) | unit C2.5 | no | C2.5 rebuilds the bars natively and the plan names this row there; its probe (a forced 4-line title, default and largest text) joins the unit's close test. |
| S-123 | todo | 2 (C0a) | unit C1.3 | no | Dose-line hero: a written ceiling and "4 puffs (100 mcg each)" get the wrong emphasis. C1.3 sets numeral roles; one rule tested over every drug line, no text change. |
| S-126 | todo | 1 (C0a) | unit C5.1 | no | Four case-page polish items (count role, teal rails and "Gas" tag, box in a box, three counts). C1.2, C2.7 and C3.3 do parts; C5.1 finishes with the FlowBar. |
| S-127 | todo | 2 (C0a) | unit C5.2 | no | C2.4's pinned toast answers the vanishing notices; C5.2 rebuilds the case tail and settles dead confirmDelete and the half-typed item lost on Undo. VoiceOver on the stage control: phone. |
| S-130 | todo | 1 (C0a) | unit C2.1 | no | C2.1 puts every glyph through one Icon family per platform, which leaves one caution glyph; the row's test (one glyph in both maps) joins it. |
| S-131 | todo | 1 (C0a) | unit C1.3 | no | Only the /catalogue kit title splits at the largest text on the SE. C1.3 sets the type ramp; shrink or accept is GAS2-U16-1, which keeps its default at the pause. |
| S-132 | in progress | 2 (C0a) | unit C3.6 | no | Fix landed with S-158. C3.6 turns every sheet native, so the dismiss-first path must hold for each. The filing-reminder notification tap needs a real phone (item 404 (1)). |
| S-134 | in progress | 1 (C0a) | unit C4.2 | no | Filing strip fixed. Left: first-run card in a card (C4.3), fill plus border on hero and stat cards (C1.2), Repeat last like the capture bar (C4.2). GAS2-S2-9 default stands. |
| S-135 | in progress | 2 (C0a) | unit C1.3 | no | C1.3 (plan): Large Content Viewer covers the badge label cap. Moving four day formatters and the copies chooser's 44 pt targets sit outside its What changes; append the row's test. |
| S-137 | todo | 2 (C0a) | unit C5.1 | no | C5.1's What changes sets one near-day rule shared by the case page and the OR tab; the row's test (one formatter in all three places) is appended. |
| S-141 | in progress | 2 (C0a) | unit C1.2 | no | C1.2's border-plus-fill test takes item 5 on 2.0 screens; items 2, 6 and 7 are the owner's calls, recorded as accepted or asked; v1 airway rows restyle in C9.6. |
| S-142 | todo | 3 (C0a) | owner | yes | Waits for GAS2-S2-10: how the v1 airway summary combines scores. An attending's ruling also closes it; any change needs a Phase V row with a cited source (D-12). |
| S-143 | todo | 2 (C0a) | unit C8.6 | no | Plan names C8.6 (lab intervals as aligned rows). The view is v1 references, so no wording changes; C9.6's v1 restyle shares the screen. Test: broken words 0 at SE. |
| S-144 | todo | 1 (C0a) | unit C2.3 | no | No unit names it, but C1.2 and C2.3 both change tests/colour-meaning.test.ts by the table; adding assert messages there stops the runner hanging on a failing edit. |
| S-146 | todo | 2 (C0a) | unit C5.1 | no | Plan names C5.1 as part (case meta line). Crisis chip: C2.2 and C2.5; setup icon and TOOL kicker: C8.5; item 4 (Back by deep link) needs a check. |
| S-147 | todo | 2 (C0a) | unit C4.1 | no | C4.1's procedure token must equal what the case page shows (its close test), so the dropped 'Lap' and the lower-case title are fixed there with the row's unit test. |
| S-149 | in progress | 2 (C0a) | unit C8.3 | no | Drug pages already 0 '+N' lines; C8.3 sets source lines per the display contract. The tools' lines left are S-676, closed in K2.6 and kept by C9.1. |
| S-152 | blocked | 3 (C0a) | attending | yes | Waits for an attending's ruling (GAS2-S2-14) on three emphasised v1 doses. C8.2 keeps those drugs out of answer cards; C8.3 redraws dose rows; no value changes without Phase V. |
| S-153 | in progress | 2 (C0a) | unit C8.3 | no | C8.3's DoseTable and one footer action rework the items not taken (1, 2, 6, 7, 10, 11, 13); its test puts the first dose on SE's first screen. |
| S-154 | todo | 1 (C0a) | unit C8.5 | no | C8.5 re-plans the setup page's first screen (glance strip, tool chips) under the enforced 6 controls and 60 words, so the 4 px margin is widened or recorded there. |
| S-157 | todo | 1 (C0a) | unit C3.6 | no | No unit names it. C3.6 rebuilds the sheets (items 1, 6, 9); C1.3 adds the large content viewer; C8.3 the label name; code-only items 2, 3, 7, 8 are papercuts. |
| S-161 | todo | 2 (C0a) | unit C3.6 | no | C3.6 moves the sheets to form sheets with the discard guard kept; the self-link and save-time notification cases get a test or accepted record. Needed before C11's shortcuts open /capture. |
| S-166 | todo | 2 (C0a) | unit C2.5 | no | C2.5 rebuilds the native tab bar and tests labels whole at default text on the SE. The Pro Max retake still waits for Face ID enrolment (GAS2-S3-6). |
| S-173 | in progress | 3 (C0a) | unit C4.3 | yes | Fix built and tested (0cde2b2). C4.3 replaces the first-run sheet and C3.6 makes it a guarded form sheet, so the guard is re-proved; native lock check is phone item 406. |
| S-182 | in progress | 2 (C0a) | unit C6.6 | no | Web fix landed (6b5ed3c). C6.6 redraws the weekly chart at 72 pt; the simulator shot at the largest text, light and dark, is still owed and taken there. |
| S-184 | todo | 2 (C0a) | unit C3.6 | no | C3.6 makes the log and capture sheets form sheets with detents; the row's test (mode visible at the largest text, SE and Pro) is appended. |
| S-192 | todo | 2 (C0a) | unit C9.3 | no | GAS2-S4-4 is answered by item 6 of plan section 9 (notice after the list), approved with the plan; C9.3's test puts a protocol on the first screen at largest text. |
| S-194 | blocked | 2 (C0a) | unit C9.7 | no | Blocked on the owner's answer to GAS2-S4-2 (how many digits a calculator shows); unit C9.7 builds it once answered, default no change. |
| S-197 | todo | 2 (C0a) | unit C9.2 | no | C9.2 keeps the three ids and titles (content hash), opens all three on one screen and proposes distinct titles to the owner; asked at the Build A pause. |
| S-199 | todo | 2 (C0a) | unit C9.4 | no | Unblocked by item 6 of plan section 9, approved with the plan: the title may take the cardTitle size at the largest text. C9.4's What changes forbids a mid-word break. |
| S-201 | todo | 2 (C0a) | unit C2.5 | no | C2.5 rebuilds the native tab bar; the row asks for the native bar at AX5 on the simulator before any change. The web twin's overflow is re-read in C13.1. |
| S-202 | todo | 2 (C0a) | unit C6.7 | no | C6.7's DateField replaces the typed YYYY-MM-DD fields (rotations, residency start, Change details); its test is 0 typed ISO date fields. C5.6 does the plan-screen dates first. |
| S-205 | in progress | 2 (C0a) | unit C9.1 | no | Tray lists are built (314da4d8); only a phone look tool by tool is left. C9.1 rebuilds the calculator kit and its Choice, so the look is taken on that. |
| S-233 | todo | 2 | unit C8.2 | no | C8.2's close test carries first result top ≤ 300 px; C9.1's carries Apfel on one SE screen. The row's two flow-audit flows (budgets 2 and 4) are appended. |
| S-255 | todo | 1 | unit C3.6 | no | No unit names it. C3.6 sets every modal's presentation and C2.5 rebuilds the headers, the causes of warnings 2 and 3; the simulator walk is re-run there. |
| S-362 | todo | 3 (C0a) | owner | yes | The owner sends the two drafted letters (GAS2-S4-9, D-118); answers go into ops/DECISIONS.md before the listing unit (C15.2). A refusal reopens D-12 for those pages. |
| S-367 | blocked | 3 (C0a) | attending | yes | Waits for an attending (GAS2-S5-12): the MH page's lavage step and urine output target differ between its own sources. No text changes without a cited Phase V correction. |
| S-375 | todo | 2 (C0a) | unit C13.1 | no | Umbrella row named in C13.1's close test. The soft-hyphen list from AX1 is not in any unit's What changes, so C13.1 closes it or places what is left. |
| S-383 | todo | 1 | unit C4.1 | no | C4.1 shows what Gas read before the commit, so a merged line is seen. Still open: whether 'lap chole then EGD' should give the more-than-one-case notice; decided there. |
| S-423 | todo | 2 | unit C9.1 | no | Plan names C9.1, which keeps scope before inputs until the owner answers GAS2-S9-17 (Build A pause, default unchanged); the row closes there by that answer or as accepted. |
| S-424 | in progress | 2 | unit C9.4 | no | C9.4 rebuilds the step header (number circle, full-width tick row) and line splits; what is left, words in notices, the dose card and panels, is S-729 and S-375. |
| S-425 | todo | 1 | unit C5.4 | no | Items 1, 2, 4 and 5 are small drawing and wording faults in units C5.1, C4.3 and C5.4. Item 3 (the v1 MAC tab) is split out as S-822. |
| S-426 | todo | 2 | unit K1.2 | yes | Not named by the plan. The kept shapes leave a patient surname in the text (D-07): the fix lives in K1.2's surname rules; lost operations follow in K1.5. Consider re-rating. |
| S-427 | todo | 2 | unit K1.2 | no | Not named by the plan. The older name rules in utils/deidentify.ts take the operation with the name, so the case has no title; the fix lives in K1.2's surname rules. |
| S-428 | todo | 2 | unit K1.1 | yes | Same months-written-M age rule K1.1 rewrites for S-819; still needs 'ask when M months equals the later years' and one age for 'TKA 14 M Jones 72 y'. |
| S-431 | todo | 1 | unit C9.2 | no | Plan names C9.2. Off iOS the live region still speaks the first row, not the risk; ToolPanel's result is rebuilt in C9.1, then C9.2. |
| S-432 | todo | 2 | 2.1 | no | Board heading rule (board.ts isHeading) is in no unit; K1.5 covers room removal only. Pull back if C12.1's scanner ships: it feeds the same reader. |
| S-433 | todo | 2 | unit K1.6 | yes | Same hedged, refused or removed technique word list K1.6 builds for S-461 in parseCaseText.ts; its lines join that unit's re-scored sets. |
| S-435 | todo | 1 | 2.1 | no | Note or to-do sorting, the Airway-only typed line and a rotation named 'Block' are in no unit's work; C4.1 shows the read but changes no sorting. |
| S-439 | todo | 2 | unit K2.4 | yes | Same harm as S-743: unanswered ASA and age read as given after storage recovery; fix in workspaceLog.ts. Trash placeholder rows are redrawn in C6.1. |
| S-440 | todo | 1 | unit C6.1 | no | Plan names C6.1: a student's logged case reads 'Open the case log' and a student's Log has no stray control. |
| S-443 | todo | 1 | unit C3.2 | no | The second-tap guard's hook and its slow-phone timing; C3.2 rewrites both press files. The measurement on the owner's oldest phone is a P check. |
| S-444 | todo | 2 (C0a) | phone list | no | Only real-iPhone checks remain: first flick on a crisis page, VoiceOver activation, spoken dantrolene dose, held calculator answers on lock. Re-check after C9.4 rebuilds the crisis page. |
| S-447 | todo | 1 | unit C4.3 | no | Plan names C4.3, which keeps the lock condition and changes only the words ('Gas is locked'); the row's no-prompt close test must be restated to match B-14b. |
| S-449 | todo | 1 | unit C13.1 | no | Umbrella row named in C13.1's close test: v1 pages split long words at the largest text; same owner choice as S-199 (GAS2-S4-4, default leave it). |
| S-459 | todo | 3 | unit K2.5 | yes | Plan names K2.5. Row says severity 2 to 3. Parts 3, 5 and 6 stay open: older ASA taken after restores, Emergency settled without its hint, an ASA answer lost on delete. |
| S-460 | in progress | 3 | unit K1.6 | yes | Plan names K1.6. Lower-case and joined surnames are still kept ('[NAME] kowalczyk', 'FENN-62M-TKA'); needs the narrower beside-a-name rule, or the owner accepting 1.23 lost words per 1,000. |
| S-461 | in progress | 3 | unit K1.6 | yes | Plan names K1.6. Left: failed or converted spinal and epidural lines, 'GA ? pop block', 'CABG pt anxious' and single-spaced board lines; one word list for failed or refused techniques. |
| S-464 | todo | 2 | unit C9.3 | no | Plan names C9.3, whose close test is this script exiting 0 with a protocol on the first screen at the largest text; first find whether page or check is wrong. |
| S-466 | todo | 2 | unit C10.2 | no | Plan names C10.2. Its close test needs a start-over without an account, which C10.2 leaves at the GAS2-S8-3 default (no) unless the owner answers at the pause. |
| S-468 | in progress | 2 | unit K1.6 | no | Same technique reader and test file as S-461 (K1.6). Left: 'ASA status 2', 'labs sent stat', 'CT head stat then crani'; the blind score must not fall. |
| S-482 | todo | 3 | unit K2.5 | yes | Plan names K2.5: six case-change rules need a test that fails when each is broken; today's code is right, and C5 to C7 edit these files next. |
| S-501 | in progress | 2 | unit C10.2 | no | Plan names C10.2: Erase must say the ACGME sign-in stays or clear the web data; Erase without an account waits for GAS2-S8-3 (pause list, default no). |
| S-504 | todo | 2 | unit C10.2 | no | Plan names C10.2: rotation merge, a stale 'Backup exported' line, a Siri case's date, what the file leaves out. The unencrypted copy left in cache matches C10.7's delete-at-launch rule. |
| S-505 | todo | 1 | 2.1 | no | Capture not reading spelling pairs, one pair kept per ACGME name and an attending list never reading as added are in no unit's work; never a wrong person. |
| S-506 | todo | 1 | unit C10.2 | no | C10.2 rebuilds Restore with a preview of what is held and added. Point 1 lets an already-sent case be offered again after a restore: the file's date must decide. |
| S-507 | todo | 1 | unit C5.4 | no | Plan names C5.4: keep the case current past midnight from a log sheet opened by address; tell same-named and unnamed cases apart in the sheet's title. |
| S-508 | in progress | 2 | unit K2.4 | no | Points 1, 2 and 4 appear only with a damaged record; what is left runs through S-687 into S-743 and S-744, which K2.4 closes with its fuzzer. |
| S-509 | todo | 1 | 2.1 | no | Six small 'Not my case' leftovers (seven-day limit, Undo on Log and OR, Wrap up attending) are in no unit's work; each needs a test or a stated choice. |
| S-510 | todo | 2 | unit C5.4 | no | Plan names C5.4: decide and test that a look at another case after midnight does not drop the in-room case, and that Back makes a mounted page current. |
| S-511 | todo | 1 | unit C7.1 | no | Plan names C7.1: remaining points get a test or stated choice. Points 2, 6, 7 and 8 (a second tap on ACGME's Submit making two entries) wait for D-31. |
| S-512 | todo | 2 | unit C7.2 | no | Plan names C7.2: a receipt keeps the older record's id through a purge; other points a test or stated choice. Typed-date points 9 and 10 wait for GAS2-S6-6. |
| S-519 | todo | 3 | unit K2.3 | yes | Plan names K2.3: countsTowardProgress lets an older-log copy lacking site or attending count; D-119 says it adds 0. Question GAS2-S6-7 is open; the close test follows D-119. |
| S-520 | todo | 1 | unit K2.6 | no | Count rule beside ACGME's number, the rule K2.6 works for S-791: a form left then found loses heldAt and can count twice; two assertions close it. |
| S-524 | todo | 3 | unit K2.2 | yes | Plan names K2.2 for the simulator half. By-hand picks and ticks are seen; a value the page set must bring no offer, then the same on a phone. |
| S-525 | todo | 1 | 2.1 | no | Only phones still on the old stores, after two refused writes in a row; no unit touches the old-store put-back, and Gas already stops and says so. |
| S-543 | todo | 1 | unit C6.5 | no | Plan names C6.5, whose close test holds Progress first content with 1,000 cases at or under the session 5 number; or the 15 to 20 ms cost is accepted. |
| S-549 | todo | 3 | owner | yes | Waits for GAS2-S8-1 (consent wording is the owner's, D-70; on the pause list). The card's words must be true for the plan form, pasted plan and first detail. |
| S-550 | todo | 3 | owner | yes | Waits for GAS2-S8-2: only the owner can read the Auth audit-log setting on gas-dev and gas-prod; then it is off, or the privacy policy says what stays. |
| S-551 | todo | 1 | unit C10.2 | no | Question GAS2-S8-3 is on the pause list; C10.2 builds Erase for everyone if the owner says yes and otherwise records the default (no) as the answer. |
| S-554 | todo | 1 | 2.1 | no | Needs the call shift to keep its own zone's date, a stored-format fix no unit makes; C6.4 and C6.5 only read the empty-workday line. Rare, cosmetic. |
| S-563 | todo | 1 | unit K2.5 | no | Kill-test defect only on the old stores' two deletes; K2.5 guards case-change rules and C13.3 covers new stores, neither names these steps. Lead may prefer K2.5. |
| S-564 | in progress | 2 | owner | no | What is left needs a mark in the log file, open question GAS2-S9-5; the plan's section 9 does not answer it. Errs low, no value lost. |
| S-569 | todo | 1 | unit C13.1 | no | Left: words breaking inside themselves on Log cards at the largest text, an instance of umbrella S-375. C6.1 redraws the rows; C13.1 checks and closes. |
| S-570 | in progress | 1 | unit C10.5 | no | Plan names C10.5: the attending half-sheet from the case header meets the close test; GAS2-S7-6 keeps its default at the Build A pause. |
| S-576 | todo | 1 | unit C7.1 | no | C7.1 moves ACGME's page into a pane under the root cover and re-tests backgrounding; the reading-after-cover rule and its pinned count test sit in those files. |
| S-577 | todo | 1 | unit K2.4 | no | Same damage state as S-743 and S-744 (case pages unreadable, then a restore decides which answers stand); the unsureCases fix belongs with K2.4. Errs low. |
| S-579 | todo | 1 | unit C6.5 | no | Plan names C6.5: Progress bullet rows and the per-minimum strip redraw this bar; C4.0's BulletBar must read as met without colour. |
| S-604 | todo | 1 | unit C6.3 | no | Plan names C6.3. Left: the 'may not have been answered' note must survive a site edit; C6.1's multi-case site edit crosses the same rule. |
| S-610 | todo | 1 | 2.1 | no | Fix is in the fill logic (untick a box Gas ticked); no unit changes how Gas fills ACGME's form. Row reads To check, nothing wrong sent. |
| S-611 | todo | 2 | unit C3.6 | no | Plan names C3.6: the drawn sheets become native form sheets; its close test checks the primary with the keyboard up. Left: three simulator looks. |
| S-613 | todo | 3 | unit K1.2 | yes | Plan names K1.2. Four name misreads beside a number, two keep another person's name (D-07); closed before Build A with eval:deid at 252 of 252. |
| S-615 | todo | 1 | unit C7.2 | no | Plan names C7.2 (backlog in sets, older-case hold with S-512): name the second look-alike and bring 150 in with a few taps. |
| S-617 | todo | 1 | unit C3.6 | no | Plan names C3.6 (sheets rebuilt as native form sheets with keyboard handling). The row's close test is a finger drag on a phone: phone list at Build A. |
| S-639 | in progress | 2 | unit K1.2 | no | Left: eight real hospital names (Cook County, WakeMed Cary) refused as people in Site. The fix is in the surname rule K1.2 rewrites; re-score there. |
| S-643 | todo | 1 | 2.1 | no | Three unrelated small ends (refused-tick sentence off screen, a kept note lost after two failed reads, a note wrongly counted as used); no unit's changes cover them. |
| S-645 | in progress | 2 | unit C7.1 | no | Plan names C7.1, but that session is mock only: what is left is listing the real form's required marks at the supervised filing (D-31), then a mock. |
| S-646 | in progress | 1 | unit C7.1 | no | Plan names C7.1. Left (4), (5), (6): the match card's stale 'page had X', the never-arrived mark, a field name breaking at the largest text. |
| S-654 | in progress | 3 | unit K1.1 | yes | The row's closing read: a mother's note still gives the newborn's 3.1 kg (severity 3 in the row's own words); the whose-weight rule K1.1 rewrites. |
| S-657 | todo | 3 | unit K2.1 | yes | Plan names K2.1. A switched-off Attending reads as a match and the case files without it. The row asks to confirm on the live form (D-31). |
| S-658 | in progress | 2 | unit C7.1 | no | Plan names C7.1, but only (4) and (8) are left and the row says both need the real form, seen first at the supervised filing (D-31). |
| S-665 | in progress | 1 | 2.1 | no | Only speed is left (mask 0.80 to 1.12-1.20 ms a line); no unit measures reader speed and the cost is not felt. Same work as S-710, S-786. |
| S-666 | todo | 2 | unit K2.5 | no | Pressed marks when a backup adds rows or holds a Trash case are the rules S-482 guards in K2.5; part (3) waits for ACGME's real words (D-31). |
| S-676 | todo | 4 | unit K2.6 | yes | Plan names K2.6: drop '+N' from tool source lines by the smallest fix on ToolPanel while notes saved with the old line stay known; C9.1 cites it. |
| S-687 | in progress | 2 | owner | no | Left: a case with no page and two differing copies stays in log and Trash (carried by S-749); which copy wins is GAS2-S9-12, unanswered. |
| S-695 | in progress | 2 | owner | no | Left: the ASA class in a pasted board's case name, question GAS2-S9-13, not answered by the plan. Age done (S-808); board block lines sit with S-461. |
| S-696 | todo | 1 | unit K1.1 | no | Two lines where a number beside a non-patient word is read as the weight; K1.1 rewrites that rule (S-816) and re-scores every line set. |
| S-699 | todo | 2 | resident | no | From the code only; its close test starts at the supervised live filing (D-31): note whether ACGME hides a required list, then mock it. |
| S-709 | in progress | 2 | unit K1.5 | no | Ordinary capitalised last words still taken as surnames before the age. The rule is K1.2's; K1.5 (lost words) re-scores last. The 197-word list must be rebuilt. |
| S-710 | in progress | 1 | 2.1 | no | Reader speed only (mask 1.12-1.20 against 0.82 ms a line); the rest is carried by S-786. No unit measures it; C13.4 times other paths. |
| S-711 | todo | 1 | unit K1.5 | no | Real 'Main OR <place>' sites and two attendings refused as people, while 'OR 3 Pemberley' is kept: the room and attending rules K1.4 and K1.5 rewrite. |
| S-714 | todo | 1 | unit C6.1 | no | Plan names C6.1: the logbook's case search takes the extra date and class forms. The Tools 'weight' ordering belongs to the search of C4.4 or C9.2. |
| S-715 | todo | 1 | unit C10.1 | no | Plan names C10.1: the Settings home gains the way back for a misspelling put away with 'No, keep it as typed'. |
| S-724 | todo | 1 | unit C2.5 | no | Plan names C2.5: native bars rebuilt; its close test has tab labels whole on the SE. Seen only after the developer seed page. |
| S-726 | todo | 2 | unit C6.1 | no | Plan names C6.1: the Log list is rebuilt on VirtualList; the row whose Delete was refused must stay within 2 px on a simulator. |
| S-732 | in progress | 2 | unit C9.3 | no | Plan names C9.3; item 6 of section 9 answers GAS2-S4-4 (notice after the list), so a protocol reaches the first screen and the check exits 0. |
| S-736 | todo | 2 | unit C5.4 | no | The next-step picker skips nothing for conditions worded without 'if'; C5.4 pins its result as the Resume at line, so it is fixed there. |
| S-742 | todo | 4 | unit K2.6 | yes | Tapped option must sit whole above the tray at 320x568 and largest text. Plan names K2.6, the smallest fix on today's ToolPanel; C9.1 then cites it. |
| S-743 | todo | 3 | unit K2.4 | yes | Questions nobody answered must stay asked and count 0, during and after an unreadable record. Plan names K2.4. |
| S-744 | todo | 3 | unit K2.4 | yes | Row says 2 to 3; taken as 3 because a wrong ASA class counts. Needs a guard that keeps the S-356 test. Plan names K2.4. |
| S-745 | todo | 2 | 2.1 | no | Case-list reader takes a room or city as the site when the hospital column goes unread. No K1 unit's rule covers column headers; K1.5 is nearest (rooms). |
| S-746 | todo | 2 | owner | no | Waits on GAS2-S9-5 (a stored mark), which the plan's section 9 does not answer. 2 of 40,000 orders; no unit touches it, so 2.1 if unanswered. |
| S-747 | todo | 2 | unit K2.4 | no | Same fault as S-744 on a filed case: a restore during the damage replaces the sent copy. K2.4's guard decides which copy stands; very rare. |
| S-748 | todo | 1 | 2.1 | no | Log case offers a second copy until relaunch; very rare. K2.3 changes how older-log copies count, not this stale offer, and no screen unit covers it. |
| S-749 | todo | 1 | 2.1 | no | Needs a pick-one step for two differing copies and a history line; S-687 names GAS2-S9-12 for which copy wins. No unit builds it. |
| S-751 | todo | 3 | unit K1.1 | yes | Decimal ages ('2.5 yo') must read 3 months to <3 years or be asked. Plan names K1.1. |
| S-752 | todo | 3 | unit K1.1 | yes | A relative's age at an illness must not become the patient's: 540 months or none. Plan names K1.1. |
| S-753 | todo | 3 | unit K1.1 | yes | The board must give <3 months or ask for a premature baby now 5 weeks old, as the note and typed line do. Plan names K1.1. |
| S-754 | todo | 2 | unit K1.1 | no | A child's own weight is withheld; same birth and parent heuristics as S-816 in K1.1, so decided there. 2.1 if K1.1 keeps to its named rows. |
| S-755 | todo | 2 | unit K1.1 | no | A relative who is the patient loses age and weight; the other side of S-816's relative rule, so decided in K1.1. 2.1 if K1.1 keeps to named rows. |
| S-756 | todo | 2 | unit K1.1 | no | 'm/o' is missing from the age tokens. K1.1 reworks month tokens for S-819 ('11m'), so the fix lives in that rule; only the band is asked today. |
| S-757 | todo | 2 | unit K1.1 | no | Same lines as S-752 ('father CAD 50 yo'): once a relative's illness age is no person, the note is one patient and the weight stays. Worked in K1.1. |
| S-758 | todo | 2 | unit K1.1 | no | A baby's own age is asked when a parent's weight shares the line; same line shape as S-753 and S-820, so the fix lives in K1.1's rule. |
| S-759 | todo | 2 | unit C4.1 | no | The title builder keeps the ASA class, a weight or another person's words; C4.1 draws the title as a token before the commit, so it is fixed there. |
| S-760 | in progress | 4 | unit K1.6 | yes | Seven of nine parts done. Left: (6) an edited plan line keeps the old weight, (8) older Gas and back, carried by S-812, which names GAS2-S9-18. Plan names K1.6. |
| S-762 | todo | 3 | unit K2.1 | yes | An unnamed field on ACGME's form must read To check and keep Submit shut, on the mock. Plan names K2.1; the real form is not known. |
| S-763 | todo | 2 | unit C5.2 | no | A question under Suggested on a submitted case must not be offered, or must keep the answer. Plan names C5.2, which reworks the suggestions area. |
| S-764 | todo | 2 | 2.1 | no | Only held receipts made before S-495 lack the record; a re-read of the list should restore it. No unit covers it; K2.5 is the nearest rule. |
| S-765 | todo | 1 | unit C7.1 | no | One sentence for a held case whose entry was deleted. C7.1 rebuilds the filing state card that should carry it; 2.1 if the sentence lives elsewhere. |
| S-766 | todo | 1 | unit C10.7 | no | The CSV needs the older app's day, type, category and procedures. Plan names C10.7: 'the CSV gains the older app's columns'. |
| S-767 | todo | 1 | unit C6.1 | no | The To finish row should offer the case page's site or attending first among its chips. Plan names C6.1, which rebuilds the Log rows and queue. |
| S-769 | todo | 3 | unit K1.2 | yes | Surnames with an initial or before the operation must leave the store and clipboard in each plan-form section. Plan names K1.2. |
| S-770 | todo | 3 | unit K1.5 | yes | Lower-case and colon room forms must go while 'or 7 mg' and 'icu 2 days' stay. Plan names K1.5. |
| S-771 | todo | 4 | unit K1.2 | yes | A surname after the ASA class or weight, with no age on the line, is kept (D-07). Plan names K1.2; C4.1 waits until it closes. |
| S-775 | todo | 4 | unit K1.5 | yes | Five plan-check faults: two drug or equipment pairs cut, 'Cushing, Rod' kept, a dose range losing its end, old ticked words kept. Plan names K1.5. |
| S-776 | todo | 3 | unit K1.4 | yes | Services and roles outside the lists must give no attending or ask, while 'attending: Lee (OB)' still gives him. Plan names K1.4. |
| S-777 | todo | 3 | unit K1.3 | yes | A patient's saved surname must leave the label and both notes and not become the attending. Plan names K1.3; the attending half is K1.4's rule. |
| S-778 | todo | 3 | unit K1.3 | yes | A patient named in a sentence must leave label, note, Siri and own note; 'Foley is 16 F' stays. Plan names K1.3. |
| S-779 | todo | 3 | unit K1.2 | yes | A surname with an initial and no comma in a board cell must go; 'shoulder l' stays. Plan names K1.2. |
| S-780 | todo | 3 | unit K1.2 | yes | Lower-case or unlisted names without an age, or after an operation, must leave label and notes; clinical words stay. Plan names K1.2. |
| S-781 | todo | 3 | unit K1.4 | yes | A relative who is a doctor, or 'patient of Dr.', must give no attending or ask. Plan names K1.4. |
| S-782 | todo | 3 | unit K1.5 | yes | Drug names and capitalised equipment after 'with' must stay while 'with Henrik' goes. Plan names K1.5. |
| S-783 | todo | 2 | unit K1.3 | yes | A name left on joined texts is a names-rule gap; K1.2 and K1.3 rewrite those rules and re-score every earlier line set. Left: 20 of 6,000 to 0. |
| S-784 | todo | 2 | unit K1.5 | no | Words lost in the own note and Siri: K1.5 holds the lost-words rule, K1.4 the 'Dr.' and 'Cards:' cases. Left: every word kept in sheet and own note. |
| S-785 | todo | 1 | unit K1.5 | no | Two lost-word faults: the board heading 'Patient' masked and 'ex' of 'ex lap' dropped after a doctor's name. Same rules as K1.5 and K1.4; 2.1 if K1 runs short. |
| S-786 | todo | 1 | 2.1 | no | Speed only (mask 1.2 to 0.82 ms a line, answers byte-equal). No K1 rule and no C13.4 probe covers it; no user effect. Closes S-710 with it. |
| S-791 | in progress | 4 | unit K2.6 | yes | Plan names K2.6. Left: two sound records of one label, and a damaged record of another year under this week's count. |
| S-794 | todo | 2 | unit C13.1 | no | Umbrella row in C13.1's close test; C9.6 restyles the v1 airway screen with strings unchanged. Left: no overlap, sideways scroll or text past its card at 320 and 375. |
| S-795 | todo | 3 | unit C8.5 | yes | C8.5's close test is this row's: no sideways scroll at the largest text on the 457 set-up pages. If C8 is cut, C13 round 1 fixes it. |
| S-796 | todo | 3 | unit C8.3 | yes | C8.3's DoseTable sets each amount with its unit on its own line; C1.3 adds the unit role and unit-wrap gate script. If C8 is cut, C13 round 1. |
| S-797 | todo | 2 | unit K2.4 | no | Store correctness: backup.ts and useUnread must read store.sound, not error alone. Until then a backup made after a refused restore leaves a sound list out. |
| S-798 | todo | 3 | unit C9.4 | yes | C9.4 rebuilds the protocol page from a hand-checked line table with 'no line starts with a unit at any size'. If C9 is cut, C13 round 1. |
| S-799 | todo | 1 | unit C9.4 | no | Plan names C9.4, which rebuilds the crisis footer. Left: one line of a step in view and Copy summary tappable at 320 x 568, largest text. |
| S-800 | todo | 1 | unit C9.4 | no | Plan names C9.4 (S-798 to S-800). Left: dynamic-type-check reports only words wider than the column on crisis pages at the largest text. |
| S-801 | todo | 1 | unit C3.6 | no | Plan names C3.6: Start a case becomes a native form sheet with detents. Left: the first answer whole on screen and both reachable at x3.571. |
| S-802 | todo | 1 | 2.1 | no | Web only: expo-clipboard answers true when the browser refuses the copy. The iPhone app is not affected and no unit touches the web copy path. |
| S-809 | todo | 2 | unit K1.1 | yes | Whose weight on a birth: the same rule K1.1 changes for S-816 and S-820. Left: 'mom, 66 kg, at bedside' gives no weight; 'mom 82 kg, G2P1' still 82. |
| S-810 | todo | 2 | unit K1.6 | no | A stored-read guard (band against the age in planRead), beside S-760's stored-page parts in K1.6. Only pages made on a dev branch are hit; 2.1 is safe. |
| S-811 | todo | 2 | unit K1.6 | no | Joining two copies of a case is K1.6's subject (numbers once a case is added to); K1.1 owns the weight reading. Left: 17 and 84 kg. |
| S-812 | todo | 1 | unit K1.6 | no | S-760's evidence names this as its remainder (parts 6 and 8); K1.6 closes S-760. Needs the owner's answer to GAS2-S9-18, or a default tested both ways. |
| S-813 | todo | 1 | unit C4.1 | no | The case name can hold the numbers of its line; C4.1 draws the name as a token before the commit, so it is fixed there. |
| S-814 | todo | 1 | unit K1.R | no | Test timing, no user effect. K1 gates run this reader test under parallel load, so a false red is likely; measure CPU time by the table procedure. Else 2.1. |
| S-815 | todo | 1 | unit K1.6 | no | A later checklist line with a newer age is taken as somebody else's: the whose-numbers rule K1.1 and K1.6 rework. Blank, never wrong; 2.1 if K1 runs short. |
| S-816 | todo | 3 | unit K1.1 | yes | Plan names K1.1: staff, a nurse, a mother or a resident's weight is taken as the patient's on the seven listed inputs. Left: none gives a weight. |
| S-817 | todo | 4 | unit K1.1 | yes | Plan names K1.1. The fix is in utils/deidentify.ts, so gen:case-build and eval:deid rerun and the edge-function redeploy is the owner's. Left: 70 and 6 years read. |
| S-819 | todo | 4 | unit K1.1 | yes | Plan names K1.1: a duration, months written 'm' or a column number is read as the age. Left: 64 years, 8 years, 11 months, 66 years, or blank. |
| S-820 | todo | 4 | unit K1.1 | yes | Plan names K1.1: a relative's weight on its own pasted line becomes the patient's (89, 80, 21, 65 kg). Left: none of the four gives a weight. |
| B-09 | in progress | 2 (C0a) | unit C13.1 | no | Absorbed by umbrella S-013, which C13.1 closes or places and C7.3 does part of. Left: real Dynamic Type on the redesigned screens, then the phone half. |
| B-11 | in progress | 2 (C0a) | unit C13.1 | no | Measured: 0 targets under 44 px (11 Dec), 74 primaries reviewed with 0 failures (U5.2). C2.2 resizes controls and later units move primaries, so the reach script reruns in proof. |
| B-14b | todo | 3 (C0a) | phone list | yes | Fix 1f743ec is on main and the simulator probe showed no loop. Left: phone-pack item 287 on a current TestFlight build; Build 0 allows it. |
| B-15 | in progress | 2 (C0a) | unit C2.4 | no | Plan names C2.4 as part only. The row stays open for the native sheet and keypad check with Y-11b, which C3.6 closes; VoiceOver then goes to the phone list. |
| B-23 | in progress | 3 (C0a) | owner | yes | Page written. Left for the owner at submission: the support page live at its GitHub Pages URL and that URL entered as Support URL in App Store Connect. |
| C-06a | in progress | 2 (C0a) | phone list | no | Built and tested: the Keychain store is queued per key and the lock stays. Left: phone check on a TestFlight build (sign in, background over 1 hour, reopen). |
| C-06a | todo | 3 (C0a) | phone list | yes | Sender and code templates are set on gas-dev (C-32). Left: the owner signs in on a TestFlight build with the EAS variables and the code email arrives. |
| C-32 | in progress | 3 (C0a) | phone list | yes | Gmail sender saved by the owner; code templates written and read back on gas-dev (18 Dec). Left: the owner receives a code on the phone (C-06a). |
| C-08 | in progress | 3 (C0a) | phone list | yes | Built, tested against fakes; C-19's note says delete-account v1 is on gas-dev. Left: TestFlight check with a synthetic account; gas-prod deploy is the owner's. App Store 5.1.1(v). |
| C-19 | in progress | 3 (C0a) | unit C15.2 | yes | Plan names C15.2; C10.3 adds in-app rows. Conflict: C11's first commit edits docs/privacy-policy.html, which the row keeps v1 until release. Publishing waits for gas-prod and GAS2-C19-1. |
| C-20 | in progress | 3 (C0a) | unit C13.5 | yes | Left: privacy policy (C-19), retention (C-24) and a scan of the EAS-built .ipa. C13.5's second security and privacy pass is where the checklist finishes. |
| C-21 | in progress | 3 (C0a) | owner | yes | Open: backups or point-in-time recovery on gas-prod, set in the owner's dashboard; sessions never touch gas-prod. Run 139 also noted GAS2-PROD-1 (store build on gas-dev): confirm it is settled. |
| C-22 | todo | 2 (C0a) | owner | yes | Built and unit-tested; it closes only with the live check C-22c, which needs GAS2-34's email-code switch and a live call no session may make. |
| C-22c | todo | 2 (C0a) | owner | yes | Needs GAS2-34's email-code switch (an Auth change only the owner makes), then a signed-in synthetic account building a case on gas-dev from a device or dev build. |
| C-24 | in progress | 3 (C0a) | owner | yes | Done when Anthropic's written zero-data-retention confirmation for gas-prod is filed with D-67; confirmed by phone only. D-56: the owner waits for it before release. |
| C-28 | in progress | 3 (C0a) | unit C15.2 | yes | Left: the privacy policy is still v1 text, waiting on C-19, which C15.2 closes (C10.3 does part). An App Store privacy disclosure, so it cannot ship open. |
| D-02a | todo | 3 (C0a) | owner | yes | Gas counts a combined spinal-epidural toward both minimums; ACGME publishes no rule, so the owner or program coordinator must confirm (GAS2-ACGME-1). A wrong rule overstates Progress. |
| D-22b | todo | 3 (C0a) | resident | yes | A real sign-in on a phone must show the start page and any single sign-on host, seen at the supervised live filing. Row names owner checks 176 and 178. |
| D-31 | in progress | 3 (C0a) | resident | yes | The supervised live filing by a consenting resident, moved by item 14 of §9 to after C7 on Build A; no session may load the live site. |
| E-06q | blocked | 2 (C0a) | owner | no | Blocked on GAS2-31: default (a) fill nothing stands until the owner picks (c); §9 does not answer it and no unit shows conditional mentions on the case. |
| E-08 | blocked | 2 (C0a) | owner | no | Blocked on GAS2-14: the owner must name a clinician reviewer before the golden set can be approved; no session may fill in a reviewer name. |
| E-23a | todo | 3 (C0a) | owner | yes | Needs the owner to confirm the deployed case builder and authorise a live evaluation; sessions make no live model call. Published scores must match the deployed build before release. |
| E-31 | in progress | 1 (C0a) | owner | no | The cheapest tier already beats the on-device rules; left are the GAS2-07 thresholds (undecided) and the two larger tiers' runs, which are live calls needing the owner's word. |
| F-09a | blocked | 2 (C0a) | owner | no | Built, measured below the bar, left out. GAS2-S7-6 is open; §9's pause list cites that id as 'the attending row's place', which differs from this row's question: check the id. |
| M-09 | in progress | 2 (C0a) | owner | yes | Waits for the owner to make a TestFlight build from main (Build 0 after C0a) and run the phone pack; C14.2 rebuilds the pack for Build C. |
| M-12 | in progress | 2 (C0a) | unit C8.5 | no | Plan names C8.5 (glance strip). Still on the row: time and blood loss need a new blind set; curated key points are sourced clinical writing no UI unit can write. |
| M-18 | in progress | 2 (C0a) | attending | no | 90 of 95 differences have an adopted view; the last five (hip fracture mortality, TURP blood loss, aortic stenosis grading and beta-blockers, N2O for craniotomy) are left for an attending. |
| V-D52 | todo | 3 (C0a) | attending | yes | Umbrella: it closes when its open children do (f1, i, m, x, y, z here). No craft unit sources content; the last rulings wait for the final attending review (D-93). |
| V-D52f | in progress | 2 (C0a) | attending | no | Parent of V-D52f1, its only open child (f2 to f9 are done); it closes with f1 and takes f1's place. |
| V-D52f1 | in progress | 2 (C0a) | attending | no | Left: unsourced v1 statements shown as not verified (onset and duration figures, alfentanil pediatric dose, PCA settings). No unit sources content; C8.3's TimeBar may draw unverified onset and duration figures. |
| V-D52x | blocked | 3 (C0a) | attending | yes | A pre-arrest epinephrine dose would change a crisis step; D-93 puts it on the final attending review (item 389), not an owner question. No craft unit adds a clinical number. |
| V-D52y | blocked | 4 (C0a) | attending | yes | The v1 card gives calcium 1 g for cardiac arrest against the FDA label and AHA 2025; changing an arrest dose waits for the final attending review (D-93, item 388). |
| V-D52z | in progress | 2 (C0a) | owner | no | Left: owner's call whether the v1 references card keeps Peds dose behind its expand tap (D-12; C9.6 restyles by style only), then an attending reads albuterol and ipratropium lines (GAS2-S9-1). |
| V-D52i | blocked | 2 (C0a) | owner | no | The default is built (a caudal logs as Epidural, marked Suggested). Left is the program's own practice, which only the owner or the program coordinator can give (GAS2-ACGME-1). |
| V-D52m | blocked | 3 (C0a) | attending | yes | No guideline dose found; the Gaba 3e fallback needs a research-environment search first and would change three crisis-card values. No craft unit does either; the ruling goes to the attending. |
| W-08 | in progress | 2 (C0a) | unit C12.2 | no | Plan names C12.2: on-device dictation behind ON_DEVICE_DICTATION with a mic in Capture's reserved slot. Its last check is the owner reading ten held-out notes aloud at the Build B sitting. |
| W-11 | in progress | 2 (C0a) | resident | no | Code side built. Left: Password AutoFill in the ACGME web view and cookie life after a force-quit, seen on a phone with a real sign-in (TESTFLIGHT-REVIEW 188). |
| W-14 | in progress | 2 (C0a) | 2.1 | no | Left is only 'bullets of two lines or less', now Y-05b's sourced rewording (D-91). No craft unit rewrites clinical wording, so it leaves with Y-05b. |
| Y-02a | in progress | 2 (C0a) | unit C13.1 | no | Web half measured 22 Dec; words still break mid-word down pages, and the redesign changes every screen. C13.1 re-runs real Dynamic Type; the phone half goes on the phone pack. |
| Y-05b | in progress | 2 (C0a) | 2.1 | no | About 1,830 long checklist items still need sourced rewording, one setup per commit with the textbook open (D-91). No craft unit changes checklist wording; batch 1 (lap chole) is done. |
| Y-11 | in progress | 2 (C0a) | unit C2.5 | no | Plan names C2.5 for the bars (part). The umbrella also holds swipe and menus (C3.5) and sheets (C3.6); the phone look at the Build A pause decides it. |
| Y-11a | todo | 2 (C0a) | unit C2.5 | no | Plan names C2.5. Native tabs are live behind NATIVE_SHELL; C2.5 adds the bottom inset, filled selected icons and no bar background. The phone look decides Y-11a. |
| Y-11b | in progress | 2 (C0a) | unit C3.6 | no | Plan names C3.6: log sheet, quick log and case editor become form sheets with detents. VoiceOver, swipe feel and Face ID with Capture open stay on the phone list. |
| Y-14 | todo | 2 (C0a) | owner | no | Only the owner can invite three to five residents to a TestFlight build and run the sessions; the plan invites residents at Build C. Findings become rows. |
| Y-21 | todo | 1 (C0a) | owner | no | Measured only in the Y-14 sessions with residents, and the owner decides the tour's length from the numbers. C4.3 rebuilds the first minute it measures. |
| Z-02d | in progress | 2 (C0a) | unit C13.1 | no | Met on the web export on 22 Dec; C4 to C8 redesign all five screens, and C13.1's close test is this row's. The phone half goes on the phone pack. |
| P-01 | blocked | 1 (C0a) | owner | no | Blocked on owner step HQ-11: adding the marketplace and directory plugins on his claude.ai account. Tooling only; nothing a resident sees. |
| P-02 | in progress | 1 (C0a) | 2.1 | no | Rescoped: no separate plan session. Its child rows carry the work (P-04 in C13.4, P-06 in C11.1, P-07 in C13.5); nothing of its own is left. |
| P-04 | in progress | 2 (C0a) | unit C13.4 | no | Baseline and Release-build numbers recorded; the Callstack checklist is still to run. C13.4 re-measures cold start and lists on a Release build, where the checklist fits. |
| P-06 | in progress | 2 (C0a) | unit C11.1 | no | Plan map: C11.1 closes it. The memo is done and the owner's native-modules answer gives the word to build; K-03's Live Activity half is C11.2. |
| P-07 | in progress | 3 (C0a) | unit C13.5 | yes | Manual pass done 7 Dec, no critical; the plugin pass never ran. C13.5's second security and privacy pass over the whole diff finishes it; C12.4 covers new surfaces. |
| P-09d | todo | 3 (C0a) | owner | yes | Needs a live model call with the owner's eval token after the owner deploys the prompt (GAS2-C23-1); no session makes live model calls. AGENTS §6: measured accuracy before release. |
| R-2027-01 | todo | 1 (C0a) | 2.1 | no | Standing monthly research and feedback loop (D-19), tagged process and not part of the finish line; no craft unit runs it. It continues outside the 2.0 line. |
| R-2027-02 | todo | 1 (C0a) | 2.1 | no | Standing monthly research and feedback loop (D-19), tagged process and not part of the finish line; no craft unit runs it. It continues outside the 2.0 line. |
| K-20 | todo | 1 (C0a) | unit C10.5 | no | Plan map: C10.5 closes it (F16). "Hand off" on In room opens a one-screen outline from the case, nothing stored or sent, de-identified output tested. |
| K-23 | todo | 1 (C0a) | 2.1 | no | The model half of the wrap-up (one case-builder call per day) is in no unit and not on the short list; the rules half K-23a ships in C3.6. |
| K-23a | in progress | 2 (C0a) | unit C3.6 | no | Plan map: C3.6 closes it. Left is seeing the wrap-up on the simulator or in a browser journey; C3.6's simulator sheet check does that, C6.6 repeats its journey. |
| K-29 | in progress | 1 (C0a) | unit C10.6 | no | Plan map: C10.6 closes it (F17): a month card and one counts-only share image, rare categories folded into Other, previewed before sharing; no streak. Spike S10 decides the image route. |
| K-31 | blocked | 2 (C0a) | owner | no | Blocked on GAS2-K31-1: the owner must approve adding qgenda.com, amion.com, support.google.com and support.microsoft.com to the research environment. No craft unit reads vendor pages or answers it. |
| K-38 | in progress | 1 (C0a) | unit C10.4 | no | Plan map: C10.4 closes it, C15.3 if the art is late. C10.4 starts only when the owner's generated candidates and pick exist (D-64); that part is the owner's. |
| K-39 | todo | 1 (C0a) | unit C10.4 | no | Plan map: C10.4 closes it: the owner's art redrawn as 2 to 4 flat vector layers in Icon Composer, licence recorded; default, dark, clear and tinted checked in its preview. |
| K-40 | todo | 1 (C0a) | unit C10.4 | no | Plan map: C10.4 closes it; the app.json icon line lands in C11.0 and reaches a phone in Build B. C15.3 if the art is late. Bundle ID unchanged. |
| L-01 | todo | 2 (C0a) | unit C7.3 | yes | Rescoped to a 6-flow Maestro smoke. C7.3 is the first unit that runs Maestro flows on the simulator, which settles the framework and first flow; C13.2 extends them. |
| L-02 | todo | 2 (C0a) | unit C13.2 | yes | Rescoped to a 6-flow Maestro smoke. C13.2 runs the full set (plus menu, widget link, quick action, scanner) with command and output committed; C7.3 runs the first flows. |
| L-03 | todo | 2 (C0a) | unit C13.1 | yes | Largest Dynamic Type, contrast and modes are audited in C13.1 on simulators after the redesign. VoiceOver on a device cannot be done by a session: phone pack (C14.2). |
| L-04 | in progress | 2 (C0a) | phone list | no | Web and simulator numbers are recorded; the row's remainder is the same on the owner's iPhone. Best taken with C13.4's launch readout on Build C, after the redesign. |
| L-05 | todo | 3 (C0a) | phone list | yes | Nothing to build: a signed TestFlight build run in airplane mode on a real iPhone. C0a step 3's offline crisis script is the simulator half; expo-updates makes the check matter. |
| L-06 | in progress | 3 (C0a) | phone list | yes | Simulator kill and v1.0.0 upgrade tests show 0 duplicates; the row's remainder is a real phone. Run it after C13.3 repeats U5.4 over the craft program's new stores. |
| L-07a | in progress | 2 (C0a) | phone list | no | Trim is in the code and tested by prebuild. Left: a TestFlight build on a phone showing reminders still fire and no Local Network prompt appears (TESTFLIGHT-REVIEW 382). |
| L-07b | in progress | 1 (C0a) | phone list | no | The lockfile fix is committed (4a56af6) and gated. Left: a TestFlight build carrying the native patch bumps, installed and launched: Build 0 from main after C0a. |
| L-08 | blocked | 2 (C0a) | owner | no | D-25: only the owner records reviewer names, before launch; agents never fill one in. Blocked until the launch checklist; D-12 says it is not a display gate. |
| L-11 | in progress | 2 (C0a) | unit C15.2 | yes | Plan map: C15.2 closes it (program U9.2). Dry run done 16 Dec; repeat on submission day, now also for camera, microphone, widgets, shortcuts and over-the-air updates. |
| L-12 | todo | 2 (C0a) | unit C15.4 | no | Plan map: C15.4 closes it (program U9.4). EAS is done; it needs Build C and the owner's invitations to residents and faculty after the second sitting. |
| L-13 | blocked | 3 (C0a) | unit C15.2 | yes | Plan map: C15.2 closes it. The live label says Data Not Collected while 2.0 sends email, user ID and AI usage; C15.2 updates the draft, the owner enters it (GAS2-37). |
| L-14 | in progress | 2 (C0a) | owner | yes | Support and privacy pages answer 200 and match docs/. Left: which Support URL the App Store record shows; only the owner can confirm or set it in App Store Connect. |
| L-15 | todo | 3 (C0a) | owner | yes | No session makes a live model call; measuring on the release model needs the owner's eval token and deployed function. AGENTS §6 requires measured accuracy before release. |
| L-17a | in progress | 3 (C0a) | unit C15.2 | yes | Plan map: C15.2 closes it; screenshots in C15.1. The live listing misnames the app and overstates counts. Entered by the owner at submission; GAS2-L17-1 is still open. |
| L-23 | in progress | 2 (C0a) | unit C10.3 | yes | Plan map: C10.3 closes it (privacy rows, policy link). Storage is already out of backups by default. Left: C-19 publishing the policy and one real iPhone backup and restore (owner). |
| L-24 | in progress | 1 (C0a) | 2.1 | no | App side done. The native delete-on-write belongs to the free-text Siri intent, left out of 2.0 (D-39); C11.3's shortcuts keep an intent name and id only, no spoken text. |
| L-25 | in progress | 2 (C0a) | owner | yes | Split row. L-25a (daily ceiling) is done; what is left is L-25b: the owner chooses and sets the Supabase Auth sign-up and email limits on gas-dev and gas-prod. |
| L-25b | in progress | 2 (C0a) | owner | yes | The owner chooses and sets the Auth limits on both projects. gas-dev's email limit is 2 (built-in sender) and rises only with custom SMTP (GAS2-SMTP-1); gas-prod was not read. |
| L-27 | in progress | 3 (C0a) | owner | yes | gas-prod has no migrations, case-build, delete-account or Anthropic key yet (GAS2-PROD-2); a production build would fail sign-in and suggestions. Only the owner touches gas-prod. |
| S-821 | todo | 4 (C0a) | unit K1.R | yes | Found in C0a in the installed update module. Fixed in K1 round 1, before a tester build goes to anyone but the owner. |
| S-822 | todo | 3 (C0a) | unit K2.R | yes | Split from S-425 item 3. A content correction on a v1.0.0 screen: source first, then a Corrections row. |
| S-823 | todo | 3 (C0a) | unit C3.1 | yes | From the C0a step 3 review. Decided with the owner at the Build A pause and built in C3.1, the first unit that may import the update module. |
| S-824 | todo | 2 (C0a) | unit C3.1 | no | From the C0a step 3 review. C3.1 already adds the update id and engine name to About this build. |
| S-825 | todo | 3 (C0a) | owner | no | GAS2-C0A-1: eas logout after each build or publish, a deny rule for eas update, or leave it to the rule (default). |
| L-34 | todo | 3 (C0a) | unit C15.4 | yes | C15.4 writes the check (TESTFLIGHT-REVIEW item 463) into the release steps; the owner runs it on the submitted build. |
| S-826 | todo | 2 (C0a) | unit K1.R | no | Seen in C0a: red on main since before this session; the cause is a time-zone assumption in two tests plus one timing test. The Mac gate has been the only gate. |
| K-01 | todo | 2 (C0a) | unit C11.1 | no | Retagged into 2.0 (D-144): the short list's F19; the plan names it. |
| K-03 | todo | 2 (C0a) | unit C11.2 | no | Retagged into 2.0 (D-144): the short list's F19; the plan names it. |
| W-08a | todo | 2 (C0a) | unit C12.2 | no | Retagged into 2.0 (D-144): the short list's F21; the plan names it. |
| F-11 | todo | 2 (C0a) | unit C12.2 | no | Retagged into 2.0 (D-144) as the plan names it; the row is about the private attending card, so part may stay after C12.2. |
| K-28 | todo | 2 (C0a) | unit C12.1 | no | Retagged into 2.0 (D-144): C12.1 builds exactly this (F21); found by the C0a triage, not named in the plan. |
| Y-11e | todo | 1 (C0a) | unit C3.7 | no | Retagged into 2.0 (D-144): C3.7 builds the glass under the toast and the receipt with opaque twins; found by the C0a triage. |
