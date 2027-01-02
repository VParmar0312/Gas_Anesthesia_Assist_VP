# Feedback log

What the owner and others said, and what became of it. Open questions are in [FOR-REVIEW.md](FOR-REVIEW.md); the
full decisions are in `ops/DECISIONS.md`, the rows in `ops/LEDGER.md`.

**Rules for sessions.** An answered question moves here the same session, in the owner's words, with the decision or
row it became. State: built, planned (with the session), open. Feedback that leads to work becomes a ledger row
(D-19); a clinical point becomes a row in `ops/CORRECTIONS.md` or an item in `ops/CLINICAL-REVIEW.md`, never a
silent change. No patient information. People other than the owner are named by role. "Row D-31" (a ledger row) and
"decision D-31" are different things: 42 ids exist as both. In this file a D number is a decision unless it says
row.

## 1. What was said and what it became

### 1 January 2027, recovery

The coding service stopped. Resume K1 on the lead branch, preserve the Mac drafts and prepare Build A after verification. The owner approved the schedule corrections in D-164.

| Item on the 31 December page | What the owner said | What became of it |
|---|---|---|
| 1 | “iPhone 17 Pro on iOS 27.4” | Recorded for Build A (D-165). The phone checks still wait for the build. |
| 4 | “Sign out after each build or update” | Adopted in the TestFlight guide (D-165, S-825). |
| 5 | “Yes, both are disconnected” | Rork no longer has GitHub or Apple access, by owner report (D-165). |
| 7 | “Keep these on hold” | No test server update or paid AI checks (D-166). The deployed version and the local rules may differ. |

The open questions have new numbers. Old 2, 3 and 6 are now 1, 2 and 3. Old 8 through 24 are now 4 through 20.

### 31 December 2026, replies to the ranked list

| Date | What the owner said | What it became | State |
|---|---|---|---|
| 31 Dec 2026 | "folder restricted: yes; the list of Drive IDs: b" (the list moves to a private file in that folder, the repository stays public) | D-149, S-103 (OL-1, GAS2-HQ-2) | Built. Single files: open, FOR-REVIEW 3 |
| 31 Dec 2026 | "Crisis tab is accessible in all these permutations on my phone" | S-895 (OL-2, check 1) | Done. Checks 2 to 4: open, FOR-REVIEW 1 |
| 31 Dec 2026 | "updates during a case: a" (Gas waits until no case is in the room, nothing is being filed and no crisis is running) | D-150, S-823 (OL-3, OL-3a) | Planned, before Build A |
| 31 Dec 2026 | "cover in the iPhone part: a" (iOS itself draws the cover in the app switcher) | D-151, S-891 (OL-3b) | Built, K1: the card is always blank; on a slow swipe the page can show for 1 or 2 frames (under 0.02 s), which iOS causes. Look on Build A |
| 31 Dec 2026 | "phone backups: b" (iPhone backups hold your cases, so a new phone has them) | D-152, S-962 (OL-3c, GAS2-S8-4) | Done, K1. A restored phone asks you to check your ACGME list before it files those cases |
| 31 Dec 2026 | "hide typed sheets in the switcher: a" (a sheet with typed text is hidden there even with the app lock off) | D-153, S-834 (OL-4, OL-4a, GAS2-C0B-4) | Done, K1. The word in the keyboard's suggestion bar is hidden too |
| 31 Dec 2026 | "board line ending in a full name: b" (Gas leaves the attending empty and asks, as the last person may be the patient) | D-154 (OL-4b, GAS2-S9-8) | Planned, K1 (row S-966) |
| 31 Dec 2026 | "a word that may be a name: b" (hidden in all that leaves the phone; kept with a mark on your own screens, one tap hides or keeps it) | D-155, S-963 (OL-4c, GAS2-K1-1) | Planned, K1 and C4 |
| 31 Dec 2026 | Let K1 go on (OL-5) | D-123 | In hand |
| 31 Dec 2026 | "Keep pages with citations, I have emailed and will update prior to launch of the application." | D-156, S-362 (OL-6) | Letters sent; answers open, FOR-REVIEW 19 |
| 31 Dec 2026 | "b (encourages case completion)": an unfinished older case adds 0 | D-157, S-519 (OL-7, GAS2-S6-7 part 1) | Planned, K2 |
| 31 Dec 2026 | "side-by-side chats under the drafted rule: yes" (one lead, at most two side chats) | D-158, S-965 (OL-8) | Built (AGENTS.md) |
| 31 Dec 2026 | "old C2 copies and test apps: delete" | D-159 (OL-18, first half) | Done |

### 31 December 2026, notes from the phone

| Date | What the owner said (in quotes: the owner's words; the rest is shortened) | What it became | State |
|---|---|---|---|
| 31 Dec 2026 | "the colors feel a bit bland"; "a strong color scheme"; "It still needs significant work to look like a modern, high-quality application" | D-161, S-960 | Planned, L1. Examples wanted: FOR-REVIEW 2 |
| 31 Dec 2026 | "Excessive use of green" on Today | D-161, S-935 | Planned, L1 and C4 |
| 31 Dec 2026 | A color code so that key values stand out | S-955 | Planned, L1 and C8 |
| 31 Dec 2026 | "text-heavy"; "Clicking buttons frequently opens new text." | D-161, S-961 | Planned, L1, then C4 to C8 |
| 31 Dec 2026 | "the Crisis tab is not centered ... several elements misaligned" | S-934 | Done, K1 (the rest of Today: L1 and C4) |
| 31 Dec 2026 | Favorites as well-made buttons with icons, saved cases within reach | S-936 | Planned, C4 |
| 31 Dec 2026 | "For all tools and components, please add the ability to favorite them in the Today section." | S-938 | Planned, C4 |
| 31 Dec 2026 | A Today page I arrange myself, with a preview | D-162, S-937 | Planned, C4 |
| 31 Dec 2026 | Folding sections on Plan, and all cases in one view | S-939 | Planned, C5 |
| 31 Dec 2026 | The Start a case sheet does not close when dragged down | S-940 | Built, K1. One pull closes it; a last look on the SE simulator is left |
| 31 Dec 2026 | A tool opened in a case (STOP-BANG, and others) does not close on a swipe down | S-951 | Built, K1, for every tool sheet; a last look on the SE simulator is left |
| 31 Dec 2026 | "Today's plan" should open the case on the OR tab | S-948 | Done, K1 |
| 31 Dec 2026 | "rewrite the system prompt for the model and switch it to Opus"; "change the model here to maybe Sonnet or Opus"; wanted: a short, evidence-based plan from Gas's own pages, current guidelines and the reference library, each point in its place in the checklist | D-160, S-941, S-942 | Planned, C5. Price: FOR-REVIEW 5 |
| 31 Dec 2026 | Open one checklist line (press and hold, or a small mark) for its reason, source, details and my own words | S-943 | Planned, C5 |
| 31 Dec 2026 | Accepting, changing or deleting a suggestion looks choppy | S-944 | Planned, C5 |
| 31 Dec 2026 | Undo: "You have to scroll all the way to the bottom, where there is a lot of text and movement." | S-945 | Planned, C5 |
| 31 Dec 2026 | One card with the patient's key facts and numbers | D-162, S-946 | Planned, C5 |
| 31 Dec 2026 | One to three guidelines or papers for this patient | D-162, S-947 | Planned, C5 |
| 31 Dec 2026 | A calm animation while a case is being made | S-949 | Planned, C4 and C5 |
| 31 Dec 2026 | "I don't really understand the major difference between prep and in-room."; moving between Prep, In room and Log is awkward | S-950 | Planned, C5 |
| 31 Dec 2026 | "Ensure the lists are concise." | S-952 | Planned, C5 and C8 |
| 31 Dec 2026 | Library: separate tiles, no preview text, no page of words; today the cards run together in one long list | S-953 | Planned, C8 |
| 31 Dec 2026 | An icon of its own for each procedure and nerve block | S-954 | Planned, C8 |
| 31 Dec 2026 | Nerve block pages: scans, positions, clear pictures, and a list of what to find | S-956 | Planned, C8. The list: FOR-REVIEW 9 and its last part |
| 31 Dec 2026 | A slide control between labeled and plain, or scan and drawing; I supply the labeled scans | S-957 | Planned, C8 |
| 31 Dec 2026 | Learn from Regional Anesthesia Reference and Anso | S-958 | Planned, C8 |
| 31 Dec 2026 | Text on block and procedure pages is dense | S-959 | Planned, C8 |
| 31 Dec 2026 | "For my review I only want 2 pieces"; "a single master ledger"; "as lean as possible" | D-163, S-964 | In hand, K1 |

### Earlier answers

State: the decisions are in force. What each one still has to build is in `ops/ROADMAP.md`.

| Date | What was settled | Decisions | Old question ids |
|---|---|---|---|
| 28 Nov 2026 | The first brief: filing, privacy, licences, free for now | D-01 to D-10 | - |
| 29 Nov 2026 | Build on the refurbished app; nothing from version 1.0.0 is withheld; ACGME filing; Supabase, Claude, spending; Rork to EAS | D-11 to D-26 | GAS2-01, GAS2-02, GAS2-03, GAS2-04, GAS2-06, GAS2-09, GAS2-10, GAS2-11, GAS2-14, GAS2-15, GAS2-16; GAS-03 |
| 30 Nov 2026 | The owner keeps the accounts (no company move now); anticoagulation table; children's succinylcholine | D-27 to D-32 | GAS2-C1, GAS2-C3; GAS2-21, GAS2-22. GAS2-C2 and GAS2-C4 wait for the attending |
| 1 to 9 Dec 2026 | Merge to `main`; atlas pictures; owner's builds; "effortless" filing; the literature settles book differences (D-52); the middle tab is your case | D-33 to D-57 | GAS2-23, GAS2-24, GAS2-26, GAS2-28, GAS2-29, GAS2-30, GAS2-33 |
| 11 to 15 Dec 2026 | Two models in turn; the 2.0 finish line; icon, calendar, Crisis chip, store contact, zero data retention by phone | D-58 to D-84 | GAS2-FR1 to FR6; S006-1, CAL-1 to CAL-3, ICON-1 to ICON-3, S041-1, S008-1, FB-1, S020-1, AI-1, DICT-1, FILE-1, PROD-1, ZDR-1, C31-1, C14-1, C08-1, C08A-1, C19-1, C28-1, CL-1, S004-2, S005-1 |
| 16 to 18 Dec 2026 | Drug values follow the best source; Quick lines of three lines; attending rulings at the end; studio-hq retired; legal and store matters are not build questions; sessions on the Mac | D-85 to D-112 | GAS2-D86-1, VD52-1, VD52-2, R12-1, M12-1, Y05A-1, L11-1, SMTP-1, C23-1, C23-3; GAS2-18, HQ-02, HQ-07, GAS-06 |
| 19 to 23 Dec 2026 | Sessions 3 to 7; eight larger changes ("one record per case", starting totals, cases already on ACGME) | D-113 to D-122 | GAS2-S4-6 to S4-9, S5-1, S5-2, S5-4, S5-5, S5-7 to S5-11, S5-13 to S5-16 |
| 24 and 25 Dec 2026 | The craft program: "Quality over date"; crisis redesign is "Speed and layout"; modules, updates, the supervised live filing after C7 | D-123 to D-148 | GAS2-S4-4, GAS2-05 |

## 2. Decided for you (say if you disagree)

Small, safe and easy to change back. Each kept the default written beside the question; you have not confirmed them.
"Redrawn later" means a planned session changes that screen anyway. To change one, write its number, for example `log 1 no`.

**Today, the first start and Start a case**

| No. | What stands | Id |
|---|---|---|
| 1 | A new Gas behaves at its first start as now: Face ID may be asked before any case is in it | OL-36, S-865 item 17 |
| 2 | Preferences sits at the foot of Today. The new Today must keep a clear way to it, as you once said settings were hard to find | GAS2-S2-1 |
| 3 | First screens hold a few more controls than planned. Redrawn later | GAS2-S2-2, S2-5, S4-5; S-006, S-004 |
| 4 | At the largest text, Crisis stands above the next case on Today | GAS2-S2-13 |
| 5 | Choosing your CA year sets a residency start of 1 July, which you can change | Pause list of session 2 |
| 6 | The first-run questions open from a card, not by themselves | GAS2-S3-4 |
| 7 | The six-scene welcome tour is dropped; the welcome demo took its place. Row Y-17 can close | Y-16, Y-17 |
| 8 | Start a case shows Suggestions once you type; more options sit behind one row; the first day offered is tomorrow | GAS2-S3-1 |
| 9 | Crisis from a sheet keeps your words in memory only | GAS2-S2-8, S2-12 |
| 10 | "dec 8" alone between commas is read as a date | GAS2-S6-6 |
| 11 | "LMA if needed" fills nothing and is not shown. Row E-06q can leave 2.0 | GAS2-31, OL-29 |
| 12 | The half-typed note is kept for the day. Doubtful surnames follow D-155 (our reading) | GAS2-S6-3, S7-8 |
| 13 | A note that the phone refused to save is dropped with a notice, and not shown again | GAS2-S1-1 part 3, S-111 |

**The case page and Plan**

| No. | What stands | Id |
|---|---|---|
| 14 | Start a case stays on top of Plan, also when cases are planned | P11 |
| 15 | No tap in the hand for each checklist tick; a finished section gives one | P9 |
| 16 | In the room a ticked line leaves at once | P22, S-924 |
| 17 | "What Dr A prefers" stays where it is; the attending's name at the top will open it too | P15, GAS2-S7-6 part 1, S-570 |
| 18 | Preferences are not read out of pasted plans (2 wrong in 30 at the last test). Row F-09a can close | GAS2-S7-6 part 2 |
| 19 | My checklists is a row in Plan's "Get ready" list | GAS2-S4-1 |
| 20 | How much a checklist shows follows your training year | GAS2-S004-1 |
| 21 | Undo appears 1.5 s after the last tick; a press that slides over 12 pt does nothing | GAS2-S9-11 |
| 22 | A plan line with the weight, once removed, still gives the calculators that weight | GAS2-S9-18 |
| 23 | A drug page opened from the top bar offers the current case by name. Closes part 3 of S-654 | GAS2-S9-7 |
| 24 | Airway answers for an open case stay unsaved | audit-today-capture, question 3 |
| 25 | The card that asks before a plan goes to the AI is corrected (the plan form has no review screen, though the card says so) and consent stays at version 2 for this clarification (D-70). Recheck if sharing changes | OL-15, P17, GAS2-S8-1, S-549 |
| 26 | Emergency steps in "Watch for" lists stay whole; other lines open with one tap | GAS2-Y05B-1, S-943 |
| 27 | Checklist and Quick lines aim at three lines or fewer; dose and caution lines on drug pages stay whole | GAS2-32, GAS2-D91-1; D-91, S-943 |

**Log, Progress and backups**

| No. | What stands | Id |
|---|---|---|
| 28 | A case dated after today cannot be filed before its day | GAS2-S3-2 |
| 29 | Wrap up shows open cases of the last 7 days, and logs a suggested value only after you tick it | GAS2-S3-5 |
| 30 | "Repeat last" makes plain copies; asking case by case is for later | GAS2-S007-1 |
| 31 | Older, damaged data: Gas offers no Reset, as that would hide the cases for good | GAS2-S9-3 |
| 32 | After an old backup Gas may ask the ASA class or age group again. No value is lost | GAS2-S9-5, S-564 |
| 33 | Two copies of a case that differ after damage or a restore: if it was sent to ACGME, the copy that was sent stays and the history names the other value; if not, the log's copy stays | OL-29, GAS2-S9-12, S-747, S-687 |
| 34 | Long lists (logbook, Library) keep 40 or 50 rows and then "Show more"; the endless list failed its trial | GAS2-C0B-1, S-831 |
| 35 | Restored cases are released one at a time, after a look at ACGME | GAS2-S6-2 |
| 36 | A list whose ASA class or age may never have been given adds 0 until you confirm | GAS2-S6-7 parts 2 and 3 |
| 37 | ACGME totals open again with your saved numbers | GAS2-S6-8 |
| 38 | A site known only to the case page is offered as one tap | GAS2-S7-1, S-539 |
| 39 | Progress: intracerebral cases, what comes first, and the workday line stay as built | GAS2-S7-2, S7-3, S7-4 |
| 40 | Imports: hospital names and unknown site columns are set by hand once | GAS2-S7-7, S9-6 |
| 41 | A case from the board keeps its ASA class in the name. Closes the last part of S-695 | GAS2-S9-13 |
| 42 | A held case without a page has no Edit | GAS2-S9-14 |
| 43 | Erase is offered only while you delete an account; without one you delete the app | P18, GAS2-S8-3, S-551 |
| 44 | Cardiac minimum: 20 with 10 on bypass; no off-pump number, as ACGME's text gives none | GAS2-12 |
| 45 | The orange outline Gas draws on ACGME's page stays | S-141 item 6 |

**Crisis, Library and tools**

| No. | What stands | Id |
|---|---|---|
| 46 | "Action acknowledged (clinical reassessment still required)" stays under every crisis step | P3 |
| 47 | Cautions stay after the last crisis step, and no word "Next" | P4, D-129 |
| 48 | A crisis event counts as an earlier one after 6 hours | GAS2-S6-1 |
| 49 | The first-dose button on three crisis pages stays above step 1 | GAS2-S6-4 |
| 50 | Crisis pages keep the heavier bold until they are rebuilt | GAS2-C1-5 |
| 51 | Calculators at the largest text keep the caution above the inputs | P6, GAS2-S9-17, OL-22, S-423 |
| 52 | The three airway tools keep their names | P16, S-197 |
| 53 | Which tools a case offers: four cases differ from their source and wait for 2.1. Cesarean offers the labor pump tool, not the spinal dose tool; lap splenectomy and a child's case offer the block tool; known sleep apnea still offers STOP-BANG. No number is wrong. A session recommended changing three | GAS2-S030-1, S-030c |
| 54 | Dose size on drug pages, and no large number on anesthetic gases | GAS2-S2-6, S2-7 |
| 55 | Each nerve block picture keeps its own credit. Lists get an icon for each block (S-954), not a small photo | P12, D-40 |
| 56 | Spinal and epidural each get a block page, built from the present topic | S-956, D-162 |
| 57 | Library keeps its keyboard up when you come back | P23, S-924 |
| 58 | Five sentences that read like work in progress get new words in C8 and C10; you see them first. A sixth, "Guided source-review checklist.", stays removed | OL-30, GAS2-C1-1, S-849 |
| 59 | AHA figures are linked and summarized, not copied | GAS2-19 |
| 60 | Gas stays metric: no pounds or inches. Row B-19a is cut | GAS2-38 |

**Look, text and motion**

| No. | What stands | Id |
|---|---|---|
| 61 | Long titles shrink so that a word stays whole | P10, GAS2-U16-1, C1-2, S9-10, S-857 |
| 62 | The tab bar does not shrink on scroll, and stays glass | P14, GAS2-S3-3 |
| 63 | The bar at the top stays solid, and so does the Undo message | GAS2-C2-6, C0B-3, S-878 |
| 64 | "1 Jan", 16 pt sentences, seven hand-set sizes | GAS2-C1-4, C1-6, C1-7 |
| 65 | Contrast follows the iPhone's setting, as approved with the short list (our reading) | GAS2-C1-8 item 7, D-125 |
| 66 | Session C3: on an iPhone SE "Log case" can stand after the last row; Quick Log's count stays over the keyboard; a swipe acts at about 90 pt | OL-14, `ops/design/FLOWLINE-2.md` section 13 |

**Building, store and later**

| No. | What stands | Id |
|---|---|---|
| 67 | No stop after C7 or C10: feature work goes on unless you say stop | D-126 |
| 68 | The rows moved to 2.1 stay there (`ops/LATER.md`) | OL-32, D-143 |
| 69 | Themes for 3.0 are chosen after 2.0 ships | X-14 |
| 70 | Sharing a note into Gas carries our own patch to an experimental package, and ships only if its tests pass | S-837, D-131 |
| 71 | Store text says "designed to" file until one real case was filed, and keeps CRNA as a search word. You see it before you submit | GAS2-L17-1 |
| 72 | The name stays "Gas: Anesthesia Companion" | GAS2-17 |
| 73 | No fault report is posted to expo-router's authors | OL-33 |
| 74 | Engine size limit, two package waivers, one library left as measured | GAS2-C0B-2, C0B-5, C0B-6 |
| 75 | Units rebuilt after a failed review; a bug hunt in each session | GAS2-S1-1, S2-4, S5-3, U18-1 |
| 76 | Expo 58 and iOS 16.4 or later | GAS2-35, GAS2-36 |
| 77 | AI pass marks as proposed; journal hosts as found; encrypted storage later (row C-09) | GAS2-07, GAS2-25, GAS-05 |
| 78 | A session on the Mac reads four calendar help sites and one Apple page. Rows K-31 and B-29b can go on | GAS2-K31-1, OL-34 |
| 79 | Siri notes expire after 7 days unread; reminders from 4 to 9 pm; only your own records lock, never Crisis or the Library; the page of sample controls stays reachable by link only | runs 102, 105, 110, 118 |
| 80 | Nothing is left to decide: Face ID on the Pro Max simulator; words that can now be edited | GAS2-S3-6, S6-9 |

**Faults we leave for now**

| No. | What stands | Id |
|---|---|---|
| 81 | A case logged on two phones and restored on a third can count answers nobody gave: 2 of 40,000 random tries. The cure needs a mark in the stored file | S-746 |
| 82 | Crisis pressed together with Back can be lost; a second tap works. C5 tries a cure | GAS2-C2-4, S-873 |
| 83 | Four long titles still break inside a word on an iPhone SE | S-857 |
| 84 | The older airway page can say LOW RISK beside a high STOP-BANG, because its headline counts the airway exam only. A physician decides at the end (CR-44 of the clinical review) | OL-19, GAS2-S2-10, S-142 |
| 85 | Spell checking is off in Gas's own text fields, so misspelled words get no red line. With it on, the last typed word could be read in the keyboard's bar over the switcher cover | S-834 |
| 86 | A word that may be a name is marked in a line under the saved case note, one switch for each word, until Capture and Today (C4) draws the mark inside the text | S-963, D-155 |
| 87 | The phone's own backup holds such a word with the case, as it holds the rest of the case; Gas's backup file, CSV, message and AI request get [NAME] in its place | S-963, D-152, D-155 |
| 88 | When two weights on a case page disagree, a third one typed plainly does not settle it. The page shows no weight until one is said to be today's, or a line is corrected so that the lines agree | S-760, S-811 |

## 3. Kept from the old papers

**Business and store matters the owner handles (D-92).** App Review 5.2.2 and ACGME's terms: resolved by the owner.
Open: App Review 1.4.2 asks that drug dose calculators come from an approved source. It matters only before doses by
typed weight are ever turned on (S-098, D-109); they are off, and a store build cannot turn them on. No paid lawyer
reads our regulatory memo unless you ask for one; a session reads the FDA's policy again before the stronger AI ships
(GAS2-08, row S-971).

**Ideas worth paying for later (D-03, D-24; row K-15).** Nothing is paid now. New ideas for paid features go here.
- Residents: reports for credentialing after graduation, a board-prep question bank, AI use beyond a fair limit,
  fellowship packs.
- Programs: a console with class grid, pace and gaps; board photo to proposed assignments; CCC and milestone
  packets; case-mix maps and rotation balancing; chase list and reminders; templates and institution knowledge;
  audit exports; a connection for coordinators' assistants; roster import.
