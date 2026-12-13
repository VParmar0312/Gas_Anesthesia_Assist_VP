# From Gas 2.0 to 3.0: what is left, what comes next, and how to run it

**Written:** 13 Dec 2026, run 136, at the owner's request. **Numbers from:** `python3 scripts/finish_line.py` and
`python3 scripts/ledger.py summary` at this commit (641/929 done; 123 open rows on the 2.0 finish line). Re-run them for
current numbers; this page explains, the ledger counts.

## 1. Are the Fable plans in the build? Yes, as ledger rows

The final review (run 133, `ops/v3/fable/`) made three things, and each is now work in the ledger:

| Fable output | Where it lives now | State |
|---|---|---|
| Diagnosis of 2.0 (01): equal-weight buttons, dense text, up to 13 controls and 133 words above the fold | Drives every Phase S packet | — |
| Design system "Flowline" (04): one primary action per screen, word and control budgets, roles, rails, sheets, collapsible sections | Packet 002 (S-002), `expo/components/flow`, `scripts/surface-budget.js` | Built; phone check left |
| Ten structural changes for 2.0 (00 §Top 10) | Packets 001–010 = rows S-001 to S-010 | 001, 003 done; 002, 004, 005, 006 built and in progress; 007–010 to do |
| 2.0 finish line: keep 72 rows, move 147 to 2.x/3.0, cut 14 (08) | D-59; every open row carries a `[D-59: …]` tag | Approved 13 Dec 2026 |
| 2.x and 3.0 phases (09 §3) and packets 011–026 | `ops/v3/ROADMAP.md`, `BUILD-PACKETS/INDEX.md` | Proposals; each needs the owner's approval when its turn comes |
| Owner additions since (run 135–136) | Packets 027 (calendar feed), 028 (3D icon), 029 (checklists you own); rows K-31–K-44, S-046–S-048 | Planned; K-32 parser built |

## 2. What is left before 2.0 ships, and what you will notice

### Design and UI/UX (the "too much text, too much scrolling" problem)
| Packet / row | What changes on the phone | Why it helps |
|---|---|---|
| 007 Log tab (S-007) | Two segments, Cases and Progress; one "Log a case" button that opens a short sheet; Repeat last × N; "To finish" rows with the missing field as a chip you answer in place; a count line ("counts toward: Epidural, OB") and a toast that shows the number moving; a day wrap-up sheet; import, export, board and rotations move into a ⋯ menu | The Log tab today is one long scroll with progress, notices and history mixed |
| 008 Library three-tier (S-008, W-14, M-12, Y-05a) | Each drug or block page opens on one glance line and number chips; the long text is one tap down | Ends the wall-of-text pages; first content within 160 px of the top |
| 009 v1 screens in the new shell (S-009) | The v1 calculators, pediatric, crisis and reference screens use the same layout, type and buttons; one entry per concept | Ends the "two apps in one" feel and duplicate entries |
| 010 Welcome and onboarding (S-010, Y-18, W-12) | A short demo with a synthetic case, three questions (role, year, program), an in-app feedback button, saved hospitals | Settings stop being hunted for: they are asked once and live in one place |
| Settings (S-049, new from run 136 feedback; IA in 03 §Preferences) | Preferences grouped as You · Appearance · Privacy & suggestions · Data · About, opened from one header button on every tab | Today's bottom link "Preferences, backups & about" is the only way in now |
| Native feel (Y-11, Y-11b, Y-11c) | Bottom sheets for create and edit, swipe actions on log rows, press and hold | Fewer screens to go through |
| 029 core (S-046–S-048) | Make, rename, reorder, collapse and version your own checklists; edit on the case and choose "this case only" or "update my list" | Owner feedback, run 136 |
| Icon (K-38–K-40) | The new 3D icon in the 2.0 build (D-65) | Waits on your art |
| Calendar core (K-31–K-35, K-42) | Paste your QGenda or calendar link; Today shows "OB call · 17:00 to 07:00"; Plan shows tomorrow | D-62 |
| Budgets as a release check (S-020), largest text pass (S-013, B-09, Y-02a, Z-02d) | Every tab root measured; nothing cut at the largest text size | Keeps the cleanup from sliding back |

### Engineering and trust (mostly invisible, required to launch)
Device checks (S-013, S-014, L-01–L-06: Maestro flows, offline, interruptions), the AI path through the proxy with its
budget meter and no logged bodies (C-14, C-15, C-22, C-23, C-25, C-31), account deletion and sign-in on a real inbox
(C-08, C-06a, C-32), environments and backups (C-21), the security review (C-20, P-07), production pointed at gas-prod
(L-27), one supervised live ACGME filing with a consenting resident (D-31), the content rulings (V-D52 rows, M-18), and
the App Store items (L-10 to L-17: review notes, privacy label, support URL, listing).

### Rough size
About 15–20 more build sessions for the flow and the owner additions, plus about 6–8 for device, trust and release,
plus your time on the phone and the content rulings. Session counts are estimates (Fable's were too).

## 3. What 3.0 holds (proposals until you approve each stage)

| Stage | Name | Main features | Design and engineering |
|---|---|---|---|
| 2.x | Foundations after launch | One identity for a case across board, plan, log and filing (011, 012); attending card (015); patient-aware dose arithmetic with clinician review (016); deficit guidance and graduation forecast (017); "text my attending" and hand-off card (018); content packs (024); encrypted store, sign-in, sync (025, 026); alternate app icons (K-43); checklist suggestions from the attending card (K-44) | Repository and record envelope; encrypted database (a native module: your approval) |
| 3.0-1 | The companion everywhere | Atlas inside the case (019, study first); Lock Screen widget and tomorrow brief (020); Share to Gas and board photo (021); Live Activity as a case clock (022); one-tap on-device dictation (023); Siri; the rest of the calendar feed and background refresh (K-36, K-37, K-41) | App Group, extensions, native modules; each approved in its packet (D-60 FR6) |
| 3.0-2 | Learn from your cases | Case Echo, review cards with Anki export, likely attending questions, ask your log in plain words, CA-1 path, Gas Wrapped recap (K-29) | Every card carries a source; golden sets before release |
| 3.0-3 | Together | Shared attending knowledge base (Phase F), co-resident checklist and template sharing (K-08), guideline watch (Phase N), call mode | Multi-user tenancy, moderation, budget caps |
| 3.0-4 | Programs | Program-director dashboard, gaps, assignment helper (Phase I), web, de-identified | Small-cell suppression, row-level security; nothing charged before D-03 changes |

## 4. How to move from 2.0 to 3.0

1. **Close 2.0 on the ledger, not on a feeling.** `python3 scripts/finish_line.py` must show 0 open 2.0 rows, or each
   remaining one moved by a decision you record. Ship, then let TestFlight testers use it for two to four weeks; their
   feedback issues become rows (R-04).
2. **One planning session per stage, before any building** (studio rule §8). Prompt: `ops/prompts/V3-INTAKE.md`. It reads
   `ops/v3/STATE-OF-2.0.md` (regenerate with `python3 scripts/state_brief.py`), `ops/v3/ROADMAP.md`, the plan inbox
   and your feedback, then writes that stage's ledger table and packets. You approve the stage in chat; it becomes a
   D-number.
3. **Then build packet by packet** with the packet prompt you already use (`ops/BATON.md`, `INDEX.md`, one packet,
   evidence, push).

### Which model for what
| Work | Model | Why |
|---|---|---|
| Planning a stage, design reviews, the big audit before release (like run 133) | The strongest Claude model available (Fable- or Opus-class) | Long context, judgment across the whole repo; expensive, so use it for plans and reviews, not routine building |
| Packets marked Opus-class (case identity, sync, encrypted store, parser, AI path) | Opus-class Claude | Correctness and privacy risk |
| Packets marked Sonnet-class (screens, Library pages, onboarding, checklists) | Sonnet-class Claude, or Codex | Specified work; cheaper |
| v1 screens in the new shell, mechanical moves, test sweeps | Codex or Gemini | Follows a packet well; alternate when one hits a limit (Phase X, `ops/guides/MULTI-MODEL.md`) |
| Second opinion on a plan | A different model writing its own file in `ops/v3/PLAN-INBOX/` | Two models agreeing is evidence (ROADMAP intake) |

### How to keep improving (the loop)
- **Feedback:** use the GitHub "App feedback" form from your phone (`ops/guides/TESTFLIGHT-LOOP.md`); each issue becomes
  a row and is closed with the commit that fixed it.
- **A TestFlight build every 1–2 weeks** from `main`, checking "About this build" shows the commit in the session's final
  message. A build from an old copy (like 543a38f in run 136) shows old bugs that are already fixed.
- **Monthly loop (Phase R):** research, competitor changes, guideline watch, new ideas into the plan inbox.
- **Before each release:** one strongest-model review of the whole app, like run 133, whose findings become rows.
