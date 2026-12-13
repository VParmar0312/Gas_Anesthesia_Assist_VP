# 00 · Executive summary (always current)

**Run 133, Z-03, Claude Fable, 13 Dec 2026.** Updated at the end of every pass. Documents are in this folder.

| Pass | Document | State |
|---|---|---|
| 1 | `01-V2-DIAGNOSIS.md` | done |
| 2 | `02-MARKET-AND-CAPNOLOG.md` | done |
| 3 | `03-VISION-AND-IA.md` | done |
| 4 | `04-DESIGN-SYSTEM.md` | done (mockups HTML not yet) |
| 5 | `05-CASE-FLOW-SPEC.md` | done |
| 6 | `06-FEATURES.md` | done |
| 7 | `07-ARCHITECTURE.md` | done |
| 8 | `08-V2-ROADMAP-REFACTOR.md` | done |
| 9 | `09-MASTER-PLAN.md`, `BUILD-PACKETS/` (26 packets + `INDEX.md`), `ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md` | done |
| 10 | Build | not started |

## Verdict on V2

The engine is strong and rare (one case record, on-device de-identification, cited checklists for 455 setups, a safe
ACGME filing protocol, 1,067 tests). The surface hides it: screens are lists of equal-weight buttons and sentences.
The fix is five structural changes through a small set of new components, not a rewrite.

## Top problems (full list: 01 §7)

1. Typed attending or site on the case page is lost without its own Save (severity 4).
2. "Case done · log it" logs with fields owed and never asks.
3. The case page is one 88-control scroll with a prose to-do.
4. Consent prose sits above the paste field.
5. Four capture screens with four rule sets.
