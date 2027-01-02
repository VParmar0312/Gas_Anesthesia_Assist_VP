# Roadmap of Gas

**Now:** K1 Typed text and privacy. **Next:** K2 Filing, storage and two tool rows (built, not in the main version), then L1 The look.\
**Held up by:** K1 — T-K1.1 failed independent review. Resume at S-1021 before Build A. K2 — K1 in main. The resident checks the real form after C7. L1 — Build A and your look at it.\
**For L1** in `ops/FOR-REVIEW.md`, questions 1, 2; any time: 3, 20.

Made by `python3 scripts/ledger.py`; never edited by hand. Sessions run from top to bottom. A unit is one part of the
app, done once it has passed its readers and is in the main version. A row is one fault or wish in `ops/LEDGER.md`; a
serious one can give a wrong number, lose a case, show something private, block a task or mislead (severity 3 or 4).
Papers deleted on 31 December 2026 are in git: `git show 04f099c:<path>`.

## Gas 2.0

The test versions for your phone stand in **bold** under the session they come after.

| Session | What it gives | Status | Units done | What is left | What it waits for | What you do |
|---|---|---|---|---|---|---|
| C0a Ground | The plan, the decisions, safe updates | finished | 7 of 7 | - | - | - |
| C0b Spikes | Thirteen small trials of iPhone parts | finished | 16 of 16 | - | - | - |
| C1 Surface and type | One set of colours, surfaces and text sizes | finished | 6 of 6 | - | - | - |
| C2 Kit and chrome | Shared buttons, icons, messages and bars | finished | 7 of 8 | 1 unit moved to C5 | - | - |
| C3 Motion and sheets | Movement, sheets, swipes and menus | finished | 9 of 10 | 1 unit moved to K1 | - | - |
| K1 Typed text and privacy | Ages, weights and names read correctly; private words stay private | in hand | 0 of 7; 2 more partly built, not passed | 7 units; 85 rows, 59 serious | T-K1.1 failed independent review. Resume at S-1021 before Build A | Test server changes on hold (D-166) |
| **Build A** | new sheets, native privacy cover, backups and typed text fixes | - | - | - | K1 | Install it, look for 15 minutes; C4 to C10 then come as updates |
| K2 Filing, storage and two tool rows | The right case is matched on ACGME; no case is lost or counted twice | built, not in main | 0 of 7; 4 more partly built, not passed | 7 units; 27 rows, 15 serious | K1 in main. The resident checks the real form after C7 | - |
| L1 The look | One visual direction; colour that carries meaning | not started | 0 of 1 | 1 unit; 5 rows, 1 serious | Build A and your look at it | Answer FOR-REVIEW 1, 2; pick one of three looks from pictures |
| C4 Capture and Today | What Gas read in a note; a Today you can arrange; search on every tab | not started | 0 of 7 | 7 units; 17 rows, 1 serious | Your pick in L1 | Answer FOR-REVIEW 4; update and look, as after each session to C10 |
| C5 Case, room, Plan | Case, room and Plan in two sessions, including native bars and the AI evaluation | not started | 0 of 9 | 9 units; 40 rows, 4 serious | C4. Paid checks on hold (D-166) | Answer FOR-REVIEW 5, 6, 8 and look |
| C6 Log and Progress | The logbook, quick logging, a progress board, a weekly close-out | not started | 0 of 8 | 8 units; 20 rows | C5 | Answer FOR-REVIEW 7; look |
| C7 Filing and proof 1 | Filing to ACGME step by step; the first full test round | not started | 0 of 4 | 4 units; 11 rows, 1 serious | C6 | Answer FOR-REVIEW 8, 14; arrange a resident's supervised live filing; you may stop features here |
| C8 Library | Answers inside search, dose tables, the nerve-block atlas | not started | 0 of 8 | 8 units; 19 rows, 4 serious | C7 | Answer FOR-REVIEW 9 (nerve block pictures); look |
| C9 Tools and crisis | Better calculators; crisis pages that work under stress | not started | 0 of 9 | 9 units; 26 rows, 1 serious | C8. Separate digits session only if you change them; 1 row blocked (S-194) | Answer FOR-REVIEW 10, 13; show an attending the crisis pages; look |
| C10 Settings, identity, export | Settings, backup, the app icon, a recap, PDF export | not started | 0 of 8 | 8 units; 19 rows | C9 | Answer FOR-REVIEW 15 (icon art); you may stop features here |
| C11 System surfaces | Widgets, a Live Activity (lock screen), shortcuts, iPhone search | not started | 0 of 7 | 7 units; 7 rows | C10 | - |
| C12 Capture inputs | Scan a board, dictate a case, open a file in Gas; a security pass | not started | 0 of 5 | 5 units; 5 rows, 1 serious | C11 | - |
| **Build B** | the same with widgets, the lock screen, the scanner and dictation | - | - | - | C12 | Install it; a sitting on an iPhone 14 Pro or later |
| C13 Proof 2a | Largest text, shutdowns, upgrades, speed and reviews | not started | 0 of 6 | 6 units; 34 rows, 2 serious | Build B phone results if C12 runs | - |
| C14 Proof 2b | A bug hunt until two rounds find nothing serious | not started | 0 of 3 | 3 units; 2 rows | C13 | Answer FOR-REVIEW 11, 13 |
| **Build C** | TestFlight candidate, separate from the production build | - | - | - | C14 | Install it; a second sitting; invite residents |
| C15 Launch prep | Listing, pictures and handoff | not started | 0 of 6 | 6 units; 7 rows, 5 serious | Build C trials and supervised filing before submission; 1 row blocked (L-13) | Answer FOR-REVIEW 12, 16, 17, 18, 19 and verify the production build |

## Rows that wait for a person

| Who, and for what | Rows | Where to read them |
|---|---|---|
| You: a decision, an account or a letter | 31 | `ops/FOR-REVIEW.md` |
| Your iPhone: built, a try is left | 27 | `ops/guides/PHONE-PACK.md` |
| An attending: the clinical read | 11 | `ops/CLINICAL-REVIEW.md` |
| A resident: the live filing after C7 | 8 | `ops/FOR-REVIEW.md` |

Several rows can share one question, so the first number is larger than the number of questions.

## After Gas 2.0

Nothing here is approved to build yet. The rows are in `ops/LATER.md`.

| Stage | What it gives | Waits for | Rows |
|---|---|---|---|
| 2.1 | Small finishes | Gas 2.0 in the App Store | 26 |
| 2.x | One identity for a case; an attending card; accounts and sync | Gas 2.0 in the App Store | 29 |
| 3.0-1 | More of Gas outside the app; the atlas inside a case | One identity for a case (2.x) | 30 |
| 3.0-2 | Learning from logged cases | 3.0-1 | 31 |
| 3.0-3 | Shared knowledge; a watch on new guidelines | Accounts and sync (2.x) | 29 |
| 3.0-4 | The program director's side | 3.0-3 | 20 |
| later | Ideas without a stage | A decision to place them | 8 |

**Open for 2.0:** 498: 324 faults and wishes, 97 units, 77 waiting for a person (125 serious, 22 blocked). Since the start: 2,136 rows, 1,450 done, 15 cut, 173 for later.
