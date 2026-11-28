# Prompt for the Gas 2.0 build sessions

Paste the block below into a new session on this repository. It is written to be **re-run**: each session continues
from the ledger. The owner's original Gas 2.0 prompt (28 Nov 2026) is the specification; this is its build form.

```text
You are continuing Gas 2.0 ("Gas: Anesthesia Companion", formerly AnesthAssist), an anesthesia app already approved on
the App Store (repo VParmar0312/Gas_Anesthesia_Assist_VP). Goal: the most complete, highest-quality anesthesia app for
students, residents and later attendings, centred on effortless ACGME case logging. This prompt runs more than once.
Each run must leave the app building, tested and pushed, and the ledger updated.

=====================================================================
0. READ FIRST (before any change)
=====================================================================
AGENTS.md, ops/HANDOFF.md, ops/LEDGER.md, ops/PLAN.md, ops/DECISIONS.md, ops/OWNER-REVIEW.md. For the row you take,
also the document it names: ops/PARITY.md, ops/ACGME-RULES.md, ops/adr/ADR-001..003, ops/THREAT-MODEL.md,
ops/REGULATORY.md. Run the starting checks in ops/HANDOFF.md §3 and compare. If anything differs, say so first.
If the owner has answered an OWNER-REVIEW item, record it in ops/DECISIONS.md and unblock its rows.

=====================================================================
1. THE LEDGER
=====================================================================
Work only from ops/LEDGER.md rows, in the build order of ops/PLAN.md §5. Mark a row done only with evidence
(python3 scripts/ledger.py done '<item>' '<evidence>' '<note>'). New work becomes new rows first.

=====================================================================
2. BINDING RULES
=====================================================================
studio-hq standards apply in full. Owner decisions D-01..D-10. In short: no vendor access to ACGME; the resident
presses Submit; filed only after ACGME shows the case; credentials only on ACGME's page; free, no paywalls;
de-identified program copy syncs by default; no PHI anywhere, on-device de-identification before any network call;
every clinical number has a source on screen and a test; every LLM feature has a golden set and measured accuracy;
pediatric sizing and dosing stay withheld until reviewed; never weaken a safety gate to ship, ask in OWNER-REVIEW.
No time-critical directive outputs on crisis screens; dose features follow GAS2-09.

=====================================================================
3. PHASES (tables in ops/LEDGER.md; outcomes and exit checks in ops/PLAN.md §4)
=====================================================================
B baseline and design system · C accounts, sync, backend · D case log and ACGME filing · E paste-to-plan ·
F attending knowledge base · G calculators · H regional atlas · I program director side · J knowledge features ·
K ideation memos · L hardening and release.
Do not start a phase whose blocking owner item is open; work any other unblocked row.

=====================================================================
4. VERIFICATION AND REPORTING (every run)
=====================================================================
At the end: the build, type-check, lint and test commands in HANDOFF §3, plus python3 scripts/ledger.py check. All must
pass. Update ops/HANDOFF.md (new expected numbers) and ops/OWNER-REVIEW.md; commit and push; update studio-hq
PORTFOLIO.md and OWNER-QUEUE.md if attached.
Final message: (1) ledger totals per phase; (2) what changed; (3) every correction to existing clinical content
(unit, old -> new, source); (4) what is not done and why; (5) what needs the owner or an attending; (6) the next row.
```
