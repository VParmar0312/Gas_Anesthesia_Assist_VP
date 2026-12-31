# Writing style

**Version:** v1, 27 November 2026. **Applies to:** every document, commit message, ledger note, handoff, owner-facing
message and in-product text in the studio. Product copy may have its own voice (set in that repo's
`ops/DECISIONS.md`); the rules below on accuracy and sourcing still apply to it.

The model for this file is how the lag-anesthesia-subi review documents were written by the end of Phase E: short
sentences, numbers with units, every claim traceable, every open question stated with its default.

---

## 1. Plain

- Short sentences. One idea per sentence. Lists and tables where there are more than three parallel items.
- Common words over jargon; clinical and technical terms where they are the precise word (say "rocuronium by lean body
  weight", not "weight-adjusted relaxant dosing").
- Active voice, present tense for what is true now: "The calculator shows the mg/kg range", not "has been updated to
  display".
- No filler: no "it is worth noting", "in order to", "comprehensive", "robust", "seamless", "leverage", "delve", no
  "In summary" paragraphs, no throat-clearing introductions. Start with the point.
- No exclamation marks, no emoji in documents, no marketing tone in internal docs.

## 2. Specific

- **Numbers with units and counts with denominators:** "274 of 274 tests", "313 PDFs", "LCP 3,452 → 1,520 ms on
  Slow 4G with 4x CPU", "0.05–0.1 mg/kg". Never "most tests pass" or "much faster".
- **Name the thing:** the file and line, the test, the commit, the command. `src/sim/world.ts:212`, not "the engine".
- **Dates are absolute:** "27 November 2026" or "2026-11-27", never "yesterday" or "last week".
- **Before → after** for every change that claims an improvement.
- **Say what is not known.** "Not re-read against the 2025 text", "deploy status not verified", "purpose inferred from
  the README; owner to confirm". An honest gap is more useful than a confident guess.

## 3. Sourced

- Every clinical statement carries its source (`CLINICAL-CONTENT.md` §3). Every factual claim about the code carries
  its evidence (a file, a test, a measurement).
- Separate what a source says from what you concluded: "M&M 7e Table 8–4: hyperthermia lowers MAC below 42 °C.
  Barash 9e Table 18-3 says it raises MAC. The books disagree."
- Quote only to prove a correction, and only a sentence.

## 4. Structure of common documents

| Document | Structure |
|---|---|
| Owner question (`ops/FOR-REVIEW.md`; clinical: `ops/CLINICAL-REVIEW.md`) | Where it lives · the choice (options) · what happens if nothing is decided · source link |
| Decision record (`ops/DECISIONS.md`) | ID · date · decision in one sentence · why · what it rules out · who decided |
| Proposal | Question · options with cost · recommendation and why · what would change the recommendation |
| Ledger note | Sources read · confirmed / corrected (old → new, source) / expanded · what was not checked |
| Handoff (`ops/HANDOFF.md`) | State · starting checks with their numbers · builds and backend · lessons that still bite · where things are |
| Commit message | Subject in the imperative, ≤ 72 characters ("Add receipt status hook"); body: what and why, measurements, ledger row |
| Final session message | Ledger totals · what changed · clinical corrections · not done and why · needs review · next row |

**Length.** D-163: papers are kept short. The baton is one screen; the handoff about 3,000 words; a guide about 2,000 (the phone pack may be longer, it is a
list to pick from); an owner question a few lines. When a paper passes its length, take out what is finished: git keeps it. Never cut an open question, a rule
in force, a licence record or a lesson that still bites.

## 5. How the owner reads

- The owner reads on a phone between clinical duties. Put the answer or the decision in the first line; details after.
- Group by what he has to do: decide, switch on, review, nothing.
- Bold sparingly: the key noun of each item, not whole sentences.
- Keep each owner-facing item self-contained, so it can be read alone in a daily rundown.

## 6. Spelling and terms

- US spelling in products and docs (anesthesia, color, liter, recognize). Journal titles stay as published
  (*Br J Anaesth*).
- Drug names lower case and generic unless a brand matters. Doses: number, space, unit ("2 mg", "0.5 mcg/kg/min").
- "Sub-I" for sub-internship; "CA-1" for first-year clinical anesthesia resident.
