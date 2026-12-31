# K2 filing kit: S-657, S-762, S-520, S-524, S-519

Read and run against `wt/k1-r` at 21d48c0a. Nothing in a worktree was changed. Synthetic data, mock host only.

## How to run

```sh
cd expo
K=../ops/audits/craft-k2/filing
npx tsx --test $K/s657-switched-off.test.ts            # green today: the fault is gone
npx tsx --test $K/s762-no-name.test.ts                 # today 4 red, 2 green
npx tsx --test $K/s520-found-on-the-list.test.ts       # today 4 red, 1 green
npx tsx --test $K/s524-trusted-events.test.ts          # green today: a check, not a fault
npx tsx --test $K/s519-older-by-word.test.ts           # answer (a): green today
ANSWER=b npx tsx --test $K/s519-older-by-word.test.ts  # answer (b): today 1 red, 1 green
```

`page.ts` is a small hand-written page: it runs Gas's real fill, structure and submit scripts on the mock's real form and posts to
the real mock server by the browser's rule (by name, without what is switched off). It is not a browser. The browser tests stay the
real check, and none was run here. The scripts import the checkout they stand in.

The three `trial-*.patch` files pass `git apply --check` on 21d48c0a. In a scratch copy (deleted since) S-762 and S-520 together turned
their scripts green, and 25 neighbouring test files passed (300 tests). S-519 (b) turned its script green; of every test file that
names the older log or progress, six failed, each because the copy lacked the repository's `scripts` folder.
Not run on the trials: tsc, eslint, the full suite, e2e.

## The rows

| Row | On today's code | Severity | Cause | Smallest rule | Files | Can the cure make a case read "filed" that ACGME did not show? |
|---|---|---|---|---|---|---|
| S-657 | Does not happen: green. Red on the commit before `fcb415d4` (S-698) | 4 by the scale (row says 3); gone for a value Gas fills. Still there when the list already holds Gas's value (third test) | was: `matchCard` compared the value only | none for the row: close it, citing S-698, only once what is left has a row of its own | none | No change |
| S-762 | Red: All 11 match, one submit, the entry lacks the field, Gas says filed | 4 (row says 3); whether the real form has such a field is unknown | `fillScript.ts:270` `lost` asks only what is switched off; `submitGate.ts:56` the same; `matchCard.ts:174` compares the value | A value counts as a match only if the form that Gas presses would send that field: it has a name and stands in that form | `fillScript.ts`, `matchCard.ts`, `submitGate.ts` | No. It only takes matches away |
| S-520 | (1) red, no app code gets there. (2) red: 3,234 of 13,552 generated cases counted twice | (1) 1. (2) 3 (row says 1): a wrong count, but rare | (1) `filingStatus.ts:126` writes over "imported". (2) `filingStatus.ts:156` drops `heldAt`; `startingTotals.ts:52` never asks it | Keep "imported" and put the saved values in `asFound`; keep the time a form was left as `leftAt`, and add 0 when it is not after the cutoff | `filingStatus.ts`, `startingTotals.ts` | No. The list read is as it was |
| S-524 | Green: the page's own pick and tick bring no offer and no reading, a finger's bring both | 3 only if it fails on a phone; no fault known | `fillScript.ts` `clicked`, the change listener and `chose` ask `isTrusted` | none: run the simulator half | none | No change |
| S-519 | (a) green, (b) red | 3 | `content/cases.ts:171` counts every row with a `legacyId`; `progressLog` leaves it as stored | (a) none, record it. (b) an older copy on ACGME by the resident's word counts only once it is finished | (b) `content/cases.ts` | No. It touches counts, not filing |

## Notes for the builder

**S-657.** The switched-off list and the switched-off option are both To check and Submit gives no script; switched off after the card,
the press stops; switched on, it is sent with its value. The browser version is S-698's in `filing-stuck.e2e.ts`.
Left over, as S-698 built it on purpose: ACGME's own value in a switched-off list, equal to Gas's, is a plain match, and the mock's entry
lacks it (third test). Only the real form can say whether ACGME keeps it. Do not show it as "the page's own": that would stop
Submit all at every such case. Put it, and the row's worry that a site sends such a value another way, on the row that waits for the
real form (S-658 (4) and (8) wait there already).

**S-762.** Trial: `trial-s762.patch` (26 lines). One reply list, `unsent`; the reason goes through its own words, not "switched off".
- The press must ask again (`submitGate.ts`): a page can redraw a field after the card. The sixth test holds that.
- A form where no field on screen has a name is one that the page's own script sends. Gas cannot tell what goes, so it says nothing, as today.
- The danger is a false stop: a date or list widget can show a nameless field and send a hidden one. Gas would then never
  press Submit on such a form. The way out: Submit on ACGME's page, then Gas finds the case on the list. Look for this first
  on the real form.
- The rule also takes a field outside the form; the row does not ask for it, the fault is the same.
- Kill tests: without the fill check, tests 1 to 3 and 6 go red; without the press check, 6. Not run as kills here.
- `s762.e2e.draft.ts` is a browser test, not run.

**S-520.** Trial: `trial-s520.patch` (14 lines).
- `asFound` exists already and `currentFilings` prefers it, so a saved case still turns to changed and back; the test in
  `reconcile.test.ts` stays as it is.
- `leftAt` is a new optional key. Receipts and backups without it stay valid; an older Gas ignores it. A receipt already
  "filed" has lost the time for good.
- Corrected by the check: "0 counted twice" is true of a case found on the list. One left before the cutoff and then marked "Already on
  ACGME" after it (`byWord`) still adds 1 once re-dated, with the trial too: `saidOnAcgme` drops the time. Keep `leftAt` there as well.
- Only a form left counts. A case held after a restore, a reset, the older log or the board keeps today's rule: its `heldAt` says
  nothing of when it went to ACGME. "Not on ACGME" takes the time away.
- While it is still looked for, such a case also adds 0 now (it added 1), so the count does not fall when it is found.
- It errs low: a case dated after the as-of day whose form was left before the cutoff adds 0, though it may have been typed later.

**S-524.** Simulator steps. `sim:metro` starts its own mock on 8137, so start the two parts by hand:
1. `AFTER_S=25 npx tsx $K/mock-page-sets.ts` (from `expo`; serves 127.0.0.1:8137, other names).
2. `EXPO_PUBLIC_ACGME_MOCK_ORIGIN=http://127.0.0.1:8137 APP_VARIANT=development EAS_BUILD_PROFILE=development npx expo start --dev-client --clear`
3. Open a synthetic case with site "Main OR", attending "Attending A" and an arterial line in filing. Touch nothing on ACGME's page.
4. After 25 seconds the page says "THE PAGE SET Site, Attending and Access A by itself." Expect: the card does not change.
5. Tap Read the page again. Expect: no "Use ACGME's spelling", Submit shut, `curl 127.0.0.1:8137/mock/state` says 0 submits.
6. Pick another attending by hand, then the right one. Expect: the button for Attending with no other tap.
A pass closes the row with the screenshot of steps 5 and 6. A physical phone stays on the owner's list.

**S-519.** Waits for GAS2-S6-7 part 1. Today: 3 brought in with "Yes, all" are 3 to finish and 3 counted.
- **(a), the default:** no code. Add the script's (a) half to `tests/import-on-acgme.test.ts` (it checks to finish, not the count) and a
  row in DECISIONS that D-88 holds here over D-119. Then the ledger row's close test, written for (b), has to be changed.
- **(b):** `trial-s519-b.patch` (4 lines): `progressLog` marks an older copy that is on ACGME by word. Progress then says "3 saved
  cases don't count yet: they need a site or an attending." Nothing stored changes, so it can be undone.
- What (b) does that the owner should hear: "Yes" makes Progress fall by every case brought in until each has a site and an attending,
  while "No" leaves the count. A resident who typed ACGME's totals sees no fall in those minimums for cases dated by the as-of day.
- To drop the "No" cases too would undo D-88 and break `progress-fileable.test.ts`. That is not what (b) asks.

## Order

1. S-762 (filed without a field; what is left of S-657 ends the same way, and no row here mends it). 2. S-520. 3. S-524 on the simulator, after S-762, so it runs on the final script.
4. S-519 when the owner answers. S-657: close once what is left has a row; keep its script as a guard while S-762 is built.

## Same files

S-762 shares no file with S-520, and S-519 (b) shares none with either. S-657 and S-524 need no code but are guards for
`fillScript.ts` and `submitGate.ts`: run both after S-762. Checked: no trial in `k2/rules` or `k2/storage` touches a file of S-762, S-520
or S-519 (b).
