# Preparation accuracy

Run `npm run --silent eval:accuracy` in expo. Add `-- --strict` for a nonzero exit on any low or missing result. This is an offline engineering report under D-52 and GAS2-07. It grants no clinical approval and changes no app access.

## Identifier recall

| Check | Correct | Target | Result |
|---|---:|---:|---|
| deid-golden | 252/252 | 99% | Meets |
| MRN | 23/23 | 100% | Meets |
| DOB | 30/30 | 100% | Meets |
| deid-heldout | 27/27 | 99% | Meets |

A hit must cover the entire labeled span. Only the first set labels MRN and date of birth separately. The second set groups all identifiers under one key.

## Field agreement before resident confirmation

The extraction target is 95% for ACGME fields and 90% for setup, height and weight. Every row includes cases with absent values. A correct blank counts as a match. Weight tolerance is 0.1 kg and height tolerance is 0.5 cm. Setup must be the sole correct match. Compare integer counts without rounding.

These synthetic examples have been used for tuning. File names containing heldout reflect the original split. They do not constitute independent validation. Do not pool sets to hide a miss.

### plan-golden · rules-2026-12-12

| Check | Correct | Target | Result |
|---|---:|---:|---|
| plan-golden · anesthesia | 49/52 | 95% | Below |
| plan-golden · ageBand | 52/52 | 95% | Meets |
| plan-golden · asa | 52/52 | 95% | Meets |
| plan-golden · emergency | 52/52 | 95% | Meets |
| plan-golden · category | 52/52 | 95% | Meets |
| plan-golden · weightKg | 52/52 | 90% | Meets |
| plan-golden · heightCm | 52/52 | 90% | Meets |
| plan-golden · setup | 52/52 | 90% | Meets |
| plan-golden · attending | 52/52 | 95% | Meets |

Zero-based fixture rows with mismatches include 15, 19, 33.

### plan-heldout · rules-2026-12-12

| Check | Correct | Target | Result |
|---|---:|---:|---|
| plan-heldout · anesthesia | 24/24 | 95% | Meets |
| plan-heldout · ageBand | 24/24 | 95% | Meets |
| plan-heldout · asa | 24/24 | 95% | Meets |
| plan-heldout · emergency | 24/24 | 95% | Meets |
| plan-heldout · category | 24/24 | 95% | Meets |
| plan-heldout · weightKg | 24/24 | 90% | Meets |
| plan-heldout · heightCm | 24/24 | 90% | Meets |
| plan-heldout · setup | 24/24 | 90% | Meets |
| plan-heldout · attending | 24/24 | 95% | Meets |

### plan-heldout2 · rules-2026-12-12

| Check | Correct | Target | Result |
|---|---:|---:|---|
| plan-heldout2 · anesthesia | 24/24 | 95% | Meets |
| plan-heldout2 · ageBand | 24/24 | 95% | Meets |
| plan-heldout2 · asa | 24/24 | 95% | Meets |
| plan-heldout2 · emergency | 24/24 | 95% | Meets |
| plan-heldout2 · category | 24/24 | 95% | Meets |
| plan-heldout2 · weightKg | 24/24 | 90% | Meets |
| plan-heldout2 · heightCm | 24/24 | 90% | Meets |
| plan-heldout2 · setup | 24/24 | 90% | Meets |
| plan-heldout2 · attending | 24/24 | 95% | Meets |

### plan-heldout3 · rules-2026-12-12

| Check | Correct | Target | Result |
|---|---:|---:|---|
| plan-heldout3 · anesthesia | 24/24 | 95% | Meets |
| plan-heldout3 · ageBand | 24/24 | 95% | Meets |
| plan-heldout3 · asa | 24/24 | 95% | Meets |
| plan-heldout3 · emergency | 24/24 | 95% | Meets |
| plan-heldout3 · category | 24/24 | 95% | Meets |
| plan-heldout3 · weightKg | 24/24 | 90% | Meets |
| plan-heldout3 · heightCm | 24/24 | 90% | Meets |
| plan-heldout3 · setup | 24/24 | 90% | Meets |
| plan-heldout3 · attending | 24/24 | 95% | Meets |

### plan-heldout4 · rules-2026-12-12

| Check | Correct | Target | Result |
|---|---:|---:|---|
| plan-heldout4 · anesthesia | 24/24 | 95% | Meets |
| plan-heldout4 · ageBand | 24/24 | 95% | Meets |
| plan-heldout4 · asa | 24/24 | 95% | Meets |
| plan-heldout4 · emergency | 24/24 | 95% | Meets |
| plan-heldout4 · category | 24/24 | 95% | Meets |
| plan-heldout4 · weightKg | 24/24 | 90% | Meets |
| plan-heldout4 · heightCm | 24/24 | 90% | Meets |
| plan-heldout4 · setup | 24/24 | 90% | Meets |
| plan-heldout4 · attending | 24/24 | 95% | Meets |

### first-detail-golden · W-03

Start a case does not extract height or weight on this path. Omit those fields. Resident confirmation of ASA and emergency status receives no automatic credit.

| Check | Correct | Target | Result |
|---|---:|---:|---|
| first-detail-golden · anesthesia | 22/24 | 95% | Below |
| first-detail-golden · ageBand | 24/24 | 95% | Meets |
| first-detail-golden · asa | 20/24 | 95% | Below |
| first-detail-golden · emergency | 22/24 | 95% | Below |
| first-detail-golden · category | 23/24 | 95% | Meets |
| first-detail-golden · setup | 24/24 | 90% | Meets |
| first-detail-golden · attending | 24/24 | 95% | Meets |

Zero-based fixture rows with mismatches include 5, 6, 9, 10, 13, 14, 22.

## Evidence still needed

The deployed model needs a matching prompt and rules evaluation (E-23a). Literature citations need a verified sample (E-22, 100% required). Neither inherits an on-device score. Faculty review remains separate.

| Check | Correct | Target | Result |
|---|---:|---:|---|
| Live literature citations | — | 100% | Unmeasured |
