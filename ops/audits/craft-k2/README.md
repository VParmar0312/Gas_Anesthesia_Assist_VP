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
