# App Store listing record (L-17)

Read on 16 December 2026 (run 144) from https://apps.apple.com/us/app/gas-anesthesia-companion/id6759681611 (HTTP 200;
the page's own structured data and visible text). The lookup API host (itunes.apple.com) is not reachable from the cloud
environment, so the version number and release date were not read. Apple's page text is not copied here beyond the short
quotes needed for the comparison.

## What the live listing shows

| Field | Live listing (v1.0.0) |
|---|---|
| Name | Gas: Anesthesia Companion |
| Seller / developer | Viren Parmar (developer id 1880173891) |
| Copyright line | © Medical Design Collective Inc. |
| Category | Education (structured data: EducationalApplication) |
| Price | Free |
| Size | 34.4 MB |
| Compatibility | Requires iOS 15.1 or later; iPhone (structured data also lists iPad and iPod touch) |
| Languages | English |
| Age rating | 16+ |
| Ratings | 5.0 out of 5, 2 ratings |
| App Privacy | **Data Not Collected** ("The developer does not collect any data from this app.") |
| Accessibility | Not declared ("The developer has not yet indicated which accessibility features this app supports.") |
| Privacy policy link | https://vparmar0312.github.io/Gas_Anesthesia_Assist_VP/privacy-policy.html |
| Support link | Not shown on the public page (L-14) |
| Description | Opens "EDUCATIONAL USE ONLY — NOT MEDICAL ADVICE" and names the app "AnesthAssist" in its first sentence; sections for 80+ drugs, 15+ crisis protocols with a one-tap SOS button, calculators (MAC, Apfel, drips, fluids, local anesthetic, antibiotics), airway assessment, pediatric tools, labs and ABG, and "ACGME-aligned case tracking with milestone progress" with an MSMAIDS pre-flight checklist |

## What must change before 2.0 is submitted

1. **App Privacy label (L-13, GAS2-37): must change.** 2.0 sends an email address and an account ID at sign-in and an
   AI-usage record (task, model, tokens, cost) when suggestions are used (`ops/drafts/app-privacy-label-2.0.md`). A
   2.0 build under a "Data Not Collected" label would misstate it (App Review Guideline 5.1.1).
2. **Description.** It names the app "AnesthAssist" (the old name); it says nothing about filing to ACGME from inside Gas,
   AI suggestions (and that they are optional, sent de-identified, and need an account), the case workspace, Today or
   Plan. Counts ("80+ drugs", "15+ protocols") need checking against 2.0 before they are kept.
3. **Privacy policy link.** It points at the v1 page; the 2.0 draft (`ops/drafts/privacy-policy-2.0.html`, C-19) replaces
   it at release.
4. **Support URL.** Not visible on the public page; confirm it in App Store Connect (L-14).
5. **Accessibility labels.** None declared. 2.0 could declare what a phone check confirms (S-013): VoiceOver, Larger
   Text, Dark Interface, Sufficient Contrast, Reduced Motion. Declare only what is verified on a device.
6. **Screenshots.** The page carries the v1 set; 2.0's screens differ throughout (Flowline). New sets at the required
   sizes come from the release build (B-21 shoots the web export only).
7. **Minimum iOS.** The live listing says iOS 15.1 or later; the 2.0 project (Expo SDK 58) prebuilds with an iOS
   deployment target of 16.4, so iPhones on iOS 15.1–16.3 keep v1.0.0 and do not get 2.0. Apple shows this on its own;
   nothing to enter, but worth knowing before announcing the update.
8. **Copyright line.** "© Medical Design Collective Inc." while the seller is Viren Parmar. Not a defect in itself;
   recorded so the owner can confirm it is the intended holder.
