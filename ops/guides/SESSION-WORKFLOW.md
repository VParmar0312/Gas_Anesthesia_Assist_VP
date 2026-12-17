# Session workflow: one milestone per session

**Written:** 17 December 2026 (run 145), at the owner's request. **Status:** recommendation; the owner adopts or edits it.
It does not change any rule in `AGENTS.md`; it says how to use them.

## Why change

Long sessions that run row after row fill the context, auto-compact and lose detail. Run 145 is the example: by its
end it had drawn the same random sample from three different code paths, mixed two label conventions across sets, and
its own record had to be read back to stay consistent. The repository already holds every piece of state a session
needs (`ops/BATON.md`, `ops/HANDOFF.md`, `ops/LEDGER.md`), so a fresh session loses nothing by starting cold.

## The workflow

1. **One milestone per session.** A milestone is one ledger row, or one build packet in `ops/v3/fable/BUILD-PACKETS/`,
   or one owner answer to apply. The session ends when that milestone is done and verified, or blocked with the reason
   written down. Never start a second milestone in the same session; start a new one.
2. **Start from `main`, on a fresh branch.** The session reads `ops/BATON.md` first, runs the starting checks, works
   the one row, and fast-forwards `main` at the end (D-33). Because only one session holds the baton, two sessions
   never build on the same branch at once.
3. **Pick the environment for the row.** Clinical or research rows (V, M, Y-05b, anything that reads a label, a
   guideline or a textbook): "Anesthesia studio research". Code-only rows: the same environment works. Native rows
   (Siri, widgets, B-29c): attach the Mac.
4. **Size.** A milestone that needs more than about 6–8 commits is too large for one session: split the ledger row
   first (in a short plan session), then build each part in its own session.
5. **Measured rows decide their convention first.** Any row judged against hand labels writes its labelling rules for
   the hard cases into the fixture before labelling anything, keeps one convention for every set, and never prints
   held-out output before scoring (lesson from M-12, run 145).
6. **Your part, in batches.** Answer `ops/OWNER-REVIEW.md` items a few at a time in one short chat ("GAS2-X: a"); a
   session turns each answer into a decision and its build. Do a TestFlight pass about once a week from `main`, and
   paste or dictate what you see; every point becomes a row (D-19).
7. **Unattended runs.** Still useful, but give them a ceiling: "work the next row in `ops/PLAN.md` order; stop after it
   is done or blocked". Several short unattended sessions, each a fresh context, beat one long one.

## Prompt for a milestone session

```text
Continue Gas 2.0 in VParmar0312/Gas_Anesthesia_Assist_VP (studio-hq attached). Follow AGENTS.md "Start of every
session" exactly, then read ops/BATON.md and ops/guides/SESSION-WORKFLOW.md. This session's milestone is ROW <id>
only. Read its ledger row and build packet, build it in small units (one commit each, full gate before every commit:
npm run check, npm run test:e2e, npx expo export --platform web, node scripts/review-journeys.js expo/dist with no
STOP), record evidence and before/after numbers in the row, review your own commits as a stranger, then do AGENTS.md
"End of every session" in full and stop. Do not start another row. If a choice is mine, write it in
ops/OWNER-REVIEW.md with a default and build the safe default.
```

## The next milestone ready to run: Y-05b, first batch

```text
<the milestone prompt above with ROW Y-05b>, first batch only: setup-lap-chole. Environment: Anesthesia studio
research. Download Jaffe 6e section 7.7 and Barash 9e ch 44 by Drive file ID (studio-hq
knowledge/anesthesia/DRIVE-FILES.csv; method in knowledge/anesthesia/scripts/fetch.md). The page has 11 checklist items
over three lines at 393 px (run 145 line audit). For each, re-read what its cited sources say, then rewrite it to three
lines or fewer keeping every drug, dose, number, condition and caution; if it cannot fit without losing a caution,
leave it and list it. One Corrections row per changed item (old | new | source | commit), content hash updated in the
same commit, a TESTFLIGHT-REVIEW line, and the line audit on that page before and after.
```
