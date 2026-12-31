# Regulatory memo: FDA clinical decision support and App Store review

**Written:** 28 November 2026 (Phase 0 row 0.6). **Owner decisions of 29 November 2026 take precedence over the
verdicts below:** D-12 (no gating of v1.0.0 content), D-13 (Submit-in-Gas ACGME proxy) and D-14 (dose calculators
without limits; the App Store approved v1.0.0 with formulas shown). The standing rules in §3 (show the basis of every
number, label model output) still apply because they cost nothing and help App Review. Not legal advice. Sources read today: FDA, *Clinical Decision
Support Software: Guidance for Industry and FDA Staff*, issued 29 January 2026, superseding the 6 January 2026 issue
(27 pp, `fda.gov/media/109618/download`); Apple App Review Guidelines (developer.apple.com, read 28 Nov 2026).
**Not re-read this session:** FDA's *Policy for Device Software Functions and Mobile Medical Apps* (which covers simple
medical calculators) and the January 2026 general wellness guidance; both are owner item GAS2-08 (`ops/FOR-REVIEW.md`).

## 1. The tests

**FDA non-device CDS: all four criteria (FD&C Act §520(o)(1)(E))**

1. Not intended to acquire, process or analyze a medical image, an IVD signal, or a pattern or signal from a signal
   acquisition system.
2. Intended to display, analyze or print medical information about a patient or other medical information
   (peer-reviewed studies, clinical practice guidelines).
3. Intended to support or provide recommendations to a health care professional (HCP) about prevention, diagnosis or
   treatment. A specific directive that replaces or directs the HCP's judgment fails this criterion.
4. Intended to let the HCP independently review the basis, so the HCP does not rely primarily on it. FDA recommends:
   intended use, user and population stated; inputs named with how to obtain them; a plain-language description of the
   algorithm's development and validation (for AI/ML, the approach, the data and the validation results); and output
   that shows patient-specific knowns and unknowns. **"FDA does not consider software functions intended for a
   critical, time-sensitive task or decision to meet Criterion 4."** The guidance names automation bias as the reason.

**App Store**

- **1.4.1:** medical apps that could provide inaccurate data, or that could be used to diagnose or treat patients, get
  greater scrutiny; accuracy claims need disclosed data and methods; apps "should remind users to check with a doctor"
  (for an HCP audience: the clinician's own judgment and local policy); link any regulatory clearance.
- **1.4.2:** "Drug dosage calculators must come from the drug manufacturer, a hospital, university, health insurance
  company, pharmacy or other approved entity, or receive approval by the FDA or one of its international
  counterparts."
- **5.1.1(v):** account creation requires in-app account deletion. **5.1.2(i):** disclose and get explicit permission
  before sharing personal data with third-party AI. **5.1.3(ii):** no personal health information in iCloud.
  **4.8:** a third-party login requires an equivalent privacy-preserving option (Sign in with Apple meets it).
- **1.5:** a working support URL with contact details (the earlier support-URL rejection; keep
  `docs/support.html` live and listing a contact).

## 2. Feature by feature

| Feature (phase) | FDA view | App Store view | Verdict and conditions |
|---|---|---|---|
| Case log, ACGME filing, reconciliation, progress (D) | Not a medical device function: administrative training record, no patient care decision | Low 1.4.1 risk; state independence from ACGME (ACGME-RULES §1.1) | **Fits** |
| Program dashboard, scheduling, OR-board assignment (I) | Administrative; Criterion 1 concerns medical images, and an OR schedule photo is not one | 5.1.x: the photo can contain patient names; it must be read on the device (Apple Vision OCR) and de-identified before anything leaves (THREAT-MODEL T16) | **Fits** with on-device OCR |
| Paste-to-plan extraction to ACGME draft and private log (E1–E2) | Administrative output | 5.1.2(i) consent for the LLM; model-generated label | **Fits** |
| Paste-to-plan to-do list and MS MAIDS checklist (E3, E5) | Criteria 2–3: prompts for an HCP; non-directive; night-before planning is not time-critical; each item cites its basis (Criterion 4) | 1.4.1: sources linked | **Fits** if each item shows why it is there (the phrase in the plan that triggered it, and the source) |
| Risk scores: RCRI, STOP-Bang, Apfel, ARISCAT (E4, G) | Non-device CDS when inputs, formula, validation population and source are shown and the score informs rather than directs; not time-critical | 1.4.1: show formula and source | **Fits** with formula, citation and "inputs you did not give" shown |
| Body-weight arithmetic (IBW, adjusted, lean), ETT depth by formula, MABL, dilutions, infusion rate from a user-entered dose (G) | Arithmetic on clinician-entered values with the formula shown; simple calculators are generally under FDA's enforcement-discretion policy (not re-read, GAS2-08) | 1.4.2 risk where the output is a **dose** | **Fits** as unit arithmetic where the clinician enters the dose |
| **Weight-based drug dose suggestions** (E4 "weight-based drug doses", local anesthetic maximums, pediatric doses) | Patient-specific treatment recommendation: Criteria 3 and 4 can be met in elective planning if the basis is shown | **1.4.2: a drug dosage calculator must come from an approved entity or FDA approval.** Gas is published by an individual. The current store build (`main`) already shows 67 adult and 67 pediatric doses with no sources; it passed review, which does not mean the next submission will | **Does not fit as specified.** Options: (a) clinician enters mg/kg, Gas does the arithmetic and shows the label range with its source as reference, not a suggestion; (b) publish under a university or hospital (a program partner); (c) withhold. Recommended (a) now, (b) later. Owner item GAS2-09 |
| Pediatric sizing and dosing (G, J) | As above, plus population risk | 1.4.2 | **Withheld** until reviewed (D-05, CLINICAL_REVIEW gate). Current `main` shows them: GAS2-02 |
| Literature and guidelines for the case (E6) | Criterion 2: display of peer-reviewed literature and guidelines | Real links only; no invented citation | **Fits**; if retrieval fails, say so |
| Crisis cards and protocols (J) | **Crises are critical and time-sensitive: a function that gives patient-specific recommendations during one fails Criterion 4**, so it would be a device function | 1.4.1 high scrutiny | **Fits only as general reference** (recognition, differential, action list as education, link to the source). No patient-specific dose in a crisis screen. The refurbishment's MH dantrolene formulation arithmetic and `main`'s weight-based crisis doses need an owner decision (GAS2-10): keep as reference arithmetic off the crisis screen, or remove from crisis flows |
| ACLS / PALS viewer (J) | Display of a guideline (Criterion 2) when shown as the published algorithm | AHA copyright: link and summarize unless licensed | **Fits** as reference with a link; reproducing figures needs an AHA licence |
| Regional atlas (H) | Education and reference | Image licences recorded (CLINICAL-CONTENT §4) | **Fits**; its LA maximum-dose check follows the dose row above |
| Institution knowledge base (F) | Not CDS: preferences of named clinicians, not patient recommendations | Moderation; user-generated content rules (1.2: report and block, a way to filter objectionable content) | **Fits** with report, block and moderation |
| Drug interaction check (J, K03) | Patient-specific information with the basis shown; not time-critical | 1.4.1 | **Fits** if each interaction cites its source; defer until a licensed or open interaction source is chosen |
| Board prep with original questions (K) | Education | — | **Fits** |
| Widgets, Siri, Live Activity case timer (K) | The timer is a clock, not a clinical alarm | Do not market it as a drug timer | **Fits** with that wording |

## 3. Standing rules for every screen

1. **Every number shows its basis:** formula, inputs, source (book and chapter, guideline and year, or label set ID),
   and what the user did not enter. This is Criterion 4 and App Store 1.4.1 at once.
2. **Recommendations are options, not orders,** and never singular directives on a crisis screen.
3. **AI features describe themselves:** model, prompt version, what the golden set measured (accuracy per field), and
   the date, on an "About this result" sheet.
4. **Withheld means withheld:** no workaround that brings back a gated output under another name. *(Superseded for the v1.0.0 content by D-12 and D-35, 1 Dec 2026: nothing in the app is withheld or gated; the
   rule still applies to any output the owner later chooses to gate.)*
5. **Store notes:** each submission's review notes explain the audience (residents and anesthesiologists), the
   sources, the withheld outputs and the absence of PHI (ledger row L-store-notes).

## 4. What would change this memo

- Gas gains an institutional publisher (then 1.4.2 dose features can be reconsidered with that institution's review).
- FDA's mobile medical apps policy (not re-read) treats a planned calculator differently than assumed above.
- Apple's guidelines change (re-read at each submission; row L-guidelines-reread).
