# 09 · Master plan: finish 2.0, lay the foundation, build 3.0

**Row:** Z-03, Pass 9. **Reads with:** 01–08 in this folder; `BUILD-PACKETS/INDEX.md` (the work, in order);
`ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md` (the same plan in intake format).
**Status:** a proposal until the owner answers §7 and the intake session applies it. Estimates are mine and
unmeasured. S = 1 session, M = 2, L = 3.

## 1. Thesis

Gas wins by being the **case companion**: one object that carries a resident from the note they already write, to a
prepared case, to a filed log, and then teaches them from what they did. V2 has the engine. 2.0 must make it feel
effortless on a phone; 2.x makes the data safe and syncable; 3.0 takes the companion out of the app (Lock Screen,
share sheet, voice), into regional practice, into learning, and only then into programs (D-58 order).

## 2. The road

```text
NOW ── 2.0 finish ───────────── 2.x foundation ──────── 3.0-1 ──────── 3.0-2 ─────── 3.0-3 ────── 3.0-4
       Stage 1 flow (001–010)   repository, sign-in,    companion      learn from    together     programs
       Stage 2 on a phone       sync, registry,         everywhere +   your cases                 (web)
       Stage 3 trust + release  resident extras         atlas in case
       ≈ 32 sessions            ≈ 20 sessions           ≈ 16           ≈ 18          ≈ 16         ≈ 20
```
"3.0-0" in 07 is the storage and content part of 2.x (packets 024–026).

## 3. Phases

### 3.1 · 2.0 finish — "effortless on a phone"

| | |
|---|---|
| **Contains** | 08 §3: packets 001–010, 013, 014 and the Stage 3 rows |
| **Milestones and what the owner sees** | **M1** (after 005): paste a note → case page → answer one question → logged, on a TestFlight build. Screens: Capture, case page, question sheet, confirm card. **M2** (after 010): every tab redesigned; the welcome demo. **M3**: one real case filed on ACGME from the owner's (or a resident's) phone. **M4**: 3–5 residents on TestFlight |
| **Measurable outcomes** | Note → case in 3 taps (today 6); prepared case → logged in 2 taps + 1 per question with 0 fields owed (today 13 taps, 2 owed); every screen within its surface budget (03 §4.4), checked by `scripts/surface-budget.js`; exactly one primary per route (static test); flow audit ≥ 24/24 plus the capture and log flows; axe 0, contrast 0 under 4.5:1 in light, dark and OR-dim; AX5: first action above the fold on Today, Plan, Log, case page; filing verified once on the real site; deployed builder scored, required fields ≥ 95% with wrong-fill ≤ 1% |
| **Depends on** | Owner: a TestFlight build after 005, a consenting resident for D-31, a capped live evaluation go-ahead, testers |
| **Risks** | *ACGME (D-13):* the real form differs from the mock → verify before any claim; never auto-retry. *App Store (D-05):* the redesign must not make any crisis or dose screen directive → packet 009 changes chrome only, parity test guards values. *Privacy (D-07):* one-line privacy state must not weaken the review → strip appears whenever anything was removed; eval stays at 100% MRN/DOB. *Clinical:* section and kind assignment could mis-file an item → 200-item labelled check, "Other" section as the safe fallback |

### 3.2 · 2.x foundation — "safe, synced, personal"

| | |
|---|---|
| **Contains** | 011 case repository and envelope · 012 model task registry and schema v2 · Phase C sync rows (C-03–C-05, C-09–C-13, C-26) as packets 025–026 · 024 content packs · resident extras: 015 attending card, 016 patient-aware doses, 017 deficit guidance and forecast, 018 draft message and handoff card · D-28a reconciliation, D-34b PDF import · Y-17 tour animations · OR-dim in the OR tab |
| **Milestones** | **M5**: kill the app at any point of logging or filing → no inconsistent case (replay test). **M6**: restore 1,000 synthetic cases twice with identical hashes (ROADMAP §4). **M7**: two devices, one account, a case edited on both → both values visible, nothing lost. **M8**: an attending preference appears as a to-do on the next case |
| **Outcomes** | Zero duplicate logs or detached tasks in the 50-case replay with injected failures (ROADMAP theme 1's outcome); encrypted at rest; account deletion end to end; schema v2 scored on a fresh held-out set before deployment; cold start on device within 10% of the 2.0 baseline |
| **Depends on** | 2.0 shipped; owner approval of dependencies (`expo-sqlite`; a decision on Reanimated); Sign in with Apple set-up |
| **Risks** | *Data loss in migration* → backup-first, V2-readable export, restore test. *Privacy:* sync puts case data on a server for the first time → E2EE vault (C-11) before any private text syncs; D-04 copy is de-identified. *Clinical (016):* computed doses → formula and basis always shown, clinician review of the weight-basis map, no change to v1 values |

### 3.3 · 3.0-1 — "the companion everywhere, and the atlas in the case" (D-58's first priority)

| | |
|---|---|
| **Contains** | 019 atlas in the case (study first, per ROADMAP §2) · 020 widget and Tomorrow brief · 021 Share to Gas and board photo · 022 Live Activity (a clock, not a dose prompt) · 023 one-tap on-device dictation and voice debrief · Siri rows B-29c–j · remaining H rows |
| **Milestones** | **M9**: select a note in Messages → Share → Gas → case page. **M10**: case → scan in 2 taps and back to the same place. **M11**: Lock Screen shows the next case and its rail |
| **Outcomes** | Capture from outside the app in ≤ 3 taps; ROADMAP T2's study numbers recorded (time and errors to a landmark vs V2); widget refresh ≤ 15 min; all native additions keep cold start within budget |
| **Depends on** | 2.x repository (a widget reads the same store through an App Group); native modules and config plugins (owner approves each); P-05, P-06 evaluations; a Mac for builds |
| **Risks** | *Privacy:* Lock Screen and widgets show case titles → titles only, opt-out, never note text. *App Store:* extensions and Live Activities add review surface → L-11 re-read. *D-05:* Live Activity must not prompt a drug |

### 3.4 · 3.0-2 — "learn from your cases"

| | |
|---|---|
| **Contains** | Case Echo (F04) · review deck with Anki export (F10) · likely questions (F14) · comorbidity cards and the 19 J cards and pathways on the three-tier page · evidence for a case (E-21, E-22) · ask your log (F18) · CA-1 path (F39) |
| **Milestones** | **M12**: logging a curated-setup case yields three cited review cards. **M13**: a 300-card checked deck opens in Anki |
| **Outcomes** | 100% of cards carry a source id; citation validity 100% or the evidence feature stays off; every new card within the tier word budgets |
| **Risks** | *Clinical:* generated study content → drafted on the development side, checked against the cited page before shipping, original wording only (no textbook text). *D-58:* personalised curricula stay deferred; this phase is review of one's own cases, not a curriculum |

### 3.5 · 3.0-3 — "together"

Shared attending knowledge base (Phase F, 11 rows), co-resident template sharing (K-08), guideline watch and change
notes (Phase N), call mode. **Outcome:** ROADMAP T5's isolation result: zero cross-program reads across two test
institutions; a guideline change produces a reviewed, cited content change visible in the app. **Risks:** moderation,
professional tone, tenancy (F-04, F-08, F-13); budget cap for the watch agent (D-21).

### 3.6 · 3.0-4 — "programs" (web, de-identified, the paid product later)

Phase I (20 rows): dashboard, gaps, assignment helper, CCC packet. **Outcome:** small-cell suppression and
row-level-security tests pass; a program director walkthrough. **Depends on:** residents using Gas daily in at least
one program; D-04 copy; pricing memo (K-15). Nothing is charged before the owner changes D-03.

## 4. How this treats the existing 3.0 roadmap (`ops/v3/ROADMAP.md`, five themes from the Codex plan)

| Roadmap theme | Verdict | Where it lands | Reason |
|---|---|---|---|
| 1 One case across the shift | **Endorse, split** | Identity and consistency → 2.x (011); the agenda and review-of-changes → 2.0 packets 004, 006 | The identity work is foundation, not a 3.0 feature; the visible half is the redesign |
| 2 Atlas inside a case | **Endorse** | 3.0-1 (019), study first as written | Matches D-58; its outcome and study design are adopted unchanged |
| 3 One review queue | **Merge into 2.0** | Packets 005 and 007 (To finish, confirm card, day wrap-up) | It is the brief's logging experience; it cannot wait for 3.0 |
| 4 Private recovery and reuse | **Endorse, re-rank up** | 2.x (025–026) + templates in 004 | A logbook that can be lost blocks trust before any 3.0 feature matters |
| 5 Program collaboration | **Endorse, last** | 3.0-3 and 3.0-4 | D-58 order |

Its "durable decisions for a prototype" (identity, receipts, queued suggestions, no patient facts in templates) are
adopted as architecture rules (07 §3). What this plan adds that the roadmap lacks: the redesign, the question-based
log, learning from cases, ambient surfaces, and a finish line for 2.0.

## 5. Model allocation

| Tier | Use for | Packets |
|---|---|---|
| **Fable** | Nothing further is required. Optional: a half-session review after M1 to check that the built case page follows 04 | — |
| **Opus-class (Claude Opus, or Codex at high effort)** | Patterns others copy, data safety, anything clinical-adjacent | 002, 003, 004, 011, 012, 016, 019, 025, 026 |
| **Sonnet-class (Claude Sonnet, Codex, Gemini)** | Screens built from an existing pattern, tests, content mechanics | 001, 005, 006, 007, 008, 009, 010, 013, 014, 015, 017, 018, 020–024 |
| **Haiku-class** | Bulk labelling under a spec (the 200-item section labels, tool expectations), screenshot runs, row hygiene | parts of 004, 008 |

First packet for each model: **Codex → 001** (small, well-bounded, has a reproduction), then 009. **Claude (Opus or
Sonnet) → 002**, then 004. **Gemini → 008** (content mechanics on a fixed pattern) once 002 exists. Only the baton
holder builds on the branch (D-58); packets list their files so two models rarely touch the same ones.

## 6. Cross-cutting rules for every packet

1. Read `AGENTS.md`, `ops/BATON.md`, the packet, and only the files it lists.
2. One primary per screen; surface budgets; roles not tones; no vendor names on working screens.
3. No clinical value changes. A doubt becomes a Corrections proposal with its source.
4. `npm run check`, `npm run test:e2e` and the web export stay green after every commit; never weaken a test.
5. Before/after numbers in the ledger row (taps, words, controls, contrast) from the scripts.
6. Synthetic data only; no identifiers anywhere.
7. Anything beyond approved scope stays behind a flag that defaults to off.

## 7. Questions for the owner (six; each has a default)

| # | Question | Choices | If nobody decides |
|---|---|---|---|
| 1 | **Approve the 2.0 finish line and the row moves in 08?** It moves 147 open rows to 2.x/3.0 phases and cuts 14 | (a) approve as written; (b) approve with changes you list; (c) keep the current phase order | **(a)**: the intake applies 08; nothing is deleted |
| 2 | **Who gets suggestions on TestFlight?** The case builder runs only when signed in, and the account screen says sign-in is unavailable (07 A12) | (a) email-code sign-in for testers (as built, needs C-06a, C-32); (b) consented, anonymous, rate-limited requests; (c) suggestions off until accounts ship | **(a)** |
| 3 | **May Gas count its own use?** There is no usage signal, so the north-star metric cannot be read | (a) counters kept on the phone only, shown to the resident, included in feedback they choose to send; (b) opt-in anonymous counts to the server (C-18); (c) nothing | **(a)** |
| 4 | **Colour meaning.** 04 reserves purple for "Suggested" and red for crisis; checklist categories lose their six colours and get icons. This changes how M-10 (your "colour-coordinated" request) is met | (a) adopt; (b) keep category colours and pick another marker for Suggested | **(a)** |
| 5 | **Capped live evaluation of the deployed case builder (E-23a)?** Needed before calling suggestions released (D-09, D-53) | (a) yes, up to $2 on gas-dev, logged; (b) not yet | **(b)**: suggestions stay labelled as in testing |
| 6 | **Native dependencies for 2.x and 3.0-1** (`expo-sqlite`, a speech-recognition module, a widget/Live Activity extension, possibly Reanimated). None is added in 2.0 | (a) evaluate each inside its packet and ask then; (b) approve the list now; (c) stay JavaScript-only | **(a)** |

Not asked, because already decided: the tab names stay (D-56 fixes the middle; I keep the others), free (D-03), the
Submit tap (D-13), background AI (D-51), 3.0 order (D-58).

## 8. What to do next, exactly

1. Owner reads `00-EXECUTIVE.md` and §7 here (10 minutes) and opens `04-mockups.html` if present.
2. One session runs `ops/prompts/V3-INTAKE.md` on `ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md`: applies 08 to
   the ledger, creates one row per packet, updates `ops/PLAN.md` §5 and `ops/v3/ROADMAP.md`, records the answers.
3. Build `BUILD-PACKETS/INDEX.md` in order, one packet per session, baton rules as today.
