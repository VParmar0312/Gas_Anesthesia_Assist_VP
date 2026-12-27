# C3 cross-check of the eight scout briefs

Read at HEAD b5299271 (claude/craft-c2, tree clean, not in `main`). By reading and searching only: no test, build, export,
browser or simulator was run. "Not measured" means it needs a run. Paths are under `expo/` unless they start with `ops/`
or `scripts/`. I also walked the import graph of the four crisis routes with a small script of my own (324 files); it follows
literal imports only, so treat it as a guide and `tests/static-scope.test.ts` as the judge.

## 0. One screen

- Nothing in C3 should start until C2 is closed and merged. The gate folder `scratch/ultracode/c2/gate/r5b` records
  GREEN 13 of 13 for commit b5299271 (engine not set). `ops/BATON.md` still says a full gate is owed and S-166 is not fixed: stale.
- Four corrections change what a builder writes: the launch readout must not import `components/native` (1.1); the header
  groups are outside a page's StaticScope (1.2); `features/log` has a 400-line test and three of its files are at 399 or 400 (1.3);
  C3.1, C3.2 and C3.3 each claim the static branch of the same kit files (1.4).
- K1 (S-821 severity 4, S-841 severity 3) must close before Build A and has not run. No C3 brief can close it.
- T-C3.D and T-C3.P have no brief. C3.6 is the largest unit and must be built in parts, one after another.

## 1. Claims that are wrong, or that code contradicts

1. **C3.1 (line 72, 128): look GasSystem up with `components/native/optional.ts`, and `native-pairs.test.ts` "stays".**
   `tests/native-pairs.test.ts:268-277` lists every user of `components/native` in app, features, services, content, utils, constants and
   three component folders, and requires exactly `["components/shell/SystemBar.ios.tsx"]`. A readout in `services/` or
   `about.tsx` that imports it fails that test. `services/data.ts` is also in the crisis graph, so a readout reached from it would
   pull the native folder in. Fix: call `requireOptionalNativeModule("GasSystem")` from `expo` in the readout's own file, imported by
   nothing in the crisis graph; or a `components/shell` pair with a table row.
2. **C3.1 does not mention the bar; C3.2 risk 3 calls it "reasoned, not verified". The code confirms it.**
   `components/ui/index.tsx` sets `headerLeft` and `headerRight` through navigation options (about :395-411) and re-provides
   `PaletteContext` for Back (:406) with the comment "The bar is drawn outside a page's own palette (S-216)"; the right-hand group is
   wrapped the same way (:428-500) before it is handed to `BarRight` through a slot.
   A StaticScope in a crisis route therefore does not reach its bar buttons. Both groups must re-provide `MotionScopeContext`
   (`components/ui/StaticScope.tsx:22`) as they do the palette, with a test on the drawn header, before Button or BarBack animates.
3. **The 400-line cap.** C3.2 (line 116) says it could not find the test and names only CasePage. It is `tests/source-helper.test.ts:180`
   (features/case) and `:188` (features/log). Line counts now: `log/quickLogState.ts` 400, `log/WrapUp.tsx` 399, `log/wrapUpModel.ts` 399,
   `case/CasePage.tsx` 398, `log/QuickLogSheet.tsx` 383. C3.R (item 4), C3.4 and C3.6 all add to WrapUp or its neighbours and none
   mentions the cap. The first unit to add a line must move code out first. `features/LogFlow.tsx` (379) is outside both folders.
4. **Same work claimed three times.** Static branches for Appear and Rise, and curves on the kit's timings, are in C3.1 (S-850 points),
   C3.2 (2d) and C3.3 (risk 5). Give C3.1 the static branches, the four route mounts and the `tapGuard` static dim; C3.2 the press,
   Highlight, exits and the "every timing names a curve" guard; C3.3 only checks them.
5. **C3.5 and `native-registry.test.ts:72-78`.** The test says only `barItems` is on. C3.1 turns `gasSystem` on, C3.5 `previewLink`, C3.7 `glass`
   only if the owner takes GAS2-C0B-3 (b). Each is a table row on the same lines; neither C3.1 nor C3.5 says the other edits it.
6. **C3.R on S-860 (12), small:** `scripts/scroll-check.js` is indeed not in the repo; besides the listing in `ops/spikes/c0b/protocols/`,
   a runnable copy is at `ops/spikes/c0b/code/scroll-check.js`.
7. **C3.6 (questions 6): "question again at K1".** K1 has not run (BATON: "After C2: K1"), so today nobody asks it again. S-834 itself is
   placed in C3.6.
8. **Plan text the briefs already correct, confirmed by me:** Wrap up has no question swap (C3.4 g.1); no `Link.AppleZoom`, S4 was a
   no-go (C3.5 g.3); Discovery is reached by crisis routes, so a direct `Link` import there is not possible (C3.5 g.1);
   `perf-check.js` has no case page screen, only Today, Log and Plan (C3.3 g.1); a drawn swipe-check hard-codes Reduce Motion
   and is in no gate step (C3.5 g.5); S-877 is placed in C5.2 while T-C3.R claims every severity 3 (C3.R g.5).

**Load-bearing claims I checked and found right.** Installed versions: Reanimated 4.7.1, Worklets 0.13.3, gesture-handler 3.3.0,
expo-router 58.1.2, react-native-screens 4.31.0, expo-glass-effect 58.0.6, @expo/ui 58.2.1; `react-native-keyboard-controller` is not
installed. `metro.config.js` does not read `GAS_MOTION_ENGINE`; `eas.json` sets it to `legacy`, and the runtime fingerprint includes it
(`runtime-version.test.ts` drops only `EXPO_PUBLIC_` names). `updates-config.test.ts` refuses `expo-updates` in every app file. The
`legacy` export of the last gate holds 0 `ReanimatedModule`, `WorkletsModule` and `KeyboardController` marks. Four crisis routes, none
mounting StaticScope. 56 `<Pressable` tags, 49 with a pressed style. Glass falls back in dark, OR-dim, Reduce Transparency,
increased contrast and glove mode. `RNS_GAMMA_ENABLED` is in this Mac's Podfile; the FormSheet in `react-native-screens/experimental`
is marked experimental by its own header. react-native-screens turns the full-screen back swipe on by default on iOS 26.

**Spike conditions, against the briefs.** S1: go for the switch, `legacy` default, the phone decides; +925,000 bytes against `legacy`,
+1,206,752 against HEAD at C0b; default GAS2-C0B-2 (a). S3: form sheets go; never a plain push from a sheet, a bounce guard on every
opener, keyboard library out. Its checker also asks that C3.6 re-run, on iOS 27.2, the locked return and the keyboard at half height, and
measure link landing in the tabs: C3.6 should add these three to its simulator list. S4 no, S4b yes with rows unmounted while hidden or
locked. S5: glass in light only, default opaque. iOS 18: no runtime was installed at C0b; not checked now.

## 2. What crisis routes reach (decides direct import or context)

- **In the crisis graph** (engine, gesture-handler, `expo-updates`, `Link` and `react-native-screens/experimental` must come by context or
  injection, never by import): everything exported by `components/flow/index.ts` (SwipeRow, TodoItem, ChecklistSection, QuestionCard,
  SectionMotion), `Segmented`, `features/Discovery`, `CaseEditorSheet`, `AppLock`, `log/QuickLog`, `log/QuickLogSheet`, `log/Receipt`,
  `attending/AskAfterLog`, `CaseChecklist`, `utils/hapticRules`, `content/native.ts`, `services/data`.
- **Not in it** (direct import possible, subject to the ESLint rule C3.1 adds): `LogFlow`, `log/WrapUp`, `CaseSections`, `case/CasePage`, `CaseTools`,
  `FinishCase`, `CaseSuggestions`, `CaseList`, `InfoSheet`, `capture/CaptureSheet`, `SafetyNet`.
- So C3.6's option B cannot be imported in `CaseEditorSheet` or `AppLock` as they stand; option A (routes) avoids the question.

## 3. Files two units share, and the order that follows

| File | Order |
|---|---|
| `scripts/gate.sh` (budget line and 13 steps pinned, `type-rhythm.test.ts:241-244`; guard lines, `assert-guard.test.ts:99`) | C3.1, C3.4, C3.5. New checks go inside existing steps |
| `components/motion/*`, `constants/theme.ts` | C3.1, then C3.2 to C3.5 only add |
| `components/ui/{Appear,StaticScope,PressableScale}.tsx` | C3.1, C3.2, C3.3 |
| `components/ui/Toast.tsx` | C3.1, C3.2, C3.7 |
| `components/ui/index.tsx` (header groups) | C3.1 (scope), C3.2 (press) |
| `components/flow/{TodoItem,ChecklistSection,SectionMotion}.tsx` | C3.2, C3.3 |
| `components/flow/{QuestionCard,LogConfirmCard}.tsx` | C3.2, C3.4 |
| `components/flow/SwipeRow.tsx` | C3.2 (curve), C3.5 |
| `features/CaseSections.tsx` | C3.2, C3.3, C3.5, C3.6 |
| `features/case/CasePage.tsx` (398 lines) | C3.2, C3.3, C3.4, C3.6 |
| `features/log/WrapUp.tsx` (399 lines) | C3.R, C3.4, C3.6 |
| `features/LogFlow.tsx` | C3.4, C3.6 |
| `features/log/{QuickLogSheet.tsx,quickLogState.ts}` (383, 400 lines) | C3.2, C3.6 |
| `features/{CaseEditorSheet,CaseTools}.tsx`, `capture/CaptureSheet.tsx`, `welcome/FirstRunSheet.tsx` | C3.2, C3.6 |
| `features/Discovery.tsx`, `app/(tabs)/plan/index.tsx`, `utils/hapticRules.ts` with `haptics.test.ts` | C3.2, C3.5 (C3.6 for its events) |
| `features/attending/MessageAttending.tsx`, FilingReminder, `components/shell/NativeShellTabs.ios.tsx` | C3.R, C3.2 (C3.6 for MessageAttending) |
| `app/_layout.tsx` | C3.1 (engine provider), C3.6 (sheet routes; `app-lock.test.ts:564` pins one presentation and two screens) |
| `app/(tabs)/today/about.tsx` | C3.R, C3.1 |
| `app/catalogue.tsx` | every unit; the lead merges |
| `content/native.ts` with `native-registry.test.ts:72-78` | C3.1, C3.5, C3.7 |
| `native-pairs.test.ts:268-277` | C3.5, C3.7 (C3.1 only if 1.1 is not taken) |
| `static-scope.test.ts`, `reduced-motion.test.ts` | C3.1, C3.2, C3.3 |
| `colour-meaning.test.ts` counts | C3.R, C3.2, C3.5, C3.6 |
| `app.json`, `eas.json`, `package.json`, `runtime-version.test.ts`, the program's rule 6 | lead only |

Nothing after C3.1 can run beside another C3 unit except C3.4's `Segmented` part and C3.6's small rows, and both share test files.

## 4. Work no brief covers

1. **K1 before Build A.** S-821 (severity 4) and S-841 (severity 3) are placed there; the plan and BATON both hold Build A on it.
2. **T-C3.D**: every piece of §3 on `/catalogue` and named in `ops/design/FLOWLINE-2.md`; MOTION-HAPTICS and TOKENS. C3.2 returns
   MOTION-HAPTICS text only; it is the lead's work and needs time in the plan.
3. **T-C3.P** (plan "Checkpoint"): before and after pairs of Today, case page, drug page, Log, a sheet and a toast; one recording per named
   motion; the engine measurement steps; the pause list; the `build-a` tag; BATON's next step. The "before" pictures must be taken
   before C3.2 changes the press.
4. **`NATIVE_IMAGE_EFFECTS`** (`content/native.ts:17` says "C3 (replace, draw on"). No brief builds or defers it. Suggested: defer, change
   the comment, open a row.
5. **Motions with no user in C3**: Hold, Roll, Seal, Fill on bars, the receipt's bars (C4 to C7). C3.1 builds the kit; the plan's "one
   recording per named motion" then has to be made on `/catalogue`. Say so in the package.
6. **Both engines through the gate from C3.1 on.** `gate.sh` takes one engine per run; no brief budgets two runs per unit.
7. **The "before" number for the case page.** C3.3 adds the case page screen to `perf-check.js` (its item 9, last in its list), but the
   comparison needs a number from the base before C3.2 and C3.3 change the page. The screen should be added and run in R0.
8. **`safety-net-check`, `swipe-check`, `second-tap-check` are in no gate step.** C3.5 proposes swipe-check only.
9. **S3's leftovers on iOS 27.2** listed in section 1. (The other S3 rules, the `usePreventRemove` warning included, are in S-836, which C3.6 carries.)
10. **Rows with a dangling place**: S-877 (C5.2 or C3.R), S-869 (8) (C3.8 does not exist), S-831 (taken on its default, no C3 work).
11. **C2's END papercut list**, which T-C3.R asks for, does not exist (C3.R line 14); its new visible items displace fixes 9 and 10.
12. **Design variants for C3.6** (the plan's ◆) are asked for and nobody is named for them.

## 5. Decisions for the lead before C3.1

1. C2 closed: green gate at the last commit confirmed, records written, merged; BATON corrected. Then K1 before C3, or between C3.7 and
   the `build-a` tag. Suggested: before C3, because K1 and C3.6 both touch the capture sheet.
2. Take `GAS_MOTION_ENGINE` out of the runtime fingerprint before Build A: append `2.0.0-n2`, `app.json` in the same commit.
   Suggested: yes. Without it a later flip to `reanimated` in `eas.json` cannot reach Build A as an update.
3. S-823 needs `checkAutomatically` in the native config or a fetch in app code that the rules forbid. It is fixed into the binary, so put
   the question to the owner before Build A. No JavaScript change meanwhile.
4. The launch moment: process start to the first frame after Today's first layout, both recorded, lock state stored (S-844 1, 2).
5. `engine: null` draws static and the root installs the engine (rule 12), with the table rows in `static-scope.test.ts`; or today's default.
6. Header groups re-provide the motion scope (1.2) in C3.1.
7. The readout's route to GasSystem (1.1).
8. Defaults to record: GAS2-C0B-2 (a), C0B-3 (a) opaque toast, C0B-6 (a). C0B-4 has no default that changes the app: decide who asks it.
9. The v1 crisis list's own RN `Animated` press: a named exception (D-12).
10. Where the motion check and the engine check sit in the gate, and that both engines are gated one after the other, on one Mac.
11. C3.6: mechanism A by default, a probe of B on Starting totals only if wanted; build in parts a, b, c, d in sequence, one row.
12. S-443: only Pressable and useLeaveGuard move in C3.2; a new row for the other seven modules.
13. Who extracts code from WrapUp, quickLogState and CasePage, and that it is a move-only commit.
14. S-877 now or in C5.2; image effects deferred or built.

## 6. Corrected round plan

- **R0, lead.** Close and merge C2. K1 (suggested here). Session start checks and feedback issues. Decisions of section 5. "Before" pictures
  and numbers: Today and case page first content (new perf-check screen on the base), bundle bytes, tap counts. Correct the briefs.
- **R1, C3.R.** One builder. Run safety-net-check once for it.
- **R2, C3.1 alone.** Lead commits rule 6, the runtime entry and `app.json`. Gate on `legacy`, then on `reanimated`.
- **R3, C3.2, then C3.3.** Same files, so in sequence. C3.2 starts with the header-scope test.
- **R4, C3.4.** Move-only extraction from WrapUp and CasePage first.
- **R5, C3.5.** The S-115 failing test first; swipe-check in four runs (motion on and off, each engine).
- **R6, C3.6a, b, c, d in sequence, then C3.7.** Variants before 6a. C3.7 is small while glass stays off.
- **END.** T-C3.D, both-engine gate, simulator matrix, T-C3.P, K1 if it was not run in R0, then the `build-a` tag and BATON to K2.

## 7. Not established

Anything that needs a run: test totals, bytes with the engine on the real tree, launch times, whether the gate is green under
`reanimated`, how the new sheets behave on a simulator. Whether an iOS 18 runtime is installed. Whether Build A's binary will carry
`RNS_GAMMA_ENABLED`. Whether open GitHub feedback issues add work to C3.R (not looked up). I read the gate folder's summary, not its logs.
