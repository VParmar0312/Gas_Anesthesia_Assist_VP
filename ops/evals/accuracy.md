# Preparation accuracy

Run `npm run --silent eval:accuracy` in expo. Add `-- --strict` for a nonzero exit on any low or missing result. This is an offline engineering report under D-52 and GAS2-07. It grants no clinical approval and changes no app access.

## Identifier recall

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| deid-golden | 252/252 | 98.5% | 99% | Meets |
| MRN | 23/23 | 85.7% | 100% | Meets |
| DOB | 30/30 | 88.6% | 100% | Meets |
| deid-heldout | 27/27 | 87.5% | 99% | Meets |

A hit must cover the entire labeled span. Only the first set labels MRN and date of birth separately. The second set groups all identifiers under one key.

## Field agreement before resident confirmation

The extraction target is 95% for ACGME fields and 90% for setup, height and weight. Every row includes cases with absent values. A correct blank counts as a match. Weight tolerance is 0.1 kg and height tolerance is 0.5 cm. Setup must be the sole correct match. Compare integer counts without rounding.

The 95% lower bound is the Wilson score interval (z = 1.96). It assumes fresh lines, so on a tuned set it says how small the set is, not how the rules will do on new text. The result compares the count with the target, not the bound.

These synthetic examples have been used for tuning (first-detail-blind only after its one blind score). File names containing heldout reflect the original split. They do not constitute independent validation. Do not pool sets to hide a miss.

### plan-golden · rules-2026-12-23a

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| plan-golden · anesthesia | 51/52 | 89.9% | 95% | Meets |
| plan-golden · ageBand | 52/52 | 93.1% | 95% | Meets |
| plan-golden · asa | 52/52 | 93.1% | 95% | Meets |
| plan-golden · emergency | 52/52 | 93.1% | 95% | Meets |
| plan-golden · category | 52/52 | 93.1% | 95% | Meets |
| plan-golden · weightKg | 52/52 | 93.1% | 90% | Meets |
| plan-golden · heightCm | 52/52 | 93.1% | 90% | Meets |
| plan-golden · setup | 52/52 | 93.1% | 90% | Meets |
| plan-golden · attending | 52/52 | 93.1% | 95% | Meets |

Zero-based fixture rows with mismatches include 19.

### plan-heldout · rules-2026-12-23a

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| plan-heldout · anesthesia | 24/24 | 86.2% | 95% | Meets |
| plan-heldout · ageBand | 24/24 | 86.2% | 95% | Meets |
| plan-heldout · asa | 24/24 | 86.2% | 95% | Meets |
| plan-heldout · emergency | 24/24 | 86.2% | 95% | Meets |
| plan-heldout · category | 24/24 | 86.2% | 95% | Meets |
| plan-heldout · weightKg | 24/24 | 86.2% | 90% | Meets |
| plan-heldout · heightCm | 24/24 | 86.2% | 90% | Meets |
| plan-heldout · setup | 24/24 | 86.2% | 90% | Meets |
| plan-heldout · attending | 24/24 | 86.2% | 95% | Meets |

### plan-heldout2 · rules-2026-12-23a

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| plan-heldout2 · anesthesia | 24/24 | 86.2% | 95% | Meets |
| plan-heldout2 · ageBand | 24/24 | 86.2% | 95% | Meets |
| plan-heldout2 · asa | 24/24 | 86.2% | 95% | Meets |
| plan-heldout2 · emergency | 24/24 | 86.2% | 95% | Meets |
| plan-heldout2 · category | 24/24 | 86.2% | 95% | Meets |
| plan-heldout2 · weightKg | 24/24 | 86.2% | 90% | Meets |
| plan-heldout2 · heightCm | 24/24 | 86.2% | 90% | Meets |
| plan-heldout2 · setup | 24/24 | 86.2% | 90% | Meets |
| plan-heldout2 · attending | 24/24 | 86.2% | 95% | Meets |

### plan-heldout3 · rules-2026-12-23a

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| plan-heldout3 · anesthesia | 24/24 | 86.2% | 95% | Meets |
| plan-heldout3 · ageBand | 24/24 | 86.2% | 95% | Meets |
| plan-heldout3 · asa | 24/24 | 86.2% | 95% | Meets |
| plan-heldout3 · emergency | 24/24 | 86.2% | 95% | Meets |
| plan-heldout3 · category | 24/24 | 86.2% | 95% | Meets |
| plan-heldout3 · weightKg | 24/24 | 86.2% | 90% | Meets |
| plan-heldout3 · heightCm | 24/24 | 86.2% | 90% | Meets |
| plan-heldout3 · setup | 24/24 | 86.2% | 90% | Meets |
| plan-heldout3 · attending | 24/24 | 86.2% | 95% | Meets |

### plan-heldout4 · rules-2026-12-23a

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| plan-heldout4 · anesthesia | 24/24 | 86.2% | 95% | Meets |
| plan-heldout4 · ageBand | 24/24 | 86.2% | 95% | Meets |
| plan-heldout4 · asa | 24/24 | 86.2% | 95% | Meets |
| plan-heldout4 · emergency | 24/24 | 86.2% | 95% | Meets |
| plan-heldout4 · category | 24/24 | 86.2% | 95% | Meets |
| plan-heldout4 · weightKg | 24/24 | 86.2% | 90% | Meets |
| plan-heldout4 · heightCm | 24/24 | 86.2% | 90% | Meets |
| plan-heldout4 · setup | 24/24 | 86.2% | 90% | Meets |
| plan-heldout4 · attending | 24/24 | 86.2% | 95% | Meets |

### first-detail-golden · rules-2026-12-23a

Start a case does not extract height or weight on this path. Omit those fields. Resident confirmation of ASA and emergency status receives no automatic credit.

Until 23 Dec 2026 this set was scored through the reader of pasted boards, which Start a case no longer uses for one line (anesthesia 22/24, ASA 20/24, emergency 22/24, setup 24/24). Through the app's own steps the same rules scored 23/24, 24/24, 24/24 and 23/24. That difference is a change of scorer, not of the app.

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| first-detail-golden · anesthesia | 24/24 | 86.2% | 95% | Meets |
| first-detail-golden · ageBand | 24/24 | 86.2% | 95% | Meets |
| first-detail-golden · asa | 24/24 | 86.2% | 95% | Meets |
| first-detail-golden · emergency | 24/24 | 86.2% | 95% | Meets |
| first-detail-golden · category | 24/24 | 86.2% | 95% | Meets |
| first-detail-golden · setup | 23/24 | 79.8% | 90% | Meets |
| first-detail-golden · attending | 24/24 | 86.2% | 95% | Meets |

Zero-based fixture rows with mismatches include 12.

### first-detail-blind · rules-2026-12-23a

Written and hashed before the rules changed, then scored once on 23 Dec 2026 after they were frozen. The agent that changed the rules also wrote these lines, so an independent writer has not checked them. The writer already knew one planned rule (a mask or inhalational induction is General), and lines 47 and 48 test it: without that rule anesthesia is 77/80. That one blind score was 79/80 for anesthesia; the miss, line 54 (an epidural hematoma read as an epidural), was mended later the same day (S-546), so the counts below are no longer blind. Only the three fields below are labeled.

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| first-detail-blind · anesthesia | 80/80 | 95.4% | 95% | Meets |
| first-detail-blind · asa | 80/80 | 95.4% | 95% | Meets |
| first-detail-blind · emergency | 80/80 | 95.4% | 95% | Meets |

## Evidence still needed

The deployed model needs a matching prompt and rules evaluation (E-23a). Literature citations need a verified sample (E-22, 100% required). Neither inherits an on-device score. Faculty review remains separate.

| Check | Correct | 95% lower bound | Target | Result |
|---|---:|---:|---:|---|
| Live literature citations | — | — | 100% | Unmeasured |
