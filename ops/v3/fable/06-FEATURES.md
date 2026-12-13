# 06 · Feature ideation, ranked

**Row:** Z-03, Pass 6. **Grounded in:** `ops/review-pack/TEXTBOOK-DIGEST.md` (K01–K67 and their Gas status), the
ledger's Phase K rows (K-01–K-30, quoted by id where an idea already has a row), `COMPETITORS.md`, and 01–05.
**All scores are my judgment**; no resident has been asked (0 testers, `FEEDBACK.md`). ICE = mean of Impact,
Confidence and Ease (1–10 each), in the mining table's convention.
**Columns.** *Model*: none / on-device speech / proxy (case-build class) / proxy+search. *Reg* (D-05): **R** =
reference with its basis shown, fine; **T** = touches a time-critical screen, must stay non-directive; **—** = not
clinical. *Privacy* (D-07): **L** = local only; **D** = de-identified text may be sent with consent; **S** = shared
data, needs Phase C/F controls. *Pay* (for the later list; nothing is paywalled now, D-03): R resident, P program,
N neither. *When*: 2.0, 2.x, 3.0-1…4 (09).

## 1. The catalogue (50 ideas)

| # | Idea | User · job | Experience (two sentences) | Data | Priv | Reg | Model | I/C/E | ICE | Pay | When |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F01 | **Ask-to-finish logging** | All · finish a log without a form | Gas asks only what the note did not say, as one-tap questions, then shows what the case counts toward. (05 §6) | Case draft | L | — | none | 10/9/8 | **9.0** | N | 2.0 |
| F02 | **Count line and counted-toward toast** | Logger · know it counted | Before saving, a line names the categories; after, a toast shows the number move. | `minimumsCountedBy` | L | — | none | 8/9/9 | **8.7** | N | 2.0 |
| F03 | **Patient-aware doses on the case** | CA-1 · stop doing mg/kg at 6 am | On a case with a weight, every drug page and item shows the dose arithmetic for this patient, with the formula and source. | Weight, age band | L | R | none | 9/8/7 | **8.0** | N | 2.x |
| F04 | **Case Echo** (learning from your cases) | Resident · retain what today taught | After logging, three short review cards drawn from Gas's cited pages for that case; a weekly "what you did" review. (K-22) | Log + library | L | R | none (rules pick pages); proxy optional | 9/7/7 | **7.7** | R | 3.0-2 |
| F05 | **Attending card** (private) | Planner · remember what Dr A wants | A card per attending whose preferences become to-do items on any case that names them; after a case, one tap or one sentence adds a new one. (K-24) | Local prefs | L (staff names per ADR-002 §4) | — | none; proxy proposes | 9/7/7 | **7.7** | R | 2.x |
| F06 | **Atlas in the case** | Resident doing blocks · get to the scan and back | The block for this surgery is one tap from the case, with the capped LA maximum for this weight; Back returns to the same place. (ROADMAP T2) | Case + H content | L | R | none | 8/8/7 | **7.7** | N | 3.0-1 |
| F07 | **Tomorrow brief** (notification + Lock Screen widget) | Planner · not forget to prepare | At a chosen evening time: "3 cases tomorrow, 1 not prepared"; a widget shows the next case and its progress. (K-01) | Case list (no patient facts on the Lock Screen: titles only, optional) | L | — | none | 8/7/6 | **7.0** | N | 3.0-1 |
| F08 | **Deficit guidance** | CA-2/3 · get the numbers | Each deficit says which rotations and case types fill it and flags tomorrow's board lines that would. | Minimums, rotations, board | L | — | none | 8/7/6 | **7.0** | R/P | 2.x |
| F09 | **Day wrap-up** | Logger · one pass at 5 pm | "3 cases today": one sheet, a card per case with its one question, then Log all and File all. (K-23) | Today's cases | L | — | none | 8/8/7 | **7.7** | N | 2.0 |
| F10 | **Review deck with Anki export** | Board prep · spaced repetition | Cards written from Gas's own cited pages (original wording), scheduled in Gas or exported as an Anki deck with sources on each card. (K-06, K46) | Library, review history | L | R | proxy to draft cards offline (dev side), human-checked | 8/6/5 | **6.3** | R | 3.0-2 |
| F11 | **"Text my attending"** | Planner · the nightly message | From the case, a draft of the plan message in the resident's usual format to copy into Messages; never sent by Gas. (K-21) | Case | L / D | — | none (template) or proxy | 7/7/8 | **7.3** | N | 2.x |
| F12 | **Share to Gas** | Planner · capture from where the note is | Select the note in Messages or Notes → Share → Gas builds the case. | Shared text | L→D | — | — | 8/6/5 | **6.3** | N | 3.0-1 |
| F13 | **Live Activity for the case in the room** | In-room · glance without unlocking | Elapsed time and the next unchecked item on the Lock Screen and Dynamic Island; a clock only, no dose prompts. (K-03) | Case | L | T | none | 7/6/5 | **6.0** | N | 3.0-1 |
| F14 | **Likely questions** | CA-1 · not be caught out | Five questions an attending commonly asks about this case, each answered from a cited Gas page behind a tap. (K-25) | Library | L | R | dev-side drafting, checked | 8/6/6 | **6.7** | R | 3.0-2 |
| F15 | **Handoff card** | Resident · PACU / ICU sign-out | A structured handoff outline filled from the case (procedure, anesthetic, lines, events the resident ticked), read aloud and discarded. (K-20, K26) | Case | L | R | none | 7/7/7 | **7.0** | N | 2.x |
| F16 | **Tally logging** ("× 3") | OB or endoscopy call · many identical cases | A stepper on Repeat last logs N separate cases, each with its own id, confirmed together. | Templates | L | — | none | 7/8/8 | **7.7** | N | 2.0 |
| F17 | Voice debrief | Logger · fix the log by talking | "What actually happened?" → a sentence corrects technique, airway, events before filing. (K-19) | Speech → de-id text | D | — | on-device speech + rules/proxy | 7/6/5 | 6.0 | N | 3.0-1 |
| F18 | Ask your log | CA-3 · answers for applications | "How many pediatric spinals this year?" answered from the local log with the matching cases listed. (K-27) | Log | L | — | none (query grammar) | 6/7/6 | 6.3 | R | 3.0-2 |
| F19 | Gas Wrapped | All · reward and sharing | A monthly one-page recap (counts, firsts, streaks) with no patient facts, shareable as an image. (K-29) | Log | L | — | none | 6/7/7 | 6.7 | N | 2.x |
| F20 | Graduation forecast | CA-2/3 · plan electives | "At this pace: all minimums by ‹month›; short on two", with a what-if for a rotation. | Log, rotations | L | — | none | 7/7/6 | 6.7 | R/P | 2.x |
| F21 | Learned templates and defaults | Logger · zero typing | After three similar cases Gas offers "Save as your usual?"; site and attending default by rotation and weekday. | History | L | — | none | 7/8/7 | 7.3 | N | 2.x |
| F22 | Program dashboard | PD, coordinator · completeness and pace | A web view on de-identified data: who is behind on logging, who is short on which category. (Phase I, D-04) | De-identified copy | S | — | none | 9/6/3 | 6.0 | **P** | 3.0-4 |
| F23 | Assignment helper | Chief / PD · fair, useful assignments | Tomorrow's board against residents' gaps → a proposed assignment with reasons, approved by a person. (I-08–I-11) | Board + gaps | S | — | proxy optional | 8/5/3 | 5.3 | **P** | 3.0-4 |
| F24 | CCC and milestone packet | PD · semi-annual review | Per-resident summary from logs and progress for the committee. (I-12) | De-identified copy | S | — | none | 7/5/4 | 5.3 | **P** | 3.0-4 |
| F25 | Shared attending knowledge base | Program · institutional memory | Preferences shared within a program, attendings can see and correct theirs. (Phase F) | Shared prefs | S | — | proxy for tone/PHI check | 8/5/3 | 5.3 | P | 3.0-3 |
| F26 | Co-resident plan and template sharing | Residents · reuse | Send a case template or checklist to a co-resident; no patient facts travel. (K-08) | Templates | S | — | none | 7/6/5 | 6.0 | N | 3.0-3 |
| F27 | Comorbidity cards from note chips | Planner · "what does HFpEF change?" | Conditions in the note become chips on the case; each opens a cited card (pre-op, intra-op, post-op). (J-K02) | Note + new content | L | R | none | 8/7/5 | 6.7 | N | 2.x → 3.0-2 |
| F28 | Risk bundle | Planner · all scores at once | One view with every applicable score pre-filled, missing inputs asked as chips. (K20 built; this is presentation) | Case | L | R | none | 6/8/7 | 7.0 | N | 2.x |
| F29 | Dictated pre-chart → structured sections | Planner with no note | Talk while reading the chart; Gas sorts it into history, meds, airway, plan and builds the case. (E-06a2, W-08a) | Speech → de-id | D | — | on-device speech + proxy | 8/6/5 | 6.3 | N | 2.0 (rules), 3.0-1 (model) |
| F30 | Board photo | Planner · no typing the board | Photograph the OR board; text is read on the phone, identifiers removed, cases listed. (K-28) | Image → text (image discarded) | L | — | on-device OCR | 7/6/4 | 5.7 | N | 3.0-1 |
| F31 | Block log and personal stats | Regional rotation · track blocks | Each block logged with type and side from the case; counts by block against ACGME regional numbers. | Log | L | — | none | 6/7/6 | 6.3 | R | 3.0-1 |
| F32 | Scan trainer | Learner · sonoanatomy | Hide labels on a licensed image and tap the structure; answers from the atlas labels. | H images (licence allows? check per image, D-10/D-40) | L | R | none | 6/5/5 | 5.3 | R | 3.0-2 |
| F33 | Search that answers | All · "sux 80 kg" | Search understands drug + weight and opens the tool pre-filled; a crisis name is always first. | Index | L | R/T | none | 7/7/6 | 6.7 | N | 2.x |
| F34 | OR-dim mode | In-room · dark rooms | A low-luminance scheme for the OR tab. (04 §2.3) | — | L | — | none | 6/6/8 | 6.7 | N | 2.x |
| F35 | Apple Watch | In-room · wrist | Repeat-last log, case timer, crisis shortcut to the phone. (K-12) | Templates | L | T | none | 6/5/3 | 4.7 | N | later |
| F36 | Siri and App Intents | All · hands busy | "Log a case", "What's my next case", "Open malignant hyperthermia in Gas". (B-29) | Case list | L | T | on-device | 7/6/4 | 5.7 | N | 3.0-1 |
| F37 | Voice in the room | In-room · gloved | "Tick antibiotics", "note: …" by voice on the case page. (K-26) | Speech | L | T | on-device | 6/5/4 | 5.0 | N | later |
| F38 | Call mode | On call · speed | An OR-tab layout for call: emergency procedure cards (K-17), tally logging, the call room's saved set-ups. | Content | L | T | none | 7/6/5 | 6.0 | N | 3.0-3 |
| F39 | CA-1 orientation path | New CA-1 · first month | A 30-day path of short cited reads and checklists tied to first cases. (K-05) | Library | L | R | none | 7/6/5 | 6.0 | P | 3.0-2 |
| F40 | Exam countdown plan (BASIC / ITE / ADVANCED) | Board prep | A date and a daily set from the review deck. **Deferred by D-58 (personalised curricula)**; listed for the later list only | Review history | L | R | none | 7/5/4 | 5.3 | R | deferred |
| F41 | Keyword coverage | Board prep · see gaps | Cases and pages tagged to the ABA content outline; "topics you have met in cases". Needs the outline as a source (owner to supply) | Tags | L | R | dev-side tagging | 6/5/4 | 5.0 | R | 3.0-2 |
| F42 | Guideline watch and "what changed" | All · trust | Content changes with the guideline cited and an in-app change note. (Phase N, D-23) | Content | — | R | dev-side agent | 7/6/3 | 5.3 | P | 3.0-3 |
| F43 | Fellowship minimums and attending mode | Fellows, attendings · credentialing | Fellowship tables; a personal log export for privileges. (K-10, K-04) | Log | L | — | none | 6/6/5 | 5.7 | **R** | later |
| F44 | Private reflection and M&M journal | Resident · portfolio | Tag a case, write two lines; never exported to ACGME. (K48 built: private tags; this adds prompts and a portfolio view) | Private notes (de-identified) | L | — | none | 5/6/7 | 6.0 | R | 2.x |
| F45 | Procedure skill counts | Resident · beyond ACGME | Personal tallies (lines, intubation devices) from the fields already logged. | Log | L | — | none | 5/7/7 | 6.3 | R | 2.x |
| F46 | Welcome demo | New user · first minute | A synthetic note becomes a case in front of them. (03 §6, Y-16) | Synthetic | L | — | none | 7/7/7 | 7.0 | N | 2.0 |
| F47 | Feedback button | Tester · tell the owner | Shake or tap → a note to the feedback inbox with the screen name. (J-FEEDBACK) | Text | D | — | none | 6/8/8 | 7.3 | N | 2.0 |
| F48 | Depth by training year | All · right amount | Full / Focused / Minimal to-do. (05 §4.4) | Profile | L | — | none | 8/7/7 | 7.3 | N | 2.0 |
| F49 | Encrypted backup and sync | All · do not lose the log | iCloud-style backup prompt, then account sync. (Phase C) | Log | S (E2EE, C-11) | — | none | 9/6/3 | 6.0 | N | 2.x |
| F50 | Remaining knowledge cards and pathways | Learner | OB, cardiac, thoracic, neuro pathways, trauma, endocrine, one-lung ventilation helper (J-K08, K37, K38, K09, K42, K43, K11) on the three-tier page pattern | New cited content | L | R | none | 7/7/4 | 6.0 | N | 3.0-2 |

**Paid-worthy list for later (D-03 keeps all free now; feeds OWNER-REVIEW §E and K-15):**
resident — F04+F10+F14 as a "Boards" pack, F43 attending credentialing log, F18/F20 analytics; program — F22, F23,
F24, F25, F42 as the console. Everything in the daily loop (capture, case, log, file) stays free permanently: it is
the distribution.

## 2. The top 15, as mini-specs

Order = build priority, combining ICE with dependencies. Each: user, job, experience, data, rules, done when.

### 1 · F01 Ask-to-finish logging (2.0) — ICE 9.0
- **User / job:** every resident; finish the ACGME entry in taps, not fields.
- **Experience:** "Case done · log it" → 0–3 one-tap questions (likely answer first) → confirmation card with the
  count line → Log and file now.
- **Data:** `GasCase.draft`, profile, history. **Model:** none required; a model value may be the "Suggested" option.
- **Rules:** never guess a required field (E-27); wording and options are ACGME's; D-13 unchanged.
- **Done when:** prepared case → logged in 2 taps + 1 per question with 0 fields owed (05 §3); invariants of
  `logQuestions` pass; packets 005, 007.

### 2 · F02 Count line and toast (2.0) — ICE 8.7
- **Experience:** the Log sheet footer reads "✓ Counts toward: ‹…›" or "Needs: ASA"; after saving, a toast shows the
  category number move, with File now and Undo.
- **Data:** `minimumsCountedBy`, the resident's totals. **Rules:** counts shown are Gas's own log, labelled as such
  until read back from ACGME; CSE counting shows "to confirm" (D-02a).
- **Done when:** every log path shows the line before save and the toast after; test on 10 synthetic cases.

### 3 · F09 Day wrap-up (2.0) — ICE 7.7
- **Experience:** from Today's filing strip or the evening reminder: one sheet, one card per case done today, each
  with its single open question; "Log all (3)" then "File all ready".
- **Data:** today's cases. **Rules:** D-49 (one tap files the batch, the tap is the Submit); a case with an open
  question is skipped, not guessed.
- **Done when:** 3 synthetic cases with 1 question each → all logged in ≤ 5 taps.

### 4 · F16 Tally logging (2.0) — ICE 7.7
- **Experience:** Repeat last shows a stepper "× 1"; set 3 → three cases with separate ids and today's date, one
  confirmation.
- **Rules:** each is a full ACGME entry; an age band or ASA that varies is asked per case on the confirm card
  ("same for all?" default yes, editable); cap 10 per action; Undo removes the batch.
- **Done when:** × 3 creates 3 valid cases in 3 taps; identity test shows 3 distinct ids.

### 5 · F48 Depth by training year (2.0) — ICE 7.3
- **Experience:** CA-1 sees the full to-do; CA-2 sees what is specific to this case; CA-3 sees their note, the
  attending and what to watch. One switch on the case.
- **Done when:** the same case renders 24 / ≈ 12 / ≈ 6 visible items at the three depths (lap chole fixture), nothing
  deleted from the record.

### 6 · F05 Attending card (2.x) — ICE 7.7
- **Experience:** naming an attending on a case adds "Dr ‹A› prefers" with their items. After logging: "Anything to
  remember about Dr ‹A›?" → one line, typed or spoken → saved to the card.
- **Data:** local preferences keyed by a staff name the resident chose to keep (ADR-002 §4). **Privacy:** local only;
  professional-tone rule and identifier check on every entry; never shared before Phase F's controls.
- **Model:** optional proposal from the plan (F-09a), confirmed by the resident.
- **Done when:** a preference added on case 1 appears as a to-do on case 2 with the same attending.

### 7 · F03 Patient-aware doses (2.x) — ICE 8.0
- **Experience:** on a case with a weight, a drug's dose chip shows "for 70 kg: ‹value›" beside the per-kg dose;
  tapping shows the formula, the weight basis (ideal, adjusted, actual: existing G-03 helper) and the source.
- **Rules (D-05, D-14):** reference arithmetic on Gas's tested functions; both the per-kg figure and the product are
  shown; no rounding advice; nothing on crisis pages changes from directive to more directive; v1 values untouched
  (D-12). Pediatric outputs follow the existing gating decisions.
- **Done when:** unit tests cover each formula; every computed value has a visible basis; a clinician reviews the
  weight-basis mapping per drug class before release (owner item).

### 8 · F11 "Text my attending" (2.x) — ICE 7.3
- **Experience:** on the case: "Draft message" → a compact plan in the resident's saved format → Copy. Gas does not
  send it.
- **Data:** case fields only; the draft never contains what the de-identifier removed. **Model:** template first.
- **Done when:** the draft for a golden-set case contains every stated field and no removed span.

### 9 · F15 Handoff card (2.x) — ICE 7.0
- **Experience:** "Hand off" on the In-room stage → a one-screen outline in a fixed order filled from the case; read
  it aloud; closing discards it.
- **Rules:** content outline from Gas's existing PACU card (J-K26, cited there); nothing stored; no identifiers.
- **Done when:** card renders from a case in 1 tap; nothing is written to storage (test).

### 10 · F08 Deficit guidance (2.x) — ICE 7.0
- **Experience:** Progress lists deficits first; each opens "How to get these": rotations from the resident's
  schedule and case types that count, and marks tomorrow's board lines that would count.
- **Data:** rules.v1 minimums, rotations, board. **Rules:** counting rules are ACGME's, cited (K64 explainer).
- **Done when:** a synthetic log short on two categories shows both with at least one matching setup each.

### 11 · F06 Atlas in the case (3.0-1) — ICE 7.7
- **Experience:** the Blocks section links the block for this surgery; the block page opens image-first with the LA
  maximum pre-filled from the case weight; "Add block to case" writes the technique to the draft.
- **Rules:** suggestion is "blocks used for this surgery" from M-05 content, a know-item, never an instruction;
  image licences per D-10/D-40; the study in `ROADMAP.md` §2 runs first.
- **Done when:** case → scan in 2 taps and back to the same scroll position (ROADMAP T2 outcome).

### 12 · F07 Tomorrow brief (3.0-1) — ICE 7.0
- **Experience:** an evening notification only when cases exist; a Home/Lock Screen widget with the next case title
  and progress rail.
- **Privacy:** titles are procedure names without patient facts; a setting hides titles on the Lock Screen.
- **Needs:** a widget extension (native; proposal, P-06 evaluation first).
- **Done when:** the widget updates within 15 minutes of a case change on a device.

### 13 · F04 Case Echo (3.0-2) — ICE 7.7
- **Experience:** after logging: "3 things from today's lap chole" as swipeable cards, each a tier-1 line from a
  cited Gas page with "Read more"; Sunday: a five-minute review of the week's cases.
- **Data:** logged setups → their pages' key points (M-12 work feeds this). **Model:** none at run time.
- **Rules:** every card cites its page; original wording only; no card without a source.
- **Done when:** every one of the 34 curated setups yields ≥ 3 cards from existing key points.

### 14 · F10 Review deck with Anki export (3.0-2) — ICE 6.3
- **Experience:** cards from the pages the resident has met in cases; review in Gas (simple scheduler) or "Export to
  Anki" (a deck file with the source on each card's back).
- **Production:** cards drafted on the development side from Gas's own cited pages, each checked against its source
  before it ships (D-09 spirit: measured, never invented). Original wording; no textbook text (studio rule).
- **Done when:** 300 checked cards across the 34 curated setups and the 67 drugs; export opens in Anki on a Mac.

### 15 · F14 Likely questions (3.0-2) — ICE 6.7
- **Experience:** a collapsed section on the case, "Questions you may be asked (5)"; each expands to a two-line
  answer and a link to the page.
- **Rules:** questions and answers come only from Gas's cited pages; a question with no page behind it is not shown.
- **Done when:** the 34 curated setups each have ≥ 3 sourced questions.

## 3. What I would not build (and why)

| Idea | Why not |
|---|---|
| A general chat assistant | Distrusted when agreeable (02 §2); hard to hold to D-05 and D-09; Gas's edge is structure |
| Drug or redose alarms | Directive on a time-critical path (D-05); a clock is acceptable, a dose prompt is not |
| Auto-filing without a tap | Against D-13 |
| Simulations, personalised curricula | Deferred by D-58 |
| Social feed or leaderboards | Privacy and tone risk; Wrapped covers the wish to share |
| Android, iPad, other specialties now | Prove the resident loop first |
