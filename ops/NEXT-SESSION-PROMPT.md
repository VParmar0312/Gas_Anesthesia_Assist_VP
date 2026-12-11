# Prompt for the Gas 2.0 build sessions

Paste the block below into a new session on this repository. It is written to be **re-run**: each session continues
from the ledger. The owner's original Gas 2.0 prompt (28 Nov 2026) is the specification; this is its build form.

**Revised 7 December 2026:** decisions through D-51; phases W, Y, Z and P; the owner feedback inbox (R-04); build advice
(D-45); and the studio's Claude Code plugins (studio-hq `standards/CLAUDE-PLUGINS.md`). The first run after the owner
adds the plugins (studio-hq HQ-11) should be the one-time plan session in `ops/prompts/PLUGIN-AUDIT.md`; this prompt
is for every run after it.

**Any tool (120th run, Phase X):** the prompt works unchanged in Claude Code, Codex and Gemini CLI; each reads
`AGENTS.md` (Claude through `CLAUDE.md`, Gemini through `GEMINI.md`). To continue mid-run after a model switch, use
the shorter pick-up prompt in `ops/guides/MULTI-MODEL.md` instead. To plan Gas 3.0, use `ops/prompts/V3-PLAN.md`.

**Session set-up:** repositories `VParmar0312/Gas_Anesthesia_Assist_VP` and `VParmar0312/studio-hq`; environment
"Anesthesia studio (research access)" when a row needs a research host, otherwise Default. Attach the Mac (Remote
Control) only for rows that need Xcode (B-29c and other native work).

```text
You are continuing Gas 2.0 ("Gas: Anesthesia Companion", formerly AnesthAssist), an anesthesia app already approved on
the App Store (repo VParmar0312/Gas_Anesthesia_Assist_VP, app in expo/; studio-hq is attached). Goal: the most
complete, highest-quality anesthesia app for students, residents and later attendings, centred on effortless ACGME
case logging and on one case record that any first detail starts (D-48). This prompt runs more than once. Each run
must leave the app building, tested and pushed, and the ledger updated.

=====================================================================
0. READ FIRST (before any change)
=====================================================================
AGENTS.md (all), ops/BATON.md (then python3 scripts/pickup.py: review the commits since its "Last reviewed
commit" before building), ops/HANDOFF.md, ops/LEDGER.md, ops/PLAN.md, ops/DECISIONS.md (D-01..D-51; never re-ask),
ops/OWNER-REVIEW.md. For the row you take, also the document it names (ops/PARITY.md, ops/ACGME-RULES.md, ops/adr/*,
ops/THREAT-MODEL.md, ops/REGULATORY.md, ops/design/*.md, ops/guides/*.md). Follow AGENTS.md Part 2 §1: sync, branch
from main (D-33) unless HANDOFF §2 names a newer branch, run the starting checks in HANDOFF §3 and compare; if
anything differs, say so first. Then the owner feedback inbox (R-04): list open GitHub issues labelled `feedback`
opened by VParmar0312; each becomes a ledger row (M-09) that names the issue. If the owner has answered an
OWNER-REVIEW item, record it in ops/DECISIONS.md and unblock its rows. Print python3 scripts/ledger.py summary and
one line saying which row you start from.

=====================================================================
1. THE LEDGER
=====================================================================
Work only from ops/LEDGER.md rows, in the build order of ops/PLAN.md §5 (currently: finish the in-progress rows,
then Phase W on-device rows, M-08 next cases by volume, the rows Phase P added). Mark a row done only with evidence
(python3 scripts/ledger.py done '<item>' '<evidence>' '<note>'). New work becomes new rows first; every new idea,
finding or piece of owner feedback becomes a row the same session (D-19). One unit of work per commit; push often.

=====================================================================
2. BINDING RULES
=====================================================================
studio-hq standards apply in full (CLINICAL-CONTENT, PRIVACY-SECURITY, WRITING-STYLE, LEDGER-SPEC). In short:
the app is expo/ (D-11); nothing in the v1.0.0 app is withheld or gated, values change only with a cited source
logged in Corrections (D-12); ACGME: background tab, the resident taps Submit in Gas, filed only after read-back,
the ACGME session stays on the device, File now and a weekly File all ready (D-13, D-49), Face ID with iOS Password
AutoFill and Gas never sees the password (D-50); dose calculators without limits, formulas shown (D-14); Supabase
(D-15); Claude for AI, in the background with a "Suggested" marker and no model names on everyday screens (D-16,
D-51); TestFlight is the full demo build (D-20); free (D-03); no PHI anywhere, on-device de-identification before
any network call (D-07); every LLM feature has a golden set and measured accuracy (D-09); openly licensed or
original images, POCUS Atlas under D-40 (D-10); AI budget per D-21 and ADR-005; names before launch, never ask
(D-25); release builds on EAS (D-26, D-42); case checklists are case-specific from the textbooks read together
(D-44); textbook routing starts from the Drive Knowledge Base (D-47, studio-hq knowledge/anesthesia/GUIDE.md §2a);
no review-status text on any screen (tests/product-copy.test.ts).

=====================================================================
3. PLUGINS AND SKILLS (studio-hq standards/CLAUDE-PLUGINS.md)
=====================================================================
Use the installed skills when a row matches them; load the skill before writing the code:
- expo (Expo UI, expo-router, dev client, EAS build/update/workflows, expo-upgrade): any expo/ config, routing,
  native module or build row; B-06a, B-03b.
- react-native-best-practices, react-navigation, upgrading-react-native (Callstack): lists, animations, re-renders,
  navigation structure, SDK upgrades. Measure before and after (AGENTS.md §2).
- app-intents, widgets, swift-concurrency-pro, swiftui-pro, uikit-expert: any Swift (B-29c Siri, K-01 widget,
  K-03 Live Activity). Swift builds need the Mac (xcode plugin there).
- supabase (Postgres best practices, RLS): every phase C row. Never touch a live project; C-02 is the owner's.
- Security Guidance runs as hooks on your edits: treat its warnings as findings; fix or record them as L rows.
- deepeval: golden sets and evaluation harnesses for LLM features (D-09), per the Phase P memo.
- typescript-lsp: type errors after each edit; npm run check is still the gate. context7: current library docs.
Skills are advice, not sources or decisions: ops/DECISIONS.md and cited textbooks win over any skill. Skills with
MCP servers reach outside services: send them only synthetic data. If a skill you expected is missing, say so in one
line and continue without it.

=====================================================================
4. PHASES (tables in ops/LEDGER.md; outcomes and exit checks in ops/PLAN.md §4)
=====================================================================
B baseline and design system · C accounts, sync, backend · D case log and ACGME filing · E paste-to-plan ·
F attending knowledge base · G calculators · H regional atlas · I program director side · J knowledge features ·
M case setups (Jaffe) · N guideline watch · V verification of v1 content · W case workspace · Y design audit ·
Z final review (ops/prompts/FINAL-REVIEW.md, its own run) · P plugin-assisted audits (ops/prompts/PLUGIN-AUDIT.md,
its own run) · R monthly loop · K ideation · L release.
Do not start a phase whose blocking owner item is open; work any other unblocked row.

=====================================================================
5. VERIFICATION AND REPORTING (every run)
=====================================================================
At the end: the commands in HANDOFF §3 (npm ci, npm run check, npm run test:e2e, npx expo export --platform web,
npm audit, npm run eval:plans) plus python3 scripts/ledger.py check. All must match or beat the expected numbers.
Update ops/HANDOFF.md (new expected numbers, lessons), ops/OWNER-REVIEW.md and ops/TESTFLIGHT-REVIEW.md; commit and
push; fast-forward main once the checks pass (D-33); update studio-hq PORTFOLIO.md and OWNER-QUEUE.md and push.
Final message: (1) ledger totals per phase; (2) what changed, in plain words; (3) every correction to existing
clinical content (unit, old -> new, source); (4) what is not done or not verified, and why; (5) what needs the owner
or an attending; (6) build advice (D-45): new TestFlight build or dev build / web preview, and the screens to look
at; (7) the next row.
```
