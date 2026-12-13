# Build packets: index

**Row:** Z-03, Pass 9. One self-contained packet per unit of work, in build order. Any model can execute one cold:
read `AGENTS.md`, `ops/BATON.md`, then the packet. Numbers are stable ids; the table is the order. Stage 3 of the 2.0
finish line (trust and release) is ledger rows, not packets: see `../08-V2-ROADMAP-REFACTOR.md` §3.

| Order | Packet | Phase | Size | Model tier | Depends on |
|---|---|---|---|---|---|
| 1 | [001 · Auto-save typed fields on the case page](001-autosave-case-fields.md) | 2.0 · Stage 1 | S | Sonnet-class or Codex | — |
| 2 | [002 · Flowline foundation: roles, tokens, flags, core components, surface budgets](002-flowline-foundation.md) | 2.0 · Stage 1 | M | Opus-class | — |
| 3 | [003 · One Capture sheet for every input](003-capture-sheet.md) | 2.0 · Stage 1 | M | Opus-class | 002 |
| 4 | [004 · The case page on a view-model: stages, sections, provenance, tool row, depth](004-case-page.md) | 2.0 · Stage 1 | L | Opus-class | 002 |
| 5 | [005 · Ask-to-finish logging: questions, then a confirmation card](005-ask-to-finish.md) | 2.0 · Stage 1 | M | Sonnet-class after 002 and 004 exist | 002, 004 |
| 6 | [006 · Today: capture bar, hero case card, filing strip, pace](006-today.md) | 2.0 · Stage 1 | S | Sonnet-class | 002, 004 |
| 7 | [007 · Log tab: To finish queue, Log sheet with count line, toast, Progress, tally, day wrap-up](007-log-tab.md) | 2.0 · Stage 1 | M | Sonnet-class | 002, 005 |
| 8 | [008 · Library pages on the three-tier pattern](008-library-three-tier.md) | 2.0 · Stage 1 | M | Sonnet-class or Gemini | 002 |
| 9 | [009 · v1 screens in the new shell; one entry per concept](009-v1-in-new-shell.md) | 2.0 · Stage 1 | M | Sonnet-class or Codex | 002 |
| 10 | [010 · Welcome demo, onboarding questions, feedback button, saved sites](010-welcome-and-onboarding.md) | 2.0 · Stage 1 | S | Sonnet-class | 003, 004 |
| 11 | [013 · Largest text and device layout pass](013-device-layout-pass.md) | 2.0 · Stage 2 | S | Sonnet-class + the owner's iPhone | 002–010 |
| 12 | [014 · Device smoke tests and interruption checks](014-maestro-smoke.md) | 2.0 · Stage 2 | M | Sonnet-class or Codex on the owner's Mac | 005 |
| 13 | [011 · Case repository, record envelope and consistency check](011-case-repository.md) | 2.x | M | Opus-class | 2.0 shipped |
| 14 | [012 · Model task registry and case-build schema v2](012-llm-task-registry.md) | 2.x | M | Opus-class | 004, owner question 5 |
| 15 | [015 · Attending card (private, on the device)](015-attending-card.md) | 2.x | M | Sonnet-class | 004 |
| 16 | [016 · Patient-aware dose arithmetic on the case](016-patient-aware-doses.md) | 2.x | M | Opus-class + clinician review | 008, clinician review |
| 17 | [017 · Deficit guidance and graduation forecast](017-deficit-guidance.md) | 2.x | S | Sonnet-class | 007 |
| 18 | [018 · 'Text my attending' draft and handoff card](018-draft-message-and-handoff.md) | 2.x | S | Sonnet-class | 004 |
| 19 | [024 · Content packs built from the typed sources](024-content-packs.md) | 2.x | M | Sonnet-class | 008 |
| 20 | [025 · Encrypted local store, sign-in, account deletion](025-encrypted-store-and-sign-in.md) | 2.x | L | Opus-class | 011, owner question 6 |
| 21 | [026 · Sync engine, private vault and the de-identified copy](026-sync.md) | 2.x | L | Opus-class | 025 |
| 22 | [019 · Atlas inside the case (study, then integration)](019-atlas-in-case.md) | 3.0-1 | M | Opus-class | 008, 011 |
| 23 | [020 · Tomorrow brief and Lock Screen widget](020-widget-and-brief.md) | 3.0-1 | M | Sonnet-class after P-06 | 011, P-06 |
| 24 | [021 · Share to Gas and board photo](021-share-and-board-photo.md) | 3.0-1 | M | Sonnet-class | 003, 011 |
| 25 | [022 · Live Activity for the case in the room](022-live-activity.md) | 3.0-1 | S | Sonnet-class | 020 |
| 26 | [023 · One-tap on-device dictation and voice debrief](023-on-device-speech.md) | 3.0-1 | M | Sonnet-class | 003, owner question 6 |
| 27 | [027 · Calendar feed: QGenda, Amion or any iCal link fills in the schedule](027-calendar-feed.md) | 2.x (GAS2-CAL-1) | L | Opus-class parser, Sonnet-class screens | 007, 017 for pace |
| 28 | [028 · App icon: a small, real-looking 3D object](028-app-icon-3d.md) | 2.x or the 2.0 release build (GAS2-ICON-2) | S + art | Sonnet-class + the owner's chosen maker | GAS2-ICON-1 |
| 29 | [029 · Checklists you own: create, edit, save versions, use them on a case](029-checklists-you-own.md) | 2.0 core (GAS2-CL-1) | M | Sonnet-class; Opus-class for versions | 002, 004 |

**Added run 135–136 (owner requests):** 027, 028 and 029; vision in `../../PLAN-INBOX/2026-12-13-claude-calendar-and-icon.md`.

**Totals:** 2.0 packets (001–010, 013, 014): 22 sessions. 2.x (011, 012, 015–018, 024–026): 19. 3.0-1 (019–023): 9.

**First packet per model:** Codex → 001, then 009. Claude → 002, then 004. Gemini → 008 once 002 exists.

**Packets for 3.0-2 to 3.0-4** are written by the planning session that opens each phase (studio rule: plan before build); their
contents are in `../09-MASTER-PLAN.md` §3.4–3.6 and `../06-FEATURES.md`.
