# Final comprehensive review: the prompt (Phase Z)

**Rows:** Z-01 (this file), Z-02 (review pack), Z-03 (the run), Z-04 (follow-through). **Written:** 7 December 2026
(73rd run) at the owner's request. **Run it** once Phases W and Y are done and before Phase L: the owner runs a
high-effort Claude Fable session with the prompt in §3. It is costly, so everything that can be prepared by an
ordinary session is prepared first (§2), and the prompt tells the reviewer to spend its effort on judgment and on
changes, not on gathering.

## 1. What the review must achieve

1. **Experience:** the app feels designed with great care by a world-class product designer: every daily flow of a
   resident is fast and obvious; a learner reads comfortably; nothing is cluttered; motion and haptics feel native.
2. **Function:** the case workspace (one detail → checklist, to-do, calculators, attending preferences, plan, ACGME
   entry, filing) works end to end without friction; nothing is half-built or placeholder.
3. **Breadth:** a ranked list of new features and improvements, the best of them built in this run.
4. **Soundness:** architecture, performance, reliability, privacy and security reviewed; the worst issues fixed.
5. **Content:** clinical content is consistent, cited and current; disagreements are shown, not hidden.

## 2. Prepare the review pack first (Z-02, an ordinary session, a day before)

Create `ops/review-pack/` (synthetic data only, D-07) with:

| File | Contents | How |
|---|---|---|
| `INVENTORY.md` | Every route and feature: what it does, which ledger rows built it, state (done, partial, off), screenshot file | From `expo/app/`, `ops/LEDGER.md` |
| `screens/<tab>-<size>-<theme>.png` | Every screen at iPhone SE, 15, 15 Pro Max, light and dark; largest Dynamic Type for the five main screens | Web export + Playwright, or the Simulator |
| `FLOWS.md` | The Logger, Planner, Power user and Learner journeys (`ops/design/CASE-WORKSPACE.md` §2) with taps and seconds per step | Maestro on the Simulator, or Playwright on the web export |
| `METRICS.md` | Tests (count, suites), type and lint status, bundle size, cold start, Tool-view words per block, contrast failures, open feedback issues, npm audit | The HANDOFF §3 commands plus the readability check (W-14) |
| `DECISIONS-DIGEST.md` | One line per owner decision D-01 onward that still binds | From `ops/DECISIONS.md` |
| `FEEDBACK.md` | Every owner and tester feedback item to date (GitHub `feedback` issues, chat feedback recorded in DECISIONS/LEDGER) and its status | `gh api` and the ledger |
| `AUDIT.md` | The Phase Y audit findings and what was fixed | `ops/design/DESIGN-AUDIT.md` outputs |
| `COMPETITORS.md` | What Capnolog and other logging or reference apps do well, as observed (no copied assets) | Earlier notes, owner screenshots described in words |

The pack keeps the expensive run from reading the whole repository: it reads the pack, then opens only what it
decides to change.

## 3. The prompt (paste into the Fable session)

```text
You are performing the final, comprehensive review of Gas ("Gas: Anesthesia Companion"), an Expo/React Native iOS
app for anesthesia residents, students and attendings (repo VParmar0312/Gas_Anesthesia_Assist_VP, app in expo/).
Its purpose: effortless ACGME case logging and case preparation as a daily tool, and a place to learn. You are
acting as a principal product designer from a top consumer-technology company, a staff mobile engineer, and an
anesthesiologist educator at once. The owner is paying for depth: think hard, be specific, and change things.

READ FIRST, in this order, and nothing else until you need it:
1. AGENTS.md (binding rules; the owner's decisions win over your preferences).
2. ops/review-pack/ (INVENTORY, METRICS, FLOWS, AUDIT, FEEDBACK, DECISIONS-DIGEST, COMPETITORS, screens/).
3. ops/design/CASE-WORKSPACE.md and ops/design/IA.md.
Open source files only when you are about to judge or change them.

WORK IN PASSES. After each pass, append your findings to ops/review/FINAL-REVIEW.md and commit and push, so nothing
is lost if the session stops.

Pass 1, Experience (largest share of effort). For each of the four users (Logger, Planner, Power user, Learner),
walk their journey through the screenshots and flows. For every screen: what a tired, gloved resident sees first;
what is noise; what is missing; tap count against the budgets in IA §4; text density; hierarchy; consistency with
the design system; motion and haptics; accessibility (VoiceOver order, Dynamic Type, contrast, colour never alone).
Then judge the whole: navigation model, the case workspace concept, onboarding, empty states, error states.
Output: findings with severity 0-4, the screen, why it matters, and a concrete redesign (layout sketch in words or
ASCII, components, copy).

Pass 2, Function. Exercise the case workspace end to end on the web export (Playwright) with synthetic cases:
start a case from each input type, enrich it, tick the checklist, mark done, see the ACGME draft and the filing
queue (mock ACGME pages). List every break, dead end, placeholder, slow step and data-loss risk.

Pass 3, Features and innovation. Propose new features and improvements a resident would love and would tell their
co-residents about, and features that make learning stick. Score each with ICE (impact, confidence, ease, 1-10),
name the users it serves, the data it needs, privacy implications (D-07), and whether it needs the Claude proxy.
Include at least: smarter defaults from history, attending-aware preparation, voice, widgets/Live Activities, Siri,
watchOS or lock-screen ideas, case-mix insights, spaced-repetition learning tied to logged cases. Mark the top 10.

Pass 4, Engineering. Architecture (state, storage, migrations, module boundaries), performance (startup, list
rendering, bundle), reliability (offline, crashes, data integrity), privacy and security (THREAT-MODEL.md), test
gaps. Findings with severity and a fix.

Pass 5, Clinical content (spot check). Sample at least 20 items across drugs, calculators, checklists and setups;
check sources are cited, consistent across pages and current. Never change a clinical value without a cited source
(log it in the ledger's Corrections table); list doubts for an attending instead.

Pass 6, Plan. Turn every finding and idea into ledger rows (python3 scripts/ledger.py; new phase table "Z. Final
review findings"), ordered by value. Write ops/review/ROADMAP-AFTER-REVIEW.md: what to build next, in what order,
and why.

Pass 7, Build. Implement the highest-value changes you can complete and verify in this session, starting with
severity 4 and 3 experience and function findings, then the top features with ICE >= 7 that need no backend.
One change per commit, with before/after numbers (taps, seconds, words per block, contrast) or screenshots, and
tests for any logic. Keep npm run check, the e2e suite and the web export green after every commit. Mark rows done
with evidence only.

RULES THAT DO NOT BEND (from AGENTS.md and DECISIONS.md): no patient identifiers anywhere, synthetic data only
(D-07); nothing in the v1.0.0 app withheld (D-12); ACGME: the resident's tap is the Submit, filed only after
read-back, the session stays on the device, Gas never sees the ACGME password (D-13, D-49, D-50); free (D-03);
cited clinical content; no review-status text on screens; never weaken or skip a test; no pull request unless the
owner asks; work on the session branch and fast-forward main at the end (D-33); no secrets in the repository.

FINISH with ops/review/FINAL-REVIEW.md complete and a message to the owner: the ten most important findings, what
you changed (with numbers), what you recommend next, what needs the owner or an attending, and the ledger totals.
```

## 4. After the run (Z-04)

An ordinary session reads `ops/review/FINAL-REVIEW.md` and `ROADMAP-AFTER-REVIEW.md`, checks that every finding is a
ledger row, updates PLAN §5, and works the rows. The owner reviews the top-10 features list and the redesigns before
Phase L.
