# Siri and Shortcuts for Gas (design memo, B-29a; revised for D-39)

**Written:** 2026-12-03 (thirty-third run); **revised** 2026-12-03 (thirty-fourth run) after the owner answered
GAS2-26: Siri takes free-text case descriptions (D-39). **Rows:** B-29a to B-29m and E-06 in `ops/LEDGER.md`.
**Status (31 Dec 2026):** the review queue, the reader and its test set are built (B-29k to B-29m); no phrase is (B-29b to B-29j are open).
What ships in 2.0 is unit C11.3: shortcuts that only open Gas, with no free text. The Apple facts in §6 are from memory.

## 1. The workflow the owner asked for (D-39)

1. During or after a case the resident says: "Hey Siri, log in Gas." Siri asks "What did you do?" and the resident
   answers in their own words: "Combined spinal-epidural on a 30-year-old woman for a C-section, ASA 2."
2. Siri says "Saved for Gas." Nothing else happens yet: the text waits on the phone.
3. Next time the resident opens Gas, a card says **"3 cases from Siri"**. Each case is already filled in from what was
   said: anesthesia type (CSE), age category (adult), procedure category (obstetric: cesarean), ASA 2. Anything Gas could
   not find is highlighted.
4. The resident taps **Yes** on each card (Yes, Yes, Yes). Each Yes is that case's Submit in Gas (D-13): the case is
   saved to the log and, if the ACGME tab is signed in, filed with read-back through batch filing (D-26). Edit opens the
   two-tap entry pre-filled; Discard drops it. A card missing a required ACGME field asks for it before Yes works.

## 2. Other things the resident can say

| Phrase (examples) | Row | What Gas does |
|---|---|---|
| "Log the same as my last case in Gas", "Log the same block again" | B-29e | New draft from the last case, dated today; joins the review queue |
| "Open sugammadex in Gas", "Open the Whipple setup in Gas" | B-29f | Opens the entry (on-device search); may speak its one-line summary, never a computed dose (D-14) |
| "How many spinals have I logged in Gas?", "How far am I from my minimums?" | B-29g | Answers from the local log and the ACGME targets |

## 3. Privacy with free text (D-07, D-39)

The owner chose free text knowing that Siri, not Gas, turns the speech into text. Gas's part:

- **Gas never sends the Siri text anywhere.** The intent writes it to the App Group container with complete file
  protection; nothing leaves the phone through Gas.
- **Raw entries expire after 7 days (L-24).** Each time the intent writes, it first deletes entries whose `capturedAt`
  is more than 7 days old (or unreadable). Gas applies the same limit when it takes entries
  (`SPOKEN_ENTRY_MAX_DAYS` in `expo/content/acgme/siriInbox.ts`), so raw text never waits longer than that.
- **De-identify first, then parse, then delete.** On import Gas runs the de-identifier (`expo/utils/deidentify.ts`,
  E-02) before anything else, keeps only the de-identified text and the parsed fields, and deletes the raw text
  (B-29h, with a test).
- **Age becomes the ACGME age category** (D-07); sex is kept only if a field needs it.
- **Ask residents not to say identifiers.** The help screen (B-29j) and the first-use tip say: no names, MRNs, dates
  of birth or room numbers.
- **Apple's side is documented, not assumed.** Which parts of a Siri request Apple processes on its servers is checked
  in B-29b and written into `ops/THREAT-MODEL.md` and the privacy policy (B-29h).

Concern recorded once (studio rules §5): speech that contains an identifier reaches Apple before Gas can remove it.
The mitigations above limit what Gas keeps; they cannot stop what a resident says. The decision stands (D-39).

## 4. Parsing what was said (E-06, B-29k, B-29m)

- **On-device rules first** (E-06): synonyms for anesthesia type ("CSE", "combined spinal-epidural", "spinal-epi",
  "epidural", "labor epidural", "spinal", "general", "MAC", named blocks, "A-line", "central line"), ages in words or
  numbers, ASA ("ASA 3", "ASA three E"), emergency, and procedure words mapped to the ACGME categories in
  `expo/content/acgme/rules.v1.json`. Works offline.
- **Every field is marked found or missing**; nothing is guessed. Missing required fields are asked for on the card.
- **Measured:** a golden set of ≥ 50 synthetic spoken descriptions with expected fields; per-field accuracy reported
  (D-09) against the GAS2-07 thresholds (B-29m).
- **Later, optional:** once the proxy exists (Phase C) the de-identified text may go to Claude for harder cases (E-10),
  under the same golden set; the rules parser stays the offline default.

## 5. How it is built, and when (roadmap, `ops/PLAN.md` §5)

**Now (no Apple build needed), in this order:** E-06 parser → B-29k inbox (import, de-identify, parse, delete; a test
hook feeds sample text) → B-29l review queue (Yes / Edit / Discard, Yes = Submit in Gas) → B-29m golden set. These are
TypeScript, unit- and browser-tested, and also serve paste-to-plan and dictated pre-charting (E-06a, E-06b).

**After the development client (B-03c) and EAS (GAS2-15):** B-29b facts → B-29c native module (Swift App Intents in a
local Expo module with a config plugin; App Group shared with the app) → B-29d "Log in Gas" intent → B-29e to B-29g →
B-29h documents → B-29i device test (≥ 30 spoken phrases per intent; recognition and completion rates; time to log a
case before and after) → B-29j help and Siri tips. B-29b can be done any time.

## 6. Apple platform facts (B-29b)

**Confirmed 2026-12-03** from Apple's documentation data (developer.apple.com/tutorials/data/documentation/…json):

| Fact | Source |
|---|---|
| App Intents framework: iOS and iPadOS 16.0 and later; Siri, Spotlight, Shortcuts and widgets | https://developer.apple.com/documentation/appintents |
| `AppShortcutsProvider` (an app's preconfigured shortcuts): iOS 16.0 | https://developer.apple.com/documentation/appintents/appshortcutsprovider |
| `AppShortcut` (a preconfigured shortcut for one intent): iOS 16.0; Apple may extract anonymized App Shortcuts data such as localized phrases and intent titles | https://developer.apple.com/documentation/appintents/appshortcut |
| `IntentParameter` (an intent's input argument): iOS 16.0 | https://developer.apple.com/documentation/appintents/intentparameter |
| `openAppWhenRun` (whether running the intent opens the app): iOS 16.0 | https://developer.apple.com/documentation/appintents/appintent/openappwhenrun |

**Confirmed 2026-12-08** (83rd run), same method (documentation data JSON on developer.apple.com):

| Fact | Source |
|---|---|
| Each app can include up to 10 App Shortcuts | https://developer.apple.com/design/human-interface-guidelines/app-shortcuts |
| An App Shortcut phrase has to include the app name ("you can be creative with it"); phrases should be brief, with natural variants | https://developer.apple.com/design/human-interface-guidelines/app-shortcuts |
| An App Shortcut can include a single optional parameter; a phrase that seems to need two should be split or simplified | https://developer.apple.com/design/human-interface-guidelines/app-shortcuts |
| `IntentDialog`: the text the system displays or speaks when requesting a value, asking for disambiguation or confirming an action (how Siri asks for the missing case text) | https://developer.apple.com/documentation/appintents/intentdialog |
| App Groups: apps (and extensions) from one development team share a group container; `containerURL(forSecurityApplicationGroupIdentifier:)` returns the group's shared directory | https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.security.application-groups ; https://developer.apple.com/documentation/foundation/filemanager/containerurl(forsecurityapplicationgroupidentifier:) |

Effect on the design: Gas needs 4 App Shortcuts (log, repeat, open, ask; §1–§2), well under the limit of 10; every
example phrase in §2 already says "in Gas" and has at most one parameter (the entry or block name). The free-text case
description is not a phrase parameter: the intent asks for it with an `IntentDialog` after the shortcut starts.

**Locked phone (confirmed 2026-12-08):**

| Fact | Source |
|---|---|
| `authenticationPolicy` defaults to `alwaysAllowed`: the intent runs without authentication, including when the device is locked; `requiresLocalDeviceAuthentication` requires the person to unlock the device | https://developer.apple.com/documentation/appintents/appintent/authenticationpolicy ; https://developer.apple.com/documentation/appintents/intentauthenticationpolicy |
| `FileProtectionType.complete`: the file cannot be read from or written to while the device is locked or booting | https://developer.apple.com/documentation/foundation/fileprotectiontype/complete |
| `completeUnlessOpen`: can be created while locked, but once closed cannot be opened again until the device is unlocked | https://developer.apple.com/documentation/foundation/fileprotectiontype/completeunlessopen |

Effect on the design: with the default policy, "Log a case in Gas" said to a locked phone would fail to write the
complete-protection file of §3. The log, repeat and count intents (B-29d, B-29e, B-29g) therefore set
`authenticationPolicy = .requiresLocalDeviceAuthentication`: Siri asks the resident to unlock, the file keeps complete
protection, and case counts are never spoken from a locked phone. "Open … in Gas" (B-29f) opens the app, which
unlocks anyway. (`completeUnlessOpen` would allow a locked write, but leaves raw case text on a device someone else
may be holding; not chosen.)

**Still to verify:** which parts of a Siri request Apple processes on its servers (Apple's Siri privacy page is on
www.apple.com, refused in this environment). Apple's Siri privacy page is on www.apple.com, which this cloud environment's
proxy refuses; it needs that host in the research environment or a session on the owner's Mac.

## 7. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| A resident speaks a patient identifier | Apple processes it; Gas could store it | De-identify on import, keep no raw text, help text (§3) |
| Parser fills a field wrongly | Wrong ACGME entry | Found/missing marks; the resident reviews every card before Yes; golden set (B-29m) |
| A draft is mistaken for a logged case | Missing ACGME entries | "Saved for Gas" wording; the queue shows on Today until cleared |
| Native work before EAS exists | Cannot test on a phone | TypeScript core first (§5) |
