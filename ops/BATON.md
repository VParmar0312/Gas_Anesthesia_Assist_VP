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
| Held by | nobody (Claude Code ended run 128) |
| Updated | 2026-12-12 |
| Branch | `claude/kind-galileo-r1lt00`; `main` fast-forwarded to it at the end of run 128 |
| Last pushed commit | git log -1 origin/claude/kind-galileo-r1lt00 |
| Last reviewed commit | ac45d19 (run 127 is this same model; no other model committed since) |
| Starting checks | 1015/1015 tests, 15/15 browser tests, 8/8 helper tests, audit 9 moderate (cloud) |
| Row in hand | none |
| Next step | B-15 component library with Y-11b (needs a phone); cloud-buildable: V-D52d (local anesthetic maximums, drips, MAC), V-D52e–i in order; V-D52j and V-D52m in the research environment; then Phase J textbook rows |
| Uncommitted intentions | none |
| Owner items waiting | Build TestFlight; checks 246–264. Redeploy case-build from the repository root (prompt 2026-12-12d, unchanged in runs 126–128). J-K33a and X-10 remain owner choices. |
| Do not touch | gas-prod; `apps.acgme.org`; the bundle ID; v1 content without a cited Corrections row |

## Hand-over note

- Run 124 (Claude) picked up from Codex run 123. Review of 1f743ec: the lock session logic and tests are sound;
  L-30 records the fail-closed edge when the capability query throws. X-13: the audit count differs by machine.
- J-K01 turned out to be covered by the 457 Phase M setups (Jaffe 6e, original words): duration stated in 416,
  blood loss in 388, position in all 457. E-19 shows that primer on the case page behind a tap (B-40 holds).
- L-30 done: no-passcode phones drop the lock even if the capability query threw. Ledger 551/806.
- Run 125: J-K26 (PACU page, Aldrete, PADS), L-31 (de-identifier "miss"), J-K52 (temperature), J-K24 (electrolytes). Ledger 555/808.
- Run 126: J-K24a, J-K51, J-K51a, V-calc antibiotic, M-03a 3 of 4 (antibiotics and pediatric airway sheets). Four Corrections rows (v1 clindamycin and gentamicin; setup cefazolin). Ledger 559/809.
- Run 127: V-calc-b (EBV card bands), V-calc pediatric defibrillation and epinephrine (PALS 2025 limits in the labels), M-03a done (adult airway). Three Corrections rows. Ledger 562/809.
- Run 128: V-D52a, b, c, k, l (D-52 rulings on v1 drugs and crisis protocols; Sources panel on v1 crisis screens). Nine Corrections rows. Ledger 567/822.
