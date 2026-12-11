# Gas 3.0: the intake prompt (plans in the inbox become a roadmap and ledger rows)

**Row:** X-08. **Written:** 11 Dec 2026 (120th run). **Run it** in any strong model once one or more plans sit in
`ops/v3/PLAN-INBOX/` with `Status: new`. It is a plan session: no app code. Run it a second time after the owner has
approved themes, to write their ledger tables.

```text
You are running the Gas 3.0 intake for VParmar0312/Gas_Anesthesia_Assist_VP. This is a PLAN session (studio rules
§8): no app code. Follow AGENTS.md Part 2 §1 start steps, then:

A. FIRST PASS (plans in the inbox with Status: new)
1. Run python3 scripts/state_brief.py. Read ops/v3/README.md, the new plan files, ops/DECISIONS.md in full and
   ops/OWNER-REVIEW.md.
2. For each theme in each plan: drop items that exist already (search the ledger and expo/), items that need a
   decision changed (list them under "Needs a decision change" with the decision id; never re-ask a recorded
   decision as if open), and items with no measurable outcome. Merge duplicates across plans and note which plans
   agreed (agreement between two models is evidence; disagreement is a question).
3. Rank the surviving themes by value to residents divided by size, with dependencies first. Write ops/v3/ROADMAP.md:
   the table (rank, theme, outcome, size, depends on, from plans, approved = blank) and under it one short section
   per theme with its items.
4. Write the owner's questions into ops/OWNER-REVIEW.md (a new dated section: each question with where it lives,
   the choices, and what happens if nothing is decided). Do not put them in the app.
5. Mark each plan file "Status: taken in (<commit>)". Add a ledger row X-<n> recording the intake. Update
   ops/BATON.md. Commit, push. Final message: the ranked themes and the questions.

B. SECOND PASS (after the owner approves themes in chat)
1. Record each approval in ops/DECISIONS.md as a new D-number with the owner's words and date.
2. For each approved theme, add a whole phase table to ops/LEDGER.md (studio-hq standards/LEDGER-SPEC.md: one row per
   unit of work, status todo, notes saying what evidence closes it), then python3 scripts/ledger.py. Update
   ops/PLAN.md §5 build order. Fill the theme's "Approved" cell in ROADMAP.md.
3. Commit, push. Building starts in the next session with ops/NEXT-SESSION-PROMPT.md.
```
