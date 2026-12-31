# ACGME rules that bind Gas's case log and filing

**Written:** 28 November 2026 (Phase 0, row 0.2). Every quotation below was read on that date from the ACGME's own
pages or PDFs (sources in §6). Quotations are short and only where the exact words matter. This file is not legal
advice. The owner has decided the Terms of Use question: D-13 (GAS2-03).

---

## 1. Terms that limit automation (exact text)

### 1.1 ACGME Non-Endorsement Policy on Data Collection Software

> "(a) the ACGME strictly prohibits vendor access to its systems and (b) the ACGME does not endorse, approve, or
> recommend any specific data collection product from any specific vendor. To the extent any vendor states that it is
> endorsed by the ACGME or that its product will allow compliance with or meets ACGME standards, such statement is
> false." — and — "The ACGME only collects data through its secure data collection systems."

**Design consequences.**
- No Gas server, and no Gas employee or agent, ever signs in to or calls an ACGME system. The only party that touches
  ACGME is the resident's own device, in the resident's own session (ADR-001).
- No copy anywhere (app, store listing, website, program dashboard) may say Gas is endorsed by the ACGME, or that it
  "ensures", "guarantees" or "meets" ACGME compliance. Allowed: "Gas is independent and not affiliated with or endorsed
  by the ACGME. The ACGME Case Log System is the system of record." A release check greps for the banned phrases
  (ledger row L-copy-check).
- The program dashboard (Phase I) shows what residents log **in Gas**, never data pulled from ACGME.

### 1.2 ACGME website Terms of Use (last modified 22 March 2017)

> Prohibited uses include: "Use any robot, spider or other automatic device, process or means to access the Website for
> any purpose, including monitoring or copying any of the material on the Website."

> "You acknowledge that your account is personal to you and agree not to provide any other person with access to this
> Website or portions of it using your user name, password or other security information." … "You also agree to ensure
> that you exit from your account at the end of each session."

> ADS and RDCS: "Additional terms and conditions apply specifically to the ADS and RDCS systems and such terms and
> conditions are hereby incorporated by this reference." … "You acknowledge and agree that all information submitted
> to the ACGME through these services shall be accurate, complete and truthful."

**Where these bite, and what is not known.**
- The "robot, spider or other automatic device" clause is written for ACGME.org ("the Website"). Whether it covers the
  Case Log pages at apps.acgme.org, and whether pre-filling ACGME's form inside the resident's own signed-in session
  is an "automatic means to access", is **not settled by the text**. The ADS-specific terms it incorporates were not
  readable from this session (apps.acgme.org is outside the session's network list). Owner item GAS2-03.
- Pre-filling a form the resident then reads and submits is the least-automated design that still saves the typing.
  Gas never submits, never crawls, never runs while the resident is not looking at the page, and reads back only the
  resident's own case list, once per filing session, at human pace.
- The resident's-own-agent path (ADR-001 §9) runs on the resident's computer, under the resident's control. It is
  still automation of the resident's ACGME session and is the path most exposed to the clause above. Specified only;
  not built unless the owner approves after GAS2-03 (GAS2-04).
- "Exit from your account at the end of each session" sits uneasily with staying signed in. ADR-001 therefore defaults
  to **not** keeping the ACGME session: the resident signs in per filing batch, with an opt-in to let ACGME's own
  session persist in the web view's cookie store (iOS Keychain only for the optional saved password via iOS Password
  AutoFill, which belongs to the user, not to Gas).
- "Accurate, complete and truthful": the resident attests each case. Gas shows a field-by-field match card and never
  presses Submit.

### 1.3 Precedent, for context only

Capnolog files from the phone in exactly this shape (in-app ACGME page, resident presses Submit, session in the iPhone
Keychain) and says it "may pause or turn off the extension at any time, including if the ACGME asks us to"
(capnolog.com/extension, quoted by search on 28 Nov 2026). Anesto goes further and "fills in the form, sends it".
Neither shows that the ACGME has approved the practice. Gas follows the stricter of the two.

## 2. Anesthesiology case minimums (core residency)

Source: ACGME Program Requirements for Graduate Medical Education in Anesthesiology, effective 1 July 2026
(`040_anesthesiology_2026.pdf`), sections 4.4.b–4.4.c. The interim revision approved 28 September 2026, effective
1 July 2027 (`040_anesthesiology_2027.pdf`), was diffed against it: **the 4.4.b–4.4.c text is identical** (only page
breaks differ). The Review Committee's next major revision is "tentative 2027", with a Delphi project on procedure
minimums (AEC 2026 anesthesiology update, slide "Major Revisions – Core Anesthesiology"), so the table must be
versioned data, not code.

| PR | Category (paraphrased) | Minimum | Nested in |
|---|---|---|---|
| 4.4.b.1.a | Patients younger than 12 years undergoing surgery or procedures requiring anesthetics | 100 | — |
| 4.4.b.1.b | … of whom younger than 3 years | 20 | 4.4.b.1.a |
| 4.4.b.1.b | … of whom younger than 3 months | 5 | the <3 years group |
| 4.4.b.2.a | Patients presenting for initial evaluation of pain | 20 | — |
| 4.4.b.3–5 | Preop evaluation; immediate post-anesthesia care; critically ill patients | no number | — |
| 4.4.c.1.a | Vaginal delivery | 40 | — |
| 4.4.c.2.a | Cesarean section | 20 | — |
| 4.4.c.3.a | Cardiac surgery | 20 | — |
| 4.4.c.3.b | … of which with cardiopulmonary bypass | 10 | 4.4.c.3.a |
| 4.4.c.4.a | Open or endovascular procedures on major vessels (not vascular access) | 20 | — |

_W-03e (run 140):_ requirement 4.4.c.4 itself reads "open or endovascular procedures on major vessels, including carotid surgery, intrathoracic
vascular surgery, intra-abdominal vascular surgery, or peripheral vascular surgery" (040_anesthesiology_2026.pdf, PDF page 26, SHA-256 6e12089a…27c).
Gas therefore counts a carotid endarterectomy as "Major vessel, open" in the board rules, the plan rules and the case builder. The ACGME's own Case
Log guidelines document for residents was not found on acgme.org (16 Dec 2026); it may exist only inside ADS.

| 4.4.c.5.a | Non-cardiac intrathoracic surgery | 20 | — |
| 4.4.c.6.a | Intracerebral procedures, the majority with an open cranium | 20 | — |
| 4.4.c.7.a | Epidural anesthetics or peri-operative epidural catheters | 40 | — |
| 4.4.c.8.a | Complex, immediate life-threatening pathology | 20 | — |
| 4.4.c.9.a | Surgical procedures (including cesarean) with spinal anesthetics | 40 | — |
| 4.4.c.10.a | Peripheral nerve blocks as part of the anesthetic or analgesic plan | 40 | — |
| 4.4.c.11–13 | Acute postoperative pain; specialized techniques (airway incl. DLT and blockers, CVC and PA catheters, TEE, evoked potentials, EEG); procedures outside the surgical suite | no number | — |

**Not a requirement:** a total case count, ASA mix, airway technique counts, arterial or central lines. Gas `main`
(`mocks/acgmeRequirements.ts`) ships rows that are not ACGME minimums ("Total Cases 600", "Difficult Intubations 20",
"Arterial Lines 40", "Central Lines 20", "Chronic Pain 20", "ICU Months 4", "Neuroanesthesia 20") and its pediatric
rows (<3 years 30, 3–12 years 40) do not match 4.4.b.1. Fixing them is a correction to existing content (ledger
Corrections table) and needs owner sign-off because main is the shipped build (GAS2-02).

**Off-pump cardiac.** Capnolog shows "of these, off-pump (no CPB) 10". The 2026 PR text gives 20 cardiac with 10 on
bypass; it does not state a separate off-pump minimum. Gas shows only what the PR states, 20 and 10, unless a
Review Committee document says otherwise (GAS2-12).

## 3. Counting rules (2026 PR FAQ appendix)

- **Two major techniques in one case count twice** (for example general plus epidural). An epidural used during
  surgery is an epidural anesthetic; one placed only for postoperative pain is an epidural for pain management.
  Regional with sedation or MAC counts as regional and as MAC.
- **Two residents may both log a major case** only if both were involved in the majority including the most
  significant portions; when one finishes a case for another, only the one who did the most significant part logs it.
- **Fundamental clinical skills (FCSE) experience** is logged as "Year in Program: 1"; the Case Log "Resident Year" maps
  1–4 to CA-1–CA-3 differently for three- and four-year programs (table in the FAQ).
- **Transfers:** earlier anesthesiology cases follow the resident; the new program requests the transfer in ADS.
- **PD responsibility (4.11.n):** the program director reviews logs and verifies accuracy and completeness; logs are
  submitted annually. Gas's program side helps with review; it does not replace it.

## 4. The ACGME anesthesia entry form, as a field map

The ACGME publishes no public field guide for the anesthesiology form. The field list below is from Capnolog's guide
(read from the live form in July 2026, capnolog.com/help/acgme-case-log-anesthesia-case-entry) and must be confirmed
against the live form by the resident-run health check before the field map is trusted (ADR-001 §5).

| Group | Fields |
|---|---|
| Header | Case ID (free label; never an identifier), Case Date, Case Year (year in program), Patient Age (5 bands: <3 mo, 3 mo–<3 y, 3–<12 y, 12–<65 y, ≥65 y), Site, Attending (both from program lists) |
| Flags | Life-threatening pathology: Trauma / Non-trauma; Difficult airway: Anticipated / Unanticipated |
| Body: Procedures | ASA 1–6 with E; anesthesia type (general, MAC/sedation, spinal, epidural, CSE, PNB single shot, PNB continuous); airway technique; procedure category (12: cardiac with/without CPB, cesarean, high-risk cesarean, vaginal delivery, high-risk vaginal delivery, intracerebral endovascular / open vascular / open nonvascular, intrathoracic non-cardiac, major vessel open / endovascular); specialized vascular access; specialized monitoring; neuraxial site and block site (optional) |
| Body: Pain | New patient evaluation, post-operative evaluation, pain procedures (a case with both an anesthetic and a pain evaluation needs two entries) |

**Gas mapping conventions (not ACGME rules; 9 Dec 2026, E-33f).** The form's anesthesia types have no caudal entry,
and ACGME publishes no rule for assigning credit to one (a JEPM review notes ACGME gives no case-credit guidelines in
anesthesiology; ACGME pediatric fellowship minimums group caudal with epidural and neuraxial cases). Gas logs a caudal
as **Epidural**, because a caudal is an epidural injection through the sacral hiatus (Morgan & Mikhail 7e ch 45), and
shows it with the "Suggested" marker so the resident can change it. A named peripheral block is "PNB single shot"
unless the plan says catheter or infusion. Confirm with a program coordinator (`ops/CLINICAL-REVIEW.md`, item 168).

## 5. Data and identifiers

- The ACGME Case Log app describes itself as a "secure, HIPAA compliant app" for logging "patient encounters". Gas
  never needs anything the ACGME form does not ask for, and the form asks for no patient identifier. Case ID is a free
  label: Gas generates a random one (`G-xxxx`), never derived from an MRN, name or date of birth.
- Case Date is a date of service. ACGME needs it; Gas keeps it in the resident's private log only (ADR-002 §3) and
  sends only the month to the program side.
- Graduation and archival: once the program marks a resident graduated and the archival date passes, the log becomes
  view-only (ACGME ResidentFellow help, via Capnolog's summary; not re-read). Gas prompts residents to export before
  graduation.

## 6. Sources (opened 28 November 2026)

- ACGME Non-Endorsement Policy on Data Collection Software:
  https://www.acgme.org/about/legal/acgme-non-endorsement-policy-on-data-collection-software-policy/
- ACGME Terms of Use (last modified 22 March 2017): https://www.acgme.org/about/legal/terms-of-use/
- ACGME Case Log System page: https://www.acgme.org/data-systems-technical-support/case-log-system/
- Program Requirements, Anesthesiology, effective 1 July 2026, with FAQs (74 pp):
  https://www.acgme.org/globalassets/pfassets/programrequirements/2026-prs/040_anesthesiology_2026.pdf
- Program Requirements, Anesthesiology, interim revision 28 Sep 2026, effective 1 July 2027 (76 pp):
  https://www.acgme.org/globalassets/pfassets/programrequirements/2027-prs/040_anesthesiology_2027.pdf
- AEC 2026 Anesthesiology Review Committee update (68 slides):
  https://www.acgme.org/globalassets/pfassets/presentations/2026-specialty-updates/aec-anesthesiology-update-2026.pdf
- 2026 pediatric anesthesiology (fellowship) case log changes (2 pp):
  https://www.acgme.org/globalassets/pfassets/programresources/2026-pediatric-anesthesiology-case-log-changes.pdf
- ACGME Case Logs app listing: https://apps.apple.com/us/app/acgme-case-logs/id1462667153

**Not read:** the ADS-specific terms incorporated by the Terms of Use; the ACGME national Case Log report for
anesthesiology (needed for "national average"; whether it is public is not confirmed; ledger row D-national-report).
