# Decisions digest (binding owner decisions, one line each)

From `ops/DECISIONS.md` on 13 Dec 2026 (run 132). Superseded decisions are listed only by what replaced them. The
full row (owner's words, what it rules out) is in `ops/DECISIONS.md`; that file wins if this digest disagrees.

| ID | Still binds | One line |
|---|---|---|
| D-01 | yes | ACGME filing pre-fills ACGME's own form (or the resident's own agent files); never vendor access to the resident's ACGME account |
| D-02 | no | Superseded by D-13 |
| D-03 | yes | Everything free for now; no paywalls, trials or case caps; paid ideas go to `ops/OWNER-REVIEW.md` §E |
| D-04 | yes (not built) | Program side runs on a de-identified copy of case data that syncs by default |
| D-05 | yes | Do not regress App Store 1.4.1 (physical harm), the support-URL outcome or FDA clinical decision support guidance |
| D-06 | no | Superseded by D-12 |
| D-07 | yes | De-identify on the device before any network call, show what was removed; LLM only via a no-log, zero-retention proxy; no PHI stored |
| D-08 | yes | Sign in with Apple whenever any third-party sign-in exists |
| D-09 | yes | Paste-to-plan needs a 50+ case synthetic golden set with per-field accuracy before release; never invent a citation |
| D-10 | yes | Atlas images openly licensed or original only, licence per image (extended by D-40) |
| D-11 | yes | Gas 2.0 builds on the refurbishment codebase in `expo/`, keeping the App Store identity |
| D-12 | yes | Nothing in the v1.0.0 app is withheld or gated; content changes only as cited Corrections; never invent a reviewer |
| D-13 | yes | Resident signs in to ACGME once in a background in-app tab; Gas fills, and submits when the resident taps Submit in Gas; filed only after read-back |
| D-14 | yes | Dose calculators without limits, every formula shown |
| D-15 | yes | Backend is Supabase |
| D-16 | yes | Claude is the primary AI provider, on the backend |
| D-17 | yes | Testers and faculty come after a working TestFlight build |
| D-18 | yes | 2.0 focus: UI overhaul, seamless ACGME logging, regional atlas, paste/dictate → plan → ACGME, case setup reference, guideline watch, neuraxial timing, glove- and voice-friendly |
| D-19 | yes | Every idea, finding and feedback becomes a ledger row the same session |
| D-20 | yes | TestFlight build is the full demo build, not a reduced one |
| D-21 | yes | AI spend ceiling $5–15 per user per month; $100 per month for the guideline-watch agent |
| D-22 | yes | Claude features: plan → ACGME log, to-do and prep page, attending preference updates, multiple-choice clarifications, improve the plan only when appropriate, plan notes |
| D-23 | yes (not built) | Guideline-watch agent changes content for major society guideline changes; other updates colour-coded by evidence strength (never colour alone) |
| D-24 | yes (intent) | Later business model: at least $50 per user seat, $200–1,000 institutional; free at the beginning |
| D-25 | yes | Resident and physician names finalized by the owner before launch; agents never fill in a name |
| D-26 | yes | Build and release on EAS with continuous native generation, local Xcode builds possible |
| D-27 | yes | Owner stays sole account holder; keep a later move to a company cheap |
| D-28 | no | Superseded by D-30 |
| D-29 | yes | Anticoagulation table follows the ASRA 5th edition, every change logged in Corrections |
| D-30 | yes | Pediatric succinylcholine keeps the v1 weight rule (2 mg/kg under 2 kg, else 1.5 mg/kg) until a pediatric anesthesiologist reviews it |
| D-31 | yes | Anticoagulation table complete and production ready against ASRA 5th edition; on the attending review list |
| D-32 | yes | Content finalization happens with attendings through TestFlight after the build; questions tracked in `ops/TESTFLIGHT-REVIEW.md`, never blocking rows |
| D-33 | yes | Merge finished session work into `main`; sessions start from `main` |
| D-34 | yes | Rows needing outside sources run where the source is reachable, or say exactly what the owner must do |
| D-35 | yes | Priority is high-quality, innovative features; unverified values go to `ops/TESTFLIGHT-REVIEW.md` only, never into the app |
| D-36 | done | EAS and Anthropic set-up came later from the owner (see D-42, D-53) |
| D-37 | yes | Research environment exists for source rows |
| D-38 | yes | Fifth PONV consensus (Gan et al.) in the Drive is the PONV source |
| D-39 | yes | Siri takes free-text case descriptions → draft cases confirmed with Yes on next open |
| D-40 | yes | The POCUS Atlas images (CC BY-NC 4.0) allowed only while Gas is free with no ads; credits per image |
| D-41 | yes | Labeled-only ultrasound frames are fine for now |
| D-42 | record | EAS migration done and tested on the owner's phone |
| D-43 | record | Textbook library reorganized into four collections |
| D-44 | yes | Case checklists are case-specific and drawn from the textbooks, never generic |
| D-45 | yes | Owner reviews TestFlight builds of `main`; app shows its build commit |
| D-46 | yes | Web preview or dev build after sessions; TestFlight every 1–2 weeks; feedback via GitHub issue form |
| D-47 | record | Drive Knowledge Base routes textbook reading |
| D-48 | yes | Gas serves the resident's tool and learning equally; any one detail builds one case; less prose, Tool view first; Capnolog is the bar to match and beat |
| D-49 | yes | Filing: one tap File now after logging, and a weekly reminder (only when cases wait) opening File all ready; the tap is the Submit |
| D-50 | yes | ACGME sign-in as automatic as possible: session persists in the web view; iOS Password AutoFill after Face ID; Gas never sees the password |
| D-51 | yes | Claude works in the background: no model names on everyday screens, "Suggested" marker until accepted, disclosure where rules require |
| D-52 | yes | Content disagreements: research, adopt the literature-supported textbook view (else the more specialized text), cite in app, keep on the review list; no questions in the app |
| D-53 | yes | `gas-dev` Anthropic workspace used sparingly; one capped "case builder" request per input; key only in secret stores |
| D-54 | yes | Old key revoked; Edge Function deployed through the Supabase connector |
| D-55 | yes | Middle tab goes straight to the generated case; the case page holds setup, drugs, calculators, to-dos, notes, attending; ask for missing ACGME fields; one tap logs the day's cases |
| D-56 | yes | Middle tab stays named "OR"; zero retention requested |
| D-57 | yes | Anthropic zero retention confirmed; TestFlight is a good-faith copy of release, every feature in, AI included; consent is one in-flow tap |
| D-58 | yes | Alternate Claude and Codex, one writer at a time; finish 2.0 in stages; original illustration and purposeful motion; 3.0 priority: personal case companion and regional atlas, then collaboration and program tools; defer simulations and personalized curricula |

Proposals not yet decided (bind nothing): ADR-001 filing, ADR-002 privacy, ADR-004 build (adopted as D-26 unless
overridden), ADR-005 AI budget, `ops/PLAN.md` build order.
