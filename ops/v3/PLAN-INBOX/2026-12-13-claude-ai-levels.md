# Plan inbox: three levels of case suggestions, chosen by the resident

**From:** owner feedback, run 137 (13 Dec 2026), dictated while using the build from `main`. **Written by:** Claude.
**Status:** inbox; not in the ledger until merged into the roadmap. Questions: `ops/OWNER-REVIEW.md` GAS2-AI-1.

## What the owner asked for

One "Improve this case" action with three levels the resident chooses:

| Level | Model (D-53 family) | What it does | Never does |
|---|---|---|---|
| Quick | Haiku | Uses only what Gas already has: its checklists, tools, drug pages, the attending's preferences. Tidies the to-do, adds the 2–4 items most likely missed, picks the calculators | Adds anything without a source in Gas |
| Thorough | Sonnet | Quick, plus guideline and literature points that change practice, a few items the resident may not have thought of | Turns the list into hundreds of items; overwrites the resident's items |
| Deep | Opus | Thorough, plus generated components: a diagram or visual for this case, a short guideline explainer, an infographic-style summary | Takes over the checklist page |

Shared rules from the dictation: the checklist and to-dos stay the core; every addition is small, marked with its source
(Gas, textbook, attending, AI) behind an info tap (S-051), and accepted or dismissed one at a time (D-51). Deep's extras
live in their own swipeable card strip or section, not in the list.

## What exists that this builds on

- The case builder (E-33, `ops/design/AI-CASE-BUILDER.md`): one server request per input on gas-dev, Haiku first.
- E-31: each output measured on Haiku, Sonnet and Opus; a larger model only where Haiku misses a threshold.
- D-21 monthly budget ($15 a resident) and the ai_usage meter; D-51 suggestions accepted one at a time; D-57 zero data
  retention; D-07 de-identification before anything is sent.

## Open points before it can be planned

1. Cost. A Deep run on Opus is roughly an order of magnitude dearer than Quick. Does the $15 monthly allowance hold
   (Deep counted against it), or does Deep get its own small allowance? (GAS2-AI-1)
2. Literature for Thorough needs a retrieval source (PubMed through the server). A new server dependency and a golden
   set of cited answers (studio rule: every LLM feature has a golden set and measured accuracy before release).
3. Deep's generated visuals: rendered how on the phone (a fixed set of chart and diagram components filled by the
   model, never model-written code)? A fixed component set keeps it safe and testable.
4. Order: needs sign-in working on the phone first (GAS2-34 template step).

## Suggested placement

Quick as part of 2.x after sign-in is verified (it is the current case builder with a clearer button). Thorough and Deep
in 3.0-1, each with its own golden set, after E-31's measurements.
