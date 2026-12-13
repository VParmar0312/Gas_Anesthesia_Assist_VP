# 01 · Diagnosis of Gas 2.0

**Row:** Z-03, Pass 1. **Written:** 13 Dec 2026 (run 133) from `ops/review-pack/` at 9e19313. **Method:** the four
journeys of `ops/design/CASE-WORKSPACE.md` §2 walked through the 151 screenshots, `FLOWS.md`, `INVENTORY.md` and
`METRICS.md`, as a CA-1 at 9 pm (preparing) and 7 am (gloved, in the room).
**Verified vs judged:** numbers (words, controls, taps, pixels) are the pack's measurements on the web export; I
opened 10 screenshots at full size and the contact sheet. Everything else is my judgment. Nothing was run on an
iPhone. Severity is Nielsen 0–4 (4 = fix before release).

## 1. Verdict in five lines

1. The **engine is strong and rare**: one case record, on-device de-identification (252/252), cited checklists for 455
   setups, a safe filing protocol, 1,067 tests. No competitor has this. Keep all of it.
2. The **surface does not show it**. Every screen is a vertical list of equal-weight buttons and sentences. The
   earlier audit found no severity 3–4 issue because it checked rules (contrast, targets, taps); the problem is
   composition, which no script measures.
3. The **brief's signature flow is 70% built and 40% designed**: paste → case exists, but the to-do is prose, tools
   are a link list, and logging from the case page silently leaves fields owed instead of asking.
4. The **fast log is at parity with Capnolog on taps** (2 taps repeat, 5 taps first case) but not on feedback: no
   live "will count" line, no "what this counted toward" toast, progress is buried.
5. The fix is **not a rewrite**. It is five structural changes (§6) applied through a small set of new components.

## 2. Root causes of the clutter (causes, not symptoms)

| # | Root cause | Evidence | What it produces |
|---|---|---|---|
| R1 | **Built by ledger row, composed by nobody.** Each row added a control to the nearest screen; no screen has one stated job or a control budget | Today: 26 controls; Log: 57; OR: 105; case page: 88 (`INVENTORY.md`) | Screens that are lists of features |
| R2 | **One button style for every importance.** Filled teal is used for primary, secondary and housekeeping actions | Log shows 3 filled buttons above the fold ("Bring 12 older cases in", "Same as last case…", "File ready cases"); the case page's two filled buttons are optional add-ons (airway plan, MS MAIDS) while the real primary ("Case done · log it") is far below | No visual answer to "what do I do here?" |
| R3 | **Explaining instead of designing.** Privacy, consent and how-it-works text sits on the working surface, every visit | `/paste-plan` 130 words and the text field at y≈730 of 932 on a Pro Max (below the fold on SE); `/case-plan` 143 words; filing card "You check each case on ACGME and tap Submit; Gas marks it filed once it is on your list" on Today | Walls of text before the first action |
| R4 | **State written as sentences.** Progress and what is owed are prose rows with a typed "○ To do ·" prefix | Case page: "○ To do · Checklist: 0 of 24 done. Next: Acute cholecystitis can be septic (fever, tachycardia, hypotension): resuscitate before induction; expect basal atelectasis from splinting." | The to-do summary duplicates the checklist under it and reads as a paragraph |
| R5 | **The same object lives in three tabs.** A case is a button on Today, a card on Plan, the whole OR tab, and a row in Log, each drawn differently | "Tomorrow · Lap chole · 0/24 checked" (Today, outline button) vs card with bar (Plan) vs page (OR) | No single recognisable "case" object; three places to look |
| R6 | **Four capture screens with four rule sets.** Paste, dictate, board and one-detail are separate routes with different review steps and different outcomes | `/paste-plan`, `/pre-chart`, `/board`, `/case/new`; Start-from-plan stalls with fields unchosen (Z-02a); one-detail loses a typed attending (Z-02b, Z-02c) | The resident must choose a tool before giving Gas anything |
| R7 | **No stage on the case page.** Preparation, in-room use and logging are one 88-control scroll in a fixed order | ACGME fields sit under 24 checklist items, 13 links, notes and plan | At 7 am and at 4 pm the page is the same; the action that matters now is never at the thumb |
| R8 | **Checklists mix "know" with "do".** Considerations are written as tick-box items | First lap-chole item is a 22-word clinical consideration, not an action | A checklist that cannot be finished at a glance; six coloured category chips to compensate |
| R9 | **Header tax.** Brand label + title + tagline subtitle on every tab root; Back + Crisis row + title + subtitle on every stack screen | First content starts at ≈150 px on tab roots; at AX5 no action is above the fold on Today, Plan, Library (`AUDIT.md` item 1) | A fifth of the first screen says nothing |
| R10 | **Two generations side by side.** v1 screens (D-12) keep their own layout and are labelled "(v1)" | Two crisis lists, two calculator sets, two airway screens; 10–11 text styles on v1 screens | The app feels like two apps; the label exposes history the user does not need |

## 3. Screen by screen

Words and controls are above the fold at iPhone SE unless stated ("scr" = whole screen). Budgets are IA §4.

| Screen | First thing seen | Noise | Missing | Numbers | Sev |
|---|---|---|---|---|---|
| **Today** | "Your day, prepared." then a filing card with a 21-word explanation | 7 stacked buttons of equal weight; two template shortcuts; tagline; Weekly review as a button | The next case as the hero (it is the last, an outline button); pace; one capture entry | 65 words, 11 controls (26 scr); log 2 taps ✓, case 1 tap ✓ | 3 |
| **First launch** | Two question cards inside Today | Fourth choice cut by the tab bar (Z-02e); questions before any value | A 10-second demonstration of paste → case | — | 2 |
| **Plan** | Dark hero "Start a case" with an illustration | Subtitle "Equipment, context and a shared plan."; three capture buttons under the hero; the whole procedure catalogue below (duplicates Library) | Cases grouped by day with what is owed | 43 words, 11 controls (60 scr), 10 text styles | 2 |
| **Start a case** (`/case/new`) | Date illustration, Cancel / Expand / Crisis | Expand control; "or start from" list; 7 templates | Paste and dictate in the same field; a preview of what Gas understood | 48 words, 9 controls | 2 |
| **Paste a plan** | 100-word consent card | Consent and data-flow prose above the field, every visit until allowed; "Read on this phone; nothing is sent" contradicts the card under it | The field first; inline, one-line privacy state | 130 words; field below the fold on SE | **3** |
| **Dictate** | 45-word instruction | Instruction to say headings; uses the keyboard's mic (two taps to start) | One large mic button; live transcript; no heading discipline required | 45 words | 2 |
| **Board** | Explanation paragraph | 71 words before the field | Photo of the board (planned I-08) | 71 words | 2 |
| **Case page** | Title, ISO date "2026-12-14 · Prepared" | Four "○ To do ·" sentences; two filled add-on buttons; six category chips; every section expanded | Stage (Prep / In room / Log); progress per section; tools on the item they serve; a sticky next action; the status "Prepared" at 0/24 is wrong | 80 words, 4 controls above fold, **88 scr**; start→logged 13 taps, 27 chars, ≈41 s | **3** |
| **Case page: ACGME fields** | (far below) | Per-field Save buttons | Auto-save; a question sheet for what is owed | Typed value lost without Save (Z-02b) | **4** (data loss) |
| **Case done · log it** | Logs at once | — | Any question: "logged; still owed: anesthesia type, age band" appears after the fact | 2 fields owed for "Lap chole" | **3** |
| **Plan form** (`/case-plan`) | Consent prose again | 143 words; 78 controls | Reason to exist as a separate route (it is the Capnolog plan sheet; belongs as a section of the case) | 5 taps deep | 2 |
| **OR** | Case title, then 7 crisis chips | The case page repeated under the chips | "Now" focus: timers, doses for this patient, the watch-for list | 68 words, 12 controls (**105 scr**); crisis 2 taps ✓ | 2 |
| **Crisis protocol** | "Call for help" step 1 | — | Fine. Large type, cited | 55 words, 13 controls scr | 0 |
| **Log** | "Resident case log" + subtitle, then "Log a case in two taps" | Migration notice (38 words) at the top; 3 filled buttons; 7 template chips | Progress against minimums above the fold; "To finish" as a queue; counted-toward feedback | 76 words, 8 controls (57 scr); title breaks mid-word at AX5 | 3 |
| **Quick Log sheet** | Template values | — | Live "✓ Will count as …" line; chips for ASA/age without opening a form | 2 taps repeat ✓; first case 5 taps + 18 chars | 2 |
| **File** (`/file/:id`) | "File to ACGME", copy-fields list on web | Not judged: the real screen is device-only | Device walk (D-31) | 46 words | — |
| **Weekly review** | "1 logged this week" with a bar chart | Reasonable | Category deficits; trend | 61 words, 6 controls scr | 1 |
| **Library** | Search, filter chips, tiles | 8 filter chips in two rows; tiles with 12-word descriptions | Recents and "for your next case" | 33 words, 17 controls | 1 |
| **Drug page** | Name, class badge, View toggle, dosing card | "View" label + toggle costs 70 px; three dose lines in three type sizes; the summary dose line is the smallest-priority but the same weight | A single dose table; weight-aware dose (the case's weight) | 48 words, 9 text styles | 2 |
| **Block page** | Title, summary, **two full-width buttons** (Save favorite, Add a note), View toggle | 190 px of housekeeping before the first image on SE | Image first; favourite and note as header icons; dose and volume chips | 36 words, 10 controls | 2 |
| **Setup page** | Summary, Add a note, toggle, tools card | Same housekeeping-first pattern | "Start a case from this setup" as the primary | 36 words | 2 |
| **Tool (Apfel)** | 40-word caveat card, then inputs | Caveat before inputs | Result visible while answering (sticky) | 53 words | 1 |
| **My checklists** | Three explanation blocks | 81 words on an empty screen | One empty state with one action | 81 words | 2 |
| **Account** | "Sign-in is not available in this version" | A dead-end screen in the product | Hide until C ships | 19 words | 2 |
| **Preferences** | Appearance chips | 43 controls in one scroll | Grouped list rows | 61 words | 1 |
| **v1 screens** | Their own header and density | "(v1)" labels; duplicate crisis and calculators | One entry per concept; v1 content inside the new shell (D-12 keeps content, not chrome) | 10–11 text styles | 2 |

## 4. The four journeys

| Journey | Works today | Where it breaks for a tired CA-1 | Sev |
|---|---|---|---|
| **Logger** | 2-tap repeat, 1-hold repeat, templates, filing queue | Nothing tells them what the case counted toward or where they stand; the Log tab opens on a migration notice; "To finish" is not a visible queue; first case needs 18 typed characters (site, attending) that a program picker would remove (W-12) | 2 |
| **Planner** | One typed detail builds a cited 24-item checklist in 4 taps | 13 taps and ≈41 s to logged, with 2 fields still owed and a typed value silently lost; the to-do is four sentences; tools are a link list at the bottom; no difference between tonight and tomorrow morning | **3** |
| **Power user** | Paste → identifier check → fields with their source words in 5 taps, ≈13 s | The consent wall precedes the field; "Start a case from this plan" appears to do nothing when fields are unchosen (Z-02a); board, paste and dictate are three screens; the model's additions are not visibly distinct from the library's | 3 |
| **Learner** | Search → page in 2–3 taps; Quick / In-depth; cited; block images with mirror and label toggles | Housekeeping buttons before content; Quick view still averages grade 10.7 with 5,009 blocks over two lines (Y-05a); nothing connects reading to the cases they did | 2 |

## 5. The whole

| Area | Judgment |
|---|---|
| **Navigation (five tabs)** | Keep the five tabs and the names (D-55/D-56 fix the middle tab). The fault is that tabs are feature buckets. Give each one tense: **Today = next**, **Plan = before**, **OR = now**, **Log = after**, **Library = learn** (03 §3). Remove the procedure catalogue from Plan (it is Library's), the case duplicate from under OR's chips (OR becomes the in-room view of the same case), and capture from four routes (one Capture sheet). |
| **Case workspace concept** | Right, and Gas's main advantage. The page needs stages, collapsible sections with progress, provenance on items, tools attached to items, and one sticky action that changes with the stage (05). |
| **Onboarding** | Asking "How will you use Gas?" before showing anything is a form, not a welcome. Replace with one synthetic paste that becomes a case in front of them, then the mode question as a single row (the Y-16 tour scenes can illustrate it). |
| **Empty states** | Explain three times (My checklists) or dead-end (Account). Rule: one line, one action, or do not show the screen. |
| **Error states** | Good and tested (B-20, Y-07b). Keep. |
| **Accessibility** | Automated checks are clean (0 axe, 0 contrast failures, 44-pt targets). Largest text fails structurally: titles and taglines consume the fold (R9). Colour carries category on checklists with six tones; each has a word, so it passes, but it is noise. |
| **Consistency** | Dates in three formats ("2026-12-14", "Mon, Dec 14", "Tomorrow"); the case drawn three ways; "Prepared" before anything is prepared; "Same as last case" (Log) vs "Repeat last" (Today). |
| **AI presence (D-51)** | The consent card names the vendor and model on an everyday screen ("Anthropic's Claude API"). The disclosure is required, but belongs in a sheet opened from one line ("Suggestions are off · Turn on"), not in the working surface. |

## 6. What V2 gets right and must keep

1. One case record from first detail to filed, with undo and build history (W-02).
2. On-device de-identification with a visible review, measured (252/252; D-07).
3. Rules first, model fills blanks only, every value carries the words it came from, enumerations from Gas's lists.
4. The filing protocol: resident's tap is the Submit, filed only after read-back, never auto-retry (D-13).
5. Case-specific cited checklists for 455 setups (D-44) and 663 library pages with Quick / In-depth.
6. Two-tap repeat logging and press-and-hold.
7. Crisis in 2 taps from 19 screens, measured by a script.
8. Formula-shown calculators with unit tests (D-14) and LA maximum with absolute caps.
9. The measurement habit: tap budgets, contrast, style inventory, readability and accuracy scripts. The redesign adds
   budgets to them; it does not replace them.
10. Honest states: loading, unreadable storage, refused write, offline.

## 7. The ten biggest problems

| # | Problem | Sev | Fix (where specified) |
|---|---|---|---|
| 1 | Typed attending or site on the case page is lost without its own Save (Z-02b) | 4 | Auto-save on blur and on any primary action; packet 001 |
| 2 | "Case done · log it" logs with fields owed and never asks | 3 | Follow-up question sheet before the log is written; 05 §6, packet 005 |
| 3 | The case page is one undifferentiated 88-control scroll with a prose to-do | 3 | Stages + collapsible sections with progress + sticky action; 04 §5, 05 §4, packet 004 |
| 4 | Consent and data-flow prose sits above the paste field | 3 | Field first; one-line privacy state; disclosure in a sheet; packet 003 |
| 5 | Four capture screens, each with its own rules and failure (Z-02a, Z-02c) | 3 | One Capture sheet: paste, dictate, board, one detail; 05 §2, packet 003 |
| 6 | No hierarchy of actions: several filled buttons per screen, the main one often lowest | 3 | One primary per screen, enforced by a test; 04 §4, packet 002 |
| 7 | Today does not lead with the next case; seven equal buttons | 3 | Case card hero + capture bar + filing strip; 04 §6.1, packet 006 |
| 8 | Logging gives no reward or orientation: no "will count", no counted-toward toast, progress buried | 3 | Live count line, toast, progress ring on Log and Today; 02 §1, packet 007 |
| 9 | Header tax and housekeeping-first content pages (brand label, taglines, full-width Favourite / Add a note) | 2 | Compact header, actions as header icons, content first; packets 002, 008 |
| 10 | Two generations of UI ("(v1)" labels, duplicate crisis lists and calculators) | 2 | v1 content rendered in the new shell; one entry per concept, v1 values untouched (D-12); packet 009 |

Findings 1–8 are inside approved scope (Phases W, E, D, Y, B). None needs an owner decision.
