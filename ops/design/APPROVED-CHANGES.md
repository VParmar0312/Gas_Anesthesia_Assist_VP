# The eight approved changes: build plan

**Decided:** D-118, 21 December 2026. **Rows:** S-343 to S-365 in `ops/LEDGER.md`. **Order:** `ops/prompts/ULTRACODE-PROGRAM.md` section 7.

Made on 21 December 2026 by four planners who read the code at f9218aa2, then one critic who tried to break the plans.
Where a **Correction** line and the plan above it differ, the correction holds. Line numbers move: check them before building.
**D-119 (21 December 2026) wins over the text below.** A case on ACGME by word counts, and leaves To finish, only when
no required detail is missing; otherwise it is in progress and adds 0 (S-351, S-353; the question asks whether the cases
are completely logged on ACGME). S-361 is built in session 7b, before U7.1.

Nothing here was run on a phone or simulator. Default answers stand unless the owner says otherwise.

## S-344 · GAS2-S5-2a · Design note: one record per case, its migration, backup and recovery

Session 6a, size S.

Write ADR-007, no app code. It fixes: the record shape (preparation, log entry, filing receipt, Trash state, stored order); one storage key per case; the list of every reader and writer; the migration steps and what a kill at each step leaves; how an unreadable old store or an unreadable single record behaves; what Restore previous, Reset, Erase, raw export and the two JSON backups mean afterwards; how long the old stores stay; and what an older build sees. It decides which value wins where the preparation and the log entry differ. It lists each D-13, D-88 and sample rule with the test that guards it. An independent reviewer reads it before any build.

**Correction:** S-238 comes first, in the same round. The note fixes every filing state (held, byWord, submittedAt), so the store accepts them from the first day.

**Files**

- ops/adr/ADR-007-one-record-per-case.md (new)
- ops/THREAT-MODEL.md (T18, T20)
- ops/design/CASE-WORKSPACE.md
- ops/LEDGER.md (rows for units b to f)

**Needs first**

- s5-g rebased, its CSV fault fixed, reviewed and applied (S-263, S-268, S-270, S-299 to S-312)

**Changes to other rows**

- S-321: its fallback (write ':previous' once a minute) is dropped, since the owner approved one record per case.
- S-252: stays done. Its launch repair (finishLoggedOnce, app/_layout.tsx:79) is kept until unit d, because old split data must still be healed.
- C-09 (encrypted store, 2.x): its key list changes to the new record keys.
- S-238 and S-097 (backup): must be built on the new record, so they move after unit c.
- S-256 (recovery copies pile up): the note sets the limit for the new records; the row stays open for the other stores.

**Risks**

- Land s5-g first. It fixes S-263 and S-303 for users now, its tests become the behaviour the new store must keep, and it edits logTrash.ts, trash.ts, CaseHistory.tsx, quickLogState.ts and logListsModel.ts. git apply --check fails at HEAD f9218aa2 on 6 files: caseImport, logQuestions, CaseList, LogFlow, LogLists, logListsModel.
- s5-g also has an open privacy finding: its CSV reader can move part of a patient name into the procedure (BATON.md:21).
- s5-h is not a technical need: it touches no store file. Land it first anyway; it shares logQuestions.ts with s5-g. It fails at HEAD on 2 files: appstore/crisis/[protocolId].tsx and colour-meaning.test.ts.
- The log tab edits only the log entry (quickLogState.ts:177 and 226), never the preparation, so the two copies can already differ on a phone.
- I found no code that sets GasCase.filedAt; filing lives only in filingStore.

**Questions and defaults**

- How long the old stores stay as a backup. They hold deleted cases too. Default: 30 days after a checked migration, the same as Trash, then removed; Erase removes them at once.
- Which value wins when the preparation and the log entry differ. Default: the log entry, because it is what is counted and filed; the other value goes into the case history.
- An older TestFlight build installed after the migration would read the old stores and miss newer cases. Default: say so in the build notes; no way back is built.
- Session 6 has a cap of 8 units (program 4.2). These units plus the other approved items do not fit. Default: give this work its own sitting (6a) before the rest, as D-118 allows.

**Close test:** The ADR answers every item in this unit's change list. Its reader and writer table matches a fresh search (today 47 app files name one of the four stores). Each kill point has a stated result. The independent reviewer reports no open must-fix. No app file changed.

## S-345 · GAS2-S5-2b · Audit scripts and kill tools read cases through one helper, before the store changes

Session 6a, size M.

No app change. Sixteen root scripts read or write the old case keys by name, among them flow-audit, review-journeys, case-stage-audit, states-audit and shift-audit. Add scripts/case-storage.js with functions to read and seed preparations, log entries, Trash and filing. It uses the new records when they exist and the old keys when they do not. Switch the scripts to it with no change to what they check. Move the kill tools from scratch into scripts/kill-test.py: stop the app on a named key or on a mock submit, and print what is stored. Add a kill at the n-th write, needed for the migration. Take the simulator id as an argument.

**Correction:** Include the seed code inside the app: content/devScenes.ts, features/dev/SeedLoader.tsx and their tests.

**Files**

- scripts/case-storage.js (new)
- scripts/kill-test.py (new, from scratch/ultracode/s5/killer.py, killer2.py, state.py)
- scripts/flow-audit.js
- scripts/review-journeys.js
- scripts/review-pack.js
- scripts/case-stage-audit.js
- scripts/states-audit.js
- scripts/shift-audit.js
- scripts/overnight-audit.js
- scripts/editor-audit.js
- scripts/date-text-check.js
- scripts/screen-measures.js
- scripts/add-to-case-check.js
- scripts/item-tools-check.js
- scripts/case-list-edits-check.js
- scripts/checklist-versions-check.js
- scripts/board-staff-check.js
- scripts/s4-w2-check.js
- ops/guides/DEVICE-SMOKE.md

**Needs first**

- GAS2-S5-2a

**Changes to other rows**

- L-06: the kill tests become a kept command instead of scratch files.

**Risks**

- If this lands after the store change, the session gate fails for reasons that are not app faults, and a real fault can hide among them.
- The helper must not make a check pass by reading the old backup keys when the new records are wrong. It must prefer records and fail if both are missing.
- The scripts were not run for this plan.

**Close test:** A search for the four old case keys in scripts/ finds only case-storage.js. Every changed script gives the same result as before on the current export (table of before and after). kill-test.py repeats the three kill points of DEVICE-SMOKE.md on the simulator with the same stored result.

## S-346 · GAS2-S5-1 · Keep a typed Start a case note, cleaned on the phone, for the same day

Session 6a, size M.

New services/captureNote.ts keeps one slot, gas:capture-note:v1: case it adds to, cleaned text, chosen day, sample flag, time. When Gas goes inactive or to the background, CaptureSheet runs readCapture and saves parsed.clean only. Nothing is saved for a board, while a case save runs, or if the check fails. An empty field removes the slot. The root layout reads it at launch and deletes it once the local day changes. Capture offers it back with one line saying when it was kept and that identifiers were taken out. It is deleted after the case is started, on Discard or Cancel, and by Erase. It uses plain setItem and removeItem, never the Store class. The memory-only draft (captureHold.ts) stays as it is.

**Correction:** Blocked until S-338 is done. The check also misses "for Jane Example", "EXAMPLE, JANE" after the age and a name alone on the last line (critic ran them, synthetic). Before this slot is written, mask every word Gas's own word lists do not know. Save the held drafts from the root layout too, one slot per case.

**Files**

- expo/services/captureNote.ts (new)
- expo/features/capture/CaptureSheet.tsx
- expo/app/_layout.tsx
- expo/tests/capture-note-s5-1.test.ts (new)
- expo/tests/account-delete.test.ts
- ops/THREAT-MODEL.md
- ops/adr/ADR-002-privacy-phi.md
- ops/guides/DEVICE-SMOKE.md

**Needs first**

- S-338 (hard: a name typed after the age is still kept)
- An adversarial review of the write path before it is applied (OWNER-REVIEW.md:114)

**Changes to other rows**

- L-06 kill-test row 'A note is typed, not yet started': the expected result changes from 'text is gone' to 'cleaned text comes back the same day'. L-06 stays open for a real phone.
- S-338: not closed here, but it becomes a blocker, not only a session 6 first item.
- GAS2-S5-1 in OWNER-REVIEW.md:109 moves to DECISIONS (already D-118).

**Risks**

- Confirmed by running HEAD with a synthetic line: '62M Sample lap chole asa 2 GETA' comes back with 'Sample' still in it. Saving before S-338 would write a name to storage (D-07).
- Store.updateAfter copies the old value to ':previous' on every write (services/store.ts:108-110). A deleted note would live on there, so the Store class must not be used.
- ADR-002 section 4 asks the resident to review before text goes on. Here text is saved unreviewed. ADR-002 and a new threat row must say so, with the known misses of the check.
- The pasted board is never stored (services/data.ts:87). Board text must stay out, also when Gas guesses 'board' itself.
- If Gas is killed after the case is saved and before the slot is removed, the note is offered once more.
- Raw recovery export takes every gas: key (about.tsx:592-597), so it would include the kept note.
- tests/editor-layout.test.ts:246-259 pins the memory-only draft code. Keep it unchanged; captureHold.ts must still import nothing.

**Questions and defaults**

- Which number the threat row takes: the program plans T22 for the attending card (U7.3). Default: the next free number.
- If a note was cleaned, the text comes back with marks such as [NAME]. Default: show them as they are; the existing review step then asks again.
- Not confirmed: that iOS always finishes the write before it freezes Gas. CaseNotes.tsx:127-128 relies on the same moment. The simulator test decides.

**Close test:** Storage spy: over the held-out identifier set, 0 raw identifiers in any written value; 0 writes for a board or during a save. Kept note returns after a simulated restart, is gone the next local day, and the key is absent after start, discard and erase. Simulator: type, go Home, kill, reopen; cleaned text returns. npm run check green.

## S-347 · GAS2-S5-2c · Store each case as its own record, and move the old stores over with a backup

**Since 22 Dec 2026, `ops/adr/ADR-007-one-record-per-case.md` (§18 build order) decides this unit; where the text below differs, the ADR wins.** For example, the S-252 repair stays in the root layout.

Session 6a, size L.

New CaseRecords store: one key per case, one writer, holding the preparation, log entry, Trash state, filing receipt and list order. Each record keeps one previous copy. The four store names the app uses today (cases, case log, deleted cases, filing status) stay as views over it, so screens and rules do not change. A write saves only the records that changed. First launch: read the four old stores, pair by Gas label, write the records, read them back and compare, then write a 'done' marker last. Old stores are only read. No marker means start again. One unreadable record is left as it is, named in the storage notice, and does not block other cases. The tonight's board store and the v1.0.0 log are not touched.

**Correction:** Alone in its round. A record can hold a live log entry and a deleted copy with the same label. Stop before the next unit if first content with 1,000 cases is slower than session 5's number.

**Files**

- expo/services/caseRecords.ts (new)
- expo/services/caseRecordsMigrate.ts (new)
- expo/services/store.ts
- expo/services/data.ts
- expo/features/Recovery.tsx
- expo/features/StoreHealth.tsx
- expo/features/dev/SeedLoader.tsx
- expo/tests/case-records.test.ts (new)
- expo/tests/case-records-migrate.test.ts (new)
- expo/tests/store-health.test.ts
- expo/tests/account-delete.test.ts

**Needs first**

- GAS2-S5-2a
- GAS2-S5-2b

**Changes to other rows**

- S-321: closed. A tick writes one case, not all of them.
- S-256: changed for the case stores only.

**Risks**

- iOS storage keeps values up to 1,024 characters inside one shared file, and when a value shrinks below that it deletes the case file before saving the shared one (RNCAsyncStorage.mm:21, 625-633). A kill there loses the record. Synthetic log entries are 205 to 399 characters. Pad every record above the limit.
- Filing safety compares the very same object in memory (filingAttempt.ts:27, 29 and 82). Views must hand back the same objects, or a tap could be read as pending or stale.
- Today's helpers wait on one store inside another (workspaceLog.ts:39-49, logTrash.ts:72-102). One shared queue would lock up. Each view keeps its own queue until unit d.
- A log label must stay unique (isAcgmeCases, quickLog.ts:242-245); preparations are not checked for this today, so the migration must handle two with one label.
- Receipts can exist for a label with no log entry. They must be carried over, not dropped.
- List order has meaning: mostRecent settles same-day ties by it (quickLog.ts:159-164).
- A full phone can refuse the copy. Then Gas must keep working on the old stores and try later.

**Questions and defaults**

- What 'Restore previous case log' should do. Today it steps the whole log back one change (store.ts:146-169). Default: it is offered only for a record that cannot be read.
- Store has private fields, so a view must extend it or the type must become an interface. The builder decides.
- Not measured: write and load time on a real phone, and the size limits on web and Android.

**Close test:** Bytes per tick with 300 and 1,000 cases: 15 kB or less (3,541 and 11,803 kB now). Kill after every single migration write, reload: same cases, log entries, receipts, Trash, order and Progress as before, 0 duplicates, old stores byte for byte unchanged. Existing store, filing and Trash tests pass unedited. 1,000-case load time recorded before and after. e2e 22 of 22.

## S-348 · GAS2-S5-2d · Logging, deleting, restoring and filing change a case in one write

**Since 22 Dec 2026, `ops/adr/ADR-007-one-record-per-case.md` (§18 build order) decides this unit; where the text below differs, the ADR wins.** For example, the S-252 repair stays in the root layout.

Session 6a, size M.

Add one 'change this case' call to CaseRecords and move the paired writes onto it: log a case or a batch, delete from the log, restore, delete a case page with its log entry, edit fields, new Gas label, Fix my year, board to Plan and board to log, remove the sample. Each case then changes fully or not at all. A batch is safe per case: a kill leaves some cases logged and the rest as they were. The receipt is still saved before Submit is pressed, and 'filed' is still set only by a list read. The launch repair of S-252 runs once inside the migration, then is taken out of the root layout.

**Correction:** Alone in its round, adversarial review.

**Files**

- expo/services/caseRecords.ts
- expo/services/workspaceLog.ts
- expo/services/logTrash.ts
- expo/services/boardTransfer.ts
- expo/services/filingAttempt.ts
- expo/services/data.ts
- expo/app/_layout.tsx
- expo/app/board.tsx
- expo/app/file/[id].tsx
- expo/features/LogFlow.tsx
- expo/features/CaseList.tsx
- expo/features/LogNotices.tsx
- expo/features/case/CaseHistory.tsx
- expo/features/case/FinishCase.tsx
- expo/features/case/AskChoice.tsx
- expo/features/case/BoardAsks.tsx
- expo/features/log/LogTodayButton.tsx
- expo/features/log/WrapUp.tsx
- expo/tests/filing-restart-s5c.test.ts
- expo/tests/log-integrity-s4x2.test.ts
- expo/tests/data-loss.test.ts
- expo/tests/wrap-up.test.ts

**Needs first**

- GAS2-S5-2c
- s5-g applied (S-263 behaviour and tests)

**Changes to other rows**

- S-252: the cause goes away (two saves become one). Its repair code is retired; its tests are kept or restated in the pinned-test table.
- S-263: s5-g closes it with three writes in a row (log and Trash, then the page). Here it becomes one. The words on the page do not change.
- S-175 and S-208 to S-210 (done): same behaviour, one write; their tests must still pass.

**Risks**

- This is filing code. An adversarial review is needed (D-13, ADR-001): no second Submit, no 'filed' without read-back, receipts kept when a case is deleted or restored.
- Tests that read source text will need changes. Each goes in the pinned-test table; none may be weakened.
- The board store stays apart, so board moves are still two writes. The order must stay: write the case first, then clear the board line (boardTransfer.ts:48-50).
- The list above comes from a search, not from a trial change; the scout must confirm it.

**Close test:** For log, batch log, delete, delete page, restore, relabel, edit and filing receipt: stop after every write and reload; each case is wholly before or wholly after, 0 duplicates, 0 lost receipts, Progress matches the log. One storage write per case, besides its previous copy. A sent or filed case is never offered for filing again. e2e 22 of 22; npm run check green.

## S-349 · GAS2-S5-2f · Proof: kill tests, upgrade and speed on the one-record store

**Built 23 Dec 2026.** Results: ledger row S-349, ADR-007 section 12, `ops/guides/DEVICE-SMOKE.md`. 42 kills in the move, 0 cases lost. Stores compared, not screens: the v1.0.0 pictures show only the passcode sheet.

Session 6a, size M.

Run the proof on the simulator with the mock ACGME only, and write the results. Repeat the three kill points of DEVICE-SMOKE.md. Add: during the move to the new store, during delete, during restore, during a batch log, and while leaving Gas with a typed note. Rehearse the upgrade twice: from the last TestFlight-shaped data (plans, log, filed, Trash), and from a v1.0.0 store. Restore a backup made before the change into the new build. Measure cold start, one tick, one save and Progress with 1,000 cases against session 5. Read the diff with a second person's eyes: old stores untouched, Erase leaves nothing. Add phone steps for the upgrade to the phone pack.

**Correction:** main does not move and no TestFlight build is made between S5-2c and the end of this unit. Take the expected e2e number from the START check (21 recorded, 22 test lines in the files).

**Files**

- ops/guides/DEVICE-SMOKE.md
- ops/guides/PHONE-PACK.md
- ops/TESTFLIGHT-REVIEW.md
- ops/THREAT-MODEL.md
- expo/tests/e2e/filing-restart.e2e.ts
- expo/tests/workspace-backup.test.ts

**Needs first**

- GAS2-S5-1
- GAS2-S5-2d
- GAS2-S5-2e if it is built in the same session

**Changes to other rows**

- L-06: new simulator evidence; the real-phone half stays open.
- U8.1 (session 8): repeats this over the stores of sessions 6 and 7.
- S-238 and S-097 can start after this. Backups still leave out filing receipts (exportCases.ts:78-89), so a restored filed case reads as ready to file; I ran the rule and it does.

**Risks**

- Simulator only. Timing of a kill on a real phone is not proved.
- Never use a release build or a signed-in ACGME phone for this (DEVICE-SMOKE.md, D-13).
- No new TestFlight build is needed for a native reason: no package or app.json change. A build is still wanted before residents get it, because their data will be moved.
- Features that read cases (U6.3, U6.4, U6.6, GAS2-S4-6, GAS2-S4-7) should start only after this passes.

**Questions and defaults**

- Should testers export a backup before installing this build? Default: yes, one line in the build notes.

**Close test:** Every kill point: 0 duplicate submissions, 0 duplicate rows, 0 lost cases, 0 cases in a mixed state. Both upgrades: same number of cases, receipts and Progress before and after. An older backup restores twice with the same result. Cold start and one tick with 1,000 cases no slower than session 5. After Erase, 0 gas: keys.

## S-350 · GAS2-S5-5a · Crisis steps draw their doses in bold, as on drug pages

Session 6b, size S.

Style only. (1) /or/crisis/[protocolId].tsx:332 draws each step's detail through Highlighted (features/CaseChecklist.tsx:28) with size 17 and numeral, in place of plain Txt: number 600 weight and tabular, unit regular and muted, as in a drug page's body lines. (2) The v1 screen (app/appstore/crisis/[protocolId].tsx:145-152) draws step.detail through the same parts (keepTogether over highlightParts). It keeps its 13 pt size, its colours, its ticked style and its spoken label. Step titles, cautions, order, notices and the dantrolene gates do not change. content/crises.ts and crisisProtocols.v1.ts are not edited.

**Correction:** After s5-h and S-237. Only the two crisis pages: a change to the shared highlighter belongs to S-335. "units/kg/hr" is marked only as far as "units" today.

**Files**

- expo/app/(tabs)/or/crisis/[protocolId].tsx
- expo/app/appstore/crisis/[protocolId].tsx
- expo/utils/highlight.ts (only if the unit fix in the risks is taken)
- expo/tests/or-crisis-steps.test.ts
- expo/tests/screen-measures.test.ts
- expo/tests/highlight-lists.test.ts (only if highlight.ts changes)

**Needs first**

- A new ledger row: D-118 approves the item, but I found no row for it; the highest S number in the ledger is S-342

**Changes to other rows**

- No row closes. S-089 (crisis pages, in progress) gains this work and stays open for its own reasons.
- Pin tests/or-crisis-steps.test.ts:131 (<Txt size={17}>{a.detail}</Txt>) changes by the program's section 4.4 table. The invariant kept is step text at 17 pt, words unchanged.
- Pin tests/screen-measures.test.ts:185 ({openDoses(step.detail, room)} on the v1 screen) changes the same way. The invariant kept is that a dose too long for the line breaks only before its unit.

**Risks**

- Count, 2.0 pages: 7 protocols. 4 gain a mark (mh, last, anaphylaxis, arrest), in 8 steps. Only 3 of them hold a drug or fluid dose, in 6 steps: mh 3; last 3, 4, 5; anaphylaxis 2, 3.
- Count, v1 pages: 13 protocols, 12 gain a mark in a step detail (all but failed-airway). Six of the 13 have no 2.0 page, so the crisis list opens their v1 screen (content/crisisList.ts:20). Of those six, high-spinal, pulmonary-embolism, bronchospasm-severe and difficult-extubation have a drug dose in a detail. or-fire has only '30%'. venous-air-embolism has only '20 mL' (aspiration) and '16g' (needle).
- The helper marks every number with a unit, not only doses. LAST step 3 would also mark '70 kg' three times and '2–3 minutes' twice. Anaphylaxis step 2 marks '12 years' twice. Arrest step 2 marks '5 cm' but not '100–120 compressions/minute'. MH step 2 marks '100%'. Drug pages do the same.
- Some v1 marks stop inside a rate. In 'UFH 80 units/kg bolus then 18 units/kg/hr' the highlighter marks '18 units', and keepTogether (utils/highlight.ts) carries only one '/unit' after it, so '/hr' stays plain. In 'q5-10min' only '10min' is marked. Fix the first by carrying every '/unit' segment, and prove no text changes over all content.
- Many v1 doses sit in the step title, for example 'Dantrolene 2.5 mg/kg IV bolus'. Titles already use the cardTitle style and stay as they are.
- There is no crisis page under /library. Discovery.tsx:72-74 sends a crisis entry to /or/crisis.
- Never rewritten: tests/crisis-page-pins.test.ts (content hash d0c716e09a89e3e5 and the safety strings), the D-74 tests and D-12 parity.
- Not confirmed: contrast of the muted unit in light, dark and OR-dim, and VoiceOver reading. I ran no build.

**Questions and defaults**

- Should thresholds and times ('70 kg', '12 years', '15 minutes', '100%') be marked like doses on crisis pages? Default: yes, because the approved wording is 'drawn as on drug pages'. The alternative marks only amounts with a drug or volume unit.
- The approval says 'the crisis protocol pages' and was written from the 2.0 MH page. Default: include the v1 screen, because six protocols open only there.

**Close test:** On the web export, '2.5 mg/kg' in MH step 3 has number weight 600, and so do the doses in LAST 3 to 5 and anaphylaxis 2 and 3. A test over all 7 + 13 protocols joins the drawn parts back to the source text with 0 differences. Crisis pins, content hash and parity pass unedited. Contrast audit 0 failures. dynamic-type-check at 3.571 shows no new failure on /or/crisis/mh (S-199 already fails there).

## S-351 · GAS2-S4-6-A · A filing state for cases on ACGME by the resident's word

**Built 23 Dec 2026** with S-470 (ledger rows).

Session 6b, size M.

Add status `byWord` with `saidAt` to FilingState and its validator (filingStatus.ts:13-34, 143-170). Two events: `saidOnAcgme` (only from draft or ready) and `saidNotOnAcgme` (back to ready or draft). `saved`, `submitted` and `listRead` leave it alone, so it never becomes `filed`. One helper replaces the repeated status lists and keeps byWord cases out of To finish, Ready to file, reminders and Not filed. Cards say "on ACGME, by your word", on the neutral rail, never green. The filing screen stops before the ACGME tab and offers "Not on ACGME after all". A ready case there gets a quiet "Already on ACGME". A byWord case with a valid date counts in Progress even without site or attending, as carried-over cases do (cases.ts:161-163).

**Correction:** After s5-g: extend its isSent helper, no second one. A case read from the ACGME list counts the same way as a byWord case.

**Files**

- expo/content/acgme/filingStatus.ts
- expo/content/acgme/filingFlow.ts (startFlow, 69-75)
- expo/content/acgme/batch.ts (readyToFile already leaves out any state but ready and draft, 48-52; pin it)
- expo/content/cases.ts (countsTowardProgress 161, notCountedYet 166, deriveRequirements 198: take the filing states)
- expo/content/weeklyReview.ts (notFiled, 91-98)
- expo/content/todayCases.ts (58-59)
- expo/content/caseNow.ts (displayStatus, 106-113)
- expo/features/log/logListsModel.ts (toFinishCases 60-62 takes no states today; loggedCard 114-137)
- expo/features/log/quickLogState.ts (165)
- expo/features/log/receiptModel.ts (30-31)
- expo/features/CaseList.tsx (87-90)
- expo/features/case/caseStatus.ts (CASE_STATUS 10-18, ON_ACGME 91)
- expo/features/case/FinishCase.tsx (43)
- expo/features/case/AskChoice.tsx (32)
- expo/features/case/BoardAsks.tsx (23)
- expo/features/LogFlow.tsx (81-86)
- expo/app/file/[id].tsx (286-310, 313-322)
- expo/tests/filing-status.test.ts
- expo/tests/filing-by-word.test.ts (new)
- ops/adr/ADR-001-acgme-filing.md section 6 (lead)
- ops/THREAT-MODEL.md (lead)

**Needs first**

- S-238 (filing states in the backup, and the hold on restored cases)

**Changes to other rows**

- ADR-001 section 6 status table: gets one row. `on ACGME, by your word` | the resident said so in Gas; no ACGME case number; never offered for filing; never `filed` | the resident's own answer. The line `Nothing else sets filed` stays true.
- D-88: a byWord case counts without a site or attending. Reason: the resident says ACGME already has it. This is the same reason the code gives for legacyId copies. Record it under D-118.
- S-238: its state `Check your ACGME list first` should get a third way out, `Already on ACGME`, which sets byWord. Today the row names only a list read or `Not on ACGME`.
- D-28a (moved to 2.x) stays open. When the list read is connected, that row can let a read-back turn byWord into `filed`. This unit does not.

**Risks**

- Backup loss is the main risk. Both backup formats leave out filing states (exportCases.ts:78-89, workspaceBackup.ts:26-53) and restore writes only cases (about.tsx:474-484). A case with no state counts as ready (batch.ts:48). Without S-238, a restore puts every byWord case back in Ready to file, which causes the duplicates this item is meant to stop.
- Resetting the filing status store does the same thing. S-238 covers it.
- An older build reading a store that holds byWord fails its validator (filingStatus.ts:143-170) and shows the filing store as damaged. Testers must not go back a build.
- Missing one of the repeated `filed, submitted, changed` lists would offer a byWord case somewhere. A source test should fail on any new hand-written list.
- A mistaken byWord means the case is never filed. The way back must be on the case's own screen.
- This changes the filing state machine, so an adversarial review is needed.
- GAS2-S5-2 (one record per case) moves these states. Whichever lands second must carry byWord. Landing this first gives its migration the full list of states.

**Questions and defaults**

- Should a byWord case count when site or attending is missing? Default: yes. If no: imported cases without an attending column stay out of Progress until each one is edited.

**Close test:** Table test over every state and event: byWord never becomes submitted or filed, and recordTap refuses it. One byWord case is in none of Ready to file, Submit all, badge, reminder, To finish, Not filed. A byWord spinal case without attending adds 1 to Progress. Mock e2e: opening it loads no ACGME page. Backup and restore of 3 byWord cases gives 0 ready to file.

## S-352 · GAS2-S5-5b · Crisis page: one tap under the title goes to the step with the first drug dose

**Built 23 Dec 2026** (ledger row S-352). On an iPhone the button stays even where the dose would just fit: a spare button costs 64 pt, a missing one hides a dose.

Session 6b, size S.

On /or/crisis/[protocolId], one subtle button near the title scrolls to the first step that gives a drug dose, only when that step's detail is not fully on the first screen. Labels: mh 'Step 3: dantrolene', last 'Step 3: 20% lipid emulsion', anaphylaxis 'Step 2: epinephrine'. The other four 2.0 pages give no drug dose and get no button. A small map outside content/crises.ts holds step id and drug word. A plain View around each Step gives its position. Screen (components/ui/index.tsx) gains a scroll-to-top-of-node function beside useRevealInScreen. The tap scrolls, moves VoiceOver to the step heading, and does nothing else: no tick, no event, no stored value. Reduce Motion: no animation.

**Correction:** The scout first measures mh, last and anaphylaxis on both phone sizes; the close test names the pages and sizes where the button must show.

**Files**

- expo/app/(tabs)/or/crisis/[protocolId].tsx
- expo/components/ui/index.tsx
- expo/utils/crisisSteps.ts
- expo/tests/or-crisis-steps.test.ts
- scripts/flow-audit.js
- scripts/crisis-large-text-check.js

**Needs first**

- GAS2-S5-5a (same screen file, so not in the same round)
- A new ledger row

**Changes to other rows**

- No row closes. S-192 and S-199 stay blocked on GAS2-S4-4: this does not change the crisis list or the title that splits at the largest text.

**Risks**

- Count: 3 of 7 2.0 pages can show the button (mh, last, anaphylaxis). failed-airway, hemorrhage, hypoxia and arrest never do. Hemorrhage step 3 names calcium and arrest step 3 names drug timing, both without a dose.
- LAST step 2 names benzodiazepines without a dose, before the lipid in step 3. The rule must be 'first step that gives a drug dose', or the button points at step 2.
- I did not measure the first screen. The only record is the owner item: on an iPhone 17 Pro the MH first screen holds no dose. Whether LAST and anaphylaxis need the button on each phone is not confirmed.
- A button that appears after the page is drawn moves the steps under the finger. Measure and decide before the first paint. The saved contact line (line 320) and the timer footer load later and can change the answer, so decide again only while the page is still at its top. I have not confirmed that this works without a visible shift.
- Do not use the existing reveal function (components/ui/index.tsx, useRevealInScreen). It keeps the node as a target and scrolls again when the keyboard or footer changes, which would fight the dantrolene weight field.
- components/ui/index.tsx is the frame of most screens. The new function must do nothing unless called.
- Tests to respect: Calculate stays the one filled button (or-crisis-steps.test.ts:151), so the new one is subtle. '<Step' appears once and its surface string is pinned (lines 371-379), so the position wrapper goes outside Step. No haptics on crisis pages (line 226).
- Not confirmed: scroll and VoiceOver focus on a phone. They go on the owner's phone list.

**Questions and defaults**

- Where exactly: above or below the 'CRISIS REFERENCE · CALL FOR HELP' badge? Default: right after the badge and before the scope notice, so the safety line stays first.
- Should the six v1-only pages get the button too? Default: no. Choosing the first drug there is a clinical emphasis: high-spinal's first dose is succinylcholine with ketamine for an apneic patient, before ephedrine for hypotension. If wanted, ask an attending for the drug per page.
- Showing the button always on the three pages would remove the measuring and any shift. That is wider than what was approved, so the default stays 'only when the step is off the first screen'.

**Close test:** At 375x667, for mh, last and anaphylaxis: if the dose step is not fully in view the button shows, and one tap puts its heading and dose in view; if it is in view there is no button. The four other pages never show it. crisisStore has 0 writes after the tap. A test checks each drug word is in its step title and no earlier step has a drug dose. Button at least 48 px tall.

## S-353 · GAS2-S4-6-B · The import and the older log ask: are these already on ACGME?

Session 6b, size S.

After the list is read, the import asks "Are these already on ACGME?": Yes, all / No / Some. Nothing is preselected and Add stays off until answered. Some shows one switch per row, off at first. The button states the result: "Add 40: 25 on ACGME, 15 not". The same question comes before "Bring N older cases in" (OlderLog.tsx:38-48). Inside the case log's write queue, Gas saves the byWord states first, then the cases. A crash between the two leaves an unused state, never a case wrongly ready to file. A byWord case keeps its "confirm" note, and a tap still opens the confirm sheet, but it is not in To finish. The note after adding names both groups.

**Correction:** After s5-g with its CSV name fault fixed, and after S5-2d: one write per case.

**Files**

- expo/features/CaseImport.tsx (135-153)
- expo/features/log/OlderLog.tsx (38-48)
- expo/features/log/olderLogModel.ts
- expo/services/importCases.ts (new: states first, then cases)
- expo/content/acgme/caseImport.ts (no change to reading; 183-185 sets the confirm note)
- expo/tests/case-import.test.ts
- expo/tests/older-log.test.ts
- expo/tests/import-on-acgme.test.ts (new)

**Needs first**

- GAS2-S4-6-A

**Changes to other rows**

- No row closes. D-34 and D-34a (done) gain a question before Add. D-34b (PDF import, moved to 2.x) should reuse it.

**Risks**

- Correction to the owner item: an imported case does not become ready as soon as it is complete. Import always adds a confirm note (caseImport.ts:183-185), and needsReview keeps such a case out of Ready to file (batch.ts:24-26, 53). It becomes ready after the resident saves it on the confirm sheet (quickLogState.ts:224-226). The duplicate risk is real, one step later.
- Imported values can be defaults: age band `12 to <65 years`, ASA 2, life-threatening None (caseImport.ts:158-179). Progress from byWord cases alone can therefore be lower than ACGME's number. The totals sheet is the better number.
- Import skips only rows that match on date, age band, category, techniques and procedure (caseImport.ts:116-120). A case logged in Gas under other words can still be added twice.
- With Some, a forgotten switch leaves a case as not on ACGME. The counts on the button are the guard.
- Old v1 records may hold only a month. Their copies are dated the first of that month (migrate.ts:129).

**Close test:** Synthetic 5-row CSV: Add is off until an answer. Yes gives 5 byWord, 0 to finish, 0 ready. No gives today's result unchanged. Some with 2 switched on gives 2 byWord and 3 to finish. A failed second write leaves 0 new cases and 0 ready. The same holds for 3 older records. No identifier column reaches storage. Axe 0.

## S-354 · GAS2-S4-7-A · Starting totals: one counting rule, so no case counts twice

Session 6b, size M.

New pure module `progressRows`, worked out per minimum. No starting number for that minimum: every countable case adds 1, as today. With one: total = ACGME number + each countable Gas case that is (1) dated after the as-of date, or (2) dated on or before it, but read back as filed and submitted after the cutoff. The cutoff is the save time, or the end of the as-of day if that is earlier. Everything else dated on or before the as-of date adds 0, byWord cases included. Their word gives no time. `filed` keeps an optional `submittedAt`, which nextFiling drops today (filingStatus.ts:80-87). A v1 record with only a month counts if that month is after the as-of month. New store `gas:starting-totals:v1`, counts and dates only.

**Correction:** The sheet says to read the numbers and type them now.

**Files**

- expo/content/acgme/startingTotals.ts (new: type, validator, cutoff, progressRows)
- expo/content/cases.ts (deriveRequirements 198-228 stays the per-case arithmetic)
- expo/content/acgme/filingStatus.ts (optional submittedAt on filed and changed)
- expo/services/data.ts (new store, and in allStores 456-484)
- expo/app/(tabs)/log/index.tsx (67-70)
- expo/app/weekly-review.tsx (192)
- expo/app/(tabs)/today/index.tsx (300-310)
- expo/features/log/logView.ts (countMoves 24-53, countLine 74-92)
- expo/features/log/useCountLine.ts
- expo/features/log/Receipt.tsx (46-48)
- expo/content/acgme/exportCases.ts and expo/content/workspaceBackup.ts (add the totals to the backup, with S-238)
- expo/tests/starting-totals.test.ts (new)
- expo/tests/progress-fileable.test.ts
- expo/tests/filing-status.test.ts (81: the exact filed shape gains submittedAt)
- expo/tests/store-health.test.ts

**Needs first**

- GAS2-S4-6-A
- S-238 (backup format)
- S-240 (one header count and the open-cranium condition)

**Changes to other rows**

- D-88: Progress becomes ACGME's number on the as-of date plus fileable Gas cases that number cannot include. With no starting totals D-88 is unchanged. Record it under D-118.
- S-095 close test `Progress equals fileable cases (D-88)` becomes: Progress equals the starting number plus the fileable cases it does not cover; with no starting number, fileable cases only.
- The printable summary keeps its own count (ExportCases.tsx, LogNotices.tsx call deriveRequirements([], cases)). It lists each case under the counts, so ACGME's number must not be added there.

**Risks**

- WORKED EXAMPLE, Spinal, minimum 40. ACGME shows 31 on 21 Dec 2026, saved at 18:00. Gas holds seven spinal cases. A: imported, byWord, 3 Nov: 0. B: filed through Gas on 10 Dec: 0. C: finished, dated 18 Dec, not filed: 0 for now. D: byWord, dated 22 Dec: 1. E: finished, 22 Dec: 1. F: finished, 23 Dec: 1. G: 23 Dec, no attending: 0 (D-88). Shown: 31 + 3 = 34 of 40. On 23 Dec Gas files C and reads it back: 31 + 4 = 35. Filing E later changes nothing. Adding all finished cases to 31 would give 37, which counts A and B twice.
- Part (2) of the rule goes a little past the owner item, which speaks only of dates. Without it, a case logged late and then filed through Gas would never show until the totals are typed again.
- The rule errs low, never double. A case dated on or before the as-of date that the resident types into ACGME by hand afterwards stays out until the totals are updated. So does a case dated the as-of day itself, until Gas files it.
- Filed records saved before this change have no submittedAt. They are treated as inside ACGME's number.
- The rule must not use filedAt. filedAt is the time of the list read (filingStatus.ts:84), so a case submitted before the totals were read and confirmed after them would count twice.
- All callers must switch in one commit, or Today, Log, Weekly review and the save message will disagree.
- New store: any new Store must be in allStores (store-health.test.ts:15). It holds no patient data (D-07).

**Questions and defaults**

- Should a finished case dated on or before the as-of date join once Gas files it? Default: yes, part (2) of the rule. If no: the rule is date only, and late cases show only after the totals are updated.

**Close test:** The seven-case example gives 34, then 35 after C is filed, then 35 after E is filed. A test sweep over date, state and submit time never counts a case on both sides. With no totals, all 15 rows equal deriveRequirements today. A partly filled sheet changes only the filled rows. Log, Today, Weekly review and the save message give the same number.

## S-355 · GAS2-S4-7-B · The sheet 'Totals ACGME shows today' and the line on each Progress row

Session 6b, size M.

One optional sheet, opened from Progress: one number per minimum (15 rows) and an as-of date, today by default and never later. Blank means not given; 0 means zero. Whole numbers only. A nested row above its parent is refused (rules.v1.json parents). Update and Clear are in the same sheet. Each filled row reads "31 from ACGME on 21 Dec + 4 in Gas". One line above the rows names finished cases still waiting: "1 case dated on or before 21 Dec joins when it is filed." "This year" becomes "in Gas this year", because ACGME's number has no year split. Pace, forecast and targets use the combined number; paceRows does not change. The caption stops saying all counts are Gas's own.

**Correction:** When a nested number is typed and its parent is blank, ask for the parent before saving.

**Files**

- expo/features/log/StartingTotalsSheet.tsx (new)
- expo/app/(tabs)/log/index.tsx (200-202 caption, 226-243, 244-266 rows, 267-277 intracerebral line, 290-309 paceLine)
- expo/content/acgme/startingTotals.ts (the words of each line)
- expo/content/acgme/pace.ts (read only; 41-88 takes any completed count)
- expo/tests/starting-totals.test.ts
- expo/tests/pace.test.ts
- expo/tests/acgme-copy.test.ts (read only: banned claims)

**Needs first**

- GAS2-S4-7-A
- S-240

**Changes to other rows**

- S-095 (U6.3): a deficit is the target minus the combined number. Land this unit and S-245 first, or the guidance lists false deficits for a CA-2 or CA-3. The workday-gap line (K-36a) uses only case dates in Gas, so totals do not change it.
- S-096 (U6.4): each bar takes two values, from ACGME and in Gas, plus the minimum. The year heatmap shows only days with cases in Gas and says so; starting totals have no dates.
- U6.5 milestones: saving or changing totals must not show `Minimum met`. Only a newly logged case may. `100th case` counts cases in Gas.
- S-240: with a starting intracerebral number, Gas cannot know how many were open. The row must say to check the open majority on ACGME rather than show Met.

**Risks**

- Not confirmed: that ACGME shows one number for each of these 15 minimums, under names a resident can match. No session has seen the live site (D-31, D-73). Hence blanks are allowed.
- Not confirmed: how ACGME counts a combined spinal-epidural (D-02a). Gas counts it as both. The starting number follows ACGME, so the two parts can use different counting.
- A typing mistake changes pace on every screen. The sheet should show each minimum beside its field.
- 15 number fields is a long form at the largest text size. It needs a check at AX5.
- Totals go out of date in silence. The as-of date must show on every filled row.
- Session load: session 6 already has seven units and D-118 adds five items; the program allows eight units a session (section 4.2). One builder can take S4-6 A and B, another S4-7 A and B. S4-7 must stay before U6.3.
- D-118, which records the owner's approval, is in ops/DECISIONS.md but was not committed when I read it.
- This plan is from reading the code only. I ran no tests and no app.

**Questions and defaults**

- Should Gas ask for new totals once they are old? Default: no reminder; the date on each row is enough. If yes: one quiet line after 90 days, in U6.4.

**Close test:** Synthetic CA-3 with an empty Gas log: 15 of 15 rows are behind before; with totals at or above the expected count, 0 are behind. The spinal row reads "31 from ACGME on 21 Dec + 4 in Gas". A nested number above its parent, a decimal and a future date are refused. Clear restores today's rows exactly. Axe 0; nothing cut at 3.571 text scale on the SE.

## S-356 · GAS2-S5-2e · One set of details per case, so the case page, log and To finish always agree

Session 7a, size M.

After unit c a record still holds two copies of the ACGME details: the preparation's and the log entry's. Join them. The log entry wins at migration, and a different value from the preparation is kept in the case history. Edits on the Log tab, the case page, Weekly review and Wrap up then change the same details. Open questions (ASA class, age band) sit on the case, so one rule says what is still owed on every screen. 'To finish', Ready to file and the case page use that rule. Restore no longer needs to compare two copies for a case deleted after this change; older Trash entries keep the present check.

**Correction:** Not needed by S-240 or the Progress fix. Repeat the kill tests after it.

**Files**

- expo/services/caseRecords.ts
- expo/services/caseRecordsMigrate.ts
- expo/services/logTrash.ts
- expo/content/caseNow.ts
- expo/content/caseWorkspace.ts
- expo/content/todayCases.ts
- expo/content/weeklyReview.ts
- expo/content/cases.ts
- expo/content/acgme/trash.ts
- expo/content/acgme/batch.ts
- expo/features/log/logListsModel.ts
- expo/features/log/quickLogState.ts
- expo/features/log/toFinish.ts
- expo/features/review/FinishChips.tsx
- expo/tests/to-finish.test.ts
- expo/tests/progress-fileable.test.ts

**Needs first**

- GAS2-S5-2d
- New row for the Progress fault below, decided first

**Changes to other rows**

- S-303: s5-g closes it by joining two lists (preparations and log entries). Here the two lists become one rule.
- S-322: not closed, but the older airway and line words now have a place on the case that saving does not clear.
- S-240: not closed; it must read the joined details, so build it after this unit.

**Risks**

- Fault found and run at HEAD: a case logged with the ASA question unanswered counts in Progress (countsTowardProgress is true) though it still owes 'ASA class' and cannot be filed. That goes against D-88. cases.ts:161-163 looks only at the log entry, which holds a placeholder. It needs its own row; fixing it can lower a count.
- The migration itself must not change any count. Do the Progress fix as a separate, visible change.
- A case page may show a different value after the update, where the two copies differed.
- A filed case compares its details with the filing receipt. Joining must not turn a filed case into 'changed'; the log entry winning avoids this.
- Widest change to rules of the five build units. It can move to session 7 without harm: units c and d already fix the lost-case faults.

**Questions and defaults**

- Should this wait for session 7 if session 6 is full? Default: yes, it is the one build unit that can wait.

**Close test:** A synthetic year with 40 differing pairs migrates with Progress, Ready to file and filed counts unchanged and every replaced value in the case history. An edit from any of the four screens shows on all of them. Today, Log and Weekly review give the same To finish list. No filed case reads changed. npm run check green.

## S-357 · GAS2-S4-8a · Reading ACGME's page again keeps the resident's tick and never picks between two same names

Session 7b, size S.

Fill script (fillScript.ts:194-216). (1) Checkbox field: when the form lacks one of Gas's words, tick the words it has and untick nothing. When every word is offered, keep today's exact rule. (2) Select: if two options read the same, keep the resident's choice when its text matches; otherwise choose nothing and report the field as to set. Match card (matchCard.ts:84-98): name the missing word and what the page holds. Submit rules stay as they are. The mock form (tests/mock-acgme/pages.ts:13-19, server.ts:43-47) gains optional synthetic page words and a repeated attending, so tests can show both faults.

**Correction:** After S-246. On the first fill of a page, clear the field when the name is listed twice; keep a choice only on a later read. The mock gets a page that starts with one duplicate selected.

**Files**

- expo/content/acgme/fillScript.ts
- expo/content/acgme/matchCard.ts
- expo/tests/mock-acgme/pages.ts
- expo/tests/mock-acgme/server.ts
- expo/tests/match-card.test.ts
- expo/tests/fill-policy.test.ts
- expo/tests/e2e/filing.e2e.ts

**Changes to other rows**

- S-329, first half only; it stays open until GAS2-S4-8c. Its cause needs correcting. I ran the real fill script in headless Chromium on the mock HTML (no server, no live site). With one missing word, the second read UNTICKS the resident's box, so the row stays 'to set'. It becomes 'to check' only when another Gas word was offered.
- New row needed: with two identical attending names, the script picks the last one (fillScript.ts:203 has no break). In my run the resident's index 2 became index 3 and the card still said match.

**Risks**

- Must stay exact: matchCard's same() (matchCard.ts:38-42), the submit script's second read (submitGate.ts:48-55), and the guards on host, path and password field.
- A box Gas ticked for an older version of the case can stay ticked while a word is missing. It must show as to check, never as a match.
- The live form's words and duplicates are unknown until D-31. fieldmap.v1.json:8 says verified false.
- This script is safety code, so an independent reviewer is mandatory.

**Close test:** Mock e2e, failing before the change. Missing word, resident ticks Access A, read again: A is still ticked, card not ready, 0 submits. All words offered plus one extra tick: the extra is cleared. Two identical attendings: Gas selects neither; the resident's pick survives a second read at the same index. Existing filing e2e and fill-policy tests pass unchanged.

## S-358 · GAS2-S4-8b · Remembered ACGME spellings: pair rules, one store on the phone, one safe case write

**Built 23 Dec 2026** (ledger row). Its own write, not `editCaseFields`. No screen offers it until S-360.

Session 7b, size M.

New pure module spelling.ts. A pair is field, Gas word, ACGME word. Five fields only: site, attending, airwayTechnique, vascularAccess, monitoring. An offer needs a Gas word the form lacks and a value read from the page. A pair is remembered only for one missing word against one page value; otherwise the change is for this case only. A name listed twice is never offered. A newer pair replaces older ones leading to the same word. New store gas:acgme-spellings:v1, listed in allStores. New service in workspaceLog.ts writes the word to the case page and log through editCaseFields (workspaceLog.ts:110), or to the log alone when the case has no page. It rechecks both inside the write.

**Files**

- expo/content/acgme/spelling.ts (new)
- expo/services/workspaceLog.ts
- expo/services/data.ts
- expo/tests/acgme-spelling.test.ts (new)
- ops/adr/ADR-001-acgme-filing.md
- ops/THREAT-MODEL.md

**Needs first**

- GAS2-S5-2 (session 6 changes how cases are stored; build on its final write path)
- GAS2-S4-6 (session 6 adds a filing state; this write must refuse it too)

**Risks**

- Never write to a submitted, filed or changed case. currentFilings.ts:24-30 recomputes the hash, so a new word would show a filed case as changed.
- Write the ACGME word into the case; do not translate only at fill time. Otherwise the receipt hash (filingAttempt.ts:63) would differ from the case and every such filing would read as changed.
- D-07: attending names are staff names, which attendingPrefs.ts:4-5 already keeps under ADR-002 section 4. Store only tapped pairs, never the program's whole list. Never pair Case ID or a date.
- The threat-model row must not reuse T22, which U7.3 has reserved.
- Pairs stay out of the backup, like the learned ACGME pages. Losing them costs one tap each. U8.3 should record this choice.

**Close test:** Unit tests: 1 to 1 is remembered; 2 to 1 and 1 to 2 are not; a duplicate, blank or non-listed field gives no offer. A write to a submitted, filed, changed or sample case, or one edited meanwhile, changes nothing. Case page and log hold the same word. minimumsCountedBy and caseProblems give the same result before and after (D-88). A failed write leaves case and pairs unchanged.

## S-359 · GAS2-S4-8d · An attending's notes and checklists still open after the name takes ACGME's spelling

**Built 23 Dec 2026** (ledger row S-359). Nothing shows until S-360: no screen makes a pair yet.

Session 7b, size S.

Three lookups match an attending or site by its text: saved preferences (attendingPrefs.ts:24-30), checklist versions (checklistVersions.ts:236-254) and the source line on a preference item (caseBasis.ts:48-54). Give them one shared helper that treats the two sides of a remembered pair as the same name. Pickers that use knownValues (quickLog.ts:402) offer ACGME's spelling once and hide the paired old one. Stored preferences, checklists and older cases are not rewritten. U7.3's attending card uses the same helper.

**Correction:** Before S4-8c, or an attending's notes seem to vanish. Before U7.3.

**Files**

- expo/content/acgme/spelling.ts
- expo/content/attendingPrefs.ts
- expo/content/checklistVersions.ts
- expo/content/caseBasis.ts
- expo/content/acgme/quickLog.ts
- expo/content/casePrep.ts
- expo/features/case/CasePage.tsx
- expo/app/case-plan.tsx
- expo/features/case/AddToThisCase.tsx
- expo/tests/acgme-spelling.test.ts

**Needs first**

- GAS2-S4-8b

**Changes to other rows**

- U7.3 (F-09, F-09a, K-24) is changed, not closed: its card must look names up through this helper. Build this unit first.

**Risks**

- Two old names paired to one ACGME name would share preferences. That is right for one person typed two ways and wrong if the pair was a mistake; Forget must undo it.
- Without this unit, a renamed attending's saved preferences seem to vanish, though they are still stored.
- Calendar suggestions (scheduleFeeds.ts:251-266) return a logged spelling. An old one may still appear; the pair corrects it at filing.
- File lists overlap with U7.3, so the two cannot share a round.

**Close test:** Unit tests: preferences and a checklist version saved under Dr Smith open for a case now spelled Smith, John after the pair, and do not open without it. Pickers list the person once. An unpaired name behaves exactly as before. Older stored records are byte-identical after the tap.

## S-360 · GAS2-S4-8c · Match card: Use ACGME's spelling, in one tap, and the next case fills with it

Session 7b, size M.

On a row with an offer, the card shows both words and one button, Use ACGME's spelling. The tap writes the case, saves the pair, then fills and reads the page again by itself. The old card is never edited into a match. When a ready case opens, remembered pairs are written into it before the first fill. The card then shows an unfolded line: 'ACGME's spelling: Main Operating Room, for Main OR'. If the form no longer offers a remembered word, the card stops as today. A Forget remembered spellings button asks first. If the pair cannot be saved, the case keeps the word and the screen says it was not remembered. The simulator mock can start with differing names.

**Correction:** Submit all stops once at each case whose word was replaced (D-72 covers only entries the resident has reviewed). Adversarial review, mock only.

**Files**

- expo/app/file/[id].tsx
- expo/features/filing/MatchCardView.tsx
- expo/features/filing/confirmForget.ts
- expo/content/acgme/filingFlow.ts
- expo/content/acgme/matchCard.ts
- expo/scripts/mock-acgme-serve.ts
- expo/tests/file-screen.test.ts
- expo/tests/filing-flow.test.ts
- expo/tests/e2e/filing-spelling.e2e.ts (new)
- ops/guides/TESTFLIGHT-REVIEW.md (path not confirmed)

**Needs first**

- GAS2-S4-8a
- GAS2-S4-8b
- GAS2-S4-8d (same build, so notes for an attending do not disappear)

**Changes to other rows**

- S-329: closes it. Instead of a tick alone settling the row, the resident ticks, reads again and taps once, so an accidental tick cannot open Submit.

**Risks**

- After a pair is used, prove again: every field read from the page equals the case exactly; Case ID matches; the submit script's second read agrees; the receipt hash equals the saved case; filed comes only from the ACGME list.
- The list read cannot prove the site or attending. findOnList (filingStatus.ts:113-141) checks Case ID, date and case number only. The two form reads before Submit are the only proof.
- A short name such as Smith can mean two people. Matching rows are folded (MatchCardView.tsx:88-94), so the replaced name must show unfolded.
- The tap must never submit or restart a stopped Submit all (filingRun.ts:100-108).
- Hold the first fill until the pair is written, or the card goes stale (cardMatches).
- Adversarial review is mandatory. Mock only; the live form stays unproved until D-31.

**Questions and defaults**

- Where: Submit all. A later case uses a remembered attending spelling and nobody looks at its card. Choices: (a) carry on and name the replaced words in the final report; (b) stop once at each such case. Recommended: (a), because the resident made the pair. If nothing is decided: (a).
- Where: match card. The form has no box at all for Gas's word, so there is nothing to tick. Choices: (a) Submit stays shut until the word is removed from the case; (b) add a Leave this out on ACGME button. The approval does not cover (b). I found no field for editing these words after logging, so (a) may be a dead end. If nothing is decided: (a), with a new ledger row.

**Close test:** Mock e2e. Differing site, attending and line word: Submit absent before the tap; after it all fields match, 1 submit, filed only after the list read, status not changed. Second case with the old words fills with 0 spelling taps and shows the line. Removed option: stops, 0 submits. Tick without the tap: Submit stays absent. Lead repeats it in the simulator web view on the mock host.

## S-361 · GAS2-S5-4 · Drug pages: one row per use in the dose card, cut only at semicolons in the text

**Built 23 Dec 2026.** 38 drug pages, 84 rows; every dose word for word as before (ledger row S-361). Not looked at on an iPhone.

Session 7b, size M.

In DrugDetail's dose card, the v1 dose line (DrugDetail.tsx:219) becomes rows on 40 of 68 pages. A pure function cuts with clauses() (content/bodyLines.ts:86, outside brackets only) and follows a reviewed table of which clauses open a row. A clause that limits or continues the one before stays in its row, joined by '; ' as written. A page not in the table keeps its sentence. Where a row starts with 'Use:', the use sits left and the rest right; otherwise the row is full width, words in their order. At accessibility sizes the two stack. The first-dose chip stays in the row that holds it. Label text, maximum, warnings, sources and 'Add dose to notes' do not change.

**Correction:** First round of 7b, one builder with S-335, before U7.1. Epinephrine keeps its sentence until S-152 is answered: 39 pages change, not 40. Whoever sorts the clauses is not the reviewer.

**Files**

- expo/features/DoseLine.tsx
- expo/features/DrugDetail.tsx
- expo/features/drugPage.ts
- expo/features/doseRows.ts (new: the function and the reviewed table)
- expo/tests/dose-rows.test.ts (new)
- expo/tests/drug-page.test.ts
- expo/tests/design-review-fixes.test.ts

**Needs first**

- A new ledger row
- U7.1 (session 7) if built: it adds a per-weight product to dose lines and must work with rows
- S-335 is best done first: 'post-tetanic count ≥ / 1' is in a sugammadex row

**Changes to other rows**

- No row closes. S-153 points 3 and 11 (gap before a semicolon after the chip; first dose larger than the others) change on the 40 pages; re-check them there.
- S-152 stays blocked. Epinephrine 'Bolus: 10–20 mcg IV' (not verified) becomes a row of its own, so the attending's ruling matters more.
- design-review-fixes.test.ts:116-141 ('one DoseLine', 'never split') and drug-page.test.ts:284 (the pinned DoseLine line) change by the section 4.4 table. The invariant kept: every word in order, one focal number at most. The DoseLine.tsx:17 comment ('never split at its semicolons') changes too.

**Risks**

- COUNT (68 pages, 67 with a v1 dose; drug-27 has none). 61 have a semicolon outside brackets. 35 can be cut at every one, 5 at some, 21 at none. 6 have no such semicolon. The 40 changed pages give 90 rows, 74 of them with a 'Use:' start.
- CUT AT SOME (5). Ketamine: '1–2 mg/kg IV; 4–6 mg/kg IM (induction)' stays one row, or the IV dose loses '(induction)'. Midazolam: 'total above 5 mg (3.5 mg at 60+) usually unnecessary' stays with Sedation. Lidocaine IV: 'Repeat:' stays with VF/pVT. Magnesium: 'Pre-eclampsia: same' stays with Eclampsia. Dantrolene: 'repeat q5–10min' and 'max 10 mg/kg' stay with MH treatment.
- NOT CUT, a warning or limit would leave its dose: neostigmine ('always with an anticholinergic' opens the first clause and covers both depths; the last clause holds the maximum), flumazenil ('max 1 mg per course'), scopolamine ('not for cesarean delivery'), protamine (no more than 50 mg over 10 min), gabapentin ('avoid with a preoperative sustained-release opioid'), clevidipine (≤ 16, up to 32 mg/h, ≤ 1000 mL per 24 h), Intralipid ('max 12 mL/kg'), vasopressin ('the 1–4 unit bolus is not in the label'), hydralazine (the label's higher dose).
- NOT CUT, a condition would leave its dose: ketorolac ('≥ 65 y, < 50 kg or renal impairment: half doses' changes both doses before it), acetaminophen ('15-min infusion, at least 4 h apart' covers both weight bands), dexmedetomidine (the 'Infusion' clause also holds the whole ICU sedation regimen after a full stop).
- NOT CUT, the second part only continues the first: ephedrine, ondansetron, droperidol, nicardipine, adenosine, metoprolol, promethazine, desmopressin, sodium bicarbonate.
- A colon rule alone is unsafe: it would open rows at 'Repeat:', 'Pre-eclampsia: same' and the ketorolac half-dose clause. Use the reviewed table.
- Semicolons inside brackets are never cut: desflurane, isoflurane, nitroprusside, scopolamine.
- Some later rows never state a route, because the first clause gives it: rocuronium RSI and Maintenance, vecuronium and pancuronium Maintenance. No word may be added, so accept this or keep those three whole.
- Ipratropium's chip is in its second row ('Neb: 0.5 mg'), not the first. The other pages with a chip keep it in the first row (checked by script). Later rows must draw no second large number.
- The label dose text has a semicolon on 8 pages and ketorolac's maximum has one. They are sentences with limits; leave them whole.
- 'Use left, amount right' cannot hold for 16 rows such as propofol '25–75 mcg/kg/min (sedation)' without moving words. They stay full width.
- TIMING: the program says no feature unit starts after session 7, and proof 2 (session 8) covers screens changed in sessions 6 and 7. D-118 puts this in session 9, after that proof.
- My sorting of clauses is a reading of the text, not a clinical review. Not confirmed: row heights, wrapping at iPhone SE width, VoiceOver.

**Questions and defaults**

- Build it in session 9 as approved, or in session 7 before the freeze, so proof 2 and the store screenshots cover it? D-118 lets a lead move a unit later, not earlier. Default: session 9, first unit, before U9.1, with the drug-page checks run again.
- Is it accepted that 21 pages with a semicolon keep their sentence? Default: yes, because cutting them would part a dose from its limit, warning or condition, or only cut off a continuation.
- Should the clause table join the numbered 'Final attending review' list? Default: yes, as one item, with nothing marked reviewed.
- Rocuronium, vecuronium and pancuronium: rows with no route in the later rows, or the whole sentence? Default: rows, since the words are the same as today.

**Close test:** A test over all 68 pages: rows joined with '; ' equal the dose string, 0 differences; exactly 40 pages have rows, 90 in all; the 21 named pages stay one sentence; each bold number matches today's; one chip at most per v1 line. Content hash and parity pass unedited. Sugammadex shows 3 rows at 375 px. dynamic-type-check at 3.571 exits 0 on drug-17 and rx-dantrolene. 'Add dose to notes' output unchanged.

## What the critic found

| Unit | Problem | Fix |
|---|---|---|
| GAS2-S5-1 | The dependency on S-338 is too narrow. The check misses more names than the 'name after the age' case. Saving on every exit would write those names to storage, with no review by the resident. That breaks D-07. | Add a stricter rule for this slot only. Before saving, mask every word that Gas's own word lists do not know. Losing a word in a recovery copy is acceptable. If that is refused, save only when S-338's new held-out set shows 0 misses for the forms above. Record any accepted miss in the threat row and tell the owner. |
| GAS2-S5-1 | The close test cannot be passed honestly as written, and it does not say which name set it uses. | Name the set: the one written for S-338, plus names after 'for', 'LAST, FIRST' after the age, and a name on its own line. List each excluded form in the test. |
| GAS2-S5-1 | It does not save the draft when the sheet is not on screen. | Let the root layout also save the held drafts on exit, through the same check. Add this path to the simulator test: type, Crisis, Home, kill, reopen. |
| GAS2-S5-1 | One slot can lose a note. | Key the slot by 'into', or state that the newest note replaces the older one and test it. |
| GAS2-S5-2a | The plan puts the backup work (S-238) after the migration. It should come before it. | Build S-238 first. The backup format is keyed by case label, so it does not depend on how cases are stored. The tester's safety copy must come from the build they already have. So either ship S-238 in a TestFlight build before the migration build, or tell testers to keep the raw export as well. |
| GAS2-S5-2a | The state list is not fixed before the store is built. Three units change the filing state type separately. | ADR-007 defines all of them. S5-2c's validator accepts all of them from the first day, even before a screen uses them. Then S4-6-A can safely come after the migration. |
| GAS2-S5-2a | Two plans contradict each other on order. | S-240 does not need S5-2e. The wrong header and the open-cranium line read only the v1 store ('data' in expo/app/(tabs)/log/index.tsx, header and last paragraph of Progress). Build S-240 without waiting. Put S4-6 after S5-2f, with its state already allowed by the validator. |
| GAS2-S5-2b | Seed code inside the app also uses the old keys. The plan's search covers scripts/ only. | Add devScenes.ts and these tests to the file list of S5-2c. Each view must keep key, raw and recoverWith working. Add a check that the demo scene loads on a phone that has already migrated. |
| GAS2-S5-2c | One record with one Trash state cannot hold a case that is in the log and in Trash under the same label. | Let a record hold a live log entry and a deleted copy at once, or migrate the Trash copy as its own record. Add both cases to the migration test: identical copies and different copies. |
| GAS2-S5-2c | The load cost could get worse, and the close test has no limit for it. | Set the limit in S5-2c: first content with 1,000 cases no slower than session 5's number, on the simulator. Stop before S5-2d if it fails. |
| GAS2-S5-2c | A half-finished store change could reach testers. | Keep S5-2c, S5-2d and S5-2f on the session branch. Do not move main and do not make a TestFlight build until S5-2f passes. |
| GAS2-S5-2d | It shares files with s5-g, S5-1 and S4-6-A. It cannot run beside any of them. | Run it alone in its round, after s5-g and S5-1 are committed. |
| GAS2-S5-2e | The Progress fault it names is real today and should not wait for this unit. It breaks D-88. | Add its own row now. Fix it with S-240 in one counting unit. Pass the review list into countsTowardProgress. Say in the build notes that a count may go down. Move S5-2e itself to session 7. |
| GAS2-S5-2f | The expected e2e number is not the recorded one. | Take the number from the START check of the session and write that into the close tests. |
| GAS2-S4-6-A | It does not list s5-g as a dependency, and it would write a second helper for the same job. | Land s5-g first. Extend isSent or add one sibling to it. Rewrite the file list from the code after s5-g. |
| GAS2-S4-6-A | Weaker proof would count more than stronger proof. | Decide both together. Default: a case read from the ACGME list counts in the same way as a byWord case. Record it under D-118 next to D-88. |
| GAS2-S4-6-B | It does not list s5-g as a dependency. s5-g still has an open privacy fault in the same reader. | Add s5-g, fixed and applied, as a hard dependency. Rebuild on its reader. |
| GAS2-S4-6-B | Its two-step save is out of date if it lands after the new store. | Build it after S5-2d and use the one 'change this case' write. The failure test stays the same. |
| GAS2-S4-7-A | I tried to make a case count twice and did not find a way, apart from a wrong as-of date typed by the resident. The rule is sound but strict. | Keep the rule. Say on the sheet: 'Read the numbers and type them now.' Allow submittedAt in the validator as part of S5-2c. |
| GAS2-S4-7-B | A partly filled sheet can show a child count above its parent. | When a child is typed and its parent is blank, ask for the parent before saving. Add this to the close test. |
| GAS2-S4-8a | The 'keep the resident's choice' rule cannot tell a choice from a value the page already held. | On the first fill of a page load, clear the field when the name is listed twice. Keep a choice only on a later read. Add a mock page that starts with one duplicate already selected. |
| GAS2-S4-8c | The recommended Submit all behaviour breaks D-72. | Make (b) the default: stop once at each case whose word was replaced. Or show all replacements before the run starts and submit only after a tap there. Choice (a) needs the owner's yes, because D-118 does not cover it. |
| GAS2-S4-8c | Files overlap with S-246 and with session 7's attending card work. | Order: S-246, S4-8a, S4-8b, S4-8d, S4-8c, then U7.3. One filing unit per round. Note that U7.3 already plans to use number T22, so take the next free number for new threat rows. |
| GAS2-S5-5a | It misses its real dependency. s5-h edits both crisis pages. | Land s5-h first. Then S-237, S5-5a and S5-5b, one after another, because all of them edit the 2.0 crisis page. |
| GAS2-S5-5a | The optional change to the shared highlighter would reach every drug page. | Keep this unit to the two crisis pages. Fix the '/hr' part with S-335, tested over all drug and checklist text. Look at the muted unit in OR-dim: here the unit is as important as the number. |
| GAS2-S5-5b | The close test can pass when nothing was built. | The scout measures mh, last and anaphylaxis on both phone sizes first. The close test then names the pages and sizes where the button must appear. mh at 375x667 must be one of them, if the measurement confirms it. |
| GAS2-S5-4 | It puts a dose that waits for an attending on a line of its own. | Leave epinephrine out of the reviewed table until S-152 is answered. Then 39 pages change, not 40. Update the counts in the test. |
| GAS2-S5-4 | Session 9 comes after the last proof session, so this change would miss proof 2. | Ask the owner for one word to build it in session 7. If there is no answer: session 9, first round, alone, before the store screenshots, with all 68 drug pages checked again. The person who sorts the clauses must not be the person who reviews them. |
| Sessions 6 and 7 (load) | The approved work does not fit the program. | Split session 6 into 6a (store) and 6b (counting and ACGME state), and session 7 into 7a and 7b. That is two more sessions. Tell the owner plainly. If he does not want them, cut U6.1, U6.2, U6.5, U6.7 and S5-2e to 2.1 first. |
| Not confirmed | Some claims I could not check. | Keep these as open points in the ledger rows. Do not write them as done. |

## Never in one round

s5-g with s5-h (logQuestions.ts) · s5-h with s4-t1 (components/ui/index.tsx) · s5-h, S-237, S-350 and S-352 (crisis page) · S-346 with S-348 (app/_layout.tsx) · S-351 with S-240 (counting) · S-355, U6.3 and U6.4 (Log screen) · S-359 with U7.3 (attending lookups).
