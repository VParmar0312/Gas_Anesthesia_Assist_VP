# RECAP.md: Gas Wrapped (K-29)

Status: design memo for the owner's pause after session 2. U7.5 builds only if this memo is approved (program §2,
"Asked at the pause"). Written 17 Dec 2026; read-only survey of the code at commit 1584f3b.

## 1. What it is

A recap of the resident's own logged work, shown as a card in Gas, for this week and for this month. The card can be
shared as an image, and the image carries counts only. The point is to reward logging (owner, 9 Dec 2026, `ops/PLAN.md`
item 15; F19 in `ops/v3/fable/06-FEATURES.md`). It is not a leaderboard and has no feed (06-FEATURES "not doing").

## 2. Privacy

| Rule | In-app card | Shared image |
|---|---|---|
| Date, week or month label ("8 to 14 Dec", "December") | Shown | Never. The title says only "My week" or "My month" |
| Site, attending, case label, procedure text, case ID | Never | Never |
| Category with 1 or 2 cases in the period | Shown by name | Folded into "Other" |
| App-use counters (opens, streak of days opened, time in app) | Allowed, on the phone only (D-60 FR3) | Never |
| Firsts and milestones ("first infant under 3 months", "100th case") | Shown (U6.5 line) | Never: a first names a rare category |

- **Exact preview (required).** Tapping Share opens a preview of the exact image first: the same component, the same
  data object and the same size that will be rasterized. The share sheet opens only from the preview's "Share image"
  button. Nothing is rendered off-screen that the resident has not seen.
- **Fold rule.** This applies per category to the image only. Categories overlap (for example, one cesarean under a
  spinal counts in both), so "Other" is a count of credits, not of cases, and it is labelled "Other categories". If
  every category folds, the image shows the total only.
- **D-07.** No identifiers exist in the source data (no patient-identifier field). The image adds none, carries no
  free text and has no EXIF data (a PNG drawn from SVG). The temporary file is deleted after the share sheet closes.
- **Lock (B-14b).** The preview is a new route, `recap`. It joins `PRIVATE` in `expo/content/appLock.ts:55`, so the
  lock cover hides it, the same as `weekly-review`.
- **Nothing leaves the phone** except through the share sheet, after the resident taps. No server call and no model
  call.

## 3. What counts

- **Logged** means cases whose case date falls in the period and that pass `countsTowardProgress`
  (`expo/content/cases.ts:132`, D-88): the case has everything the ACGME form requires, or it is a migrated legacy
  copy. A saved case that still needs a site or an attending is not in the recap. The in-app card names such cases
  with the existing `notCountedLine` and does not count them.
- **Filed** means cases whose filing state is `filed` or `changed` with `filedAt` in the period. This reuses
  `filedBetween` (`expo/content/weeklyReview.ts:87`), so a case counts as filed only after read-back (D-13, D-25). A
  submitted case that the list read has not yet found is "logged", not "filed". The image labels the two numbers
  separately and never adds them together.
- **Changed since filing** (ADR-001) appears on the in-app card only, with the existing "edit it on ACGME" line. It is
  never a reason to file again.
- **Sample cases never count.** Today the welcome demo has no flag on the case (`expo/content/welcomeDemo.ts:21`
  checks only the note text). U3.7 adds the sample flag and excludes it from Progress, To finish, Ready to file, Submit
  all, export, backup and recap. U7.5 depends on U3.7 and reads that flag.
- **Categories** are the 15 rows of `requirements` (`expo/content/cases.ts:46`), counted by the same path as
  `deriveRequirements`, so the recap can never disagree with Progress. Per-category shares of the minimum ("12 of 40")
  appear on the in-app card only.
- **Weeks** run Monday to Sunday (`mondayOf`, weeklyReview.ts:105). Months are calendar months, in the phone's local
  day.

## 4. Formats

- **Two image sizes:** 1080 × 1920 px (portrait, for stories) and 1080 × 1080 px (square). The resident picks one in
  the preview, and the default is portrait. These are common sharing sizes chosen for convenience; no platform
  specification was read for this memo.
- **Dark and light** follow the resident's theme, using the light and dark palettes of 04-DESIGN-SYSTEM.md §2.2. The
  preview has a "Light / Dark" switch.
- **Numerals** follow 04-DESIGN-SYSTEM.md §2 (lines 114 to 121):
  - The total cases logged use `numeralHero` (largeTitle 34/41, weight 700, tabular), scaled to the image.
  - Category counts and the filed count use `numeral` (weight 600, `tabular-nums`). A word beside a number is `unit`
    (weight 400, `muted`), joined to the number with U+00A0.
- **Colour.** Surface and text tokens only. No purple (Suggested only) and no red (crisis and destructive only), as
  D-60 FR4 requires. One small "Gas" wordmark, and no other branding or vendor names (D-51).
- **Layout (portrait):** "My week" (or "My month"), the total with "cases logged", the filed count with "filed to
  ACGME", up to six categories (largest first, at 3 or more each), "Other categories", and the wordmark.

## 5. Where it lives

- **In-app card:** at the top of the weekly review (`expo/app/weekly-review.tsx`, opened from Today). It has a
  "Week / Month" switch and a "Share" button, which opens the preview route `recap`.
- **Budgets:** `/weekly-review` has no surface budget (`scripts/surface-budget.js:24-41`), and nothing is added to
  Today or Log, whose budgets are `[7, 40]`. No budget is raised (D-61).
- **No push or prompt.** The milestone toast (U6.5) is a separate row. The recap is opened, not announced.

## 6. What it needs

- **No new dependency and no `app.json` change.** `react-native-view-shot` is not in `expo/package.json`, and adding
  it would be a native module that waits for the owner (D-97, D-60 FR6). Gas already has these:
  - `react-native-svg` 15.16.0. Its `Svg` element has a native `toDataURL` (`expo/node_modules/react-native-svg/src/
    elements/Svg.tsx:84`, `apple/RNSVGSvgViewModule.mm`). The card is drawn as one `Svg`, and the preview and the
    capture use the same element.
  - `expo-file-system`, which writes the PNG to the cache directory and deletes it afterwards.
  - React Native `Share`, which Gas already uses (`expo/services/export.ts:15`, `features/Feedback.tsx:48`). On iOS,
    `Share.share({ url })` accepts a file URL or a `data:` URL (`RCTActionSheetManager.mm:246-270`).
- **Web (the automated gate's target).** `react-native-svg` web has no `toDataURL`. The web build serializes the SVG,
  draws it on a canvas and downloads a PNG, the same pattern as `exportText`. If that fails, it offers the counts as
  text.
- **Not verified.** Nobody has run `toDataURL` on SDK 58 / RN 0.88.2 (new architecture) in this repository, and it is
  not known whether the iOS share sheet shows "Save Image" for the file URL. The first step of U7.5 is a simulator
  spike. If it fails, U7.5 ships the card and a text share of the same image fields, and `react-native-view-shot` is
  asked at the next owner gate.

## 7. Tests that prove it

All tests run on synthetic fixtures only, in `expo/tests/recap.test.ts` unless noted:

1. A synthetic week with one infant under 3 months and three spinals produces an image model that does not contain
   "Infants under 3 months", and "Other categories" is 1. This is the program's U7.5 close test.
2. A case that still needs a site or an attending is excluded, and finishing it brings it in (mirrors
   `progress-fileable.test.ts`).
3. A sample-flagged case never counts in the week or the month (after U3.7).
4. Filed counts only `filed`/`changed` with `filedAt` in the period. A `submitted` case is logged, not filed.
5. Whitelist: the image model has only `{ period: "week" | "month", total, filed, categories[], other }`. Its
   serialized form matches no date pattern (`\d{4}-\d{2}`, month names, weekday names) and none of the fixture's site,
   attending or case-label strings.
6. App-use counters appear in the card model and never in the image model.
7. The preview and the share call receive the same object: the share function takes only the preview's ref (a source
   test greps `app/recap.tsx`).
8. `recap` is a private route (an added case in `app-lock.test.ts`, which is a new assertion, not a changed one).
9. The recap components use no purple or red tokens (a source grep, like the existing colour tests).
10. A web export renders `/weekly-review` with the card, and the flow audit still passes.

Owner's phone list (never marked done by an agent): the shared image opens correctly in Messages and Photos, "Save
Image" appears, and dark and light look right on a real screen.

## 8. Decision at the pause: build U7.5 or not

- **(a) Build U7.5 as written here.** The card, the preview and the image, with no new module, after the SVG spike.
  This is recommended: it is the owner's own request, it adds no dependency, and the fold rule and the preview cover
  the sharing risk.
- **(b) Card only, no sharing.** The in-app recap only. This has the least risk and leaves the "shareable" half of
  K-29 open.
- **(c) Not in 2.0.** K-29 moves to 2.x, and its D-59 2.0 tag is corrected.

**Default if nothing is decided:** the program says U7.5 builds only if this memo is approved, so silence means it is
not built. K-29 stays open, tagged 2.0, and the question is asked again at the next owner gate. If the owner answers
"(a)" but the spike fails, choice (a) falls back to (a) with a text share and the view-shot question, as described in
§6.
