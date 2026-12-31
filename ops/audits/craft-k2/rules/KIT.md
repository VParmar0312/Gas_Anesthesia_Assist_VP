# K2: S-459, S-482, S-791, S-676, S-742

Read against commit 21d48c0a (`scratch/ultracode/wt/k1-r`). Nothing in the repository was changed. Synthetic data only.

## Run it

From `scratch/ultracode/k2/rules`:

```sh
zsh run.sh s459.test.ts          # today's code: 6 pass, 3 fail (the open parts 3, 5, 6)
zsh run.sh s791.test.ts          # 5 pass, 4 fail
zsh run.sh s676.test.ts          # 3 pass, 1 fail
zsh run.sh s742-static.test.ts   # 2 pass, 1 fail; prints the list of tall option sets
zsh run.sh s482-guards.test.ts   # 15 pass: no fault today
zsh run.sh <file> <path to another expo/>   # the same script against a copy
```

`cure-s459.patch`, `cure-s791.patch`, `cure-s676.patch`, `cure-s742.patch`: trials, each checked with `git apply --check` on
21d48c0a. With its patch each script is all green. They are trials, not finished work: tsc, eslint and the full suite were
not run on them. The copy they were made in is deleted.

Together the four patches leave all five scripts green.

`mutants.py` puts 27 faults into a copy one at a time. It needs a copy at `trial.noindex/expo` (rsync of `expo/` and
`scripts/`, then `cp -Rc` of node_modules). `mutants.out`, `rest.out`: which of today's tests fails. `guards.out`: the drafts.

## The rows

| Row | Fault today | Severity | Smallest rule | Files |
|---|---|---|---|---|
| S-459 | (1), (2), (4) no longer happen. (3), (5), (6) do | 4 for (5), 3 for (3) and (6) | (3) A Trash entry that never met this page, and was not sent, meets it as two backups do: a class or band that differs is asked. (5) No one-tap chip while the page asks to check Emergency. (6) While the filing record cannot be read, an entry whose own delete took the page's logged mark counts as unsent | services/workspaceLog.ts, services/logTrash.ts, features/log/toFinish.ts, content/caseWorkspace.ts, and the chips' callers |
| S-482 | None. Every rule is right; 16 of 27 faults put back pass today's tests | 3 as written; nothing is wrong today | Add the 15 drafts | a new test file only |
| S-791 | Yes: "1 case not counted" beside counts that are whole (totals part already done) | 3, not 4 | A count is short only by a case that is not in the log or Trash with the same label and date, and a week only by one that may be of that week | content/storedCase.ts, features/log/useProgressLog.ts, app/(tabs)/today/index.tsx, app/weekly-review.tsx, services/milestones.ts |
| S-676 | Yes, on 2 of 51 tools: `body` ("+2") and `hemodynamics` (M&M twice) | 1 | Tool lines use `citeNames`; the reader of saved notes also knows the old wording | content/toolLive.ts |
| S-742 | Yes, from the code; not proved on a screen | 2, not 4 | Of a set taller than 40% of the window, bring the tapped option into view | features/ToolPanel.tsx, components/ui/Choice.tsx |

## Order

1. S-482, so that the guards stand before S-459 changes the same rules.
2. S-459: (3) and (6), then (5), which needs the page passed to both chip callers.
3. S-791.
4. S-676, then S-742.

Same file as `k2/storage`: S-459 with S-743, S-744, S-747 (`workspaceLog.ts`; S-459 (3) and S-743 on the same line of `meetsTrash`), with
S-439 (`logTrash.ts`) and with S-577 (`caseWorkspace.ts`); S-791 with S-797 (`useProgressLog.ts`, `milestones.ts`).

Same file: S-459 (5) and S-791 both touch `app/weekly-review.tsx`. S-676 and S-742 share no file, but both change what the
tray on `body` looks like, so look at them in one browser run. S-482 tests the code S-459 changes (`workspaceLog.ts`,
`logTrash.ts`).

## S-482: each rule and its test

"Draft" is a test in `s482-guards.test.ts`, seen red with that fault put back. Suites were run one by one until one failed, so a
rule may have more tests than the one named. "None" means none of the 51 suites nearest to the case change failed.

| Rule | Fault put back | Test today | Draft |
|---|---|---|---|
| old stores: change() waits for the load | `load-old` in caseChange.ts | `board-transfer`: "W-02a: moving a board line keeps the label, date, missing answers and matched checklist" | yes |
| case records: change() waits for the load | `load-records` in caseRecords.ts | None | yes |
| a list stays in doubt until its repair is saved | `doubt-early` in caseChange.ts | None | yes |
| the same, list by list (a refused manifest keeps the doubt) | `doubt-list` in caseChange.ts | None | yes |
| the repair ends with a manifest write | `doubt-manifest` in caseChange.ts | None | yes |
| the next change first repairs the lists in doubt | `doubt-none` in caseChange.ts | None | yes |
| old stores: the receipt before the case it holds back | `order-receipt` in caseChange.ts | None | yes |
| the same in Restore from Trash | `order-restore` in caseChange.ts | None | yes |
| no change to a list that could not be read | `know-changed` in caseChange.ts | `case-change`: "S-348: on the old stores, a list that cannot be read stops only an action that needs it" | no |
| editing: refused while the pages cannot be read | `know-edit-pages` in workspaceLog.ts | None | yes |
| editing: a logged case is refused while the log cannot be read | `know-edit-log` in workspaceLog.ts | None | yes |
| Restore from Trash: refused while the pages or the log cannot be read | `know-restore` in logTrash.ts | None | yes |
| Delete: the same | `know-delete` in logTrash.ts | `case-change`: "S-348: on the old stores, a list that cannot be read stops only an action that needs it" | yes |
| the board, Move to Plan: refused while the log cannot be read | `know-board-move` in boardTransfer.ts | None | yes |
| the board, Log: refused while the pages cannot be read | `know-board-log` in boardTransfer.ts | None | yes |
| words and spellings: refused while the filing record or the pages cannot be read | `know-words` in workspaceLog.ts | `acgme-spelling`: "S-358, old stores: with the case pages or the filing record unreadable, nothing is written" | yes |
| On ACGME already: refused while the filing record cannot be read | `know-byword` in filingAttempt.ts | None | not needed (below) |
| the same for a list's repeats | `know-listed` in filingAttempt.ts | None | yes |
| Submit with answers from the page: refused while a list it needs cannot be read | `know-tap` in filingAttempt.ts | None | yes |
| a log backup marks the page of each row it adds | `marks-rows` in workspaceLog.ts | `restored-case-s487`: "S-487: a deleted case comes back from its backups as Removed from log, in both orders, also onc..." | yes |
| a plans backup marks a page whose row is here | `marks-pages` in workspaceLog.ts | `log-truth-s376`: "S-456: a sent case's row comes back from a backup as it was filed, and its page is never asked ..." | yes |
| Restore previous filing status: held wins over the older 'ready' | `held-previous` in filingRestore.ts | `filing-held-s238`: "S-238: Reset ACGME filing status, and Restore previous, leave 0 ready" | yes |
| the same: with the record unreadable every case not sent is held | `held-none` in filingRestore.ts | `filing-held-s238`: "S-238: Reset ACGME filing status, and Restore previous, leave 0 ready" | yes |
| page and row stay as they are while the filing record cannot be read | `instep-filing` in caseChange.ts | None | yes |
| a row that changes on its way to Trash changes in the log first | `moved-row` in caseChange.ts | `case-change`: "S-348: on the old stores, a row that takes its page's open question to Trash is the same in bot..." | no |
| a change that throws stops no later one | `queue-throw` in caseChange.ts | `case-change`: "S-348: a change runs once, sees every change asked for before it, and one that throws changes n..." | yes |
| a refused change puts back the lists already written | `put-back` in caseChange.ts | `case-change`: "S-348: a batch refused part of the way says how many cases were saved; the old stores save all ..." | no |

"A list stays in doubt" (4 faults): since S-597 the store puts a refused text back itself. In the existing tests, which
refuse every pair of steps, no list was ever marked in doubt. The draft uses a storage that also refuses the put-back. The rule
is a second lock: keep it and guard it, or remove it. It must not be half kept.

"On ACGME already": its own check can go without any effect, because `caseChange.ts:162` refuses a change to a list that could not
be read. No draft.

## Notes for the builder

- S-459 (5): `tests/dates-load-u38.test.ts` pins the text of the `<FinishChips>` call and `finishRow(entry, names)`. The patch
  covers `finishRow` only; the callers (`LogLists.tsx`, `FinishChips.tsx`, `weekly-review.tsx`) still have to pass the page.
- S-459 (3): an entry deleted by an old build has no page id, so it asks again too when class or band differ.
- S-791: its trial breaks a pinned text, `{short}` in `app/weekly-review.tsx` (`tests/lock-undo-counts-s173.test.ts:139`). S-742: its trial
  breaks the pinned end of Choice's options (`tests/dates-load-u38.test.ts:343`). Both need the program's section 4.4 (found by the check).
- S-791: the date of a damaged record is that of its previous copy. If its very last save changed the date into this week, the
  week's count is short and does not say so. The other counts still do.
- S-791: `notInFile` in backup, CSV and case-list exports counts the same way ("1 case could not be read and is not in this
  file" for a repeat). The patch leaves those; `missingFrom` would serve them too.
- S-676: the source of `body` gets longer, so its tray gets taller, up to its 40% cap. The once-only check on notes
  (`lineOnNotes`) does not see an old line as the new one, so the same result can be added once more after the update.
- S-742: heights are estimates. At normal text 7 sets are too tall (the tallest, `ebv`, about 343 pt); at the largest text 85
  of 88, many of them Yes or No under a long question. There about ten single options look taller than the room above the
  tray, so "whole above the tray" cannot hold for them: the close test should say "whole, or from its first line".
- Seen while reading, not proved further: with the pages unreadable (old stores), Save on the confirm sheet changes an ASA class
  in the log only. Editing from the page is refused in the same state.
