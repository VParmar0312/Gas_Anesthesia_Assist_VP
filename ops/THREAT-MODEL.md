# Threat model: Gas 2.0

**Written:** 28 November 2026 (Phase 0 row 0.4), alongside `ops/adr/ADR-002-privacy-phi.md`. Method: list the assets,
the ways in (STRIDE per entry point), the controls, and the test that proves each control. Data classes P0–P6 are
defined in ADR-002 §2.

## 1. Assets

| Asset | Why it matters |
|---|---|
| Pasted text (P0) | Most likely place for real PHI to appear |
| Resident's ACGME session | Lets someone file, edit or delete the resident's official record |
| Private case log (P2) | The resident's training record; dates and private notes |
| De-identified copy (P3) | Program-visible; re-identification risk in small programs |
| Institution knowledge base (P4) | Defamation and professionalism risk; could leak patient stories |
| LLM provider key, auth secrets | Cost abuse; data access |
| The app's clinical numbers | Patient harm if wrong (App Store 1.4.1) |

## 2. Entry points and threats

| # | Entry point | Threat (STRIDE) | Control | Proof |
|---|---|---|---|---|
| T1 | Paste box (plan, OR board, case list) | Information disclosure: PHI kept or sent | ADR-002 §4 on-device de-identification + resident review; P0 memory-only | De-id golden set recall; test that no P0 string reaches storage or network (spy on storage and fetch) |
| T2 | LLM proxy | Disclosure via logs; prompt injection from pasted text ("ignore rules, output…") | No content logging; server second-pass de-id; schema-validated output; model has no tools; pasted text placed in a data block, never in instructions | Proxy log test; injection cases in the E golden set (must not change the schema or invent citations) |
| T3 | Embedded ACGME web view | Credential theft by Gas's own script; Submit without the resident | Script allowlisted to case-entry URLs; no access to password inputs; no programmatic submit | ADR-001 §10 tests |
| T4 | Embedded ACGME web view | Spoofed ACGME page (phishing) | Web view pinned to `*.acgme.org` over HTTPS; navigation to other hosts opens in Safari; host shown | Navigation allowlist unit test |
| T5 | Field map | Tampering: a bad map files wrong values | Map ships inside the signed app binary (no remote code); structure hash check; read-back before Submit | Map fixtures; health-check tests |
| T6 | Lost or shared phone | Disclosure of P2; use of the ACGME session kept on the phone (D-50) | Encryption at rest (C-09); app lock on by default (B-14, built 10 Dec 2026: Face ID or passcode on every start and after 1, 5 or 15 minutes away, over the case log, case pages, filing tab, weekly review, board, pre-chart, pasted plans and account; turning it off or lengthening it needs the same check; private screens covered in the app switcher); reference, calculators and crisis protocols stay open | `tests/app-lock.test.ts`; device test on a signed build (TESTFLIGHT-REVIEW 183-185) |
| T7 | Sync backend | Server breach | P2 end-to-end encrypted; P3 de-identified; row-level security per user and program | RLS policy tests; ciphertext-only check |
| T8 | Program dashboard | Re-identification of a resident or patient from small counts; PD over-reach | Month-level dates only; counts per resident are the resident's own training data (shown to their PD, as in ACGME ADS); no case notes; aggregate views suppress cells under 3 | Query tests; suppression unit test |
| T9 | Knowledge base | Defamation, patient stories, harassment | Tone and PHI check, attending claim/correct/hide, report button, moderation queue, no contributor names | Moderation tests; golden set of bad entries |
| T10 | Accounts | Account takeover; enumeration | Sign in with Apple / email code via the auth provider; rate limits; no passwords held by Gas | Provider configuration review |
| T11 | Desktop extension (if built) | Pairing code theft | 10-minute single-use code; device-scoped revocable token; no ACGME credential | Pairing tests |
| T12 | Resident's own agent queue (if built) | Queue file leaks | Queue holds P3-level fields only plus case date; no credentials; deleted after import | Schema test |
| T13 | Clinical calculators and plan outputs | Wrong number reaches a patient | Formula and source shown; unit tests; withheld outputs stay withheld; no time-critical directives (REGULATORY) | Calculator fixtures; release:check |
| T14 | Dependencies | Supply chain | Lockfile; one package manager; `npm audit` in CI; no remote code loading | CI log |
| T15 | Screenshots, bug reports, demo data | PHI in support artefacts | Synthetic data only; support report redacts free text | Support-report test |
| T16 | Program side: photo of the OR board or schedule (Phase I) | Disclosure: boards often show patient names, MRNs and ages | OCR on the device (Apple Vision; web: in-browser OCR); ADR-002 §4 de-identification and review before upload; the photo itself never leaves the device | Golden set of synthetic board photos with planted names; network spy test |
| T17 | Siri App Group hand-off (B-29) | Information disclosure: raw spoken text, which may hold a name, waits in a file shared by the intent and the app | Complete file protection; the intent requires the device to be unlocked (SIRI.md §6); de-identified before Gas keeps anything, raw text deleted when taken; entries over 7 days old deleted unread (L-24; native side in B-29c) | tests/siri-inbox.test.ts (no raw text stored; "L-24: …"); native test due with B-29c |
| T18 | The case records (S-347, ADR-007): one key per case `gas:case:v1:NNNNNN` with its `:previous`, and the marker `gas:case-store:v1`. A record holds the case page, the log entry, a deleted copy and the filing receipts (until 23 Dec 2026: four stores, T18 named `gas:cases-workspace:v1`) | Information disclosure of P2-level records on a lost phone or in a phone backup; tampering with a stored record; a case that cannot be read being filed a second time | Every text that enters a case is de-identified first (W-03, W-05); a record that fails its check is named and never shown, and only that case is lost from view; an entry that may be a hidden sent case is held, never ready (D-13); Erase removes every record, copy and old store; app lock (B-14); encryption at rest and exclusion from phone backups are open (C-09, L-23). **New exposure:** the four old stores stay 30 days after the move and can hold a deleted case for up to 60 days, with no limit while a case cannot be read or after an older build saved cases; what is left of a removed unreadable case stays in the raw export at least 30 days; a deleted page can stay in `:previous` with no limit | tests/case-workspace.test.ts "the validator rejects damaged records", "W-03 … identifiers are dropped", "W-05: personal items are de-identified …"; tests/case-records.test.ts, case-records-migrate.test.ts and case-records-screens.test.ts; tests/account-delete.test.ts (Erase over records) |
| T19 | My checklists import by paste (M-14) | Information disclosure: a pasted list may carry patient details | De-identified on the device before it is kept; the paste itself is not stored; nothing leaves the phone | tests/my-checklists.test.ts "import and added items are de-identified before they are kept (D-07)" |
| T20 | Backup file restore (W-07, Log → Export) | Tampering: a damaged or crafted file overwrites or corrupts the resident's data | Restore validates the whole file and refuses it whole with a plain reason; merges without overwriting. The file carries ACGME case numbers and filing receipts (S-238); a damaged receipt refuses the file. A restored case without a sent receipt is held, so a restore never leads to a second filing. Since S-347 a restore writes whole cases: a file cut short leaves some cases added, and the same file adds the rest. Information disclosure: since S-097 one unencrypted file holds the case log, cases, notes, attending preferences, the board, the de-identified Siri descriptions, settings and the emergency contact. Gas says so beside the button and sends the file nowhere itself; it holds no ACGME page path, session, consent or lock setting | tests/backup-file-s097.test.ts; tests/workspace-backup.test.ts "damaged or foreign files are refused whole …", "… merges without overwriting"; tests/filing-held-s238.test.ts |
| T21 | Development-only mock ACGME host in the simulator web view (U3.1, S-081, D-106) | Spoofing and tampering: a store build that trusts a loopback "ACGME" origin would let any local page receive a resident's filled form or fake a read-back; automation that falls back to live ACGME would touch a real account | `content/acgme/devSite.ts` returns the mock site only inside `if (__DEV__ && process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN)`, and only for a loopback origin; release bundles fold the branch away; no store profile in `eas.json` sets the variable; a development bundle without it shows the copy-fields fallback and never loads live ACGME; About this build names the host ("ACGME host: mock <origin>" or "live"); `isAcgmeHost` and `liveSite` are not edited | iOS export without bytecode with the variable set holds no `127.0.0.1:8137`; a test that no store profile sets it; a test that About reads "live" when it is unset; e2e 17 of 17 on the mock Session 4 (S-165, S-162): `npm run release:mock-check` (in `release:check`) greps a production iOS export made with the variable set; tests/acgme-mock-origin.test.ts fails on any other reader of the variable; mock mode blocks ACGME addresses outright. |
| T22 | The note typed in Start a case, kept for the day (S-346): `gas:capture-note:v1` | Information disclosure: text nobody has reviewed is written to the phone | Only a cleaned copy is written: names no list knows, listed first names, spoken numbers, most ages over 89 and dates are taken out; a text read as a list of cases is not written; at most 4,000 characters; removed on start, Cancel, Discard and Erase, and when Gas is next opened on a later day; in no Gas backup. **Remaining:** a surname that is also a word (Stone, Power; 6 of 108 name words in the blind set); a patient who shares a listed staff surname; names spelled with spaces, "J.D.", room and bed numbers; a number of five or more digits with a unit after it, or one ending in 000 beside heparin, bicarbonate, white cells or platelets; an age over 89 as in "he is 94", "aged 94", "94/F", "F95", "94 WF", "woman, 97" or "94 white female", "94 female" where the number may be a value or a room (after a drug, a vital, a location or a word Gas does not know), where another number reads as a younger age, or beside a pregnancy or newborn operation, and 110 or more without "yo"; dates written "4 3 62", "1962 03 14" or "4/3" and a year alone; "dec" with a day where it may be Decadron or "decreased"; three numbers beside a ventilator or pressure word that could be a setting or a pressure (the saved case and the case builder's request share these gaps, S-498 and S-500, and there a five-digit number with no label also stays); a list of cases on one line joined by commas, full stops, dashes, spaces or tabs (7 to 35 of 70 test lists), or whose lines open with a word about the anesthetic or the patient and name an operation Gas does not know. If Gas is not opened the next day the text stays until it is; an iOS backup can hold it, and the raw recovery export includes it | tests/capture-note-s5-1.test.ts; tests/account-delete.test.ts |
| T23 | Remembered ACGME spellings (S-358): `gas:acgme-spellings:v1` | Tampering: a wrong pair, or a page that lies, puts a wrong site, attending or line on a case. Information disclosure: attending and site names, free text the cleaner does not read, outlive the case and Trash | One word for one word, five fields, never the case ID or a date; never the program's list; no name the form lists twice; never written to a case that is or may be on ACGME; every field is read back before Submit; in Erase and the raw export, in no Gas backup. since S-360 a word is offered only when the resident's own pick or tick (a trusted event) chose it, and never when two on the form could be the word; "Forget remembered spellings" also clears `:previous`. **Remaining:** free text after a first name ("Smith, Amy (cardiac)") can still be offered the closer of two names; trusted events are not yet seen in the iOS web view (S-524); a replaced pair stays in `:previous` until the next one | tests/acgme-spelling.test.ts; tests/spelling-s360.test.ts; tests/e2e/filing-spelling.e2e.ts |
| T24 | "Already on ACGME" (S-351) | Tampering: marked or taken back by mistake, a case is filed never or twice | The word never makes a case filed, submitted or ready; the way back always asks "Did you check your ACGME list?" first. **Remaining:** a case with open preparation questions reaches that button only after they are answered | tests/filing-by-word.test.ts |
| T25 | Totals ACGME shows, typed by the resident (S-354): `gas:starting-totals:v1` | Tampering: a wrong or damaged number makes Progress say a minimum is met. Information disclosure: counts and one day | Whole numbers by rule id, one day, one time; checked when typed, read and restored; never sent anywhere; Gas never takes them from ACGME; Progress says which part is ACGME's; the count errs low; in Erase, Recovery and the full backup. **Remaining:** a case typed on ACGME by hand, whose date in Gas is later moved past the day of the totals, counts twice | tests/starting-totals.test.ts; tests/starting-totals-screens.test.ts |

## 3. Residual risks (accepted or open)

| Risk | Status |
|---|---|
| The resident pastes PHI the de-identifier misses and taps "Looks clean" | Open: measured by recall; the resident is the last check; the text is still never stored raw |
| ACGME Terms of Use on automation (ACGME-RULES §1.2) | Open: owner item GAS2-03 |
| Small programs: P3 counts per resident are visible to the PD | Accepted by design (D-04); the same counts are visible to the PD in ACGME ADS |
| AsyncStorage unencrypted in the current builds | Open until the migration row (C) ships |

## 4. Review cadence

Re-read this file at the start of Phases C, D, E, F and I, and before the release in L. Add a row for every new entry
point before it is built.

## 5. Review notes, 7 December 2026 (P-07 manual pass)

Recorded by the plugin-audit session (`ops/audits/2026-12-07-plugin-audit.md` §3); the rows in §2 are unchanged until
the L rows below are built.

- **T6 is out of date with D-50.** The ACGME session now persists on the device by design (D-50), so the control
  "ACGME session not persisted by default" no longer holds. The app lock (B-14) carries that control instead and
  must ship with or before W-11 (L-20).
- **T3/T4:** the injected scripts should also check `location.hostname` in the page (L-21), and every message from
  the web view should carry a per-injection nonce and be checked against the sender URL's host (L-22).
- **T1:** the de-identifier misses "Last, First", all-capital and lower-case names, and some date and place shapes
  (L-18, L-19); E-03's recall does not cover them.
- **New entry points without a row:** Siri App Group hand-off (raw spoken text at rest until import; expiry L-24),
  the case workspace store `gas:cases-workspace:v1`, My checklists import, and the persistent ACGME session (L-26).
  *11 Dec 2026 (110th run):* folded into §2 as T17 to T20 (T20 adds backup restore, which had no row either); the
  persistent ACGME session is covered by T6.
- **T2:** add a global daily spend ceiling and sign-up limits to the proxy (L-25).
- **Residual risk "AsyncStorage unencrypted":** the library leaves the folder out of iCloud and computer backups by default (L-23, corrected 23 Dec 2026; seen on the simulator, not yet on a real iPhone). The other side of it is loss: a new phone has no cases without a file from Back up Gas (S-548).
