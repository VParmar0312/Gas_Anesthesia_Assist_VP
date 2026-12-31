# Roadmap of Gas

Made by `python3 scripts/ledger.py`; never edited by hand. Sessions run from top to bottom. A unit is one part of the
app, done once it is in the main version. A row is one fault or wish in `ops/LEDGER.md`; a serious one can give a
wrong number, lose a case, show something private, block a task or mislead (severity 3 or 4).
Papers deleted on 31 December 2026 are in git: `git show 04f099c:<path>`.

## Gas 2.0

| Session | What it gives | Status | Units done | What is left | What it waits for | What you do |
|---|---|---|---|---|---|---|
| C0a Ground | The plan, the decisions, safe updates | finished | 7 of 7 | - | - | - |
| C0b Spikes | Thirteen small trials of iPhone parts | finished | 16 of 16 | - | - | - |
| C1 Surface and type | One set of colours, surfaces and text sizes | finished | 6 of 6 | - | - | - |
| C2 Kit and chrome | Shared buttons, icons, messages and bars | finished | 7 of 8 | Native bars | - | - |
| C3 Motion and sheets | Movement, sheets, swipes and menus | finished | 9 of 10 | Checkpoint package | - | - |
| K1 Typed text and privacy | Ages, weights and names read correctly; private words stay private | in hand | 0 of 7 | Ages and weights; Surnames; Names in sentences; 3 more units; 67 rows, 42 serious | - | At its end: install Build A, look for 15 minutes, measure motion |
| K2 Filing, storage and two tool rows | The right case is matched on ACGME; no case is lost or counted twice | built, not in main | 0 of 7 | False matches; The one tap; Older-log copies; 3 more units; 21 rows, 13 serious | K1 in main; blocked: A field Gas fills that ACGME's page … (S-657); A filed case deleted and restored while … (S-747) | - |
| L1 The look | One visual direction; colour that carries meaning | not started | 0 of 1 | The look; 5 rows, 1 serious | Build A and your look at it | Pick one of three looks from pictures |
| C4 Capture and Today | What Gas read in a note; a Today you can arrange; search on every tab | not started | 0 of 7 | Chart kit; The read; Today; 3 more units; 15 rows, 1 serious | Your pick in L1 | Update and look, after each session to C10 |
| C5 Case, room, Plan | The case page, an operating-room mode, the plan, better AI plans | not started | 0 of 9 | Case page I; Case page II; Room start; 5 more units; 39 rows, 3 serious | C4 | Look |
| C6 Log and Progress | The logbook, quick logging, a progress board, a weekly close-out | not started | 0 of 8 | The logbook; Quick-log tiles; Receipt and entry time; 4 more units; 20 rows | C5 | Look |
| C7 Filing and proof 1 | Filing to ACGME step by step; the first full test round | not started | 0 of 4 | Filing rail and pane; Seal, triage, backlog; Proof 1; 10 rows, 1 serious | C6 | Arrange a resident's supervised live filing; you may stop features here |
| C8 Library | Answers inside search, dose tables, the nerve-block atlas | not started | 0 of 8 | Root and lists; Answer in search; Drug page; 4 more units; 18 rows, 3 serious | C7 | Look |
| C9 Tools and crisis | Better calculators; crisis pages that work under stress | not started | 0 of 9 | Crisis pins on the rendered page; Calculator kit; Tools list and workspaces; 5 more units; 25 rows, 1 serious | C8; blocked: Calculator digits; Calculator results show six significant digits (BMI … (S-194) | Decide how many digits calculators show; show an attending the crisis pages |
| C10 Settings, identity, export | Settings, backup, the app icon, a recap, PDF export | not started | 0 of 8 | Settings home; Backup and data; Privacy, About, reminders; 4 more units; 17 rows | C9 | Choose the icon art; you may stop features here |
| C11 System surfaces | Widgets, a Live Activity (lock screen), shortcuts, iPhone search | not started | 0 of 7 | Threat rows and one privacy model; Native set B; Snapshot and widgets; 3 more units; 7 rows | C10 | - |
| C12 Capture inputs | Scan a board, dictate a case, open a file in Gas; a security pass | not started | 0 of 5 | Scan Text and the board scanner; Dictation; Open in Gas and share-in; 1 more unit; 6 rows, 1 serious | C11 | Install Build B; a sitting on an iPhone 14 Pro or later |
| C13 Proof 2a | Tests: largest text, sudden stops, upgrades, speed, reviews | not started | 0 of 6 | Largest text and modes; Smoke flows; Kill, background, upgrade; 2 more units; 34 rows, 2 serious | C12 | - |
| C14 Proof 2b | A bug hunt until two rounds find nothing serious | not started | 0 of 3 | Bug bash; Phone pack; 3 rows | C13 | Install Build C; a second sitting; invite residents |
| C15 Launch prep | Store pictures, the listing, the final hand-over | not started | 0 of 6 | Store screenshots after the redesign; Listing; Icon; 2 more units; 7 rows, 5 serious | C14; blocked: Privacy label matches the code (L-13) | A final test build, then the release |

## Rows that wait for a person

| Who, and for what | Rows | Where to read them |
|---|---|---|
| You: a decision, an account or a letter | 36 | `ops/FOR-REVIEW.md` |
| Your iPhone: built, a try is left | 24 | `ops/guides/PHONE-PACK.md` |
| An attending: the clinical read | 9 | `ops/CLINICAL-REVIEW.md` |
| A resident: the live filing after C7 | 4 | `ops/FOR-REVIEW.md` |

## After Gas 2.0

Nothing here is approved to build yet. The rows are in `ops/LATER.md`.

| Stage | What it gives | Waits for | Rows |
|---|---|---|---|
| 2.1 | Small finishes | Gas 2.0 in the App Store | 25 |
| 2.x | One identity for a case; an attending card; accounts and sync | Gas 2.0 in the App Store | 29 |
| 3.0-1 | More of Gas outside the app; the atlas inside a case | One identity for a case (2.x) | 30 |
| 3.0-2 | Learning from logged cases | 3.0-1 | 31 |
| 3.0-3 | Shared knowledge; a watch on new guidelines | Accounts and sync (2.x) | 29 |
| 3.0-4 | The program director's side | 3.0-3 | 20 |
| later | Ideas without a stage | A decision to place them | 8 |

**In all:** 2,077 rows since the start: 1,429 done, 462 open for 2.0 (103 serious, 17 blocked), 172 for later, 14 cut.
