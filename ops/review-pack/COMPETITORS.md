# Competitors

Researched 12–13 Dec 2026 in run 132 (Z-02). Everything below is in our own words; no text or image was copied.
Every page that was opened is listed in **Sources** with the date. Ratings are the US App Store's aggregate on the day
read (value / number of ratings). Prices are as listed: "free + IAP" means free download with in-app purchases.

**What could not be seen.** App Store screenshots are served from `is1-ssl.mzstatic.com`, and `itunes.apple.com`
(the lookup API) is also refused by this cloud environment's proxy (403). So the "one screenshot" column describes
what each listing's own text says its screens show, not an image we looked at. Capnolog is the exception: its web
demo was rendered and walked screen by screen in a headless browser. No network change was requested for this
(it would be an owner decision; see `ops/OWNER-REVIEW.md`).

---

## (a) Capnolog in full

**Who and what.** Capnolog (Chockstone Labs LLC) is a resident case log for anesthesiology and neurosurgery (other
surgical specialties "in build"), iOS 17+, free for residents and fellows with every feature. App Store: "Capnolog:
Resident Case Log", **4.2 from 5 ratings**, free, no in-app purchases listed. The website sells a separate program
side (call, rotations, OR week, staffing, resident progress, onboarding, "assistant review" for program directors),
comparison pages against QGenda, Amion, MedHub, New Innovations and Durate, a medical-student interview tracker, an
education-fund reimbursement page and a blog. Footer states that the ACGME Case Log System remains the system of
record and that Capnolog is not affiliated with ACGME or Apple.

### Home and /anesthesia pages: feature list

| Area | What it offers (paraphrased) |
|---|---|
| Logging | A case in a few taps from a template or from the last case ("Repeat last"); templates for OB epidural, cesarean, pediatrics, cardiac with CPB, regional, GI/endoscopy, thoracic with double-lumen tube, neuro craniotomy, open vascular, ambulatory LMA; a template fills about five fields in one tap |
| Rotation-aware defaults | Defaults change with the rotation (an offer such as "apply your Regional usual") |
| Incomplete cases | A "To finish" queue for cases missing a required field (for example ASA); save incomplete and finish later |
| Progress | Each ACGME category beside its minimum and the national average; nested tiers (CPB counted inside cardiac); categories in deficit sorted first; pace and predicted graduation; a year heatmap of days with cases |
| Planning | Plan tomorrow from a pasted OR board; cases can be slot-only (no detail); each attending's preferences shown on the plan |
| Notes | Dictated notes by attending, on the device; private notes never exported |
| Import | From PDF, CSV or pasted text; identifiers left out; every source line accounted for (imported, skipped, why) |
| Filing on ACGME | ACGME's own page inside the app; sign in once, session kept in the Keychain; a match card ("All 12 match", "1 to set", "1 to check", "Show me"); the resident presses ACGME's Submit; batch ("Filing 1 of 3", "Skip case"); read-back sorts cases into "Needs resolution", "New from ACGME", "Already in log"; "Read ACGME again"; sign out |
| Price | Free to residents and fellows in training |

### /demo: the working drawing, walked screen by screen

The demo is an interactive drawing of the phone's New-case screen with a coach panel ("Total knee under spinal,
71 years old, ASA 3") and a tap counter.

| # | Screen | What is on it | Tap |
|---|---|---|---|
| 0 | Today | "File N cases on ACGME" card, this-week bar chart, the most-needed category, "To finish", "All cases", primary "Log a case" and "Repeat last"; tab bar Log / Plan / Notes / Progress (tabs not wired in the demo) | — |
| 1 | New case sheet | Date; site assumed from location; CA year and role; **ASA chips 1–6 and E** with a one-line explainer; **age band chips**; **anesthesia type, multi-select** (choosing neuraxial reveals block site); airway management; "+6 more" optional fields; difficult airway (optional); procedure category | 1 "Log a case" |
| 2 | ASA picked | Live status line at the bottom changes from "Incomplete — add ASA…" to a field count | 2 "3" |
| 3 | Age picked | "≥65 yr" | 3 |
| 4 | Type picked | "Spinal"; status becomes "✓ Will count" with the category code and "3 fields set" | 4 |
| 5 | Logged | "Log case" (beside "Save incomplete" and "Finish later") → toast naming the ACGME counts it added (procedures with spinal, patients 65+) with Undo | 5 "Log case" |

**Five taps, no typing, for a complete countable case** in the demo. A template makes it three (template, check,
Log case). Design choices worth noting: one sheet, chips rather than pickers, a live "will count" line that names the
category before saving, and a toast that says what the case counted toward. Gas's equivalent first case is 5 taps
and 18 characters (site and attending typed once), and 2 taps for every later case (`FLOWS.md`).

### /help/acgme-submit

Explains the filing flow above in steps: sign in once inside the app, Capnolog fills the form, the resident checks and
presses Submit on ACGME's page, then Capnolog reads the log back and sorts the result. It also says the earlier
browser-extension route has been retired.

### /extension and the Chrome Web Store

`capnolog.com/extension` returned a "not found" page. A Chrome Web Store search for "capnolog" showed no Capnolog
listing. The App Store description still mentions an extension, so the listing and the help page disagree.

### App Store listing: what reviewers say (5 ratings, 4.2)

- **Praise:** speed (a basic case in about 10 seconds), counts shown against targets, the graduation prediction,
  ACGME filing from the phone, attendings filled in automatically.
- **Complaints:** none visible in the reviews that loaded; a 4.2 average from 5 ratings implies at least one low rating
  without text.

---

## (b) ACGME Case Logs (official app)

ACGME, free, **1.2 from 88 ratings**. It is the official mobile front end to the system of record. Most common
complaints: sign-in with two-factor takes minutes and is required every time; no saved passwords; it signs the user
out between uses; screens are not fitted to a phone; several reviewers say the website is better. Listing screenshot
(described from text): the same case-entry form as the website. Implication for Gas and Capnolog alike: residents
want to log on the phone but do not want this app's sign-in loop, which is why both keep one long-lived ACGME session
on the device (D-13).

---

## (c) The anesthesia App Store field

| App (developer) | Category | Best at | Price | Rating | Most common complaint | Screenshot, from listing text |
|---|---|---|---|---|---|---|
| **Anesto** (L. P. Druker) | Case log | Say or type the case in plain words; one sentence can become two records; Siri, widget, Control Center; ACGME link | free + IAP | 4.9 / 9 | Too few reviews to show one | A text box with a spoken case turning into filled records |
| Hypna (C. Skenderis) | Case log | Structured fields and category presets, exportable record | free | 5 / 1 | — | Case form with presets |
| Jericho Case Logs | Case log (CRNA, CAA, RN) | One-page form, reports for credentialing | free + IAP | 5 / 4 | — | One-page case form |
| Case Log Pro | Case log | OCR and voice capture | free + subscription | no ratings | — | Camera capture of a sheet |
| **Master Anesthesia** (M. Willis) | Reference | Fast lookup of anesthetic implications by disease, surgical case and drug; 1,000+ acronyms | free + IAP | 4.9 / 2,024 | Pro purchase not recognized, logouts | Disease or case page with highlighted implications |
| **Vargo Anesthesia Mega App** | Reference | Broad clinician-built reference for preop preparation and intraop decisions, 15+ years of updates | $99.99 | 4.7 / 178 | Inconsistent formats across sections; users want their own notes | Drug and topic pages |
| **Anesthesia Central** (Unbound Medicine) | Reference / drugs | Bundled textbook-style reference and drug database | free + subscription | 4.6 / 104 | Price and auto-renewal | Topic list and monograph |
| **NYSORA Nerve Blocks** | Regional | Block-by-block illustrations, reverse ultrasound anatomy, algorithms | free + IAP | 4.9 / 1,172 | No landscape mode; account and support problems; some blocks missing (facial, scalp) | Block illustration with probe and needle |
| **BlockJocks** | Regional | Short block videos | free + IAP | 4.8 / 96 | Video needs a good signal | Video player over a block list |
| **Regional Anesthesia Reference** (Univ. of Washington) | Regional | Free, concise block cards from an academic department | free | 4.9 / 37 | LA maximum calculator ignores absolute caps; ESP and PENG missing | Block card with dosing |
| AnSo (Sumo Enterprises) | Regional / ultrasound | Multiple sonoanatomy examples per view | free + subscription | 3.5 / 33 | Subscription | Ultrasound image with labels |
| **TrueLearn SmartBanks** | Board prep (many exams) | Question banks with performance analytics | free download, paid banks | 4.9 / 2,430 | Auto-renewal; fewer features for anesthesia residents than rivals | Question with timer and stats |
| **Core Anesthesia** | Board prep (CRNA) | Podcasts and review for nurse anesthesia students | free + IAP | 4.9 / 538 | Navigation | Episode list |
| ABA Go (American Board of Anesthesiology) | Board / MOCA | Official MOCA Minute questions | free | 2.2 / 60 | Cannot sign in; signs out each time; too many taps per question | Single question screen |
| **Amion** (Doximity) | Scheduling | Call and shift schedules used by many programs | free | 4.4 / 5,605 | Updates made it worse; kicks users out | Month schedule grid |
| **MedHub** | Residency management | Duty hours, evaluations, procedure logs | free (institution pays) | 4.7 / 5,058 | Sign-in failures; logging is slow; hours deleted | Duty-hour entry |
| New Innovations | Residency management | Duty hours and evaluations | free (institution pays) | 1.9 / 120 | Clunky hours entry; no procedure logging in the app | Hours form |
| **OpenEvidence** | AI assistant | Cited answers from the literature, free to verified clinicians (NPI) | free | 4.9 / 12,387 | Users caution about accuracy; server limits at busy times | Chat answer with citations |
| NYSORA Anesthesia Assistant | AI assistant | Anesthesia-specific chat | free + IAP | 4.6 / 73 | Agreeable but wrong answers; would not answer dosing; small text; autoscroll | Chat screen |
| **Heidi** (Heidi Health) | AI scribe | Ambient note-taking plus citation-backed answers | free tier | 4.7 / 2,660 | Recording stops; sync; quality fell after updates | Recording screen with live note |
| **Freed** | AI scribe | Ambient notes for clinic visits | free + subscription | 4.8 / 515 | Too few low reviews loaded to name one | Note generated from a visit |
| Others seen (5-Minute Anesthesia Consult 4.8/20, MGH Clinical Anesthesia 4.5/22, Anesthesia Drips $10.99 4.8/6, The Difficult Airway App $4.99 4.1/22, PediPop 5/16, Emergency Manual 5/12, Helix Anesthesia new, WikiAnesthesia new) | Reference | — | — | — | — | — |

Gas's own listing: "Gas: Anesthesia Companion", 5.0 from 2 ratings, free, v1.0.0 (listing text still the v1
"educational use only" wording; `FEEDBACK.md`).

**Patterns.** (1) The high-volume, high-rated apps are reference and question banks with paid tiers; their complaints
are about purchases, renewals and sign-in, not content. (2) Institution-bought systems (MedHub, New Innovations, ABA
Go, ACGME) are rated by sign-in friction. (3) Case logs are a crowded long tail of new, lightly rated apps; Capnolog
and Anesto are the two built specifically around ACGME and speed. (4) AI assistants are trusted when they cite and
distrusted when they agree too easily.

---

## (d) Gaps nobody fills well

| Gap | Who comes closest | What is missing | Gas today |
|---|---|---|---|
| One case from tonight's detail to ACGME, prepared in between | Capnolog (plan + log + file) | No case-specific preparation (setup, checklist, doses, calculators) between plan and log | Case page joins setup, checklist, sizing, risk, ACGME draft (`CASE-FLOW-TODAY.md`) |
| Filing on ACGME without the official app's sign-in loop | Capnolog | Only one app does it; read-back reconciliation is rare | Built (D-13), not yet measured on a device |
| Spoken or pasted case → countable record, with identifiers removed first | Anesto (spoken), Case Log Pro (OCR) | De-identification before storage or sending is not stated by either | On-device de-identification, 252/252 on the golden set |
| Sourced reference tied to the case at hand | Helix (citations), Vargo, Anesthesia Central | Reference is separate from logging and planning | Setups, drugs and blocks linked from the case page |
| Regional dosing that respects absolute caps | NYSORA, UW | UW reviewers report the cap missing | G-12 maximum with absolute caps |
| Attending preferences on the plan | Capnolog; AORN describes paper preference cards | Not in any reference app | Attending preferences exist (`content/attendingPrefs.ts`); depth not assessed here |
| Free, no paywall, everything included | Capnolog, UW, OpenEvidence | Most reference apps sell tiers | Free (D-03) |
| Trustworthy AI help that cites and refuses well | OpenEvidence | Anesthesia-specific assistants are criticized for agreeable answers | Case builder fills blanks only, validated against Gas's lists; literature feature not live (E-22) |

---

## Sources (opened 12–13 Dec 2026 unless marked)

Capnolog: https://capnolog.com/ · https://capnolog.com/demo/ (rendered and clicked in a headless browser) ·
https://capnolog.com/anesthesia · https://capnolog.com/extension (not found) · https://capnolog.com/help/acgme-submit ·
https://apps.apple.com/us/app/capnolog-resident-case-log/id6781694116 · https://chromewebstore.google.com/search/capnolog

App Store listings (each opened): ACGME Case Logs id1462667153 · Anesto id6759203365 · Hypna id6770374103 · Jericho
id6466726836 · Case Log Pro id6760611502 · Case Log by OA id6784795844 · Case Logging App id1493195189 · Master
Anesthesia id1550793078 · Vargo Mega App id791467318 · Anesthesia Drips id441512936 · Anesthesia Central id347656772 ·
MGH Clinical Anesthesia id1604246152 · 5-Minute Anesthesia Consult id1102384412 · Anesthesia 411 id449473295 · NYSORA
Nerve Blocks id912563749 · BlockJocks id1232060664 · Regional Anesthesia Reference id1445967461 · AnSo id1627451047 ·
TrueLearn SmartBanks id1504512677 · Core Anesthesia id1635172045 · ABA Go id1498508871 · Anesthesia Oral Boards
id6760953850 · Sevotest id6460936240 · Amion id481079171 · MedHub id1126919433 · New Innovations id1473138469 · Qshift
id6794021968 · CallGrid id6758867974 · Doximity id393642611 · OpenEvidence id6612007783 · NYSORA Anesthesia Assistant
id6737912287 · Heidi id6504471106 · Freed id6449428266 · Helix Anesthesia id6811222033 · WikiAnesthesia id6754228444 ·
Hoffman Anesthesia id6764451090 · Anesthetize id6753818182 · Navisthesia id6757502132 · Emergency Manual id6446658508 ·
Mobile Airway Card id1034012985 · The Difficult Airway App id433176317 · PediPop id1447758036 · Pediatric Anesthesia
Tools id6759005883 · Gas id6759681611. Each URL has the form `https://apps.apple.com/us/app/<name>/id<number>`.

Web search results read as snippets only (pages not opened): SDN threads "Anesthesia case log"
(https://forums.studentdoctor.net/threads/anesthesia-case-log.825368/), "Anesthesiology case log"
(https://forums.studentdoctor.net/threads/anesthesiology-case-log.847010/), "Ask an anesthesia resident anything"
(https://forums.studentdoctor.net/threads/ask-an-anesthesia-resident-anything.821909/); Kim et al., J Med Syst 2017,
on case-log under-reporting and automatic capture (https://dblp1.uni-trier.de/rec/journals/jms/KimWAEB17.html);
AORN Outpatient Surgery, "Anesthesia preferences on demand"
(https://www.aorn.org/outpatient-surgery/article/ideas-that-work--anesthesia-preferences-on-demand); Duke Institute
for Health Innovation case-preparation project (https://dihi.org/?p=579).
