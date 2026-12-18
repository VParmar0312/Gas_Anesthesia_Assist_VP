# Clinical content rules

**Version:** v1, 27 November 2026. **Applies to:** every page, app screen, calculator, simulator, chalk talk, question,
dataset, prompt and LLM feature in the studio that states anything about patients, drugs, physiology, procedures or
clinical practice. **Origin:** the binding ground rules of `lag-anesthesia-subi` (`design/review/NEXT-SESSION-PROMPT.md`
§2 and `HANDOFF.md` §3), made studio-wide, plus the release gate already built into `Gas_Anesthesia_Assist_VP`
(`expo/docs/CLINICAL_REVIEW.md`).

These rules bind every agent. They do not replace clinical judgment, local policy or an attending's review, and nothing
the studio publishes is a substitute for them.

---

## 1. Additive by default

- Do not remove existing clinical content. Existing content may have been reviewed with attendings; its absence of
  citations is not evidence that it is wrong.
- Add explanation, diagrams, interactives, worked examples and sources freely, when sourced.

## 2. Corrections

- Reword or change existing clinical content **only** where a textbook or current guideline shows it is wrong or out of
  date, and cite that source.
- Record every correction in the ledger's Corrections table: page or unit | old | new | source | commit. A changed
  number, threshold, dose, unit, mechanism, sign or ordering counts; so does a changed qualifier ("late" → "often late").
- When sources **disagree** or the difference is defensible (label versus textbook, two textbooks, a newer guideline):
  do not change the product. Write the difference in `ops/OWNER-REVIEW.md` for the owner or an attending to decide,
  with both sources.
- When a source looks wrong (an apparent erratum, such as a units error in a textbook dose), do not reproduce it; note
  it in `ops/OWNER-REVIEW.md`.

## 3. Sources and citation

- Every new or changed clinical statement cites **book, edition and chapter** (for example "Morgan & Mikhail 7e ch 12"),
  or **guideline, issuing body and year** (for example "ASRA Pain Medicine antithrombotic guideline, 5th ed., 2025"),
  or a label (DailyMed set ID and revision date). Put the citation on the page or screen, not only in the repo.
- Cite the edition you actually read. Check the title page of the file. (In November 2026 the Drive copy of
  Ehrenwerth's *Anesthesia Equipment* was the 2nd edition while some citations said 3rd; see `studio-hq/OWNER-QUEUE.md`.)
- Prefer current society guidelines over textbooks for anything a guideline covers; prefer textbooks for mechanism and
  physiology. Say which you used.
- A guideline cited but not re-read against its current text in this session is written down as such in
  `ops/OWNER-REVIEW.md`.
- The studio's textbook library and how to read it: `studio-hq/knowledge/anesthesia/`.

## 4. Original words, original figures

- Summarize in original words. Short quotations are allowed in the ledger or review notes as evidence for a
  correction; never paste paragraphs into the product.
- Prefer original diagrams and interactive models (built from the source's numbers) over copied figures. They teach
  more and carry no licence risk.
- A figure or table may be reproduced only with a proper citation **and** a licence that permits it.
- **Any third-party image** needs a recorded licence (CC BY, CC BY-SA, public domain or written permission) and a
  credits entry (the repository's credits file, for example `src/data/figures.ts` → `/about/credits` in
  lag-anesthesia-subi). No licence record, no image.
- Some cognitive aids restrict redistribution and adaptation (the Stanford Emergency Manual's distribution terms, for
  example). Link to them and summarize; do not reproduce or adapt them without permission.
- Do not copy question banks. Write questions fresh. The Hadzic *Self-Assessment and Review* book may be used to check
  regional content, not as a source of questions.

## 5. Textbook files

- **Never commit textbook files or extracted textbook text** to any repository, public or private. They live in a
  session scratch directory only and are deleted with it.
- Ledger evidence for a read file is metadata ("opened: 94 pp, text extracted"), not content.
- Method: `studio-hq/knowledge/anesthesia/HOW-TO-READ.md`.

## 6. Patients and data

- **No patient identifiers anywhere:** code, fixtures, seed data, screenshots, screen recordings, logs, analytics,
  issues, commit messages, prompts sent to an LLM, or examples in documents. This includes the eighteen HIPAA
  identifiers and anything that could re-identify a person in combination (a rare diagnosis with a date and a
  hospital).
- **Test data is synthetic,** generated or invented, and labelled as such. Worked examples are composites, not
  disguised real cases.
- Case logs and trackers (for example Gas's case facts) store the minimum a trainee needs (procedure, technique, age
  band), never names, MRNs, dates of birth or dates of service. Details: `PRIVACY-SECURITY.md`.

## 7. Numbers

- **Every clinical number has a unit test or a cited source,** and preferably both. A calculator's output is tested
  against a hand-checked fixture taken from a textbook worked case or a guideline table (lag-anesthesia-subi:
  `tests/calc.test.mjs`; Gas: `tests/calculations.test.ts`).
- Units are explicit everywhere (mg/kg, mcg/kg/min, mL/kg, mmHg, cmH₂O). Weight basis (actual, ideal, lean) is stated
  for every weight-based dose.
- Show the range, not only the computed dose, where the owner has asked for it (lag-anesthesia-subi's pre-chart builder
  shows calculated doses **and** mg/kg ranges).
- Do not output a number the sources do not support. Withhold it and say why (Gas withholds pediatric device sizing and
  antithrombotic timing until reviewed); never invent a universal rule to fill a gap.

## 8. Simulators and models

- Physiology and drug responses are checked against named sources (lag-anesthesia-subi's `SIM-RESPONSE-MATRIX.md`:
  Gaba event by event, Stoelting for drug time courses, Nunn for hypoxemia), and each expected behaviour has a test.
- An engine change is measured before and after with the probe, and the diff is the evidence.
- An action that does nothing in a scenario is either marked "no effect on purpose" with the reason, or fixed.
- Teaching simplifications (a compressed clock, a slowed time constant) are stated in the product where the learner
  sees them.

## 9. LLM features

Before any feature that uses a language model on clinical content ships:

1. A **golden test set**: inputs with expected outputs written or approved by a clinician, stored in the repository,
   synthetic (no patient data). It covers normal, boundary, invalid and out-of-scope inputs.
2. A **measured accuracy** on that set, with the model and prompt version recorded, and a threshold the owner has
   approved. Re-measure on every model or prompt change.
3. **Refusal behaviour** tested: out-of-scope and unsafe requests produce a refusal or a pointer to the source, never a
   guess.
4. Data handling per `PRIVACY-SECURITY.md` §5 (no PHI to the model; logging rules).
5. The product states that the output is model-generated and links the source it relied on.

## 10. Release gate

- Clinical content has a review status (Gas: `content/review.ts` with named reviewers, dates and acceptance fixtures;
  lag-anesthesia-subi drug cards: `status: 'draft' | 'review' | 'approved'`). Nothing moves to approved without a
  named reviewer the owner has confirmed. Agents never fill in a reviewer or an approval date.
- No new caution, warning, "needs review" or "under review" banners or labels are added to a product to stand in for
  review. If something needs review, it goes to `ops/OWNER-REVIEW.md`. (A product may keep a global status the owner
  chose, such as Gas's draft banner, until a release is actually approved.)
