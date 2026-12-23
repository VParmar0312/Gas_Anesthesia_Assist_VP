# One case, from the first detail to filed: the case workspace

**Row:** W-01. **Written:** 7 December 2026 (72nd run), from the owner's feedback and 32 Capnolog screens
(`App_Feature_Log.pdf`, 6 Dec 2026). **Feeds:** Phase W rows, B-17 (Today), B-18 (onboarding), D (filing), E (plan),
F (attendings), M (checklists). **Must hold:** D-07 (no PHI; de-identify on the device first), D-12, D-13 (the
resident taps Submit; filed only after read-back; the ACGME session stays on the device), D-16 (Claude), D-18.

## 1. What the owner asked for

Gas must serve two uses equally well:

1. **A tool for residents.** Start from any single detail — the case name, the attending, the plan they texted, a
   dictated read-through of the chart, a board line or a saved checklist — and get, from that one detail, a case
   checklist and to-do list, pre-filled calculators and sizing, the attending's preferences, a plan note, and an ACGME
   entry that is filed for them with little effort. Every later detail adds to the same case instead of starting over.
2. **A place to learn.** Case setups, regional, drugs, physiology and guidelines in depth, for those who want it.

Text must be easy to scan: big blocks of prose belong one tap deeper.

## 2. Who uses Gas, and what each sees first

| User | Wants | Default view |
|---|---|---|
| **Logger** | Log cases in seconds and stay on pace | Today: Log a case, Repeat last, To finish, this week, pace. Library opens in Quick view |
| **Planner** | Prepare tomorrow's cases: checklist, attending preferences, plan, room setup | Today: tomorrow's cases first, each a case card with its checklist progress; Plan tab is the start |
| **Power user** | Everything: plan → prep → log → file, attending profiles, calculators, learning | Both of the above; In-depth view one tap away everywhere |
| **Learner** (student, or a resident reading) | Read and understand | Library first, In-depth view by default; Log shows a personal log only (IA §6) |

Onboarding (B-18) asks once, "How will you use Gas?", and sets these defaults; Settings changes them later (W-13).
Nothing is hidden by a choice: it only changes what comes first.

## 3. The case: one record from first detail to filed

A **case** is a single on-device record (de-identified text only) that every feature reads and writes:

```
Case
  when, room/order, site, attending (a staff name, kept as ADR-002 §4 allows), procedure (→ setup ids), patient facts that are not
  identifiers (age band, weight, height, ASA, comorbidity chips), plan (structured fields + free text), checklist
  (merged, tickable), to-do, calculator inputs, ACGME draft (D-01 fields), status, history of what added what
Status: Planned → Prepared → Done → Ready to file → Filed (read back) [or Kept private]
```

Today these pieces exist separately: tonight's board (`PlannedCase`), Paste a plan (`planToCase`), dictated
pre-chart, setup checklists (M-07/M-08), My checklists (M-14), the Siri inbox, quick log and drafts (`AcgmeCase`),
batch filing (D-26). W-02 joins them under one case id; nothing already saved is lost (migration with backup first).

*Stored since S-347 (23 Dec 2026, ADR-007):* each case is one record on the phone with its page, log entry, deleted copy and
filing receipts. Before that they were four separate lists.

### Any input starts a case; any later input enriches it

| Input | On the device today (no model) | With Claude (after GAS2-20, E-10) |
|---|---|---|
| Case name ("lap chole") | Setup match → checklist, related tools (M-15 matcher) | Same, plus case-specific to-do and plan suggestions |
| Attending | Their saved preferences become checklist items (F-03; local first) | Preferences summarised from past plans (F-09a) |
| Pasted plan text | Rules parser (E-06): procedure, technique, airway, lines, ASA, age, weight → ACGME fields and checklist | Structured plan, to-do, plan note (E-12–E-14, E-28) |
| Dictated chart read-through | On-device speech, de-identified, sorted by spoken headings (E-06a1) | Plan fields and to-do from the sections (E-06a2) |
| Board line | Board parser + name rule (D-32) | Same |
| Saved or imported checklist | Merged into the case checklist (M-14) | Same |

**Rules for enriching:** each new input shows what it added ("+4 items from Dr. A's preferences", "ASA 3 from the
plan") and can be undone; nothing a resident typed or ticked is overwritten; an ACGME field is never guessed (E-27:
ask with options instead); every pasted or spoken text passes the de-identifier before it is kept (D-07).

### From done to filed

Marking a case done completes its ACGME draft from the case. Like Capnolog's "To finish", the case card says exactly
what is still owed ("hospital and attending"). Ready cases queue for filing. Filing uses the background ACGME tab
(D-13, D-22): the resident opens the queue and taps **File all ready** once; Gas fills each form, the resident's tap is
the Submit, and each case is marked filed only after read-back. A weekly local reminder (opt-in) says "5 cases ready
to file". See §6 for why fully unattended background filing is an owner question.

## 4. Capnolog: what to adopt, improve or avoid

| Capnolog (6 Dec 2026 screens) | Gas today | Gas target |
|---|---|---|
| Today: Log a case + Repeat last, press-and-hold quick log, "To finish" with what is owed, this-week chart | Quick log with templates, drafts "To confirm" | Same layout (W-09); To finish names the missing fields; one case card per planned case |
| New case: bottom sheet of chips (ASA circles, age, technique, airway "+6 more", categories), sticky footer "3 fields set · hospital and attending still blank", Save incomplete | Form with choices; confirm card | Chip sheet with the same sticky "what is still owed" footer (W-09) |
| Plan: sections (intro, attending preferences note, patient, PMH by system chips, prior anesthetics, induction/maintenance/emergence/pain/PONV drug chips, destination, notes), save drug sets and plan templates, dotphrases, "Say the whole plan" fills fields on device | Paste a plan, dictated pre-chart, board | Plan form inside the case (W-07) that the paste, dictation and board fill; drug sets and plan templates; checklist and calculators live on the same case |
| Notes with dictation linking attending and procedure; `.rsi` drops in a saved checklist | My checklists, import | Typing `.` in a case note offers saved checklists and phrases (W-07) |
| Progress by training year, minimums bars, notices ("1 logged here but not filed on ACGME"), starting totals from ACGME | Minimums with pace; reconciliation | Weekly review (W-15): ready to file, owed fields, pace, logged-not-filed |
| ACGME sign-in in an in-app browser, "Filing: On", "Read ACGME again" | Background ACGME tab design (D-13), batch filing on mock pages (D-26) | Same, plus File all ready and the weekly reminder (W-10, W-11) |
| Program search against the ACGME list; hospitals switched by location; attendings list | Free-text site and attendings | ACGME-listed program search and saved hospitals (W-12; location switching optional) |
| Face ID lock, iCloud backup prompt | B-14 (todo), backups via export | B-14; encrypted sync in phase C |

**Do better than Capnolog:** the case checklist, setup knowledge and calculators sit on the same case as the plan and
the log; one input fills all of them; and every clinical item is cited.

## 5. Text that is easy to scan (applies to every page)

1. **Tool view first** (M-11 extended to every content page): a short "key points" block, then the checklist or the
   calculator, then links. Prose is in In-depth.
2. **Bullets, not paragraphs:** at most two lines per bullet in Tool view; numbers with units as highlighted chips
   (M-10 highlighter).
3. **One colour per kind of section** with a word and icon (M-10), the same on every page.
4. **Cards and chips** like the Capnolog screens: one decision per card, chips for choices, a sticky footer for the
   next action.
5. **Measured:** a readability check counts words per block and flags any Tool-view block over 40 words (W-14).

## 6. Owner questions (also in OWNER-REVIEW)

- **Unattended weekly filing (GAS2-29).** The owner asked for Gas to file completed cases by itself about once a week.
  D-13 says the resident taps Submit in Gas. iOS also does not let an app run a web page in the background on a
  schedule; a background task gets seconds to minutes at the system's discretion and has no visible web view. Choices:
  (a) **File all ready** with one tap when a weekly reminder is opened (recommended: works on iOS, keeps D-13);
  (b) file automatically whenever the app is opened and cases are ready, with a summary afterwards (changes D-13);
  (c) keep one tap per case. If undecided: (a).
- **ACGME password (GAS2-30).** Recommended: the resident signs in inside the in-app ACGME page and iOS Password
  AutoFill offers their saved password; the ACGME session cookie stays on the device (D-13). Gas never stores or sees
  the password. Alternative: Gas stores it in the iOS Keychain to sign in again by itself (more automatic, more risk,
  and possibly against ACGME's terms). If undecided: AutoFill only.

## 7. Build order

On the device now (no backend): W-02 case record → W-03 start from any input → W-05 merged checklist → W-09 Today and
quick log → W-07 plan form → W-08 dictation into the case → W-15 weekly review → W-14 readability pass → W-13 modes.
Needs the live ACGME check (D-31) or owner answers: W-10, W-11. Needs Claude (GAS2-20, phase C proxy): the right-hand
column of §3, through E-10–E-14 and E-28.
