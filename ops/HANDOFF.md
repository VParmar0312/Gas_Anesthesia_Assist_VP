# Handoff: Gas 2.0

**Written:** 2026-11-28; **updated** 2026-12-11, 116th run; earlier 2026-11-29, second session (branch `claude/gas-2-0-plan-vpqc9l`). **Purpose:** everything a new
session, or a different model, needs to continue with no chat history. Structure:
`studio-hq/standards/LEDGER-SPEC.md` §6.

---

## 1. Prompt to paste into the next session

The full prompt is `ops/NEXT-SESSION-PROMPT.md`. Short version:

```text
You are continuing Gas 2.0 ("Gas: Anesthesia Companion"), an Expo / React Native anesthesia app on the App Store,
being overhauled around effortless ACGME case logging. Repos: VParmar0312/Gas_Anesthesia_Assist_VP (app in expo/)
and VParmar0312/studio-hq. Start from `main` (D-33) unless HANDOFF §2 names a newer branch. Commit per unit of work, push often, no
pull request unless I ask. Read AGENTS.md, ops/HANDOFF.md, ops/LEDGER.md, ops/DECISIONS.md (D-01–D-26; never re-ask)
and ops/OWNER-REVIEW.md. Run the starting checks in HANDOFF §3, print `python3 scripts/ledger.py summary`, and work
rows in the build order of ops/PLAN.md §5. Every new idea, finding or piece of my feedback becomes a ledger row
(D-19). Before you stop: run the checks, update the ledger, this handoff and OWNER-REVIEW, push both repos, update
studio-hq PORTFOLIO and OWNER-QUEUE, and tell me the next row. Use the installed Claude Code plugins where a row
matches them (NEXT-SESSION-PROMPT §3); skills are advice, DECISIONS and cited sources win.
```

**Plugins (7 Dec 2026):** once the owner adds them on claude.ai (studio-hq HQ-11, ledger P-01), run the one-time plan
session `ops/prompts/PLUGIN-AUDIT.md` before the next build run; its findings become rows in B, C, E, K and L.

## 2. Where things stand

Run `python3 scripts/ledger.py summary` for the live table. On 6 December 2026 (end of the sixty-eighth run): **358
of 589 rows done** (A 7/7, 0 8/8, B 31/62 with B-29b in progress, C 1/26, D 47/56 (D-33a blocked on GAS2-28), E 23/51 (E-06g blocked on TESTFLIGHT-REVIEW 108; E-06a2 on phase C), G 43/46, H 39/49 with
H-39 blocked on the owner, K 1/18, M 60/64 with M-05 and M-08 in progress, V 98/101; the rest not started).

**Branch:** `main` holds all work (D-33): fast-forwarded to `claude/zen-hamilton-kczdm1` at the end of the
sixty-eighth run, after the checks in §3 passed. Start new branches from `main`.

**Plugin set-up (7 Dec; studio-hq session, no app code changed):** Phase P (9 rows, plugin-assisted audits) added;
`ops/prompts/PLUGIN-AUDIT.md` (one-time plan session) and a revised `ops/NEXT-SESSION-PROMPT.md` (D-01–D-51, phases W,
Y, Z, P, feedback inbox, build advice, plugin use per row). P-01 is blocked on the owner adding the plugins (HQ-11).

**Plugins (7 Dec, plugin-audit session, branch `claude/exciting-clarke-4wp4ea`, plan only, no app code):** none of
the studio plugins were in the session (`ListPlugins` empty; no expo, Callstack, app-intents, widgets, swiftui-pro,
swift-concurrency-pro, supabase, DeepEval or Security Guidance skill), so no skill helped and none can be judged
unhelpful yet. P-01 stays blocked (HQ-11). Done without plugins: P-04 measured baseline and P-07 manual security pass
(`ops/audits/2026-12-07-plugin-audit.md`). New rows: B-37–B-42 (performance; before numbers in each row), L-18–L-26
(security; high: L-18 de-identifier name shapes, L-20 app lock before the persistent ACGME session). Review notes in
`ops/THREAT-MODEL.md` §5. Rerun `ops/prompts/PLUGIN-AUDIT.md` in a new session once the plugins show.

**116th run (11 Dec; no owner input (GAS2-35 default A taken), no feedback issues; `main` 80aa603 at start; owner asleep, asked to keep working until the limit):** **B-06a step 1 (1c51f5c): Expo SDK 54 → 55** (React Native 0.83.10, React 19.2.0, expo-router 55): check 826/826, e2e 15/15, web and iOS export 0, render 18 routes 0 errors, prebuild ok, iOS target still 15.1; `npm audit` 29 → 28 (22 moderate, 6 high). Stopped at 55 because SDK 56+ raise the minimum iOS to 16.4: owner question **GAS2-36** (A: accept and continue to 58; B: stay on 55; default A). Native diff 54 → 55: expo-dev-client adds `NSLocalNetworkUsageDescription` and `_expo._tcp` to Info.plist and a build phase that strips both from non-Debug builds (TestFlight row 205 checks there is no Local Network prompt). **B-25 done** (c10c6cb): `scripts/a11y-audit.js` (axe-core 4.14.1 on the web export, 20 routes): axe nodes 24 → 0, targets under 44 px 7 → 0; record and VoiceOver checklist `ops/audits/2026-12-11-a11y-baseline.md` (TestFlight row 204). **B-24 done** (884a8a6, c42afc3): the pediatric preparation badge "PENDING PEDIATRIC / DEVICE REVIEW", four "unavailable" module texts, Discovery "MONOGRAPH PENDING" and the propofol status sentence removed (Corrections 2 rows); `tests/product-copy.test.ts` +4 patterns. **B-13 done** (one `components/ui/useReducedMotion.ts` hook for every stack and animation; v1 stack and crisis-card press now follow Reduce Motion; `tests/reduced-motion.test.ts`). **B-21 done** (`scripts/screenshots.js`: 21 routes × SE/15/Pro Max × light/dark = 126 shots, contact sheet, automatic checks for page errors, sideways overflow, cut-off and mid-word breaks). **B-22 done** (Library tiles broke "Pharmacology"/"Anticoagulation" mid-word on SE and 15: `utils/textFit.ts`, 2 → 0; review `ops/audits/2026-12-11-screenshot-review.md`; OR-on-SE layout finding → new row Y-03a). **L-09 done** (judgment reminder in About, `content/judgment.ts`; `tests/copy-check.test.ts` locks endorsement scan, reminder, D-51 Suggested markers, no vendor names on screens). **L-13 blocked** on owner question GAS2-37 (inventory `ops/audits/2026-12-11-privacy-inventory.md`: email, user ID, AI usage record leave the phone; compare with App Store Connect). **E-17 done** (`content/caseRisk.ts`: STOP-Bang, Apfel, RCRI pre-filled from the case's own text by rules, with evidence; negation → No, doubt/family history/conflict/former smoker → unanswered; tool screen takes Yes/No answers from the link via `choicesFromParams`; ARISCAT → E-17a, blocked on G-28). Tests 826 → 848. **Lessons:** (1) pin SDK versions from `bundledNativeModules.json` (`npm pack expo@55`); changelogs come from the package tarballs (`package/CHANGELOG.md`; expo, expo-router, webview and gesture-handler ship none). (2) `npx expo prebuild --platform ios --no-install` runs on Linux and shows the native diff; diff Info.plist, Podfile and pbxproj between SDKs. (3) React Native Web 0.21 ignores `accessibilityValue`; use `aria-valuemin/max/now`. (4) A hand-written `accessibilityLabel` that differs from the visible text fails WCAG 2.5.3 (Voice Control); let the visible text be the name.

**115th run (11 Dec; no owner input, no feedback issues; `main` a15e2dc at start):** **P-03 done** (f1b1412): `ops/audits/2026-12-11-expo-upgrade-audit.md`. The latest Expo SDK is 58 (58.1.2, React Native 0.88.2; 59.0.0 is tagged `next`). Trial upgrades of throwaway git worktrees: SDK 55 and 58 both install, type-check and pass 826/826; SDK 58 also passes e2e 15/15, exports web and iOS, renders 16 routes with 0 errors, and lowers `npm audit` from 29 (5 high) to 9 (0 high). It grows the iOS bytecode by 1.9 MB (expo-router 58 brings reanimated and worklets) and moves react-native-webview to 14 (the ACGME tab) and gesture-handler to 3, which only a device can check. Plan: one SDK per commit, 54 → 58 (B-06a, notes updated), then a TestFlight build. **B-06h done** (569a931): the SDK 58 lint rules (eslint-plugin-react-hooks 7.1.1, now an npm override) found 12 errors in 8 files; all fixed with behaviour unchanged (new `components/ui/usePagedCount.ts` for the Log and catalog pages; state adjusted during render instead of in effects; lazy `Date.now()`; latest-value refs in layout effects). New rows B-06h, K-30 (EAS Update, evaluate). Owner question added: should B-06a land on `main` before a TestFlight check (OWNER-REVIEW 115th run). Tests stay at 826. **Lessons:** (1) `npx expo install --check` and `--fix` call api.expo.dev, which this environment blocks; pin versions from the target SDK's `node_modules/expo/bundledNativeModules.json` (`npm pack expo@<version>`). (2) Trial an upgrade in `git worktree add --detach <scratch> HEAD`, not in a copy of `expo/`: tests read `supabase/`, root files and git. Remove the worktree at the end. (3) perf-check times depend on the machine: this run's container (restarted mid-session) ran Today at 1,400–1,600 ms against 939 ms last run, with the commit before and after B-06h equal. Compare builds only within one run, back to back. (4) Synthetic Log cases need lowercase techniques ("general"); anything else reads as damaged data and the Log shows the recovery notice.

**114th run (11 Dec; no owner input, no feedback issues; `main` 00dc002 at start):** **B-40 done** (c86d15f): the setup data is split into `expo/content/caseSetupIndex.ts` (320,315 bytes: id, title, aliases, summary, Jaffe section, sources, related; the start-up path imports this) and `expo/content/caseSetupBodies.ts` (1,809,759 bytes of section text, keyed by id). `caseSetups.ts` now only joins the two and is loaded the first time a setup page or a generated checklist needs it, through `setupById` and the lazy `quick`/`learn` getters in `content/setupEntries.ts`. **A new setup is now one record in `caseSetupIndex.ts` plus one body in `caseSetupBodies.ts` with the same id** (tests/setup-split.test.ts fails otherwise, and fails if app code imports `caseSetups` or `caseSetupBodies` as a value). Data checked deep-equal to the old file (457 setups). perf-check medians of 3, before → after: Today 1,063 → 939 ms, Plan 1,235 → 1,079 ms, Log 995 → 904 ms, heap Today 22 → 18.4–19.6 MB; bundle size unchanged by design. **B-41 tried and not adopted:** expo-router async routes for web split the export into 50 files but made every screen about 20% slower (Today 939 → 1,158 ms, Plan 1,079 → 1,306 ms), so `app.json` is unchanged. Tests 822 → 826. P-04's build rows (B-37–B-42) are all done; P-04 stays in progress for the dev-build cold-start measure on a device. **Lessons:** (1) Measure the most a refactor can gain before building it: emptying the setup bodies in a scratch export showed the ceiling (Today about 5–12%, heap −3.6 MB) in one export. (2) `Object.defineProperties` getters on catalog entries keep every consumer unchanged; spreading an entry (`{...e}`) would call them, so keep entries unspread on start-up paths. (3) Prettier moves `require(...)` onto its own line; put the `eslint-disable-next-line` comment directly above the `require` line, as in `services/supabase.ts`. (4) In bash, `cd x && ( … ) &` puts the `cd` in the background too; the next foreground command runs in the old directory.

**113th run (11 Dec; owner deployed case-build v8; no feedback issues; `main` 5dda2c6 at start):** L-29 done: v8 is listed on gas-dev and a synthetic "retired coal miner from Big Laurel…" was refused 422 ($0). Performance rows from the P-04 audit, each measured before and after with the new `scripts/perf-check.js` (B-42, cd5e5dd; web export, 393×852, 4× CPU throttle, synthetic cases seeded as `gas:cases:v1`): **B-38** Log history in pages of 50 with a memoized card and a deferred search: 1,000 cases 4,222 → 1,772 ms, DOM 8,229 → 631, filter 1,185 → 136 ms (3,000 cases 1,905 ms, DOM 631). **B-37** lucide icons imported one file each through `components/ui/icons.ts`: iOS bytecode 8,046,444 → 6,788,348 bytes, modules 3,313 → 1,707, web JS 7,099,145 → 5,230,549 bytes. **B-39** Plan/Library/Tools catalog in pages of 40: Plan 2,566 → 1,262 ms, DOM 5,662 → 648, heap 51 → 23.4 MB. Tests 820 → 822. B-40 (lazy case setups) not started: `content/caseSetups.ts` (2,113,804 bytes) is read synchronously by 11 modules (catalog, caseChecklists, boardChecklists, caseWorkspace, acgme/parsePlan, acgme/planOutput, ai/caseBuild, services/caseBuild, CaseWorkspace, paste-plan, case/new, today/preflight); a split needs a small index module (id, title, category, aliases) for search and parsePlan and a loader for bodies, with every consumer moved to it. **Lessons:** (1) `Screen` is a ScrollView, so long lists page with a "Show N more" button plus `useDeferredValue`/`useMemo` rather than FlatList; reset the page count in an effect on the filter inputs. (2) lucide-react-native's root import pulls all 1,600 icons into the Hermes bundle; deep paths `lucide-react-native/dist/esm/icons/<name>` need a module wildcard declaration (`types/lucide-icons.d.ts`). (3) perf-check times move between runs by about 10%; compare DOM counts and heap for structure, times for direction, and take before and after from the same script in the same run.

**112th run (11 Dec; owner deployed case-build v7; no feedback issues; `main` d8a5007 at start):** L-25a done: a synthetic "they farm in Elsmere…" was refused 422 by v7, which only code from 8e858c6 on does, so v7 also carries the daily ceiling (the 429 path needs a signed-in resident, TestFlight row 197). L-29 built (80e5f07), in progress until the owner redeploys (v8): `public.ai_hold` (service_role only) locks, re-checks both ceilings with holds in flight, and writes a worst-case row; the function corrects it after the answer (`deps.settle`), zeroes it on a model API refusal, leaves it at the worst case otherwise. Applied to gas-dev. New `scripts/pg-migration-check.py`: every migration on a throwaway local Postgres 16, 16 checks (concurrency with the lock 4 of 10 allowed, without it 10 and $15.30; privileges; the updated_at trigger P-08 could not exercise on gas-dev). Tests 819 → 820. **Lessons:** (1) this sandbox's proxy adds the eval token to every request to gas-dev's case-build, so a "no sign-in" probe from here runs on the paid eval path; there is no way to test the anonymous path from the cloud (one call, $0.0008, logged). (2) Local Postgres 16 is in the image: test SQL behaviour there, not on gas-dev. (3) There is no Deno here: type-check `supabase/functions/case-build/index.ts` with `npx tsc --strict --noImplicitAny false --allowImportingTsExtensions --resolveJsonModule --moduleResolution bundler` plus a small `.d.ts` that declares `Deno.env.get`, `Deno.serve`, the `npm:@anthropic-ai/sdk` default export with `APIError`, and `createClient` from `npm:@supabase/supabase-js`.

**111th run (11 Dec; no feedback issues; `main` 969b539 at start; gas-dev case-build still v6, so L-25a waits on the owner's redeploy):** P-08 done (eeb8c48): Supabase review memo `ops/audits/2026-12-11-supabase-review.md`; advisors 0 lints; built an index on `ai_usage(created_at)` for the day total and a trigger that sets `profiles.updated_at` (the resident's write on it revoked), both applied to gas-dev; `tests/supabase-schema.test.ts` checks every migration (RLS, no anon grants, `(select auth.uid())`, invoker functions with a fixed search path). New row L-29: parallel requests can pass the budget check together. L-19b done (8e858c6, set first b359615): a town after a bare lower-case "in"/"from" is removed; held-out 0 → 19 of 20, 0 FP; L-19a 19 → 20; E-03 252/252; library spans unchanged. The server copy of the de-identifier was regenerated, so the next case-build deploy carries both L-25a and L-19b. Tests 813 → 819. **Lesson:** the owner refused a check that inserted a synthetic user into gas-dev's `auth.users`, even inside a rolled-back block. Verify on gas-dev with read-only queries (catalogue, `has_*_privilege`, advisors); schema changes only through `apply_migration`; no data writes.

**110th run (11 Dec; no feedback issues; `main` cc391d0 at start):** L-25 split into L-25a and L-25b. L-25a built (0fffb48), in progress until deployed: `reserve()` in `supabase/functions/_shared/charge.ts` also refuses with 429 `{error:"daily AI limit reached", scope:"day", resumes}` when today's spend across all accounts plus the call's worst case would pass `GAS_DAILY_CEILING_USD` (default $10, `meter.ts` `dailyCeiling`), and fails closed with 503 when the total cannot be read. `public.ai_day_spend_all()` (migration 20261210200000) is applied to gas-dev: service_role can execute it, anon and authenticated cannot, security advisor clean. The app maps scope "day" to reason `day-limit` ("paused for the rest of today", no "month"). The owner must redeploy case-build (OWNER-REVIEW 110th run); then probe it and mark L-25a done. L-25b is the Auth rate-limit dashboard setting (owner). L-24 app side (30808f3): `SPOKEN_ENTRY_MAX_DAYS` 7, `importSpoken` drops older entries; the native prune is now in B-29c's notes and SIRI.md. L-26 done (0e5bd1b): THREAT-MODEL §2 rows T17–T20. Found: `docs/privacy-policy.html` is still v1.0.0 text; noted on L-23 and for C-19. Tests 810 → 813. **Lesson:** running prettier on `supabase/functions/` reflows code the source-order test in `tests/charge.test.ts` reads (`reserve(deps`); format only the app's files, or keep calls on one line.

**109th run (10 Dec; owner deployed case-build v6 from the Mac; no feedback issues; `main` e6ee797):** C-22e done (973be55): gas-dev runs case-build v6 (verify_jwt off); four synthetic probes (L-18 all-capital and lower-case names, L-19 date without a year, L-19a town after "lives in") were refused with 422 before any model call, $0. M-18a done (bef04d4): `AdoptedView.basis: "book"` marks views that follow the more specialized book where no literature settles a difference (D-52); the screen labels them "Gas follows (book-based)". 18 added (Jaffe for procedure items, Chestnut for the cesarean propofol dose), so 90 of 95 differences have an adopted view (72 literature, 18 book). Five are left for an attending: hip fracture mortality and TURP blood loss (estimates, not choices), grading aortic stenosis (both books differ from current valve guidelines), beta-blockers in AS and N2O for craniotomy. Tests 809 → 810. **Lesson:** the owner's CLI deploy needs the real repository path and `supabase login`; give those steps with the command, not just the command.

**108th run (10 Dec; no owner input, no feedback issues; `main` e6daf0b, same commit as the end of the 107th run):** M-18 at 72 of 95 (40e8f4f): craniotomy head elevation (about 15° head up while CPP stays at 60 mm Hg or more; Tankisi 2007, Haure 2003). Searched without a usable answer: hip fracture mortality, beta-blockers in aortic stenosis, cesarean propofol dose. New row M-18a: apply D-52's fallback (the more specialized book) where no literature exists, as a separate, clearly marked kind of adopted view with its own test. 23 differences remain. **Lesson:** M-18 has reached the differences the literature does not settle; continuing PubMed searches costs a run for one result. Take M-18a next, or a Phase W or L row.

**107th run (10 Dec; no owner input, no feedback issues; `main` e11ba86, same commit as the end of the 106th run):** M-18 at 71 of 95 (ae2c9a9): lumbar fusion blood pressure goal (avoid MAP falls over 20%; deliberate hypotension in high-risk patients only when surgeon and anesthesiologist agree it is essential; ASA visual loss advisory 2019) and spinal anesthesia for one- to three-level lumbar surgery (Urick 2022, Rajjoub 2024 meta-analyses). No checklist item text changed. 24 differences remain. **Lesson:** a guideline with no PubMed abstract may still have PMC full text (`get_full_text_article`); save the result to a file and pull the sentences with a regex rather than reading 70 KB.

**106th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` d44aad3; starting checks as at the end of the 105th run, same commit):** M-18 (in progress) moved from 62 to 69 of 95 checklist differences with an adopted view (da1a5b9, b3a5c26), each citing the book it follows and PubMed papers: fascia iliaca volume for hip arthroplasty and hip fracture (30–40 mL; about 40 mL above the ligament to reach the obturator nerve; Vermeylen 2018, Cho 2024 cadaver studies), tonsillectomy admission (under 3 or severe OSA, AAO-HNS 2019), carotid sinus bradycardia (atropine; routine lidocaine infiltration did not help in two RCTs), checking the cords after thyroidectomy (examine when the voice changes, AAO-HNS 2013), hernia block (ilioinguinal/iliohypogastric; Zhou 2019 meta-analysis) and the cataract topical regimen (intracameral lidocaine, Cochrane 2020). No checklist item text changed, so no Corrections rows. Searched without an answer: TURP regional or general (PubMed finds only embolisation trials), bradycardia prophylaxis at insufflation, peribulbar volume. 26 differences remain; the list prints with `npx tsx` over `curatedChecklists` (differences without `adopted`). **Lesson:** guideline abstracts (AAO-HNS) settle admission and follow-up questions; dose and volume questions need cadaver or dose-finding studies, and technique questions often have no trial.

**105th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` 7cd3e3e):** D-15 done (da7a695): Preferences has "Remind me to log the day's cases" (Off, 4 pm to 9 pm; off by default). With a time picked, one local notification is scheduled for that hour only while cases dated that day or earlier are unlogged (`content/shiftReminder.ts`, reusing `toLogThroughToday`); it shows a count and no case detail (D-07), and a tap opens the OR tab (`reminderRoute` allows `/or` only, besides `/file/G-…`). It shares the Sunday reminder's stored setting (`shiftHour`); turning on the Sunday reminder used to replace the whole setting and now keeps the hour. Tests 806 → 809. Still blocked: C-22e (owner's Mac command), E-06q (GAS2-31 (c)). **Lesson:** when two features share one stored setting, check every writer uses a merge, not a replace.

**104th run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` = `main` abb1044; starting checks as at the end of the 103rd run):** L-19a done: a held-out set of 20 places and 20 clinical lines (`tests/fixtures/deid-l19a.json`) was committed first (119c531) and scored 0 of 20 with 1 false positive ("Ada Okafor's", a kept staff name in the possessive). The rules (8f7235a) take a cue ("lives in", "drove in from", "near", "town of"), "X County/Township" or "City, ST", and now score 19/20 with 0 false positives; bare "in Corwin" is left to L-19b (NLTagger or a place list). State codes that are also clinical abbreviations (GA, OR, MD, PA…) need punctuation after them: the first version flagged "Regional, GA or both" on 6 library pages, measured and fixed before commit (library spans stay 82). D-33a done (GAS2-28 (a), b065bd2): a board case no longer logs a placeholder ASA 2 or age band. The card asks, the case stays out of Log all ready until answered, and a workspace case started from a board line shows the same two questions under "Set before logging"; open, they count as owed, so the case is not ready to file. Four tests were changed to the new rule, each keeping its old purpose (see the commit message). E-06q is now blocked on GAS2-31: (a) "fill nothing" is the recorded default, and (c) is the owner's choice to make. C-22e is still blocked (owner's Mac command, OWNER-REVIEW 103rd run). **Lesson:** a session-built default under D-52 is still the owner's decision; a row that builds another choice of the same question waits for him.

**103rd run (10 Dec; no owner input, no feedback issues; branch `claude/kind-galileo-r1lt00` from `main` 3cebeec; starting checks all matched):** L-19 done. A held-out set (`tests/fixtures/deid-l19.json`, 22 identifiers, 18 clinical lines) was committed before any rule (73729c6) and scored 5 of 22. The new rules (f4fb6b9) cover: dates without a year after a date word in any case ("DOS 3/4"), month and year ("12/2026", "March 2026"), named hospitals and clinics, initials before an age or after a cue ("J.S. 45M", "pt K.M."), and plate and serial numbers after their label. They now score 22/22 with 0 false positives. "TOF 3/4", "1/2 NS", "BP 120/80", "Strength 5/5" and "M.D." stay. E-03 is 252/252, board 42/41, plans and held-out sets unchanged. Library spans went from 77 to 82: the 5 new ones are month-year dates in citations ("June 2026", "August 2010"), allowed in tests/deid-golden.test.ts, with everything else held at 77. L-19a added: bare town and county names need a place list or NLTagger. C-22e is blocked: the connector deploy failed three times because the tool call arrived as unparsable JSON. gas-dev still runs v5, so its server recheck lacks L-18 and L-19; the device still removes identifiers first. **Lesson:** a connector call carrying more than about 30 KB of escaped code fails from this session. To shrink one, bundle with `expo/node_modules/.bin/esbuild supabase/functions/case-build/index.ts --bundle --format=esm --platform=neutral --minify-whitespace --minify-syntax --external:'npm:*'`, which gives 31 KB with identical findings. Otherwise deploy from the Mac with the CLI.

**102nd run, second session (10-11 Dec, branch `claude/kind-galileo-r1lt00`):** two sessions ran the same prompt at once and both built B-14, L-20, W-15 and L-18. This one merged `main` (02d9844) and kept `main`'s lock, weekly review and documents. It kept one thing of its own: its de-identifier rules. Its L-18 set (`tests/fixtures/deid-l18-b.json`, 24 names, 14 clinical lines) was written without sight of `main`'s rules, which scored 18 of 24 with 1 false positive on it. They missed "Lindgren, Sofia" after "Pt:", "Mr. OYELARAN", "Mrs. HALVORSEN", "patient maria garcia", "pt kofi mensah is NPO" and "ms. ingrid solberg", and flagged "patient states nausea". The kept rules score 18/18, 12/12 and 24/24 on the three L-18 sets with 0 false positives; everything else is unchanged (E-03 252/252, board 42/41, the same 77 library spans, plan and spoken evals). Bare "ms" and "mr" in lower case are not titles (multiple sclerosis, mitral regurgitation). The server copy is regenerated; C-22e still deploys it. W-11 is in progress: its code side is in the build and the rest needs the phone (TESTFLIGHT-REVIEW 188).

**102nd run (10 Dec; no owner input, no feedback issues; branch equal to `main` at 6fb963c; starting checks all matched):**
- **W-15 done:** the weekly review now reads the filing states (it passed none, so filed cases still counted as ready): logged but not filed (ready, submitted and waiting for the list read, missing a field), filed on ACGME this week, changed since filing, File all ready.
- **B-14 and L-20 done:** Face ID or passcode app lock, on by default (5 min; 1 and 15 offered), over the resident's own record only: Log, case pages, File to ACGME, weekly review, board, pre-chart, paste-plan, account. Today, Plan and OR hide only their personal cards; crisis, calculators and library never lock (D-12; Face ID fails through a mask). The cover on a private screen has its own button to the crisis protocols because it hides the tab bar. Turning it off or lengthening it needs the check. The risk was live: `AcgmeTab.tsx` sets `sharedCookiesEnabled`. **expo-local-authentication ~17.0.9 is a new native module** and `app.json` gained its Face ID wording. THREAT-MODEL T6 updated. A test fails if a new top-level route is not classified as private or open.
- **L-18 done (app):** capital, lower-case and "Last, First" names. Set 1 (labelled first) 2/18 → 18/18; set 2 first run 11/12, 12/12 after a rule-order fix; both tuned; 0 false positives; earlier sets unchanged. **C-22e added:** gas-dev still runs case-build v5, so the server recheck lags until the redeploy.
- Spend: no paid model calls (total $0.0760).

**101st run (10 Dec; no owner input, no feedback issues; branch fast-forwarded from `main` at 419843f):**
- Starting checks matched except `npm audit` 25 → 29: a new upstream css-what advisory (via react-native-svg → css-select), recorded as B-06f. `npm audit fix --dry-run` would add React Native 0.89 packages, an SDK-level change for B-06a, so it was not run.
- **L-22 done:** every ACGME script that posts a reply now carries a one-time 16-byte nonce (`content/acgme/messageGuard.ts`); the filing screen accepts a message only with a nonce it is waiting for (newest 4), once. Forged and replayed messages are dropped (unit and Chromium tests). Residual risk recorded in the file: a page script that hooks JSON.stringify needs ACGME itself compromised.
- **L-21 done:** fill, structure, list, submit and show check `location.hostname` and the scheme inside the page (refusal reason `host`, with its own note on the filing screen). Tested in a Node vm stand-in page.
- **W-10 done:** the weekly reminder when cases wait. Today shows "N cases are ready to file · File all ready" on Sundays or once the oldest ready case is 7 days old (checked in the web build with a synthetic case). Phone reminder: one local notification for the coming Sunday 18:00, off until the resident taps "Remind me on Sundays", count only, cancelled when nothing waits; a tapped one may open only `/file/<Gas label>`. **expo-notifications ~0.32.17 is a new native module**; prebuild applies its plugin automatically and adds the push entitlement (aps-environment) although only local notifications are used. Not yet seen on a device.
- Spend: no paid model calls (total $0.0760).

**Hundredth run (9-10 Dec; owner input: Anthropic confirmed zero data retention; TestFlight ships every built feature, AI included, with a review list instead of gates (D-57); a step-by-step guide for GAS2-34; no feedback issues):**
- D-57 recorded. `content/aiConsent.ts`: provider facts verified (C-16 done), plan and dictation suggestions live (version 2); attending (needs F) and literature (not built) stay off because they do not exist yet, not as a gate. One-tap ask in the flow (`features/AiAsk.tsx`) on Paste a plan and the plan form (E-33i). `eas.json` base env points every build at gas-dev; L-27 moves production to gas-prod before App Store release.
- C-22d done: `case-build` v5 on gas-dev (the connector deploy worked on retry); the identifier probe returns 422.
- **D-22 done:** the filing pieces were tested but mounted on no screen. `app/file/[id].tsx` (File to ACGME), `features/filing/AcgmeTab.tsx` (WKWebView kept mounted off-screen, *.acgme.org only, other links to Safari, messages dropped unless sent from an ACGME page), `content/acgme/learnedSite.ts` (entry and list paths learned on the phone after a read-only check: D-31's missing paths), `content/acgme/filingFlow.ts` (pure steps), Log buttons (File ready cases; per-case File / Confirm / Filed). react-native-webview 13.15.0 is a new native module. W-10 (weekly reminder left), L-22 (nonce left), D-31 (owner names the pages once) in progress; D-22b added (start URL and sign-in hosts unchecked).
- Guide for GAS2-34: `ops/guides/SIGN-IN-SETUP.md`. TestFlight review rows 173-179.
- Spend: no paid model calls this run (total $0.0760).

**Ninety-ninth run (9 Dec; owner input: the middle tab keeps the name OR, the zero-data-retention request is emailed (D-56); add a weekly or monthly "Gas Wrapped" (K-29, PLAN §5 step 15); no feedback issues):**
- C-06 done: email one-time-code sign-in on Preferences → Account (supabase-js, session in expo-secure-store, a native module, so a new build). Owner switches in OWNER-REVIEW GAS2-34.
- C-22b done: case-build checks the resident's sign-in and the D-21 monthly budget before the model call and writes one `ai_usage` row after (`supabase/functions/_shared/charge.ts`, 6 tests); deployed to gas-dev as v4. The cloud proxy adds the eval token to every gas-dev request from this container, so the metered path is checked live only from a device (C-22c).
- E-33e and E-33g done: paste, dictation and plan-form saves ask the case builder for suggestions in the background (`expo/services/caseBuild.ts`); the case page shows "Suggested from the plan" (suggested fields, one-tap answers to its questions, suggested calculators) and marks suggested checklist items. Nothing is sent: the gate (`canSend`) stays closed until C-16. E-33h (first detail) waits on a golden set.
- E-03e done: names with an inner capital or apostrophe (McDonald, O'Brien, DeShawn) are removed whole; held-out 0/14 → 14/14, 0 false positives. W-03b done: "Dr. Okafor" in the first detail becomes the attending. Y-15 done: crisis chips in the crisis rose (5.57:1 light, 7.72:1 dark).
- Not done: C-22d. The v5 redeploy of case-build (E-03e de-identifier) returned Bad Gateway twice, then the Supabase connector disconnected; a probe showed gas-dev still on v4. The device removes these names before sending, so only the server's recheck lags.
- Spend: $0.0760 of the $20 gas-dev limit (two probes this run, `ops/evals/ai-spend.md`).
- No clinical content changed. Checks: 767/767 tests, e2e 12/12, web export, readability 645 pages 0 over 40 words, eval:deid 0 missed 0 false positives, plans 49/52 anesthesia and held-out sets 24/24, board 42/42 and 41/41, npm audit 25 (20 moderate, 5 high).
**Next rows (from run 99):** C-22d redeploy (connector) → C-31 remove the eval-token path before release builds → C-22c live metered check from a dev build → W-10 (File all ready) → W-11 with B-14 → E-33h.

**Ninety-eighth run (9 Dec; owner input: status of the Claude features, and the middle tab should open the generated case (D-55); no feedback issues):**
- D-55 recorded. W-17–W-21 done: the OR tab is the current case (today's unlogged case touched last, else tomorrow's) with the crisis protocols as short chips on top (MH, LAST, Anaphylaxis, Failed airway, Hemorrhage, Hypoxia, Arrest; full names as spoken labels), a switcher for the other cases, "Logged today" with what each still owes, and the old toolkit below; with no case it is the old OR screen plus Start a case. The case page body moved to `expo/features/CaseWorkspace.tsx` (shared by `/case/[id]` and the tab) and gained Drugs on this case and Blocks, tools and reading (W-21, Gas pages only), Notes (W-19, de-identified), and "Case done · log it" with owed fields asked in place (W-18; fixing a field after logging also fixes the case-log copy until filed). "Log all of today's cases (N)" on Today and the tab (W-20). Pure functions in `expo/content/caseNow.ts`, 7 tests.
- Measured (web build, 393x852): taps to the case in progress 2 → 1; crisis protocol 2 → 2 (MH chip y 174); checklist header y 460; logging N finished cases N x 2 taps → 1. Walk script: scratchpad `walk-or.js` (empty tab, start case, notes with an MRN, owed fields, log, fix after logging, two cases logged in one tap).
- New rows: K-23–K-28 (Claude ideas, evaluate), W-03b (an attending typed as "Dr. Okafor" in the first input is removed as an identifier and the attending stays blank), Y-15 (crisis chips not in the crisis colour: Button ignores `danger` with `subtle`).
- No clinical content changed. Checks: 745/745 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 196/196 0 false positives, plans 49/52 anesthesia and held-out sets 24/24, board 42/42 and 41/41, npm audit 25 (20 moderate, 5 high), all unchanged except tests (738 → 745).
**Next rows (from run 98):** unchanged from run 97: C-06 email one-time-code sign-in on gas-dev → C-22b wire meter.ts into case-build → C-31 → E-33e (the paste, dictation and plan-form screens call the case builder; its questions become the W-18 choices, E-27). Then W-03b, Y-15, W-10 (File all ready), W-11 with B-14.

**Ninety-seventh run (9 Dec; owner input: the pasted key is revoked and deleted (C-29 done); keep connector deploys (C-30), both D-54; then the standing run prompt; no feedback issues):**
- E-33f done: the case-builder prompt maps caudal to Epidural (a Gas convention with M&M 7e ch 45; ACGME publishes no caudal rule, `ops/ACGME-RULES.md` §4 note, TESTFLIGHT-REVIEW 168), named blocks to PNB, GA wording to General, and asks only about anesthesia, age band and ASA. Prompt `case-build-2026-12-09b`, gas-dev function v3 (fingerprint matched). Golden 52/52 every field (was 51/52 anesthesia), plan-heldout.json 24/24, empty questions 0 (was 6 of 76). Left, harmless: the model still sends emergency "false" and invents age bands; validation drops both.
- C-03a, C-04a, C-22a done: first migration on gas-dev (`supabase/migrations/20261209190000_profiles_ai_usage.sql`: `profiles`, `ai_usage`, `ai_month_spend()`), 12 RLS checks pass (`supabase/tests/policies_profiles_ai_usage.sql`, rolled back), advisors clean; the D-21 budget rule in `supabase/functions/_shared/meter.ts` with 6 tests. Not yet wired into case-build (needs C-06 sign-in).
- Spend: $0.0756 of the $20 gas-dev limit (`ops/evals/ai-spend.md`).
- Checks: 738/738 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 252/252, plans 49/52 anesthesia (rules) and held-out sets 24/24, npm audit 25 (20 moderate, 5 high). Stopped before C-06 because the owner hit a usage limit mid-run.

**Ninety-sixth run (9 Dec; owner input: a gas-dev Anthropic workspace with a $20 limit, "use this sparingly", the AI case builder goal (D-53), then a request for Console and Supabase set-up steps; no feedback issues):**
- E-33a–d done: the AI case builder. Device side `expo/content/ai/caseBuild.ts` (request, schema, validation, merge with the rules), `applyCaseBuild` in `expo/content/caseWorkspace.ts` (fills blanks only, "Suggested" marker, attending preferences as proposals). Server side `supabase/functions/case-build` deployed to gas-dev (ref `ahcrfvhhxblbvpfqkjov`, v2, verify_jwt off, guarded by `x-gas-eval-token`); the prompt, schema and de-identifier are generated into `supabase/functions/_shared/` by `npm run gen:case-build`, and `tests/case-build-server.test.ts` fails if they drift. The function returns a prompt fingerprint; `npm run eval:ai` stops if it differs from the repository's.
- Measured (Haiku 5.5, effort low, cached system prompt): golden 52 plans, anesthesia 51/52 against the rules' 49/52, every other field 52/52; plan-heldout.json 24/24 on every field for both (held-out was already 24/24 on the rules, so this shows no harm, not a gain). $0.00037 per plan, about 5x under ADR-005 §4's estimate (E-26). Spend log `ops/evals/ai-spend.md`: $0.0497 of the $20 limit. The first full run scored 47/52 because the merge turned a model subset into a question; the merge was changed (a4e4449) and re-measured.
- Keys: the Anthropic key lives only in gas-dev's Supabase Edge Function secrets (`ANTHROPIC_API_KEY`); the session holds only `GAS_EVAL_TOKEN` as a network secret for the gas-dev host, which the proxy injects. The credential form refused api.anthropic.com. The key the owner pasted in chat is treated as exposed (C-29); it is never written anywhere. gas-prod has no function and must never get `GAS_EVAL_TOKEN` (C-31).
- Deploys go through the Supabase connector's `deploy_edge_function`, resending index.ts and the four `_shared` files each time (about 25 KB); C-30 would let a script do it with a scoped token.
- New rows: C-30, C-31, E-33f. E-33e (the input screens) is blocked on resident sign-in and the meter (C-03, C-22); `aiConsent` stays `live:false`.
- Checks: 731/731 tests, e2e 12/12, web export, readability 645 pages 13309 blocks 0 over 40 words, eval:deid 252/252, plans 49/52 anesthesia and held-out sets 24/24, npm audit 25 (20 moderate, 5 high), all unchanged except tests (704 → 731).
**Next rows (from run 97):** C-06 email one-time-code sign-in on gas-dev (adds `@supabase/supabase-js`, pinned; publishable key and URL as `EXPO_PUBLIC_SUPABASE_*`) → C-22b wire meter.ts into case-build (verify the user JWT, charge `ai_usage` with the secret key, keep the eval-token path for gas-dev only) → C-31 → E-33e. Then the rows below.

**Ninety-fifth run (9 Dec; owner input: the full "continue Gas 2.0" prompt; no feedback issues):**
- M-08c done (every listed case built): GI endoscopy (17 items) and ERCP (18), 44e8568, Jaffe 13.1 with Barash ch 32–33 and M&M ch 44; mastectomy (20), c1e1609, Jaffe 7.10 with M&M ch 46; tracheostomy (18), f0a3d6e, Jaffe 3.0 with M&M ch 37 and ch 44 (`mm7-ch37` registered); laparoscopic inguinal hernia (17), 4e0a3f4, Jaffe 7.7 with Barash ch 44; aortic valve replacement (24) and mitral valve surgery (23), 9ee1a7d, Jaffe 6.1 with M&M ch 21. 34 curated checklists.
- M-18 at 62 of 95 differences (floor 62); 16 literature sources registered this run. Two valve differences have no adopted view because no literature settled them (grading AS; beta-blockers in AS): the test rightly refuses an adopted view without a `lit-` source, so a book-only "Gas follows" cannot be added. The 2020 ACC/AHA valve guideline has no abstract or PMC text, and ahajournals.org is blocked here.
- For the attending panel: M&M 7e ch 21 says premature mitral closure in acute AR makes PCWP give a falsely high estimate of LVEDP; Jaffe says it underestimates. Gas follows Jaffe with Mann 1975 (LV pressure exceeds LA pressure in late diastole).
- Lesson: an item whose only number comes from the setup's `summary` field (ERCP "ASA 3–4") fails the guard too; rephrase.
- Readability fell 13377 → 13309 blocks (curated lists replace generated ones in the count).
- Checks: 704/704 tests, e2e 12/12, readability 645 pages 13309 blocks 0 over 40 words, web export, render check of AVR, mitral, ERCP, tracheostomy and laparoscopic inguinal hernia with their new citations, 0 errors; npm audit 25 (20 moderate, 5 high), plans anesthesia 49/52, both unchanged.

**Ninety-fourth run (9 Dec; owner input "please continue", then a request for exact Claude Console and Supabase steps; no feedback issues):**
- M-08c: knee arthroscopy and ACL reconstruction curated (17 items each; Jaffe 6e 10.5 with Barash 9e ch 51, registered as `barash9-ch51`; c2ad39c). Each has one difference with an adopted view: a short-acting chloroprocaine spinal for outpatient arthroscopy (Gebhardt 2018, Wesselink 2022) and the adductor canal block for ACL (Smith 2020, Fernandez 2025). 27 curated checklists; M-18 at 52 of 83; floor 52.
- C-27 guide rechecked against Anthropic and Supabase docs (9 Dec 2026) and made more specific: Console at platform.claude.com; ZDR is per organization; Start tier capped at $500 a month; Supabase publishable and secret keys replace anon and service_role (retired early 2027), so the EAS variable is now `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; the Anthropic key goes into the dashboard's Edge Function secrets; new Part 2 says what the owner sends in chat (non-secret values) and what through the credential form (gas-dev key for api.anthropic.com, a Supabase access token for api.supabase.com). C-14 should read the publishable key name.
- Lesson: the guard test reads only preop, room, airway, maintenance, postop and concerns; a Jaffe number that lives only in `procedure` or `positioning` (pain score, table angle) fails it. Rephrase without the number rather than widen the test.
- Readability fell 13407 → 13377 blocks because a curated list replaces the longer generated checklist in the count.
- Checks: 697/697 tests, e2e 12/12, readability 645 pages 13377 blocks 0 over 40 words, web export, render check of knee arthroscopy and ACL with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-third run (9 Dec; owner input "please continue", no feedback issues):**
- M-18 at 50 of 81 (be8df71, 66212c3, 27c25d6): eight more adopted views with nine more PubMed-checked papers: intrathecal morphine dose for THA and hip fracture (Gonvers 2021), which hip block (PROSPECT THA 2021), tube or LMA for tonsillectomy (Khoury 2024), CEA indications (CREST-2, 2026), induction with airway risk (Ramgolam 2018, Porter 2020), cord monitoring (Velur 2026), cystoscopy topical vs regional (Aaronson 2009). Test floor 50.
- Corrections (ledger Corrections table, be8df71): intrathecal morphine on the TKA and hip fracture checklists, 0.2 mg and 0.2–0.3 mg → about 0.1 mg (Gonvers 2021: 100 mcg is the analgesic ceiling, PONV rises above it). The TKA test regex follows the new wording.
- Lesson: a difference with no trial behind either number (CEA heparin, PA catheter withdrawal, head-up angle) will not resolve from PubMed; leave those for the attending panel and spend searches on ones with RCTs or meta-analyses.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, web export, render check of TKA, THA, hip fracture, tonsillectomy, CEA, lumbar fusion and cystoscopy with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-second run (9 Dec; owner input "please continue", no feedback issues):**
- M-18 at 42 of 81 (1238c6a, 9a7aee0, 68e0eef, 9ad8f37, b520cd5, 3f1a5c6; ledger evidence lists them): 28 more adopted views with 32 more PubMed-checked papers, among them bypass flow and MAP (Vedel 2018), gabapentin (Verret 2020), rapid sequence in obesity (Harter 1998), spine visual loss (POVL Study Group 2012), stump pressure (Findlay 2017), bypass hematocrit (Barbu 2024, TRICS III), cesarean phenylephrine (Heesen 2014), fascia iliaca catheter (James 2022), N₂O in laparoscopy (Brodsky 2005), beach-chair BP (Pant 2014), caudal volume (Marjanovic 2017). Test floor 42.
- Corrections (ledger Corrections table): CABG bypass flow 1.2–3 → about 2–2.5 L/min/m² (Vedel 2018); hysterectomy premedication drops routine gabapentin 600 mg (Verret 2020); bariatric rapid sequence "for most" → "when indicated" (Harter 1998).
- Lesson: when a guideline has no abstract, look for the trial or registry study behind it (the POVL case-control study stood in for the ASA advisory; Heesen 2014 for the Kinsella consensus). Abstracts of narrative reviews support "reasonable option" wording only, never a number.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, web export, render check of CABG, cesarean, lumbar fusion, CEA, hip fracture, lap appendectomy, shoulder and pediatric hernia with every new citation, 0 errors; npm audit 25 (20 moderate, 5 high), unchanged.

**Ninety-first run (8 Dec; owner input D-52, no feedback issues):**
- Owner decision D-52 recorded (78ae99e): where textbooks differ, search contemporary literature, adopt the textbook view it supports (equivocal: the more specialized book), show it in the app with citations, list it for the pre-publication attending review, and block nothing on it. Rows D-33a, E-24, E-06g, V-calc-b and Y-05a moved from blocked to todo with D-52 notes; new rows M-18 and V-D52.
- Ranked owner items: `ops/OWNER-REVIEW.md` "Ranked owner items (8 December 2026, 91st run)" (10 rows, each with what it blocks).
- M-18 in progress (ce34585, b38d211): `SourceDifference.adopted` {text, why, sources}; the In-depth differences panel shows "Gas follows", the reason and the citations; literature sources are `lit-<author><year>` entries in `content/sources.ts` (short citation in `version`, DOI in `url`, PMID in the title). 14 of 81 differences resolved with 19 PubMed-checked papers; the test "M-18 (D-52)…" holds a floor (now 14) to raise with each batch.
- Corrections (logged in the ledger's Corrections table): cesarean oxytocin (Chestnut fixed rates → Jaffe bolus and titrated infusion, Heesen 2019), bariatric tidal volume (6–8 mL/kg PBW, PROBESE), CABG protamine (1–1.3 → about 1 mg per 100 U, Meesters 2016). Two existing tests' regexes followed the new wording.
- Lesson: PubMed metadata for several PMIDs is too large to read inline; get_article_metadata in groups of 4–8 and read the abstracts directly. Guidelines often have no abstract or PMC full text (STS/SCA/AmSECT 2018 CPB anticoagulation, Kinsella 2018 phenylephrine consensus, ASRA LAST 2020): those differences stay unresolved until a full text is readable.
- Checks: 695/695 tests, e2e 12/12, readability 645 pages 13407 blocks 0 over 40 words, render check of craniotomy, TURP, CABG, colectomy and cesarean with the new citations, 0 errors.

**Ninetieth run (8 Dec; no owner input, no feedback issues):**
- M-08c in progress: laparoscopic appendectomy (32 items, 2 differences: nitrous oxide, truncal blocks; Jaffe 6e 7.7, Barash 9e ch 44, and M&M 7e ch 41's case on appendicitis in pregnancy as its own phase; d9460fd), open inguinal hernia (22 items, 1 difference: field and ilioinguinal blocks vs ultrasound TAP or paravertebral T10–L2; Jaffe 6e 7.9, M&M 7e ch 45 and ch 46, registered as `mm7-ch46`; truncal blocks are in Drive file `1676_`, spinal complications in `1579_`; a9f4eca) and thyroidectomy (27 items, 2 differences: thyroid storm doses, checking the cords; Jaffe 6e 7.11, M&M 7e ch 35 thyroid section in `1145_`; 30e1a86). Twenty-five curated checklists. TESTFLIGHT-REVIEW 155–157.
- No existing clinical wording changed. Checks: npm ci exit 0; 694/694 tests, e2e 12/12, render check of the three pages 0 errors with the checklist and the right "sources differ" line.

**Eighty-ninth run (8 Dec; no owner input, no feedback issues):**
- M-08b done: ureteroscopy (20 items, 2 differences: block level, spinal or epidural; Jaffe 6e 9.0, M&M 7e ch 32; e519201), cataract (25 items, 3 differences: retrobulbar volume, peribulbar technique, topical regimen; Jaffe 6e 2.0, M&M 7e ch 36 registered as `mm7-ch36`, pages 103–125 of Drive file `1145_`; 2b6f161) and retinal surgery (25 items, 1 difference: how long to avoid N₂O after intraocular gas, Jaffe 14/30/90 days for air/SF₆/C₃F₈ vs M&M 5/10 days or avoid it entirely; 884263d). Twenty-two curated checklists. TESTFLIGHT-REVIEW 152–154.
- New row M-08c (todo) for the next setups by volume: laparoscopic appendectomy, inguinal hernia, thyroidectomy, knee arthroscopy and ACL, GI endoscopy and ERCP, mastectomy with sentinel node, tracheostomy, valve surgery.
- No existing clinical wording changed. Checks: npm ci exit 0; 691/691 tests, e2e 12/12, render check of the three pages 0 errors with the checklist and the right "sources differ on N" line.

**Eighty-seventh and eighty-eighth runs (8 Dec, one session; the 87th prompt was followed by the 88th before its records were written; no owner input, no feedback issues):**
- M-08b in progress: curated checklists for cystoscopy (25 items, 3 differences; Jaffe 6e 9.0, M&M 7e ch 32; a50cdab), hysterectomy for benign disease (28 items, 2 differences: which epidural, gabapentin; Jaffe 6e 8.2, M&M 7e ch 48 and 32; 88c210a), laparoscopic bariatric surgery (31 items, 2 differences: rapid sequence, tidal volume 10–12 mL/kg IBW vs 6–8 mL/kg PBW; Jaffe 6e 7.7, Barash 9e ch 45 registered as `barash9-ch45`, pages 69–120 of Drive file `3775_`; ce7bc02) and shoulder arthroplasty (31 items, 2 differences: block choice, lowering blood pressure; Jaffe 6e 10.2, M&M 7e ch 38, whose shoulder section is at the start of Drive file `1302_`, not in `1145_`; 5b35612). Nineteen curated checklists. TESTFLIGHT-REVIEW 148–151. Left in M-08b: ureteroscopy, cataract and vitrectomy.
- No existing clinical wording changed. Checks: npm ci exit 0; 688/688 tests, e2e 12/12, render check of the four pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-sixth run (8 Dec; no owner input, no feedback issues):**
- M-08a done: curated checklists for open or laparoscopic colectomy (34 items, 4 differences: thoracic epidural after laparoscopy, NSAIDs and the anastomosis, chewing gum, fluids; Jaffe 6e 7.4, M&M 7e ch 48 (Drive file `1790_`), registered as `mm7-ch48`; 4e78420) and laparoscopic hysterectomy (32 items, 3 differences: insufflation pressure, preventing bradycardia, anesthetic and PONV; Jaffe 6e 8.4, Barash 9e ch 44 (Drive file `3775_`, pages 23–68); dcdfbb6). Fifteen curated checklists in all. TESTFLIGHT-REVIEW 146–147.
- New row M-08b for further cases (open hysterectomy, bariatric, shoulder arthroplasty, cystoscopy and ureteroscopy, eye cases). Scratch text from this run: M&M ch 48 in `books6/`, Barash ch 44 in `books7/` (session scratch only).
- No existing clinical wording changed. Checks: 684/684 tests, e2e 12/12, render check of both pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-fifth run (8 Dec; no owner input, no feedback issues):**
- M-08a still in progress: curated checklists for TURP (33 items, 6 differences: sensory level, spinal or epidural, blood for the case, blood loss, TURP syndrome rate, regional or general; Jaffe 6e 9.0, M&M 7e ch 32 (Drive file `1033_`), registered as `mm7-ch32`; ff9d297) and pediatric inguinal hernia (30 items, 4 differences: apnea age and monitoring, caudal volume, block for one side, awake spinal; Jaffe 6e 12.5, M&M 7e ch 42; b519066). Thirteen curated checklists in all. TESTFLIGHT-REVIEW 144–145. Next: laparoscopic colectomy (Jaffe 7.x with M&M 7e ch 48, enhanced recovery; not yet downloaded), then hysterectomy.
- Correction to the 84th handoff: its readability line said 13,403 blocks; the count at the end of that run was 13,396 (13,403 was measured before the lumbar fusion checklist was trimmed). Now 13,402.
- No existing clinical wording changed. Checks: 682/682 tests, e2e 12/12, render check of both pages 0 errors with the checklist and the "sources differ" line present.

**Eighty-fourth run (8 Dec; no owner input, no feedback issues):**
- M-08a in progress: curated checklists for carotid endarterectomy (32 items, 5 differences: heparin dose, stump pressure, cervical plexus depth, carotid sinus bradycardia, indications and mortality; Jaffe 6e 1.4, M&M 7e ch 22; 23a5c11) and posterior lumbar fusion (31 items, 4 differences: BP goal, visual-loss risk factors, wake-up test, spinal anesthesia; Jaffe 6e 1.3, M&M 7e ch 27 and 45; 0daff6b). Eleven curated checklists in all. TESTFLIGHT-REVIEW 142–143. Next case TURP: M&M's TURP section is in the Drive file before `1145_` (not yet downloaded).
- No existing clinical wording changed. Checks: 680/680 tests, e2e 12/12, render check of both pages 0 errors.

**Eighty-third run (8 Dec; no owner input, no feedback issues):**
- M-17 done: labor epidural setup `setup-labor-epidural` (Chestnut 6e ch 23, M&M 7e ch 41; f4109bb, 983b64e). M-16 done: adult EGD and colonoscopy `setup-gi-endoscopy` (M&M 7e ch 44, Barash 9e ch 32–33; 3216f58; new sources `mm7-ch44`, `barash9-ch32`, `barash9-ch33`). Both have `jaffeSection: ""`: no "Jaffe " alias, and `tests/case-setups.test.ts` lists them in `NO_JAFFE` (two or more other sources required). The pediatric GI page gained the plain aliases EGD, colonoscopy, upper endoscopy so age decides between the two pages (no age: both offered). Plan golden #30 relabelled from null to the labor epidural page (null meant "no page"; noted in the set's about text). TESTFLIGHT-REVIEW 138–139.
- W-14: number chips on Key points, Quick sections and glance rows (29d5aac; 517 more Tool-view blocks; `utils/highlight.ts` now matches compound units, longest first). Contrast min 5.43:1 light, 6.58:1 dark. W-14 stays in progress only for the two-line target.
- Y-05 done (765222e, 5bf80f4): `scripts/line-audit.js` measured 5,009 of 13,338 Tool-view blocks over 2 lines at 393 px (on 542 pages); a 2-line block holds about 9–12 words; FK grade 10.5 (`npm run readability`). Report in `ops/design/DESIGN-AUDIT.md`, per-page `ops/design/Y-05-LINES.csv`. Y-05a (meet the target) blocked on GAS2-32.
- D-32f, D-32g done: board held-out set 3 (`tests/fixtures/board-heldout3.json`, answers first) 46/56 → 56/56 names removed, 47/47 procedure words kept; Unicode names, quoted nicknames, suffixes, column ages (1ddc1ed). TESTFLIGHT-REVIEW 141.
- B-29b: Apple facts added to `ops/design/SIRI.md` §6 (App Shortcuts limits, IntentDialog, App Groups, authenticationPolicy, file protection); the log intents need unlock. Blocked on Siri server processing (www.apple.com refused by the proxy).
- No existing clinical wording changed. Books used from scratch: Chestnut `389_` (ch 23), M&M `1302_` (ch 41), `1513_` (ch 44), Barash `2559_` (ch 32–33).

**Eighty-second run (8 Dec; no owner input, no feedback issues):**
- M-08 done: curated checklists for CABG (46 items, 7 differences; Jaffe 6e 6.1, M&M 7e ch 22; 65b8b1c), VATS (40 items, 3 differences; Jaffe 6e 5.0, M&M 7e ch 25; ef10469; new source `mm7-ch25`) and tonsillectomy (32 items, 5 differences; Jaffe 6e 3.0 and 12.3, M&M 7e ch 42; f2d9899). Nine curated checklists in all; TESTFLIGHT-REVIEW 135–137. New row M-08a: the next cases by ACGME volume, same method.
- No existing clinical wording changed (checklists are new content). M&M chapter files used: `706_` (ch 22), `813_` and `907_` (ch 25), `1431_` (ch 42); Jaffe `751_` (6.1); scratch only.
- Checks: 670/670 tests, e2e 12/12, readability 643 pages, 13,346 blocks, 0 over 40 words; render check of the three setup pages 0 errors; evals unchanged.

**Eighty-first run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-14a done: 0 of 13,318 Tool-view blocks over 40 words (81 at the start of the run). 17 long source sentences behind generated checklist items, 25 summaries and 12 Quick bodies were split at their list joints; every number kept (token check against the old text), a few linking words changed (14 Corrections rows, b505bda; TESTFLIGHT-REVIEW 133). `bodyLines`: a lone lower-case letter ("6 h.") ends a sentence; long lines in bodies written with their own lines split too. Key points start with a capital on screen (`asPoint`). The readability test now fails on any block over 40 words.
- E-06p done: conditional and standby mentions ("LMA if needed", "a-line only if hypotensive", "TEE on standby", "prn", "convert to GA if…", "consider…") fill no ACGME field; negation adds "no need for", "won't need", "skip", "hold off on", "forgo", "omit" (rules-2026-12-12). Held-out set `tests/fixtures/negation-heldout.json` written first: 6/24 → 24/24 (now tuned). The E-06o set's "LMA if needed" answer changed to the new convention (24/24). The plan form still keeps prn drugs (`conditional()` is used only for ACGME fields). Owner question GAS2-31 (default: fill nothing); E-06q (show "mentioned if needed" on the case) added.
- M-08: craniotomy for tumor (35 items, 4 differences; Jaffe 6e 1.1, M&M 7e ch 27; TESTFLIGHT-REVIEW 134). Not copied: M&M's esmolol intubation dose "0.5–1.0 mcg/kg".
- Lessons: (1) the generated checklists split setup text only at semicolons and sentence ends (`clauses()` skips a full stop after a digit, so "day 1–2. Watch" did not split); fixing a long item means changing the setup text's joints. (2) For rewording that must keep every value, compare digit-bearing tokens old vs new in a script before writing (`/tmp` scripts are not kept; the method is in the b505bda message).

**Eightieth run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-06 done: a case's age (read from the de-identified plan text; ages over 89 are removed and never read) and weight fill the calculators. Under 18 years, "Pediatric preparation" is listed first and opens with age and weight filled in, nothing kept until Save (`pediatricPrefill` in `content/caseSizing.ts`); from 18 years the adult tube size tool is listed. Walks: adult 82 kg / 178 cm filled Adult body size; infant 6 months / 7.5 kg filled Pediatric preparation; 0 page errors. TESTFLIGHT-REVIEW 132.
- M-08: total hip arthroplasty (27 items, 4 differences; Jaffe 6e 10.4, Hadzic 2e ch 33B and 39; TESTFLIGHT-REVIEW 130) and hip fracture (29 items, 5 differences; Jaffe 6e 10.4 and its lower-extremity considerations, M&M 7e ch 38, Hadzic 2e ch 33B; TESTFLIGHT-REVIEW 131). New sources `hadzic2-ch33b`, `hadzic2-ch39`, `mm7-ch38`. Not copied: Jaffe 10.4's epidural bupivacaine 0.0125% (looks a tenfold misprint; TESTFLIGHT-REVIEW 130).
- Lessons: (1) the existing guard requires every number in a Jaffe-only checklist item to appear in the setup's preop, room, airway, maintenance, postop or concerns text (not the summary or procedure); put blood-loss and time figures in another source's item or leave them to the summary. (2) For lower-extremity cases, Jaffe's shared "Anesthetic considerations" section (10.6) carries the doses; the procedure pages carry times and blood loss. (3) M&M ch 38's hip fracture text continues into the next Drive file (`1302_`). (4) studio-hq GUIDE.md and `find_source.py` are only on studio-hq branch `claude/zen-hamilton-kczdm1`, not on its `main`; read them with `git show origin/claude/zen-hamilton-kczdm1:knowledge/anesthesia/GUIDE.md`.

**Seventy-ninth run (8 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-14a in progress: `content/bodyLines.ts`. Long one-paragraph section bodies and At a glance rows show as their own sentences, one bullet each (a sentence of 8 words or fewer stays with the one before, so "Low dose: …" stays with "Hold: …"); long page summaries show as a Key points panel by clause instead of the subtitle. Word for word: `tests/body-lines.test.ts` joins every page's lines back and compares. Tool-view blocks over 40 words: 208 → 81 on 65 pages (summary 25, quick 15, glance 0, checklist 41 = 17 distinct texts). What is left is single long sentences; shortening them is rewording (source + Corrections row each).
- W-13 done: `content/useModes.ts`. Today asks once "How will you use Gas?" (Log cases fast, Prepare tomorrow's cases, Read and learn, All of it, Skip); Preferences → "How you use Gas". Order and reading depth only: Learner puts library search first and opens pages In-depth; Planner puts Start a case and tomorrow's cases before Log a case. W-13a (Plan tab start, student personal log) waits on B-18.
- B-44 found and fixed: library and drug pages read the saved depth before preferences loaded, so a cold load always opened Quick.
- W-06 in progress: `content/caseSizing.ts`. A case's weight and height (with units, from the plan form patient note, the plan text, own items) fill the calculators listed on the case page; only each tool's own fields, only in range; the tool says what was filled. Age band → tube size left (bands give no age in months; 12 to <65 includes teenagers).

**Seventy-eighth run (7 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-07b done: fresh held-out plan-form set 2 (`tests/fixtures/plan-form-heldout2.json`, 16 plans written before any rule change): 13/16 untuned, 15/16 after general rules (heading lines carry to bullets under them; "keep … on" is maintenance; "same day" destination; vasopressin "vaso"). Floors in `tests/plan-form-golden.test.ts`.
- W-07c done: on a saved plan form, "N of your plan's sentences repeat the form" offers "Keep only the form's lines" (`sentenceRedundant` in `content/planFormFill.ts`; `removeItems` in `content/caseWorkspace.ts`, one history entry, Undo puts them back in place; ticked items stay). Walk: 11 items → 7 → Undo → 11.
- W-14 in progress: `npm run readability` (`content/readability.ts`) counts words per Tool-view block as Quick view renders, one block per rendered line. Baseline 251 over 40 words (per section) → 236 (per line) → 208 on 128 pages after the shared block-page "Choosing the local anesthetic" paragraph became its five sentences as bullets, word for word. The library panel draws a multi-line body as spaced lines (CABG steps too). Ratchet in `tests/readability.test.ts`. W-14a holds the rest (rewording needs sources). Y-05 in progress (words done; lines per bullet not measured).

**Seventy-seventh run (7 Dec; no owner input, no feedback issues; studio plugins still absent):**
- W-07 done: "Fill from your pasted or dictated plan" on the plan form (`content/planFormFill.ts`, planform-2026-12-07: library drugs with aliases and short forms, section by clause word else library category, negation as E-06o, destinations). Golden sets `tests/fixtures/plan-form.json` 16/16 (shaped the rules) and `plan-form-heldout.json` 8/12 every field on its one untuned run, 9/12 after three general fixes; it is tuned now, fresh set = W-07b. Attending preferences show on the form. Saved phrases for "." (`gas:phrases:v1`, in the backup).
- W-09a done: `ScreenFooter` (components/ui) pins content below a Screen's ScrollView; the quick log's required-fields line and Save sit there. 393x852: line y 1231 → 691, Save 1264 → 722; stays in view while scrolling; updates live.
- W-08 in progress: after "Add to this case", Paste a plan offers "Fill the plan form from it" (`/case-plan?id=…&fill=1`). Walk: dictate with an MRN → checked twice → case → form filled → saved, MRN nowhere. Left: one-tap native speech (W-08a, TestFlight build).
- W-15 in progress: `content/weeklyReview.ts`, `app/weekly-review.tsx` (Today → "Weekly review · N this week"). Left: logged-but-not-filed needs W-10's filing store.
- New rows: W-07b (fresh held-out set), W-07c (plan sentences and form lines both on the checklist), W-08a (native on-device speech).

**Seventy-sixth run (7 Dec; no owner input, no feedback issues; studio plugins still absent from the session; worker restarted once mid-run, nothing lost):**
- Correction of the 75th run: Today's "Repeat last" pushed `/(tabs)/log/new-case?repeat=last` (the old detailed form), not the quick log; the 75th walk read "Save case" on that form as success. Now Log a case and Repeat last open `/(tabs)/log` (QuickLog reads `repeat=last`).
- W-09 done: press and hold Repeat last logs a complete copy at once (`quickRepeat`: new case ID, today) with a Logged notice and Undo; an incomplete copy opens the confirm card. ASA, emergency and technique chips moved onto the quick-log card; "To finish" became `requiredStatus` ("5 of 7 required fields set · site, attending still blank"). Taps for same-as-last with ASA 3 and Spinal: 6 → 5. The line is above Save but scrolls; pinning it is W-09a.
- B-43 done: Choice options are announced "group: option" (Year "3" and ASA "3" were indistinguishable to VoiceOver and to Playwright).
- W-07 in progress: `content/planForm.ts` and `app/case-plan.tsx` ("Write the plan (form)" on a case). Ten sections; drug chips are `content/drugs.ts` names by the library's category; own chips; drug sets (`gas:drug-sets:v1`); plan templates (`gas:plan-templates:v1`, never the patient or history sections); "." + word in a note offers My checklists; `applyPlanForm` keeps "Your plan" items in step (ticked items stay). Both new stores travel in the plans-and-checklists backup. Next: saved phrases for ".", paste/dictation/board filling the form, attending preferences in the form.
- New rows: B-43, W-09a, J-K35a (no antiemetics in the drug library, so PONV has no library chips). TESTFLIGHT-REVIEW 126 (plan form grouping).

**Seventy-fifth run (7 Dec; no owner input, no feedback issues; studio plugins still absent from the session):**
- W-03 done: a case starts from a pasted plan or dictated pre-chart (Paste a plan → "Start a case from this plan"; the pre-chart passes `from=dictation`), a log template, or one of My checklists, besides a case name, board line or attending (`app/case/new.tsx`).
- W-04 done: Paste a plan and the pre-chart open with `into=<case id>` from a case ("Add a pasted plan", "Dictate into this case"); `enrichFromPlan` fills only blank draft fields (never age band or ASA, GAS2-28), adds plan items and named setups, and the screen says what it added. Every input is one history entry with Undo (`undoEvent`: restores fields unless edited since, keeps ticked items).
- W-05 done: case checklist = setups + "Your plan" (the resident's own sentences, `planItems`) + "Attending preferences" (new local store `gas:attending-prefs:v1`, `content/attendingPrefs.ts`) + "My items" (typed, de-identified). Attendings on case records and saved preferences count as known staff (`caseStaff`).
- E-06o done: negated mentions ("A-line not needed", "no a-line or central line", "declined a femoral nerve block") no longer fill ACGME fields (`negated` in `parseCaseText.ts`, rules-2026-12-11). Negation set `tests/fixtures/negation.json`: 6/24 → 23/24 all fields; other sets unchanged. E-06p added (conditionals, held-out set).
- W-16 and D-35a done: "Export plans and checklists (JSON)" and "Restore a Gas backup" (both formats, merge by id, never overwrite) in Today → Preferences, backups & about (`content/workspaceBackup.ts`). The case log JSON backup had no restore before.
- W-09 in progress: Today opens with "Your cases" (logged this week, Log a case, Repeat last, Start a case, today's and tomorrow's cases with checklist progress, To finish with owed fields named; `content/todayCases.ts`). Next: press-and-hold quick log, chip sheet with sticky "still owed" footer.
- New rows: E-06o, E-06p, W-16, D-35a, M-17 (labor epidural setup; the template matches none).

**Seventy-fourth run (7 Dec; owner asked for a Claude integration guide):**
- C-27: `ops/guides/CLAUDE-INTEGRATION.md` (Anthropic Console, Supabase projects and CLI, key as a Supabase secret, what sessions build, deploy, EAS public variables). D-51: no model names on everyday screens, a "Suggested" marker, disclosure in consent, privacy policy and E-23 (Apple 5.1.2, Anthropic's usage policy). C-28 added.
- W-03 (in progress): Plan → Start a case (`app/case/new.tsx`, `startFromText`) from a case name, board line or attending; `app/case/[id].tsx` shows owed fields, the merged checklist with saved ticks, setups, history. W-05 in progress.

**Seventy-third run (7 Dec; owner answered GAS2-29 and GAS2-30, asked for a design audit and a final review):**
- D-49: File now after logging plus a weekly reminder with File all ready (one tap each; the tap is the Submit). D-50: persistent on-device ACGME session plus iOS Password AutoFill with Face ID; Gas never sees the password; a Gas-held Keychain password is not built (it would put the password in Gas's code).
- Phase Y (design audit and overhaul, 14 rows; plan and tools in `ops/design/DESIGN-AUDIT.md`) and Phase Z (final Fable review, 4 rows; prompt and review-pack plan in `ops/prompts/FINAL-REVIEW.md`); PLAN §5 step 13.
- W-02: `content/caseWorkspace.ts` (GasCase: draft, merged checklist with origins, derived status, history; board migration; undo) and `workspaceStore` (`gas:cases-workspace:v1`). No screen yet.

**Seventy-second run (7 Dec; plan session; owner feedback with 32 Capnolog screens, D-48):**
- `ops/design/CASE-WORKSPACE.md` (W-01): users (Logger, Planner, Power user, Learner), one case record that any input starts and every later input enriches, done → filed, Capnolog adopt/improve table, text rules, build order. Phase W (15 rows) in the ledger; PLAN §5 step 12.
- Owner questions GAS2-29 (unattended weekly filing: D-13 and iOS background limits; recommended weekly reminder + File all ready) and GAS2-30 (ACGME password: iOS AutoFill, Gas never stores it).
- Capnolog screens were read from the owner's upload in scratch; not committed (third-party screenshots).

**Seventy-first run (7 Dec; owner working on the Anthropic set-up; built a Drive "Knowledge Base", D-47):**
- Textbook routing now starts from the owner's Drive Knowledge Base: studio-hq `knowledge/anesthesia/GUIDE.md` §2a, metadata mirror `drive-kb/`, `python3 knowledge/anesthesia/scripts/find_source.py '<topic or Table 26.7>' [--book KEY]` prints the Drive ID and page (run from studio-hq).
- M-08: total knee arthroplasty checklist (Jaffe 6e 10.5 + Hadzic 2e ch 33E from `625_`): 23 items, 1 difference; source `hadzic2-ch33e`; TESTFLIGHT-REVIEW 125. Hand-written checklists now: cesarean, lap chole, TKA.

**Seventieth run (7 Dec; no owner input, no feedback issues):**
- M-15: board cards show "Checklist: <setup>" buttons (`content/boardChecklists.ts`, reusing `findProcedure`); "EGD" finds nothing, logged as M-16.
- M-08: laparoscopic cholecystectomy checklist (Jaffe 6e 7.7 + Barash 9e ch 44, read from scratch `txt/barash/ch44.txt`): 24 items, 1 difference (insufflation pressure); source `barash9-ch44`; TESTFLIGHT-REVIEW 124.

**Sixty-ninth run (7 Dec; owner tested `main` and asked for less text, colour coding, a quick and an in-depth view, favourite and importable checklists):**
- M-10: `content/sectionStyle.ts` gives each phase or section a colour, icon and tag; `utils/highlight.ts` bolds doses in the section colour; a colour key heads each checklist.
- M-11: setup pages have View: Quick (summary, calculators and tools, checklist) or In-depth (item sources, source differences, every Jaffe section, colour-coded).
- M-13, M-14: Favorite checklist; Copy to my checklists (`app/my-checklists/`, store `gas:my-checklists:v1`, `content/myChecklists.ts`); import by pasting, de-identified on the device. Today → Keep close → My checklists.
- New rows M-12 (concise key points per section, needs writing per case) and M-15 (checklist on tonight's board and the to-do list).

**This run (owner, 6 Dec: Drive reorganized into four collections with eleven new books, D-43; feedback that case checklists were generic, D-44; will test TestFlight builds from `main`, D-45):**
- studio-hq knowledge v2.1: folder IDs for all collections and books (GUIDE.md §2), Hadzic 2e ingested (31 files, 104-row chapter map, book page = PDF page − 29), `collection` column in DRIVE-FILES.csv, Drive `_REFERENCE-INDEX.md` replaced (new ID `11_r_7ZStj4oj5k3mwoB7j6-7TiRrgD_X`). Ten other new books are folder-level only (studio-hq K-08).
- M-06: the six September procedure cards are retired; their ids redirect to Jaffe setups (`procedureRedirects` in `content/catalog.ts`).
- M-07: every setup page opens with a checklist built from its own Jaffe text (`content/caseChecklists.ts`, `features/CaseChecklist.tsx`).
- M-08 (in progress): cesarean checklist written from Jaffe 6e 8.3, Chestnut 6e ch 26/37 and M&M 7e ch 41: 30 cited items, 5 source differences on the page (TESTFLIGHT-REVIEW 123). Scratch texts of those chapters were read with targeted searches; nothing committed.
- B-03e: `expo/app.config.ts` stamps the commit; Today → Preferences, backups & about → About this build shows it.

`content/caseSetups.ts` holds **455** setups. TESTFLIGHT-REVIEW has 137 items.

**Siri status:** TypeScript core done; B-29b in progress; B-29c (native App Intents) is possible now that the dev client exists.

**Open with partial sources:** G-03, G-28 (GAS2-25), G-39a. **Blocked:** G-31 (HQ-02), H-39 (GAS2-27), D-33a (GAS2-28).

**Next rows:** W-14 remainder (lines per bullet at phone width, with Y-05; number chips) → E-06q after GAS2-31 → W-10 filing queue when the dev build allows; W-08a and W-15's not-filed part wait on a TestFlight build and W-10; then W-08 (dictation into the case: mostly done through `into`; add on-device speech) → W-15 (weekly review) → W-14 → W-13 (PLAN §5 step 12), each from Jaffe plus the subspecialty text (GUIDE.md §5); M-08a (next checklists by ACGME volume); M-17; H-28d; D-32f; D-22; B-29c. M-09 as the owner's TestFlight feedback arrives. Phase C after GAS2-20.

**Owner side, in progress:** GAS2-20 (Anthropic); GAS2-27 (unlabeled frames); the textbook upload. Do not ask.
**Content review:** `ops/TESTFLIGHT-REVIEW.md` (169 items).

## 3. Starting checks (expected 2026-12-11, end of the 115th run)

```sh
cd expo
npm ci                         # exit 0
npm run check                  # exit 0: tsc clean, eslint 0 warnings, 826 of 826 tests, "Content structure valid"
npm run test:e2e               # exit 0: 15 of 15 (Chromium on the mock ACGME pages; Playwright 1.63.0)
npx expo export --platform web # exit 0
npm run release:check          # exit 1 by design (internal review report; not a gate under D-12)
npm audit                      # 29 findings: 24 moderate, 5 high, 0 critical (B-06a needs Expo SDK upgrades; B-06f: css-what via react-native-svg, 10 Dec)
npm run eval:plans             # rules-2026-12-12: anesthesia 49, others 52 of 52
npm run eval:plans -- plan-heldout.json    # 24 of 24 every field (tuned, E-06h)
npm run eval:plans -- plan-heldout2.json   # 24 of 24 every field (tuned, E-06j)
npm run eval:plans -- plan-heldout3.json   # 24 of 24 every field (tuned, E-06l)
npm run eval:plans -- plan-heldout4.json   # 24 of 24 every field (tuned, E-06n; first run setup 23)
npm run eval:ai -- --fixture plan-golden.json --limit 52 --replay <saved.json>   # free re-score; a live run costs about $0.02 (D-53: cap with --max-usd, logged in ops/evals/ai-spend.md); case builder (prompt 2026-12-09b) 52/52 every field; plan-heldout.json 24/24
npm run eval:deid              # 252/252, covered 196/196, 0 false positives (L-19 set tests/fixtures/deid-l19.json 22/22, 0 FP; L-19a set deid-l19a.json 20/20, 0 FP; L-19b set deid-l19b.json 19/20, 0 FP; library spans at most 82, 77 apart from month-year citation dates)
npm run eval:board             # 42/42 identifiers, 41/41 procedure words (set 1; set 2 34/34, 40/40; set 3 56/56, 47/47 in tests/board-golden.test.ts)
# negation set (E-06o): tests/negation-golden.test.ts, 24 of 24 all fields (tuned; first run 6 of 24; one answer changed by E-06p)
# negation held-out set (E-06p): tests/fixtures/negation-heldout.json, 24 of 24 (tuned; first run 6 of 24)
# plan-form fill (W-07): tests/plan-form-golden.test.ts, set 1 16/16, held-out 9/12 (first run 8/12), held-out 2 15/16 (first run 13/16)
npm run readability            # W-14: 645 pages, 13309 blocks, 0 over 40 words (the test fails on any); Y-05 FK grade all 10.5
# Y-05 lines (repo root, after export; slow, run in the background): node scripts/line-audit.js expo/dist <blocks.json from npm run readability -- --json> <out.json>  # 643 pages: 5,009 of 13,338 over 2 lines
cd ..
python3 scripts/ledger.py summary   # 452 / 733 (11 Dec, 115th run)
python3 scripts/ledger.py check     # exit 0
python3 scripts/pg-migration-check.py   # all checks passed (16; throwaway local Postgres 16, touches no project)
python3 ../studio-hq/standards/sync_rules.py --check AGENTS.md   # in sync (studio rules v1)
node scripts/perf-check.js expo/dist --cases 0,300,1000   # after the web export; times depend on the machine (115th: Today 1,400-1,600 ms on a slower container, 939 ms in the 114th); compare builds in the same run. Stable: DOM Today 305, Log 0 cases 226, Log 1,000 cases 631, Plan 648; 0 page errors
```

Render and contrast checks are now scripts: `node scripts/render-check.js expo/dist <routes>` and
`node scripts/contrast-audit.js expo/dist <label> <routes>` (run from the repo root after the web export).
Render check used on 2026-11-29: export the web build, serve it with an SPA fallback (any path → `index.html`), and
open `/appstore/pediatric`, `/appstore/calculators`, `/appstore/references`, `/appstore/crisis`,
`/appstore/crisis/malignant-hyperthermia`, `/appstore/airway`, `/library/rx-morphine`, `/library/drug-1`,
`/(tabs)/tools`, `/(tabs)/home`, `/pediatric-setup` and `/library/anticoag` in Playwright Chromium at 393×852: all 12
rendered, 0 page errors (second session).

Node 22.23.5, npm 10.9.9 in the cloud image.

## 4. Ground rules and owner decisions

**D-32:** any session that changes, adds or questions clinical content adds a line to `ops/TESTFLIGHT-REVIEW.md` (where
in the app, what to check, source, where logged). Content review happens with attendings in TestFlight; it never blocks
rows.


`ops/DECISIONS.md` D-01–D-26 bind; D-02 and D-06 are superseded by D-13 and D-12. Most important for a build session:
build on `expo/` (D-11); nothing in the v1.0.0 app is withheld or gated, and values change only with a cited source
(D-12); ACGME: background tab, Submit in Gas, filed only after read-back, session stays on the device (D-13); dose
calculators without limits, formulas shown (D-14); Supabase (D-15); Claude for AI (D-16); TestFlight is the demo build
(D-20); free (D-03); de-identified program copy syncs by default (D-04); de-identify on device before any network call
(D-07); openly licensed or original images (D-10); every idea becomes a ledger row (D-19); AI budgets $5–15 per user
and $100 for the watch agent per month (D-21); names before launch, never ask (D-25); EAS builds (D-26).

## 5. Method that worked (Phase 0)

- **Fetch pages to scratch, extract text with a small stdlib HTML-to-text script, strip boilerplate lines shared by
  many pages, then read.** 59 Capnolog pages in about 3 minutes. The web-fetch agent cannot reach hosts outside the
  environment's allowlist; plain `curl` through the proxy can once the host is allowed.
- **Read PDFs from primary sources** (ACGME program requirements, FDA guidance) with `pdftotext -layout`, and diff
  successive versions (2026 vs 2027 PRs) rather than trusting a summary.
- **Generate tables from data** (ledger and feature-mining tables came from scripts), then check counts with
  `scripts/ledger.py`.

## 6. Lessons learned

- (Run 102, second session) Two sessions can run the same prompt at once. Fetch `main` again before each new row, not only at the start; when `main` moves, merge it and keep one version of each row (here `main`'s), carrying over only what is measurably better.

- (Run 102) Lower-case and all-capital name rules collide with clinical shorthand: the existing library false-positive budget (77) and the spoken-case floors caught two over-wide drafts ("CVP, NIRS"; "high risk, preeclampsia, 35 year old"). Run `npm run check` before calling a de-identifier change measured, and diff the library spans before and after (`findIdentifiers` over catalog summary, quick and learn).
- (Run 102) Rule order matters in the de-identifier: an earlier rule that matches part of a name ("Pt: D" from "Pt: D'ARCY") blocks a later rule that would take the whole name.
- (Run 102) A whole-app lock would gate crisis checklists behind Face ID; lock private routes only (`isPrivateRoute`), and give the cover its own way out, since it hides the tab bar.
- (Run 102) The connector deploy of case-build means pasting all seven files (46 KB); copy them from disk in one go in a run that has room for it, then probe with a capital name for a 422.
- (Run 101) An injected script can be checked without a browser: run the string in `node:vm` with a stand-in `location`, `document` and `window.ReactNativeWebView`, and count what it reads and posts (tests/filing-safety.test.ts `runAt`).
- (Run 101) Stamp only scripts that reply: the "Show me" script posts nothing, so `stampScript` throws on it by design; inject it unstamped (`postsReply`).
- (Run 101) Prebuild auto-applies the expo-notifications plugin even when app.json does not list it, and that adds the push entitlement; installing it changes the native project, so it needs a new build.
- (Run 101) The web build stores data as `{ "version": 1, "data": ... }` under the store key in localStorage; seed that shape to check a Today card in Playwright.
- (Run 101) `npm audit fix --dry-run` can pull a newer React Native minor through a dev dependency; read its add/change list before running it.
- (Run 100) Search for built-but-unmounted features before calling a build complete: the whole ACGME filing workflow had tests and no screen. `grep -rL` the feature's components against `app/` is enough.
- (Run 100) A probe that the Edge Function refuses (422) costs nothing; use one to prove a deploy before any paid call.
- (Run 100) Drive a screen's logic as a pure step function (`filingFlow.ts`) so the e2e can run the same steps against the mock pages without a native web view.

- 2026-12-09 (99th): the cloud proxy adds `x-gas-eval-token` to every gas-dev request from this container, so any curl to case-build takes the unmetered eval path and costs money (log it); check a refusal path with a body the new rules refuse (422 costs nothing) and expect a 200 to mean the old code. The Edge Function must not log (E-33c test), so a failed `ai_usage` write is reported as `meter.charged=false`. A capital inside a name ("McDonald") ended the old name patterns; shared `NAME_WORD` now allows one after a lowercase letter or apostrophe, and new clinical words with inner capitals (CrCl, GlideScope, Shirodkar) go in clinicalWords. The connector deploy resends every file; a Bad Gateway leaves the outcome unknown, so check the deployed behaviour before resending. Ledger ids: grep before reusing one (E-33f was used twice).
- 2026-12-09 (98th): a status notice inside a component that a store change unmounts (the case leaves "now" once it is logged, so the middle tab swaps the case for the toolkit) disappears at once; show the result as a list derived from the stores ("Logged today") rather than as component state. `Button` drops `danger` styling when `subtle` is set (Y-15). New cases default to When: Tomorrow, so a walk that expects today's cases must tap When: Today.
- 2026-12-09 (97th): RLS tests can run through the connector's `execute_sql`: one transaction that inserts two synthetic `auth.users` rows, `set local role authenticated` and `request.jwt.claims`, asserts in DO blocks, then rolls back; check `plpgsql.check_asserts` is on and that a false assert fails. Grant columns, not tables, to keep `role` out of the resident's reach. A prompt-only change still costs a full connector redeploy (about 30 KB of tool input) plus about $0.025 to re-measure both plan sets.
- 2026-12-09 (96th): an Edge Function that checks identifiers must check each text separately; joining the plan and setup titles with newlines made "Dr. Patel\nLaparoscopic" read as a name and refused golden plan 0 (fixed, test added). Node's fetch needs `NODE_USE_ENV_PROXY=1` to use the session proxy (`npm run eval:ai` sets it). Save model answers (`--save`) on every paid run: changes to validation or the merge can then be re-scored with `--replay` at no cost. A merge rule tuned on the golden set must be scored on a held-out set too.
- 2026-12-08 (89th): the W-14 block count moves both ways when a curated checklist replaces a generated one (ureteroscopy −2, cataract −4, retinal +3: 13406 → 13403); check each commit with a worktree before calling a changed count an error.

- 2026-12-08 (83rd): (1) Generated checklists split Key concerns at top-level commas (`listItems`) but other sections at semicolons and sentence ends (`clauses`); write concerns as a comma list with each treatment in parentheses, then print `checklistFor(id)` before committing. (2) A golden label of null that means "no page exists" must change when the page is added; say so in the set's about text. (3) Adding a plain alias ("EGD") to an adult page can take a child's plan from the pediatric page when that page only has "pediatric EGD"; give both pages the plain term so byAge decides. (4) The full line audit of 643 pages is slow (its start time was not recorded; it ran in the background for much of the run); run it in the background and do not re-export `expo/dist` until it ends.

- 2026-12-08 (79th): a word-for-word split can still change meaning by grouping: "Low dose: at least 36 hours" on its own bullet lost its "Hold:"; keep short sentences with the one before, and screenshot real pages before trusting a count. Guard any automatic text transform with a test that joins the output back to the source on every page. A `useState(prefs.x)` reads the default before the store loads; derive from the store until the user picks (B-44).

- 2026-12-07 (78th): before measuring a screen, check what it actually renders in the mode measured: setup pages show their quick sections only in In-depth, and a body's newlines are separate lines. Screenshot after a presentation change: plain line breaks inside one Text still read as one block, so the 8 px gap per line was needed. Splitting a paragraph into its own sentences is not a wording change; anything shorter is.

- 2026-12-07 (77th): when the rules are written in the same sitting as the golden answers, a perfect first score (16/16) only shows the rules fit that set; write the held-out set after the rules and report its one untuned run (8/12). Walk whole flows, not single screens: the dictation walk showed Paste a plan runs its own identifier check (by design) and that the plan's sentences and the form's lines both reach the checklist (W-07c). A pinned footer belongs outside the ScrollView (`ScreenFooter`); measure its y before and after at 393x852.

- 2026-12-07 (76th): a walk must check where a button lands, not only that a button with the expected words appears: the 75th walk accepted "Save case" on the old long form as the quick log. Assert the URL and a marker unique to the target screen. A new store needs three more edits to be safe: `services/data.ts`, the backup format (`content/workspaceBackup.ts`, optional field so older files still restore) and the export/restore in `about.tsx`. Anything saved for reuse across cases (templates, sets) must drop per-patient sections; the walk caught a template carrying a weight to the next case.

- 2026-12-07 (75th): walk every new flow in the browser with realistic text, not only the unit tests: the W-04 walk found that "A-line not needed" put an arterial line on the ACGME draft (E-06o) and that an attending known only from case records was dropped as a name (`caseStaff`). In Playwright, a heading and a button with the same words ("Add to this case") collide on `text=`; use `getByRole('button', …)`. `ledger.py todo '<item>' '' '<note>'` sets a row back to todo; to keep a row in progress with a note, use `ledger.py start '<item>' '<evidence>'` after it.

- 2026-12-07 (plugin audit): check the session's plugins with `ListPlugins` / `ListSkills` before planning skill work; an empty list means the account has none, whatever the docs say. Seed web-build measurements through `localStorage` with the Store envelope and valid values (case techniques are lower-case `general`, `spinal`, `epidural`, `sedation`, `block`; anything else makes the whole store read as damaged). Fields are found by label (`getByLabel`), not placeholder.

- 2026-12-07 (71st): find sources with the owner's Knowledge Base before downloading (`find_source.py`): a table or figure label returns the split file and page directly, which replaces searching a 50,000-word chapter. Boxes are not indexed; search the chapter text for "BOX".

- 2026-12-07 (69th): the owner reads the app at a glance first, then in depth. Lead with a checklist and the tools for the case, keep sources and long text one tap away (In-depth), and give every section a colour plus a word and an icon. Pure helpers (`sectionStyle`, `highlightParts`, `myChecklists`) keep the UI testable in Node.

- 2026-12-06 (68th): check what the owner actually sees, not what the data holds. The Jaffe pages were detailed, but every procedure page ended with the same four generic checks and six old generic cards ranked beside them, so the app read as generic. A checklist should come first on a setup page, be built from that case's own content, and cite each item; when sources disagree, show both. Long chapters (Chestnut ch 26 is ~50,000 words) are read by targeted searches for the checklist's items, then by reading those passages in full. For a large new book, download `1_` first and build the chapter map from its contents before listing the folder.

- 2026-12-06 (67th): a second measurement on new data found what the first did not (board names: set 1 first run 25/42, set 2 first run 26/34 after set 1 was at 100%). Name rules work better as "name-shaped words that stop at a clinical word" than as "the shape of the whole line"; keep one clinical lexicon (`utils/clinicalWords.ts`) shared by every rule that guesses names. Native modules go in with a pure rules file (`utils/pickRules.ts`, `utils/hapticRules.ts`) so the Node tests never import react-native. A file picker's cache copy is data at rest: delete it in a `finally`.

- 2026-12-06 (65th): the library false-positive test (tests/deid-golden.test.ts) is a useful tripwire when adding clinical text; when a new page trips it, look at the rule, not only the wording (one missing word end produced 52 false flags).
- 2026-12-06 (63rd): coverage claims for blocks are easiest to source from M&M 7e ch 46, which states each block's indication and what it spares in one paragraph; Barash 9e ch 36 adds which approach reaches the musculocutaneous and axillary nerves. Keep 'covered by another block' to what a source names, and say so in the tool's scope. Tool choices start empty: give optional ones an `initial` value.
- 2026-12-06 (62nd): chain the full check with `&&` (or check its exit code) before any commit or `ledger.py done`; a `;` after the check let a failing test be committed and a row marked done (E-06n). When a screen is pushed over a tab in the web build, the tab's inputs stay in the DOM: browser scripts must target visible fields (`textarea:visible, input:visible`).
- 2026-12-06 (61st): words that are both anatomy and a block name (femoral, saphenous, axillary, popliteal) are the parser's most harmful false positive, because they put a nerve block on the ACGME form; require the word 'block' or 'catheter' nearby. Each fresh set has found new phrasing (first-run setup 22, 21, 19 of 24), so treat the tuned 100% as a ceiling and the held-out first run as the real number.
- 2026-12-06 (60th): each held-out set is honest once. The pattern that works: commit the answers, run once, pin floors at that measurement, log misses as a new row, fix with general rules, then write the next set (setup 22/24 → 24/24 on set 1 after tuning, then 21/24 on set 2). A category pre-fill that fires on a word mentioned in passing ("after vaginal delivery") is a worse error than a missing one, because it reaches the ACGME form.
- 2026-12-06 (59th): once a rule is tuned on a golden set, that set no longer measures it; write the next set and commit its answers before the first run (E-06f: tuned 52/52, held-out 22/24). Record a held-out miss as a new row instead of fixing it against the same set. A textbook table with numbers for one device and one operation (Jaffe 7.12-3) can ship as a tool whose scope names both, with the general case left as its own row.
- 2026-12-06 (58th): ledger rows written from memory can name things that do not exist (V-crisis laryngospasm and hyperkalemia had no v1 protocol): run the list-check row early and close such rows with the list as evidence. A source found for one row can unblock another (Miller's Basics Table 4.1 finished G-03): grep the ledger for 'needs a source' when a new chapter is read. Gaba 3e's events sit in chapters 5–12; the source check needs a chapter for each cited event.
- 2026-12-05 (57th): record the expected test count from a full `npm run check` after the last commit of the run, not from a single test file. A v1 table that lives inside a screen file can be moved verbatim into `content/appstore/*.v1.ts` to test it (G-32 precedent); the screen then imports it. New sources without a URL must name the edition and a chapter (tests/content.test.ts); Gaba's events sit in chapters (MH ch 8, LAST ch 9). The Drive Gaba file is the 3rd edition (references to 2024), not the 2015 2nd edition. Earlier rows (G-33) may already hold the evidence for a V row: read the done rows before redoing work.
- 2026-12-05 (56th): Phase V drug checks are complete (67 of 67). Doses missing from M&M are often in Barash's chapter tables printed as text (Barash 9e Tables 16-27, 22-13, 55-6, 55-8 read cleanly from pdftotext), while M&M tables are images (render the page after the caption). A single-book contradiction was enough to correct gabapentin because Barash states the limit as a safety rule; differences between two books (EBV for men: M&M 75, Barash 70 mL/kg) stay as v1 and go to an attending. Barash Table 22-13 prints a 12 mL/kg lipid bolus for patients under 70 kg, equal to its own upper limit; treat printed table values that conflict with their own text as unverified.
- 2026-12-05 (55th): for antiemetics, M&M 7e ch 17 gives few doses, so pair it with the Fifth PONV consensus (scratch `ponv/ponv.txt`, source id `ponv5`), which states doses and timing plainly. The render check must click the "learn" reading depth before looking for the textbook section; the quick depth shows only dose, pediatric dose and timing.
- 2026-12-05 (54th): ACLS doses in v1 monographs (amiodarone 150 mg and infusion, lidocaine repeats, atropine to 3 mg, adenosine 12 mg twice) are not in the textbooks: keep them, list them as not verified, and check them in one pass against the current AHA guideline rather than drug by drug. Stoelting 6e ch 21 (scratch `books/s1521.txt`) is the antiarrhythmic source; M&M has no antiarrhythmic chapter. The drug-check test accepts M&M, Barash or Stoelting as the named book in each textbook line.
- 2026-12-05 (53rd): three V-drug batches fit in one run when the chapter files are already in scratch (`scratchpad/v/`: M&M 203_ and 308_, Barash 1445_, 1537_, 1580_, 1637_, 890_, 954_). Barash's chapter key points state clinical thresholds plainly (neostigmine only from minimal block) and are a quick place to look for contradictions. A higher v1 maximum that the book does not call wrong (esmolol 300, clevidipine 32 mg/h, nitroprusside 10) stays as v1 and goes to TESTFLIGHT-REVIEW; reading the product labels (FDA) would settle these. When a drug has a 2.0 card, its v1 text shows on `/library/drug-<id>`, not `/library/rx-<name>`: test corrections there.
- 2026-12-05 (52nd): V-drug method that worked: batch drugs by textbook chapter (one M&M chapter plus the matching Barash chapter covers 6–8 drugs); M&M dose tables are images on the page after their caption, so find them with `pdfimages -list` and read the rendered page; change a v1 value only when the books contradict it (both books, ideally), otherwise show the book's range beside it and list what neither book addresses. Record each drug in `content/drugChecks.ts`; never edit `content/appstore/drugs.v1.ts`. A `drugChecks` entry with empty corrections still makes `checkedDrug` return a copy, so tests of the pass-through must use a drug with no entry. Python heredocs that write TypeScript turn `\"` into `"`: use typographic quotes in such strings.
- 2026-12-05 (51st): a consent screen must not promise what is not built: E-05 shows each disclosure only once the feature is live and the provider facts are verified (C-16), and until then says plainly that nothing is sent. When a new flow reuses an older one (pasted plan → tonight's board), check how the older one fills missing fields: the board's silent defaults (D-33a) were only visible by reading `planFromLines` and `readyToLog` together. Test a first-time user (no earlier case, so no default site or attending) in the browser, not only the logic.
- 2026-12-05 (50th): write a golden set's expected answers before the first run and commit the first measurement as the floor; then fix gaps under a separate row with before and after numbers, and say in the test which rules were written after seeing the set. For de-identification, also write a small held-out set before adding rules, and run the detector over Gas's own library text (no identifiers in it) to count false positives: that check found two rule bugs (FiO2 read as the name "Fi"; hyphenated syndrome lists) that both golden sets missed. When an expected answer turns out wrong, correct it only with a cited reason and log the question (caudal = epidural, M&M ch 45; TESTFLIGHT-REVIEW 108).
- 2026-12-05 (49th): `npm audit fix` can rewrite the lockfile with nested majors (here React Native 0.88 and Metro 0.87 under `react-native/`) while the audit count stays the same; diff the lockfile's versions before keeping any audit fix, and prefer `npm update <pkg>` for an in-range patch. A Python helper that appends to a multi-line `related: [...]` list after `rstrip()` produced `"x",, "y"` (array holes, shown by Prettier as lone `,` lines); grep the diff for `^\+\s*,$` after such edits. Exact-list tests (blocks without Barash fields, allowed selection sources) must be extended, with a comment, when a row adds a legitimate new member; that is not weakening a test. Barash 9e ch 39's post-bypass infusion list prints epinephrine 0.1–1 µg/kg/min; treat book dose lists like Jaffe's and leave out a range that looks ten times off.
- 2026-12-04 (48th, later): `DRIVE-FILES.csv` lists 12.5 only under `2448_`, but 12.5 runs on into `2591_` (CDH to bariatric, lines 1–3161), which also holds 12.6 and the start of 12.7; check the next file's headings before closing a row. Jaffe's 12.x sections sometimes defer the anesthetic plan to another section (orchiopexy → 12.6; DORV → the matching lesion; Glenn/Fontan intraop text points to itself): build from the referenced section and log it in TESTFLIGHT-REVIEW.
- 2026-12-04 (48th): a chapter may point to a shared anesthetic section printed in a later chapter (10.4's femur pages use 10.6's lower-extremity section); grep the file for "Procedures covered" to find it, and cite both chapters. Never copy a figure that looks misprinted even into one page "for now": the 0.0125% bupivacaine copied onto the hip pages had to be corrected a row later. A product-copy test bans the word "withheld" anywhere in content, so clinical text must say "given after cultures", not "withheld until cultures". Summaries must not name specific blocks the chapter does not name; link them under related instead.
- 2026-12-04 (47th): Jaffe chapters that span two Drive files need both downloaded before mapping (9.0 ran from `1676_` into `1824_`); `download_file_content` saves the PDF to the tool-results folder, so move it into the scratchpad before `pdftotext -layout`. Python `json.dumps` writes lists as `["a", "b"]`; after prettier they span lines, so edit `related` lists by locating the entry, not by matching the one-line form. Write key-facts test patterns from the generated text, not from memory of it.
- 2026-12-04 (46th): Jaffe 8.4 puts one shared anesthetic section after the last procedure and points every procedure to it; write the shared text once as constants and add each procedure's own items. A shared section's "procedures covered" list can omit a procedure printed next to it (vault suspension): cite the section that does state the anesthetic (8.2) and log the question.
- 2026-12-04 (45th): a related id that points to a page planned for a later row fails the content test; link only to pages that exist, and add the link when the page is written. When a section refers to another section's anesthetic plan (8.1 robotic → 8.2 hysterectomy), cite both sources on the page.
- 2026-12-04 (44th): the gated commit (`[ $R -eq 0 ] &&`) stopped two would-be bad commits this run. Count a section's setups from the file (`grep -c 'jaffeSection: "6.3"'`) before writing the count assertion. Prettier wraps long `assert.match` lines, so a later `sed` on the original one-line form misses; edit after formatting.
- 2026-12-03 (43rd): `npm run check > log; echo $?; ... && git commit` commits even when the check fails, because `echo` resets the exit status. Capture `R=$?` and gate the commit with `[ $R -eq 0 ] &&`. Run the short-section script before the check. Jaffe's shared ERAS lines (e.g., ketamine at induction) can contradict a procedure's own advice; follow the procedure section and log the conflict.
- 2026-12-03 (42nd): `clean.awk` drops a section's introduction when it sits between reference lists (Jaffe 5.0's surgeon's perspective); read section intros from the raw pdftotext. `ledger.py start` sets a row in progress; to add only a note to a todo row, use `ledger.py todo '<item>' '' '<note>'`. Grep generated text for clauses you wrote beyond the source (positioning advice, equipment, timing) before each commit.
- 2026-12-03 (41st): a Jaffe section can run past the end of a Drive file; check the next file's first pages (here `579_` held the sleep apnea anesthetic section) before marking a section done. Grep `related` ids against existing setups before writing them (a guessed id fails the content test).
- 2026-12-03 (40th): when Jaffe gives a procedure no anesthetic section (tracheal resection), do not borrow a neighbouring procedure's anesthetic plan; use the procedure's own surgical text and the section introduction, and log the gap. Re-check generated setups for phrases you added beyond the source (positioning steps, equipment) before committing.
- 2026-12-03 (39th): run Prettier on named files only; `npx prettier --write content` reformatted the verbatim v1.0.0 files under `content/appstore/` (restored with `git checkout`). Replace patterns in generated arrays must allow `", "` spacing (json.dumps) and must target one setup, not every matching list. Blocks absent from textbooks can come from open-access papers found through PubMed; name case-report evidence as such on the page.
- 2026-12-03 (38th): Barash 9e ch 36 gives each block a full ultrasound procedure (position, scanning, appearance, needling, spread), so it is the best source for structured block fields; M&M ch 46 gives volumes and anatomy, and M&M's Table 16–3 is an image, so take drug ranges from Barash's text. Where two books differ (head rotation), show both with their names. Look at every probe photo full size for ID badges and wristbands before shipping.
- 2026-12-03 (37th): a site that calls its images "free to use" still has a licence page; read it before building (The POCUS Atlas is CC BY-NC 4.0, outside D-10) and record the owner's choice as a decision. On web, `Image.resolveAssetSource` gives no size, so store each bundled image's aspect ratio; and Prettier rewrites `1.8000` to `1.8`, so tests must not match number formats.
- 2026-12-03 (36th): the Drive list's chapter column is a guide, not a boundary: Jaffe 1.3 continues into file `300_` (thoracolumbar procedures and their anesthetic section), so check where a section really ends before marking it done. Jaffe can also contradict itself between a section's introduction and its anesthetic considerations (deliberate hypotension, dexamethasone in fusion): follow the newer introduction on the page and log the conflict in TESTFLIGHT-REVIEW.
- 2026-12-03 (35th): long Jaffe sections (1.1 has 16 procedures across two files) are best written and pushed in parts, marking the row in progress after the first part; check search ranking after each batch, since new summaries can outrank older titles.
- 2026-12-03 (34th): build the platform-independent half of a native feature first (parser, inbox, review queue, golden set) behind an interface the native module will fill; a golden set used to tune rules is not a held-out measure, so say so in the test and the ledger.
- 2026-12-03 (33rd): when the owner asks for a feature in chat, add the rows and a design memo first (plan before build); name the decisions it touches (Siri: D-07, D-13) and log the owner question rather than building around it.
- 2026-12-03 (32nd): count content with code (`npx tsx` over `caseSetups`), not by adding to the last handoff's number; a long-text page can also shift search ranking, so run the full suite after each content batch.
- 2026-12-03 (31st): a Jaffe section that says "see Anesthetic Considerations for X" may point to another section's shared text (7.9 → 7.3); download that file by ID and cite both sections rather than inferring the anesthetic plan.
- 2026-12-03 (30th): Jaffe has occasional misprints ("0.2–.05 mg", ">46 h"); never copy a number that looks wrong.
  Use the same figure from a sibling section if one exists, otherwise leave it out, and list it in TESTFLIGHT-REVIEW.

- 2026-12-03 (29th): where Jaffe's figure differs from a guideline the app already uses (bariatric tidal volume vs
  ARDS Network), state both with their sources on the page and list the difference for an attending; never silently
  pick one.

- 2026-12-02 (28th): Jaffe often writes the anesthetic considerations once for a group of procedures (in 7.7 the
  laparoscopic cholecystectomy section covers ulcer repair, fundoplication and Heller) and points to sections in other
  files (adrenalectomy → open adrenalectomy and pheochromocytoma). Read the shared section first; where a page applies
  shared advice to a procedure the source does not name, say so in TESTFLIGHT-REVIEW.

- 2026-12-02 (27th): the textbook-citation rule lives in two places (`tests/content.test.ts` and `content/validate.ts`);
  change both together and run the whole `npm run check`, not only the touched suites, before pushing.

- 2026-12-02 (26th): newer blocks (PENG, iPACK) are not in the studio textbooks; the PubMed connector's search →
  `convert_article_ids` (look for a pmcid) → `get_full_text_article` finds a trial or systematic review with the method
  in full. Cite it in `content/sources.ts` with its DOI and PMC id, and say on the page what the paper does not cover.

- 2026-12-02 (25th): M&M 7e ch 46 spans three Drive files (`1579_` upper limb, `1640_` terminal nerves and lower
  limb, `1676_` ankle, neck and trunk); read the whole chapter's files before marking a block as unsourced.
- 2026-12-02 (25th): Playwright on the web build keeps the previous screen's inputs in the DOM after a push; select
  `input:visible`, not `input`, when filling a form on the new screen.
- 2026-12-02 (25th): a new screen reached from Tools needs a special case in `entryRoute` (features/Discovery.tsx) and
  in the tool check of `tests/content.test.ts`; `appstoreRoutes` is for v1 screens only (its test expects `app/appstore`
  files).

- 2026-12-02 (24th): `pmc.ncbi.nlm.nih.gov` can answer curl with a reCAPTCHA page; the PubMed connector's
  `get_full_text_article` returns the same article's text reliably. Use it for PMC papers.
- 2026-12-02 (24th): `npm audit fix` reporting "fix available" does not mean a non-breaking fix exists; if it says
  "up to date", check `npm ls <pkg>` against the fixed version's major before adding a row to apply it.
- 2026-12-02 (24th): `tests/regional.test.ts` requires each block section to be substantive (over 80 characters);
  expand the content from the source rather than shortening the check.

- 2026-12-01 (23rd): a table an earlier run "could not find" may sit in the next Drive file of the same chapter
  (Barash Table 55-12 is on `4668_` p2, not in `4641_`); list every file of a chapter in DRIVE-FILES.csv before
  concluding a source lacks something. Check a rendered page (`pdftoppm -r 80`) before typing a table into code.
- 2026-12-01 (23rd): in the research environment PMC, doi.org and acgme.org answer, but www.cdc.gov (Akamai) and
  journals.lww.com return 403 to scripts, and pubs.asahq.org, www.ncbi.nlm.nih.gov and linkinghub.elsevier.com are
  refused by the proxy. Read CDC documents from their PMC copies. The PubMed connector returns abstracts only.
- 2026-12-01 (23rd): a new tool field needs a non-empty `unit` even when `unitFrom` supplies the real one
  (`tests/tool-framework.test.ts`).

- 2026-12-01 (22nd): the web-fetch agent resolves hosts through the same allowlist as curl here (www.cdc.gov, doi.org,
  journals.lww.com: ENOTFOUND); it is not a way round the network policy. The saved research environment cannot be
  selected by a session while its name has parentheses (GAS2-24).
- 2026-12-01 (22nd): check a planned calculator against its source before building it: G-40's "spinal by height" would
  have contradicted Chestnut 6e ch 26, so the finding went into the reference topic instead.
- 2026-12-01 (22nd): `tests/product-copy.test.ts` scans comments too; reword a comment rather than loosen the pattern.

- 2026-12-01 (21st): to prove a v1 screen unchanged across a refactor, dump `innerText` of every tab, chip and toggle
  from the web build before and after and diff (scratch script; 113 states). Web sliders ignore keyboard arrows in
  Playwright; click the `[role="slider"]` track at fractions of its width instead. Preferences in localStorage use the
  Store envelope `{"version":1,"data":{...}}`; a bare object is ignored.
- 2026-12-01 (21st): the diff found two v1 arithmetic errors nobody had listed (vasopressin rate 0.0 mL/hr, nicardipine
  total × weight). Write a fixture per preset, not only the default one.
- 2026-12-01 (21st): a session branch can start at `main` far behind the work branch; check `git log` of
  `claude/gas-2-0-plan-vpqc9l` first and fast-forward before building (this run started 141 commits behind).

- 2026-12-02 (15th): textbook equations are often images; `pdftotext` drops them. Find the page
  (`'phrase' in page` over `\f`-split text) and render it with `pdftoppm -f N -l N -r 70 -png` to read the equation.
  A banned-phrase test must cover word orders ("review pending" as well as "pending review").
- 2026-12-01 (14th): `npm audit` results change with the advisory database even when the lockfile does not; compare
  the lockfile first (`git diff -- expo/package-lock.json`) and log any new finding as a row. Never loop on
  `newCaseId` until unique: a fixed test random returns the same label forever; use `uniqueCaseId`.
- 2026-12-01 (14th): de-identification on pasted boards and lists needs shape rules the general de-identifier lacks
  (a name opening a board line, identifier column headers); measure them in E-03 (row D-32b).
- 2026-12-01 (13th): injected WebView scripts must be strings, not serialized functions (Hermes drops function
  source). They share one helper block (`HELPERS` in `fillScript.ts`); only `submitGate.ts` builds a script that
  presses Submit, and `tests/filing-safety.test.ts` checks that. To look at a component with no screen yet, add a
  throwaway route under `expo/app/zz-tmp/`, export, screenshot, and delete it before committing.
- 2026-12-01 (13th): ACGME's Case ID is free text the resident may have typed in other apps; never import it into Gas
  unless it is a Gas label (`reconcile.ts`).
- 2026-11-30 (12th): `services/data.ts` is Prettier-formatted, so multi-condition validator lines wrap; read the file
  before scripting an edit to it (an exact-match edit failed again this run and was redone).
- 2026-11-30 (11th): Playwright's `waitForEvent("download")` reads exported files from the web build; use it to check
  export contents (private fields present or absent) instead of trusting the code path.
- 2026-11-30 (11th): any new private field on a case must be added in four places: the validator, the never-copy
  list in `draftFromCase`, the template strip list, and the export's private-columns rule.
- 2026-11-30 (10th): derive explanations from the code that counts (D-19 runs every form choice through
  `minimumsCountedBy`) instead of writing them by hand; they then cannot drift apart.
- 2026-11-30 (10th): when a test's expected number is hand-computed, write the rounding rule into the test comment;
  the per-month figure rounds up to 0.1 on purpose (1.10 -> 1.2).
- 2026-11-30 (9th): when one action writes two stores (trash and log), write the copy first and the removal second, so
  an interruption duplicates rather than loses a record. A worker restart interrupted this run's end-of-session
  steps after the push; the pushed code was intact.
- 2026-11-30 (9th): accordion titles render with a "+" or "−" prefix; Playwright selectors on them must not anchor
  with "^".
- 2026-11-30 (8th): when a privacy check is added, search every save path for the field (here `note` and
  `procedure`): the older detailed form and the migration also wrote notes, not only the new confirm card.
- 2026-11-30 (8th): write identifier tests with a clinical-text negative case (BP 120/80, ratio 1:2, T8-T9, INR 1.4);
  the first version of the patterns had two bugs the tests caught.
- 2026-11-30 (7th): Prettier rewrites files after a session edits them; read the formatted text again before the
  next scripted edit (an exact-match edit failed this run on the reformatted `quickLog.ts`).
- 2026-11-30 (7th): make any "move" or "import" button idempotent inside the store update (recompute what is left
  there), not from the screen's last render, so a double tap cannot duplicate records.
- 2026-11-30 (6th): two case stores exist until D-03 (CaseRecord `gas:cases:v1`, AcgmeCase `gas:acgme-cases:v1`);
  anything that counts progress must pass both to `deriveRequirements(records, acgmeCases)`.
- 2026-11-30 (6th): Playwright on the web build can drive whole flows (fill fields, tap, read localStorage); use it
  to measure tap counts for L-04 instead of estimating.
- 2026-11-30 (5th): when the owner's answer could be read two ways, say which reading was applied in the final
  message; the D-28 reading was wrong and was reverted (D-30). Keep reversals in Corrections too.
- 2026-11-30 (5th): ASRA's "high dose" and "low dose" are defined by indication (Table 1), not tablet size; apixaban
  2.5 mg twice daily for atrial fibrillation is a high dose. Label rows by the guideline's definitions.
- 2026-11-30 (4th): a file the owner adds to the Drive is not in DRIVE-FILES.csv; one narrow `search_files` query
  (created after a date, PDF) found it without listing folders. Add its row to the CSV at once.
- 2026-11-30 (4th): two-column guideline PDFs scramble with `pdftotext -layout`; use plain `pdftotext`, join lines,
  then split on the grade markers ("(grade IIC)") to list every recommendation. Read the exact sentence before using it.
- 2026-11-30 (4th): for a corrected table, store which fields changed and test that list against the v1 data; the
  test caught an unlisted change in this run, and the Corrections rows were generated from the same data.
- 2026-11-30 (4th): the v1 anticoagulation table has 15 rows, not 16 as an earlier commit message and report said.
- 2026-11-30 (3rd): this run's environment reached neither acgme.org nor rapm.bmj.com nor doi.org (connection refused);
  PubMed via its connector works but lists the ASRA 5th edition without full text. Sources for Phase V need the
  research environment or files in the studio Drive.
- 2026-11-30 (3rd): stored case records keep the refurbishment's requirement ids (p12, bypass, block …); map them to
  rule ids (content/cases.ts) rather than renaming, or saved cases lose their credits.
- 2026-11-30 (3rd): expo-router tab folders were renamed with `git mv`; the route strings live in app/, components/,
  features/ and content/routes.ts. `content/routes.ts` + `app/+native-intent.tsx` map the pre-2.0 paths.
- 2026-11-30: the v1 screens are converted with `useLegacyStyles(makeStyles, CONTROLS)` (components/ui/legacyPalette.ts):
  the v1 colour names resolve to tested tokens, and CONTROLS lists the screen's own tap targets for 48/64 pt sizing.
  Content hex colours (crisis protocols) go through `resolveV1Color`; content files stay verbatim. Prove each screen
  with the contrast audit and a text diff of the before and after web builds (both were identical on all six).
- 2026-11-30: with a Pressable, set `onLongPress` when holding should repeat; otherwise `onPress` also fires on release.
- 2026-11-30: the owner merged the 2.0 branch into `main` (PR #7, 3a6fb9c); the branch was fast-forwarded to `main`
  and work continues on it. `main` now holds the 2.0 tree; the v1.0.0 root-level source is in history (e2ff2c7).
- 2026-11-29 (2nd): B-26 said review badges were removed, but the refurbishment screens still had "CLINICAL REVIEW
  BUILD", "PENDING REVIEW" and "Review build". Trust a test, not a commit message: `tests/product-copy.test.ts` now
  scans every product source file.
- 2026-11-29 (2nd): expo.dev and docs.expo.dev are not reachable from the cloud environment (connection refused);
  developer.apple.com, claude.com and nodejs.org are. EAS prices are therefore unverified in ADR-004.
- 2026-11-29 (2nd): Anthropic prices for the cost model came from claude.com/pricing (opened 29 Nov 2026):
  Haiku 5.5 $0.10/$0.50, Sonnet 5.5 $2/$10, Opus 5.5 $4/$20 per million tokens; batch 50% off; web search $10/1,000.
- 2026-11-29 (2nd): `npm audit fix` without `--force` is safe here (lockfile only, expo patch bump); everything left
  needs an Expo SDK major (B-06a).
- 2026-11-29: the v1.0.0 app has **13** crisis protocols, not 26: `grep -c "title:"` also counts `subtitle:`. Count by
  `id:` or by importing the data in a test (`tests/appstore-parity.test.ts`).
- 2026-11-29: the v1 screens were tab screens with no header; under `app/appstore/` they need the stack in
  `app/appstore/_layout.tsx` for a back button.
- 2026-11-29: tool catalog entries must resolve to a tool definition or a route (`tests/content.test.ts`); new routed
  tools go in `appstoreRoutes` (or a successor map).
- 2026-11-29: the refurbishment had changed the bundle ID to `app.anesthassist-medical-suite`; it was set back to the
  App Store's `app.rork.anesthassist-medical-suite`. Check `expo/app.json` after any merge from old branches.

- 2026-11-28: the owner restored `main` to the 25 Feb 2026 snapshot the same day this session began; the prompt
  described the refurbishment layout (`expo/`), which is now only on `backup/pre-appstore-rollback` and
  `codex/gas-refurbishment`. Always check `git log main` before trusting a path in a prompt.
- 2026-11-28: the Default environment allowed only package registries; this session's environment
  "Anesthesia studio (research access)" adds capnolog.com, acgme.org, apps.apple.com, chromewebstore.google.com,
  fda.gov, developer.apple.com, supabase.com, firebase.google.com, developers.cloudflare.com and others. apps.acgme.org
  is **not** allowed (do not add it: Gas must not access ACGME systems from a server, and a cloud session is one).
- 2026-11-28: apps.apple.com returns HTTP 429 after a few quick requests; wait a few seconds and send a browser
  user-agent.
- 2026-11-28: lag-anesthesia-subi uses Cloudflare Workers with Durable Objects, not D1.

## 7. Open questions

In `ops/OWNER-REVIEW.md`. None blocks building. Owner set-up steps: GAS2-15 (run `ops/guides/BUILD-MIGRATION.md` for
the first EAS and TestFlight build), GAS2-20 (Anthropic Console organization, workspaces, spend limits, zero data
retention). Decide: GAS2-32 (line target for library text, Y-05a), GAS2-21 (when to form the company and transfer the app), GAS2-05, GAS2-07, GAS2-12, GAS2-17,
GAS2-18. Also GAS2-13, GAS2-08, GAS2-19. Names come before launch (D-25): do not ask for them.

## 8. Files to know

| File | What it is |
|---|---|
| `ops/LEDGER.md` | Source of truth for remaining work (505 rows) |
| `ops/PLAN.md` | Goals, phases, build order, risks |
| `ops/DECISIONS.md` | Owner decisions; never re-ask |
| `ops/OWNER-REVIEW.md` | Open questions; §E paid-features list |
| `ops/PARITY.md` | Feature matrix vs Capnolog and others, sourced |
| `ops/ACGME-RULES.md` | ACGME terms, minimums, counting rules, form field list |
| `ops/adr/ADR-001-acgme-filing.md` | Filing architecture |
| `ops/adr/ADR-002-privacy-phi.md`, `ops/THREAT-MODEL.md` | Privacy, de-identification, threats |
| `ops/adr/ADR-003-backend-accounts.md` | Backend choice |
| `ops/adr/ADR-004-build-release.md`, `ops/guides/BUILD-MIGRATION.md` | Build and release on EAS; the owner's step-by-step |
| `ops/adr/ADR-005-ai-features-budget.md` | AI features, model routing, per-user and agent budgets, evidence scale |
| `ops/design/IA.md` | Tabs, tap budgets, route map |
| `ops/REGULATORY.md` | FDA CDS and App Store fit per feature |
| `ops/FEEDBACK.md` | Feedback log (empty) |
| `expo/docs/REFURBISHMENT.md`, `CLINICAL_REVIEW.md` (D-12 note at the top), `HISTORICAL_DRUGS.md`, `IMPLEMENTATION.md`, `VERIFICATION.md` | Earlier audit, review notes, drug inventory, verification record |
| `expo/content/appstore/` | v1.0.0 content verbatim (drugs, crisis protocols, ACGME rows, types) and `library.ts` (catalog entries, routes) |
| studio-hq `knowledge/anesthesia/FEATURE-MINING.md` | Textbook chapter → feature table and catalog |
