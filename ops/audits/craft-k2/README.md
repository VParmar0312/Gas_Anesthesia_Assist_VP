# Session K2 (filing, storage, two tool rows): prepared on 31 December 2026

Read against 21d48c0a by three agents, checked by a fourth. No app code was changed.

- `filing/KIT.md`, `storage/KIT.md`, `rules/KIT.md`: for each row what happens today, the cause with file and line, the smallest rule, what it could break, the close test.
- The scripts beside them show the fault: red today, green once cured. Run one from `expo/`: `npx tsx --test ../ops/audits/craft-k2/storage/s797-refused-restore.test.ts`.
- `*.patch`, `cures/trial.diff`, `all-cures.diff`: trial cures. They prove the rules; they are not finished code (no typecheck, lint or full suite was run on them). N-1's (S-925) is not safe as it stands.
- `s888-split.md`: the 135 items of S-888 and the 13 rows they went to (S-912 to S-924).

Order: `rules` S-482 (guards) first; then S-577, S-743, S-925, S-744; S-439; S-797, S-666; S-459, S-791. Beside them, in other files: S-762, S-520, S-676, S-742.
S-459 (3) and S-743 change the same line of `meetsTrash` in `services/workspaceLog.ts`: build them in one tree.
Waiting: S-519 for the owner (GAS2-S6-7); S-747 for GAS2-S9-12; S-666 (3) for the words of ACGME's empty list; S-524 for a simulator; S-822 for its source.
Two pinned tests change by the program's section 4.4: `tests/dates-load-u38.test.ts:343` (S-742) and `tests/lock-undo-counts-s173.test.ts:139` (S-791).

## Built early, on `claude/craft-k2` (31 December 2026)

Filing and tool rows: S-762, S-520, S-676, S-742 (612bad1c). Two readers passed it. For whoever takes it to `main`:
- Three conditions of S-762 are right but no test fails without them: a nameless field that is switched off (`!isOff(x)` in `unsent`, `fillScript.ts`), an optional blank one at the press
  (`f.value !== null`, `submitGate.ts`), and `by` and `offer` cleared in `matchCard.ts`. Add one switched-off and one blank nameless field to the first S-762 browser test.
- On an airway, line or monitor row the card of S-762 also shows "Change in Gas", which cannot help there.
- Look at the real form first for radio buttons that alone have names: Gas would then stop at every case.
- The time a form was left (`leftAt`) is lost by Reset ACGME filing status and by a restore of an older receipt that says more; the count then errs as before S-520.

Storage rows, joined on the same branch: S-482, S-577, S-743, S-925, S-744, S-439, S-797, S-666 (parts 1 and 2), S-459 (parts 3, 5 and 6), S-791, S-508, S-563. The code reader passed it. The data reader asked
for changes to one line of `doubtOnRows` (`services/logTrash.ts`), which took the copy of the pages before their last change as an answer. The line is gone: a Trash entry keeps its own values and
asks where the copy says otherwise, one question more in a very rare case. Two tests of this unit that pinned the guess were rewritten. Neither the final cure nor its tests were read by somebody else yet. Not seen on a simulator.

What the data reader leaves:
- Severity 2 to 4, older in effect, disclosed by the builder, needs the lead's ruling (S-439, old stores): on a deleted case's page the resident answers ASA 4 and corrects it to 3 as the very last change. The pages then cannot be read; Reset; restore from Trash. The case is ready to file with 4 and no note (old code: ready with 2, also wrong, also no note). In 35,000 random orders 37 ended ready with an earlier ASA class and 2 with an earlier band. My view: the page changed after the copy was made, so an answer taken from the copy could carry the doubt note at the cost of one tap. That touches the ruling 'never asked twice', so it is the lead's to decide.
- Severity 2, older (old stores): Gas closed between the Trash write and the log write of a delete, then a Reset of unreadable pages. The case is in the log with its question and also in Trash with a placeholder class and band and no note. Both versions do this; the log entry is right.
- Severity 2, older by design (S-343, S-518): after a Reset with no readable page and no readable copy, a case marked 'May not have been answered' is not ready to file but still counts in Progress. Both versions count it.
- Severity 1 to 2, by design of S-744: after a damaged record reads again, an ASA class or band is asked again when only one of the two copies was ever answered. The other value is named in the page's history. The old code showed the placeholder as the answer, which was worse.
- Severity 2 (S-791): when the change that was lost with the damaged record was an answer, for example a band changed to 3 to <12 years, and an older log file is restored, that case counts under the older minimum and no word is said. The report and KIT.md name this only for the date.

What the code reader leaves:
- Severity 2, tests only, best added before the commit: eight rules of this unit have no test that goes red when the rule is removed. The code is right for the ones I probed. (1) services/logTrash.ts owing(): the tookMark(t) part of the S-459 (6) line, which with the filing record unreadable keeps a possibly sent Trash entry from taking page edits (D-13). (2) content/storedCase.ts missingFrom: a Trash entry counts as here only when the record itself reads (`reads && deleted.has`); this is half of the cure of the second S-791 finding. (3) the same function: the line for a record with no log or Trash entry (`if (!hasRow(known)) return !reads`). (4) the same function: the comparison of filedAt and sentAt in told(), and its `reads ||`. (5) mayBeFiledSince: the date test, for a case dated earlier but filed this week. (6) content/oneSet.ts meet(): the `late` exception, which keeps an answered page from being asked again when a log file with 'May not have been answered' arrives. (7) services/workspaceLog.ts withAside: filedAt carried from the second record. (8) doubtOnRows: the welcome sample is left out.
- Severity 3 to 4, older and pinned by tests/filing-mark-s655.test.ts:161, read in the code and not run: services/filingRestore.ts receiveGone. A case is in the log here with no filing state, and a full backup has the same case held and pressed only among its receipts (the case is in Trash there). It becomes ready with the mark, not held. receiveFilings now holds it. The builder already asks the lead about this.
- Severity 3, rare, much better than before this unit: on the old stores a deleted case is answered ASA 4 and then ASA 3 on its page, and the ASA 3 is the last change and cannot be read. After Reset the Trash entry keeps 4 with no word on the class. Restored from Trash, only the age band is asked, so the case can be filed with the earlier answer. The builder already asks the lead about this.
- Severity 2, new with S-666 (2) and following the rule of S-488: a full backup that carries the pressed mark of a case only in Trash (or emptied from it), restored on a phone that does not know that label, holds every unsent case there that came from the older log. In my run two ready cases became held, from 'older'; before this unit they stayed ready. On a new phone nothing differs, because every restored case is held anyway.
- Severity 1: an unreadable case that comes back from an older log file still unfinished has no word under Pace on Today any more. Progress still names it ('1 saved case doesn't count yet'). Any other unfinished case is treated the same way on Today.
- From the last read, older (both versions), severity 4, very rare, old stores: a logged case whose page still asks class and band; the log cannot be read; the page is deleted; the log reads again, and the row
  is ready to file with placeholders nobody gave.
- From the last read, older, severity 4 in effect, very rare: ASA 4 is the very last change on a deleted case's page and the pages cannot be read: after Reset and Restore it is ready with ASA 2, because the copy says 2 too.
  Asking for every such entry would close it; that is one question per case.
