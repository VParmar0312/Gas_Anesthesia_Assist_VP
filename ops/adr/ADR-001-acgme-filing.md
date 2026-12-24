# ADR-001: Filing cases with the ACGME

**Status:** accepted with the owner's amendment D-13 (29 November 2026). Where this file and D-13 differ, D-13 wins;
the amended steps are marked **(D-13)**.

**Amendment (D-13), in short.** The ACGME tab stays open in the background once the resident signs in. The resident
reviews the filled values on a Gas screen (the match card) and taps **Submit in Gas**; Gas then submits the form in
the ACGME tab and confirms it by read-back. The resident no longer needs to look at ACGME's page for each case. The
resident's own tap remains the trigger for every case or batch: nothing is submitted without it.
**Constraints it must satisfy:** owner decisions in `ops/DECISIONS.md` (D-01, D-02), ACGME terms in
`ops/ACGME-RULES.md` §1, privacy ADR-002.

## 1. Decision in one paragraph

Gas files a case by opening ACGME's own Case Log page inside the app (an embedded web view the resident can see),
filling the form on the device from the resident's Gas case, reading every field back, and showing a match card. The
resident reviews the form and presses ACGME's own Submit button. Gas marks the case filed only after the case appears
in the resident's ACGME case list, read back in the same session. No Gas server ever contacts ACGME; no ACGME
credential ever leaves ACGME's page.

## 2. Options considered

| Option | What it is | Verdict |
|---|---|---|
| A. In-app web view, device fills, resident submits | As §1 | **Chosen.** Least automation that still removes the typing; same shape as Capnolog |
| B. Server-side filing with stored credentials | A Gas server signs in for the resident | **Ruled out**: owner decision D-01; "vendor access" prohibited by the ACGME policy |
| C. Device submits in the background on the resident's tap in Gas | Fill, show the values in Gas, the resident taps Submit in Gas, the tab submits | **Chosen by the owner (D-13)**; the tap in Gas is the attestation |
| D. Copy-to-clipboard per field | Resident pastes each field | Kept as the fallback when the field map is unhealthy (§7) |
| E. Desktop extension | Same rules on a computer | Optional (§8) |
| F. Resident's own computer-use agent | Gas exports a queue; the resident's agent fills on the resident's computer | Specified (§9); built only with owner approval (GAS2-04) |

## 3. Flow

1. **Queue.** Cases whose required ACGME fields are complete join "Ready to file". A case can be skipped.
2. **Open (D-13).** The first time, Gas shows the ACGME tab (`react-native-webview`, ACGME host visible) for sign-in.
   After that the tab lives off-screen and keeps ACGME's own session cookie; when ACGME ends the session, Gas brings
   the tab forward for sign-in again.
3. **Sign in.** The resident signs in on ACGME's page, including ACGME's two-step check. iOS Password AutoFill may offer
   the resident's own saved password (the resident's Keychain, not Gas's). Gas's injected script is **not loaded on any
   sign-in or account URL** (allowlist of case-entry paths), so Gas cannot read the password field.
4. **Structure check.** Before filling, Gas hashes the form's structure (field names, ids, option labels; never values)
   and compares it with the field map version it ships. Mismatch → §7.
5. **Fill.** Gas sets each mapped field from the case, firing the input and change events the page expects.
6. **Read back.** Gas reads every filled field back from the DOM and compares it with the intended value. The match card
   above the form shows "All N match", "K to set" (Gas had no value), or "K to check" (read-back differs), each with
   "Show me" scrolling to the field.
7. **Submit (D-13).** The resident reviews the match card in Gas and taps Submit in Gas (or "Submit all N" for a
   batch). Gas then presses ACGME's Submit in the background tab. The resident can open the tab at any time to see
   ACGME's page. Gas never submits a case the resident has not confirmed in Gas (tested: §10).
   **S-494 (23 Dec 2026):** right before the press Gas asks the form whether it would refuse any field (it reads
   `:invalid`; it never calls the page's own check). If so nothing is pressed, the note names the fields and the case
   keeps the status it had. A value the page chose by itself, in a field Gas has no value for, is never a match: the
   resident sets it (S-483). A press that reached a switched-off button holds the case, since the page may have sent it.
8. **Confirm.** After the page changes, Gas reads the resident's case list (the ACGME list page the resident can see)
   and looks for the case by its Gas Case ID label and fields. Found → status `filed` with the ACGME case number and the
   time. Not found → status stays `submitted, not confirmed`; Gas says so and offers "Check again".
9. **Batch.** "Filing 2 of 5": the next case loads after confirmation; "Skip case" leaves it queued.

## 4. Field map (versioned)

- `content/acgme/fieldmap.v<N>.json`: for each ACGME field, its selector, type, the Gas case field it comes from, the
  transform (for example age band from Gas's age band, ASA plus emergency flag), and the option labels expected.
- `content/acgme/rules.v<N>.json`: categories, minimums, nesting and counting rules from `ops/ACGME-RULES.md` §2–3,
  each with its PR section and effective date.
- Both carry `effectiveFrom`, `readOn` and `source` fields and are unit-tested: every Gas case field maps to a valid
  option; every ACGME required field has a source; a fixture of synthetic cases fills to the expected values.
- A change to the live form ships as a new map version; old versions stay so a case filed under v3 can be audited.

S-358: when the form lacks a word Gas has and the resident chooses one there, ACGME's word is written into the case, not
translated at fill time, so the receipt and the case agree.

S-360 (23 Dec 2026): the resident takes ACGME's word with one tap on the match card. It is offered only where the resident's
own pick or tick chose it (a trusted event), never a value the page set, and never when two names on the form could be the
word. The tap writes the case, then the form is filled and read again; it never submits. Remembered words go on the next
case after the form check and before the first fill. Submit all stops once at each case whose word was replaced (D-72).

S-529, S-522 (23 Dec 2026): 400 ms after the resident's own pick or tick in a field Gas reads, Gas reads the page again by
itself. It only reads. It never fills, because a fill would put back, unseen, what the resident changed there on purpose; "Read
the page again" still fills. The page can forge the message that starts it, so the message causes a reading and nothing else.
What a word took the place of is kept on the case (`respelled`), written with the word, so Submit all stops there after a
restart too.
In a reading of Gas's own, a ticked box that is neither the resident's own click nor already on the card is not read as theirs:
the field is to set again and the card is not ready (independent read of S-529, 23 Dec 2026; the page is not trusted).

S-560, S-523 (23 Dec 2026): a tap on the card about one field fills at most that field and reads the whole form; whatever the
resident changed in another field stays and says To check. A change made on the page before Gas's first fill stays too, known by
the field's label because the page can draw the field anew. Airway, line and monitor words can be changed or taken off on the card
until the case is sent; Gas then unticks only boxes it ticked itself. A form sent on ACGME's page meanwhile gets no fill.

## 5. Health check (does ACGME's form still match the map?)

- **No server-side check.** A Gas server visiting ACGME would be the vendor access the ACGME prohibits.
- **On the device, every filing session:** the structure hash (§3.4) runs before any fill.
- **Daily signal for the owner:** when sync is on, each device reports only {map version, structure hash, pass/fail,
  app build, date}: no values, no case data, no account identifier beyond the device's random ID. A backend job counts
  failures per hash per day and alerts the owner (email) when any device reports an unknown hash. This is the "daily
  health check": it needs at least one resident to open the form that day.
- **Release gate:** a field-map change cannot ship without a recorded synthetic fill on the live form by a consenting
  resident tester (ledger row D-map-verify).

## 6. Status that is always true

| Status | Meaning | Set by |
|---|---|---|
| `draft` | Missing a required ACGME field | Gas |
| `ready` | Complete; not yet opened on ACGME. With `pressed` (S-494): it was pressed once and the resident said it never arrived; Submit all stops at it and only their own Submit sends it | Gas; the resident's word |
| `held` | From a backup, or its filing status was reset (it keeps `pressed`, as `byWord` and both backups do; a reset of a submitted case sets it, S-655): Gas cannot tell whether it is on ACGME. Never offered for filing | Restore or reset (S-238); left only by a list read or the resident's "Not on ACGME" |
| `byWord` (S-351) | The resident said the case is on ACGME; Gas has not read it there. Never offered for filing, never shown as filed | The resident's "Already on ACGME", from no state, draft, ready or held. Only their "Not on ACGME after all" undoes it, after a question; Reset filing status makes it held |
| `submitted, not confirmed` | Resident pressed Submit; not yet seen in the ACGME list. After a list read that did not show it (the second read, for an empty list; one row such as "No data available in table" is an empty list, "Loading" is not) "Not on ACGME" is offered; it asks first, then the case is `ready` or `draft` with `pressed`. Not offered, while the filing screen stays open, once a page showed the case's label (S-494) | The press; left by read-back or the resident's confirmed word |
| `filed` | Seen in the resident's ACGME list, with ACGME case number and time | Read-back only |
| `on ACGME, not in Gas` / `needs resolution` | From reconciliation (§6.1) | Read-back |

Nothing else sets `filed`. Editing a filed case in Gas marks it `changed since filing` and offers the steps to edit it
on ACGME (Gas never edits or deletes an ACGME entry).

A backup carries the receipts (S-238). When a backup and the phone both know a case, the record that says more is kept:
none, `draft` and `ready` < `held` < `byWord` < `submitted` < `filed` < `changed`; a tie keeps the phone's. "Restore
previous" follows the same order, and "Reset ACGME filing status" holds every case instead of making it ready. If the list
shows a held case's label but Gas cannot match one entry, "Not on ACGME" is not offered.

### 6.1 Reconciliation

In a signed-in session, the resident may tap "Read my ACGME list". Gas reads the list pages the resident can see and
matches each ACGME entry to a Gas case by Case ID label, then by date + category + technique + age band. Three groups,
as in Capnolog: **already in your log** (match), **new from ACGME** (import as a Gas case marked `filed`, fields
mapped back), **needs resolution** (partial match or field differences, shown side by side). The read stays on the
phone; only the de-identified result syncs (ADR-002). Training-year mismatches raise "Fix my year" or "See the cases".

## 7. When the map is unhealthy

Gas does not fill. It shows the case as a field list with copy buttons (option D) and tells the resident why. The
resident can still file by hand. The owner gets the hash alert (§5).

## 8. Optional desktop extension (same rules)

- Chrome and Safari extension that runs only on the ACGME case-entry pages, never on sign-in pages, and holds no ACGME
  credential.
- Pairing: the phone shows a one-time code (8 characters, 10-minute expiry, single use); the extension exchanges it for
  a device token scoped to "read my ready queue, report status". Revocable from the phone.
- It pulls the de-identified ready queue from the Gas backend (so it needs sync on), fills, reads back, shows the same
  match card, and the resident presses Submit. Confirmation as §3.8.
- Build only if residents ask after phone filing ships (Phase K row K-extension). Capnolog retired its extension in
  November 2026 in favor of phone filing, which is evidence that the phone path is enough.

## 9. Optional "resident's own agent" path (specified, not built)

- **What Gas exports:** a filing queue file the resident downloads to their own computer:
  `gas-acgme-queue.v1.json` = {schema version, field map version, generated-at, cases: [{gasCaseId, acgmeFields:
  {field: value}, expected read-back}], instructions}. No credentials, no tokens, no patient data (ADR-002).
- **What the resident's agent does:** on the resident's computer, in the resident's own browser session, under the
  resident's supervision, it fills each case, reads back, stops for the resident to press Submit, then writes a result
  file `gas-acgme-results.v1.json` = [{gasCaseId, acgmeCaseNumber, filledAt, readBackOk}] that the resident imports
  into Gas. Gas marks `filed` only from a later Gas read-back (§3.8) or a reconciliation, not from the agent's word.
- **Instructions in the file** tell the agent: never press Submit; never store or transmit the ACGME password; stop on
  any field mismatch; one case at a time.
- **Why not built yet:** the ACGME Terms of Use bar "any robot, spider or other automatic device" on ACGME.org; whether
  that reaches apps.acgme.org and a resident-supervised agent is unknown (GAS2-03). Owner decides (GAS2-04).

## 10. Tests that make the rules enforceable

| Rule | Test |
|---|---|
| Injected script never runs on sign-in URLs | Unit test on the URL allowlist; E2E on a local mock ACGME page set |
| Submit happens only after the resident's tap in Gas (D-13) | State-machine test: no submit message reaches the tab without a confirmed case ID; E2E on the mock page: submit events = number of confirmed cases |
| `filed` only from read-back | State-machine unit tests over every transition |
| No credential leaves the page | Script has no access to password inputs (selector allowlist); network test: the app makes no request carrying ACGME cookies to any non-ACGME host |
| Field map covers the form | Fixture fill of 30 synthetic cases against the mock form built from the map |

The mock ACGME pages are built from the field map, never copied from ACGME's HTML. From U3.1 (D-106, threat-model row T21) the same mock is also served on the loopback address to the simulator's web view, in development bundles only, so filing with read-back can run on a simulator without the live site. Session 4 (S-162, S-165): in mock mode the tab blocks every ACGME address outright (never loaded, never handed to Safari); `npm run release:mock-check` exports a production iOS bundle with the mock origin set and fails if the origin appears; a test fails if any file but `content/acgme/devSite.ts` reads `EXPO_PUBLIC_ACGME_MOCK_ORIGIN`. When D-31 lands and `liveSite` records an entry path, check `siteWith`: it falls back to that path when nothing is learned, and the First time card would then not show (S-162 item 3).

## 11. What would change this decision

- The ACGME publishes an API or a sanctioned import (use it instead).
- The ACGME objects to in-app filling (switch to option D at once; the app must keep working without filing).
- Apple rejects the embedded web view flow under 5.1.1(vii) or 4.x (fall back to SFSafariViewController plus
  copy-to-clipboard, which cannot fill fields).
