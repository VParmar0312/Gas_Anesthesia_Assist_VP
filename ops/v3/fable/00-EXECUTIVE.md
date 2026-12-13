# 00 · Executive summary

**Run 133, Z-03, Claude Fable, 13 Dec 2026. Final for this run.** Everything it points to is in this folder.

| Pass | Document | State |
|---|---|---|
| 1 | `01-V2-DIAGNOSIS.md` | done |
| 2 | `02-MARKET-AND-CAPNOLOG.md` | done |
| 3 | `03-VISION-AND-IA.md` | done |
| 4 | `04-DESIGN-SYSTEM.md` | done; **`04-mockups.html` was cut** (budget went to the packets and the build). The six ASCII wireframes in 04 §6 stand in for it |
| 5 | `05-CASE-FLOW-SPEC.md` | done |
| 6 | `06-FEATURES.md` | done |
| 7 | `07-ARCHITECTURE.md` | done |
| 8 | `08-V2-ROADMAP-REFACTOR.md` | done (a proposal; the ledger is untouched) |
| 9 | `09-MASTER-PLAN.md`, `BUILD-PACKETS/` (26 packets + `INDEX.md`), `ops/v3/PLAN-INBOX/2026-12-13-claude-fable-master.md` | done |
| 10 | Build | Logic and tokens, packet 001 on the case page, packet 002 components in the catalogue (below) |

## Verdict on V2

The engine is strong and rare: one case record, on-device de-identification, cited checklists for 455 setups, a safe
ACGME filing protocol, 1,085 tests. The surface hides it: screens are lists of equal-weight buttons and sentences, with
up to 13 controls and 133 words above the fold. The fix is structural and small in count: one capture sheet, one case
page built from collapsible sections, one ask-to-finish log step, and a design system that enforces one primary action
and a word budget per screen. It is not a rewrite.

## V3 thesis

Gas is the resident's case companion: give it anything about a case and it prepares you tonight, stands beside you in
the room, and files the log when you are done. Tabs keep their names and gain a tense (Today next, Plan before, OR
now, Log after, Library learn). 3.0 extends the same case outward (widget, share sheet, Live Activity, dictation, the
atlas inside the case), then into learning from logged cases, then program features. Capnolog is matched on logging
speed and beaten on preparation, provenance and privacy (02).

## Top 10 changes (01 §7 → packet)

| # | Change | Packet |
|---|---|---|
| 1 | Typed attending and site save themselves (severity 4 today: lost without a Save tap) | 001 |
| 2 | Logging asks for what is missing as one-tap questions, then shows every field with its source | 005 |
| 3 | Case page: three stages, collapsible sections, ≤ 24 controls rendered (88 today) | 004 |
| 4 | The text field comes first; consent is one line and a sheet, wording unchanged | 003 |
| 5 | One Capture sheet replaces four capture screens | 003 |
| 6 | One primary action per screen; colour has one meaning each (purple = Suggested, red = crisis) | 002 |
| 7 | Today answers "what is next" with one hero case card | 006 |
| 8 | Logging shows what the case counts toward before saving and what moved after | 007 |
| 9 | Library pages open on a glance line and number chips; deep text is one tap down | 008 |
| 10 | v1 screens move into the new shell; no "(v1)" labels, nothing withheld | 009 |

## Top 5 features (06)

1. **Ask-to-finish logging** (F01, 2.0).
2. **Count line and toast** (F02, 2.0): what this case counts toward, before and after saving.
3. **Day wrap-up** (F09, 2.0): finish every case of the day in one sheet.
4. **Tally logging** (F16, 2.0): repeat a case × N.
5. **Depth by training year** (F48, 2.0): Full, Focused or Minimal view of the same record.

Next in rank: patient-aware dose arithmetic (F03, needs clinician review), the attending card (F05), the atlas in the
case (F06).

## The 2.0 finish line (08 §3)

Of 258 open rows: keep 72, rescope 10, merge 15, move 147 to 2.x or 3.0, cut 14. 2.0 ships after three stages:
**the flow** (packets 001–010, 18 sessions), **it works on a phone** (013, 014, one supervised live filing, device
performance; 4 sessions plus owner time), **trust and release** (case-builder score, tester sign-in, TestFlight, App
Store). About 32 sessions in all. **Approved by the owner on 13 Dec 2026 (D-59) and applied:** ledger Phase S, `[D-59: …]`
tags on every other open row, `python3 scripts/finish_line.py` (110 open rows in 2.0).

## What was built in Pass 10 (verified: ran the commands, read the output)

| Commit | What | Numbers |
|---|---|---|
| c1ca0af | `expo/content/logQuestions.ts`: the pure logic of ask-to-finish (packet 005). One ordered question per ACGME field a case owes; options are only values the form accepts; an invalid answer changes nothing; a typed answer holding an identifier is refused | tests 1,067 → 1,080 |
| 9b55a33 | `expo/constants/theme.ts`: `roles(palette)` and the `orDim` palette (packet 002 start). Not yet used by a screen | tests 1,080 → 1,085; every role ink ≥ 4.5:1 in light, dark and OR-dim, ≥ 7:1 with increased contrast |

| (packet 001) | Z-02b: typed attending and site on the case page save on blur, on Return and before logging; Save buttons removed | tests → 1,088; Planner journey 13 → 11 taps, neither field owed after logging |
| 3db4f26 + next (packet 002) | Nine Flowline components in `expo/components/flow`, flags, `scripts/surface-budget.js` | tests → 1,099; `/catalogue` axe 0, small targets 0, contrast 0 failures; budgets report 11 of 13 screens over (none enforced yet) |
| (packet 005, S-005 in progress) | The case page's "Case done · log it" opens a log sheet: one-tap questions for owed ACGME fields, then the entry and one button. In-place field controls removed | tests → 1,110; Planner journey 11 taps with 2 fields owed → 15 taps with 0 owed; `/catalogue` axe 0, contrast 0 failures |
| (packet 005, second step) | "Just log it" on the paste screen opens the new case on its log sheet; answer haptic | tests → 1,112; pasted note → logged in 10 taps, 18 characters, 0 owed (target 5 taps not met; needs the Capture sheet) |
| (packet 004, S-004 step 1) | Pure placement rules for the case page: ten fixed sections, do or know, depth. No screen changed | tests → 1,121; agreement with hand labels 92.5% / 96.5% on the tuning sample, 80% / 86% held out (target 90%) |
| (packet 004, S-004 step 2) | The case page draws its checklist in the fixed sections, collapsed with progress; Watch-for items have no checkbox; suggested items have Accept and Dismiss | tests → 1,123; controls rendered on the lap chole case page 88 → 54; above the fold unchanged (4 controls, 80 words, 2 primary) |
| (packet 004, S-004 steps 3–4) | The top of the case page is one "Getting ready" line that opens to the full lines and the add buttons; a Checklist depth control (Full · Focused · Minimal, default Full); a ranked tool row of at most four chips under the header | tests → 1,132; above the fold 4 controls / 80 words / 2 primary buttons → 8 / 57 / 0 (budget 7 / 40 / 1: controls and words not met); tool row 77% of expected tools shown, 81% of chips expected on 8 synthetic cases (targets 80% / 90% not met, S-030) |

After each commit: `npm run check` exit 0, mock ACGME e2e 17/17, `npx expo export --platform web` builds. Packet 001 changes one screen (the case page's
finish section). No clinical value, dependency or native config changed. Ledger rows marked: Z-03 and Z-02b.

**One finding from the build, for intake:** a pain case that carries an open ASA question stays "owed" forever,
because `openRequiredAsks` counts it and `answerAsk` refuses ASA on a pain case (`expo/content/caseWorkspace.ts`).
I have not found a path that creates this state (board lines make procedure cases); `logQuestions` skips it. Add a
row to drop procedure-only asks from a pain case.

## Not verified, or judgment only

- Nothing was checked on an iPhone, in VoiceOver or at real AX5; pack numbers come from the web export at 375×667.
- The SF Symbol names in 04 §2.6 do not apply: the app draws lucide icons (`expo/components/ui/icons.ts`), which the Flowline components use.
- Capnolog facts come from `ops/review-pack/COMPETITORS.md` (public pages read in run 132), not from using the app.
- Session counts are estimates. The warm OR-dim text is a hypothesis (Y-14).
- No live model call was made; case-builder quality is as last recorded in `ops/evals/accuracy.md`.

## Next

1. Owner: read this page and `09-MASTER-PLAN.md` §7 (six questions, each with a default).
2. The intake (Z-04) is done. Questions 2–6 are still open with their defaults.
3. Build `BUILD-PACKETS/INDEX.md` in order. Packets 001 and 002 are built. Next: Claude 004 (case page) or 003 (Capture); Codex 009; Gemini 008.
