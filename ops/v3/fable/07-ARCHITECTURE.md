# 07 · Engineering foundation for V3

**Row:** Z-03, Pass 7. **What I looked at in this run (verified):** file and line counts per folder, the 21 largest
source files, the 25 storage keys, `package.json` dependencies and scripts, the head of `services/store.ts`, the type
definitions in `content/caseWorkspace.ts`, `content/acgme/caseModel.ts`, `content/acgme/planOutput.ts`, the list of
services, e2e files and audit scripts, `ops/v3/ROADMAP.md`, ADR-005 and the head of the pack's metrics.
**What I did not read (so judgments about them are inferences):** the bodies of `CaseWorkspace.tsx`, `QuickLog.tsx`,
`deidentify.ts`, `caseBuild.ts`, the edge function, the Supabase migrations, ADR-001 to ADR-004 and the threat model
in full. Each finding says "verify" where it rests on inference.

## 1. The shape today (measured)

| Area | Fact |
|---|---|
| Size | 75,611 lines: `content/` 52,174 (126 files) · `app/` 10,089 (49) · `features/` 6,455 (37) · `utils/` 3,341 (33) · `services/` 1,811 (18) · `components/` 1,741 (12). Tests: 186 files, 23,696 lines, 1,067 passing |
| Largest files | `content/caseSetupIndex.ts` 9,347 · `caseSetupBodies.ts` 7,779 · `caseChecklists.ts` 6,428 · `sources.ts` 3,371 · `tools.ts` 2,201 · `caseWorkspace.ts` 1,301 · **`features/CaseWorkspace.tsx` 1,066** · `QuickLog.tsx` 676 · `components/ui/index.tsx` 665 · `app/file/[id].tsx` 583 · `today/index.tsx` 541 |
| State and storage | A typed `Store<T>` per key over AsyncStorage: one serialized writer, validation on read, never overwrites unreadable data, separate read and write errors. 25 keys (`gas:cases-workspace:v1`, `gas:acgme-cases:v1`, `gas:acgme-filing:v1`, `gas:board:v1`, `gas:cases:v1` (older log), `gas:attending-prefs:v1`, …), each a whole JSON collection |
| Case identity | `GasCase.id` (`case-<ts>`) holds `draft: AcgmeCase` whose `caseId` (`G-XXXXX`) is the log label; the log lives under a different key; filing receipts under a third |
| Backend | Supabase: 5 migrations (profiles, AI usage and spend), 1 edge function (`case-build`). Sync is not built (Phase C 12/41) |
| Model path | Device rules → `services/caseBuild.ts` → edge function (server-owned prompt and schema) → `validateCaseBuild` → `mergeWithRules` → `applyCaseBuild`; queue with retry |
| Dependencies | 32, lean: no state library, no SQLite, no Reanimated, `react-native-webview` for ACGME, `expo-secure-store`, `expo-local-authentication`, `expo-notifications` |
| Bundle (web proxy) | 5.57 MB JS; `__common` 3.76 MB (990 KB gzip), mostly content compiled as code |
| Tests | Node test runner on pure logic; Playwright on the web export for the mock ACGME pages (17) and for audits (flow, axe, contrast, style, states, perf). No test runs on iOS |

**Overall judgment.** The logic layer is unusually disciplined: pure functions, typed enumerations, validation at
every boundary, undo history. The risks for V3 are structural, not quality: three stores for one case, collections
as blobs, content as code, and view code concentrated in a few very large components.

## 2. Findings

Severity: **H** blocks V3 work or risks data; **M** makes V3 expensive; **L** tidy-up.

| # | Finding | Sev | Why it matters for V3 | Fix | When |
|---|---|---|---|---|---|
| A1 | **One case, three stores.** Workspace case, log entry and filing receipt are written to separate keys in sequence (`saveToLog`, `filingAttempt`) | H | A crash between writes can leave a logged case whose workspace says otherwise; sync multiplies this. `ROADMAP.md` §1 already asks for the identity chain to be traced | A `CaseRepository` facade: every mutation of a case goes through it; writes that span keys use one `multiSet`; a consistency check on load repairs or reports. Tests inject a failure after each write (the 50-case replay exists; extend it) | 2.x (packet 011) |
| A2 | **Collections as JSON blobs.** Every tick rewrites all cases; nothing is encrypted at rest (C-09 todo) | H | Cost grows with history; a single corrupt write affects the whole collection; per-record sync and conflict handling need per-record storage | Keep `Store<T>` as the interface; move case data behind the repository to SQLite with an encrypted database (dependency **proposal**: `expo-sqlite`; not added here) with a backup-first migration and a V2-readable export kept until verified (ROADMAP rule). Measured today: Log with 1,000 cases first content 1,315 ms, so this is not urgent for speed; it is for safety and sync | 3.0-0 (foundation), after A1 |
| A3 | **Records are not sync-shaped.** No revision, device, or deletion marker on the record; deleted cases live in a separate trash key | H | C-10 sync needs them; adding later means migrating every record twice | Add an optional envelope now: `rev` (integer), `updatedAt` (exists), `deletedAt?`, `deviceId?`, `schema` (integer). Additive, validated as optional | 2.x (packet 011) |
| A4 | **View code concentrated in god components.** `CaseWorkspace.tsx` 1,066 lines renders prep, checklist, sizing, risk, room, airway, ACGME fields and logging | M | Every redesign touches the same file; two models alternating will collide (D-58) | Strangler: a pure view-model `caseView(case, {depth, stage, profile}) → sections, toolRow, sticky action, owed` (tested in Node), rendered by small `components/flow/*`. The new page ships behind the route, the old component is deleted when the journeys pass | 2.0 (packets 004, 005) |
| A5 | **Content compiled as code.** 52,174 lines of TypeScript; 3.76 MB common chunk | M | Start-up parse cost, no content update without a build, no per-entry version (N-03, N-04), hard to tag (tiers, sections, keywords) | Content pipeline: source stays typed TS for authoring and checks; a build step emits JSON packs per kind (`setups`, `checklists`, `drugs`, `blocks`, `cards`, `sources`) with ids and a content version, loaded lazily. The same packs can later ship over the air (K-30 evaluation). First measure iPhone cold start (not measured yet) | 3.0-0 |
| A6 | **Display strings as keys.** Checklist phases are matched by their label ("Watch for", "After the case"); owed fields are words ("Patient age band") | M | Sections, depth and localisation need ids; a copy edit can break logic | Typed ids (`TodoSection`, `OwedField`) with labels in one map; keep string compatibility in the validator | 2.0 (inside packet 004) |
| A7 | **The model path is one feature, not a service.** `caseBuild` owns consent check, request, queue, validation and merge | M | Plan note, evidence, attending proposals and card drafting each need the same guards | `services/llm/`: a task registry `{ task, schemaVersion, promptVersion, validate, merge, evalSet, maxUsd }`; one client (`run(task, input)`) that enforces consent, de-identification recheck, queue, metering and the "no call without an eval record for this prompt version" rule. Server: a `task` parameter on the same function or one function per task; decide with the Supabase skill when built | 2.x (packet 012) |
| A8 | **Design system as one file.** `components/ui/index.tsx` 665 lines; screens can read `palettes` and `tones` directly | M | The token guard catches sizes and radii but not roles or the one-primary rule | `components/flow/` one component per file, roles only (04 §2.1); lint rule: no `palettes.` or `tones.` import outside `constants/` and `components/`; static check for one primary per route | 2.0 (packet 002) |
| A9 | **No test runs on iOS.** Filing, Face ID, keyboard, sheets, Dynamic Type and haptics are device-only and unverified (D-31, Y-02a, 322 lines in `TESTFLIGHT-REVIEW.md`) | H for release | The riskiest flow (ACGME) has never run against the real site from this build | Keep logic in Node-tested view-models; add a small Maestro suite on the owner's Mac for 6 flows (launch, capture → case, log, crisis, lock, filing on the mock page) (L-01, L-02); a consenting resident does D-31 once | 2.0 (packets 013, 014) |
| A10 | **No feature flags.** Only AI consent and "live" checks exist | M | V3 prototypes must ship dark (owner's rule for Pass 10) | `content/flags.ts`: a typed map with build-time defaults and a developer override in `/catalogue`; a test lists every flag and its default | 2.0 (packet 002) |
| A11 | **No usage signal at all.** | M | The north-star metric (03 §1) cannot be read; "beats Capnolog" cannot be shown | Local-only counters first (`gas:metrics:v1`: captures, logs, files, taps-to-log), visible to the resident on Weekly review and included in a feedback export they choose to send. Any network analytics is an owner decision (09, question 3) | 2.x |
| A12 | **Sign-in state is unclear in the product.** The account screen says sign-in is not available, while the case builder runs only when signed in (pack: `CASE-FLOW-TODAY.md`) | M | On a normal install suggestions may never run, so the D-57 experience is untested | Verify on a TestFlight build which is true; either enable email-code sign-in (C-06a, C-32) for testers or allow consented, anonymous, rate-limited builds (L-25 limits exist). Owner question 2 | 2.0 |
| A13 | **Four capture routes.** | L | Duplicated review and error handling (Z-02a, Z-02c) | One `/capture` route, `readCapture()` dispatcher, redirects | 2.0 (packet 003) |
| A14 | **Start-up and bundle budgets exist only on the web.** | M | Adding Reanimated, SQLite, widgets will move them | Record iPhone cold start once (X-13 Mac), then budgets: cold start, JS size no growth > 5% per release without a note, Today first content ≤ 1.1 s on the web proxy | 2.0 measurement, ongoing |
| A15 | **Two crisis and calculator implementations (v1 and 2.0).** | L | Double maintenance; D-12 fixes content, not chrome | Render v1 content through the new shell components; `appstore-parity.test.ts` keeps guarding values | 2.x (packet 009) |

## 3. Target architecture (what V3 stands on)

```text
app/ (routes, thin)            → screens compose view-models + flow components; no business logic
components/flow/               → the design system (04): one file per component, roles only, catalogue + guards
features/<area>/               → case/, capture/, log/, library/, or/ : view-models (pure) + screen parts
domain/ (today: content/*.ts logic) → case model, rules, questions, to-do engine, tool ranking : pure, Node-tested
data/                          → CaseRepository (A1), stores, migrations, later SQLite + sync
services/llm/                  → task registry, consent, queue, metering (A7)
content-packs/                 → JSON packs built from typed sources (A5)
supabase/                      → auth, usage, proxy; later sync tables with row-level security (C-03, C-04)
```

**The one-case identity chain** (from `ROADMAP.md` §1, made concrete):

```text
capture (input id, de-identified text hash)
   └─ GasCase.id ──── draft.caseId (G-XXXXX) ──── log entry (same caseId) ──── filing attempt key ──── read-back receipt
        rev, deviceId       stable, never reused        one per caseId              one per submit tap        marks filed
```
Rules: a repeated tap reuses its action id; a deliberate repeat creates a new one; a local write and an external
confirmation are separate events; a queued suggestion belongs to one reviewed input (all three are the ROADMAP's
durable decisions, adopted unchanged).

## 4. Area by area

| Area | Keep | Change | V3 replaces |
|---|---|---|---|
| **State** | `Store<T>` semantics (serialized writer, never overwrite unreadable data, error kinds) | Mutations through `CaseRepository`; view-models derive everything else | Storage engine under the repository (SQLite) |
| **Data model** | `GasCase`, `AcgmeCase`, history and undo | Envelope fields (A3); `CaseItem` additions (05 §4.2); typed ids (A6) | One `cases` table + `case_items` + `case_events`; the three keys become views |
| **Sync and accounts (Phase C)** | Supabase, Sign in with Apple when any third-party sign-in exists (D-08), D-04 de-identified copy by default | Order: C-09 encrypted local store → C-05/C-06a sign-in → C-08 deletion → C-10 sync (per record, last-writer-wins per field with history kept; conflicts on ACGME fields shown, never auto-resolved) → C-11 vault → C-12 de-identified copy | — |
| **Module boundaries** | Pure logic separate from React | Folder moves done one area at a time, each with its tests | — |
| **Design-system package** | Tokens, catalogue, guards | `components/flow/`, roles, flags, budgets | `components/ui` retired piece by piece |
| **LLM pipeline** | Server-owned prompt and schema, validation, rules-first merge, metering, golden sets | Task registry; schema v2 (05 §7.3); eval gate in code | — |
| **Offline** | Everything on-device works offline (tested: `offline-page.js`) | Capture and logging never wait on the network; suggestions queue | Sync queue |
| **Performance** | Web perf script, list paging | Device measurement; content packs; lazy library index | — |
| **Testing** | 1,067 unit tests, audits, mock ACGME e2e | Surface-budget audit; journeys as budgets; Maestro smoke; fresh held-out eval | — |
| **Release** | EAS, TestFlight every 1–2 weeks (D-46) | A release checklist that runs the audits and the eval report; evaluate EAS Update for JS-only fixes (K-30) under App Review rules | — |

## 5. Migration strategy: no big bang

**Principle:** every step ships, keeps the checks green, and leaves the old path working until the new one has passed
its journeys. Nothing is rewritten that is not being redesigned anyway.

| Order | Step | Kind | In |
|---|---|---|---|
| 1 | Flow components + roles + flags + surface budgets | additive | 2.0 |
| 2 | Case page on a view-model (strangle `CaseWorkspace.tsx`) | replace one screen | 2.0 |
| 3 | `logQuestions`, QuestionSheet, LogConfirmCard; remove per-field Save | replace one flow | 2.0 |
| 4 | One Capture route; old routes redirect | merge | 2.0 |
| 5 | Today, Log, Library pages adopt the components | reskin | 2.0 |
| 6 | Device verification (filing, Dynamic Type, Face ID) and Maestro smoke | verify | 2.0 |
| 7 | `CaseRepository`, envelope fields, consistency check | refactor under tests | 2.x |
| 8 | `services/llm/` registry; schema v2 with eval gate | refactor | 2.x |
| 9 | Encrypted local store, sign-in, deletion | Phase C | 2.x |
| 10 | Content packs; SQLite under the repository; sync | replace engine | 3.0-0 |
| 11 | Native surfaces (widget, Live Activity, Share extension, Siri) | additive, native | 3.0-1 |

**What to refactor during V2 so V3 is cheap:** steps 1–5 (they are the redesign), plus typed ids and the envelope
fields, which cost little now and a migration later. **What V3 replaces:** the storage engine, the content delivery,
and `components/ui`. **What never changes:** the rules, the validators, the de-identifier, the filing protocol, the
tests that guard them.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Storage migration loses a log | Backup-first, V2-readable export kept, restore test with 1,000 synthetic cases twice (ROADMAP §4) |
| Two models editing the same big file | Strangler order above makes each packet own distinct files; the baton rule stays |
| Native additions (SQLite, widgets, Reanimated) regress start-up | Measure cold start on a device before and after each; budgets in A14 |
| Schema v2 lowers accuracy | No deployment without a golden-set and fresh-set run for that prompt version (D-09) |
| Real ACGME site differs from the mock | D-31 with a consenting resident before any claim; `learnedSite.ts` already adapts paths (verify) |
