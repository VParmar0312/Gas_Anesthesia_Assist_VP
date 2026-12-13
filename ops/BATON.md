# Baton: the run in hand

**Read this first after a model switch** (`ops/guides/MULTI-MODEL.md`). One screen, overwritten (not appended) before
every push. It says what the last model was doing at the moment it stopped, so the next model continues instead of
re-reading the 400-line handoff. The handoff (`ops/HANDOFF.md`) stays the full record; this file is only the live edge.

Rules (AGENTS.md Part 1, "Two models in turn"):
- Update it in the same commit as the work it describes, before `git push`. If a session ends without warning, the
  last pushed baton is still true up to the last pushed commit.
- Never put a secret, a patient detail or chat text here. Plain facts: rows, files, commits, next step.
- "Last reviewed commit" moves only after the incoming model has read the diff since it (X-05).

| Field | Value |
|---|---|
| Held by | Nobody (run 133 ended; Claude Fable finished Z-03) |
| Updated | 2026-12-13 UTC, end of run 133 |
| Branch | main (run 133 worked on claude/determined-maxwell-mh8via and fast-forwarded main) |
| Last pushed commit | Fetch, then git log -1 origin/main (run 133's finish commit is the head of main). |
| Last reviewed commit | 9e19313 (run 133 reviewed up to here; the next model reviews 9e19313..HEAD: ops/v3/fable/ documents, expo/content/logQuestions.ts, roles and orDim in expo/constants/theme.ts, packet 001 in features/CaseWorkspace.tsx and components/ui Field, three test files) |
| Starting checks | 1088/1088 tests, 17/17 mock e2e, web export builds (run 133). Helper tests and iOS JS export not re-run in 133. Cloud audit not re-run (9 moderate in 132). |
| Row in hand | None. Z-03 done; Z-04 (follow-through) is next |
| Next step | V3 intake with ops/prompts/V3-INTAKE.md on ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md (that is Z-04), then ops/v3/fable/BUILD-PACKETS/INDEX.md in order. Packet 001 is done (Z-02b); packet 002 can start before the owner answers. |
| Uncommitted intentions | None |
| Owner items waiting | Signed build checks 281–283 and skipped 246–280. Confirm gas-dev prompt case-build-2026-12-12d. J-K33a, X-10, Y-16 and X-14 keep their defaults. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

- Run 133, continued: packet 001 built (Z-02b done). The case page's typed attending and site save on blur, on
  Return and before logging. Check on an iPhone: type an attending, tap "Case done · log it" directly.
- Run 133 (Claude Fable): Z-03. Read `ops/v3/fable/00-EXECUTIVE.md` first (one screen). The ledger rows of other
  phases were not changed; `ops/v3/fable/08-V2-ROADMAP-REFACTOR.md` is a proposal the owner must approve (09 §7 q1).
  Built two unused-by-screens pieces: `expo/content/logQuestions.ts` (packet 005 logic) and `roles()` / `orDim` in
  `expo/constants/theme.ts` (packet 002 start); extend them, do not duplicate. Mockups HTML was cut.
- Run 132 (Claude): review pack only, no product code. Pack numbers are as of 9b54c7a; if main moves before Z-03,
  re-run `node scripts/review-pack.js` and `node scripts/review-journeys.js --json` against a fresh web export.
- See [run 131](audits/run-131.md), [130](audits/run-130.md) and [129](audits/run-129.md). No clinical changes,
  production access, live portal use, dependency changes or build upload in 131.
- ad7a424 records the reviewed tap before page dispatch. 8562ff0 checks the list on restart even if no reply
  arrived. 09d9cde keeps conflicting evidence pending. f312824 exercises the accessible Confirm action and
  Weekly review. Only read-back can mark a case filed. Never retry a pending submission automatically.
- For offline work, use the synthetic browser and store fixtures. Verify lost replies and competing taps there.
  D-28a tracks the missing reconciliation path. Verify real columns and recoverable import before connecting it.
  The current receipt protects one device. Test old backups and multiple devices under C-10.
- Preserve midnight dates, editor drafts, cover and focus on Crisis return. Check native keyboards, Face ID,
  VoiceOver and modal dismissal on a small iPhone. Atlas rights and visual review remain manual.
- [Preparation](evals/accuracy.md) still has four low scores and two evidence gaps. X-13 needs the Mac.
  Keep L-27 and faculty review open. Keep the [welcome study](design/welcome-study.html) and
  [five V3 proposals](v3/ROADMAP.md) outside the shipped app pending approval. Do not redo J-K01 or E-19.
