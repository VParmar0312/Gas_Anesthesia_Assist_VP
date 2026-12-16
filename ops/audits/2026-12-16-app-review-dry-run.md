# App Review Guidelines: dry run for Gas 2.0 (L-11)

Read on 16 December 2026 (run 144) from https://developer.apple.com/app-store/review/guidelines/ (HTTP 200). L-11 asks
for this re-read at submission; this is an early pass so problems surface while there is time to fix them. Repeat it
against the guidelines current on the day of submission. Quotes are short and only where a rule's wording decides.

| Guideline | What it asks | Gas 2.0 | State |
|---|---|---|---|
| 1.4.1 Medical | Greater scrutiny for apps that could give inaccurate information or be used to treat patients; remind users to check with a doctor; link regulatory clearance if any | About Gas: "For trained anesthesia professionals. No clinical certification, regulatory clearance or institutional endorsement is implied" and the judgment reminder (`expo/content/judgment.ts`); every dose names its source (V-D52u); crisis pages say they do not replace the local pathway | Met; no clearance to link |
| 2.3.7 Accurate metadata | Name, description and screenshots reflect the app | Live listing is v1's ("AnesthAssist", "80+ drugs", "15+ protocols") | Fix at submission: `ops/drafts/appstore-listing-2.0.md` (L-17a) |
| 4.8 Login services | Sign in with Apple when a third-party login is offered | Email code only, no third-party login | Not applicable |
| 5.1.1(i) Privacy policy | Link in App Store Connect and in the app | 2.0 draft ready (`ops/drafts/privacy-policy-2.0.html`, C-19); live link is v1's | Publish at release (C-19) |
| 5.1.1(v) Account deletion | Delete the account from inside the app | C-08: Account → Delete account; `delete-account` v1 active on gas-dev | Met on gas-dev; gas-prod at L-27 |
| 5.1.2(i) Data use and sharing | "clearly disclose where personal data will be shared with third parties, including with third-party AI, and obtain explicit permission before doing so" | Per-feature consent names "Anthropic (Claude API)", what is sent and what is kept, and asks before the first call (`expo/content/aiConsent.ts`, E-05); text is de-identified on the phone first | Met |
| 5.1.2 Privacy label | Accurate App Privacy answers | Live label "Data Not Collected"; 2.0 sends email, account id and AI-usage records | Fix at submission (L-13, `ops/drafts/app-privacy-label-2.0.md`) |
| 5.1.3(ii) Health data | Personal health information may not be stored in iCloud | No patient identifier field (D-07); case details and private notes are on-device stores that iOS includes in iCloud device backups (L-23) | Open: L-23; the policy states backups (C-19). Native exclusion is C-09 |
| 5.2.2 Third-party sites and services | "ensure that you are specifically permitted to do so under the service's terms of use. Authorization must be provided upon request." | Gas fills the resident's own ACGME Case Log form in a tab where the resident signed in, and submits only on the resident's tap (D-13). ACGME's Terms of Use bar "any robot, spider or other automatic device" on ACGME.org; whether that reaches apps.acgme.org is not settled by the text (`ops/ACGME-RULES.md` §1.2) | **Risk: Apple can ask for ACGME's authorization.** Owner item GAS2-L11-1 |
| 5.1.1(iv) Permissions | Ask only for what is needed | No camera, location, contacts or microphone in `app.json`; prebuild additions not checked (C-20) | Check the built bundle (C-20) |

## What to do before submission

1. GAS2-L11-1 (5.2.2): decide how to answer if Apple asks for ACGME's authorization.
2. L-13 and L-17a: enter the drafted privacy label and listing.
3. C-19: publish the 2.0 privacy policy; L-23 stays stated in it.
4. Repeat this table against the guidelines of the submission day (L-11).
