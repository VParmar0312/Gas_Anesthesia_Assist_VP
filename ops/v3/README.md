# Planning what follows Gas 2.0

Planning a stage starts after 2.0 has shipped and the owner has approved the stage. The order is in `ops/ROADMAP.md`, the rows
are in `ops/LATER.md`, the notes per packet and the ideas without a row are in `ops/v3/PACKETS.md`.

**The rule:** a plan never edits the ledger, the code or `ops/DECISIONS.md`. It is one file in `ops/v3/PLAN-INBOX/`, named
`YYYY-MM-DD-<tool>-<topic>.md` (the first plan makes the folder). So two models can plan at once, and every row has a
reason and an approval behind it. When a plan is taken in, its file is deleted; git keeps it.

## Prompt 1: write a plan (any strong model)

```text
Plan <topic> for Gas (app in expo/). This is a PLAN session: write one file in ops/v3/PLAN-INBOX/ in the format of
ops/v3/README.md. Change no code, no ledger row and no decision.
1. Read AGENTS.md, ops/v3/README.md, ops/v3/PACKETS.md, ops/ROADMAP.md and ops/DECISIONS.md, and what
   `python3 scripts/state_brief.py` prints. Look at the parts of expo/ that the topic touches.
2. Write 3 to 8 themes. Build on what exists: logging that takes no effort, and one case record that any first detail starts (D-48).
3. Keep every decision. Never plan patient identifiers kept or sent, a server that reaches ACGME, a paywall (D-03), v1.0.0
   content withheld (D-12), model names on everyday screens (D-51), or a clinical number without a source.
4. Say what you would not do and why, and which themes another model should check.
Commit only the plan file. Reply with its path and five lines.
```

## The format

```markdown
# <Topic>: plan by <tool and model>, <date>
Status: new.  Read before writing: commit <hash>, decisions to D-<n>
## T1. <name>
- Problem: who is stuck, on what, and how we know (a row, feedback, a competitor's page, a number)
- Outcome: what is measurably true when it is done
- Items: 3 to 12 rows, each a verb and an object, with the evidence that would close it
- Depends on; conflicts with a decision (which, and why); size in sessions; risk (clinical, privacy, App Store, ACGME)
## Not doing, and why
## Questions for the owner (choices, and what happens if nobody decides)
```

## Prompt 2: take plans in

```text
This is a PLAN session: no app code. Follow AGENTS.md Part 2 section 1 first.
1. Read the new files in ops/v3/PLAN-INBOX/, ops/v3/README.md, ops/v3/PACKETS.md and ops/DECISIONS.md.
2. Drop items that exist (search the ledger, ops/LATER.md, the archive and expo/) and items without a measurable outcome. List
   apart those that need a decision changed, with its number. Merge doubles; where two models disagree, ask.
3. Rank by value to residents over size, dependencies first. Write the themes into ops/v3/PACKETS.md and the owner's
   questions into ops/FOR-REVIEW.md.
4. When the owner has approved: record it in ops/DECISIONS.md, add the rows with `python3 scripts/ledger.py add`, delete the
   plan files. Building starts in the next session.
```

## Competitors

Read on 28 November, 12 to 13 December and 16 December 2026, in our own words. Open the page again before you state what a
product does. Prices, ratings and versions are of 16 December.

| Product | What to know | Pages |
|---|---|---|
| **Capnolog**, the benchmark | Free for residents, every feature. 4.2 of 5 from 5 ratings. A counting case in 5 taps, 3 from a template; a line that says what the case will count toward before it is saved; what is missing named; ACGME's own page filled in the app, the resident presses Submit, the list is read back. Plans from a pasted board, attending notes, rotation-aware forms, 124 calculators, a program console. December: edit several cases at once, a call month from a calendar link, holidays and weekends worked, a blocks board, a recovery passphrase, a case counts only with hospital and attending. Its Chrome extension is retired | https://capnolog.com/features/, /help/, /pricing/, /programs/, /changelog/; https://apps.apple.com/us/app/capnolog/id6781694116 |
| **Anesto** | 4.9 from 9 ratings. A spoken or typed sentence becomes a case, sometimes two; it presses ACGME's Submit itself; Siri, widget, Control Center. December: bulk import on a computer, a line placed alone is logged as a procedure, a one-question pearl after a case | https://apps.apple.com/us/app/anesto-anesthesia-case-log/id6759203365 |
| **Follie** | 4.9 from 98 ratings. 276 drugs, 620 procedures, 43 blocks, 34 calculators; a paid question bank | https://apps.apple.com/us/app/follie-all-in-one-anesthesia/id6760919266 |
| **ACGME Case Logs** | 1.2 from 88 ratings, version 3.2 of 2022. Complaints: two-factor sign-in every time, no saved password, a search that cannot be used | https://apps.apple.com/us/app/acgme-case-logs/id1462667153 |
| ACGME Anesthesia Case Log Helper (Chrome) | Fills and submits a shorter form | https://chromewebstore.google.com/detail/acgme-anesthesia-case-log/chdbgmefimnnadeopbecgfjeghchojhk |
| Reference apps | Master Anesthesia (4.9 from 2,024), NYSORA Nerve Blocks (4.9 from 1,172; no landscape, some blocks missing), Vargo ($99.99), Anesthesia Central, the University of Washington's regional reference (its reviewers miss absolute caps on local anesthetic; Gas has them) | App Store ids 1550793078, 912563749, 791467318, 347656772, 1445967461 |
| AI assistants | OpenEvidence (4.9 from 12,387) is trusted because it cites; NYSORA's assistant (4.6 from 73) is criticized for agreeing with wrong statements | ids 6612007783, 6737912287 |
| UNIRA (surgery) | AI case logging and operative notes; a subscription | https://apps.apple.com/us/app/unira-ai-for-surgeons/id1573054600 |

What nobody does well: a case prepared, logged and filed as one thing; names removed before a note is kept or sent; cited
reference tied to the case at hand. People complain about sign-in, renewals and lost purchases more than about content. The web apps
of MedHub, New Innovations, QGenda and Amion were not looked at, only the first two's and Amion's store pages.
