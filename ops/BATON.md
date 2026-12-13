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
| Held by | Claude (run 132, Z-02 review pack) |
| Updated | 2026-12-13 UTC |
| Branch | claude/festive-shannon-kq9gto from 9b54c7a (= main), fast-forward to main at the end (D-33) |
| Last pushed commit | Fetch, then git log -1 origin/main. Compare with origin/codex/gas-v2-131. |
| Last reviewed commit | 9b54c7a (Claude run 132 reviewed b5cdf27..9b54c7a: the 5 changed test lines are rewraps only, no assertion weakened) |
| Starting checks | 1067/1067 tests, 17/17 mock, 8/8 helper, web and iOS JS exports. Cloud audit 9 moderate. |
| Row in hand | Z-02 review pack (ops/review-pack/), no product code changes |
| Next step | Build ops/review-pack/ per ops/prompts/FINAL-REVIEW.md §2, then Z-03 Fable run |
| Uncommitted intentions | ops/review-pack/ files in progress |
| Owner items waiting | Signed build checks 281–283 and skipped 246–280. Confirm gas-dev prompt case-build-2026-12-12d. J-K33a, X-10, Y-16 and X-14 keep their defaults. |
| Do not touch | gas-prod, live ACGME from cloud, bundle ID or v1 content without a cited Corrections row |

## Hand-over note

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
