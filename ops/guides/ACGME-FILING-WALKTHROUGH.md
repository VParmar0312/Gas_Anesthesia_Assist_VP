# Filing cases on ACGME from Gas: a walk-through (S-058)

Written in run 137 (13 Dec 2026) for the owner and a resident tester. It describes what the code on `main` does. None
of it has been tried on the live ACGME site: Gas's field map is built from a guide to the form, not from the form
itself (`expo/content/acgme/fieldmap.v1.json`, `verified: false`), and row D-31 is the first fill on the live form by a
consenting resident with a synthetic case.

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
4. Gas fills the form and shows a match card: each ACGME field, the value Gas put in, and where it came from.
5. The resident taps **Submit** in Gas. That tap is ACGME's Submit (D-13); Gas presses nothing on its own.
6. Gas reads the resident's ACGME case list. The case is **filed** only when it is found there. Until then it reads
   "Submitted, not yet seen on your ACGME list".

## A backlog of 3 or 4 cases today

Batch filing exists (D-26, W-10): **File ready cases on ACGME (4)** opens the oldest ready case. After it is
submitted, **Next ready case (3 left)** opens the next. Today that is about 2 taps a case (Submit, then Next), so 8 for
four cases after the first-time setup. A case that still owes a field, or has an unanswered question, is not in the
batch; it waits under To finish.

The owner asked for "one or two clicks for several cases". Two ways to get there are in `ops/OWNER-REVIEW.md`
GAS2-FILE-1.

## What a resident tester should check (synthetic case only)

1. Sign in on ACGME's page inside Gas; mark the case entry form.
2. Log one synthetic case in Gas (no patient details; made-up site and attending are fine if their program allows a
   test entry, otherwise stop before Submit).
3. File now: does every field on the match card match what ACGME's form shows? Note any field Gas left empty or put in
   the wrong place.
4. Only if the program allows a test entry: Submit, then check it appears on the ACGME case list and in Gas as filed.
   Delete it on ACGME afterwards.
5. Send the notes; the session corrects the field map as version 2 (row D-31).
