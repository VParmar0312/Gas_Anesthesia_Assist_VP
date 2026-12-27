# C2.3: every notice and its tone (T-C2.3)

Read from the source on 26 Dec 2026 by parsing every `<Notice>` tag under `expo/app`, `expo/components` and `expo/features`
in the unit's tree. Paths are under `expo/`. The guard is "every notice is listed by kind" in
`expo/tests/colour-meaning.test.ts`: a new notice, or one that changes kind, fails there. The amber ones drawn on the
clinical routes are counted on a web export by `scripts/notice-count.js`.

## The three tones

| Tone | When | Fill | Mark |
|---|---|---|---|
| note | scope or context; what a tap did | `raised` | `info`, muted ink |
| caution (`caution`) | something to check before relying on the page, or before a tap that cannot be undone | amber | `caution`, amber ink |
| danger (`error`) | something failed; it is an alert to VoiceOver | rose | `error` (an octagon), rose ink |

No tone has a leading bar. The mark carries the meaning where the fill cannot: in OR-dim the three fills are one colour.
On the crisis routes (`/or/crisis`, `/or/crisis/{id}`, `/appstore/crisis/{id}`) a notice keeps the look it had, its 3 pt bar
included and with no mark on a note or an error, until C9 (`CrisisLook` in `components/ui/Card.tsx`).

## Totals

(27 Dec 2026, S-872: rows 141 to 144 were added and rows 21, 32, 33, 57, 78, 105, 111 and 138 changed after these totals were counted: 4 more errors, 3 notices that can now be cautions. Line numbers of other rows in those files moved by a few lines.)

| | caution | caution or note, by the caller's test | note | danger | all |
|---|---|---|---|---|---|
| before | 54 | 13 | 24 | 48 | 139 |
| after | 52 | 13 | 27 | 48 | 140 |
| of these, frozen by the plan (before and after) | 31 | 3 | 2 | 25 | 61 |

Two notices changed tone, both on Log, both from caution to note, both word for word as they were:

1. `features/LogNotices.tsx`: "These notes are from your own dates; ACGME is the system of record."
2. `features/log/ProgressView.tsx`: "US ACGME minimum experiences, effective July 2026. ..." (inside the fold "What these
   counts are, and are not", as before).

The one notice more is a sample on `/catalogue`. T-C2.4 had left the count at 139 with the same kinds.

Where the class was not clear the notice stays amber: `features/Labs.tsx` (ranges are examples), the not-counted line in
`features/log/ProgressView.tsx`, the export warning in `app/(tabs)/today/about.tsx`, the identifier rule in
`app/(tabs)/log/new-case.tsx`, and the crisis list's sentence in the fold on `/or`.

## Every notice

"Frozen": the plan freezes its tone, place and words. A shared component is frozen when any of its routes is.

| # | file:line | route | first words | before | after | why | frozen |
|---|---|---|---|---|---|---|---|
| 1 | app/(tabs)/log/new-case.tsx:235 | /log/new-case | Do not enter patient names, MRNs, dates of birth or identifyin | caution | caution | identifiers, D-07 |  |
| 2 | app/(tabs)/log/new-case.tsx:241 | /log/new-case | Legacy record: confirm age, techniques and qualifying experien | caution | caution |  |  |
| 3 | app/(tabs)/log/new-case.tsx:330 | /log/new-case | {'Possible patient identifiers (${describeFindings(found)}) wi | caution | caution |  |  |
| 4 | app/(tabs)/log/rotations.tsx:95 | /log/rotations | {message} | note | note |  |  |
| 5 | app/(tabs)/or/block-checklist.tsx:132 | /or/block-checklist | {failure} | danger | danger |  | tool |
| 6 | app/(tabs)/or/crisis/[protocolId].tsx:417 | /or/crisis/{id} | {guide.scope} | caution | caution |  | crisis |
| 7 | app/(tabs)/or/crisis/[protocolId].tsx:445 | /or/crisis/{id} | {failure[a.id]} | danger | danger |  | crisis |
| 8 | app/(tabs)/or/crisis/[protocolId].tsx:453 | /or/crisis/{id} | {c} | caution | caution |  | crisis |
| 9 | app/(tabs)/or/crisis/[protocolId].tsx:473 | /or/crisis/{id} | End this event and clear its active progress? The previous sav | caution | caution |  | crisis |
| 10 | app/(tabs)/or/crisis/[protocolId].tsx:555 | /or/crisis/{id} | Clear saved progress and restart elapsed time for this protoco | caution | caution |  | crisis |
| 11 | app/(tabs)/or/crisis/[protocolId].tsx:589 | /or/crisis/{id} | <Text {...footerCap(large ? FOOTER_REFUSED_MAX_SCALE : FOOTER_ | danger | danger |  | crisis |
| 12 | app/(tabs)/or/crisis/index.tsx:55 | /or/crisis | These summaries are checked against their sources. They do not | caution | caution |  | crisis |
| 13 | app/(tabs)/or/index.tsx:339 | /or, open crisis fold | These summaries are checked against their sources. They do not | caution | caution | class unclear (the crisis list's sentence, word for word): stays | crisis words |
| 14 | app/(tabs)/or/index.tsx:456 | /or | {failed} | danger | danger |  |  |
| 15 | app/(tabs)/plan/index.tsx:242 | /plan | {failure} | danger | danger |  |  |
| 16 | app/(tabs)/today/about.tsx:179 | /today/about | {nameProblem.text} | danger | danger |  |  |
| 17 | app/(tabs)/today/about.tsx:200 | /today/about | {leftOut.text} | caution | caution |  |  |
| 18 | app/(tabs)/today/about.tsx:217 | /today/about | {failure} | danger | danger |  |  |
| 19 | app/(tabs)/today/about.tsx:504 | /today/about | Exports may contain sensitive information entered by the user. | caution | caution | review before sharing |  |
| 20 | app/(tabs)/today/about.tsx:735 | /today/about | {restoreFailed} | danger | danger |  |  |
| 21 | app/(tabs)/today/about.tsx:746 | /today/about | {message} | note | caution or note | S-872: caution when a restore leaves cases to check on the ACGME list, or the case log backup is still owed |  |
| 22 | app/(tabs)/today/airway-assessment.tsx:40 | /today/airway-assessment | No combined difficult-airway score is calculated. An individua | caution | caution |  | tool |
| 23 | app/(tabs)/today/airway-assessment.tsx:105 | /today/airway-assessment | Incomplete assessment — no score displayed. | caution | caution |  | tool |
| 24 | app/(tabs)/today/index.tsx:499 | /today | {held.text} | note | note |  |  |
| 25 | app/(tabs)/today/pediatric-setup.tsx:218 | /today/pediatric-setup | This workspace records the measurements for one case and shows | note | note |  | tool |
| 26 | app/(tabs)/today/pediatric-setup.tsx:238 | /today/pediatric-setup | {caseWords} | caution | caution |  | tool |
| 27 | app/(tabs)/today/pediatric-setup.tsx:242 | /today/pediatric-setup | {'Session from another day. Start a new session before prepari | caution | caution |  | tool |
| 28 | app/(tabs)/today/pediatric-setup.tsx:392 | /today/pediatric-setup | <Txt>{startWords}</Txt> <AsyncButton title="Confirm new pediat | caution | caution |  | tool |
| 29 | app/(tabs)/today/preflight.tsx:94 | /today/preflight | {failure} | danger | danger |  | tool |
| 30 | app/(tabs)/today/preflight.tsx:107 | /today/preflight | Previous-day session. Start a new session before using this ch | caution | caution |  | tool |
| 31 | app/(tabs)/today/preflight.tsx:310 | /today/preflight | <Txt> Clear all checkmarks and start a new session? Custom che | caution | caution |  | tool |
| 32 | app/account.tsx:92 | /account | {said} | note | note |  |  |
| 33 | app/account.tsx:193 | /account | {said} | note | note | S-872: a refused code is an error, line 192 |  |
| 34 | app/appstore/crisis/[protocolId].tsx:207 | /appstore/crisis/{id} | {failure[step.id]} | danger | danger |  | v1 |
| 35 | app/board.tsx:323 | /board | {note} | note | note |  |  |
| 36 | app/board.tsx:441 | /board | Could not save a board detail. Check the saved values before c | danger | danger |  |  |
| 37 | app/case-plan.tsx:356 | /case-plan | {message} | caution or note | caution or note | caution when `message.includes(REMOVED_ON_PHONE)` |  |
| 38 | app/catalogue.tsx:371 | /catalogue | A note: scope or context, or what a tap did. | note | note |  |  |
| 39 | app/catalogue.tsx:372 | /catalogue | An error notice: what went wrong and what to do next. | danger | danger |  |  |
| 40 | app/catalogue.tsx:373 | /catalogue | A standing caution: the amber notice with the caution icon. | caution | caution |  |  |
| 41 | app/catalogue.tsx:376 | /catalogue | A note with no mark: it holds a control in a pinned footer. | (new) | note | no mark: sample |  |
| 42 | app/catalogue.tsx:396 | /catalogue | A notice that answers a tap fades in over 160 ms (not with Red | note | note |  |  |
| 43 | app/file/[id].tsx:421 | /file/{id} | {report} | caution or note | caution or note | caution when `report.startsWith(STOPPED)` | filing |
| 44 | app/file/[id].tsx:423 | /file/{id} | Open To finish in Log and check this case before filing. | caution | caution |  | filing |
| 45 | app/file/[id].tsx:442 | /file/{id} | {report} | caution or note | caution or note | caution when `report.startsWith(STOPPED)` | filing |
| 46 | app/file/[id].tsx:444 | /file/{id} | Confirm the unanswered details in your preparation first. | caution | caution |  | filing |
| 47 | app/file/[id].tsx:937 | /file/{id} | {flow.note} | caution | caution |  | filing |
| 48 | app/file/[id].tsx:985 | /file/{id} | {report} | caution or note | caution or note | caution when `report.startsWith(STOPPED)` | filing |
| 49 | app/file/[id].tsx:987 | /file/{id} | {tapError} | danger | danger |  | filing |
| 50 | app/file/[id].tsx:989 | /file/{id} | Could not remember this page. You may need to identify it agai | danger | danger |  | filing |
| 51 | app/file/[id].tsx:996 | /file/{id} | Filing status was not saved on this phone. Retry saving before | danger | danger |  | filing |
| 52 | app/file/[id].tsx:1004 | /file/{id} | {'Still missing for ACGME: ${caseProblems(c).join(", ")}. Gas  | caution | caution |  | filing |
| 53 | app/file/[id].tsx:1012 | /file/{id} | Check this case on your ACGME list in the iPhone app. Do not s | caution | caution |  | filing |
| 54 | app/my-checklists/[id].tsx:504 | /my-checklists/{id} | {'Deleted “${titleOf(deleted.list)}”.' + (() => { const k = li | note | note |  |  |
| 55 | app/my-checklists/[id].tsx:554 | /my-checklists/{id} | {note} | caution | caution |  |  |
| 56 | app/my-checklists/[id].tsx:708 | /my-checklists/{id} | <View style={{ flexDirection: "row", alignItems: "center", gap | note | note | no mark: an Undo button stands in it, in the footer |  |
| 57 | app/my-checklists/index.tsx:72 | /my-checklists | {note} | caution or note | caution or note | caution when `note.includes(REMOVED)`, and since S-872 when lines were left out of an import |  |
| 58 | app/paste-plan.tsx:294 | /paste-plan (details) | {added} | caution or note | caution or note | caution when `added.startsWith(STILL_NEEDED)` |  |
| 59 | app/paste-plan.tsx:426 | /paste-plan (details) | {added} | caution or note | caution or note | caution when `added.startsWith(STILL_NEEDED)` |  |
| 60 | components/flow/QuestionCard.tsx:252 | log flow; also the match card on /file/{id} | {refused} | danger | danger |  | filing |
| 61 | components/ui/Appear.tsx:400 | every AsyncButton, all routes | {error} | danger | danger |  | all |
| 62 | features/AcidBase.tsx:76 | /library/abg | Confirm sample type, timing, units and clinical context. Input | caution | caution |  | tool |
| 63 | features/AcidBase.tsx:141 | /library/abg | {error} | danger | danger |  | tool |
| 64 | features/AcidBase.tsx:151 | /library/abg | Mixed processes, sampling errors and clinical instability need | caution | caution |  | tool |
| 65 | features/AiConsent.tsx:32 | /today/about | {'Nothing you type or paste is sent to an AI service in this v | note | note |  |  |
| 66 | features/Anticoagulation.tsx:43 | /library/anticoag | Choosing an agent shows its hold, restart and lab check from t | caution | caution |  | anticoag |
| 67 | features/Anticoagulation.tsx:169 | /library/anticoag | Complete each context field and the team review check. Use “un | danger | danger |  | anticoag |
| 68 | features/CaseImport.tsx:229 | /log | <WholeTxt less={CARD}>{note}</WholeTxt> | note | note |  |  |
| 69 | features/CaseSections.tsx:404 | /case/{id}, /or | {deletedNote(removed.item.text)} | note | note |  |  |
| 70 | features/ChecklistVersions.tsx:161 | /my-checklists/{id} | {note} | caution or note | caution or note | caution when `note.includes(REMOVED_BEFORE_SAVING)` |  |
| 71 | features/DoseForWeight.tsx:42 | /library/drug-*, rx-* (flag off) | {error} | danger | danger |  | drug |
| 72 | features/DrugDetail.tsx:304 | /library/drug-1..28 | {drug.warning} | caution | caution |  | drug |
| 73 | features/EarlierEvent.tsx:78 | /or/crisis/{id}, /appstore/crisis/{id} | {footer ? <Text {...cap} {...big(RESUME_NOT_SAVED)} style={{ . | danger | danger |  | crisis, v1 |
| 74 | features/EntryNote.tsx:126 | /library/{id}, drug pages | {'Possible patient identifiers (${describeTaken(check.findings | caution | caution |  | drug |
| 75 | features/ExportCases.tsx:110 | /log | {said.text} | caution or note | caution or note | caution when `said.left` |  |
| 76 | features/FavoriteIcon.tsx:27 | /tool/*, /library/* | {last.text} | danger | danger |  | tool, drug |
| 77 | features/Feedback.tsx:51 | /today/about | {failed} | danger | danger |  |  |
| 78 | features/FilingReminder.tsx:363 | /weekly-review | {note} | note | caution or note | S-872: caution when the phone's Settings keep the reminder away |  |
| 79 | features/Labs.tsx:17 | /library/labs | Ranges are laboratory-specific examples, not treatment thresho | caution | caution | clinical page, class unclear: stays |  |
| 80 | features/LogFlow.tsx:286 | log flow (case, /or) | {failed} | danger | danger |  |  |
| 81 | features/LogNotices.tsx:96 | /log | {said.text} | caution or note | caution or note | caution when `said.left` |  |
| 82 | features/LogNotices.tsx:135 | /log | { "These notes are from your own dates; ACGME is the system of | caution | note | **changed**: scope, on Log |  |
| 83 | features/Recovery.tsx:61 | /today/about; crash screen | {pending.ask} | caution | caution |  |  |
| 84 | features/Recovery.tsx:63 | /today/about; crash screen | {pending.label} ? This replaces the active data and keeps a re | caution | caution |  |  |
| 85 | features/Recovery.tsx:80 | /today/about; crash screen | {message} | note | note |  |  |
| 86 | features/Recovery.tsx:115 | /today/about; crash screen | Gas could not move your cases to its new storage yet. They are | caution | caution |  |  |
| 87 | features/Recovery.tsx:121 | /today/about; crash screen | An older version of Gas saved cases on this phone, and this ve | caution | caution |  |  |
| 88 | features/Recovery.tsx:126 | /today/about; crash screen | {caseText(problems)} | caution | caution |  |  |
| 89 | features/Refused.tsx:60 | /log/new-case, /or/crisis/mh | {reason} | danger | danger |  | crisis |
| 90 | features/SiriInbox.tsx:117 | /log | Removed before saving: {item.removed} . | caution | caution |  |  |
| 91 | features/SiriInbox.tsx:196 | /log | {said} | note | note |  |  |
| 92 | features/SiriInbox.tsx:204 | /log | {said} | note | note |  |  |
| 93 | features/StoreHealth.tsx:50 | most private routes, /file/{id} | {notSaved} | danger | danger |  | filing |
| 94 | features/StoreHealth.tsx:53 | most private routes, /file/{id} | {text} | danger | danger |  | filing |
| 95 | features/StoreHealth.tsx:68 | /or, /or/crisis/{id}, tools | {own.store.notCopied ? OLDER_UNREAD : storeProblemText([own.na | danger | danger |  | crisis |
| 96 | features/ToolPanel.tsx:250 | /tool/{id}, tool sheet on a case | {tool.scope} | caution | caution |  | tool |
| 97 | features/ToolPanel.tsx:252 | /tool/{id}, tool sheet on a case | {'From the case: ${tool.fields .filter((f) => prefill[f.id]) . | caution | caution |  | tool |
| 98 | features/ToolPanel.tsx:260 | /tool/{id}, tool sheet on a case | {'From the case: ${tool.choices ?.filter((c) => answered[c.id] | caution | caution |  | tool |
| 99 | features/ToolPanel.tsx:825 | /tool/{id}, tool sheet on a case | {error} | danger | danger | no mark in the pinned result tray from 1.35x text, where it would stand above the words and push the allowed range out of the tray | tool |
| 100 | features/TrainingSetup.tsx:137 | /today | {'Not saved. ${problem}'} | danger | danger |  |  |
| 101 | features/V1CrisisEvent.tsx:142 | /appstore/crisis/{id} | <Txt bold> {earlier ? "Earlier event, started" : "Closed the e | caution | caution |  | v1 |
| 102 | features/V1CrisisEvent.tsx:148 | /appstore/crisis/{id} | {failure} | danger | danger |  | v1 |
| 103 | features/V1CrisisEvent.tsx:174 | /appstore/crisis/{id} | End this event and clear its active progress? The previous sav | caution | caution |  | v1 |
| 104 | features/V1CrisisEvent.tsx:188 | /appstore/crisis/{id} | Clear saved progress and restart elapsed time for this protoco | caution | caution |  | v1 |
| 105 | features/attending/MessageAttending.tsx:64 | /case/{id}, /or | {note.said} | caution or note | caution or note | caution when `note.lost`; since S-872 a failed copy or share is an error, line 63 |  |
| 106 | features/capture/CaptureSheet.tsx:441 | /capture | {from.error} | danger | danger |  |  |
| 107 | features/capture/CaptureSheet.tsx:748 | /capture | {added} | note | note |  |  |
| 108 | features/capture/CaptureSheet.tsx:774 | /capture | {unreadable} | danger | danger |  |  |
| 109 | features/capture/CaptureSheet.tsx:801 | /capture | {pasteError} | danger | danger |  |  |
| 110 | features/case/AddToCase.tsx:114 | /library/*, /tool/* | Not added: the case could not be saved. Try again. | danger | danger |  | tool, drug |
| 111 | features/case/AddToCase.tsx:219 | /library/setup-* | {said} | note | note | S-872: items not added are an error, line 218 | tool, drug (same file) |
| 112 | features/case/AskChoice.tsx:57 | /case/{id}, /or | Could not save this answer. Try again. | danger | danger |  |  |
| 113 | features/case/CaseNotes.tsx:160 | /case/{id}, /or | {said} | caution or note | caution or note | caution when `said.includes(REMOVED_ON_PHONE)` |  |
| 114 | features/case/CaseNotes.tsx:162 | /case/{id}, /or | {storeWriteText(["cases"])} | danger | danger |  |  |
| 115 | features/case/CaseNotes.tsx:165 | /case/{id}, /or | {EARLIER_NOTES_NOT_SAVED} | danger | danger |  |  |
| 116 | features/case/CasePlanNote.tsx:60 | /case/{id}, /or | {note} | caution | caution |  |  |
| 117 | features/case/CaseSuggestions.tsx:51 | /case/{id}, /or | {'Suggested: ${fields.map((f) => FIELD_WORDS[f]).join(", ")}.  | caution | caution |  |  |
| 118 | features/case/DoseToNotes.tsx:151 | drug and tool pages | {n.said} | danger | danger |  | tool, drug |
| 119 | features/case/DoseToNotes.tsx:218 | drug and tool pages | {n.said} | danger | danger |  | tool, drug |
| 120 | features/case/SaveAsMine.tsx:94 | /case/{id}, /or | {saved.note} | caution or note | caution or note | caution when `saved.removed` |  |
| 121 | features/filing/CopyFields.tsx:93 | /file/{id} | {intro ?? 'ACGME's form has changed since Gas's field map was  | caution | caution |  | filing |
| 122 | features/filing/MatchCardView.tsx:74 | /file/{id} | {refused} | danger | danger |  | filing |
| 123 | features/filing/ReconcileView.tsx:76 | ACGME reconcile (no route draws it) | No cases were found on the ACGME list page. | caution | caution |  | filing |
| 124 | features/log/BackupNudge.tsx:23 | /log | {left} | caution | caution |  |  |
| 125 | features/log/LogTodayButton.tsx:130 | /today, /or | {said} | note | note |  |  |
| 126 | features/log/OlderHistory.tsx:190 | /log | Legacy record needs reconciliation before credits are assigned | caution | caution |  |  |
| 127 | features/log/OlderLog.tsx:84 | /log | {done} | note | note |  |  |
| 128 | features/log/OlderLog.tsx:143 | /log | {failed} | danger | danger |  |  |
| 129 | features/log/ProgressView.tsx:233 | /log | {'US ACGME minimum experiences, effective July 2026. Program v | caution | note | **changed**: scope, on Log |  |
| 130 | features/log/ProgressView.tsx:244 | /log | {notCountedLine(notCountedYet(acgmeCases))} | caution | caution | cases left out of the count, owed details |  |
| 131 | features/log/QuickLog.tsx:154 | /log | <Txt maxScale={beside(short)}>{short}</Txt> | danger | danger | no mark: the short form in the footer at large text; the whole notice with its mark is on the page |  |
| 132 | features/log/QuickLog.tsx:159 | /log | {failure} | danger | danger |  |  |
| 133 | features/log/QuickLog.tsx:169 | /log | {failure} | danger | danger |  |  |
| 134 | features/log/QuickLogSheet.tsx:96 | /log | {failure} | danger | danger |  |  |
| 135 | features/log/QuickLogSheet.tsx:149 | /log | {'${from(draft.reconcile ?? [])} ${(draft.reconcile ?? []).fil | caution | caution |  |  |
| 136 | features/log/QuickLogSheet.tsx:157 | /log | {'Possible patient identifiers in the private label or note ($ | caution | caution |  |  |
| 137 | features/log/WrapUp.tsx:161 | /log | {failed} | danger | danger |  |  |
| 138 | features/log/WrapUp.tsx:379 | /log | {said} | note | caution or note | S-872: caution when cases must be checked on the ACGME list first |  |
| 139 | features/schedule/ConnectSchedule.tsx:49 | /log/rotations | {message} | note | note |  |  |
| 140 | features/welcome/FirstRunSheet.tsx:124 | /today (first run) | {problem} | danger | danger |  |  |
| 141 | app/account.tsx:192 | /account | {said} | note | danger | S-872: a new sign-in code was refused |  |
| 142 | features/FilingReminder.tsx:362 | /weekly-review | {note} | note | danger | S-872: the phone could not save the Sunday reminder |  |
| 143 | features/attending/MessageAttending.tsx:63 | /case/{id}, /or | {note.said} | note | danger | S-872: could not be copied or shared |  |
| 144 | features/case/AddToCase.tsx:218 | /library/setup-* | {said} | note | danger | S-872: ticked items could not be added | tool, drug (same file) |
## D-86: nothing moved behind a tap

Checked on 26 Dec 2026 on the web export from before the unit and the one after it, and in the source.

- **Words, controls and folds.** 151 routes were opened at 393 x 852 on an empty store: all 51 tools, all 28 `/library/drug-*`
  and 41 `/library/rx-*` pages, `/library/{anticoag, abg, labs, setup-lap-chole, block-interscalene}`,
  `/today/{airway-assessment, pediatric-setup, preflight}`, `/or/block-checklist`, the crisis list and its seven pages, four
  v1.0.0 screens and eight others. Every visible text in page order, every control's name and every fold's open or closed
  state is the same on all of them: 0 differences in 11,101 texts and 234 folds.
- **Amber notices.** `scripts/notice-count.js`: 144 routes, 109 amber notices before and 109 after, with the same words at the
  same place in the page.

| Route | Amber notices, before and after |
|---|---|
| `/tool/{id}`, 51 | 1 each |
| `/tool/body?weight=70`, `/tool/apfel?female=Yes` | 2 each |
| `/library/drug-*`, 28 | 1 each |
| `/library/rx-*`, 41 | 0 |
| `/library/anticoag`, `/library/abg`, `/library/labs` | 1 each |
| `/library/setup-lap-chole`, `/library/block-interscalene` | 0 |
| `/today/airway-assessment` | 2 |
| `/today/pediatric-setup`, `/today/preflight`, `/or/block-checklist` | 0 |
| `/or/crisis` | 1 |
| `/or/crisis/{mh, last, anaphylaxis, failed-airway, hypoxia}` | 3 each |
| `/or/crisis/{hemorrhage, arrest}` | 2 each |
| `/or`, the crisis fold open | 1 |
| `/appstore/{crisis, crisis/high-spinal, references, calculators}` | 0 |

- **Panels that fold.** Two, the same two as before: `app/library/[id].tsx` (a topic's sections after the first, in Quick view)
  and `app/my-checklists/[id].tsx`. `tests/notice-panel-c23.test.ts` fails if any other panel is given `collapsible`.

Not seen in a browser: the states of `/file/{id}` that need the ACGME web view, and a stale pediatric or preflight session.
Their notices are covered by the table above and by the kinds listed in `tests/colour-meaning.test.ts`.
