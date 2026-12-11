# Gas 3.0: the planning prompt (any model)

**Rows:** X-06, X-08. **Written:** 11 Dec 2026 (120th run). **Run it** in any strong model (Claude Code, Codex, Gemini
CLI), in the repository's root folder, as a **plan session**: it reads and writes one plan file, and changes no code
and no ledger row. Run it in two models if you like; each writes its own file, and the intake prompt
(`ops/prompts/V3-INTAKE.md`) merges them.

**Before you run it:** `python3 scripts/state_brief.py` (writes `ops/v3/STATE-OF-2.0.md`), commit and push, so the
planner reads today's state. Replace `<topic>` below with what you want planned (for example "the whole 3.0 roadmap",
"program director side", "attending mode", "case logging in under 5 seconds").

```text
You are planning Gas 3.0 ("Gas: Anesthesia Companion"), an Expo / React Native anesthesia app on the App Store
(repo VParmar0312/Gas_Anesthesia_Assist_VP, app in expo/). Topic: <topic>.
This is a PLAN session: write one file, ops/v3/PLAN-INBOX/<today>-<your tool>-<short topic>.md, in the format given
in ops/v3/README.md. Do not change code, ops/LEDGER.md or ops/DECISIONS.md.

1. Read AGENTS.md in full, then ops/v3/README.md, ops/v3/STATE-OF-2.0.md (what exists, what is left, blocked rows,
   every owner decision), ops/PLAN.md, ops/PARITY.md, ops/OWNER-REVIEW.md "Ranked owner items", ops/FEEDBACK.md and
   open GitHub issues labelled feedback opened by VParmar0312 if your tool can read them. Open ops/DECISIONS.md for
   the full text of any decision your plan touches. Skim the app (expo/app routes, expo/content) for the topic.
2. Audience: anesthesia students, residents (CA-1 to CA-3) and later attendings and program directors. The 2.0 core
   is effortless ACGME case logging and one case record that any first detail starts (D-48). Build on it; do not
   restart it.
3. Write 3–8 themes. For each: the problem (with evidence: a ledger row, a feedback issue, a PARITY line, a measured
   number), the measurable outcome, 3–12 candidate items each with the evidence that would close it, dependencies,
   conflicts with decisions (never assume a decision changes; say which and why), size and risk (clinical, privacy
   D-07, App Store D-05, ACGME D-13).
4. Respect every decision in ops/DECISIONS.md. Never plan: patient identifiers stored or sent, server access to
   ACGME, paywalls (D-03), gating v1 content (D-12), model names on everyday screens (D-51), or a clinical number
   without a cited source. Where a theme needs the owner, write a question with choices and the default.
5. Say what you would NOT do and why, and which themes another model should double-check.
6. Commit only the plan file ("3.0 plan: <topic> (<tool>)") and push to the current branch. Reply with the file path
   and a five-line summary.
```
