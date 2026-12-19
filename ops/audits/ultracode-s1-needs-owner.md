# UltraCode session 1: what needs the owner (running log)

Kept current during the session (18 Dec 2026 UTC) while the owner is away. Each item says what is needed and the
default the session follows until the owner answers. Full text of each item is in `ops/OWNER-REVIEW.md` (top section,
"UltraCode session 1") or the ledger row named.

## Needs a decision

1. **GAS2-HQ-2 (urgent, S-103): textbook Drive IDs in a public repository.** The repository is public; D-94 (commit
   4bbe3ba) moved about 313 Google Drive file and folder IDs for the textbook PDFs into it. Recommended now: in Drive,
   make every textbook file and the folder "Restricted" (not "anyone with the link"). Then choose: make the repository
   private, or let a session move the IDs to a private place (plus a history rewrite only you can approve). Default:
   nothing changes in the repository; no session adds Drive IDs; do not delete studio-hq yet.
2. **GAS2-U16-1 (S-110): how big titles may grow at the largest text sizes.** U1.6 (text roles) met its numbers but
   was not applied: with the design system's caps, titles stop at about 31 px while body text grows to 57 px. Default
   (a): no title cap at accessibility sizes, keep the drop to the card-title size. U1.6 is rebuilt with your answer. Update 19:35 UTC: built and applied with default (a) as U1.6c (5b4c2bf); if you choose (b), one unit caps the three title roles again. Seen on the SE at the largest size: one long word can be wider than the screen ("Component/s" on the kit page, S-131); everyday screens did not split.
3. **Confirm a reading of §4.5 (S-073).** U1.3 failed review after its fix, was not applied, and was rebuilt from
   scratch in a later round with the reviewer's fix, then passed. I treated that as allowed without asking (unlike the
   extra fix cycle inside one build, D-112). Say if you want such rebuilds to wait for you.
4. **Confirm a second fix pass on U1.7 (B-15).** U1.7 passed review, then failed the design critic on one
   largest-text point; I gave it one fix pass (critic then passed), after which the reviewer found the check-box mark
   and stepper sign no longer grow with Dynamic Type. I gave it one more small fix pass instead of leaving the unit
   out. Say if you want such units left out instead.
5. **Low: show dropped note text? (S-111).** If the phone refuses a notes save and newer notes are saved since, the
   unsaved typing is dropped with a notice ("Your last change ... was not saved"). Default: the dropped text is not
   shown (it is never written over newer notes and never stored). Say if you want it shown in the notice to copy back.
7. **GAS2-HQ-1 step 2 (delete studio-hq): hold.** studio-hq still holds S-01 to S-05, GUIDE.md, drive-kb/ and
   find_source.py, which D-94 did not copy (S-104).

6. **GAS2-U18-1 (Y-11):** may U1.8 be rebuilt next session? Default yes (as U1.3 was). Items 3 to 5 above are
   also in `ops/OWNER-REVIEW.md` as GAS2-S1-1.

8. **Today: where Preferences lives (U2.6, S-006).** The program says Today's duplicate Preferences entry goes, and
   the entry that stays keeps the pinned title "Preferences, backups & about": that is the foot link, so U2.6 drops
   Today's header gear (the other four tabs keep theirs). Concern: S-049 came from your feedback that settings were
   hard to find with only that foot link, and on the small phone it is below the fold again. Default: as the program
   says (gear gone on Today only). Choice: keep the gear on Today too (one more control on the fold).
9. **Today fold budget not met (U2.6, S-006).** Target 9 controls / 40 words with no case ready (10 with the filing
   pill); built about 11 / 61 and 12 / 60 (final numbers after the fix pass in S-006). The words are mostly the next
   case's two-line "Next:" clinical line (never clipped, S-045). Default: record the miss, S-006 stays in progress.
   Choices: accept these numbers as Today's budget, or let a later unit move Pace and This week below the fold.
10. **U2.7 (S-004) not applied after its last fix pass.** The last review found that after a delete the case page
   no longer goes back (a regression the fix for "a delete must not close a crisis list" introduced). As with U1.3, it
   is rebuilt in a later round (U2.7b) with the reviewer's fix and a new audit step, then reviewed fresh (item 3).

11. **Colour of two warnings (U2.3, S-077; D-60 says red is crisis or destructive only).** (a) The ACGME read-back
   mismatch card stays rose (amber would look like the "set" state). (b) Each drug page's warning box (for example
   propofol's apnea and cardiovascular depression line) uses the same rose as error alerts. Defaults: (a) stays rose. (b) Update 20:45 UTC, corrected 21:15: the U2.3 rebuild (U2.3b, not yet applied) makes drug warnings the amber notice, because D-60 already keeps red for crisis and destructive actions; until it lands the app still shows them rose, and the anticoagulation bridging panel is still rose too.
   Also open: a slider's typed-value error (AdaptiveSlider) stays rose by default. Also applied by
   default: the anticoagulation "Bridging & urgent management" panel is amber with the caution icon, not rose.

## Decided by the owner this session

- D-100: the program approved (your sentence); D-101 to D-111 the eleven approved items; D-95 to D-99 your five
  planning answers.
- D-112: U1.4 and U1.5 got one more fix-and-review cycle; both passed and are in `main`.

## For your phone or an attending (not blocking)

- Items 393 to 396 in `ops/TESTFLIGHT-REVIEW.md`: delete never while locked, notes keep themselves, Just log it
  dated today, check marks and icons (the TestFlight build at the pause after session 2).

- U2.4 and U2.5 (next TestFlight build): the haptics feel right (a light tick on an answer, a light tap when a
  section or a case is done, a warning only when ACGME read-back disagrees); VoiceOver reads the safety-net screen;
  the splash holds until Gas is ready and never longer than 3 s.
- Items 393 (rewritten: delete with Undo) and 397 to 400 in `ops/TESTFLIGHT-REVIEW.md`: the case page, text sizes, Today, no Crisis flash.
- Item 392 in `ops/TESTFLIGHT-REVIEW.md`: withdrawing AI consent stops sending.
- V-D52z: seven drug dose lines whose source line does not show the number (albuterol IV the important one); a
  sourced session fixes them before submission.

## Session progress (newest last)

- Step 0 done; boundary A (main 007f935).
- Round 1: U1.1 test source reader, U1.2 demo scene and dev seed route (done).
- Round 2: U1.3 flags at run time, U1.4 kit split and palette context, U1.5 three data-loss fixes (done); boundary B
  (main 782f0c5).
- Round 3: U1.6 not applied (item 2 above).
- Round 4: U1.7 primitives done after two small fix passes (item 4); gate and simulator check green; main 2bdebf0.
- Round 5: U1.8 native shell not applied: its review failed after the fix pass (an iOS keyboard offset under the
  new header and three more items, Y-11 blocked), so session 1 stopped at this boundary (program §4.7). New owner
  item GAS2-U18-1 (default: the next session rebuilds it).
- Stranger review of the session so far: 12 findings confirmed; records fixed (d18540c); the code fixes S-111 are
  done (a delete can no longer complete while Gas is locked; notes save on the background and survive a refused save).
- Session end: END checks all green (1,735 tests, e2e 17/17, journeys 17 OK, every browser audit), native matrix
  re-taken with no error screens, end stranger review and completeness critic done (rows S-113, S-114), worktrees
  removed, main fast-forwarded. Next session: resume session 1 at round 5 (U1.8), then U1.6.
- Resumed on the owner's word ("continue", after the session-end report): read as the go for GAS2-U18-1 (rebuild
  U1.8) and default (a) for GAS2-U16-1. Round 5 again (U1.8 with the Y-11 items, S-113), then U1.6 and S-114.
- Session 2 (on the owner's "keep going"): U1.8 native shell rebuilt, applied and switched on after its simulator check (NATIVE_SHELL true; Y-11); S-113 done; U2.4 (motion and haptics) given one extra small fix pass after its review (same kind as item 4); U2.8 (drug and library page) not applied: its review found cautions still behind the Quick/In-depth choice on rx pages and doses whose source line does not name their source (D-86); it is rebuilt later (S-080).
- Session 2 wave B (17:00 to 18:10 UTC, after the app restarted): U2.4 motion and haptics, U2.1 case page split and U2.5 safety net applied, each after a passing review; gate green; main fast-forwarded (e6dc9cc). The U2.5 reviewer's three small leftovers are row S-116. Building now: U1.6b (text roles, default (a)) and U2.7 (case page).
- 18:55 UTC: U2.6 (Today), U2.7 (case page) and U1.6b (text roles) were each built and checked but not applied, under §4.5: U1.6b's last review found the drug page enlarging a weight threshold instead of the dose (acetaminophen) and a disabled row that does not look disabled; U2.7's found a delete no longer going back; U2.6's critic found the new filing pill reads like the Crisis chip in dark and is cut at the largest text. All three are being rebuilt now (U1.6c, U2.7b, U2.6b) from their last patches with only those fixes, each reviewed fresh (item 3). The program says to stop at a boundary once context has been compacted; I am continuing on your "keep going until the plan is done".
- 19:50 UTC: U1.6c (text roles, default (a)) applied, gated and checked on both simulators; main fb50c1d. U2.7b (case page: one stage control, one footer, delete with Undo) and S-114 (kit coverage) applied on the session branch. Building: U2.6b (Today), U2.2 (capture as a native sheet, ships switched off until its simulator check), U2.3 (colour meaning).
- 20:40 UTC: main 190b505 (U2.6b Today, U2.7b case page, S-114, S-129 after gate and both simulators). U2.2 (capture as a native sheet) not applied: the review found that tapping Crisis while Build case saves could make a duplicate case, and that the welcome sample could reach the case builder after a detour; rebuilding as U2.2b with those fixed (item 3). U2.3 (colour) in review; S-117 building.
- 21:15 UTC: U2.2b (native capture sheet, switched off) applied after critic and review pass. The session-2 stranger review and completeness critic found record gaps, now fixed: S-079, S-004 and S-106 reopened (a cold-start recording, the case page's own acceptance and a simulator measure were missing), phone items 393 rewritten and 397 to 400 added, rows S-133 to S-140, owner items GAS2-S2-5 to GAS2-S2-8 in OWNER-REVIEW.
- 21:40 UTC, session 2 end (window reached): END checks all green on HEAD (1,848 tests, e2e 17/17, journeys 17 OK, every browser script, contrast 0 failures, safety net 20/20, quick-lines unchanged, npm audit 9 moderate). Not reached: the pause. Left for the next session: U2.3b (colour), the rest of the U2.2b simulator check (then the native sheet goes on), the S-117 back-swipe check, U2.8 (drug and library page), then the checkpoint package and build A. New questions for you are GAS2-S2-1 to GAS2-S2-8 in `ops/OWNER-REVIEW.md`.
- 22:16 UTC (one more hour, on your word): the rest of the native-sheet simulator check passed on the SE and the Pro (locked sheet shows no note and keeps Crisis one tap away; primary above the keyboard on the small phone), so Capture now opens as a native iOS sheet (NATIVE_SHEET on, 4b910c9). S-117 and S-106 simulator checks done. S-136 applied. Building: U2.3b (colour) and five small fixes (S-139 and S-124, S-116, S-128, S-135 and S-125, S-134).
- 22:56 UTC, third sitting end: applied S-136, S-116 (two of three items), S-128, S-139 and S-124, S-134 (the filing strip), S-135 (Today's title) and S-125; gate and native check green; main fast-forwarded. U2.3b (colour) not applied again: next time it is built together with S-133 so every category changes at once. New for you: GAS2-S2-9 (the filing strip's edge in light mode). To fix before build A: at the largest text on the small phone the native sheet's Cancel and Crisis are too big (S-138).
- 19 Dec 2026, fourth sitting (UTC): applied S-138 (the native sheet's bar text capped; the note stays above the keyboard on the small phone), U2.3c colour meaning with S-133 (categories slate with icons, amber only for caution, red only for crisis), and U2.8c drug pages (one layout for all 68; every dose, maximum and caution open; the first dose drawn as a number on its line; source lines under each dose; a native fix so the number sits on the line on iPhone). Session 2 reached the pause: the before and after gallery is in `ops/audits/shots/ultracode/index.md`; build A and the ten-minute look are item 403 in `ops/TESTFLIGHT-REVIEW.md`. New for you: GAS2-S2-10 to GAS2-S2-14 (S2-14 needs an attending: which dose a drug page draws large).
