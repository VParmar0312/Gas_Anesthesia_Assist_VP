# K1 recovery on 1 January 2027

The coding service stopped. GitHub still had bda6a443 on claude/craft-k1-lead and e7eed67e on main. The lead contains local main
(8863ec63). The other two branches are unfinished. Review K1 here before moving main. Keep the K2 filing work separate until then.

## Where the work survived

On this Mac, R is `scratch/ultracode/nx.noindex/rev/restart.SUIG6nhy`. Keep it private. Do not commit or upload it.
R/backup has a Git bundle including the stash, the worktree list and the patches. Of 24 worktrees, 14 had changes to
210 tracked files and one untracked test. R/save.py checked the bundle in a separate repository and replayed the staged
and unstaged changes against each original commit, comparing file contents. Check the copies with
`(cd "$R/backup" && shasum -a 256 -c SHA256SUMS)`. Keep the originals too. Do not change k1-old.

For a trial, use a new checkout at the named commit from R/backup/index.json. Apply that tree's staged.patch with
`git apply --index`, then unstaged.patch without --index, skipping empty patches. Copy untracked files to their relative paths.
Do not run a whole-tree merge. The following worktrees are under `scratch/ultracode/wt/`.

| Order | What to recover | Why it waits |
|---|---|---|
| 1. Ages and weights, T-K1.1 | Apply the Expo diff e7eed67e..af7fb334, the S-817 stepchild change in parsePlan.ts from af7fb334..4b750f4b, then the k1-join working diff against 49e3e170, including staged work. R/ages-as-found.patch is the isolated result at bda6a443. | S-996. Set s5 in `scratch/ultracode/nx.noindex/rev/k1num7.vTHH/w` had 85 wrong ages on 3,311 synthetic lines previously read correctly. Check all six sets, pins, timing and S-654. |
| 2. Names, T-K1.2 to T-K1.5 | Take the rest of the Expo and Supabase changes in af7fb334..4b750f4b and the k1-names diff against 419e493b. Include the untracked names-k1-n6.test.ts. | Check the saved full name exception (D-154), repeat redaction (S-783), outgoing messages and per-word controls (S-963). E-33c failed in a saved run, 1,543 of 1,544 passed. Regenerate locally and retest (S-997). No deployment (D-166). |
| 3. Techniques and long pastes | k1-words at 0bf8e4de against 419e493b | Needs the ages change too. Test the combined path (S-903, S-986). Keep the original speed assertions. |
| 4. Case edits | k1-page diff against 419e493b, including the index | S-760, S-1000. Check conflicts after the first edit and discarded text past character 300. |
| 5. Two patients | k1-two working diff against 419e493b | S-985. A saved trial retained fields on 31 of 900 lines. k1-last is a trial only. |

Then finish S-815, S-984, S-963 and the remaining K1 rows. Compare actual input, stored case, calculator and exported text on synthetic data.
Review on the SE and 17 Pro, run both engines, review the combined diff and recheck the ledger before preparing build-a.
Only the owner builds or publishes. D-166 keeps remote evaluation on hold.

## Starting evidence

At bda6a443 the legacy gate passed 13 of 13 with 5,052 unit tests, 208 browser tests, 20 journeys and no stops.
The privacy benchmark caught 252 of 252 with no false positives. The release tool had 28 passing tests.
GitHub Verify app passed (run 53167647024). Logs are in R. No clinical values changed.

The local audit found 10 moderate and 6 high issues. In addition to S-848, the January lockfile check found
js-yaml 4.3.2 under Expo tooling and ESLint, node-forge 1.4.5 under Expo CLI and code signing, and ws 7.5.14 under
React Native, Metro and developer tooling. The first versions outside the individual reported ranges are 4.3.3,
1.5.0 and 7.5.16 respectively. These are candidates only. Test a compatible lockfile, check the export for reachable
code, and follow the native runtime rule before changing dependencies (S-999). No dependency was changed.
