# Inventory: every route and feature

Built 13 Dec 2026 (run 132) from `expo/app/`, `ops/LEDGER.md` and `scripts/review-pack.js` on the web export of
`main` at 9b54c7a. Screens are in `screens/` as `<route>__<se|promax>__<light|dark>[__ax5].png`; one image of the whole
app is `CONTACT-SHEET.png` (SE light plus AX5) and `CONTACT-SHEET-ALL.png` (all 151 shots). Raw numbers:
`screens-metrics.json`.

## How the clutter numbers were measured

At iPhone SE (375 × 667), light, default text size, synthetic data (one started case, one logged case, twelve v1
cases), first-run questions skipped:

- **Words** visible above the fold: words in text that is on screen, not covered, in the first 667 px.
- **Controls**: buttons, links, tabs, switches, checkboxes, inputs; *fold* = on screen in the first view (tab bar
  included, 5 of them), *screen* = all rendered on that screen when scrolled. Stack screens left underneath can add a
  few to *screen*; *fold* uses a hit test and does not include them.
- **Styles**: distinct font size + weight + family among visible text; **colors**: distinct text colours.
- **Taps from launch**: from the Today screen a cold launch opens, by the shortest visible path (tabs count 1). From
  `scripts/flow-audit.js` where it measures the same path, otherwise read from the screens.

For reference: the style inventory (Y-07, `scripts/style-inventory.js`) finds 9 font sizes, 5 weights, 14 text
colours, 20 backgrounds, 6 radii, 19 paddings and 4 gaps across 21 routes in dark mode, all inside the token set.

## Routes

| Route | What it does | Built by (ledger rows) | State | Words | Controls fold / screen | Styles | Colors | Taps from launch | Screens |
|---|---|---|---|---|---|---|---|---|---|
| `/today` | Home: Log a case, filing card, Weekly review, Repeat last and template shortcuts once cases exist, Start a case, library search, quick links (pediatric, airway, tools, drugs, labs, detailed log, crisis, case history, My checklists, procedure preparation, Preferences). First launch asks "How will you use Gas?" and "About your training" | B-16, B-17, W-09c, B-18 | done | 65 | 11 / 26 | 7 | 4 | 0 (launch screen) | `today__*` |
| `/today/about` | Preferences, backups and about: appearance (System/Light/Dark), contrast, glove mode, slider or keypad input, Face ID lock, reading depth, role, export and backups, build commit, AI consent, account | B-03e, B-19, C-06, W-13, W-16, Y-03d | done (Y-18, Y-19 todo) | 61 | 16 / 43 | 5 | 4 | 1 | `today-about__*` |
| `/today/airway-assessment` | v1 airway and OSA assessment kept from the refurbishment: observations, STOP-Bang, difficult-airway history; no combined score | J-K30b, J-K30e | done | 48 | 10 / 54 | 7 | 4 | 1 | `today-airway-assessment__*` |
| `/today/pediatric-setup` | Age and weight-based pediatric preparation (sizes and doses, D-12 ungated) | B-24 | done | 61 | 9 / 20 | 7 | 5 | 1 | `today-pediatric-setup__*` |
| `/today/preflight` | Room preparation: machine checkout and session checks (0/23), saved per session | J-K07, J-K07a, M-02 | done | 58 | 8 / 45 | 7 | 4 | 2 (Today → library entry, or search) | `today-preflight__*` |
| `/plan` | Plan tab: Start a case, Tonight's board, Paste a plan, Dictate a pre-chart, Your plans, then the whole searchable catalogue of procedures | B-39, E-04, W-03, W-07, W-13, Y-03e | done (W-08 in progress) | 43 | 11 / 60 | 10 | 6 | 1 | `plan__*` |
| `/case/new` | Start a case sheet: one field ("Case, board line or attending"), Today/Tomorrow, Start the case; or from a pasted plan, a dictated pre-chart, or one of 7 templates | E-33h, W-03, W-09, W-17, Y-11b | done (Y-11b in progress) | 48 | 9 / 16 | 6 | 6 | 1 | `case-new__*` |
| `/case/:id` | The case page: to-do summary ("Before the case, 4 to do"), airway plan and MS MAIDS add-ons, case-specific checklist from the setup (24 items for lap chole, cited), procedure at a glance, related drugs and tools, ASA/emergency/attending/site, plan note, notes, Case done · log it, own items, add a pasted plan or dictation, undo, delete | E-17–E-19, E-27, E-28, E-30, W-04, W-18–W-22, D-33a | done | 80 | 4 / 88 | 5 | 4 | 4 from launch with one typed detail (Today → Start a case → type → Start); 1 from a Today or Plan card once it exists | `case-id__*` |
| `/case-plan?id=:id` | Plan form for a case: suggestions consent ("Allow suggestions"), what is sent, the plan fields filled from the case | E-33g, W-07, W-07c | done (W-08 in progress) | 143 | 2 / 78 | 6 | 3 | 5 (case page → Write the plan (form)) | `case-plan-id__*` |
| `/paste-plan` | Paste a plan as you would text it → on-device identifier check (shows what is hidden, tap to keep) → read plan with the source of each field → missing ACGME fields as chips → start a case, add to board, open setup | E-04, E-06a1, E-06b, E-33e, E-33i, M-05, W-03 | done | 130 | 3 / 5 | 5 | 4 | 2 | `paste-plan__*` |
| `/pre-chart` | Dictate a pre-chart (keyboard microphone), sorted on the phone, identifier check, then the same read as Paste | E-06a1, E-33e, W-02, W-03 | partial (E-06a todo, E-06a2 blocked, E-33 in progress) | 45 | 4 / 4 | 5 | 4 | 2 | `pre-chart__*` |
| `/board` | Tonight's board: paste the OR board, Today/Tomorrow, read lines on the device, chips per line, planned cards with ASA, age band, technique, attending, site and checklist, Move to Plan | D-32a–h, D-33, D-33a, E-03e, M-15 | done | 71 | 6 / 6 | 5 | 4 | 2 | `board__*` |
| `/or` | OR tab: crisis chips first (MH, LAST, anaphylaxis, failed airway, hemorrhage, hypoxia, arrest), the case now (next case card with checklist), tools and v1 screens | B-28, D-15, W-17, W-20, Y-03a, Y-08 | done (Y-02a, Y-11a, Y-20, K-17 todo) | 68 | 12 / 105 | 8 | 4 | 1 | `or__*` |
| `/or/tools` | All tools: search, type filters, calculators, pediatric sizing and the rest of the tool catalogue | B-06h, H-28c, G phase | done | 40 | 17 / 58 | 8 | 3 | 2 | `or-tools__*` |
| `/or/block-checklist` | Pre-block checklist (0 of 13 confirmed), nothing saved | H-34 | done | 48 | 10 / 72 | 8 | 4 | 2–3 (search or OR tools) | `or-block-checklist__*` |
| `/or/crisis/malignant-hyperthermia` | 2.0 crisis protocol: call for help, steps with dantrolene, cited | B-06h, G-35, Y-03g | done | 55 | 6 / 13 | 7 | 4 | 2 (budget met from 19 screens) | `or-crisis-malignant-hyperthermia__*` |
| `/log` | Log tab: Quick Log templates, filing card, Your cases, export, import, Tonight's board, rotations, detailed form, progress and requirements, history filters | B-18a, B-20b, B-29l, B-38, D-32a, W-09a, W-09b, Y-03c | done (Y-02a todo, P-04 in progress) | 76 | 8 / 57 | 7 | 4 | 1 | `log__*` |
| `/log/new-case` | Detailed log form (v1 Case Logger, month, techniques, credits) | v1 parity; D-05 | done | 52 | 15 / 26 | 5 | 4 | 1 (Today → Detailed log) | `log-new-case__*` |
| `/log/rotations` | Rotation schedule: thirteen four-week blocks from an academic start date, import a calendar | D-10, D-11 | done | 69 | 9 / 16 | 7 | 5 | 2 | `log-rotations__*` |
| `/file/:id` | File to ACGME for one case. Web/older binary: copy-fields list (Case ID, date, year, age, site, attending, body, ASA, anesthesia, category). iPhone: ACGME page in a background tab, match card, Submit in Gas, filed only after read-back | D-22, D-31a–i, L-20, L-22, W-10, W-11 | done in code; real-portal verification open (D-31 in progress) | 46 | 4 / 12 | 5 | 3 | 2 (Log → File ready cases), 1 from the Today filing card | `file-id__*` |
| `/weekly-review` | Weekly review: logged this week vs last, logged but not filed, filed this week, ready to file, File all ready, open the case log | B-14, D-31g, D-31i, W-15, W-24, Y-03g | done | 61 | 4 / 6 | 6 | 4 | 1 | `weekly-review__*` |
| `/library` | Library tab: search, type filters, section cards (pharmacology, labs and ABG, anticoagulation, cheat sheets), full A–Z list (663 pages) | B-31, B-44, M phase, H phase | done | 33 | 17 / 58 | 8 | 3 | 1 | `library__*` |
| `/library/setup-lap-chole` | A case setup (one of 455): summary, Add a note, Quick/In-depth, checklist, calculators and tools for the case, cited sections | M-06–M-11, M-08 | done (M-12 todo) | 36 | 6 / 37 | 7 | 3 | 2 + typing (Library → search → result) | `library-setup-lap-chole__*` |
| `/library/drug-1` | A drug card (propofol): dosing context, approximate doses by patient group, 9 collapsible sections, linked tools, favourite, sources | V phase, B-31, M-11 | done | 48 | 4 / 17 | 9 | 4 | 2 + typing | `library-drug-1__*` |
| `/library/block-interscalene` | A regional block page: area of anesthesia, probe position, ultrasound (Plain/Labeled, As imaged/Mirrored), linked LA tools, LAST link, credits | H-01–H-40 | done (H-39 owner frames) | 36 | 10 / 21 | 6 | 4 | 2 + typing | `library-block-interscalene__*` |
| `/tool/apfel` | A tool (Apfel PONV): yes/no factors, risk and prophylaxis level, Fifth PONV consensus citation | G phase, G-27a | done | 53 | 10 / 14 | 4 | 2 | 3 (OR → All tools → Apfel) | `tool-apfel__*` |
| `/my-checklists` | Favourite setup checklists, own lists, import from pasted text (de-identified) | M-13, M-14, W-16 | done | 81 | 2 / 5 | 7 | 3 | 1 | `my-checklists__*` |
| `/account` | Account: sign-in not available in this version; everything works without an account | C-02, C-03a, C-06 (C-08, C-22c, C-32 todo) | off (no sign-in, no sync) | 19 | 2 / 2 | 3 | 3 | 2 (Today → Preferences → Account) | `account__*` |
| `/catalogue` | Component catalogue (Y-10): type scale, colours, components in every state. Not linked from the app | B-15a, B-15b, Y-10 | developer screen | 50 | 2 / 30 | 13 | 3 | deep link only | `catalogue__*` |
| `/appstore/calculators` | v1.0.0 Clinical calculators (verbatim content, D-12) | B-06h, G-02, G-32 | done (v1 parity) | 33 | 13 / 13 | 8 | 6 | 2 (OR → Calculators) | `appstore-calculators__*` |
| `/appstore/pediatric` | v1.0.0 Pediatric sizing and doses | B-06h, V phase | done (v1 parity) | 36 | 6 / 6 | 10 | 4 | 2 (OR → Pediatric sizing) | `appstore-pediatric__*` |
| `/appstore/airway` | v1.0.0 Airway assessment (Mallampati, LEMON, STOP-BANG) | B-06h | done (v1 parity) | 59 | 12 / 16 | 10 | 6 | 2 (OR → Airway assessment) | `appstore-airway__*` |
| `/appstore/references` | v1.0.0 Drug reference (67 drugs, search, class filters) | B-06h, V phase | done (v1 parity) | 50 | 9 / 72 | 8 | 6 | 3 (OR → All tools → Drug reference) | `appstore-references__*` |
| `/appstore/crisis` | v1.0.0 Crisis protocols list with one-tap OR emergency call | B-06h | done (v1 parity) | 41 | 5 / 13 | 7 | 4 | 2 (OR → Crisis protocols (v1)) | `appstore-crisis__*` |
| `/appstore/crisis/malignant-hyperthermia` | v1.0.0 MH protocol with dantrolene calculator | B-06h, V-D52l | done (v1 parity) | 60 | 3 / 11 | 11 | 5 | 3 | `appstore-crisis-malignant-hyperthermia__*` |

Legacy v1.0.0 paths kept as redirects (not shot): `/about` → `/today/about`, `/new-case` → `/log/new-case`, `/preflight` → `/today/preflight`, `/pediatric-setup` → `/today/pediatric-setup`, `/airway-assessment` → `/today/airway-assessment`. `+not-found` and
`+native-intent` (maps old deep links through `content/routes.ts`) have no screen of their own.

## Largest text (AX5, emulated) on the five main screens

Text multiplied by 3.12 (iOS AX5 body 53 pt / default 17 pt; Gas sets no `maxFontSizeMultiplier`). The numbers are
what still fits above the fold at iPhone SE:

| Screen | Words above fold, default → AX5 | Controls above fold, default → AX5 | What the shot shows |
|---|---|---|---|
| `/today` | 65 → 10 | 11 → 5 | Header and "Your day, prepared." fill the screen; the first action is below the fold |
| `/plan` | 43 → 17 | 11 → 6 | "Plan" title, subtitle, then the Start a case card at the fold edge |
| `/case/:id` | 80 → 12 | 4 → 2 | "Lap chole" title wraps to two lines; the date and "Prepared" fill the rest |
| `/log` | 76 → 20 | 8 → 5 | "Resident case log" breaks mid-word ("Reside / nt case / log") |
| `/library` | 33 → 15 | 17 → 6 | Title and subtitle fill the screen; the search field is below the fold |

The tab bar labels did not scale in the emulation (they are images plus small text); on iOS they follow the system's
own tab-bar rules. Treat AX5 shots as a layout stress test, not as the phone.

## Features that are not routes

| Feature | What it does | Rows | State |
|---|---|---|---|
| Quick Log (two-tap logging) | Templates, Repeat last (tap or hold), Finish later, File now, Save as template | D-05, D-08a, W-09 | done |
| Case builder (Claude via Supabase Edge Function) | One request per input (paste, dictation, pre-chart, manual) → case, checklist, ACGME draft, questions; consent once; "Suggested" marker; on-device rules first | E-06*, E-23, E-25, E-33*, D-53 | built; deployed to `gas-dev`; prompt 2026-12-12d not re-measured (E-23a) |
| On-device de-identification | Safe Harbor identifiers removed before keep or send, shown to the resident | L-19*, D-07 | done; eval 252/252 |
| ACGME filing | Background ACGME tab, fill, match card, Submit in Gas, read-back, recovery of interrupted filings | D-22, D-31a–i, W-10, W-11 | built; device verification open |
| Weekly filing reminder | Local notification only when cases wait | W-15, D-49 | done |
| Siri and Shortcuts | Free-text "log a case" drafts → Yes on next open | B-29a–m, D-39 | built; device check open |
| Face ID app lock | Locks cases | B-14 | done |
| Regional atlas | Block pages, images with licence per image, slider, compare blocks, volume planner | H phase (43/53) | done except owner frames (H-39) |
| Case setup reference | 455 setups, curated case checklists, Quick/In-depth | M phase (74/77) | done (M-12 todo) |
| Calculators and tools | Every formula shown (D-14) | G phase (44/46) | done |
| Export, import, backups | CSV/JSON, case list import with de-identification | D phase | done |
| Accounts and sync | Supabase auth, sync, program copy | C phase (12/41) | off: no sign-in in this version |
| Program director side | Dashboard on de-identified copy | I phase (0/20) | not started |
| Guideline watch | Agent that drafts content changes, evidence colours | N phase (0/14) | not started |
| Shared attending knowledge base | Attending preferences shared across users | F phase (0/14) | not started |
| Welcome tour | Six illustrated scenes | Y-16, Y-16a | memo and scenes outside the app; Y-17 todo |
| In-app feedback button | Note to triage | J-FEEDBACK | todo |

