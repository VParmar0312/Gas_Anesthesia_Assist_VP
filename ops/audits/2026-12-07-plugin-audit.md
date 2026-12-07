# Plugin audit, first run (Phase P), 7 December 2026

**Session:** branch `claude/exciting-clarke-4wp4ea`, started from `main` at 4f015d9. Plan session: no app code changed.
**Prompt:** `ops/prompts/PLUGIN-AUDIT.md`.

## 1. P-01: the plugins are not in Gas sessions yet

Checked at session start with Claude Code's `ListPlugins` (result: no plugins enabled on the claude.ai account) and
`ListSkills` filtered for expo, react native, swift, supabase, deepeval, widgets, app intents and security (result:
none of them). The session's skill list holds the owner's own skills (Anki, infographic, docs) and the
social-media, product-management, marketing, engineering, design and data bundles, but none of:

| Expected (studio-hq `standards/CLAUDE-PLUGINS.md` §3) | Present |
|---|---|
| expo (expo-upgrade, eas-workflows, expo-dev-client, eas-update) | No |
| react-native-best-practices, react-navigation, upgrading-react-native, github-actions (Callstack) | No |
| app-intents, widgets, swiftui-pro, swift-concurrency-pro, uikit-expert | No |
| supabase (with Postgres best practices) | No |
| DeepEval | No |
| Security Guidance hooks | No (no hook ran on this session's edits) |
| typescript-lsp, context7 | No |

So P-01 stays **blocked** on HQ-11. Per the prompt, rows whose skill is missing were not run: **P-03, P-05, P-06,
P-08 and P-09 are untouched** (writing them from general knowledge would mark plugin rows done without the plugin,
and the skill-assisted run would then redo them). Two rows have halves that need no skill, and those were done:
the **P-04 measured baseline** and the **P-07 manual security pass**. Both rows stay in progress until the skill
half runs.

## 2. P-04: performance baseline (measured; Callstack skill half still to run)

All numbers from this container (Linux, Node 22.23.5), `main` at 4f015d9, with synthetic data only.

### 2a. Bundle

| Measure | Command | Value |
|---|---|---|
| Web JS | `npx expo export --platform web` then `find dist -name '*.js' -printf '%s %p\n'` | **one file, 6,221,581 bytes**; `gzip -9` 1,304,651 bytes; no route-level splitting |
| Web export time | `time npx expo export --platform web` | 26.3 s |
| Web assets | `du -sb dist/assets` | 6,344,727 bytes, 98 files, largest image 172,408 bytes (regional atlas JPEGs) |
| iOS Hermes bytecode | `npx expo export --platform ios --source-maps --output-dir <scratch>` | **6,859,436 bytes** (`entry-*.hbc`), 27.4 s |
| Modules in the iOS bundle | Source map, `sources` / `sourcesContent` | 3,076 modules, 9,478,738 source characters |

Heaviest parts of the iOS bundle by original source size (script in §5):

| Part | Source kB | Share |
|---|---|---|
| App code (all of `expo/`) | 3,398 | 35.8% |
| of which `content/caseSetups.ts` (455 setups) | **2,087** | 22.0% |
| react-native | 2,308 | 24.4% |
| **lucide-react-native** | **1,391** | **14.7%** |
| expo-router | 417 | 4.4% |
| react-native-gesture-handler | 264 | 2.8% |
| react-native-svg | 251 | 2.6% |
| `content/sources.ts`, `drugChecks.ts`, `tools.ts`, `regional.ts` | 91, 77, 73, 64 | 3.2% together |

The app uses **22 distinct lucide icons** (from 9 files, `import { … } from "lucide-react-native"`), but the barrel
import pulls in the whole library (3,274 icon files in `dist/esm/icons`). `caseSetups.ts` is imported by
`content/catalog.ts`, which the search, Plan, Today and paste-plan screens load, so all 455 setups are parsed at
start-up.

### 2b. Screens (web build, Chromium, 393×852, CPU throttled 4× through CDP)

Script: scratch `perf.js` (§5). The Log tab is seeded with N synthetic `CaseRecord`s in `gas:cases:v1`.

| Screen | Data | Time to first content | DOM nodes | JS heap | One filter change |
|---|---|---|---|---|---|
| Today (no throttle) | none | 378 ms | 284 | 23.2 MB | — |
| Today | none | 1,441 ms | 284 | 23.3 MB | — |
| Log | 0 cases | 1,349 ms | 226 | 19.2 MB | — |
| Log | 300 cases | 1,986 ms | 2,629 | 37.9 MB | 401 ms |
| Log | **1,000 cases** | **3,776 ms** | 8,229 | 55.6 MB | **2,341 ms** |
| Log | 3,000 cases | 9,718 ms | 24,229 | 220.0 MB | 20,280 ms |
| Plan | none (catalog only) | **3,666 ms** | **5,638** | 63.2 MB | — |

Why: no screen in the app uses `FlatList`, `SectionList` or `FlashList` (`grep` count 0). The Log history renders
every case as a `Card` with two buttons inside one `ScrollView` (`app/(tabs)/log/index.tsx:261`), and every
keystroke in its filter re-filters, re-sorts and re-renders all of them. The Plan tab's `Discovery` renders the whole
catalog (643 entries) the same way. A resident logs on the order of a thousand cases in residency, so the Log tab
degrades with normal use.

The pure work is small (Node, synthetic data, `npx tsx` bench in §5): `deriveRequirements` twice plus filter and
sort takes 0.52 ms at 100 cases, 1.77 ms at 1,000 and 5.29 ms at 3,000; `searchEntries` over the 643-entry catalog
takes 5.2–7.0 ms per query. The cost is rendering, not arithmetic.

Not measured here (needs a device): cold start on the dev build and time to interactive on a phone; those belong to
L-04 and should reuse these screens.

### 2c. Fixes, each now a B row with its before number

| Row | Fix | Expected gain | Before |
|---|---|---|---|
| B-37 | Import lucide icons one by one (or a babel rewrite), not from the barrel | About −1.3 MB source from the bundle; Hermes bytecode should fall from 6.86 MB toward 5.6 MB (to be measured) | lucide 1,391 kB source, 14.7%; `.hbc` 6,859,436 bytes |
| B-38 | Virtualize the Log history (`FlatList`, memoized rows, `useMemo` for the derived counts, debounced filter) | Render cost bound by the screen, not the case count | 1,000 cases: 3,776 ms, filter 2,341 ms; 3,000: 9,718 ms, 20,280 ms |
| B-39 | Virtualize the Plan/Discovery catalog list | DOM and first render bound by the screen | 3,666 ms, 5,638 DOM nodes |
| B-40 | Load `caseSetups` lazily (split the search index from the full setup bodies) | Start-up parse no longer includes 2.1 MB of setup text | 2,087 kB source in the start-up bundle |
| B-41 | Web: split routes (expo-router async routes) | Smaller first download on the web preview | one 6,221,581-byte file, 1,304,651 gzip |

`FlatList` needs no native module, so B-38 and B-39 need no new TestFlight build by themselves; FlashList would.

## 3. P-07: manual security pass (Security Guidance hooks did not run: plugin absent)

Read against `ops/THREAT-MODEL.md`. Nothing here is exploitable in the current build: Gas makes no network call with
user text, the ACGME web view screen is not built (no `react-native-webview` in `package.json`; the scripts in
`content/acgme/` run only against the mock pages in the e2e suite), and there is no backend. The findings are about
what must be true before those pieces ship. **No critical finding.**

| Row | Severity | Finding | Evidence |
|---|---|---|---|
| L-18 | **High** | The de-identifier misses common name shapes: "Smith, John 45M" flags only "John" (the surname stays); "JOHN SMITH 45M" and "pt john smith, 45 yo" flag nothing. Boards and EHR lists use "Last, First" and capitals. E-03 reports 252/252 because its golden set has no such lines (a held-out gap, as in E-06) | Synthetic probes through `findIdentifiers` (`utils/deidentify.ts`), scratch `deid-probe.ts` |
| L-19 | Medium | Date and place gaps: "DOS 3/4" (month and day, no year) and "seen 12/2026" pass; a city or hospital name ("Springfield General Hospital") passes; initials ("J.S. 45M") and a licence plate pass. Safe Harbor removes every date element but the year and geographic units smaller than a state | Same probes |
| L-20 | **High** | D-50 keeps the ACGME session persistent in the web view's store, but THREAT-MODEL T6 still says "ACGME session not persisted by default", and the app lock (B-14) is not built. With D-50 a lost, unlocked phone can file, edit or delete the resident's ACGME record. B-14 (Face ID lock, on by default) must ship with or before W-11, and opening the ACGME tab or tapping Submit should ask for Face ID when the lock has timed out | `ops/DECISIONS.md` D-50; `ops/THREAT-MODEL.md` T6; `grep -ri local-authentication` finds nothing in `expo/` |
| L-21 | Medium | The injected scripts' in-page guard checks `location.pathname` and the absence of a password field, but not `location.hostname`; the host is checked only in `canInjectFill` before injection, so a navigation between the check and the injection (redirect, slow load) runs the fill on whatever page loaded. Add the host check inside the script and re-check the URL in the WebView's `onLoadEnd` | `content/acgme/fillScript.ts:152-155`, `submitGate.ts` SUBMIT guard |
| L-22 | Medium | Messages from the page are not authenticated: any script on the ACGME page (including third-party scripts ACGME loads) can call `window.ReactNativeWebView.postMessage` with a well-formed `submitClicked` or list-read message. Filing status is safe only because `filed` needs a list read, which travels the same channel. Add a per-injection nonce to every message and check `nativeEvent.url`'s host in `onMessage` | `fillScript.ts:100-102`, `parseSubmitMessage` in `submitGate.ts` |
| L-23 | Medium | The private log (P2: private notes, dates) sits in AsyncStorage unencrypted (THREAT-MODEL §3, C-09) and, by default, in the phone's iCloud and computer backups. Until C-09 ships, exclude the storage directory from backup or document it in the privacy policy (C-19) | `services/data.ts` (16 stores on AsyncStorage) |
| L-24 | Low | Siri hand-off: raw spoken text waits in the App Group file until Gas next opens, with no time limit (SIRI.md §2 sets complete file protection, which is right). Add an expiry (for example 7 days) so raw text never waits indefinitely, and a test | `ops/design/SIRI.md` lines 31-34; `services/siriBridge.ts` |
| L-25 | Medium | Proxy cost abuse: anyone can make an email-code account and call the proxy with the public anon key. C-22 meters per user, but nothing caps sign-ups or total daily spend across users. Add a global daily ceiling and a per-account rate limit at sign-up in C-14 | `ops/guides/CLAUDE-INTEGRATION.md` Part 3 (C-14) and Part 4 |
| L-26 | Low | THREAT-MODEL has no entries for the Siri App Group (raw spoken text at rest), the case-workspace store (`gas:cases-workspace:v1`), My checklists import, or the persistent ACGME session (D-50); §4 asks for a row before each entry point is built | `ops/THREAT-MODEL.md` §2 |

Checked and fine: the submit script is built only from a confirmation that matches the case, fingerprint and card
summary (`buildSubmitScript`); values from the page enter the script through `JSON.stringify`, so a page value cannot
break out of the string; no script reads a password field; `filed` is set only by a list read (`filingStatus.ts`);
the Claude key lives only in Supabase secrets (CLAUDE-INTEGRATION Part 2); `apps.acgme.org` is on no cloud network
list.

## 4. Rows not run, and what they need

| Row | Needs | Note |
|---|---|---|
| P-03 Expo | expo plugin | B-06a still has 25 audit findings (20 moderate, 5 high) on SDK 54 |
| P-04 (skill half) | react-native-best-practices | Compare the Callstack checklist with §2; add rows for anything it measures that this baseline lacks |
| P-05 Siri | app-intents, swift-concurrency-pro, swiftui-pro | L-24 is an input |
| P-06 Widgets | widgets | K-01, K-03 unranked |
| P-07 (hook half) | Security Guidance | Let the hooks run on the next session's edits |
| P-08 Supabase | supabase | ADR-003 §4 unreviewed |
| P-09 LLM eval | DeepEval | `npm run eval:plans` unchanged |

## 5. How to repeat the measurements

Scratch scripts, not committed (they were run from the session scratchpad):

- iOS module sizes: export with `--source-maps`, load the `.hbc.map`, sum `len(sourcesContent[i])` by package
  (`node_modules/<pkg>`) or by app folder.
- Screens: serve `expo/dist` with an SPA fallback (as `scripts/render-check.js` does), set
  `Emulation.setCPUThrottlingRate {rate: 4}` through a CDP session, seed `localStorage['gas:cases:v1']` with
  `{"version":1,"data":[…]}` of N synthetic cases (techniques from `general`, `spinal`, `epidural`, `sedation`; the
  validator rejects others), time `goto` until the first case text is visible, then time one `fill` of the
  "Filter by month, procedure or technique" field.
- Logic: `npx tsx` importing `deriveRequirements` (`content/cases.ts`) and `searchEntries` (`services/search.ts`),
  20 repetitions after one warm-up.

L-04 should turn the screen script into `scripts/perf-check.js` so later rows measure after numbers the same way
(row B-42).
