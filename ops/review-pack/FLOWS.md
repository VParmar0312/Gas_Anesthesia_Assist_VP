# Flows: the four users' journeys, timed

Measured 13 Dec 2026 (run 132) on the web export of `main` at 9b54c7a, Chromium at 393 × 852, CPU throttled 4×,
offline, synthetic text only. Two scripts, both re-runnable from the repository root after
`cd expo && npx expo export --platform web`:

- `node scripts/flow-audit.js expo/dist` (Y-04): the IA §4 tap budgets. Result: **24 budgeted flows, 24 within budget,
  0 page errors.**
- `node scripts/review-journeys.js expo/dist --report-only` (new in Z-02; without the flag a stopped journey exits 1, S-029): the Logger, Planner, Power user and Learner journeys of
  `ops/design/CASE-WORKSPACE.md` §2.

**How to read the numbers.** *Taps* counts every tap, including focusing a field; a paste counts as two (hold, Paste).
*App ms* is the app's own response time from the first tap to the end, script pauses removed. *Human s* is the
keystroke-level estimate (Card, Moran and Newell 1980: 1.2 s per tap + 1.35 s thinking per tap, 0.28 s per typed
character). On a phone a gloved resident is slower than this estimate; it is for comparing flows, not a stopwatch.
Nothing here touches ACGME: filing stops at the filing page, because the ACGME web view exists only on the iPhone
(D-13).

## Budgets (IA §4) — all within budget

| Task | Budget | Measured | App ms | Human s |
|---|---|---|---|---|
| Crisis (MH) from any of 19 screens (5 tabs, 10 stack screens, 4 v1 screens) | 2 taps | 2 taps on all 19 | 279–1073 | 5.1 |
| Log a routine case from the Today template shortcut | 2 taps, ≤ 10 s | 2 taps | 1065 | 5.1 |
| Repeat last from Today (tap, check, Save) | 2 taps | 2 taps | 1101 | 5.1 |
| Repeat last, press and hold | 2 taps | 1 hold | 945 | 2.6 |
| Next case's preparation page from Today | 1 tap | 1 tap | 119 | 2.6 |
| Pediatric sizing for 14 kg from Today | 2 taps + weight | 3 taps + 2 chars (the third tap focuses the weight field) | 1402 | 8.2 |
| File a drafted case on ACGME | 2 taps after "All N match" | not measurable off-device (D-13) | — | — |

## Logger: log in seconds and stay on pace

| Step | Screens in order | Taps | Chars | App ms | Human s |
|---|---|---|---|---|---|
| First case ever, from a template | Today → "Log a case" (Log tab, Quick Log) → "Labor epidural" → type Site and Attending once → "Save case" → Saved G-xxxxx, File now / Undo / Save as template | 5 | 18 | 1160 | 17.8 |
| Next routine case | Today → "Repeat last · Vaginal delivery · Epidural · 12 to <65 years · ASA 2" → "Save case" | 2 | 0 | 1218 | 5.1 |
| File what is ready | Log → "File ready cases on ACGME (1)" → `/file/G-xxxxx` (web: a copy-fields list; iPhone: ACGME page in the background tab) | 1 | 0 | 132 | 2.6 |

After the first save, Today grows a filing card ("File all ready (1)"), "Repeat last", and per-template shortcuts
("Log Labor epidural", "Log Cesarean, spinal"). A first-time Logger types site and attending once; Gas remembers them.

## Planner: one detail tonight → a prepared case → logged

| Step | Screens in order | Taps (cum.) | Chars | App ms (cum.) |
|---|---|---|---|---|
| Start | Today → "Start a case (plan, checklist, log)" (sheet `/case/new`) → type "Lap chole" → "When: Tomorrow" → "Start the case" → case page `/case/case-…` | 4 | 9 | 1040 |
| Prepare | Case page: "Before the case (4 to do)", checklist 0/24 from Jaffe 6e 7.7 and Barash 9e ch 44 → tick 3 items | 7 | 9 | 1808 |
| ACGME fields | "ASA: 2" → type Attending → **Save** → type Site → **Save** | 12 | 27 | 2524 |
| Done | "Case done · log it" → "logged; still owed: anesthesia type, patient age band" | 13 | 27 | 2904 |
| **Total** | | **13 taps** | **27** | **≈ 2.9 s app, ≈ 40.7 s human** |

**Findings from this walk (for Pass 1 and 2):**

1. **Typed attending or site is lost without its own Save tap.** On the case page each typed ACGME value has a
   separate Save button (`expo/features/CaseWorkspace.tsx`, `TypedField`); tapping "Case done · log it" with text in
   the field logs the case with that field still owed. Quick Log keeps typed values on Save case; the case page does
   not. Reproduced twice in this run (first without Save, then with it).
2. **"Lap chole" alone logs with two fields owed** (anesthesia type, age band). The case is in the log but cannot be
   filed until they are set; the to-do card listed only Site, Attending and ASA before the tap.
3. **Detail with an age and an attending** ("Lap chole tomorrow with Dr A, GA ETT, ASA 2, 45M") kept only "Lap chole
   … GA ETT, ASA 2" as the title: the de-identifier removed the age and the attending name, so Attending stays owed.
4. The case page opens with 88 controls in the DOM (24 checklist items, 13 drug and tool links, ASA chips twice,
   notes, plan, delete) and 80 words above the fold at iPhone SE (`INVENTORY.md`).

## Power user: paste or board → plan → prepared cases

| Journey | Screens in order | Taps | App ms | Human s |
|---|---|---|---|---|
| A. Paste a texted plan (153 characters, synthetic) | Plan → "Paste a plan" → paste → "Check for identifiers" ("Dr Attending, hidden as NAME. Tap to keep it.") → "Use this text" → plan read: anesthesia General + single-shot block "from GA, TAP block", ASA 2 "from ASA 2", procedure "from lap chole"; "Not in the plan; choose before adding": age band, site, attending, case day; "Start a case from this plan", "Add to tonight's board", "Open the setup" | 5 to the read plan | 1108 | 12.8 |
| A, continued | "Start a case from this plan" without choosing the missing fields | 6 | 1230 | — |
| B. Tonight's board, three lines | Plan → "Tonight's board" → paste → "Read the board" → per-line chips ("Looks clean · add 3") → planned cards with ASA, age band, technique chips, attending, site, checklist link → "Move to Plan" → first case page (checklist 0/24) | 6 | 1648 | 15.3 |

Observed in A: after "Start a case from this plan" with age band, site and attending still unchosen, the page stayed
on `/paste-plan` in this run (1.5 s wait). Whether it refuses until the fields are chosen or needs longer was not
determined; Pass 2 should check it. The plan was read by the **on-device rules** (offline run; no model call). The
same flow with the case builder (Claude via the Supabase proxy) adds a network round trip; it was not run here (D-53:
evaluations are capped and logged, and this session made no model calls).

Dictate a pre-chart (`/pre-chart`) uses the keyboard's own microphone on the web; on the iPhone it is the same field
with iOS dictation. It was not timed (dictation cannot be simulated honestly in Chromium).

## Learner: read and understand

| Journey | Screens in order | Taps | Chars | App ms | Human s |
|---|---|---|---|---|---|
| A. A drug in depth | Library → search "propofol" → "DRUG Propofol" (`/library/drug-1`, Quick view: dosing context, approximate doses, 9 collapsed sections) → "In-depth" | 3 | 8 | 1168 | 9.9 |
| B. A nerve block with images | Library → search "interscalene" → block page (area of anesthesia front and back, probe position, ultrasound with Plain/Labeled and As imaged/Mirrored, linked LA maximum and volume tools, LAST crisis link) | 2 | 12 | 847 | 8.5 |

## What was not measured, and why

| Not measured | Why |
|---|---|
| Filing on ACGME (match card → Submit → read-back) | Needs the iPhone web view and a real or test ACGME account (D-13, never from the cloud) |
| Siri draft → Yes, yes, yes | Needs iOS App Intents on a device (B-29, TestFlight list) |
| Case builder (model) path latency and quality on these exact inputs | No model calls this session; scores are in `CASE-FLOW-TODAY.md` from `ops/evals/accuracy.md` |
| Haptics, motion, keyboard behaviour, Dynamic Type at AX5 on iOS | Device only; the AX5 screenshots are a web emulation |
| A real resident's time | No testers yet (L-12) |
