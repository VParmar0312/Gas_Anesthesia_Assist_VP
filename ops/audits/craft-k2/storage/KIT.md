# K2 kit, folder storage: filing and storage correctness

Rows: S-743, S-744, S-747, S-797, S-439, S-563, S-508, S-577, S-666. One fault with no row yet (N-1).
Read against k1-r at 21d48c0a. Nothing in a worktree was changed. All data is synthetic.

## Run

One script at a time:

    cd expo
    npx tsx --test ../ops/audits/craft-k2/storage/s577-list-note.test.ts

The random run (prints, does not assert): `npx tsx .../k2/storage/fuzz-answers.ts 3000`

The trial cures are in `trial.noindex/expo` (a copy of the code) and as a diff in `cures/trial.diff`.
`zsh .../k2/storage/trial.noindex/run.sh [part of a name]` runs the same scripts against the trial.
The trial is proof that the rules work, not finished code: no lint, no type check, no web export was run on it.

## Rows

| Row | Script | Today | On the trial | Severity | Rule |
|---|---|---|---|---|---|
| S-743 | s743-s744-s747-unreadable (1, 2) | RED | green | 4 by the scale (row: 3); very rare | A label known only from an unreadable record is not proof that the case was sent: its log entry stays, but its page is still asked |
| S-744 | same (3) | RED | green | 4 by the scale (row: 2 to 3); very rare | A page that first meets a file's entry at launch is asked for the class or band that the two say otherwise |
| S-747 | same (4, 5) | RED | green, but breaks one pinned assertion | 3 (row: 2); very rare | Of a sent or filed case, the copy that was sent takes the place in the log |
| N-1, no row | new-second-copy-hidden | RED | green | 3, rare | What was written on the copy that a lower record hides goes on the page that is shown |
| S-797 | s797-refused-restore (4) | RED | green | 3 (row: 2) | A list is unreadable only when it has an error and is not `sound` |
| S-577 | s577-list-note (2) | RED | green | 1, errs low | unsureCases skips a field that the list's note calls answered |
| S-439 | s439-owed-after-erase (6) | 3 RED, 3 green | green | 4 by the scale for one path (row: 2) | Before the pages go, each log and Trash row not sent gets what its page still asked, or the "May not have been answered" note when the page cannot be read |
| S-666 | s666-pressed-ends (2), s666-3-list-words | (1), (2) RED; (3) as the row says | (1), (2) green | (2) 3, (1) 2, (3) 1 | A pressed mark never holds a case that is here, and is never left out of a backup |
| S-563 | s563-killed-delete (16) | GREEN | green | 1 | Cured already; may close |
| S-508 | s508-leftovers (6) | GREEN | green | 2 | Cured already; may close |

## What the scripts show

- S-439 (3) is the worst: old stores, pages unreadable, Reset. The case is then Ready to file with ASA 2 and the adult band
  that nobody gave. Reset with sound pages is cured on both back ends. Repeat is right as it is (pinned by S-376).
  The state "while the pages load" was not reached: loading any case list loads all four. Only "cannot be read" was shown.
- S-797 needs a tap on "Restore previous" and one on Confirm, for a store with no previous copy. The script does it to every store at
  once. One store at a time (run by the check), for 14 of the stores on the case records: the backup file is made, the page says a list was
  left out, and a full restore is refused. The old stores add the four case lists, and a restore is refused there too. No backup can be made only on the old stores, after it was refused for the case log.
  On the case records "Cannot be counted" shows only after ACGME totals, preferences or the v1 case log.
- S-563: the stop does leave the fault on the disk (2 of the stops in each case); the next launch mends it (finishLogged). Two other stops
  in each case leave the case in the log and in Trash after the launch. The script allows that; the row's close test does not name it.
- S-508: the three tests of (1) are green on every older commit tried (before 846d0db5 and 52b76458), so they do not show that the fault is
  cured. (2), (4) and the random run are red before 846d0db5.
  3,000 random orders, no leftover. In 161 a sent case's page stays logged with no entry; that is kept on purpose (D-13).
- Random run of answers, on the code of today, 3,000 orders and 1,981 damaged launches: an ASA class nobody gave on the page 69,
  in the log 56; an age band nobody gave on the page 105, in the log 87; the resident's class replaced 67; typed words lost 6; an answer gone with no word in the history 3.
  On the trial, 6,000 orders: 1 left (damage, log file, delete, plans file, Restore, type, log file, mend).

## N-1: typed text lost (needs a row)

A logged case cannot be read; its page and entry come back from files; the resident types a note; the record reads again.
The first record is shown, the second with the note is set aside (`twice`) and named as unreadable, with Remove as its only way
out. Cause: services/caseRecords.ts leaves the higher record out of the lists, so onePage never sees two pages.
The trial is not safe as it stands (shown by the check): the second record stays, so the join runs at every launch. If the resident later
deletes the typed words, the next launch puts them back. Join once, then settle the second record; test that a deleted word stays gone.

## Order

1. S-577 (content/caseWorkspace.ts, content/acgme/caseModel.ts). First, for S-439 writes the same note.
2. S-743, then N-1, S-744, S-747 (all services/workspaceLog.ts; one commit each, one after the other).
3. S-439 (services/caseRecords.ts, services/logTrash.ts, features/CaseList.tsx).
4. S-797 (services/store.ts and its readers), then S-666 (services/filingRestore.ts, services/backup.ts).
5. Close S-563 and S-508 with their scripts moved to expo/tests.

Same file: workspaceLog.ts S-743, S-744, S-747, N-1; caseRecords.ts S-743, N-1, S-439; oneSet.ts S-747 and the history part of N-1;
backup.ts and filingRestore.ts S-797, S-666.
With `k2/rules`: workspaceLog.ts and logTrash.ts S-459 (S-459 (3) and S-743 change the same line of meetsTrash; the two trials do not
apply together there, but both rules can stand); caseWorkspace.ts S-577 and S-459 (5); useProgressLog.ts S-797 and S-791, and milestones.ts
once S-797 is finished.

## Pinned assertions that a cure meets (program §4.4)

- S-747: tests/restore-orders-s614.test.ts, "S-687: the answers of a deleted case are asked again...", its last assertion, wants the
  file's entry (`row(A)`) for a sent case. The row asks for the opposite. The table procedure is needed. It is also the open owner
  question GAS2-S9-12 (ops/OWNER-REVIEW.md), whose default is that the log entry stays: ask it there, not as a new question.
- S-797: tests/log-truth-s376.test.ts "S-376, S-377" pins the text `workspaceStore.snapshot().error ? unsureCases(log)` in backup.ts.
- S-797: `snapshot().error` must keep its reason (tests/case-change.test.ts S-348). Clearing it was tried and fails there.
- S-743: a first trial that trusted only the filing record failed two S-456 tests; the rule must use the hidden label.

After the final trial edit to workspaceLog.ts, seven nearest files were run: old-backups-s585, one-set-s356, one-set-ends-s534,
restored-case-s487 and case-records pass; restore-orders-s614 and log-truth-s376 fail only as listed above. Eleven more passed on an
earlier state of the trial and were not run again. filing-restart-s5c and one S-183 test could not run in the copy (missing helper,
react-dom). The full suite was not run.

## S-797: readers

About 40 places read `error`. The trial changed the backup, the restore, maybeSent, about.tsx, useProgressLog and ProgressView.
Still to change: services/milestones.ts, the board, Today (case log), Log, Plan, the case page, the filing page and others.
Shorter: let `useStore` and `useStoreSelect` give no error for a sound store, and let only Storage recovery read the reason. Not tried.
