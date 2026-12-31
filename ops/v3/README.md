# Gas 3.0 planning

**Written:** 11 Dec 2026 (120th run, X-06). **For:** the owner and any model planning Gas 3.0 (Claude, Codex,
Gemini). **Rule:** a plan never edits `ops/LEDGER.md` directly. It goes into the inbox, and the intake session
(`ops/prompts/V3-INTAKE.md`) turns accepted items into ledger rows. Two models can then plan at the same time without
overwriting each other, and every 3.0 row has a reason and an owner approval behind it.

## How a plan becomes work

```text
state brief ──▶ plan(s) in PLAN-INBOX/ ──▶ intake session ──▶ ROADMAP.md (owner approves) ──▶ ledger phase tables
(generated)     one file per model/topic    checks DECISIONS,    merged, ranked,             built in later sessions
                                            dedupes, asks        owner questions in
                                                                 OWNER-REVIEW
```

1. **Brief.** Run `python3 scripts/state_brief.py`. It writes `STATE-OF-2.0.md`: what exists, what is left, what is
   blocked, and every owner decision by id. A planner reads it first, so it neither re-plans finished work nor re-asks
   a decision.
2. **Plan.** Each planning model writes one file in `PLAN-INBOX/`, named `YYYY-MM-DD-<tool>-<topic>.md` (for example
   `2026-12-15-codex-roadmap.md`), in the format below. Plans do not touch code.
3. **Intake.** One session runs `ops/prompts/V3-INTAKE.md`. It reads every new inbox file, merges and ranks them into
   `ROADMAP.md`, writes the owner's questions into `ops/OWNER-REVIEW.md`, and marks each inbox file `Status: taken in`.
4. **Approve.** The owner reads `ROADMAP.md` and says which themes go ahead. Each approval is recorded in
   `ops/DECISIONS.md` as a new D-number.
5. **Rows.** A planning session writes the whole phase table for each approved theme in `ops/LEDGER.md`
   (studio-hq `standards/LEDGER-SPEC.md`). Building starts in the session after that (studio rules §8).

## Plan file format (PLAN-INBOX/*.md)

```markdown
# <Topic>: plan by <tool and model>, <date>

Status: new            <!-- new | taken in (intake commit) -->
Read before writing: STATE-OF-2.0.md at commit <hash>, DECISIONS through D-<n>

## Themes (each one a candidate ledger phase)

### T1. <name>
- Problem: who is stuck, on what, and how we know (a ledger row, feedback issue, a competitor's page or another source).
- Outcome: what is measurably true when it is done (a number with a unit, a flow in N taps, a test).
- Items: 3–12 candidate rows, each "verb + object", with the evidence that would close it.
- Depends on: other themes, owner items (GAS2-…), decisions (D-…).
- Conflicts with: any decision it would need changed (say which and why; never assume it changes).
- Size: S / M / L sessions. Risk: clinical, privacy (D-07), App Store (D-05), ACGME (D-13).

## Not doing, and why
## Questions for the owner (each with choices and the default if nobody decides)
```

## Files

| File | What it is | Who writes it |
|---|---|---|
| `STATE-OF-2.0.md` | Generated brief | `scripts/state_brief.py` only |
| `PLAN-INBOX/` | Raw plans, one per model or topic | Planning models |
| `ROADMAP.md` | The merged, ranked 3.0 roadmap | The intake session; the owner approves |

## Competitors

Read on 28 Nov 2026; monthly read in `PLAN-INBOX/2026-12-16-claude-monthly-read-december.md`. Open the page again before you state what a product does.

| Product | Pages |
|---|---|
| Capnolog, the main benchmark | https://capnolog.com/features/, /help/, /pricing/, /programs/; https://apps.apple.com/us/app/capnolog/id6781694116. Its Chrome extension is retired |
| Anesto | https://apps.apple.com/us/app/anesto-anesthesia-case-log/id6759203365 |
| Follie | https://apps.apple.com/us/app/follie-all-in-one-anesthesia/id6760919266 |
| ACGME Case Logs | https://apps.apple.com/us/app/acgme-case-logs/id1462667153 (1.2 of 5 from 88 ratings, 16 Dec 2026) |
| ACGME Anesthesia Case Log Helper (Chrome) | https://chromewebstore.google.com/detail/acgme-anesthesia-case-log/chdbgmefimnnadeopbecgfjeghchojhk |
| UNIRA (surgery) | https://apps.apple.com/us/app/unira-ai-for-surgeons/id1573054600 |

Not looked at: MedHub, New Innovations, QGenda, Amion.
