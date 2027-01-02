# K1's measuring kit: typed lines, old code against new

Made on 31 December 2026 for session K1 (typed text and privacy). Every line and name in it is invented.

- `RULES.md`: what an agent of K1 keeps to. `unit.js`: the workflow of one unit (build, two reads by others, mend, read again).
- `names/`: what is kept or taken out of a line. `numbers/`: ages, weights, bands, techniques. Each `baseline.md` holds the figures of the old code (95956b0e) and how to run it.
- `*-report.json`: for each row its cause with file and line, and the rule the kit's maker suggests.
- The sets are not in the repository. `names/gen.ts` with `names/rows.ts`, and `numbers/make-sets.ts` with `numbers/make-rows.ts`, make them again.
- The held-out set is for a reader: counts only, once for a unit. Never read its lines and never tune a rule on it.
- From the repository root, `node ops/audits/craft-k1/kit/case-replay.cjs [checkout]` checks one case through edits, backup, restore and prepared messages, then the second reader's examples. Omit the argument to test this checkout. It uses the chosen app's installed packages. It sends nothing. A failure exits 1. See the last review in `ops/audits/craft-k1/recovery.md`.
- The scripts expect the old code in a worktree at `scratch/ultracode/wt/k1-old` (95956b0e, with its `node_modules`) and themselves at `scratch/ultracode/k1/kit`; change the paths at their heads for another place.

What the kit does not see, found by readers with lines of their own: a surname that is also a clinical word; a duration in weeks before a bare age; a relative without an age beside a duration.
A unit is judged on both: the kit's counts, and a reader's own generator.
