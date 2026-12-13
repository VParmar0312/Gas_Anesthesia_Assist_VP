# Feedback to date and its status

Collected 13 Dec 2026 (run 132). Sources: GitHub issues labelled `feedback` (`gh api`), `ops/FEEDBACK.md`, owner
feedback recorded in `ops/DECISIONS.md` and in ledger notes (`ops/LEDGER.md`).

## What exists

| Source | Count | Note |
|---|---|---|
| GitHub issues labelled `feedback` (open or closed) | **0** | The issue form exists (R-04, `.github/ISSUE_TEMPLATE/feedback.yml`); the owner has not filed one yet |
| `ops/FEEDBACK.md` rows | **0** | Template only |
| Tester feedback (residents, faculty, students) | **0** | No testers yet: L-12 TestFlight beta is `todo` (D-17: testers after a working TestFlight build) |
| App Store ratings of v1.0.0 | **2 ratings, 5.0**, no written review shown | https://apps.apple.com/us/app/gas-anesthesia-companion/id6759681611, opened 13 Dec 2026. The listing text still opens "EDUCATIONAL USE ONLY" and calls the app AnesthAssist |
| Owner feedback in chat, recorded as decisions or rows | **24 items below** | All from the owner; no other person's words are in the repository |

## Owner feedback items

| Date | Feedback (short, the owner's point) | Where recorded | Rows | Status |
|---|---|---|---|---|
| 28–29 Nov | 2.0 brief: seamless ACGME logging, regional atlas, paste/dictate → plan → ACGME, case setup reference better than Vargo, guideline watch, neuraxial timing, glove- and voice-friendly | D-18 | Phases D, E, H, M, N, J | Mostly built; guideline watch (N, 0/14) and neuraxial timing guide (J-NEURAXIAL) not built |
| 29 Nov | Do not gate or withhold any v1 function | D-12 | V phase, `appstore-parity.test.ts` | Done and guarded by test |
| 29 Nov | Gas fills ACGME and submits when the resident taps Submit in Gas | D-13 | D-22, D-31 | Built; real-portal verification on iPhone open (D-31 in progress, B-15/Y-11b next) |
| 30 Nov | Keep pediatric succinylcholine weight rule until a pediatric anesthesiologist reviews | D-30 | TESTFLIGHT-REVIEW | Kept; review open |
| 30 Nov | Anticoagulation table complete against ASRA 5th edition | D-29, D-31 | V-anticoag rows | Done; on attending list |
| 1 Dec | Prioritize high-quality, innovative features; no review notices in the app | D-35 | — | Followed |
| 3 Dec | Siri takes free-text case descriptions; confirm drafts with Yes, yes, yes | D-39 | B-29a–m | Built; device check in TestFlight list |
| 3 Dec | Use The POCUS Atlas images for a comprehensive regional section | D-40, D-41 | H phase, H-35, H-39 | Built (43/53 H rows); unlabeled frames await the owner (H-39) |
| 3 Dec | Comprehensive positioning, medications, ultrasound guidance, structures per block | H-38 | H-38 | Done |
| 6 Dec | Generic procedure cards read as prompts | D-44 | M-06 | Done |
| 6 Dec | Every procedure page ended with the same four generic checks | D-44 | M-07 | Done (455 setups) |
| 6 Dec | Case-specific minutiae from the textbooks, cesarean first | D-44 | M-08 | Done for every listed case |
| 6 Dec | "A lot of text and not colour-coordinated" | M-10 | M-10 | Done for setups and checklists; other library pages unchanged (B-15) |
| 6 Dec | Quick setup vs full knowledge | M-11 | M-11 | Done |
| 6 Dec | A concise and an elongated version of each section | M-12 | M-12 | **Open (todo)** |
| 6 Dec | Favourite checklists | M-13 | M-13 | Done |
| 6 Dec | Import a checklist | M-14 | M-14 | Done; not tried on a phone |
| 6 Dec | Add a setup checklist to the case to-do list | M-15 | M-15 | Done |
| 6 Dec | Wants to review a current build and send detailed feedback | D-45, D-46 | M-09, R-04 | **Open**: M-09 todo, no issue filed |
| 7 Dec | Serve residents as a tool (any one detail → case) and learners equally; less prose; Capnolog is the bar (32 Capnolog screenshots) | D-48 | W phase (43/49) | Largely built; W-11, D-22b need a real resident |
| 7 Dec | Filing as frictionless as possible: File now and a weekly File all ready | D-49 | W-10 | Built; device verification open |
| 7 Dec | ACGME sign-in automatic with Face ID, Gas never sees the password | D-50 | W-11 | Built as session persistence + Password AutoFill; device verification open |
| 9 Dec | Middle tab goes straight to the generated case; ask for missing ACGME fields; one tap logs the day | D-55 | W-17–W-21, K-23–K-28 | W rows built; K-23 day wrap-up todo |
| 12 Dec | A high-quality first-run tour with short animations | Y-16 | Y-16, Y-16a, Y-17 | Memo and six scenes done; animation pipeline Y-17 todo; welcome study kept outside the app pending approval |
| Run 122 | TestFlight builds broke after a Supabase deploy | X-12 | X-12 | Done |

## What this means for the review

- The app has had **no user feedback beyond the owner**. Every claim about what residents want rests on the owner's
  briefs, the Capnolog comparison and public reviews of other apps (`COMPETITORS.md`).
- Open owner asks: M-12 key points, M-09 build review, K-23 day wrap-up, Y-17 tour animations, N (guideline watch),
  J-NEURAXIAL.
- 322 lines of content and device checks wait in `ops/TESTFLIGHT-REVIEW.md` for the owner and attendings (D-32).
