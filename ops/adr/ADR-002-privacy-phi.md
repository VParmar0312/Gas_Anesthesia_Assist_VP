# ADR-002: Privacy, PHI and de-identification

**Status:** proposed (28 November 2026, Phase 0 row 0.4); binding when the owner accepts it (GAS2-05).
**Rules it implements:** `ops/standards/PRIVACY-SECURITY.md` §1, §5; owner decision D-04 (program side on a
de-identified copy that syncs by default). Threat model: `ops/THREAT-MODEL.md`.

## 1. Principle

Gas stores no PHI anywhere: not on the device after the de-identification step, not on any server, not in logs,
analytics, crash reports or prompts. The case log is designed so a patient identifier has no field to go in. The only
place identifiers can appear is text the resident pastes (a plan, an OR board, a case list), and that text is
de-identified on the device before it is kept or sent anywhere.

## 2. Data classes

| Class | Examples | Where it may live |
|---|---|---|
| P0 raw pasted text | The plan texted to the attending; the OR board; a PDF case list | **Memory only**, on the device, while the review screen is open. Never written to disk, never logged, never sent |
| P1 de-identified text | The same text after §4, reviewed and accepted by the resident; also the cleaned Start a case note of the same day, not yet reviewed (S-346, device only) | Device; sent to the LLM proxy only for paste-to-plan, with consent |
| P2 private case log | Case date, structured case fields, private note, attending name, site | Device (encrypted at rest, §6); synced only end-to-end encrypted (server cannot read) |
| P3 de-identified case copy | Year-month, age band, ASA, techniques, ACGME categories, rotation label, filed status, random case ID, program ID | Device and backend (D-04: syncs by default, resident can turn it off and purge) |
| P4 institution knowledge | Attending preferences, room setup asks (no patient data, §8) | Backend, institution-scoped |
| P5 account | Opaque user ID, Sign in with Apple relay or email held by the auth provider, program, training year | Auth provider and backend |
| P6 telemetry | Counts, timings, error codes, field-map health hashes | Backend; no free text |

## 3. What the case log holds (and does not)

- **Holds:** random case ID (`G-xxxx`), case date (P2 only), ACGME year in program, ACGME age band (one of five), ASA
  1–6 + E, techniques, procedure category, airway, lines, monitors, block and neuraxial sites, life-threatening and
  difficult-airway flags, site and attending (from lists), rotation label, private note, complication tags.
- **Never holds:** name, initials, MRN, account or encounter number, date of birth, exact age (only the band; ≥ 90 is
  inside "≥ 65 y"), address, phone, email, photo, room and bed together with a date, free-text history.
- **Dates** are kept at the precision ACGME needs (the case date, because the ACGME form asks for it) only in P2. P3
  and everything the program sees carry year-month only.
- **Age** is the ACGME band; the extended private log may add completed months for children (needed for <3 mo and
  <3 y), never date of birth.

## 4. On-device de-identification (before any network call)

**Scope:** HIPAA Safe Harbor's 18 identifiers (45 CFR 164.514(b)(2)), plus clinical-text patterns that re-identify in
combination (room + bed + date, rare-disease + institution + date). Implemented in TypeScript as pure functions so it
runs identically on iOS, Android and web, and is unit-tested.

| Identifier | Method | Replacement |
|---|---|---|
| Names | Dictionaries (resident's attending and surgeon lists are **kept**: they are staff, and F needs them), honorifics + capitalized tokens, "pt"/"patient" + name patterns, Apple NaturalLanguage `NLTagger` person names where available (native module, on device) | `[NAME]` |
| MRN, account, encounter, health plan, certificate, licence, device, serial numbers | Digit and alphanumeric runs of 6+ characters, labelled patterns (MRN, FIN, CSN, Acct) | `[ID]` |
| Dates (all elements except year) | Date formats, weekday + day, "POD 3" kept (relative), DOB patterns | ACGME needs the case date only; others → `[DATE]` |
| Ages > 89 | Numeric age patterns | `[AGE>89]`; ages ≤ 89 become the ACGME band |
| Geographic units smaller than a state, ZIP | Address patterns, ZIP | `[PLACE]` |
| Phone, fax, email, URL, IP | Standard patterns | `[CONTACT]` |
| Photos, biometrics | Not accepted (text only; PDFs are parsed to text, images are refused in E) | — |
| Any other unique code | Long mixed tokens | `[ID]` |

**Resident review (required).** A diff screen shows the original and the de-identified text side by side with every
removal highlighted and counted ("6 identifiers removed: 2 names, 1 MRN, 1 date of birth, 2 dates"). The resident can
restore a false positive or mark something the tool missed. Nothing proceeds until the resident taps "Looks clean".
The raw text is then discarded from memory.

**One exception on the device (S-346, D-118):** when Gas goes to the background, a cleaned copy of the note typed in Start
a case is kept for the day with nobody having reviewed it. It never leaves the phone from there; what it can miss is in
`ops/THREAT-MODEL.md` T22.

**Doubtful words (D-155, 31 December 2026; built in session K1).** A word that may be a name or a clinical word is hidden in everything
that leaves the phone (message, files, AI). On the resident's own screens it stays, with a mark; one tap hides or keeps it.

**Measured, not assumed.** A synthetic golden set of 200 snippets with planted identifiers (ledger row E-deid-golden)
measures recall per identifier type. Release threshold proposed: **recall ≥ 99% overall and 100% for MRN and date of
birth patterns**, precision reported; the owner approves the threshold (GAS2-07). Re-measured on every change.

## 5. LLM calls

- Only P1 text, only after review, only with the resident's explicit consent per feature (App Store 5.1.2(i):
  "clearly disclose where personal data will be shared with third parties, including with third-party AI, and obtain
  explicit permission").
- Through a Gas backend proxy (ADR-003), never from the app straight to a model provider, so the provider key stays on
  the server and the proxy can enforce rules: second-pass server de-identification check (the same rules), size limits,
  rate limits, and refusal if any `[NAME]`-class pattern survives.
- **Proxy logs no content:** request ID, model, prompt version, token counts, latency, error code only.
- **Provider settings:** a provider that does not train on API inputs by default and offers zero-data-retention for
  API traffic; record the provider, model, retention setting and the date checked in `ops/DECISIONS.md` before
  release (ledger row C-llm-provider). Not verified in this session.
- Output is labelled model-generated, shows its source for every number (CLINICAL-CONTENT §9), and is validated against
  a schema before display.

## 6. Storage and sync

- **At rest on the device:** P2 is encrypted with a key in the iOS Keychain (`expo-secure-store`) and SQLite with
  SQLCipher (or an encrypted JSON envelope if SQLite is not adopted); the refurbishment's unencrypted AsyncStorage stores
  are migrated (resolves GAS-05).
- **App lock:** Face ID / passcode lock on by default, 5-minute default timeout (parity with Capnolog).
- **Sync of P2:** end-to-end encrypted. A per-user key wrapped by a key derived on the user's devices; the server stores
  ciphertext only. New-device restore through Sign in with Apple plus a recovery key the user saves (no Gas reset path).
- **Sync of P3 (D-04):** on by default, plain (de-identified) so the program side can count; one switch turns it off and
  purges the server copy; the app explains it once at first use.
- **Backups (D-152, 31 December 2026):** iPhone backups, iCloud and computer, include the resident's cases, so a new phone restored from one has
  them. Keys and the ACGME session stay out. Not built yet (row S-962): today the storage library leaves Gas's folder out of both. Any later
  data key stays in the Keychain on this device only, so encrypting the store must not make a restored backup unreadable.

## 7. Analytics and crash reports

- Off until the resident opts in (stricter than Capnolog's on-by-default). Events are named enums with counts; no free
  text, no field values. Crash messages pass the §4 scrubber before sending.

## 8. Institution knowledge base (Phase F)

- Entries describe attendings' preferences and room setup, never a patient. Each entry passes §4 plus a
  professional-tone check before publishing; entries that read like a case ("the 54-year-old in OR 3 yesterday") are
  refused with the reason. Contributor names are not shown. Attendings can claim, correct or hide their profile.

## 9. Deletion

- "Delete account" in the app (App Store 5.1.1(v)): deletes the account, P3, P4 contributions' authorship links, sync
  ciphertext and device links on the server; the phone copy stays until "Erase all data". Both tested end to end.

## 10. What this ADR rules out

- Any field for name, MRN or date of birth; storing raw pasted text; sending anything to a model before §4 and the
  resident's review; content logging in the proxy; analytics on by default; a server that can read P2.
