# Siri and Shortcuts for Gas (design memo, B-29a)

**Written:** 2026-12-03 (thirty-third run). **Asked for by:** the owner, in chat: "incorporate Siri into the
application … so people can seamlessly log cases or pull up information from the app using Siri on the iPhone."
**Rows:** B-29a to B-29j in `ops/LEDGER.md` (Phase B, next to B-29 voice control); K-02 is folded in.
**Status:** plan only. Nothing here is built. The Apple facts in §4 have not yet been checked against Apple's
documentation (row B-29b); they are written from memory and marked "to verify".

## 1. What the resident can say

| Phrase (examples) | Intent | What Gas does | Leaves Gas? |
|---|---|---|---|
| "Log a case in Gas" | `LogCaseIntent` (B-29d) | Siri asks fixed-choice questions: anesthesia type, ASA class, age category, procedure category, blocks and lines. Gas saves a **local draft** and reads it back ("Draft saved: spinal, ASA 2, adult, orthopedic. Open Gas to submit.") | No ACGME filing (D-13) |
| "Log the same as my last case in Gas", "Log the same block again" | `RepeatLastCaseIntent` (B-29e) | Copies the last case's ACGME fields into a new draft dated today; reads it back | No |
| "Open sugammadex in Gas", "Open the Whipple setup in Gas", "Open the interscalene block in Gas" | `OpenEntryIntent` (B-29f) | Finds the entry with the on-device search (`expo/services/search.ts`) and opens its route | No |
| "How many spinals have I logged in Gas?", "How far am I from my minimums?" | `CaseCountIntent` (B-29g) | Answers from the local case log and the ACGME targets in `ops/ACGME-RULES.md` | No |

The read-back is the safety step: Siri never files anything. A draft becomes an ACGME case only when the resident
opens Gas, reviews it and taps Submit (D-13), exactly as for a typed case.

## 2. What Siri must never carry

- **No patient identifiers (D-07).** Every intent parameter is a fixed choice (an enum) or a Gas entity (a catalog
  entry). There is no free-text parameter, so a resident cannot speak a name, MRN or date of birth into a Siri slot.
- **Free text stays in Gas.** Spoken plans and notes go through Gas's own on-device dictation and de-identifier
  (E-06a, F-11), not through Siri. Whether Siri may ever take free text (e.g., a procedure name) is owner item
  **GAS2-26**; until it is decided, it may not.
- **No computed doses.** "Open … in Gas" may speak the entry's one-line summary, never a dose without the tool's
  inputs and formula on screen (D-14).

Row B-29h adds a test that fails if any intent parameter is free text, and updates the threat model and the privacy
policy page.

## 3. How it is built (B-29c)

1. A local Expo module in Swift (Expo Modules API) holds the App Intents and an `AppShortcutsProvider`, so the
   phrases work as soon as the app is installed, without the user making a shortcut.
2. A config plugin adds the App Group entitlement and the module to the iOS project on EAS builds (D-26).
3. **Data path:** the intent writes a draft into the App Group container; the app imports drafts on launch and on
   foreground into its case store (`expo/features` case log; encrypted store once C-09 lands). Intents that only
   open a screen use the app's existing deep links (expo-router).
4. **Read path:** `CaseCountIntent` reads a small summary (counts per ACGME category) that the app writes to the App
   Group after each save, so the intent never parses the whole log.
5. **Order:** needs the development client (B-03c), which needs EAS (GAS2-15, owner side). Until then, everything
   that can be tested in TypeScript (answer → draft mapping, entity lookup, count summary) is built and unit-tested
   first.

## 4. Apple platform facts to verify (B-29b)

Each must be checked on developer.apple.com (or Apple's Siri privacy page) and recorded here with its URL before
B-29c starts:

- App Intents framework and App Shortcuts are available from iOS 16 (to verify).
- App Shortcut phrases must include the app's name; an app has a limit on the number of App Shortcuts (believed to
  be 10; to verify).
- Siri can ask for a missing parameter value and can confirm before running (to verify the API names).
- Which parts of a Siri request are processed on the device and which on Apple's servers, by iOS version and device
  (to verify; this decides GAS2-26).
- App Group containers can be shared between an app and its App Intents running out of process (to verify).

## 5. Measures (B-29i)

- Recognition and completion rate per intent on a real iPhone, from a golden set of ≥ 30 spoken phrases per intent
  (accents, OR noise, gloves on, phone in a pocket with AirPods).
- Time to log a routine case: typed in Gas (current) versus "Log the same as my last case" (target: under 15 s).

## 6. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| A resident speaks a patient identifier into Siri | PHI processed by Apple, outside Gas's de-identifier | Fixed-choice parameters only (§2); GAS2-26 |
| A draft is mistaken for a filed case | Missing ACGME entries | Read-back says "draft"; drafts show on Today until submitted |
| Siri misrecognises a choice | Wrong field in a draft | Read-back; the resident reviews before Submit |
| Native module work before EAS exists | Cannot test on a device | Build and test the TypeScript side first (§3.5) |
