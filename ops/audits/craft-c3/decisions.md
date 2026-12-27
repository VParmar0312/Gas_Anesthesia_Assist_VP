# Lead's decisions for C3 units (27 Dec 2026, written before any builder starts; they win over the scout briefs)

Briefs: `ops/audits/craft-c3/c3-<unit>.md`, corrected by `cross-check.md` there, read at b5299271.

## Order
- C3 starts when C2 is on `main`. The owner named C3 for this session, so K1 is not run here. K1 must close before Build A:
  the `build-a` tag is not set in this session unless K1 is closed. T-C3.P says so.
- R1 C3.R · R2 C3.1 alone · R3 C3.2 then C3.3 · R4 C3.4 · R5 C3.5 · R6 C3.6a, b, c, d in sequence, then C3.7.
- Before R2: the "before" pictures (Today, case page, drug page, Log, a sheet, a toast) and numbers (Today and case page
  first content, legacy bundle bytes) are taken on the base commit.
- `features/log` and `features/case` files are capped at 400 lines (`source-helper.test.ts:180, :188`). A unit that adds to
  WrapUp, quickLogState or CasePage first moves code out in a move-only step.

## C3.R
- S-877: probe the old code first (20 slowed starts); build the hold only if a label is cut. S-872 here, tone only, no word
  changed. safety-net-check stays out of the gate and is run once for this unit. S-860 (12), (13) to C13.4. S-870 (12) to C10.
  S-869 (8) to C5.2; the delete window does not change. `package.json` (item 7) is the lead's.

## C3.1
- `engine: null` draws the static branch; the root installs `legacy` or `reanimated`. An engine that throws while loading
  gives `engine: null`, with a test: Crisis must open.
- The readout calls `requireOptionalNativeModule("GasSystem")` from `expo` in its own file, imported by nothing in the crisis
  graph. It never imports `components/native` (native-pairs.test.ts:268-277).
- C3.1 owns every static branch (Appear, Rise, Toast), the four crisis mounts, the tapGuard dim, and the header groups of
  `components/ui/index.tsx`, which re-provide the motion scope as they do the palette, with a test on the drawn header.
- Launch = process start to the first frame after Today's first layout; layout is recorded beside it. The lock state is stored
  and medians are taken within one state only.
- `GAS_MOTION_ENGINE` leaves the runtime fingerprint before Build A: appended entry `2.0.0-n2`, `app.json` in the same commit
  (lead). Recorded entries are never edited.
- S-823 stays open: its fix is baked into a binary and rule 25 forbids the app code. The question goes to the owner before Build A.
- `react-native-keyboard-controller` is not installed (S3 no-go). Its name stays in the lint ban and the bundle check only.
- Unknown engine value: Metro stops with an error. Both checks go inside existing gate steps, so "13 of 13" stays true.
- app/appstore/crisis/index.tsx keeps its v1.0.0 Animated press: one named exception (D-12). Zoom is not built (S4).
- NATIVE_IMAGE_EFFECTS is deferred: the comment is corrected and a row opened.

## C3.2 to C3.5, C3.7
- The scouts' written defaults are taken. S-443: only Pressable and useLeaveGuard move; a new row holds the other seven.
- C3.4: Advance in Wrap up is the fold to one row, because Wrap up has no question swap. No haptic on a segment.
- C3.5: no zoom, no previews, no menu on private rows (the phone check of S4b comes first). Library rows: Save/Remove favorite.
- C3.7: opaque toast (GAS2-C0B-3 default a); `NATIVE_GLASS` stays false; Y-11e stays open for the owner.

## C3.6
- Mechanism A, a form sheet route (what S3 tested). Option B (experimental FormSheet) was never spiked and is not used.
- One sheet at a time. A sheet whose state cannot be lifted without a loss stays drawn, is named, and Y-11b stays open.
- Nothing typed is lost: Crisis from a sheet holds the draft in memory. No private text in a route parameter.
- Crisis stays filled on a native sheet until the owner answers. Half height never on the SE or at accessibility sizes.
- Expand/Shrink go on every platform by the table; `editor-audit.js` changes with them and is run by hand.
- The simulator list adds, on iOS 27.2: the locked return, the keyboard at half height, link landing in the tabs.
- The block image viewer stays as it is.

## Added 27 Dec 2026, during round 1
- C3.6: the judge's merged brief (`c3-6-judge.md`, lines 1 to 24) is taken as written and wins over the scout's brief. Line 10
  (Log case is pinned only when every suggested, missing or faulty row is whole in view) closes S-887.
- Nothing that leads to Crisis may depend on the motion engine: the SafetyNet fallback, the /appstore/crisis header, every Crisis
  chip and button, and "Crisis protocols" on the lock cover stand in a StaticScope (C3.1), and no later unit takes them out.
- Files that may use a content motion (swap, roll, advance) are an allowlist in `motion-kit.test.ts`; a unit adds its file with a reason.
- S-877 is built in C3.R: the fault was an invisible line, not a cut label.
