# Filing cases on ACGME from Gas: a walk-through (S-058)

Written in run 137 (13 Dec 2026) for the owner and a resident tester; the two filing buttons were added in run 139
(15 Dec 2026, D-72). It describes what the code does. None of it has been tried on the live ACGME site: Gas's field
map is built from a guide to the form, not from the form itself (`expo/content/acgme/fieldmap.v1.json`,
`verified: false`), and row D-31 is the first fill on the live form by a consenting resident with a synthetic case.

## What you saw without a resident account

"ACGME's form has changed since Gas's field map was made, so Gas will not fill it" is the safe fallback
(`features/filing/CopyFields.tsx`). Gas checks the page against its field map before filling anything; a sign-in page,
or any page that is not the case entry form, fails that check, so Gas offers a Copy button per field instead. This is
expected until a resident signs in. It does not mean the form changed.

## The path for one case

1. Log the case (Log a case, a template, Same as last case, or Log from the case page). It must have all 7 required
   fields ("All 7 fields set").
2. Tap **File now on ACGME** on the saved notice, or **File ready cases on ACGME (n)** on the Log tab.
3. **First time only:** ACGME's own page opens inside Gas. The resident signs in there (Gas never sees the password
   and the session stays on the phone, D-13). They open ACGME's form for adding a case and tap **This is the case
   entry form**. Gas checks the labels and options against its field map and remembers the page.
4. From then on the ACGME tab opens straight on that remembered form (S-058); Gas fills it and shows a match card:
   each ACGME field, the value Gas put in, and where it came from.
5. The resident taps **Submit in Gas**. That tap is ACGME's Submit (D-13).
6. Gas reads the resident's ACGME case list. The case is **filed** only when it is found there. Until then it reads
   "Submitted, not yet seen on your ACGME list".

## Two buttons for a backlog (D-72, S-058)

Both appear on the match card once every field reads back as Gas filled it (D-39).

- **Submit in Gas** files the case on screen. Once Gas finds it on the ACGME case list, the Filed card shows for about
  a second ("Opening the next ready case…", with **Stay on this case**), then Gas opens the next ready case by
  itself. Its form fills and its match card shows, and the resident checks it before the next Submit. There is no
  **Next ready case** tap any more (that button remains only on a filed case opened later from the Log).
- **Submit all (n)** (shown when 2 or more cases are ready; n counts the case on screen) files the ready cases one
  after another. For each it opens the form, fills it, presses Submit once the match card reads back in full, and
  reads the case list. A card at the top says **Filing 2 of 4…** with **Stop after this case**: the case in flight
  finishes and nothing more is submitted. It stops at the first case that does not read back (a field to set, a form
  that does not match the field map, a refused page, a failed tap, or a list read that does not find the case),
  leaves that case open with its message, and says how many were filed ("Submit all stopped at G-…: … 1 of 4
  filed."). At the end it says "Submit all finished: 4 of 4 filed." A case that still owes a field, or has an
  unanswered question, is never in the queue; it waits under To finish.

Neither button marks a case filed without the list read. The sequence is `expo/content/acgme/filingRun.ts`, tested
in `expo/tests/filing-run.test.ts` (auto-advance, stop at the first failure, cancel, count).

## Taps, from the Log tab to the first form and per case

Counted from the code after the first-time sign-in and form setup. Taps on ACGME's own pages are not counted by Gas
and are unknown on the live site (D-31).

| | Before S-058 (run 137) | After S-058 |
|---|---|---|
| Log tab to the first filled form | 1 (File ready cases), then the resident found the case entry form on ACGME's site (the tab opened on ACGME's start page) | 1 (File ready cases); the tab opens on the remembered form |
| Each case, Submit | 2 Gas taps (Submit, Next ready case) plus finding the form on ACGME's site again | 1 Gas tap (Submit); the next case opens and fills by itself |
| Each case, Submit all | not available | 1 tap for all n cases (4 cases: 1 tap instead of 8) |

Three things are not known until a resident tries the live site (D-31). First, whether ACGME's page goes to the case
list after Submit, as Gas's mock site does; if it does not, the resident opens the list (and taps **Check again**)
before the case counts as filed, and Submit all stops there. Second, whether the remembered form address opens a
blank form by itself; Gas keeps only the path, not any query string.
Third (S-357), what the attending list does: whether it reloads or refills after another field changes, and whether it can
hold the same name twice. Gas clears a name that is listed twice and waits for the resident's pick; if the page reloads the
list each time, that pick cannot stay and the case is submitted on ACGME's page by hand.

## What a resident tester should check (synthetic case only)

1. Sign in on ACGME's page inside Gas; mark the case entry form.
2. Log one synthetic case in Gas (no patient details; made-up site and attending are fine if their program allows a
   test entry, otherwise stop before Submit).
3. File now: does every field on the match card match what ACGME's form shows? Note any field Gas left empty or put in
   the wrong place.
4. Only if the program allows a test entry: Submit, then check it appears on the ACGME case list and in Gas as filed.
   Delete it on ACGME afterwards.
5. Send the notes; the session corrects the field map as version 2 (row D-31).
