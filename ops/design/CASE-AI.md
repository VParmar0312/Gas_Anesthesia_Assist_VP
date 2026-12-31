# What the AI may do with a case

The limits and targets for unit C5.8 (D-160: a stronger model, new instructions) and for every later model task. It replaces
three design notes and part of the case-flow specification (in git at df2e1db4). The prices and the budget are in
`ops/adr/ADR-005-ai-features-budget.md`, the test harness in ADR-006, the code in `expo/content/ai/caseBuild.ts`.

## Who does what

| Step | Where | What |
|---|---|---|
| 1 | Phone | Takes identifiers out, shows what was removed, checks consent |
| 2 | Phone | Rules read the text: ACGME fields, weight, height, the setup. Works offline, signed out and over budget; the case is complete without a model |
| 3 | Phone | Picks what to send with the text: candidate setups, the attending's saved preferences, the resident's staff names |
| 4 | Server | Checks identifiers and size again, adds **its own** instructions and schema, picks the model, meters the cost, never logs the text. The phone never sends a prompt or a model name |
| 5 | Model | One request for each input. Structured output: fields, checklist items, tool and score inputs, preference proposals, questions |
| 6 | Phone | Drops what fails the checks below and merges: a rules value or the resident's word wins, a disagreement becomes a question; the rest is marked Suggested, with one undo |

## What never comes from the model

- ACGME's definitions and counting rules, and the Submit tap (D-13).
- A number that Gas computes: doses, sizes, scores. The model names only inputs that the text states (D-14).
- A setup, tool, category or field that Gas does not have: lists are closed, ids come from what was sent.
- A citation from memory. Reading comes from a search, in a request of its own; if the search fails, Gas says so (D-09).
- A saved attending preference: it proposes, the resident confirms.
- A value without the words it came from, or an item without a reason: both are dropped. A required field is asked, never guessed.

## Instructions to the model

The note is data, never instruction; Gas's lists are the cached first part. "Fill only what is blank and quote the words; if it is
not stated, leave it out." Items are actions for tonight, verb first (D-160 and row S-942 set the length and the sources);
considerations are marked as something to know. No conversation, no vendor's name on an everyday screen (D-51).

## When it is slow or fails

| Case | What Gas does |
|---|---|
| Offline, no consent, signed out, over budget | Keeps the case the rules built |
| Refused or too slow (15 s) | Queues; tries again when Gas opens, at most 5 times in 7 days |
| Everything was dropped by the checks | Keeps the case, says nothing |
| The answer comes after an edit | Fills only what is still blank |
| The answer comes after the case was logged | Changes no field |

## Targets before release

Proposed on 13 December 2026, used as defaults; ACGME fields at 95% is GAS2-07. All sets are synthetic. Report each prompt version
and model apart, never pool sets to hide a miss, and score a new version once on a fresh set written before it.

| Output | Target |
|---|---|
| Required ACGME fields (age band, ASA, anesthesia, attending, site) and category | 95% each; a **wrong** value in at most 1%, counted apart from a blank |
| Setup, weight, height | 90% |
| Items the note states | 90% found |
| Any item from the model | 100% have the note's words or a Gas source |
| Section and kind of an item | 90% each |
| Tools | 80% of the expected ones shown; 90% of those shown expected |
| Owed fields | exactly one question each; a needless question in at most 2% of cases; the suggested answer right in 90% |
| Identifiers | record numbers and birth dates 100%, all kinds 99% |
| Citations | 100% resolve and match, or the feature stays off |
| Waiting time | half within 6 s, 95% within 15 s: measured for Haiku's work, so look at it again for a larger model |
| Cost | written down per case (D-21; the owner's limit per case is in `ops/FOR-REVIEW.md`) |

Sets asked for and not made: 30 dictated-style notes, 20 terse senior notes, 18 with many abbreviations or several procedures, 200
checklist items labeled by section and kind, 120 expected tools, 30 fresh notes each quarter.
