# Research: case-logging and progress UX for Gas (logging-progress-ux)

Written 24 Dec 2026. Read-only: no repository file was changed. App claims cite `file:line` as read on branch
`claude/ultracode-s6` at commit 9226b725. No screenshot of the Log or Progress screens exists in the repository (a
search for PNG files outside `node_modules` found none), so every statement about how a screen looks is read from
source, **not verified visually**.

## One-screen summary

1. Published comparisons agree in direction: self-kept logs undercount. In anesthesiology, 11,713 of 16,342
   anesthetics were logged at one centre and an intraoperative reminder did not help; lag grew (E1).
2. The reasons residents give are friction and timing, not unwillingness: cannot log during the case, unsure they did
   enough of it, stop once minimums are met, and the official app's sign-in is slow (E1, E5, E11, E12).
3. What moved the numbers in studies was a weekly look at one's own cases with possible misses named (E6) and a fixed
   weekly slot for admin (E7), not more reminders.
4. Fast loggers elsewhere share one pattern: a draft is made for you from what is already known, and you approve it
   (pilot logbooks, workout trackers, Gas's two competitors).
5. Gas already has most of the machinery (capture, wrap-up, repeat, pace, forecast, weekly review, two reminders,
   three exports). The gaps are in how it is shown and sequenced, and in four missing pieces: an entry timestamp,
   notification actions, a date range on exports, and the recap.
6. Progress should lead with "what to do next" and show pace as a marker on a bar, in neutral colour, with the cause
   named when the cause is the schedule. Streaks should not be used; timeliness is the honest equivalent.
7. Recap images must carry counts only and fold small counts; the weekly image should carry totals only.
8. Twenty-eight recommendations follow, each tied to a Gas surface, with source and confidence.

## A. Evidence on why logs lag and drift

According to PubMed (records retrieved through the PubMed connector; DOIs linked):

| # | Study | What it found | Link |
|---|---|---|---|
| E1 | Pregnall et al., J Med Syst 2021, anesthesiology, 53 residents, one centre | 16,342 anesthetics performed, 11,713 logged. An intraoperative reminder did not raise logging; rates fell for PGY3 and PGY4; lag between case and entry rose. Authors' reasons: residents often cannot log during a case, may feel they did not take part enough, and seniors log less once minimums are met | [DOI](https://doi.org/10.1007/s10916-021-01791-y) |
| E2 | Douglas et al., J Educ Perioper Med 2022, anesthesiology, 42 logs | Record-derived logs held a median 1,226.5 cases against 1,134.5 self-reported (P = .0014); spread narrowed | [DOI](https://doi.org/10.46374/volxxiv_issue4_mccabe) |
| E3 | Simpao et al., Anesth Analg 2011 (older) | More than 50% of residents under- or over-reported totals by at least 5%; parsing free-text procedure descriptions put cases in the right ACGME category 95% of the time | [DOI](https://doi.org/10.1213/ANE.0b013e3182042e56) |
| E4 | Collins et al., J Surg Educ 2020, three surgical programmes, 11,923 cases | 72% of operating-room-record cases reached the ACGME log; more cases done went with better accuracy (rho 0.769) | [DOI](https://doi.org/10.1016/j.jsurg.2020.08.045) |
| E5 | Cadish et al., J Surg Educ 2016, survey, 82 residents, seven specialties | Half logged monthly or less often; 51.4% had been 3 months or more behind; 64.2% found the system hard to navigate, 68.8% burdensome; 48.1% used a wrong rule for their role; departmental training and reminders went with better habits | [DOI](https://doi.org/10.1016/j.jsurg.2015.09.007) |
| E6 | Nygaard et al., J Surg Educ 2015, general surgery | 24.2% of 636 cases had discrepancies; "forgot to log" was the largest named cause (9.6%). Weekly graphs of each resident's cases with possible missed cases raised logging; juniors gained most | [DOI](https://doi.org/10.1016/j.jsurg.2015.04.022) |
| E7 | Kelly-Schuette et al., J Surg Educ 2020, 79 residents | A fixed weekly admin hour raised cases logged within 7 days from 28.7% to 37.2% and within 30 days from 52.7% to 69.9% | [DOI](https://doi.org/10.1016/j.jsurg.2020.02.007) |
| E8 | Anyanwu et al., J Grad Med Educ 2021, cardiology fellows | Logs generated from the clinical note recorded 24.2 procedures a week against 17.1 by hand, and cut self-reported admin time | [DOI](https://doi.org/10.4300/JGME-D-20-00642.1) |
| E9 | Tanaka et al., J Educ Perioper Med 2026, 8,879 anesthesiology residents, national | 99.78% met every minimum; the authors name self-reported logging as a known limit | [DOI](https://doi.org/10.46374/VolXXVIII_Issue3_Tanaka) |
| E10 | Perone et al., Am J Surg 2017 | Resident and faculty agreed on the resident's role in 63% of 87 cases | [DOI](https://doi.org/10.1016/j.amjsurg.2016.11.002) |

Other sources:

- **E11, resident forum thread (Student Doctor Network, anesthesiology, Oct to Nov 2018; older).** Posters describe
  logging only to the minimum, then having to go back through the record for about 150 cases before graduation;
  employers and locums agencies asking for a full log; a daily habit of logging while reviewing the next day's cases;
  a personal spreadsheet accepted for credentialing; and not knowing what to type in "case ID".
  https://forums.studentdoctor.net/threads/acgme-case-logs.1352013/
- **E12, App Store page of the official ACGME Case Logs app** (read 24 Dec 2026): 1.2 of 5 from 88 ratings. Review
  themes: slow sign-in with a code on every login, no saved passwords, many steps for a simple case, weak procedure
  search. https://apps.apple.com/us/app/acgme-case-logs/id1462667153
- **E13, ACGME-I quick guide for anesthesiology faculty (2017, international arm; older).** Four reports: Experience
  by Year, Case Entry Activity (latest entry activity, used to check compliance), Case Detail (suggested for the
  preceding 3 months at the quarterly evaluation), Minimums Report.
  https://inte.acgme-i.org/globalassets/acgme-international/specialties/anesthesiology/040.anesth.faculty_staff_quick_guide.pdf
- Not verified: the 2026 US Program Requirements text on how often a programme director must review logs (the PDF
  was fetched but could not be searched here). A forum poster says quarterly (E11); treat that as hearsay.

## B. How other loggers cut entry to seconds

| Product | Pattern | Source |
|---|---|---|
| ForeFlight Logbook (pilots) | A draft entry is made from a recorded track or a filed flight plan; it does not count toward currency until the pilot approves it; a currency summary shows days left | https://support.foreflight.com/hc/en-us/articles/213436477-What-are-draft-entries-in-ForeFlight-Logbook (read through search excerpts; the page returned 403 to a direct fetch) |
| LogTen (pilots) | Limit and currency groups show what remains; scheduled future flights are checked so a coming problem shows on a "Radar" tab before it happens | https://support.logten.com/en/articles/11680886-limit-groups-on-ios (12 May 2026) and https://apps.apple.com/us/app/logten-pilot-log/id837263884 |
| Hevy (workouts) | A "previous" column prefilled from the last session; one tap completes a repeated set | https://www.hevyapp.com/features/track-workouts/ (vendor claim, read through search excerpts; 403 to a direct fetch) |
| Todoist | Recognised words are highlighted while typing; tapping a highlight turns it back into plain text | https://www.todoist.com/help/articles/use-task-quick-add-in-todoist-va4Lhpzz |
| Fantastical | Shows what it understood before the entry is committed | https://daringfireball.net/linked/2025/06/03/event-creation-still-largely-feels-like-an-unsolved-ui-problem |
| Capnolog (anesthesia log; the reference in D-48) | "A routine case is two taps, and a partial case can wait"; paste the board tonight and each case logs with one tap tomorrow; a "Will count" line before save; Progress opens on what is furthest behind; a year grid where a tap shows that day's cases; share cards with numbers only; a "How current your log is" card (same day, next day, within a week, within a month, over a month); a one-page export for the semiannual review | https://capnolog.com/ , https://capnolog.com/anesthesia/ , https://capnolog.com/insights/ (read 24 Dec 2026; vendor claims) |
| Anesto (anesthesia log) | Voice or text entry; asks a follow-up question instead of guessing; Siri, widgets, Control Center and Action Button start a log; pace needed to graduate; comparison with ACGME's own totals; CSV and a residency log PDF | https://apps.apple.com/app/id6759203365 (vendor claims; 4.9 from 10 ratings) |

## C. Progress, motivation and celebration without pressure

- **Streak research.** Silverman and Barasch (J Consumer Research 2023): a log that highlights a broken streak lowers
  later engagement; the effect is weaker when the break is attributed to outside causes or can be repaired.
  https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions
- **Gentler Streak** (Apple "Behind the Design", 11 Jul 2024): compares the month with the user's own history, treats
  rest as part of the path, copy that meets people where they are. A founder on the prototype: "It guided but it
  didn't push." https://developer.apple.com/news/?id=3m0ht22s
- **Duolingo** (31 Jan 2022, its own unaudited figures): a streak freeze gives slack; a short animation after a streak
  extends raised 7-day activity by 1.7%; the post admits a broken streak can demotivate.
  https://blog.duolingo.com/how-duolingo-streak-builds-habit
- **Endowed progress** (Nunes and Drèze, J Consumer Research 2006; older; figures from secondary summaries): a card
  with 2 of 10 stamps prefilled was completed by 34% against 19% for an empty 8-stamp card.
  https://msbfile03.usc.edu/digitalmeasures/jnunes/intellcont/Endowed%20Progress%20Effect-1.pdf
- **Fresh start effect** (Dai, Milkman and Riis, Management Science 2014; older): goal pursuit rises after a new week,
  month, year or term. https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf
- **Apple Fitness Trends:** compares the last 90 days with the last 365 and, when an arrow is down, gives one concrete
  step to turn it. https://apple.co/36ggRsf (Apple, "Track your trends in the Fitness app"; read through search excerpts)
- **Apple HIG, Charting data:** a short headline that states the takeaway; keep the chart simple and let people open
  detail; a small chart as a preview of a larger one in the same style; every chart accessible.
  https://developer.apple.com/design/human-interface-guidelines/charting-data
- **Apple HIG, Activity rings:** do not copy or adapt Activity rings for other data; keep other ring-like elements
  visibly different. https://developer.apple.com/design/human-interface-guidelines/activity-rings
- **Bullet graph** (Stephen Few's specification, 2013; older; read through secondary summaries): one bar for the
  value, a marker for the comparison, bands in one hue. https://en.wikipedia.org/wiki/Bullet_graph
- **Burn-up chart:** cumulative work rising toward a scope line, with the trend extended as a forecast.
  https://confluence.atlassian.com/jirasoftwareserver0905/burnup-chart-1207175486.html
- **Apple HIG, Notifications:** concise; never several for the same thing; do not tell people to perform a task in the
  app, offer notification actions instead; no action that only opens the app; nothing sensitive; write a generic
  hidden-preview line. https://developer.apple.com/design/human-interface-guidelines/notifications
- **Expo Notifications, SDK 58 reference:** `setNotificationCategoryAsync(identifier, actions, options)`; an action has
  `identifier`, `buttonTitle`, optional `textInput` and `options` (`opensAppToForeground`, `isDestructive`,
  `isAuthenticationRequired`); a scheduled notification names its category in `categoryIdentifier`; an
  `InterruptionLevel` type lists passive, active, timeSensitive, critical (whether it is settable on scheduled content
  was **not verified**; the page was cut off). https://docs.expo.dev/versions/latest/sdk/notifications/
- **Privacy of shared aggregates.** CMS does not allow a cell of 1 to 10 to be reported
  (https://www.hhs.gov/guidance/document/cms-cell-suppression-policy). Strava's 2018 heat map exposed sensitive sites
  from "anonymised" totals (https://techcrunch.com/2018/01/28/strava-exposes-military-bases/). Strava's Year in Sport
  is private to the user, shared one scene at a time, with content toggles before sharing
  (https://support.strava.com/hc/en-us/articles/22067973274509-Your-Year-in-Sport).

## D. What Gas has today (read from source)

- **Log tab.** A Cases / Progress segmented control (`expo/app/(tabs)/log/index.tsx:51-59`); a "⋯" text button opening
  a card of seven items (`:61-96`); "Log a case" pinned above the tab bar (`:102-110`); then notices, Siri inbox,
  wrap-up, quick log, case list, older-log offer, backup nudge, shortcuts (`:111-120`).
- **Capture.** One field, "Note or board", placeholder "Try “lap chole”." (`expo/features/capture/CaptureSheet.tsx:764-768`);
  a "Read as" choice of Few words, Note or Board (`:838-851`); an identifier-check caption (`:829-833`); a "Looks right"
  confirm (`:671`). Whether the parsed fields are shown while typing was not established from the parts read.
- **Quick log.** Repeat last, also as N copies capped at 10 (`expo/features/log/tally.ts:10`); templates, hold to log a
  complete own template (`expo/features/log/Shortcuts.tsx:1-6`); the receipt is a toast with Undo and at most "File now"
  (`expo/features/log/receiptModel.ts:52-59`), then a text line of the counts moved (`expo/features/log/Receipt.tsx:73-74`).
- **Wrap-up.** A sheet of the last seven days' open cases with answer chips and one Log (`expo/features/log/WrapUp.tsx:1-15`).
- **Progress.** A 36 pt ring of minimums met (`expo/features/log/ProgressView.tsx:184`, `expo/features/today/TodayCharts.tsx:24`);
  a "Furthest behind" sentence (`ProgressView.tsx:208`); groups Behind, own target, Not known, On pace, and a folded
  Met (`:271-285`); each card is a bar plus one dot-joined line with up to seven parts: status, expected, forecast,
  need, this year, PR section (`expo/features/log/MinimumCard.tsx:120-141`); "Find cases" opens services, starters and
  setups (`:68`, `:85-117`); a year picture of one mark per day with Earlier and Later (`expo/features/log/YearInGas.tsx:57-106`).
- **The same ring means two things.** On Today it is the share of minimums on pace (`expo/app/(tabs)/today/index.tsx:354`);
  on Progress it is the share met (`ProgressView.tsx:184`).
- **Milestones.** One sentence appended to the save toast: a minimum met, or the 100th, 250th or 500th case
  (`expo/content/acgme/milestones.ts:12`, `:34-36`; `Receipt.tsx:60-63`).
- **Reminders.** A weekly local notification on Sunday 18:00 only when cases wait (`expo/content/acgme/filingReminder.ts:13`);
  an opt-in weekday end-of-shift reminder at a fixed hour from 4 pm to 9 pm (`expo/content/shiftReminder.ts:11`) whose
  body ends "Tap to log them." (`:50`). No notification category or action exists (a search for
  `setNotificationCategoryAsync`, `categoryIdentifier` and `interruptionLevel` in `expo/` returned nothing).
- **Weekly review.** Opened from Today (`expo/app/(tabs)/today/index.tsx:374-375`); this week against last, owed,
  ready to file, behind pace, next seven days (`expo/app/weekly-review.tsx:1-6`, `expo/content/weeklyReview.ts:29-58`).
- **Filing.** Submit, and Submit all (n), which stops at the first case that needs the resident
  (`expo/content/acgme/filingRun.ts:4-9`).
- **Export.** CSV, full JSON backup, a credentialing summary through the print sheet (`expo/features/ExportCases.tsx:55-107`);
  the summary takes no date range (`expo/content/acgme/exportCases.ts:119-129`).
- **Recap.** A design memo only (`ops/design/RECAP.md`); ledger row K-29 is "in progress" (`ops/LEDGER.md:2109`); no
  recap route exists under `expo/app/`.
- **No entry timestamp on a logged case.** `AcgmeCase` holds the date of service only
  (`expo/content/acgme/caseModel.ts:69-96`); the workspace page has `loggedAt` (`expo/content/caseWorkspace.ts:427`).

## E. Recommendations

Confidence: high = direct evidence in the same setting or a platform rule; medium = sound pattern carried over from
another field; low = plausible, untested.

### Capture sheet

**R1. Show what Gas read while the resident types.** Under the field, a row of plain chips for each field the reader
found (category, anesthesia, ASA, age band, day); a tap on a chip opens that one choice; a tap on its "x" returns the
words to plain text. Neutral chips for the on-device reader; purple and the word "Suggested" only for model output
(D-51, D-60). Why: E3 shows free-text parsing is accurate enough to trust with a visible check; Todoist and
Fantastical show the pattern. In Gas: `CaptureSheet.tsx:764-851`, reading from `readCapture`. Sources: Todoist help,
Daring Fireball (section B). Confidence: medium.

**R2. Say before saving whether the case will count.** One status line by the save button: "Will count" or "Counts
once you add ASA and age", with those owed fields as the only chips shown. Why: partial saves are the fast path
(Capnolog's "a partial case can wait"), but today the resident learns it does not count only after saving
(`Receipt.tsx:75-80`). In Gas: reuse `countsTowardProgress` and the wrap-up chips. Source: https://capnolog.com/anesthesia/ .
Confidence: medium.

**R3. Name the draft model: planned tonight, approved tomorrow.** Cases pasted from the board are shown the next
evening as "Drafts from your board · 4" with one "Log 4" and a per-case tap; a draft never counts until approved (as
now, D-88). Why: E1 (residents cannot log during the case), E11 (the habit that works is logging while reviewing
tomorrow's cases), ForeFlight drafts. In Gas: `LogTodayButton.tsx`, `WrapUp.tsx`; this is naming and placement, not
new logic. Source: ForeFlight support (section B). Confidence: high.

**R4. One line on whether to log a shared or relieved case, at the point of doubt.** Beside "Not my case", a short
rule taken from ACGME's own case-log instructions. Why: E1 and E10 show doubt about one's part is a cause of
under-logging; E13 says all credit roles count. In Gas: `expo/features/log/NotMine.tsx`, `expo/features/HowCasesCount.tsx`.
The wording needs a cited ACGME source before it ships (not read for this report). Sources: E1, E10 DOIs.
Confidence: medium.

### Quick log

**R5. A "Recents" row of the last three distinct cases, not only the last one.** Each chip logs after one confirm; the
values come only from the resident's own earlier entries, never from inference. Why: Hevy's "previous" column; an OB
or regional day alternates between two or three case types. In Gas: `Shortcuts.tsx`, `repeat.ts:8-13`. Source: Hevy
(section B). Confidence: medium.

**R6. "One more like this" on the receipt.** After a save, the toast area offers "+1 same" for a few seconds; each tap
adds one copy with its own Undo, up to the existing cap of 10. Why: builds a batch from what just happened (six
labour epidurals) without choosing a count first. In Gas: `Receipt.tsx`, `tally.ts:10`, `receiptModel.ts:35-50`.
Source: Hevy one-tap repeat sets. Confidence: medium.

**R7. Show the count move, not only say it.** Under the toast, the affected minimum's bar advances one step and the
numeral ticks "14 → 15 of 20"; React Native Animated, 200 to 300 ms, instant under Reduce Motion, no loop. Why: Apple
asks for a headline that states the takeaway; Duolingo's own data suggest a brief acknowledgment helps retention. In
Gas: `Receipt.tsx:73-74` (`movesLine`), the `Progress` component used at `MinimumCard.tsx:55`. Sources: HIG Charting
data; Duolingo blog. Confidence: medium.

### Log tab lists

**R8. Add an entry time to every newly logged case.** A `loggedAt` on `AcgmeCase`, written at save; older cases read
"not known". It is private and never sent to ACGME. Why: it is the precondition for R9, R21 and R27, and E7 and E13
show that time-to-entry is what programmes and studies measure. In Gas: `caseModel.ts:69-96`, `services/milestones.ts:29-34`
(`logNew`). Additive; needs a backup and import round-trip test. Sources: E7 DOI, E13. Confidence: high.

**R9. Replace any streak idea with "how current your log is".** One line on the Log tab and in the weekly review:
"Logged within a day: 9 of 11 this week", with buckets same day, next day, within a week, later. Never a consecutive-
day count. Why: a streak punishes vacation, ICU months and post-call days, and a highlighted break lowers engagement
(Silverman and Barasch); timeliness is what a reviewer trusts and what Capnolog already shows. In Gas: needs R8; place
in `weekly-review.tsx` and `ProgressView.tsx`. Sources: Silverman and Barasch; https://capnolog.com/insights/ .
Confidence: high.

**R10. Group Logged by day with a count, and widen the filters.** Sticky day headers ("Tue 22 Dec · 3"), and filter
chips for To finish, Not filed, category and attending beside today's tags and complications. Why: E12 names search
as a pain; Capnolog filters All, To finish, Complication, Has note. In Gas: `expo/features/CaseList.tsx:132`,
`expo/content/acgme/trash.ts:206-211` (filters are tags and "Any complication" only). Must stay inside Log's surface
budget (D-61): chips replace, not add. Source: https://capnolog.com/ . Confidence: medium.

### Progress and deficits

**R11. Lead Progress with "Next for you".** The first card names up to three deficits, each with its one lever and one
action: "Noncardiac thoracic · 3 short of pace · thoracic rotation starts 12 Jan" or "0.8 a month finishes it · Find
cases". Why: Apple Fitness gives one concrete step when a trend is down; LogTen checks the future schedule; E6 shows
naming the gap changes behaviour. In Gas: the parts exist separately (`ProgressView.tsx:208`, `plannedLine` and
`rotationLine` at `:152-153`, `needWords` at `MinimumCard.tsx:136`); compose them. Sources: https://apple.co/36ggRsf (Apple Fitness Trends);
LogTen support. Confidence: high.

**R12. Make each minimum a bullet row.** One row: title, a bar whose fill is the count, a tick at "expected by today",
the bar's end at the minimum, a lighter extension to the forecast; at the right, tabular "14 / 20" and one status
word. Everything else (this year, PR section, forecast sentence, own target) opens on a tap. Why: the card now carries
up to seven facts in one dot-joined sentence (`MinimumCard.tsx:120-141`); a marker on the bar shows pace without a
sentence. Apple: keep a chart simple and let people open detail. D-86 is about drug pages, so folding is allowed
here. Sources: HIG Charting data; bullet graph. Confidence: high.

**R13. One glyph, one meaning.** Today's ring is "on pace" and Progress's ring is "met" (`today/index.tsx:354`,
`ProgressView.tsx:184`). Replace the Progress ring with a strip of one cell per minimum (solid = met, part-filled = on
pace, outlined with a tick = short), which shows which ones, and keep the ring for pace only. Why: Apple asks for the
same style for the same data, and for ring-like elements that cannot be taken for Activity rings. Sources: HIG
Charting data; HIG Activity rings. Confidence: medium.

**R14. Pace words that name the cause.** Keep teal and slate, never red (already so, `TodayCharts.tsx:10`). Change
"Behind by 3" to "3 short of pace"; when a known rotation explains it, say that first ("Your cardiac rotation is in
March"); group title "To catch up" in place of "Behind". Why: attribution to an outside cause and a visible way to
repair it weaken the demotivating effect of a shown shortfall (Silverman and Barasch); Gentler Streak's tone. In Gas:
`MinimumCard.tsx:127`, `ProgressView.tsx:271`, `weekly-review.tsx` `BehindRow`; record in `ops/design/MICROCOPY.md`.
Sources: Silverman and Barasch; Apple on Gentler Streak. Confidence: medium (consumer research carried to trainees).

**R15. A burn-up per minimum on tap.** Cumulative count by month, a straight pace line to the last day of residency,
the forecast dashed, the minimum as a level line; one headline sentence above ("At this rate: 24 by June 2028").
Drawn with `react-native-svg`, one accessible sentence as the label. Why: the forecast exists only as words
(`MinimumCard.tsx:135`). Sources: Atlassian burn-up; HIG Charting data. Confidence: medium.

**R16. Turn the year picture into a week-by-weekday grid, and mark possible misses.** Three steps of one hue for 1, 2,
3 or more cases; a tap on a day lists that day's cases; a workday with no case and no rotation that explains it is an
outlined cell. Why: E6's gain came from showing possible missed cases; the present picture has marks too small to tap
and steps with Earlier and Later (`YearInGas.tsx:1-5`, `:95-98`); Gas already computes workdays without a case
(`ProgressView.tsx:130-134`). Sources: E6 DOI; https://capnolog.com/insights/ . Confidence: high.

**R17. Let a day or a block be "not an OR day".** Vacation, ICU, clinic, post-call and conference days marked once (or
read from rotations and the calendar) so they never show as gaps or lower any timeliness figure. Why: Gentler Streak
lets users set a status for illness or travel; Duolingo's freeze gives slack. In Gas: `rotationStore`,
`scheduleStore`, `content/workdays`. Sources: Apple on Gentler Streak; Duolingo blog. Confidence: medium.

**R18. Keep logging worthwhile after a minimum is met.** A met card reads "Met · 31 logged" and offers "Set your own
target", with one line on why: the full log is what a first job asks for. Why: E1 (seniors log less once minimums are
met), E11 (about 150 cases re-entered before graduation; employers ask), E9. In Gas: `MinimumCard.tsx:67-77`
(`TargetControl`), the folded Met group at `ProgressView.tsx:275-285`. A national-average reference line, as Capnolog
offers, needs a cited ACGME data source and an owner decision before it is added. Sources: E1 DOI; E11. Confidence: high.

**R19. Nobody starts at zero.** In first-run setup for a CA-2 or CA-3, ask for ACGME's own totals or the older log
before showing Progress, so the first view has filled bars. Why: endowed progress. In Gas: `StartingTotalsEntry`
(`ProgressView.tsx:238`), `OlderLog` banner (`log/index.tsx:118`). Source: Nunes and Drèze. Confidence: medium.

### Weekly review

**R20. Make the weekly review a five-minute close-out in three steps.** Finish (owed answers as chips), File (ready
cases), Look ahead (next week's cases and the one minimum they help); one primary button per step; a closing line
"Week closed · 12 logged · 12 filed · nothing waiting". Why: the two interventions with measured gains were a weekly
display of one's cases (E6) and a fixed weekly slot (E7); the fresh-start effect favours the start of a week. In Gas:
`weekly-review.tsx` already holds every section; this is sequence and a finish state. Sources: E6, E7 DOIs; Dai et
al. Confidence: high.

**R21. Compare the week with the resident's own usual, not with last week.** A faint line at the median of the last
four comparable weeks behind the day bars, and timeliness from R9. Why: last week may have been vacation or nights;
Gentler Streak compares with one's own history. In Gas: `weeklyReview.ts:33-35`. Source: Apple on Gentler Streak.
Confidence: medium.

### Filing a backlog

**R22. Triage before Submit all.** Before a run starts, split the ready cases into "Files untouched · n" and "Needs
you · m" (respelled words, a form left before, a missing review), and offer to clear the second group first. Why:
Submit all stops at the first case that needs the resident (`filingRun.ts:7-9`), so a 30-case backlog can stop at
case 2. E5: half of residents have been 3 months behind. D-13 and D-39 are unchanged. Sources: E5 DOI; E11.
Confidence: high.

**R23. A catch-up plan for a large backlog.** When more than about 10 cases wait or the oldest is over 30 days: sets
of 10, a time estimate taken from this phone's own measured filing times, "7 of 23 filed and read back", safe stop
and resume, and one ACGME sign-in used for the whole set. Why: E12 (sign-in is the slow step), E11 (backlogs are
cleared in one sitting). In Gas: `expo/app/file/[id].tsx`, `LogLists.tsx:233`. The estimate must be measured, never
invented. Sources: E12; E5. Confidence: medium.

**R24. End a run with a plain receipt.** "23 filed and read back. Your log is current to 24 Dec." and the date of the
next reminder; one success haptic; no confetti. Sources: HIG Notifications (foreground handling); Apple on Gentler
Streak. Confidence: medium.

### Notifications

**R25. Give reminders actions instead of instructions.** Register two categories. End of shift: "In 2 hours" and "Not
an OR day". Weekly filing: "Tomorrow evening". Remove "Tap to log them." from the body. No action logs or files
anything (no case is logged unseen; D-13). Why: Apple says not to tell people to do a task in the app and to offer
actions; an action that only opens the app is discouraged. In Gas: `shiftReminder.ts:47-51`, `FilingReminder.tsx:64-82`;
`expo-notifications` is already installed, so this needs no new module. Sources: HIG Notifications; Expo SDK 58
reference. Confidence: high.

**R26. Time the reminder to the day, and cap it.** With a connected calendar, schedule at the shift's end plus a
margin instead of a fixed hour; never during a case in the In room stage; at most one Gas notification a day; a
generic hidden-preview line ("Reminder"); counts only. Why: E1 found an intraoperative reminder did not help and lag
grew; Apple warns that repeats make people turn everything off. In Gas: `shiftReminder.ts:11` (fixed hours),
`scheduleStore`. Background refresh of the calendar is 3.0 work (D-62, D-63), so the time is set when Gas is open.
Sources: E1 DOI; HIG Notifications. Confidence: high.

### Milestones and recap

**R27. A calm milestone moment.** In place of a sentence inside the toast: a small card with a large tabular numeral
and one line ("Cardiac minimum met · 20"), one SF Symbol draw-on, one soft haptic, dismissed by a tap, shown once.
Add: all minimums met, halfway to a minimum, first case in a category, 1,000th case. Never in a notification (a first
names a rare category; `ops/design/RECAP.md:20`). Why: today it is easy to miss (`Receipt.tsx:60-63`) and limited to
100, 250 and 500 (`milestones.ts:12`). Sources: Duolingo blog; Apple on Gentler Streak. Confidence: medium.

**R28. Build the recap from the memo, with a stricter fold.** In the app: week, month and academic year, behind the
lock. Shared image: counts only, no date, site, attending or label; exact preview before the share sheet; one scene
per image with toggles. Change two things in the memo: the weekly image carries totals only, and a category appears
on a monthly or yearly image only at a threshold the owner sets (the memo folds 1 to 2; CMS suppresses 1 to 10). Add
a June academic-year recap as five or six scenes (total, busiest month rather than busiest day, categories, technique
mix, timeliness, minimums met). Why: small counts identify; Strava's heat map shows that totals leak. In Gas:
`ops/design/RECAP.md:14-30`; K-29 awaits the owner's approval of the memo. Sources: CMS policy; Strava support;
https://capnolog.com/insights/ . Confidence: high for the privacy rules, medium for uptake.

### Export

**R29. Exports shaped for the three moments a trainee is asked for a log.** (a) Semiannual or quarterly review: one
page with each minimum's count, minimum and pace, cases by year in programme, timeliness, and a date range that
defaults to the last 6 months. (b) Credentialing: counts by category and technique over a chosen range (one hospital's
criteria ask for a log of 300 paediatric cases in 24 months; read from a search excerpt, not opened). (c) CSV as now.
Each says "Personal log, not the official ACGME report". Why: E13 lists the reports programmes read; E11 says a
personal spreadsheet was accepted. In Gas: `ExportCases.tsx:55-107`; add a range to `credentialingHtml`
(`exportCases.ts:119-129`). Sources: E13;
https://www.upmc.com/-/media/upmc/healthcare-professionals/credentialing/documents/physicians/anesthesiology/anesthesiology-childrens-north-criteria.pdf .
Confidence: high.

### Outside the app (needs the widget module the owner has now allowed)

**R30. A counts-only widget and a "Log a case" control.** Lock Screen and Home Screen: "2 to log · 5 to file", no case
text; a Control Center and Action Button control that opens Capture. Why: Anesto lists these entry points; a glance
replaces a notification. In Gas: `ops/design/WIDGETS.md` §4 and §6 (data path, lock cover, D-07). Source:
https://apps.apple.com/app/id6759203365 . Confidence: medium.

## F. Pitfalls

1. **Reminders alone do not work.** E1 is the only anesthesiology trial and it was negative. Spend effort on drafts,
   wrap-up and the weekly close-out before adding any notification.
2. **Speed can cost truth.** Prefilled values raise false entries; E10 shows role is already disputed. Prefill only
   from the resident's own earlier entry or template, mark model output "Suggested", and keep "no case logged unseen".
3. **A streak would reward daily entries, not accurate ones,** and punishes ICU months and leave. Use timeliness.
4. **Pace is not competence.** Keep "not an official log" beside every summary, and never show a competency-like score.
5. **Small counts identify.** One paediatric heart transplant in a week at a small site points to a patient. Fold or
   drop on any shared image; keep firsts in the app only.
6. **Surface budgets (D-61).** R9, R10 and R11 must replace existing lines on Log and Today, not add to them.
7. **Two rings, two meanings** will confuse; settle R13 before adding any new chart.
8. **Lock Screen and notification text** are visible to others: counts only, no category names.
9. **Vendor numbers** (Capnolog, Anesto, Hevy, Duolingo) are claims, not measurements. Do not quote "20 seconds" or
   similar in Gas's own copy without measuring it in Gas.
10. **Research carried over from consumer apps** (streaks, endowed progress, fresh start) is medium confidence for
    residents; measure in Gas with on-device counters only (D-60 FR3).

## G. Not verified

- How the Log, Progress and weekly review screens look on a device (no screenshots; source only).
- Whether Capture already previews parsed fields while typing.
- The US ACGME Program Requirements wording on review frequency, and ACGME's own instructions on which role may log.
- ForeFlight and Hevy pages (403 to a direct fetch; read through search excerpts). The UPMC criteria PDF (search
  excerpt only). The full text of Silverman and Barasch, Nunes and Drèze, and Few (abstracts and summaries only).
- Whether `interruptionLevel` can be set on a locally scheduled notification in Expo SDK 58.
- Any Reddit thread: the search returned none.
