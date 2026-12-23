# ADR-007, evidence: measurements, models, findings not taken

This file goes with `ADR-007-one-record-per-case.md`. The rules are there; this file holds what they were tested with.
All numbers are from Node 22 on a Mac with synthetic cases, or from a model of the iOS storage. None is from a phone
or a simulator. 22 December 2026.

## 1. Sizes and load time

`measure.ts` (this folder): a page with 24 ticked items is 6,112 characters; with its log row and receipt 6,608; with
a deleted copy as well 7,549. A log-only record is about 440 characters, 580 with its receipt.

| Measured on the Mac, 1,000 records | Old stores | Records |
|---|---|---|
| Rows with receipts | 1.3 ms | 10.3 ms to read, 1.9 ms to parse and check |
| Pages, rows and receipts (6.5 MB) | 17.4 ms | 17.6 ms to read, 13.2 ms to parse and check |

`multiGet` also checks its keys for repeats: 8 ms at 1,000. Most of the time goes into opening 1,000 files. So the
records predict 10.9 ms more for rows and 13.4 ms more with pages, plus the 8 ms: the 19 and 21 ms of the note's §12.

Manifest writes for the first edit of 1,000 cases: 43.5 MB one at a time, 0.5 MB in groups of 100. Key names of 1,000
records: 25 kB, 60 kB with previous copies; the values without padding would be about 390 kB.

**Space,** in millions of characters (`review-cost-totals.mjs`, calculated from the lengths above):

| Cases | Today, with previous copies | Day of the move, old stores without / with previous copies | Day 30, every case edited | Old stores removed |
|---|---|---|---|---|
| 1,000 log rows | 1.1 | 1.8 / 2.3 | 3.5 | 2.5 |
| 1,000 log rows, 300 with pages | 4.7 | 5.2 / 7.5 | 10.4 | 5.7 |
| 300 with page and row | 3.9 | 4.0 / 5.9 | 7.9 | 4.0 |
| 1,000 with page and row | 13.1 | 13.2 / 19.7 | 26.3 | 13.3 |

The web has about 5.2 (general knowledge, not from the source). Without the test for room the second line could move
and then have no room for the first edit.

## 2. Models

| File | What it is |
|---|---|
| `proto.ts` | The move, with 400 random sets of four lists: killed at each of 4,604 disk steps, killed again at a random step, and refused at each step. The next launch gave the same lists every time and the old stores were unchanged. It found the fault of the refused marker (§5.3) |
| `model/kill-model.ts` | Shows the faults of the first text |
| `model/revised-model.ts` | Runs the rules of the note. The rules changed after the fourth review are in `changedRules()` and `eraseWithRealStore()`, those after the fifth in `eraseThenRelaunch()` and `rawExport()`, the lead's decisions in `decisions()`. The erase scenarios use the real `expo/services/store.ts` with a sketched `forget`. |

Run from `expo/`: `node_modules/.bin/tsx ../ops/adr/ADR-007-model.ts` (about 25 s; two runs gave
the same output):

```text
move: 320 stores, 33687 double kills, 6506 refusals: 0 faults; 8799 refused clean-ups then a saved case: 0 lost
unreadable old store: 0 of 12 checks wrong
30-day removal: 10 kill points, 0 left something; changed by an older build: all kept
erase refused 1-4 times, then a case: 0 of 4 lost; erase killed after its flag: 0 of 12 left a file after the relaunch
key list unreadable once: write refused true; next launch A,B, receipts A
unreadable record, small write, relaunch, new case: 0 of 4 wrong
purge: 4 stops then one more launch: 0 keep the purged case or lose the page
purge, expired entries first, run again: a place is at most 2 too late and 0 too early (2 purged)
receipts: 42608 actions, 1260 touched two or more records; stops where a sent receipt was lost 0, a case lost or hidden 0, a log entry shown without its sent receipt when one record is hidden 0; two copies of a receipt at 5 stops
refused marker, then killed at every step: 36 kill points, 0 with a case missing or named, 0 saved cases lost
  the same without waiting for 'old': 35 kill points, 11 with a case missing or named, 0 saved cases lost
unreadable case while another store saves: writes wait for the case load: 0 of 3 stops leave no trace of it; writes that do not wait: 1 of 3 stops leave no trace of it
remove: 850 stops over 12 set-ups; text lost 0, sound case or receipt lost 0, case gone without a trace 0, not finished by a second try 0; run to the end (12): 0 damaged files left
restore previous after a lost Submit receipt: 17 stops, 0 neither named nor held, or without its copy
41 unreadable: case write refused true; after Remove one: open true, next launch names 40, sound and new cases 3 of 3, longest marker here 257 characters
a marker with everything in it: 541 characters of 1,024
copies after 5 restores and 5 removals (restores+removals): that day 3+5, 30 days later 0+3
take-back killed at 200 points: up to 99 listed with no text, counted as unreadable 0, whole store refused 0, other cases wrong 0, still listed after another write and a relaunch 0, not completed by adding the file again 0; with one read error beside them, told apart wrongly 0
hidden case: 9000 stores, 8190 log entries added, 7287 held at the end, 0 cases already sent offered for filing again
  the same without the rule for imported rows: 9000 stores, 8190 log entries added, 6858 held at the end, 253 cases already sent offered for filing again
  the same without the held rule: 9000 stores, 8190 log entries added, 866 held at the end, 2816 cases already sent offered for filing again
one failed read, the file sound afterwards: named at the next launches 1, 1, 1; after Remove: named 0, file on the phone false, marker removed {"day":"2026-12-23","all":true} (1)
filing change made on an older list: held receipt kept true (whole list written instead: false), change saved true
forget waits for its queue, writes refused meanwhile: 36 erases with a write under way: old data back 0, still shown 0, the next save lost 0
  forget at once: 36 erases with a write under way: old data back 24, still shown 16, the next save lost 0
note slot (S-346) through the shared storage: during an unfinished erase kept, with more than 40 unreadable refused; with plain setItem: erased after it was saved, kept
erase cut short (17 by a kill, 2 refused), relaunch, stores loading before, just after and well after the case load starts, then one edit in each store:
  reads wait for the marker and the erase: 57 launches: erased data shown 0, on the phone after one edit in each store 0, an edit not saved 0
  reads do not wait: 57 launches: erased data shown 16, on the phone after one edit in each store 16, an edit not saved 0
  reads wait, and that launch is killed at each step, refused 1-3 times, or cannot open the key list 1, 2 or 4 times: 2349 launches: erased data shown 0, on the phone after one edit in each store 0, an edit not saved 0
  key list not opened at the first call: marker read tried again shown 0 and saved 0 of 38; not tried again shown 32 and saved 32 of 38
first frame, 1,000 cases, storage calls and opened files ahead of the read of preferences (their load before / just after the case load starts): reads wait for the marker: 1 and 0 / 2 and 0; for the whole case load: 5 and 1000 / 5 and 1000
erase started while a store's first read is under way: 10 erases, still shown 0, saved again 0
raw export with one failed read: case records from memory: 18 exports: a case not in the file 0, gone at the next launch 0, of these not named 0, a sent case offered for filing 0
  read from storage: 18 exports: a case not in the file 6, gone at the next launch 12, of these not named 6, a sent case offered for filing 6
after the load: 6000 saves, removals, restores and exports: case keys read from storage 0, given through the shared object 0; a record or a kept text missing from an export or a removal copy 0
marker of an unknown state: writes refused while the export reads: 6 exports, another store's write refused 3, a case lost for the build that knows the marker 0; not refused: 6 exports, another store's write refused 0, a case lost for the build that knows the marker 3
the hold after a removal, no label known:
  clock right; tomorrow or the latest date Gas can read: 4070 removals, 1566 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 387 of 14160
  clock right; only the local day of the removal: 4076 removals, 1711 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 0 of 14160
  clock right; no day: 4043 removals, 1334 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 14160 of 14160
  clock zones; tomorrow or the latest date Gas can read: 4100 removals, 1613 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 339 of 14180
  clock zones; only the local day of the removal: 4105 removals, 1731 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 13 of 14180
  clock zones; no day: 4074 removals, 1344 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 14180 of 14180
  clock wrong; tomorrow or the latest date Gas can read: 4050 removals, 1386 of a sent case: offered for filing again 35; cases logged on the 10 days after: held 8712 of 14210
  clock wrong; only the local day of the removal: 4035 removals, 1462 of a sent case: offered for filing again 121; cases logged on the 10 days after: held 6600 of 14210
  clock wrong; no day: 4038 removals, 1225 of a sent case: offered for filing again 0; cases logged on the 10 days after: held 14210 of 14210
  LIMIT, a sent case given a later date and then lost: 4083 removals, 1547 of a sent case: offered for filing again 65; cases logged on the 10 days after: held 666 of 14150
  LIMIT, the copy added again has a later date than the case had: 4035 removals, 1666 of a sent case: offered for filing again 668; cases logged on the 10 days after: held 388 of 14160
  three removals, the second with a known label, the third with the clock back: 2026-12-22 -> {"day":"2026-12-23","all":true}; 2026-12-24 -> {"day":"2026-12-25","all":true}; 2026-12-20 -> {"day":"2026-12-25","all":true}
moved record, file gone, no error: with the highest number in the marker: 12 losses: named 12, old stores removed on day 30 0, a sent case offered for filing 0 of 6
  without it: 12 losses: named 0, old stores removed on day 30 12, a sent case offered for filing 6 of 6
a removal by Gas cut short twice: 24 double stops, 0 named as unreadable though the first stop was past the empty record; 7 first stops before it, still named
new numbers above the highest moved one: a take-back cut short named as unreadable 0 of 62; numbers used again: 60 of 62
remove stopped: an empty previous copy offered for Restore 0 of 10; when it counts as readable 1 of 10
restore previous: allowed when only a page has the label true; refused when a log entry has it true
purge known by its label: purged entry still in a previous copy false, Restore keeps its previous copy true
  not told: purged entry still in a previous copy true, Restore keeps its previous copy true
marker lost, one record unreadable: moved again false, named 2, B added again held, old stores there after day 30 true
```

What the lines with a rule switched off show:

- **Records removed before `old` is saved** (§5.3): at 11 of 35 kill points a case was missing or named.
- **No held rule** (§6.4): 2,816 cases already sent were offered for filing again, over 9,000 random stores. With it,
  0. Without only the part for imported rows ("Imported from"): 253.
- **Another store's write that does not wait for the case load** (§7.2): 1 of 3 stops left no trace of the unreadable
  case.
- **`forget` that does not wait for the queue** (§7.1): old data came back in 24 of 36 erases.
- **Reads that do not wait for the launch check** (§7.2): after an erase cut short, erased data was shown and saved
  again in 16 of 57 launches. With the rule, 0 of 57, and 0 of 2,349 when that launch was cut short, refused or could
  not open the key list as well.
- **A launch check that is not tried again when the marker could not be read** (§7.2): 32 of 38 launches.
- **A raw export that reads the cases from storage** (§7): 12 of 18 left a case out at the next launch, 6 without a
  trace, and those 6 were offered for filing again. From memory, 0 of 18.
- **An export with a marker of an unknown state that does not refuse writes** (§7): a case was lost in 3 of 6, which
  is each run with a failed read.
- **Remove copying a previous copy only when it can be restored** (the model before the fifth review): a kept text was
  missing from an export or a removal copy 231 times in 6,000 actions. Run once by hand; now 0.

The lead's decisions of 22 December 2026, with and without each rule. "Offered" is a removed case, already sent, that
is offered for filing again; "held" is of the cases logged on the 10 days after a removal:

| Rule | With it | Without it |
|---|---|---|
| The hold ends at a day (§6.4), clock right | 0 of 1,566 offered, 387 of 14,160 held | No day: 0 of 1,334 offered, all 14,160 held |
| The same, moved by time zones | 0 of 1,613 offered, 339 of 14,180 held | Only the day of the removal: 0 of 1,731 offered, 13 held |
| The same, clock wrong by 25 to 40 days (the limit) | 35 of 1,386 offered, 8,712 of 14,210 held | Only the day of the removal: 121 of 1,462 offered, 6,600 held |
| `moved`: a moved record with no text is unreadable (§4.1) | 12 of 12 named; a sent case offered in 0 of 6; old stores kept on day 30 in 12 of 12 | 0 of 12 named, 6 of 6 offered, old stores removed in 12 of 12 |
| New numbers start above `moved` | A take-back cut short is named as unreadable 0 of 62 times | 60 of 62 |
| Remove writes an empty previous copy beside an empty record | 0 of 24 double stops named a removed case | 1 of 18 (run once by hand) |
| An empty previous copy is not one to restore (§6.3) | Offered at 0 of 10 stops | 1 of 10 |
| The writer is told which write is a purge | The purged case is in no previous copy; a Restore from Trash keeps its own | The purged case stays in a previous copy |

"Tomorrow" in `removed.day` is for a flight west across midnight. The random time zones did not hit that case, so this
model does not show what it is worth.

**Two other limits of §6.4,** run on purpose: a sent case given a later date and then lost, 65 of 1,547 offered; every
copy added again with a later date than the case had, 668 of 1,666.

**Not modelled:** iOS itself, the time the launch check costs, a real kill inside a `multiSet`, a real full disk, power loss, `change` on the old
stores (§10), the screens.

## 3. Reviews

Seven reviews. The first five did not pass and each led to a revision. The fourth had three must-fix items and four
notes:

| Finding | Now |
|---|---|
| Recovery copies: one per record, a cap that could drop copies of removed cases; Remove not possible above 40 | One copy per action, 30 days for removals (§4.2); Remove and Erase allowed (§6.2); a kill inside a take-back is stated (§4.1) |
| Records removed before the marker `old` was saved | `old` first (§5.3), kill points in §5.2 |
| A sent case hidden without a label, or removed, could be filed again | One check in the store's own write (§6.4) |
| "Named at every launch until it reads again" was wrong after a read error | Corrected (§6.3) |
| Remove could say a file was gone when iOS had refused the delete | The record is written over first (§7) |
| S-238's new users of the stores were missing | §14: 53 files; `previousRaw` in §2.1 |
| `forget()` did not wait; S-346's note slot went around the lock | §7.1, §7.2 |

The fifth had two (its models are in `../rev/adr-r6a/`, both run again here with the same result):

| Finding | Now |
|---|---|
| After an erase cut short, stores that load at launch read the old data before the erase is finished, and save it again | The launch check: every read waits for the marker and the erase, not for the case load (§7.1, §7.2, §18 step 3) |
| One failed read in the raw export can lose a sound case, and its receipt, without a word | After the load no code reads a case key from storage; one exception, with writes refused (§7, §18 steps 3, 4, 6) |

The sixth (`../rev/adr-r7b/`), on the text after that, found no must-fix item in 100,000 random histories of the
records and 50,000 of the move. The session 6 lead then made the decisions tabled in §2 and took the smaller points of
the fifth and the sixth. **Those last changes were
run in the model by their author.**

The seventh (`../rev/adr-final/`) read that text and had two must-fix items:

| Finding | Now |
|---|---|
| A sent, hidden case comes back from the resident's own case list under a new label and is Ready to file | Rows with a note "Imported from" are held like older-log rows (§6.4). `ownlist.ts` run again: the row carries that note |
| The S-252 repair inside the load never ends on the old stores | It stays in the root layout, after the load (§5.1, §18). `dead.ts` run again: inside the load it hangs, after the load it ends |

After it the lead also dropped three things: the marker's `day` with its daily write (in the reviewer's 40,000 histories
per clock it offered 0 sent cases against 72 without it, only with the clock wrong by weeks, and refused 8,746 case
writes); `repaired`; and Restore from the old stores, with the rule that later builds must pair the same old texts to
the same numbers. The reviewer's type check of the §18 signatures was made before these edits. No reviewer has read the
text after them.

## 4. Findings not taken, or taken in another way

| Finding | Answer |
|---|---|
| A marker state `removing` for the 30-day removal | Not needed: a missing text with no error counts as removed (§8). 10 kill points in the model, nothing left behind |
| Remove the calendar links before any store is emptied | Not needed once Erase empties in memory only: today `startFresh` writes the schedule store empty first (`services/account.ts:170-171`); now its text, with the link names, is there until the keys go |
| Keep the log entry's `at` in the Trash entry, so a purge changes no kept entry | The other choice offered was taken: the result is stated in §10. `restoreFromTrash` places by `place`, and a second rule for the same order would have to agree with it |
| Refuse CSV and older-log rows while a case is unread | Held instead (the other choice offered): the resident can go on, and held is never offered for filing |
| Time 300 page-and-row cases on the web | 200: old stores 1.96 plus the test for room 3.98 is 5.9 million characters, over the web's 5.2 |
| Allow a fixed number of ms | Not set here. The approved limit is "no slower"; the spread of the old runs defines noise, and more is the owner's choice |
| Importing a listed case also sets `filed` | True of `importRow` (`content/acgme/reconcile.ts:135`), but no screen calls it; the row in §13 says so |
| On a full phone, try the move once a day | Not taken: the test for room comes first, so such a launch costs one refused write, not 1,000 files |
| A listed record with no text, no error and no `:previous` was never saved: say nothing | Partly taken after the fourth review: it is not an unreadable case and does not count towards the 40, but Gas says it once (§4.1), because a file lost to a power cut looks the same |

## 5. More rejected alternatives

| Alternative | Why not |
|---|---|
| One store holding everything | One write, but each tick rewrites every case |
| A random id as the key | Works; a number also writes over loose files and gives the move the same keys on each try |
| Trash copies as records of their own | Delete and Restore become two writes again |
| A batch marker or journal | Every batch can already be run again (§10) |
| Join two records later when their labels meet | Needs a two-record write and a repair for no visible gain |
| Drop an unreadable store and move the rest | Would turn a damaged log into an empty one |
| Pad with a field in the record | Trailing spaces do it with no change to the type |
| Settle differing values during the move | The move could then change a count or a filed case |

`ops/design/RELEASE-2.md` asked for a SQLite prototype to compare. None was made, because D-118 approved one key per
case and each batch here can be run again.

## 6. Files that only read the stores (§14 of the note, 20)

P = pages, L = log, T = Trash, F = filing; small letters: read only.

`app/(tabs)/log/index` l, `app/(tabs)/or/index` p, `app/case/[id]` p, `app/my-checklists/[id]` p,
`app/my-checklists/index` p, `app/weekly-review` pl, `components/shell/NativeShellTabs.ios` pl,
`features/ChecklistVersions` p, `features/Discovery` pl, `features/EntryNote` pl, `features/ExportCases` lf,
`features/FilingReminder` plf, `features/filing/useCurrentFilings` lf, `features/filing/useFilingReviews` p,
`features/log/QuickLog` f, `features/log/Receipt` f, `features/log/useGivenLog` pl, `features/welcome/FirstRunSheet`
l, `features/welcome/WelcomeDemo` pl, `services/scheduleFeed` l
