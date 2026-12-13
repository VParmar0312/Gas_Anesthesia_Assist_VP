# 02 · Market position and the Capnolog matrix

**Row:** Z-03, Pass 2. **Sources:** `ops/review-pack/COMPETITORS.md` (researched 12–13 Dec 2026; Capnolog's demo was
rendered and walked; other apps from App Store listing text only), `ops/PARITY.md`, `ops/design/CASE-WORKSPACE.md` §4
(the owner's 32 Capnolog screens, described). No competitor page was opened in this run and no gap needed a new
search. "Gas today" comes from `INVENTORY.md` and `FLOWS.md`. Capnolog's behaviour is described in our words; no asset
or text is copied, and the Gas targets below are original designs.

Phase codes: **2.0** = inside the 2.0 finish line (08); **2.x** = foundation release after 2.0; **3.0-n** = V3 phase n
(09).

## 1. Capnolog: parity and beyond

| # | Capnolog feature or flow | How Capnolog does it | Gas today | Gas target | How Gas is better, specifically | Phase |
|---|---|---|---|---|---|---|
| 1 | New case | One sheet of chips: ASA 1–6 + E, age band, multi-select type, airway, "+6 more"; 5 taps, no typing | Quick Log: template → check → Save (2 taps repeat; 5 taps + 18 chars first case) | **Log sheet** (04 §5.6): same chip density, but pre-filled from the case, the rotation and history, so the usual first case is 2 taps and 0 characters | Values arrive filled with their source ("from your note", "your usual on OB"); Capnolog starts blank or from a template | 2.0 |
| 2 | Live status line | "Incomplete — add ASA" → "✓ Will count" + category code | None; owed fields appear after saving | **Count line** pinned in the sheet footer: "Counts toward: Spinal · Patient ≥ 65" or "Needs: ASA" | Names every category *and* how far it moves the resident ("Spinal 31 → 32 of 40") | 2.0 |
| 3 | Post-log toast | Names the counts added, with Undo | "Saved G-xxxxx" with File now / Undo / Save as template | Toast: counts moved + **File now** | Adds the filing action and, when a case closes a deficit, says so once | 2.0 |
| 4 | Templates | 10 specialty templates filling ~5 fields | 7 templates + saved templates | Keep; add **learned templates**: after 3 similar cases Gas offers "Save as your usual?" | Templates the resident never had to build | 2.x |
| 5 | Repeat last | Button; press-and-hold quick log | Tap (2) or hold (1) | Keep | Already at parity; add Undo haptic and count toast | 2.0 |
| 6 | Rotation-aware defaults | "Apply your Regional usual" | Rotation schedule exists; defaults by rotation in Quick Log | Rotation chip on the Log sheet header; defaults applied silently, shown as provenance | Transparent: every default says where it came from and is one tap to change | 2.0 |
| 7 | "To finish" queue | Cases missing a required field; save incomplete | Drafts and "still owed" text; no queue surface | **To finish** as the first section of Log, each row showing its one missing chip inline; answer it in place | Finish without opening the case: tap the missing chip on the row | 2.0 |
| 8 | Progress vs minimums | Category bars with minimum and national average; nested tiers; deficits first; pace; predicted graduation; year heatmap | Minimums with pace and requirements in Log (below the fold); weekly review; no national averages (D-17 blocked) | **Progress** segment in Log: deficit-first bars, pace per category, "at this rate: done by <month>"; ring on Today | Each deficit links to **what to ask for**: the rotation and case types that fill it, and the setups to read first | 2.0 (bars), 2.x (links), national averages when GAS2-13 lands |
| 9 | Plan tomorrow from a pasted board | Paste → slot-only cases; attending preferences shown | Board paste → planned cards → case pages with checklists | Capture sheet reads a board, a note, a dictation or a photo into the same case list | Each board line becomes a *prepared* case (cited checklist, tools, sizing), not a slot | 2.0 (paste), 3.0-1 (photo) |
| 10 | Plan form | Sections with drug chips, plan templates, dotphrases, "Say the whole plan" | `/case-plan` form; paste; dictation by keyboard mic | Plan as a collapsible section of the case page filled by capture; one-tap mic; `.phrase` insert | The plan fills the checklist, tools and ACGME draft at once; Capnolog's plan is a note | 2.0 (section), 2.x (dotphrases) |
| 11 | Attending notes | Dictated notes per attending, on device, never exported | `content/attendingPrefs.ts`; proposals from plans (F-09a design) | **Attending card**: preferences become "Attending prefs" to-do items on any case that names them; updated by one-tap confirmation after a case | Preferences act (they become checklist items) instead of sitting in a note | 2.x (local), 3.0-3 (shared, Phase F) |
| 12 | Import | PDF, CSV, pasted text; every line accounted for | CSV and paste import with de-identification; PDF todo (D-34b) | Add PDF; same accounting view | De-identification is measured (252/252) and shown | 2.x |
| 13 | ACGME sign-in | In-app page, once; session in Keychain | Background tab, session persistence, Password AutoFill (D-50); device verification open | Same; verified on device (D-31, W-11) | Gas never stores the password (D-50) and says so | 2.0 |
| 14 | Match card | "All 12 match", "1 to set", "1 to check", "Show me" | Match card built on mock pages (17/17 e2e) | **Confirmation card with field diff** (04 §5.7): each ACGME field, Gas's value, the form's value, and the source of Gas's value | The diff shows *why* each value is what it is; one tap jumps to the field | 2.0 |
| 15 | Submit | Resident presses ACGME's own Submit | Resident's tap in Gas is the Submit (D-13, D-49) | Keep | One tap for the batch (File all ready) instead of one per case, with the same read-back safety | 2.0 |
| 16 | Batch filing | "Filing 1 of 3", "Skip case" | File all ready; weekly reminder only when cases wait | Keep; add a progress strip and per-case result | Receipts and recovery of interrupted filings are tested (filing-safety e2e) | 2.0 |
| 17 | Read-back and reconciliation | "Needs resolution", "New from ACGME", "Already in log"; "Read ACGME again" | Read-back marks filed; reconciliation view not connected (D-28a) | Connect D-28a; three-bucket result on the Log tab | Conflicts keep both values visible; never silent resolution | 2.x |
| 18 | Program search, hospitals by location | ACGME program list; hospital switches by location | Free-text site, remembered (W-12 todo) | Program picker once at onboarding; site chips from history | Removes the 18 typed characters from the first case | 2.0 |
| 19 | Face ID lock, backup prompt | Yes | Face ID lock built; backups by export; sync off (Phase C) | Encrypted backup then sync | End-to-end encrypted vault design (C-11) | 2.x |
| 20 | Program side (website) | Call, rotations, OR week, staffing, resident progress, onboarding, assistant review | Not started (Phase I, 0/20) | De-identified program dashboard (D-04) | Built on case *preparation* data too: readiness, case-mix gaps with suggested assignments | 3.0-4 |
| 21 | Specialties | Anesthesia and neurosurgery; others in build | Anesthesia only | Stay anesthesia-only | Depth is the position; breadth is Capnolog's | — |

**Reading the matrix.** Rows 2, 3, 7, 8, 14 and 18 are the real parity gaps and they are all presentation of data Gas
already holds; none needs a backend. They form build packets 005–007 (09).

**Where Capnolog cannot follow quickly** (the "beyond"):

1. **Preparation between plan and log** (row 9, 10): cited case checklists, pre-filled calculators, sizing, crisis and
   regional pages on the same case. Capnolog has no clinical content.
2. **One capture for everything**, with measured de-identification before anything is kept or sent.
3. **Questions instead of blanks**: missing ACGME fields asked as one multiple-choice sheet (05 §6).
4. **Learning attached to the logbook** (06): what you did this week becomes what you review.

## 2. Positioning against the whole market

The field splits into four shelves; nobody spans two well (`COMPETITORS.md` §c):

| Shelf | Leaders (rating / count) | Their weakness | Gas's answer |
|---|---|---|---|
| Case logs | Capnolog 4.2/5, Anesto 4.9/9, ACGME app 1.2/88 | No clinical preparation; ACGME's sign-in loop | Case page + filing without the loop |
| Reference | Master Anesthesia 4.9/2,024, Vargo 4.7/178 ($99.99), Anesthesia Central 4.6/104 | Paywalls, inconsistent formats, no link to your cases, no notes | Free (D-03), one page pattern, cited, attached to the case |
| Regional | NYSORA 4.9/1,172, BlockJocks 4.8/96, UW 4.9/37 | Paid tiers; UW's LA calculator ignores absolute caps (reviewer complaint) | Atlas inside the case with capped LA maximum (G-12) |
| Board prep / AI | TrueLearn 4.9/2,430, OpenEvidence 4.9/12,387, NYSORA Assistant 4.6/73 | Generic to anesthesia cases; assistants "agreeable but wrong" | Review generated from the resident's own logged cases, every statement cited from Gas's library |

**The sentence a resident repeats to a co-resident:**
> "Paste the note you already texted your attending. Gas hands you tomorrow's checklist and, when the case is done,
> files it to ACGME in two taps."

**Why a program director pays (later; D-03 keeps everything free now, D-24 intent):**
> "Every resident's case log is complete and current without chasing, and I can see who needs which cases before the
> schedule is made — on de-identified data my residents chose to share."

The resident product is the distribution; the program product is the revenue. Residents adopt for the 9 pm and 4 pm
moments; programs pay for completeness, readiness and assignment.

## 3. Gaps nobody fills, ranked

Ranked by (resident pain × Gas's existing advantage ÷ effort). All are judgments from the listing texts and the pack.

| Rank | Gap | Closest today | Why Gas can own it | Phase |
|---|---|---|---|---|
| 1 | **Note → prepared case → filed log**, one object | Capnolog (plan + log, no preparation) | The case record, setups and filing exist; the redesign makes it visible | 2.0 |
| 2 | **Follow-up questions instead of forms** for missing log fields | None | Rules know exactly which fields are owed; schema already has `questions` | 2.0 |
| 3 | **Learning tied to the resident's own cases** (review cards, keyword tags, Anki export) | TrueLearn (generic banks) | 663 cited pages + a logbook; no other app has both | 3.0-2 |
| 4 | **Attending-aware preparation** that acts on the checklist | Capnolog (notes) | Preference → to-do item pipeline; private first, shared later (F) | 2.x → 3.0-3 |
| 5 | **Regional atlas in the flow of a case** (block suggested by procedure, capped dose from the case's weight) | NYSORA (standalone) | H phase content + case weight + G-12 | 3.0-1 |
| 6 | **Case-mix guidance**: "you are short on X; these rotations and rooms give X" | Capnolog (deficit bars only) | Minimums, rotations and the board are already in Gas | 2.x |
| 7 | **Trustworthy, bounded AI**: fills blanks, quotes its source words, never invents a citation | OpenEvidence (general) | Validator and golden-set discipline exist (D-09) | 2.0 onward |
| 8 | **Ambient surfaces for the day**: Lock Screen next case, Live Activity in the room, Watch quick log | Anesto (Siri, widget) | Case record + App Intents work started (B-29) | 3.0-1 |
| 9 | **Call and handoff** tools (structured handoff built from the case, never stored with identifiers) | None in anesthesia | De-identified case record | 3.0-3 |
| 10 | **Program readiness view** (who is prepared for tomorrow, who is behind on filing) | Capnolog website (progress only) | Preparation data is unique to Gas | 3.0-4 |

## 4. What this changes in the plan

- Finish the six presentation gaps (rows 2, 3, 7, 8, 14, 18) inside 2.0; they are what a resident compares in the
  first minute.
- Do not chase Capnolog's program website before residents use Gas daily (D-58 order holds).
- Lead App Store copy and the tour with gap 1, not with the reference library.
- Unknowns: Capnolog's real-device filing speed and failure handling were not observed; Gas's own filing has not been
  run on a device (D-31). Until both are measured, "beats Capnolog at filing" is a target, not a fact.
