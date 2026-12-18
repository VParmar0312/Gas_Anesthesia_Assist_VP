# Finish-line map: every open 2.0 row and where it gets done

What this is: one line for every open ledger row placed in 2.0 (D-59), with exactly one place where it gets done and whether it must be done before App Store submission. It answers the program's §9 test 11 (every open 2.0 row has a place). Places come from `ops/prompts/ULTRACODE-PROGRAM.md` §6 and §7 (unit tables and their Row column), §8 (release steps) and §11 (the owner's list), and from each row's own Notes.

Generated from `python3 scripts/finish_line.py --list` on 18 Dec 2026 UTC (session 1, Step 0.7): 132 open 2.0 rows; four rows the Step 0.11 stranger review added afterwards (S-103 to S-105, V-D52z) are appended at the end, 136 in all. Each row was read on its own with `grep -n '^| <ID> ' ops/LEDGER.md`; C-06a names two rows and both are listed. Session 9 regenerates this map in unit U9.4: run the same command, place every new or changed row with the same seven places, and keep rows with no place at 0.

Places: a unit of this program (`unit Ux.y`, or a Step 0 item) · owner's phone list (VoiceOver, haptics, Face ID hardware, a real inbox, a TestFlight install) · consenting resident (live ACGME, D-31, D-73) · attending, D-93 (a ruling in the Final attending review of `ops/TESTFLIGHT-REVIEW.md`) · owner in App Store Connect, Supabase or Anthropic · stays "in testing" under D-60 (no live model evaluation) · after launch, with the reason · owner in GitHub or Drive settings (S-103 only).

Blocks submission: "yes" marks rows that the release steps of program §8 need (gas-prod, policy page, privacy label, listing, support URL, the supervised live filing). It also marks App Review guideline items (L-11, L-23, C-28), the security review (C-20), the store-build trims (L-07a, L-07b), the gas-prod settings (C-21, L-25, L-25b), email-code sign-in (C-32, C-06a), the icon (K-38 to K-40), account deletion (App Store 5.1.1(v)), the written zero-data-retention confirmation, the severity 4 defects and the attending rulings. The attending rows are marked yes because the V-D52 row records that the attending review happens before publishing; if the owner reads D-93 differently, those rows change to no. A row placed in a unit can still leave a phone half open; its Why says so.

## Count per place

| Place | Rows |
|---|---|
| unit of this program | 86 |
| owner's phone list | 10 |
| consenting resident | 5 |
| attending, D-93 | 8 |
| owner in App Store Connect, Supabase or Anthropic | 9 |
| stays "in testing" under D-60 | 6 |
| after launch | 11 |
| owner (GitHub and Drive settings) | 1 |
| Total | 136 |

Rows that block submission: 36. Rows with no place: 0.

## Points for the lead

- Some rows are placed in a unit but still have a phone half: S-004, S-005, S-013, S-058 (its live half rides on D-31), B-09, B-14b, K-53, L-03, L-05, Y-02a, Y-11, Y-11a, Y-11b and Z-02d. They stay open after their unit until the owner's phone check. U5.8 and U8.1 carry those steps into the phone pack.
- Some release steps in §8 have no row in this list: the production-profile build, the 15-minute sitting on it and the RELEASE-RECOVERY columns. U9.4 writes them down.

- Rows the program names nowhere but places by their notes: K-38 (U9.3 once the owner's candidates exist), C-28 (rides on C-19). C-22: U8.2 and the row's own close condition (C-22c) disagree; settle it in U8.2.
- 2.0-tagged rows placed after launch or in testing: K-20 and Y-05b (overflow only), K-23 (model half). They keep their tag; a session that finishes early may take them.
- S-030c sits in Phase S, which finish_line.py counts as 2.0 whatever its tag; its own tag says `[D-59: 2.x]` and its owner default (GAS2-S030-1) is to leave the lists as they are, so it is placed after launch.

## Rows

| Row | Status | Place | Blocks submission | Why |
|---|---|---|---|---|
| S-002 | in progress | owner's phone list | no | built and measured; only the iPhone look at the components is left (with Y-11b, at the pause) |
| S-004 | in progress | unit U2.7 | no | U2.7 names it: control budget and empty-checklist action; its phone check then goes on the phone list |
| S-005 | in progress | unit U3.3 | no | U3.3 rebuilds the log sheet; VoiceOver and haptics on the sheet then go on the phone list |
| S-006 | in progress | unit U2.6 | no | U2.6 names it: fold 12 / 60 brought to its target, budget recorded |
| S-007 | in progress | unit U3.5 | no | U3.5 names it: one primary, three lists, fold target |
| S-013 | todo | unit U5.1 | no | U1.6 (part, this session) and U5.1 name it (re-run in U8.1); the phone half stays on the phone list |
| S-014 | todo | unit U5.3 | no | U5.3 names it: six smoke flows on the simulator (re-run in U8.1) |
| S-023 | todo | owner's phone list | no | the account screen's sign-in state is seen only on a TestFlight build |
| S-030c | todo | after launch | no | tagged 2.x in its own Notes; standing default GAS2-S030-1 (leave as is) is asked at the pause; no unit builds it |
| S-058 | in progress | unit U3.4 | no | U3.4 names it: Submit all on the mock; the live-site half rides on D-31 |
| S-070 | in progress | unit Step 0 (session 1) | no | holds the Step 0 numbers and the gate log of session 1 |
| S-071 | done | unit U1.1 | no | named in its Notes |
| S-072 | done | unit U1.2 | no | named in its Notes |
| S-073 | done | unit U1.3 | no | named in its Notes |
| S-074 | done | unit U1.4 | no | named in its Notes |
| S-075 | done | unit U1.5 | yes | three severity 4 data-loss defects must not reach the store |
| S-076 | todo | unit U2.1 | no | named in its Notes |
| S-077 | todo | unit U2.3 | no | named in its Notes |
| S-078 | todo | unit U2.4 | no | named in its Notes |
| S-079 | todo | unit U2.5 | no | named in its Notes |
| S-080 | todo | unit U2.8 | no | named in its Notes |
| S-081 | todo | unit U3.1 | no | named in its Notes; development builds only |
| S-082 | todo | unit U3.2 | no | named in its Notes |
| S-083 | todo | unit U3.7 | no | named in its Notes |
| S-084 | todo | unit U3.8 | no | named in its Notes |
| S-085 | todo | unit U4.1 | no | named in its Notes |
| S-086 | todo | unit U4.2 | no | named in its Notes |
| S-087 | todo | unit U4.3 | no | named in its Notes |
| S-088 | todo | unit U4.4 | yes | severity 4 defect (type chips between the search field and its results) |
| S-089 | todo | unit U4.5 | no | named in its Notes |
| S-090 | todo | unit U4.6 | no | named in its Notes |
| S-091 | todo | unit U4.7 | no | named in its Notes |
| S-092 | todo | unit U4.8 | no | named in its Notes; off by default |
| S-093 | todo | unit U5.7 | no | named in its Notes |
| S-094 | todo | unit U6.2 | no | named in its Notes |
| S-095 | todo | unit U6.3 | no | named in its Notes |
| S-096 | todo | unit U6.4 | no | named in its Notes |
| S-097 | todo | unit U6.6 | no | named in its Notes |
| S-098 | todo | unit U7.1 | no | named in its Notes; behind a switch that is off until the attending's review |
| S-099 | todo | unit U7.4 | no | named in its Notes; off by default |
| S-100 | todo | unit U7.6 | no | named in its Notes; built only if expo-quick-actions is approved at the pause (default no) |
| S-101 | todo | unit U7.7 | no | named in its Notes; built only if expo-store-review is approved at the pause (default no) |
| S-102 | todo | unit U3.3 | yes | severity 4 defect: a wrong log answer cannot be corrected before Log |
| B-09 | todo | unit U5.1 | no | U5.1 names it; the phone half stays on the phone list |
| B-11 | todo | unit U5.2 | no | U5.2 names it: bottom-third measure, primaries moved where they fail |
| B-14b | todo | unit U5.6 | no | U5.6 simulates Face ID enrol, match and cancel; the hardware check (TestFlight 287) stays on the phone list |
| B-15 | in progress | unit U1.7 | no | U1.7 names it: the primitives on /catalogue |
| B-23 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | page written; the owner enters its URL as the Support URL in App Store Connect |
| C-06a | in progress | owner's phone list | no | lock kept and serialised; the phone check (sign in, background 1 h, reopen) rides on the next TestFlight build |
| C-06a | in progress | owner's phone list | yes | needs a real inbox and the owner's own address on a dev or TestFlight build; §8 step 3 repeats it on the production binary |
| C-32 | in progress | owner's phone list | yes | gas-dev templates written; closes when a code reaches the owner's real inbox; §8 steps 1 and 3 need email-code sign-in on gas-prod too |
| C-08 | in progress | owner's phone list | yes | App Store 5.1.1(v); built and on gas-dev, left is the TestFlight check with a synthetic account |
| C-19 | in progress | unit U9.2 | yes | U9.2 readies the policy; the owner publishes it (release step 5) |
| C-20 | in progress | unit U8.2 | yes | U8.2 and U8.3 close the security remainders, including a scan of the built .ipa |
| C-21 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | backups or PITR on gas-prod are a Supabase dashboard step |
| C-22 | todo | unit U8.2 | no | U8.2 names it with the meter's unit evidence, but its own Notes close it only with the live check C-22c (phone list); U8.2 either rewrites that close condition with the owner or leaves C-22 open |
| C-22c | todo | owner's phone list | no | needs a signed-in device build and a live model call, which sessions may not make |
| C-24 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | the written zero-data-retention confirmation from Anthropic is filed with D-67 |
| C-28 | in progress | unit U9.2 | yes | no unit names it; it rides on C-19 (U9.2) and closes when the owner publishes the policy (§8 step 5) |
| D-02a | todo | consenting resident | no | ACGME publishes no core-residency rule; a resident or program coordinator confirms (GAS2-ACGME-1) |
| D-22b | todo | consenting resident | yes | sign-in hosts are seen only by signing in to ACGME on a device; part of the live filing |
| D-31 | in progress | consenting resident | yes | one supervised live filing is on the finish line (D-59, release step 6) |
| E-06q | blocked | after launch | no | blocked on GAS2-31, whose default (fill nothing) stands; the program does not build choice (c) |
| E-08 | blocked | stays "in testing" under D-60 | no | golden-set approval; suggestions ship labelled in testing without live evaluation |
| E-23a | todo | stays "in testing" under D-60 | no | needs a live evaluation of the deployed builder, which D-60 does not allow now |
| E-31 | in progress | stays "in testing" under D-60 | no | comparing model tiers needs live model runs; GAS2-07 thresholds undecided |
| F-09 | todo | unit U7.3 | no | re-tagged by D-95; named in its Notes |
| F-09a | todo | unit U7.3 | no | re-tagged by D-95; named in its Notes |
| M-09 | todo | unit U5.8 | no | U5.8 names it: the phone pack; the owner's sitting on build 1 closes it |
| M-12 | in progress | unit U6.1 | no | U6.1 names it: library pages and glance chips on a fresh blind set |
| M-18 | in progress | attending, D-93 | yes | five differences are left for an attending; the final review comes before publishing |
| V-D52 | todo | attending, D-93 | yes | parent of V-D52f, i, m, x and y; closes when they do |
| V-D52f | in progress | attending, D-93 | yes | only V-D52f1 is open |
| V-D52f1 | in progress | attending, D-93 | yes | the not-verified drug statements need a source or the attending's ruling |
| V-D52x | blocked | attending, D-93 | yes | a crisis-step change waits for the final attending review (item 389) |
| V-D52y | blocked | attending, D-93 | yes | an arrest-dose change waits for the final attending review (item 388) |
| V-D52i | blocked | consenting resident | no | D-52 default built; the program's caudal practice needs a resident or program coordinator (GAS2-ACGME-1) |
| V-D52m | blocked | attending, D-93 | yes | three crisis-card values with no trial dose; a ruling, not a session change |
| W-08 | in progress | owner's phone list | no | web path works end to end; native speech is W-08a and the phone check is left |
| W-11 | in progress | consenting resident | no | Password AutoFill in the ACGME web view needs an ACGME account on a device (TestFlight 188) |
| W-14 | in progress | after launch | no | what is left is bullet length, which closes with Y-05b's sourced batches |
| Y-02a | todo | unit U5.1 | no | U5.1 names it: AX5 through simctl |
| Y-05b | in progress | after launch | no | 1,841 items reworded one sourced setup per commit; overflow only in this program |
| Y-11 | blocked | unit U1.8 | no | U1.8 names it; stays open until the phone look at the pause |
| Y-11a | todo | unit U1.8 | no | U1.8 names it (D-103); stays open until the phone look at the pause |
| Y-11b | in progress | unit U2.2 | no | U2.2 names it: Capture as a native sheet |
| Y-14 | todo | after launch | no | usability sessions with residents on build 2 and after the final build |
| Y-21 | todo | after launch | no | measured in Y-14 sessions; no analytics (D-07) |
| Z-02d | todo | unit U5.1 | no | U5.1 names it: an action above the fold at the largest text size |
| P-01 | blocked | owner in App Store Connect, Supabase or Anthropic | no | the owner adds the plugin marketplace on claude.ai (GAS2-HQ-1) |
| P-02 | in progress | after launch | no | a plan-only rerun that waits on P-01; does not block 2.0 |
| P-04 | in progress | unit U5.5 | no | U5.5 names it: Release-build simulator numbers |
| P-06 | in progress | unit Step 0.11 (session 1) | no | re-tagged by D-95; the widgets memo; building is an optional track on the owner's word |
| P-07 | in progress | unit U8.2 | no | U8.2 names it; its findings are separate L rows |
| P-09a1 | todo | unit U7.2 | no | named in its Notes; labels only, no live run |
| P-09d | todo | stays "in testing" under D-60 | no | a live scoring run with the owner's eval token; not allowed now |
| P-09e | todo | unit U7.2 | no | named in its Notes; $0, offline |
| R-2027-01 | todo | after launch | no | a monthly loop, process only |
| R-2027-02 | todo | after launch | no | a monthly loop, process only |
| K-20 | todo | after launch | no | re-tagged 2.0 by D-95 but only on the program's overflow list; no unit builds it unless a session finishes early |
| K-21 | todo | unit U6.7 | no | U6.7 names it: Text my attending |
| K-23 | todo | stays "in testing" under D-60 | no | its one-call-a-day model half needs live calls (D-60 FR5); the rules half is K-23a (U3.6) |
| K-23a | todo | unit U3.6 | no | named in its Notes |
| K-24 | todo | unit U7.3 | no | re-tagged by D-95; named in its Notes |
| K-29 | in progress | unit U7.5 | no | named in its Notes; built only if RECAP.md is approved at the pause |
| K-29a | todo | unit U6.5 | no | named in its Notes |
| K-31 | blocked | owner in App Store Connect, Supabase or Anthropic | no | the owner allows the vendor hosts in the cloud research environment (GAS2-K31-1) |
| K-36a | todo | unit U6.3 | no | named in its Notes |
| K-38 | in progress | unit U9.3 | yes | not in U9.3's Row column (§7 names K-39 and K-40); U9.3 makes the boards and the pick once the owner's §11 candidates exist |
| K-39 | todo | unit U9.3 | yes | U9.3 names it: layered artwork once the owner's art exists |
| K-40 | todo | unit U9.3 | yes | U9.3 names it: the icon in the final test build |
| K-53 | in progress | unit U5.6 | no | U5.6 probes the redirect on the simulator; React Native fetch on a phone stays on the phone list |
| L-01 | todo | unit U5.3 | no | U5.3 names it: Maestro smoke on the Mac |
| L-02 | todo | unit U5.3 | no | U5.3 names it: six core flows |
| L-03 | todo | unit U8.2 | no | U8.2 closes the simulator half; VoiceOver stays on the phone list |
| L-04 | todo | unit U5.5 | no | U5.5 names it: cold start and time to log |
| L-05 | todo | unit U8.2 | no | U8.2 closes the simulator half; airplane mode on a signed build stays on the phone list |
| L-06 | todo | unit U5.4 | no | U5.4 names it (re-run in U8.1) |
| L-07a | in progress | owner's phone list | yes | release checklist L-07: store build trimmed; a phone confirms reminders fire and no Local Network prompt |
| L-07b | in progress | owner's phone list | yes | release checklist L-07: lockfile applied; left is a TestFlight build with the patch bumps |
| L-08 | blocked | attending, D-93 | yes | the owner records reviewer names before launch (D-25); never filled in by a session |
| L-11 | in progress | unit U9.2 | yes | U9.2 names it; repeated on the submission day |
| L-12 | todo | unit U9.4 | no | U9.4 names it for the hand-over; residents are invited from build 2 |
| L-13 | blocked | unit U9.2 | yes | U9.2 finalises the answers; the owner enters them in App Store Connect (release step 5) |
| L-14 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | Pages serve the page; the owner confirms the Support URL in App Store Connect |
| L-15 | todo | stays "in testing" under D-60 | no | re-measuring on the release model is a live evaluation |
| L-17a | in progress | unit U9.2 | yes | U9.2 names it: final listing; the filing line follows GAS2-L17-1 |
| L-23 | in progress | unit U8.2 | yes | App Review 5.1.3(ii); U8.2 settles the policy wording, done when C-19 is published |
| L-24 | in progress | after launch | no | app side built; closes with the native Siri intent B-29c, which is 3.0 work |
| L-25 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | closes with L-25b, a Supabase setting the owner chooses |
| L-25b | in progress | owner in App Store Connect, Supabase or Anthropic | yes | the owner sets sign-up and email limits on gas-dev and gas-prod |
| L-27 | in progress | owner in App Store Connect, Supabase or Anthropic | yes | gas-prod needs its migrations, functions and Anthropic key (GAS2-PROD-2, release step 1) |
| S-103 | blocked | owner (GitHub and Drive settings) | no | GAS2-HQ-2: the repository is public and holds the textbook Drive IDs; urgent, though not an App Store item |
| S-104 | todo | unit: overflow (program §7) | no | D-94 records; its first two parts must precede GAS2-HQ-1 step 2 |
| S-105 | todo | unit U3.8 | no | exported summary and D-88 wording; fits U3.8 (dates and states) |
| V-D52z | todo | unit: overflow, a sourced session (program §7) | yes | dose lines whose source line does not show the number; fixed with sources read before submission |
| S-106 | todo | unit U2.6 | no | Today rework puts the one Crisis chip in the first screen on the small phone |
| S-107 | todo | unit U5.1 | no | lock cover at the largest text size, checked with the largest-text pass (or overflow) |
| S-108 | todo | unit U4.2 | no | the OR tab rework removes the filled primary (rule 1) |
| S-109 | todo | unit: overflow (program §7) | no | pediatric preparation layout; no unit covers this workspace |
| S-110 | in progress | unit U1.6 | no | rebuilt next session with GAS2-U16-1 default (a) unless the owner answers otherwise |
| S-111 | done | unit: session 1 stranger-review fixes | yes | a delete must never complete while Gas is locked |
| S-112 | todo | unit U5.1 | no | Tile and Grid at the largest text size, with the clip detector fix |
| S-113 | todo | unit: next session's first round (program §6 follow-ups) | no | small follow-ups from the end review |
| S-114 | todo | unit: next session's first round (program §6 follow-ups) | no | kit test coverage of the U1.7 files and U1.7 nits |


Updated at the end of UltraCode session 1 (18 Dec 2026 UTC): statuses refreshed from `finish_line.py --list`; S-106 to S-114 added. Open rows in this table: 139 (finish_line.py lists 138 open 2.0 rows); open rows that block submission: 35; rows with no place: 0. The per-place counts at the top are from the first version (Step 0.7).
