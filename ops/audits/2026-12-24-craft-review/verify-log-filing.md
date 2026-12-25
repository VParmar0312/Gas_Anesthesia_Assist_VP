# Verification: audit of "log-progress-filing" (adversarial read)

Date: 24 Dec 2026. Branch `claude/ultracode-s6` at `9226b725` (unchanged after the pause; three uncommitted files,
`expo/app.json`, `expo/package.json`, `expo/package-lock.json`, add `expo-updates` and are not part of this check).
Read-only. No repository file was changed.

Where this file is: plan mode allows one writable file, so this report is here and not at
`/private/tmp/claude-501/s/886859442005/scratchpad/reports/verify-log-progress-filing.md`.

Audit checked: `/Users/viren/.claude/plans/help-plan-the-remaining-magical-sonnet-of-9b6c7f16-0846-4a5d-8590-efb88581b194-agent-a8fa333f5f9e4c792.md`.
Paths below are relative to `/Users/viren/Developer/Gas-TestFlight/` unless they start with `/`.

## One-screen summary

- The audit's facts hold. Of 54 numbered findings, 47 are true at HEAD as written, 5 are partly true, 1 is refuted
  (the web copy-fields list is already rows, S-164 done), 1 rests on a wrong statement about the record (the rose
  match row is an open owner question, GAS2-S2-3, with a recorded default).
- Most of it is new to the ledger. Rows that already cover a finding: S-202 (typed dates, todo), S-007 (Log tab,
  in progress: "⋯ menu", count line and toast), S-134 (fill plus border on `CaseCard`, in progress, Today only),
  Y-11b (native sheets, in progress), S-058 (filing, in progress), S-096 (Progress, done), S-164 (copy fields, done),
  S-528 (rose and amber on the match row, done), Z-02d and S-013 (largest text, in progress), K-29 (recap, in progress).
- The proposals break no owner decision outright, but several break written rules that the audit does not name:
  1. `ops/design/MOTION-HAPTICS.md` §2: "no animation longer than 200 ms outside navigation" (one 240 ms exception).
     P18's 600 ms ring and P8's 450 ms sweep are over it.
  2. Program rule 6 ("haptics on commitments only") and MOTION-HAPTICS §3 ("filters and tabs" get no haptic on
     purpose). P4 (swipe threshold), P6 (segmented change), P19 (scrub tick), P23 (week done) and P26 (ready to
     submit) each add a haptic that is not a commitment.
  3. D-61: P1 opens the Logged list on a tab root that already measures 15 controls and 55 words against 7 and 40
     (S-007 row). The miss grows; the budget may not be raised.
  4. Pinned tests: at least 14 test files pin strings or structure the proposals change (list in section 3). Each
     needs the table procedure of program §4.4.
- Two proposals carry a design fault: P27 shows "minimum movers" at filing, but counts move when a case is logged
  (D-88), not when it is filed; P8 gives press-and-hold two meanings in one tray (log it, or open a copies menu).
- The audit's Progress evidence is a screenshot older than the Progress rebuild (S-096, `b5a7cd97`), and it did not
  use the native filing shots that exist (`scratch/ultracode/s3/native/u34/`).

## 1. What I looked at

Screenshots opened (24): `scratch/ultracode/s5/native/end/pro_light_default_log.png`, `se_dark_default_log.png`,
`se_light_largest_log.png`, `pro_dark_default_log?wrap=1.png`, `se_dark_largest_weekly-review.png`;
`scratch/ultracode/s10/shots/c-log.png`, `review.png`, `p1.png` (a drug page, not Progress);
`scratch/ultracode/s6/shots/native/held-file-se.png`, `held-log-se.png`, `held-notfound-se-ax5-dark.png`,
`s7/progress.png` (Touch ID prompt); `scratch/ultracode/s5/bash/senior/tofin-progress.png`, `years.png`, `filed.png`;
`scratch/ultracode/s5/bash2/review-s5-p/t3-receipt.png`, `t4-tally.png`;
`scratch/ultracode/s6/shots/s6-354/4-progress-after-light-normal.png`, `4-progress-after-dark-largest.png`;
`scratch/ultracode/s3/native/u34/pro_file_allmatch_submit.png`; `scratch/ultracode/s3/native/r1/pro_u31_readback_mismatch.png`;
`/private/tmp/claude-501/s/886859442005/scratchpad/shots-web/log__promax__dark.png`, `log-new-case__se__light.png`,
`log-rotations__promax__light.png`.

Code read at HEAD: `expo/app/(tabs)/log/index.tsx`, `expo/features/CaseList.tsx`, `expo/features/log/LogLists.tsx`,
`Shortcuts.tsx`, `Receipt.tsx`, `QuickLog.tsx`, `BackupNudge.tsx`, `ProgressView.tsx`, `MinimumCard.tsx`,
`YearInGas.tsx`, `WrapUp.tsx`, `QuickLogSheet.tsx`, `useCountLine.ts`, `expo/features/filing/MatchCardView.tsx`,
`AcgmeTab.tsx`, `CopyFields.tsx`, `expo/app/file/[id].tsx` (180-222, 915-1303), `expo/app/weekly-review.tsx`,
`expo/components/flow/CaseCard.tsx`, `SwipeRow.tsx`, `expo/components/ui/Segmented.tsx`, `Toast.tsx`, `Appear.tsx`,
`PressableScale.tsx`, `clinical.tsx`, `index.tsx` (footer), `expo/components/shell/NativeShellTabs.ios.tsx`,
`expo/features/today/TodayCharts.tsx`, `expo/utils/hapticRules.ts`, `expo/content/acgme/matchCard.ts`,
`expo/tests/colour-meaning.test.ts`, and the type files of expo-router 58.0.35, react-native-screens 4.31 and
expo-symbols 58 in `expo/node_modules`.

## 2. Things the audit left "not verified" that can be settled

| Open point in the audit | What the code shows |
|---|---|
| Where the Log badge is set, and whether its colour can change | Set at `expo/components/shell/NativeShellTabs.ios.tsx:136-138` with no colour, so it is the system red. `badgeBackgroundColor` and `badgeTextColor` exist (`expo/node_modules/expo-router/build/native-tabs/types.d.ts:282, 405`). P12 is buildable |
| A pull-down menu from a native header item | `headerRightBarButtonItems` with menu actions exists (`expo/node_modules/react-native-screens/lib/typescript/types.d.ts:707, 1291`); expo-router ships `build/layouts/stack-utils/toolbar`. Whether it lives beside the custom `headerRight` that `Screen` sets (`expo/components/ui/index.tsx:346`) is not verified |
| A native header search bar | `headerSearchBarOptions` is in the same types file. Not verified with `Screen`'s header |
| A symbol effect on the seal | `animationSpec` is a prop of `SymbolView` (`expo/node_modules/expo-symbols/build/SymbolView.d.ts:3`) |
| `transformOrigin` in React Native 0.88 | Not verified (type file path differs in this version) |
| Icon names for P3 | `expo/components/ui/Icon.tsx:69, 87, 88` has `clock`, `owed`, `caution`. No seal, tray, pencil or question mark entry; each is an addition. `ops/v3/fable/04-DESIGN-SYSTEM.md:147` already names `checkmark.seal.fill` for filed |
| A case search to reuse | Exists: `searchCases` at `expo/services/search.ts:242`, used by the Library (`expo/features/Discovery.tsx:14`, "Your cases"). Rows S-396 and S-678 done, S-714 todo |

## 3. Pinned tests and gate scripts the proposals touch

| Proposal | Pinned at |
|---|---|
| P1 | `expo/tests/design-review-fixes.test.ts:239`, `lock-undo-counts-s173.test.ts:121`, `filing-restart-s5c.test.ts:176`, `unread-counts-s10.test.ts:245` (the folded "Logged (n)" row); `not-my-case-s244.test.ts:325`, `search-aliases.test.ts:67` ("Show more cases"); three gate scripts match "Repeat" and "Delete" titles |
| P2 | `expo/tests/starters-ask-s436.test.ts:66-72` (three cards, Show all, the File button after them; D-121) |
| P5 | `expo/tests/log-tab-u35.test.ts:32` (order with `title="⋯"`), `older-log.test.ts:6` |
| P6 | `expo/tests/or-compact.test.ts:74`, `kit-nits.test.ts:53`, `progress-ends-s542.test.ts:289` read `Segmented.tsx`; `tests/haptics.test.ts` pins the table |
| P8 | `expo/tests/design-review-fixes.test.ts:202` (the Copies row), `tally.test.ts` |
| P10 | `expo/tests/log-tab-u35.test.ts:32` (BackupNudge's place in the order); six tests name "Back up Gas" |
| P13 | `expo/tests/log-view.test.ts:108`, `progress-counts-s343.test.ts:250`, `sample-case.test.ts:264` (the line starts "In your Gas log: "); `tally.test.ts:91, 112` |
| P14 | `expo/tests/wrap-up.test.ts:664, 945-956` ("Owes nothing."); `tests/app-lock.test.ts` (every non-card presentation uses the lock cover, B-14b) |
| P18 | `expo/tests/unread-counts-s10.test.ts:146, 229`, `onboarding.test.ts:64`, `log-notice-fold.test.ts:27` ("Experience progress & requirements" and the notice's place); five tests on the pace words |
| P21, P22 | `expo/tests/dates-load-u38.test.ts:91, 110`, `unread-counts-s10.test.ts:102, 118` |
| P24 | `expo/tests/file-screen.test.ts:172`, `filing-closed.test.ts:88`, `tests/e2e/filing-ends.e2e.ts:607` (button titles found on the page) |
| P26 | `expo/tests/colour-meaning.test.ts:67, 541, 792` (rose 1, amber 2 in `MatchCardView.tsx`) |
| P30 | `expo/tests/colour-meaning.test.ts:636` (the identifiers notice); four tests and two scripts name "detailed form" |
| P11 | `expo/scripts/dynamic-type-check.js:75` defaults to the text "Resident case log" |

## 4. Findings, one by one

Verdicts: confirmed-new, confirmed-has-row, partly, refuted, conflicts. "F-4.1-1" is finding 1 of the audit's
section 4.1.

### 4.1 Log tab

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.1-1 | confirmed-new | S-007 (in progress) built it folded | | `CaseList.tsx:76-77, 157-165`; seen in `c-log.png` |
| F-4.1-2 | confirmed-new | S-374 (done) only fixed the gap | | `CaseList.tsx:179, 222-243`; `years.png` shows "Repeat G-5ZSL2", "Delete G-5ZSL2" |
| F-4.1-3 | partly | S-396, S-678 done; S-714 todo | | No search on Log is true; a case search exists in the Library (`services/search.ts:242`) |
| F-4.1-4 | confirmed-new | S-058 comment made it so | | `LogLists.tsx:229-237`; deliberate: "its card is that way" |
| F-4.1-5 | confirmed-new | | | `LogLists.tsx:43-44`, `CaseList.tsx:202-203`; slate bar on every card in all Log shots |
| F-4.1-6 | confirmed-has-row | S-134 (in progress; names Today's cards) | | `CaseCard.tsx:116-117` |
| F-4.1-7 | confirmed-has-row | S-007 lists "⋯ menu" as remaining | | `index.tsx:61-95`; the `/about` row duplicates Export and Import |
| F-4.1-8 | confirmed-new | | | `Segmented.tsx:95`; `index.tsx:97-129` |
| F-4.1-9 | confirmed-new | B-11 (in progress) pinned it; Y-11e todo | | Opaque band and hairline over the glass bar in `pro_light_default_log.png`; row cut in `se_dark_default_log.png` |
| F-4.1-10 | confirmed-new | | | `BackupNudge.tsx:33-55`; `shots-web/log__promax__dark.png` |
| F-4.1-11 | confirmed-new | S-135 (copies chooser targets, in progress) | | `Shortcuts.tsx:120-197` |
| F-4.1-12 | confirmed-has-row | Z-02d, S-013 (in progress) | | Their close test (the action above the fold) is met; no content shows, `se_light_largest_log.png` |
| F-4.1-13 | confirmed-new | | | `content/onboarding.ts:82`; the design system's own mock says "Log" (`ops/v3/fable/04-DESIGN-SYSTEM.md:505`) |
| F-4.1-14 | confirmed-new | | | Red badge in every native Log shot; set at `NativeShellTabs.ios.tsx:136` with no colour |
| F-4.1-15 | confirmed-new | | | `CaseList.tsx:146-150`; the kit's `EmptyState` is not used in this area |

### 4.2 Receipt, Quick Log, Wrap up

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.2-1 | confirmed-new | S-007 | | `Receipt.tsx:63`; `t3-receipt.png`. The design system's mock reads "Logged · Lap chole" (`04-DESIGN-SYSTEM.md:505`) |
| F-4.2-2 | confirmed-new | S-007 | | `t4-tally.png` |
| F-4.2-3 | confirmed-new | | | `Toast.tsx:67-71`. S-005's evidence says "animated count line"; no animation is in `features/log` |
| F-4.2-4 | confirmed-has-row | Y-11b (in progress) | | `WrapUp.tsx:342-356`; `pro_dark_default_log?wrap=1.png` |
| F-4.2-5 | confirmed-new | | Pinned: `wrap-up.test.ts:664` | `WrapUp.tsx:242` |
| F-4.2-6 | confirmed-has-row | S-202 (todo) | | `QuickLogSheet.tsx:236-240`; the typed field is under "Change details", after date chips (`:228-234`) |
| F-4.2-7 | confirmed-new | | | `LogLists.tsx:89-96` |

### 4.3 Progress

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.3-1 | partly | S-096 (done) | | A 36 pt ring and "n of m minimums met" in the numeral role exist (`ProgressView.tsx:183-189`, `TodayCharts.tsx:24`). The hero is small, not absent |
| F-4.3-2 | confirmed-new | | | `MinimumCard.tsx:54-80`. "About 25 minimums" not verified |
| F-4.3-3 | confirmed-new | | | `MinimumCard.tsx:120-141` |
| F-4.3-4 | confirmed-new | | | `clinical.tsx:446-457`; `r.expected` is in `paceLine` |
| F-4.3-5 | confirmed-new | | | `TodayCharts.tsx:28-60`, `clinical.tsx:455-456` |
| F-4.3-6 | confirmed-new | S-096 records the first bar at 855 to 874 px on a 667 px screen | | `ProgressView.tsx:171-270` |
| F-4.3-7 | confirmed-new | S-084 (in progress, load states) | | `ProgressView.tsx:176, 182` |
| F-4.3-8 | confirmed-new | | | `YearInGas.tsx:89-97` |
| F-4.3-9 | confirmed-new | | | `ProgressView.tsx:240` |
| F-4.3-10 | confirmed-new | | | True: no native Progress shot. But the audit's one Progress shot (`s5/.../tofin-progress.png`) is older than the rebuild `b5a7cd97`; later web shots are in `scratch/ultracode/s6/shots/s6-354/` |

### 4.4 Weekly review

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.4-1 | confirmed-new | S-182 (in progress, another fault) | | `weekly-review.tsx:271-282`; `s10/shots/review.png`, Friday to Sunday look like zeros |
| F-4.4-2 | confirmed-new | | Pinned: `dates-load-u38.test.ts:110` | `weekly-review.tsx:242-245` |
| F-4.4-3 | partly | | | `:329-339` is one filled and one quiet button, the kit's normal pair; a weak finding |
| F-4.4-4 | confirmed-new | | | No paging in the file |
| F-4.4-5 | confirmed-has-row | S-146 item 5 (todo), S-013 | | `se_dark_largest_weekly-review.png` |
| F-4.4-6 | confirmed-new | | | `weekly-review.tsx:280` |
| F-4.4-7 | confirmed-new | | | A judgement, not a fault; nothing in the code marks a finished week |

### 4.5 Filing

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.5-1 | confirmed-new | S-058 (in progress) | | Same words in subtitle and card title in `held-file-se.png` |
| F-4.5-2 | confirmed-new | S-058 | | `file/[id].tsx:1201-1267`; "Copy the values instead" is a fold, the rest are buttons |
| F-4.5-3 | confirmed-new | S-578 (done) worked around it | | `file/[id].tsx:1235`, `AcgmeTab.tsx:98`; seen in `s3/native/u34/pro_file_allmatch_submit.png` |
| F-4.5-4 | confirmed-new | | | `file/[id].tsx:199, 1044-1046, 1130, 1183-1185`; `MatchCardView.tsx:176` |
| F-4.5-5 | partly | | | A row to check already says "Gas: X · page: Y" on one line (`content/acgme/matchCard.ts:196`; `s3/native/r1/pro_u31_readback_mismatch.png`). It is one 13 pt sentence, not two labelled values |
| F-4.5-6 | conflicts | S-528 (done); owner question GAS2-S2-3 | `colour-meaning.test.ts:67`; `ops/OWNER-REVIEW.md:433` | Rose is there. "Not recorded" is wrong: it is an open owner question whose recorded default is rose. The audit's default (amber) reverses it |
| F-4.5-7 | confirmed-new | | | `file/[id].tsx:1171-1199`; `filed.png` |
| F-4.5-8 | confirmed-new | | | `file/[id].tsx:958-972` |
| F-4.5-9 | confirmed-new | S-058 | | `file/[id].tsx:1017-1032` |
| F-4.5-10 | refuted | S-164 (done, `4d72c34`) | | `CopyFields.tsx:97-113` is one `RowGroup` of rows with a borderless Copy that reads "Copied". The audit used the older pack shot |

### 4.6 Detailed form, rotations, import, export

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| F-4.6-1 | confirmed-has-row | S-391 (done) added the sentence on purpose | | `shots-web/log-new-case__se__light.png` |
| F-4.6-2 | confirmed-new | | D-07 if the notice shrinks | First field label at about 787 of 1334 px in the same shot |
| F-4.6-3 | confirmed-new | | | Same shot: "Age at procedure (completed months; 0 is valid)" |
| F-4.6-4 | confirmed-new | S-202 (todo) for the date field | | `shots-web/log-rotations__promax__light.png` |
| F-4.6-5 | confirmed-new | S-057 (done) built `/about` as the Data place | | `index.tsx:92-94`; `new-case.tsx:410-411` |

## 5. Proposals

| Id | Verdict | Row | Conflict | Note |
|---|---|---|---|---|
| P1 | confirmed-new | Y-11c (done) is the swipe only | D-61 (the miss on `/log` grows; record it); pinned tests, section 3 | Replacing `Screen`'s scroll also touches `steady` (S-437, S-726), the footer context and S-650. Reuse `searchCases`. S-543 and L-04 bound speed. A "more" button on every row adds controls to the fold count |
| P2 | partly | S-446 (done), D-121 | Pinned: `starters-ask-s436.test.ts:66-72` | "File" from one case reverses a recorded S-058 choice; three shown stays within D-121 |
| P3 | confirmed-new | | | Four icons to add to `Icon.tsx`; matches `04-DESIGN-SYSTEM.md:147` |
| P4 | conflicts | S-115 (todo): swipe-check fails with Reduce Motion off | Program rule 6: a threshold tick is not a commitment | Fix S-115 first. `SwipeRow.tsx:39` drives the row on the JS thread and `:42` rebuilds the responder each render; the spec does not say to change that |
| P5 | confirmed-has-row | S-007 ("⋯ menu" remaining) | Pinned: `log-tab-u35.test.ts:32`, `older-log.test.ts:6` | The API exists. The Log bar already holds feedback, gear and Crisis on a TestFlight build (`c-log.png`); a fourth item on an SE is tight. Does not lower the D-61 count |
| P6 | conflicts | B-15 (in progress) | `MOTION-HAPTICS.md` §3: tabs and filters get no haptic on purpose | The travelling thumb is fine. "Keep both mounted so each keeps its scroll offset" does not work: both views share the screen's one scroll view; and Progress costs 70 ms to mount at 1,000 cases (S-543) |
| P7 | confirmed-new | Y-11e (todo, moved to 2.x), B-11 | | Changes every tab-root footer; check S-799 and the receipt pinned above the button (S-393, S-437). A gradient needs SVG (no gradient module installed) |
| P8 | partly | Y-19 (cut): a tip for hold-to-log | `MOTION-HAPTICS.md` §2 (450 ms); pinned `design-review-fixes.test.ts:202`, `tally.test.ts` | Hold means "log it" on a template and "open copies" on Same as last: two meanings in one row. The coach line is the tip Y-19 cut |
| P9 | confirmed-new | | | Use the kit's `EmptyState` and `PlanArt`; keep the loaded-only rule (B-20b) |
| P10 | confirmed-new | | Pinned order: `log-tab-u35.test.ts:32` | |
| P11 | partly | | `dynamic-type-check.js:75` | "Fewer words than now" is wrong: 3 words become 1 plus a 5-word subtitle, unless the "(n)" counts go. "Log" matches the design system's mock |
| P12 | confirmed-new | | None; D-60 supports it | `badgeBackgroundColor` exists; iOS only |
| P13 | confirmed-has-row | S-007 (count line and toast, in progress); K-29a (done) | Pinned: the line starts "In your Gas log: " (three tests); D-13 honesty | Keep the "In your Gas log" label on the movers. 240 ms is the allowed fill token |
| P14 | confirmed-has-row | Y-11b (in progress), K-23a | Rule 12 (B-14b lock cover); pinned `wrap-up.test.ts:664` | Wrap up is an in-page sheet, not a route; a native form sheet needs a route and the cover guard |
| P15 | confirmed-new | | | `Chip.tsx` and `features/review/FinishChips.tsx` exist; check before adding |
| P16 | confirmed-has-row | S-202 (todo) | Program rule 5 and D-97 for the module, lifted only for named modules | Two more typed dates the audit missed: `StartingTotalsSheet.tsx:107`, `TrainingSetup.tsx:50` |
| P17 | partly | S-057 (done): Data lives on `/about` | | A third place for export and import; fold it into `/about` instead |
| P18 | partly | S-096 (done); S-543 (todo) | `MOTION-HAPTICS.md` §2 (600 ms ring); pinned tests, section 3; D-60 for a teal arc | The ring and numeral exist already; the pace tick, rows and detail screen are new. The standing notice moved to the end is pinned by `log-notice-fold.test.ts:27` |
| P19 | confirmed-new | | Program rule 6: a tick per scrubbed day | The third path and chevrons are fine |
| P20 | partly | K-29 (in progress), I-13 (todo) | Program §7 freeze: must be on the named list | Overlaps the recap; small counts can point to a patient (K-29 point 1) |
| P21 | confirmed-new | S-182, S-084 (in progress) | Pinned: `dates-load-u38.test.ts:110` | The bars are teal data (`weekly-review.tsx:282`); the audit does not raise it |
| P22 | confirmed-new | | Pinned: `dates-load-u38.test.ts:91`; the freeze list | A capped subtitle touches the S-110 text-size choice |
| P23 | confirmed-new | | Program rule 6 for the "done" haptic | "Filed" must count read-back only (D-13) |
| P24 | confirmed-new | S-058 (in progress) | Pinned: section 3 | Keeps D-13 and D-72. Mock host only (rule 3); reviewer mandatory as in U3.4 |
| P25 | confirmed-new | S-611 (todo, keyboard) | | High risk: the web view must stay mounted; test with `useTypingThere` on the SE. Mock only |
| P26 | partly | S-360, S-528 (done) | `colour-meaning.test.ts:67`; GAS2-S2-3; rule 6 for `filingReady` | Rows already state both values; the layout is the gain |
| P27 | partly | S-101 (todo, adjacent) | | Movers at filing are untrue: counts move at logging (D-88). 900 ms per case adds about 40 s to a 45-case run (D-72). "Read back at 10:24" needs a stored time: not verified |
| P28 | confirmed-has-row | S-058 | | The program keeps the manual tap until a sign-in signal is proven live (U3.4) |
| P29 | refuted | S-164 (done) | | Already built; only "Copy all as text" is new |
| P30 | conflicts | S-391 (done) | D-07; `colour-meaning.test.ts:636` | The audit names D-07 itself. The storage sentence is a recorded fix |
| P31 | confirmed-new | K-36 (todo), S-202 | The freeze list | |

Cross-cutting (audit section 5): motion and loading rows are true (`Appear.tsx`, `PressableScale.tsx:17-24`). The
haptics row conflicts with program rule 6 and `MOTION-HAPTICS.md` §3 as above. The press-state row changes the
04 §2.7 press token; no decision covers it.

Big ideas: 1 (logbook) confirmed-new with the D-61 note; 2 (Progress board) partly; 3 (two moments) partly, because
of P27's movers; 4 (rail and pane) confirmed-new; 5 (hold to log, review that ends) partly.

## 6. What the audit missed

1. **Boxed "+ / −" folds.** The kit's `Accordion` still draws "+ title" in a filled, bordered box
   (`expo/components/ui/Appear.tsx:207`), a named anti-pattern. Nine in this area: `MatchCardView.tsx:164` (green),
   `file/[id].tsx:925`, `Shortcuts.tsx:179`, `QuickLogSheet.tsx:235`, `ExportCases.tsx:44`, `CaseImport.tsx:226`,
   `new-case.tsx:294, 317`, `ReconcileView.tsx:66`. Seen as "+ 9 matching fields" in
   `scratch/ultracode/s3/native/u34/pro_file_allmatch_submit.png`. No ledger row (S-215 made the chevron form opt-in).
2. **Dark segmented control reads backwards.** The selected thumb is darker than its track (`Segmented.tsx:73, 95`),
   so "Cases" looks pressed in, not selected (`se_dark_default_log.png`, `shots-web/log__promax__dark.png`). No row.
3. **A student's Log has a lone "⋯".** With no segmented control the row still draws, holding only the button at
   the trailing edge (`log/index.tsx:47-67`). Code only; no screenshot. No row.
4. **Filing at the largest text.** On the SE the title breaks inside a word, "File: Tonsillecto / my", and title
   plus subtitle fill the first screen with no state or action
   (`scratch/ultracode/s6/shots/native/held-notfound-se-ax5-dark.png`, 22 Dec; not re-checked at HEAD). Umbrella rows
   S-013 and Y-02a only.
5. **Teal as data.** Weekly bars (`weekly-review.tsx:282`) and the ring (`TodayCharts.tsx:49`) use the action
   colour for data (rule 4). The audit raises the ring only. S-126 item 2 covers the case page only.
6. **Trash and delete.** Trash is a stack of bordered cards, each with "Restore <title>", no way to empty it
   (`CaseList.tsx:259-287`). A swipe Delete plays no haptic (`CaseList.tsx` has no `feel` call) though it is a
   commitment under rule 6.
7. **Work that exists and should be built on.** Case search (`services/search.ts:242`), the Data place at `/about`
   (S-057), the design system's own Log mock with title "Log" and a "Logged · procedure" toast
   (`ops/v3/fable/04-DESIGN-SYSTEM.md:499-512`), and two open rows that gate the proposals: S-115 before P4, S-543
   before P6 and P18.
8. **Evidence the audit did not use.** Native filing shots exist (`scratch/ultracode/s3/native/u34/pro_file_allmatch_submit.png`,
   `pro_file_filed.png`, `pro_file_signin.png`; `s3/native/r1/pro_u31_readback_mismatch.png`). They show one more
   fault: "Read the page again", the independence sentence and "Hide ACGME's page" stand between the match summary
   and ACGME's page on every case.

## 7. Not verified

- Anything on a device. No simulator, build or export was run.
- Whether the shots of 20 to 22 Dec still match HEAD for filing and Progress; the code was read at HEAD.
- `transformOrigin` in React Native 0.88; a header menu beside `Screen`'s custom `headerRight`.
- The number of minimums ("about 25").
- `ops/LEDGER.md` was searched with `rg`, not read whole; a row with unusual wording may have been missed.
