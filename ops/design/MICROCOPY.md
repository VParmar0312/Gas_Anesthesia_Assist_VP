# Microcopy pass (Y-08), old → new

12 Dec 2026, 118th run. Read from the visible text of 20 Gas 2.0 routes on the web export (724 distinct lines; scratch
walk), with the Y-03 heuristic review's items (`ops/audits/2026-12-11-y03-heuristic-review.md`, findings 7–10). Rules:
`studio-hq/standards/WRITING-STYLE.md` (plain, specific, true now), the user's own words (CASE-WORKSPACE §2), no
review-status text (tests/product-copy.test.ts), no model or vendor names on everyday screens (D-51). v1.0.0 screens
are not touched (D-12). No clinical wording changed: every line below is interface or privacy text.
`tests/microcopy.test.ts` keeps the retired wording out.

| Where | Old | New | Why |
|---|---|---|---|
| Preferences → Privacy | "No account or cloud sync is implemented. Offline references are bundled; opening source links requires a connection. The app does not provide patient-specific AI recommendations." | "Without an account, nothing leaves this phone except the source links you open. Sign-in is optional and sends your email address to Gas's server. The AI features above are off until you allow them; each then sends only what it describes, after the identifier check, and Gas keeps none of that text. Offline references are bundled." | **No longer true**: optional sign-in exists (Phase C) and the AI features suggest from the resident's own plan (Phase E). Facts from `ops/audits/2026-12-11-privacy-inventory.md` |
| Account (no sign-in configured) | "Sign-in is not set up in this build." | "Sign-in is not available in this version." | "build" is developer language |
| Paste a plan, suggestions (no sign-in) | "…sign-in is not set up in this build." | "…sign-in is not available in this version." | same |
| Pediatric preparation subtitle | "An explicit context. A carefully prepared workspace." | "Age and measured weight for one case; sizes, doses and checks follow." | says what the page does |
| OR tab notice | "Source-reconciled summaries are not a substitute for complete algorithms, training or the emergency team." | "These summaries are checked against their sources. They do not replace the full algorithms, your training or the emergency team." | internal term; same meaning |
| Log tab subtitle | "All locally stored records • derived experience counts" | "Your cases on this phone and what they count toward" | internal terms |
| Today, Crisis references tile | "Immediate access · resumable events" | "Open at once · pick up where you left off" | internal term |
| Today, workspace card | "Local case facts · educational experience tracking" | "Saved on this phone · for your own tracking" | internal terms; keeps "not official" meaning with the existing "Program verification required" line |
| Room preparation subtitle | "Checklist state belongs to a preparation session." | "Checks are kept with this preparation session until you start a new one." | internal term |
| Preferences, motion note | "Clinical surfaces stay opaque. Controls use static feedback; screen transitions respect reduced motion." | "Screens slide only when you move between them, and not at all when Reduce Motion is on in iOS Settings → Accessibility → Motion." | internal terms; says where the setting is |
| Preferences heading | "About this build" | "About Gas" | developer language |
| Preferences options | system / light / dark; standard / increased; off / on; slider / keypad; on / off; resident / attending | System / Light / Dark; Standard / Increased; Off / On; Slider / Keypad; On / Off; Resident / Attending | Y-03 finding 9: every other chip is sentence case. Display only (`Choice display={sentence}`); stored values unchanged, so no migration |
| Library and Plan, Browse by type | all / procedure / drug / lab / topic / tool / crisis | All / Procedure / Drug / Lab / Topic / Tool / Crisis | same |
| Log, History filter | all / general / sedation / spinal / epidural / block / emergency / imported | All / General / … / Imported | same |

Left as they are, on purpose: the compliance lines ("Program verification required…", "Checklist completion records
your checks; it does not certify readiness.", "Personal experience · not an official program log", the first Privacy
paragraph), which say what Gas is not; tile subtitles that are short and true ("Transparent arithmetic", "A stepwise
perspective"); the Today tagline (Y-03f, decided with Y-09).
