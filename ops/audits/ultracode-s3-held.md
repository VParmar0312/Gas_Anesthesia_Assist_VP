# UltraCode session 3: U3.2 and U3.3, held at the second sitting and applied in the third

Status (21 Dec 2026): both applied (U3.2 in 716ee6c, gated 9830b56; U3.3 in fca9c24 after a third pass, gated 00d85bb); nothing here waits. The scratch patches are superseded; the numbers below are from the held worktrees, not the applied commits (applied: 1,985 tests and e2e 21 after U3.3).

Written 20 Dec 2026 at the session 3 end. The patches named here are on the owner's Mac only (`scratch/`, git-ignored);
this file holds what a pick-up needs if they are gone: what each unit does, why it was not applied, and the exact fixes.

## U3.2 (S-082), applied in 716ee6c

Patch: `scratch/ultracode/s3/patch/u3-2-final.patch` (15 files). Built in three passes; the design critic passed; the
last adversarial review asks one fix. In its worktree: `npm run check` 1,950 tests, every capture route 9/9 controls
and 24/30 words (ENFORCED), flow-audit 27/27, review-journeys 17 OK.

What it does: a day row Yesterday, Today and a third chip (Tomorrow by default, as before; the kept day by `dayTitle`;
or Other day) that opens Tomorrow plus the seven days before yesterday; the example "Try lap chole" as the field's
placeholder; Suggestions as a neutral chip shown once text is typed (always when adding to a case); Starters inside
More options; on iOS the system paste control (expo-clipboard `ClipboardPasteButton`, already in the binary), elsewhere
a Paste text button with a 44 x 44 pt target; pasted text goes through the on-device identifier check. Owner item
GAS2-S3-1 records the budget choices and the empty board sheet without More options.

Fix (applied in 716ee6c: overnight-audit waits for When: Yesterday pressed; negative check scratch/ultracode/s3/gate/u32-overnight-neg.log): in `scripts/overnight-audit.js` take main's version (it waits for "When: Thu 31 Dec", f54d797)
and make the across-midnight step wait for the Yesterday chip pressed (`getByRole("button", { name: "When: Yesterday",
exact: true, pressed: true })`), so the deliberate pick is still guarded; check that it fails when the pin is dropped.

## U3.3 (S-005, S-102), applied in fca9c24 after a third pass

Patches: `scratch/ultracode/s3/patch/u3-3.patch` and `u3-3-sheetbar.patch` (the side patch changes
`features/CaseEditorSheet.tsx`, so apply it after U3.2). Two rebuilds. In its worktree: `npm run check` 1,956, e2e
18/18 (new: an edited filed case files nothing and leaves Ready to file), journeys 18 OK (Logger 21 taps; Log and file
now to `/file/<id>` in 1 tap).

What it does: every confirm row reopens its question (S-102); Log and file now beside Log when filing is possible;
a logged case can be edited; an edited filed case is "changed since filing" with one line on how to edit it on ACGME
and never re-enters Ready to file or Submit all; an animated count line; a reopened question keeps the case's own
values picked and marks those still suggested.

Fixes (as applied in fca9c24: a keyed ActionList in FinishCase, tests/log-flow.test.ts 'third fix pass'; setup buttons grouped; one-line status in the changed log sheet; no autofocus box on Cancel; one route per destination; the remaining critic copy item became S-168, fixed in 6ca4299):

- Review: expo/features/case/FinishCase.tsx (with Details.tsx ActionList and CasePage.tsx): 'Add to this case' and 'History and delete' used to be stable sibling Details in CasePage. They now render inside FinishCase's two status branches. The sent branch returns [StatusRow, ActionList, sheet] and the other branch returns [Heading, cond, ActionList, sheet], so ActionList sits at index 1 in one and index 2 in the other, with no key. When a case goes from ready/logged to submitted, filed or changed while its page is mounted, ActionList and every opened fold remount. That loses the `opened` state and any unsaved draft, for example a typed but unadded 'An item of your own' in AddToThisCase (useState item). This breaks the contract that Details states ('Keep drafts mounted once opened') and that the new ActionList doc repeats ('As Details, a fold stays mounted once opened, so a draft in it survives closing it'). The patch's own path triggers it: a case page with a fold draft, then 'Log and file now', /file/<id> pushed over the still-mounted case page, Submit (status submitted), then back, and the draft and fold are gone. Fix: render the ActionList (and the sheet) at one stable place, e.g. `<ActionList key="log-actions" .../>` and `{sheet}` with stable keys in both branches (keyed children in the top-level fragment reconcile across positions), or hoist the ActionList out of the status branch. Add a test that fails on the current code: a source pin that FinishCase renders ActionList once, or keyed the same in both branches.
- Critic: Hierarchy (3), changed-case page (after-fix2-sheetbar/changed-case-page__*): the grouped list (Edit the log entry / Add to this case / History and delete) now sits directly under three full-width bordered buttons (Add the room setup, Setup tools and reading, Plan and notes), so the page shows two list styles one after the other, and the sticky teal 'Open the case log' competes with the 'Edit the log entry' row. Put the three setup buttons into one grouped surface with hairline rows, the same as the log group, so 'Open the case log' is the only filled control.
- Critic: Density (3), changed log sheet (changed-log-sheet__se__light/dark): on SE, about 7 lines of status text (the 3-line 'Changed since filing' explanation plus the 3-line 'Counts toward' line) come before the first field, so only Date, Year and Age band show above the fold. The case page already gives the full ACGME explanation. In the sheet, cut it to one line under the amber heading (for example 'Edit it on ACGME to match'), keeping one statement of how to edit on ACGME per ADR-001.
- Critic: Native feel (3), sheet bar (log-sheet__se__light, log-sheet__se__dark, log-sheet__promax__dark): Cancel opens with a thick teal focus box, but on the changed log sheet it is plain text. The same bar shows three control styles (boxed Cancel, plain Expand, tinted Crisis), and Cancel looks like a bordered primary. Stop autofocusing Cancel when the sheet opens, or show its focus ring only for keyboard focus (focus-visible), so Cancel and Expand look the same in every sheet.
- Critic: Copy (3), changed-case page: the sticky primary 'Open the case log' and the row 'Edit the log entry' don't say how they differ, and neither says whether it opens Gas's sheet or ACGME Case Logs. The explanation just above them ('edit the case in ACGME Case Logs') makes the primary read as a link to ACGME. Rename the primary to say where it goes (for example 'Open ACGME Case Logs' if it goes there), or, if it opens the same sheet as the row, drop one of them.

Related rows: S-163 (filing a case dated after today, owner item GAS2-S3-2), S-164 (filing screen polish), S-161.

## U3.2 applied (716ee6c, 20 Dec 2026): pinned assertions changed (program §4.4 table)

| file | old assertion | new assertion | what is still guarded |
|---|---|---|---|
| tests/app-lock.test.ts:~519 | exactly 1 `<SheetLink title="Manage board"…/>` and 1 SheetRow Manage board | 0 `<SheetLink\b`, 2 SheetRow Manage board, plus a regex that the first row of the RowGroup is the board's Manage board | No push or navigate inside the sheet; every link leaves through useSheetExit. Fails on the old code (old code has 1 SheetLink). |
| tests/colour-meaning.test.ts:~709 | danger notices in CaptureSheet.tsx: 2 | 3 (Paste's failed read, which AsyncButton drew from the kit before) | Every notice is listed by kind, file by file. |
| tests/colour-meaning.test.ts:~879 | no accent entry for CaptureSheet.tsx | 1 accent control (Paste text button) | The accent marks controls only, counted per file. |
| tests/editor-layout.test.ts:~136 | empty-sheet example is a `<Txt muted>` line "Try “lap chole”." | example is the Field placeholder, appears once, no Txt line; body shows primary only when there is text and the sheet is not native | Web keeps the save buttons in the body; native sheet in the footer. Fails on the old code. |
| tests/editor-layout.test.ts:~199 | Suggestions is a `<Row title="Suggestions" value=…>` | Suggestions is a subtle `<Button>` with a spoken name carrying its state; no Row Suggestions | Names the setting and its state; opens consent. Fails on the old code. |
| tests/editor-layout.test.ts:~344 | one RowGroup: Suggestions, More options, Detailed plan review, Manage board | RowGroup: board's Manage board, More options (hidden only on the empty board), Detailed plan review, Manage board when not a board, Starters; the Suggestions chip comes before More options | More options is a disclosure row, title="More options" appears exactly once, and there is no outlined More options button. Fails on the old code. |

Plus scripts: `scripts/editor-audit.js` taps More options then Starters; `scripts/flow-audit.js` flow 4 and the Planner journey in `scripts/review-journeys.js` pick Tomorrow through the Day row; `scripts/overnight-audit.js` (lead, 716ee6c) waits for the Yesterday chip pressed after midnight, checked to fail when the pick is dropped (`scratch/ultracode/s3/gate/u32-overnight-neg.log`).
