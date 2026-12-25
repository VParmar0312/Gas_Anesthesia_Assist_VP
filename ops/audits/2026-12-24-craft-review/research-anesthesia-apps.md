# Research: anesthesia and clinical apps on iOS, and what Gas should adopt or beat

Read-only research for the V2 plan. Written 24 Dec 2026. No repository file was changed.

**Where this file is.** The brief asked for `/private/tmp/claude-501/s/886859442005/scratchpad/reports/research-anesthesia-medical-apps.md`.
Plan mode allowed writes to this plan file only, so the full report is here. The empty `reports/` folder was created
before the plan-mode notice arrived; nothing was written into it.

**Method.** App Store listings (US store) fetched as text on 24 Dec 2026; vendor and society pages; two papers through
PubMed. Gas facts come from the code, from `ops/audits/shots/ultracode/*.png` and from the web screenshots in
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/` (dated 24 Dec). This builds on
`ops/review-pack/COMPETITORS.md` (12–13 Dec) and `ops/v3/fable/02-MARKET-AND-CAPNOLOG.md`; it does not repeat their
Capnolog matrix, and it adds the crisis, pediatric, regional and general-reference apps and what changed since.

**Limits.**
- No competitor screenshot was viewed. Every statement about a competitor's screen comes from its listing text, its
  own site or a paper. Treat visual detail as not verified.
- `emergencymanual.stanford.edu` refused the TLS certificate, the Student Doctor Network thread returned 403, and no
  Reddit thread was found. Resident-forum opinion is therefore thin.
- Several listings show an update day without a year ("Dec 12"). Ratings from fewer than 20 raters (Capnolog 6,
  Anesto 10, Pedi Crisis 17, Stanford 12) say little.
- Nothing protected is copied here; patterns are described in our words.

---

## 1. One-screen summary

1. The field is still four shelves that do not touch: case logs, reference, crisis aids, regional. Gas is the only
   app that joins a prepared case, a crisis set and ACGME filing; that position holds.
2. Since 12 Dec a new wave of all-in-one reference apps is visible (Follie 4.9/99, Helix, AnesthesiaRef, Luma). They
   ship crisis timers with an event timeline, a plan generator, home-screen shortcuts, foldable layouts and themed
   icons. They raise the bar on feel, not on logging.
3. The best-evidenced crisis design is Pedi Crisis 2.0: content split by why a clinician opens an aid (find a dose,
   get more treatment ideas, check nothing was missed), one weight entry, local phone numbers. In a small simulation
   it was faster than a plain list (median 6 s against 10.5 s, n = 8).
4. Gas's crisis page is a single list of ticked steps with weight in one helper only; tick times are lost on reload.
   This is the largest design gap against the crisis shelf.
5. Complaints across the whole market are about access, not content: sign-in loops (ACGME 1.2/88), a one-time
   purchase turned into a subscription (ASRA Coags 1.3/414), ads and pop-ups over search (Epocrates), lost access in
   an emergency (SafeDose), no landscape (NYSORA, MDCalc). Free, offline, no sign-in for reference is a real edge.
6. The two ACGME loggers compete on capture speed and on system entry points: Anesto logs from Siri, a widget,
   Control Center and the Action Button and added an evening check-in; Capnolog added a blocks board, a schedule
   and shared plans.
7. White space nobody fills: a Live Activity for a running crisis or case, one weight carried across a whole event,
   a persistent event timeline that exports, a local-anesthetic "dose budget" that names the binding limit, and
   layouts for the open foldable.
8. Section 6 lists 24 things to adopt or beat, each tied to a Gas screen and a source. Three need an owner decision.

---

## 2. The apps

Ratings are value / number of raters on the US App Store on 24 Dec 2026 unless marked.

### Case logs

| App | What it is | Worth adopting | Weak points users or the listing show | Price |
|---|---|---|---|---|
| **Capnolog** (Chockstone Labs) | ACGME case log for anesthesia and neurosurgery, 4.3 / 6, v1.5.10 | One sheet of chips; status line that says "will count" before saving; minimums labelled Short / Met / Done and opened on the furthest behind; nested tiers (CPB inside cardiac); year heatmap where a tapped day shows its cases; filter tabs All / To finish / Complication / Has note; filing tabs Not filed / Filed / On their list with a filed badge; states that filing does not mean ACGME's list was checked. New since 12 Dec per release notes: Blocks board, Schedule view, plans shared with co-residents, Apple Notes import | No clinical preparation. Privacy label links name, email, user content and device ID to the user. Too few ratings to judge | Free for residents and fellows |
| **Anesto** (Pierogi Labs) | Voice or shorthand case log with ACGME sending, 4.9 / 10, v3.13 | Shorthand parsed into fields ("lap chole rsi glide tap block asa 2"); "asks when it is unsure instead of guessing"; saved state said in words ("saved, backed up") with one owed field as a question; one dictation becomes several cases; log from Siri, widget, Control Center, Action Button; "Earlier" month view showing empty weekdays to catch up; optional weekday-evening check-in that stays quiet if cases exist; Undo and 30-day recovery | Listing names the AI processors and declares precise location and audio collected; no clinical content; breadth toward CRNA, CAA and attending reports | Free for residents; Pro $6.99/mo, $49.99/yr, $99.99 lifetime |
| **ACGME Case Logs** (official) | Mobile front end of the system of record, 1.2 / 88 | Nothing in design. It defines the pain: two-factor sign-in every time, no saved passwords, signs out, form not fitted to a phone | "takes 10 whole minutes" to sign in (review, Apr 2025) | Free |
| **UNIRA** (surgery) | AI case log and op-note tool with ACGME sync, 4.3 / 13 | Codes offered as Favorites and Most used tabs; unfinished cases kept | Moving to a subscription; no neonate support | Free + IAP ($4.99 to $274.99) |

### Crisis and emergency aids

| App | What it is | Worth adopting | Weak points | Price |
|---|---|---|---|---|
| **Emergency Manual** (Stanford, R. Arrigo) | App form of the Stanford Emergency Manual v4, 26 perioperative events, 5.0 / 12, 5.4 MB | Tiny, offline, no account; drug dosing and concentration reference beside the events; crisis resource management tips; human-factors input credited (N. Austin, B. Burian) | No weight entry or timers stated in the listing. Licence of the manual is CC BY-NC-ND: no derivatives | Free |
| **Pedi Crisis 2.0** (Society for Pediatric Anesthesia) | 26 pediatric critical events, 4.6 / 17, v2.2.4 (Sep 2024) | Each event split into tabs by the reader's need: Dx, DDx, Tx, Drugs, Misc, Crisis; one weight entry gives every dose; editable institution phone numbers; larger font option; Spanish; usability tested at 9 institutions | Slow update cycle; iPad report of not opening on an old iOS | Free |
| **ASRA LAST** | Checklist app for local anesthetic systemic toxicity, v3.2 | Separate pathways for pulseless and pulsatile toxicity; weight-based doses throughout; cyclically timed reminders (pulse recheck, CPR, dosing); a saved, printable report of timed events | iOS only; a review says the algorithm view is incomplete; ASRA says it is being rebuilt | $3.99 (search snippet; rating not shown) |
| **Quick Reference Handbook** (Association of Anaesthetists; an Obstetric QRH app exists) | UK crisis handbook format | Sections by what the team knows: one "key basic plan", then Unknowns (signs), Knowns (diagnoses), Other; numbered steps from START; call-out boxes with fixed colour meanings (critical changes, drug doses, CPR, equipment, reference); arrows to the next guideline; "one person reads aloud and does nothing else" | Licence CC BY-NC-SA; the Obstetric app has too few ratings to show | Free |

### Regional and anticoagulation

| App | What it is | Worth adopting | Weak points | Price |
|---|---|---|---|---|
| **ASRA Coags** | Anticoagulation timing for blocks and pain procedures, 1.3 / 414, v6.1 (Dec 2025) | Search by brand or generic, then block type, then the recommendation; info button with mechanism, summary and guideline; choice of default guideline | Rating collapsed after a paid app became a $6.99/yr subscription with no grandfathering ("bait-and-switch" in several reviews, May–Jun 2025) | $6.99/yr or free to members |
| **NYSORA Nerve Blocks** | Atlas of 70+ blocks, 4.9 / 1.2K, v5.0.4 | Standard page per block; reverse ultrasound anatomy; multi-layer anatomy images swiped through layer by layer; landscape; AI dose advisor that links to the block page; 20 languages; Liquid Glass tab bar adopted | Paid tier; years of landscape requests before it shipped; facial and scalp blocks missing; a performance "gamification dashboard" | Free + IAP $19.99 and $129.99 |
| **Regional Anesthesia Reference** (Univ. of Washington) | Ten block cards, 4.9 / 37, last updated 2020 | Short cards; calculator shows percent of maximum dose delivered | A reviewer shows the calculator ignores absolute caps (68 kg gave 680 mg lidocaine with epinephrine) and calls it dangerous; newer blocks missing | Free |

### Anesthesia reference suites

| App | What it is | Worth adopting | Weak points | Price |
|---|---|---|---|---|
| **Vargo Anesthesia Mega App** | Broad clinician-built reference, 4.7 / 178, 426.6 MB | Case tips by procedure; weight-based drug and equipment tables; personal notes; one-time price with updates | Inconsistent formats across sections (earlier reviews); notes need iCloud | $99.99 once |
| **Master Anesthesia** | Implications by disease, case and drug, 4.9 / 2K | One question per page ("what does this change for the anesthetic"); 1,000+ acronyms; IV Y-site compatibility checker; text-size control and "Suggest a correction" added after a review asked | Logs users out and re-checks the purchase; fails on poor signal | Free + IAP $24.99 to $449 |
| **Anesthesia Central** (Unbound) | Textbook-style bundle, 4.6 / 104 | Favorites, notes and highlights inside entries, cross links between resources; foldable support shipped Oct 2026 | Price and renewal | $169.99, renewal $99.99 |
| **Follie** (Attuned Labs) | All-in-one: 620 procedures, plan generator, crisis, casebook, 4.9 / 99, v2.2.1 | Plan generator from patient data; home-screen shortcuts (New Plan, Emergency, Search, Daily Q); red screen mode; Reduced Motion setting; layouts for the foldable closed, half-open and flat; on-device dictation | Subscription; reviews praise the developer and dismiss critics, so weigh them lightly | $7.99/mo, $49.99/yr, $99.99 lifetime |
| **Helix Anesthesia** | Drug, block and crisis reference with board review, new (no ratings) | Crisis checklists with built-in event timers; pharmacology visuals (mechanism diagrams, dose-response, context-sensitive half-time); assistant that shows inline source tags and says when a question is outside its sources; user's own protocols searchable beside the reference; Listen; colour themes; layered icon | Unrated; account for board review | Free |
| **AnesthesiaRef** | Procedure and condition reference, new (no ratings), iOS 26+ | Case Mode that combines a procedure with patient conditions; Crisis Mode with weight-based guidance, a timer and an event timeline; interactive physiology and ventilation models; pitfalls and warnings blocks; notes and favorites | Unrated | Free |
| **Luma Anesthesia** | CRNA-oriented reference with courses, 5.0 / 5 | "First days in the OR" onboarding guide; quick-look drug cards free, deep dives paid | Paywall; courses up to $699.99 | $9.99/mo, $69.99/yr |

### Pediatric dosing and general clinical tools

| App | What it is | Worth adopting | Weak points | Price |
|---|---|---|---|---|
| **Pedi STAT** | Pediatric emergency sizes and doses, 4.5 / 68, v5.3.0 | Patient set by age, date of birth, weight or length; everything on later screens is for that child; a code sheet that prints or exports; favorites | An older review says an update check slowed startup in an emergency (search snippet) | $7.99 |
| **SafeDose Pro** | Pediatric dose calculator | Dose shown as the volume to draw up | Reviews report losing access without notice during ER use, and cost (search snippet; page not opened) | Subscription |
| **MDCalc** | 900+ calculators, 4.9 / 52K, v5.8.0 | Favorites with folders, recents, collections by clinical topic, specialty lists, full function offline, evidence note per tool | Ads; no landscape or split view on iPad (2020 review) | Free |
| **Epocrates** | Drug reference, 4.4 / 7.2K | Interaction check for many drugs at once; offline | Pop-ups interrupt search; crashes; paid tier $24.99/mo or $179.99/yr | Free + IAP |
| **UpToDate Lexidrug** | Drug database | IV compatibility, interactions, calculators, offline database | Price; a reviewer dislikes the new navigation. US price and rating not verified (regional listings only) | Subscription |
| **OpenEvidence** | Cited answers from the literature, about 4.9 / 11K (aggregator figures) | Every answer cites its source | Sources disagree on whether it gives dosing | Free to verified clinicians |

---

## 3. Evidence on crisis-aid design

According to PubMed:

- Clebone et al., *Anesth Analg* 2019, built Pedi Crisis 2.0 with human-factors input: information clustered into the
  themes clinicians use when they open an aid, optional diagnostic support, weight-based dosing, institution phone
  numbers and larger fonts; beta users at 9 institutions found information quickly and scored it slightly above
  "excellent" on the System Usability Scale. [DOI](https://doi.org/10.1213/ANE.0000000000003935)
- Still and Clebone, *Paediatr Anaesth* 2024/25, compared that design with a plain list holding the same content.
  Eight anesthesia providers found the asked-for item in a median 6 s (IQR 4.5–11) against 10.5 s (6–15.5),
  p = 0.023. The three stated reasons for opening an aid: get one fact such as a dose, get more treatment or
  differential ideas, and check that nothing was missed. Low-fidelity, n = 8. [DOI](https://doi.org/10.1111/pan.15037)
- A simulation study that redesigned a local-anesthetic toxicity aid ended with a single-stream flow, large type,
  strong contrast, simpler instructions and no calculation left to the user. (*BMJ Simul Technol Enhanc Learn*, 2017.)
  [DOI](https://doi.org/10.1136/bmjstel-2017-000221)

The Association of Anaesthetists' handbook adds the reader role: one person reads the steps aloud and performs none.
https://anaesthetists.org/Guidelines-and-publications/Quick-reference-handbook/Finding-your-way-around

---

## 4. Table stakes for a top anesthesia app

| # | Must have | Who sets the bar | Gas today |
|---|---|---|---|
| 1 | Crisis aids reachable in two taps, offline, no sign-in | Stanford app, Pedi Crisis | Yes: one Crisis chip on Today and OR (D-74); list at `expo/app/(tabs)/or/crisis/index.tsx:39` |
| 2 | Weight entered once gives every dose in an event | Pedi Crisis, ASRA LAST, AnesthesiaRef | Partly: weight lives in the dantrolene helper only (`expo/app/(tabs)/or/crisis/[protocolId].tsx:184`, `:322-361`) |
| 3 | Event timer and a record of what was done when | ASRA LAST, Helix, AnesthesiaRef | Partly: elapsed timer in a pinned footer (`[protocolId].tsx:572-605`) and Copy summary; tick times are page memory only (`:193-196`) |
| 4 | Local maximum calculator that respects absolute caps | UW's review shows the cost of missing it | Yes: both limits, lower used (`expo/utils/localAnesthetic.ts:9-16`) |
| 5 | Fast search with favorites and recents | MDCalc, Epocrates | Yes (`expo/features/Discovery.tsx:566-576`) |
| 6 | Personal notes on reference pages | Vargo, Anesthesia Central, AnesthesiaRef | Yes (`expo/features/EntryNote.tsx:2`) |
| 7 | A source on every clinical number | Helix, MDCalc, OpenEvidence | Yes (D-86; visible in `ops/audits/shots/ultracode/library-drug-1_light_default_after.png`) |
| 8 | Log a routine case in seconds, with the count shown before saving | Capnolog, Anesto | Yes: count line by Save (`expo/features/log/QuickLogSheet.tsx:104`) |
| 9 | Progress against minimums, deficits first, with pace | Capnolog, Anesto | Yes (`expo/features/log/ProgressView.tsx:2-3`), year view (`expo/features/log/YearInGas.tsx:1-5`) |
| 10 | ACGME filing from the phone with one kept session | Capnolog, Anesto | Built (D-13); device verification is tracked elsewhere |
| 11 | System entry points: Siri, widget, Control Center, Action Button, home-screen shortcuts | Anesto, Follie | Siri review queue exists (`expo/features/SiriInbox.tsx:2`); no widget or quick action is installed (`expo/package.json:34-67`) |
| 12 | Landscape, iPad and foldable layouts | NYSORA, Follie, Anesthesia Central | No: portrait only, no tablet (`expo/app.json:6`, `:20`); landscape in two modals (`expo/features/BlockImages.tsx:127`, `expo/features/CaseEditorSheet.tsx:520`) |
| 13 | Text-size control, dark and a dim room mode | Master Anesthesia, Follie (red screen) | Yes: Dynamic Type, dark, OR-dim and glove mode (`expo/app/(tabs)/or/index.tsx:71`, `:358`) |
| 14 | No paywall surprise, no ad, no forced sign-in | ASRA Coags and Epocrates show the failure | Yes (D-03) |

---

## 5. White space nobody does well

1. **A crisis or case on the Lock Screen and Dynamic Island.** No listing read mentions a Live Activity. A running
   event (protocol, elapsed time, last step) or the case in the room is a natural fit.
2. **One weight for the whole event, with the gates a careful app needs.** Pedi Crisis and ASRA LAST calculate, but
   the UW review shows what one missing cap does to trust. Gas already has the confirm-weight pattern.
3. **A crisis record that survives and exports without identifiers.** ASRA LAST does it for one protocol only.
4. **A local-anesthetic dose budget** that fills as volumes are added, names which limit binds, and takes the weight
   from the open case. UW shows percent of maximum but not the cap; NYSORA answers in a chat.
5. **Reference attached to the case.** Follie and AnesthesiaRef now generate a plan from a procedure and conditions,
   but neither logs to ACGME; Capnolog and Anesto log but hold no clinical content. Gas alone does both.
6. **The open foldable as a two-pane OR tool** (steps on one side, doses or timer on the other). Follie and
   Anesthesia Central only state that they fit the device.
7. **Privacy that can be read on the listing.** Both ACGME loggers declare data linked to the user; Anesto declares
   precise location. A "Data not collected" style label is a visible difference if Gas can truthfully claim it
   (not verified against Gas's current label).
8. **A reader mode for crisis steps** (one large step at a time for the person reading aloud). No app listing
   mentions one although the handbook format asks for that role.
9. **Catch-up logging from the calendar**: Anesto's Earlier view is the only one; nobody joins it to rotation-aware
   defaults.

---

## 6. What Gas should adopt or beat

Confidence: high = seen in two or more primary sources and fits a Gas screen that exists; medium = one source or
real content work; low = needs a decision or carries clinical risk.

### OR tab: crisis

| # | Change | Why | How in Gas | Source | Conf. |
|---|---|---|---|---|---|
| 1 | **Split each crisis page by the reader's need: Do, Doses, Causes** | Clinicians open an aid for a dose, for more ideas or to check; the clustered design was faster (6 s against 10.5 s, n = 8) | `[protocolId].tsx` renders one Actions list (`:414-441`). Add a three-part segmented control under the title, Do selected. Doses lists every dose line of the protocol for the entered weight; Causes holds a differential only where the cited source gives one. The rose badge, scope notice and pinned strings stay on every segment. New text is additive and cited (AGENTS §6) | https://doi.org/10.1111/pan.15037 · https://pedsanesthesia.org/pedi-crisis-app/ | high |
| 2 | **One confirmed weight per event** | Table stake 2; removes arithmetic, which the toxicity-aid study found users wanted gone | Lift `weight` and its "I confirmed measured weight" gate (`:184`, `:322-361`) from the dantrolene helper to the event. Offer the open case's weight as a prefill that still needs the confirm tick. Every dose line then shows mg/kg and the computed amount; each new number gets a unit test | https://doi.org/10.1213/ANE.0000000000003935 · https://doi.org/10.1136/bmjstel-2017-000221 | high |
| 3 | **Keep the event timeline and export it** | ASRA LAST saves a report of timed events; AnesthesiaRef lists an event timeline. Gas loses tick times on reload (`:193-196`) | Store tick times in the saved session; add a Timeline view (time, step, dose shown) reachable from the footer; share as text or a one-page PDF (`expo-print` is installed). No identifier field | https://www.asra.com/guidelines-articles/asra-apps · https://apps.apple.com/st/app/id6773007074 | high |
| 4 | **Organise the crisis list** | The handbook groups by what the team knows; Gas shows 13 rows with one identical shield icon, and the caution notice takes about a quarter of the first screen before row one (`shots-web/or-crisis__promax__light.png`) | Two groups, "By sign" and "By diagnosis"; a distinct glyph per protocol; a type-to-filter field. Moving or shrinking the amber notice touches a recorded choice (`index.tsx:26-27`): **needs owner decision: D-60** | https://anaesthetists.org/Guidelines-and-publications/Quick-reference-handbook/Finding-your-way-around | medium |
| 5 | **Live Activity for a running event, and keep the screen awake** | White space 1; the timer is already wall-clock | `expo-widgets` Live Activity with a system-drawn timer (`ops/design/WIDGETS.md:22-23`); shows protocol, elapsed time and the last ticked step; ends with "End this event". `expo-keep-awake` while an event page is open. No haptics, nothing loops; the "not a dosing alarm" sentence stays | `ops/design/WIDGETS.md` · https://docs.expo.dev/versions/latest/sdk/widgets/ | medium |
| 6 | **Reader mode** | The handbook asks for a reader who does nothing else; no app offers the view | A "Read aloud view" button on the page: one step per screen in the largest role, "Step 2 of 7", large Next and Back, timer kept. Ticks still save | https://anaesthetists.org/Guidelines-and-publications/Quick-reference-handbook/Finding-your-way-around | medium |
| 7 | **Optional cycle countdown (for example the next pulse check)** | ASRA LAST's cyclically timed reminders | A silent ring beside the elapsed time. It conflicts with the page's statement that the timer is not a dosing alarm (`:453`) and with the no-haptics rule: **needs owner decision: new D** before any build | https://apps.apple.com/us/app/asra-last/id922627472 | low |

### Log tab and filing

| # | Change | Why | How in Gas | Source | Conf. |
|---|---|---|---|---|---|
| 8 | **Show the note turning into fields as it is typed** | Anesto's whole pitch is shorthand in, record out, and a question where it is unsure | In the capture sheet (`expo/features/capture/CaptureSheet.tsx`), recognised words settle into chips under the field as they are read; one owed field appears as a single question chip. How the sheet draws this today was not checked in this pass | https://anesto.app/ | medium |
| 9 | **A save message that moves the bar** | Capnolog's toast names the counts added; Gas already knows them (`QuickLogSheet.tsx:104`) | After Save, the toast shows the minimum and its bar stepping ("Spinal 31 of 40 → 32"), and Today's pace ring animates once on return. Reduce Motion: the new value appears at once | https://capnolog.com/ | high |
| 10 | **Catch-up from the year view** | Anesto's Earlier view marks empty weekdays and logs for a tapped day; Capnolog's heatmap shows a day's cases | `YearInGas.tsx` already picks the nearest day with a case. Add "weekdays with no case" as a second target: a tap opens the log sheet dated that day with the rotation's defaults | https://anesto.app/ · https://capnolog.com/ | medium |
| 11 | **Opt-in evening check-in** | Anesto: asks "Any cases today?" on weekday evenings and stays quiet when cases exist | A second local notification beside the weekly filing reminder (`expo/features/FilingReminder.tsx:3`), off by default, with actions Repeat last and Log. Local only, as now (`expo/app.config.ts:19`) | https://anesto.app/ | high |
| 12 | **System entry points in one build** | Anesto: Siri, widget, Control Center, Action Button. Follie: home-screen shortcuts including Emergency | Home-screen quick actions (Crisis, Paste a case, Repeat last, Search); Lock Screen and Home Screen widget for the next case and "ready to file" count; a Control Center control and Action Button intent for Log. Crisis from the app icon in one long press beats every app read here | https://apps.apple.com/app/id6759203365 · https://apps.apple.com/app/id6760919266 | high |
| 13 | **Three filing states and a session line on Log** | Capnolog shows Not filed / Filed / On their list and says filing is not a check of ACGME's list; the official app fails on sign-in | On Log's Cases view add the three filters, and one line that states the ACGME session ("Signed in · last read back 2 days ago") with Read again. "Filed" still only after read-back (D-13) | https://capnolog.com/ · https://apps.apple.com/us/app/id1462667153 | medium |
| 14 | **Say what leaves the phone** | Both ACGME loggers declare data linked to the user; Anesto declares precise location | A "What leaves this phone" sheet from capture and settings; processor names stay in that details sheet only (D-51). Check Gas's own App Store privacy label before claiming anything in listing copy | https://apps.apple.com/us/app/capnolog-resident-case-log/id6781694116 · https://apps.apple.com/app/id6759203365 | medium |

### Library, tools and case page

| # | Change | Why | How in Gas | Source | Conf. |
|---|---|---|---|---|---|
| 15 | **Make Anticoagulation the fast free answer** | ASRA Coags fell to 1.3 / 414 after its pricing change; reviewers say they will use other resources | `expo/features/Anticoagulation.tsx` already matches a scenario. Reorder to drug search first (brand or generic), then block type as chips, then one answer card with the interval and the guideline citation. Summarise in Gas's words; do not reproduce guideline text | https://apps.apple.com/us/app/id858796572 | high |
| 16 | **Local anesthetic dose budget** | UW's calculator is called dangerous for ignoring caps; Gas has both limits and a two-agent sum (`localAnesthetic.ts:9-16`, `:52-55`) but opens on a ten-row product list with the result below the fold (`shots-web/tool-local-max__promax__light.png`) | Weight first (from the case), product as chips, then a bar that fills toward the lower limit as volume is entered, labelled with which limit binds (mg/kg or the mg cap) and percent used; a second agent adds to the same bar | https://apps.apple.com/us/app/id1445967461 | high |
| 17 | **Block images with layers** | NYSORA's multi-layer images swiped layer by layer, reverse anatomy, landscape | The interscalene page has an image row and As imaged / Mirrored (`shots-web/library-block-interscalene__promax__light.png`). Add a labels on/off toggle on ultrasound images, pinch zoom in the landscape viewer (`BlockImages.tsx:127`), and default the side from the case. Images stay openly licensed (D-10) | https://apps.apple.com/us/app/id912563749 | medium |
| 18 | **Pediatric: set the child once, print the room card** | Pedi STAT sets a patient by age, date of birth, weight or length and exports a code sheet | Pediatric preparation asks for age in months and a measured weight (`shots-web/today-pediatric-setup__promax__light.png`). Add a large stepper, show the age-based estimate as a labelled estimate that never feeds a dose (the formula exists at `expo/utils/pediatricV1.ts:62-63`), and a one-page "room card" of sizes and doses to share or print. No date of birth (D-07) | https://apps.apple.com/app/id327963391 | medium |
| 19 | **Sets: favorites grouped by rotation or case type** | MDCalc added collections and favorite folders in 2026 | Library favorites are one flat list (`Discovery.tsx:566-569`). Let a resident name a set ("Peds room", "OB call") and pin it to a rotation so it surfaces on Today and the case page | https://apps.apple.com/us/app/id1001640662 | medium |
| 20 | **Report a problem on every page; show a note mark on rows** | Master Anesthesia added "Suggest a correction" and text size after one review; Vargo and Anesthesia Central sell notes and highlights | A quiet footer row on each Library page opens the feedback form with the page id filled in; rows with a personal note show a small mark | https://apps.apple.com/us/app/id1550793078 · https://apps.apple.com/us/app/id347656772 | high |
| 21 | **A few scrubbable pharmacology figures** | Helix lists dose-response and context-sensitive half-time graphics; AnesthesiaRef lists interactive models. Gas drug pages are text only | Three to five figures drawn from cited sources, each under the dose block so no dose moves behind a tap (D-86). Largest content cost in this list; every curve needs a source | https://apps.apple.com/us/app/id6811222033 · https://apps.apple.com/st/app/id6773007074 | medium |
| 22 | **Plan from a procedure plus conditions** | Follie's plan generator and AnesthesiaRef's Case Mode now do this without a note | Gas builds a case from a note. Add a no-typing path in the capture sheet: pick a procedure, tap conditions as chips, get the same prepared case. Suggested items keep the purple marker (D-60) | https://apps.apple.com/app/id6760919266 · https://apps.apple.com/st/app/id6773007074 | medium |

### Whole app

| # | Change | Why | How in Gas | Source | Conf. |
|---|---|---|---|---|---|
| 23 | **Landscape, iPad and the open foldable** | NYSORA and MDCalc reviews ask for landscape; Follie and Anesthesia Central shipped foldable layouts in autumn 2026 | `expo/app.json:6` is portrait and `:20` has no tablet. Start with three screens: crisis page (steps beside doses and timer), block images, case page. An `app.json` change, so it rides the next TestFlight build | https://apps.apple.com/app/id6760919266 · https://apps.apple.com/us/app/id347656772 | medium |
| 24 | **Never let anything stand between launch and a crisis page** | Pedi STAT: an update check slowed startup; SafeDose: access lost mid-shift; Master Anesthesia: logouts; ACGME: sign-in | The working tree adds `expo-updates` (`git diff expo/app.json expo/package.json`). Set it so launch never waits on the network, and add a gate: cold start to a crisis page offline, with the app lock on, inside the two-tap budget (`ops/design/IA.md:47`). The Expo setting name was not checked here | https://apps.apple.com/app/id327963391 · https://apps.apple.com/us/app/id1550793078 | high |

Smaller items worth a row each: offer OR-dim when a case enters In room (Follie's red screen mode is manual); a
"first days in the OR" starter set in the welcome tour (Luma); an IV compatibility lookup (Master Anesthesia,
Lexidrug) only if a citable open source exists.

---

## 7. Pitfalls

1. **Licences.** The Stanford manual is CC BY-NC-ND and the UK handbook CC BY-NC-SA; ASRA guideline text is
   copyrighted. Adopt structure and interaction only; write every step from Gas's own cited sources.
2. **Calculated doses raise the stakes.** One missing cap earned UW a "dangerous" review. Extend weight-based doses
   only with the confirm gate and a unit test per number.
3. **Timed prompts in a crisis** move Gas from reference toward alarm. Item 7 stays unbuilt until the owner decides.
4. **Do not add a chat assistant.** The anesthesia assistants are criticised for agreeable wrong answers; the trusted
   ones cite and refuse. Gas's "Suggested" items with visible provenance are the safer form.
5. **No streaks or gamified dashboards.** They fit a course app, not a case log, and add surface (D-61).
6. **Lock Screen content.** A widget or Live Activity shows a procedure and a time to anyone near the phone. Use the
   redaction modifiers noted in `ops/design/WIDGETS.md:24-25` and show no free text from the note.
7. **Do not chase breadth** (CRNA, CAA and attending credentialing reports, other specialties). That is where Anesto
   and Capnolog are spreading; Gas's position is depth for the anesthesia resident.
8. **Weak numbers.** The design study has eight subjects in low-fidelity simulation. Capnolog and Anesto have 6 and
   10 ratings. Use them as direction, not proof.
9. **Free must stay free.** The clearest rating collapse in this survey came from changing the price of something
   clinicians already relied on.

---

## 8. Sources (opened 24 Dec 2026 unless marked)

App Store listings: Capnolog https://apps.apple.com/us/app/capnolog-resident-case-log/id6781694116 · Anesto
https://apps.apple.com/app/id6759203365 · ACGME Case Logs https://apps.apple.com/us/app/id1462667153 · UNIRA
https://apps.apple.com/us/app/unira/id1573054600 · Emergency Manual https://apps.apple.com/app/id6446658508 · Pedi
Crisis 2.0 https://apps.apple.com/us/app/-/id1409734476 · ASRA Coags https://apps.apple.com/us/app/id858796572 ·
ASRA LAST https://apps.apple.com/us/app/asra-last/id922627472 (search snippet only) · NYSORA Nerve Blocks
https://apps.apple.com/us/app/id912563749 · Regional Anesthesia Reference https://apps.apple.com/us/app/id1445967461 ·
Vargo https://apps.apple.com/us/app/id791467318 · Master Anesthesia https://apps.apple.com/us/app/id1550793078 ·
Anesthesia Central https://apps.apple.com/us/app/id347656772 · Follie https://apps.apple.com/app/id6760919266 · Helix
https://apps.apple.com/us/app/id6811222033 · AnesthesiaRef https://apps.apple.com/st/app/id6773007074 · Luma
https://apps.apple.com/app/id6782474090 · Pedi STAT https://apps.apple.com/app/id327963391 · MDCalc
https://apps.apple.com/us/app/id1001640662 · Epocrates https://apps.apple.com/us/app/epocrates-drug-info-pill-id/id281935788 ·
Obstetric QRH https://apps.apple.com/us/app/-/id6612035993

Vendor and society pages: https://capnolog.com/ · https://anesto.app/ · https://www.asra.com/guidelines-articles/asra-apps ·
https://pedsanesthesia.org/pedi-crisis-app/ ·
https://anaesthetists.org/Guidelines-and-publications/Quick-reference-handbook/Finding-your-way-around ·
https://docs.expo.dev/versions/latest/sdk/widgets/ (cited through `ops/design/WIDGETS.md`, not reopened)

Papers (through PubMed): https://doi.org/10.1111/pan.15037 · https://doi.org/10.1213/ANE.0000000000003935 ·
https://doi.org/10.1136/bmjstel-2017-000221 (abstract only)

Search snippets only, pages not opened: SafeDose Pro, UpToDate Lexidrug and OpenEvidence listings and aggregators;
case-log under-reporting studies (https://pmc.ncbi.nlm.nih.gov/articles/PMC9380618,
https://pmc.ncbi.nlm.nih.gov/articles/PMC5609396).

Failed: https://emergencymanual.stanford.edu/ (certificate rejected) ·
https://forums.studentdoctor.net/threads/favorite-anesthesia-apps.1417870/ (403).

Gas files and images cited: `expo/app/(tabs)/or/crisis/index.tsx`, `expo/app/(tabs)/or/crisis/[protocolId].tsx`,
`expo/utils/localAnesthetic.ts`, `expo/utils/pediatricV1.ts`, `expo/features/Discovery.tsx`,
`expo/features/EntryNote.tsx`, `expo/features/SiriInbox.tsx`, `expo/features/FilingReminder.tsx`,
`expo/features/log/QuickLogSheet.tsx`, `expo/features/log/ProgressView.tsx`, `expo/features/log/YearInGas.tsx`,
`expo/features/BlockImages.tsx`, `expo/features/Anticoagulation.tsx`, `expo/app.json`, `expo/package.json`,
`ops/design/IA.md`, `ops/design/WIDGETS.md`, `ops/review-pack/COMPETITORS.md`,
`ops/audits/shots/ultracode/{today,library-drug-1,case-case-demo-lap-chole}_light_default_after.png`,
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/{or-crisis,or-crisis-malignant-hyperthermia,log,or,library,today-pediatric-setup,tool-local-max,library-block-interscalene}__promax__light.png`.
