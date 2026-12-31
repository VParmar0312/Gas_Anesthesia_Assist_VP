# Session K1 of Gas 2.0: typed text and privacy. Rules for every agent (builder or reader)

Read first: /Users/viren/Developer/Gas-TestFlight/scratch/ultracode/rules.txt (it binds you). Your rows: grep -m1 "^| <id> " /Users/viren/Developer/Gas-TestFlight/ops/LEDGER.md; never open that file, HANDOFF.md or OWNER-REVIEW.md whole.

What is asked: each row's own close test, on lines like the row's, not on the row's words alone. No screen is redesigned.

The two safe directions. A number (age, weight), an attending, a technique: when a line does not say whose or whether, the field stays blank or is asked; a wrong value is worse than none, and a value that was right before must not become blank without a reason. A name: removing a patient's or relative's name comes first; but a clinical word lost is a fault too: at most 1.0 more clinical word lost per 1,000 on the kit's sets (fixed on 23 Dec 2026, before any scoring; it does not move).

Measure old against new. The old code is frozen in scratch/ultracode/wt/k1-old (never edit it). The kit in scratch/ultracode/k1/kit runs the same lines through both and prints what changed. Every line that changed is read: better, worse or neutral. "Worse" is mended or named with its count. No rule is tuned on a held-out set; a blind set is run once, at the end, by the reader.

Do not grow a rule for one line. Prefer the general rule with a short list; a rule that cannot be said in one sentence is a warning. No pattern that can hang: 2,000 spaces or 10,000 characters in under 100 ms.

- All names and cases are invented. Nothing real, no patient text from anywhere.
- Never: install, prettier on existing files, a simulator, commit, stash, push, eas, a live model call, Supabase. Never prune, skip or weaken a test; the de-identification pins (eval:deid 0 missed, 0 false positives; the E-03 pins), the golden sets and tests/joint-s760 stay as they are or get stricter. v1 files are not touched. No clinical value changes.
- If utils/deidentify.ts or a file it copies changes: npm run gen:case-build, and say so (the owner redeploys).
- Single tests: cd W/expo && npx tsx --test tests/<file>. Full checks once, at the end: zsh /Users/viren/Developer/Gas-TestFlight/scratch/ultracode/heavy.sh "zsh /Users/viren/Developer/Gas-TestFlight/scratch/ultracode/c3/check.sh W /Users/viren/Developer/Gas-TestFlight/scratch/ultracode/k1/logs/<unit>" (10-minute timeout or in the background). One heavy process at a time for each agent; the Mac runs other work.
- Each new guard is shown to fail on the old code or with its fault put back.
- Hand over: stage in W (git add -A), then git diff --cached --binary --full-index <base the lead names> > scratch/ultracode/k1/patch/<unit>.patch. Staging is not a commit.
