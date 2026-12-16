# Monthly loop, December 2026 (R-2026-12): competitor read

**Written:** 16 December 2026, run 142 (Claude, owner away). **Status:** proposals only. Nothing here is approved for
3.0; ideas for 2.0 or 2.x that are checks or defects became ledger rows (listed in §4). Sources were fetched to a
scratch directory on 16 Dec 2026 and read as text; nothing from them is copied into the app.

## 1. Sources read

| Source | What it showed on 16 Dec 2026 |
|---|---|
| capnolog.com/changelog/ | Web changelog, newest entry Version 1.5.8, 24 Nov 2026 (read back to 1.3.0, 1 Oct 2026) |
| App Store, Capnolog (id6781694116) | 4.2 of 5, 5 ratings; version 1.5.10 two days before the read; 1.5.9 on 2 Dec 2026 |
| App Store, Anesto (id6759203365) | 4.9 of 5, 9 ratings; version 3.12 the day before the read; 3.11 on 5 Dec 2026 |
| App Store, ACGME Case Logs (id1462667153) | 1.2 of 5, 88 ratings (87 at the 28 Nov read); still version 3.2 (2 Feb 2022) |
| App Store, Follie (id6760919266) | 4.9 of 5, 98 ratings; version 2.2.1, 6 Nov |
| App Store, Gas (id6759681611) | 5.0 of 5, 2 ratings |
| ops/FEEDBACK.md; GitHub issues labelled `feedback` | No entries; no open issues |
| studio-hq `knowledge/` since 20 Nov 2026 | One commit (2fe1976), no new feature-mining rows |
| Guideline watch | No report exists: the agent (Phase N) was moved to 3.0-3 by D-59 |

## 2. What changed at the competitors since the 28 Nov parity read (`ops/PARITY.md`)

Capnolog (version notes, in short):

- 1.5.9 (2 Dec): the whole app is free for residents and fellows in training; the 50-filing limit, template and
  case-list caps and the 30-day planning limit are gone. `ops/PARITY.md` row "Free filing" already says free for
  residents; Gas remains free (D-03), so parity on price holds.
- 1.5.10: a Blocks board shared by program and day, each row showing who changed it; "Adding a nerve block also ticks
  the acute pain consult"; the Site picker lists the main hospital; the Attending sheet can add an attending.
- 1.5.7–1.5.8: a Schedule month from the calendar link (call, night float, late, short and long shifts; holidays
  starred; a call drawn across two days); Progress counts holidays and weekend days worked this academic year; cases
  logged on call grouped by call day; the anesthetic plan PDF on one page (grid or timeline).
- 1.5.6: select several cases and change date, attending, hospital or other details in one step; a recovery passphrase
  for the iCloud backup when iCloud Keychain is off; "Restore from iCloud or start empty" when saved cases cannot open.
- 1.5.2: the first tap on Log case scrolls to the missing detail, a second tap logs it unfinished (Gas S-005 does the
  ask-to-finish differently: questions in a sheet).
- 1.4.0 (6 Oct): a case counts toward ACGME totals only once it has a hospital and an attending, "because ACGME's form
  requires both"; a weekly reminder names cases logged three or more days ago and not yet filed.

Anesto:

- 3.12: bulk import of older cases from a spreadsheet, ACGME or an Epic list, done on a computer through an emailed
  link; a line or central line placed on its own (ICU) logs as a procedure, not an anesthesia case; asks instead of
  guessing an unknown procedure; about 70 more procedures.
- 3.11: per-surgeon "Your notes" shown again on matching cases; pref cards from Log; an optional one-question pearl
  after a logged case (no score, nothing to the program); CME and board check-in reminders for attendings; training
  outside the US (no ACGME, no US minimums); "correction" in dictation drops the item before it; "supraglottic
  airway" and i-gel recorded as LMA.

## 3. Proposals for 3.0 (not approved; for the 3.0 intake)

| # | Idea | Gas today | Note |
|---|---|---|---|
| P1 | Edit several cases at once (date, attending, site) | One case at a time | Fits the Log tab's ⋯ menu; needs a select mode with a tap twin for VoiceOver |
| P2 | Holidays and weekend days worked, from the connected calendar | Calendar gives the day line and suggestions (K-32 to K-35) | Joins K-36 (schedule-aware Log, 3.0-1) |
| P3 | Cases logged on call grouped by call day | Grouped by date | Joins K-36 |
| P4 | Lines placed alone (ICU art line, central line) logged as a procedure, not a case | All entries are ACGME case-shaped | Needs the ACGME rule for stand-alone procedures read from the case log guidelines first |
| P5 | One optional teaching pearl after a logged case | None | Overlaps the 3.0 AI-levels proposal (2026-12-13-claude-ai-levels.md); clinical text needs sources (D-52) |
| P6 | Recovery passphrase for an encrypted backup | Backups are C-09 and L-23 | Belongs with the 3.0 sync and backup study |

## 4. Rows added to the ledger (2.0 and 2.x checks)

- **R-2026-12a** Progress counts a saved case that cannot be filed yet. Gas's `deriveRequirements`
  (`expo/content/cases.ts:126`) counts every saved ACGME-shaped case, including one still missing site or attending
  (`caseProblems`, `expo/content/acgme/caseModel.ts:143-144`). Capnolog changed to count only fileable cases. Owner
  question GAS2-R12-1.
- **R-2026-12b** Check against the ACGME case log guidelines whether logging a peripheral nerve block implies an acute
  pain entry (Capnolog 1.5.10 ticks it). `rules.v1.json` has no acute pain minimum; [UNSOURCED] until read.
- **R-2026-12c** Check that "supraglottic airway" and "i-gel" in a plan or on the board are read as an LMA airway
  (Anesto 3.12 added this); add a test either way.
