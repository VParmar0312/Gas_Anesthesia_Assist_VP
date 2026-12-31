# Security and privacy checklist for the 2.0 release (row L-07)

Items of `ops/standards/PRIVACY-SECURITY.md` section 7. Read against the code on 23 December 2026 at commit cc94f33c; what changed since is named. **pass** =
met; **open** = a session can do the rest; **owner** = only the owner can. gas-prod, Anthropic's console and apps.acgme.org were never touched. The
evidence with file and line for each claim: `git show cabeb7f6:ops/release/SECURITY-PRIVACY-CHECKLIST.md`.

## The items

| # | Item | Status | Evidence | What is left, and who |
|---|---|---|---|---|
| 1 | No path for patient details (inputs, storage, logs, prompts) | **pass**, with a named risk | No screen has a field for an identifier (D-07). The server's two tables have no free-text column. Only cleaned text, staff names in it and Gas's setup titles are sent; the server refuses text in which it still finds an identifier (422). Nothing is logged; no analytics. Golden set 252 of 252 | The risk is what the cleaner misses (threat rows T1, T22): S-460, part of a name stays in some lower or mixed case lines (28% of one invented set of 3,200). Session K1 works on it. D-155: a doubtful word is hidden in all that leaves the phone |
| 2 | The privacy note matches the code | **owner** | The 2.0 policy is written with a claim-to-code map (`ops/drafts/`). The live page is v1.0.0 and says "never leaves your device" | Publish it at release (C-19); privacy label (L-13). The policy and the app's text change with D-152 (S-962). The AI card's words (S-549) |
| 3 | Deletion and withdrawal, end to end | **owner** | Delete account: tests on the server (6) and in the app (12); deployed on gas-dev. "Stop sending": `ai-consent.test.ts` | Phone pack step 12 and item 392 on gas-dev; then once on gas-prod (C-08) |
| 4a | No secret in the repository | **pass** | Patterns over 1,309 text files and the history since 257700f: 0. The `sb_publishable_` keys in `expo/eas.json` are public by design | A session repeats the scan at the release commit |
| 4b | No secret in the app | **open** | The export of 16 December held 0 keys; many commits since | A session: scan the export at the release commit, then the production `.ipa` |
| 5a | Packages audited | **pass** | 9 moderate, 7 in production, 0 high or critical, 21 December 2026; the rest sits in build tools or in drawing the app's own pictures | `npm audit` at the release commit |
| 5b | No unused permission | **open** | Local-network and push keys are trimmed from store builds (`release-trim.test.ts`) | A session reads Info.plist, entitlements and `PrivacyInfo.xcprivacy` in the EAS `.ipa`. Owner: phone pack step 9 |
| 6a | AI features measured | **open until C5.8** | The scores are of the older, smaller model on an older prompt: golden 51 of 52, held-out 24 of 24, injected markers 0 of 8 (Haiku 5.5, 9 and 11 December) | D-160 moves the case page to Claude Opus. Nothing ships before the golden, held-out and injection sets have run on the shipped model, prompt and server copy, on the owner's yes to the cost (P-09d, E-31) |
| 6b | Retention recorded | **owner** | D-67: zero retention confirmed by phone, 14 December 2026. Gas's server keeps no text | The letter, filed with D-67 (C-24) |

## What else is left

| Step | Who | Row |
|---|---|---|
| gas-prod: `ops/guides/GAS-PROD-SETUP.md`, then Supabase's advisors on it: exposed schemas, how long a sign-in lasts | Owner's yes, then a session | L-27, C-20 |
| Limits for sign-ups and email codes; "write audit logs to the database" off | Owner | L-25b, S-550 |
| The running copy of case-build on gas-dev has older cleaning rules than the app; the phone's check runs first | A session, on the owner's yes | GAS2-S6-5 |
| The live check of the monthly limit: one build gives one `ai_usage` row per model call (one to three); with $15 used the next answers 429 | Owner's sign-in and a session | C-22c |
| D-21's warning at $10 reaches nobody: the server only returns `level: "warn"` and no screen reads it | A session | C-22 |
| Privacy and security pass over the changes since 257700f, and `ops/THREAT-MODEL.md` read again | A session | L-07 |
| The security plugin has never run on this code | Owner adds it | P-01 |
| Fresh sign-in before deleting an account: later | 2.x | C-08d |
| The functions send no CORS headers, on purpose: only the app calls them, not a web page | - | review C-20, F7 |
| Filing on the live ACGME site has never run | A consenting resident | row D-31 |

## Permissions

| Key | Used by |
|---|---|
| Face ID text | App lock |
| Notifications: iOS asks when a reminder is turned on | Two local reminders, off until turned on |
| Export compliance: `ITSAppUsesNonExemptEncryption` false | An answer, not a permission |
| Clipboard and files: only on a tap (Paste, the system's picker); a picked copy is deleted after reading | Start a case; calendar, case list and backup files |
| Android location, camera, microphone: blocked. Local network and push: removed from store builds | Nothing |

## What is stored, and what a backup holds

29 stores (`expo/services/data.ts`; `store-health.test.ts` fails when one is missing).

- **Erase** (inside Delete account) clears all 29, the half-typed note, previous copies, calendar links and reminders. It does not clear the ACGME sign-in of
  the web view. A resident who never signed in has no single erase: deleting the app is the way, and iOS may keep Keychain items (the
  sign-in, calendar links); nothing clears them at the next start.
- **Back up Gas** holds 17. Not in it: deleted cases, AI consent, app lock, reminder settings, ACGME site, ACGME spellings, preparation session, crisis
  progress, pediatric preparation, recent searches, open sections, calendar schedule; nor the half-typed note, the sign-in and the calendar links. The app names
  only the spellings, and any store it could not read.
- **The phone's own backup** (iCloud, computer) leaves Gas's folder out today: the storage library marks it so. After Erase the folder is made again
  without the mark until Gas next starts. **D-152 (31 December 2026) turns this round:** the resident's cases go into iPhone backups; keys and the ACGME
  sign-in stay out. Row S-962 builds it, with the policy, the app's text and the threat rows; phone pack item 447 checks it.

## What leaves the phone

| What | To | When |
|---|---|---|
| Email address, then the code; an account id; the session's token | Supabase | Sign-in, and while signed in |
| Cleaned plan text, staff names in it, Gas's setup titles. A request that could not go waits in the case, at most 5 tries or 7 days | `case-build`, then Anthropic | Only when signed in and suggestions are allowed |
| A delete request | `delete-account` | Delete account |
| The form's values | ACGME's site, in the web view | The resident files |
| The calendar link | The calendar's host, directly | On connect, on Refresh, and at most every 6 hours |
| Build, place and screen name | GitHub's feedback form, in the browser | A tap |
| Nothing of the resident's | Source pages; a link that ACGME's page opens | A tap |
| Exports, backups, prints, copied text | Where the resident sends them; the temporary file is deleted afterwards | A tap |
| A tester build's update check | Expo | Each cold start, tester builds only (`ops/guides/TESTFLIGHT-LOOP.md`) |
