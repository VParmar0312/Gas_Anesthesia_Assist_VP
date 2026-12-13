# Packet 027 · Calendar feed: QGenda, Amion or any iCal link fills in the schedule

| | |
|---|---|
| **Phase** | 2.x (default of GAS2-CAL-1; the owner may pull K-31 to K-35 into 2.0) |
| **Size** | L (S = 1 session, M = 2, L = 3); K-31 verification can be done alone in a spare session |
| **Recommended model tier** | Opus-class for the parser and privacy guard; Sonnet-class for the screens |
| **Ledger rows** | K-31 to K-37 |

## Goal
The resident pastes one calendar subscription link once. Gas reads daily assignments (rotation, OR day, call,
post-call, off) on the phone and uses them for case defaults, tomorrow's preparation, the workday gap count, pace and
one end-of-shift reminder. Nothing is written back and nothing leaves the phone.

## Why
Owner request, run 135 (vision and comparison with Capnolog: `ops/v3/PLAN-INBOX/2026-12-13-claude-calendar-and-icon.md`
T1). PARITY row 26 already names "calendar import (ICS) and rotation pace hints" as the Gas target; D-10 built the
file import for blocks only.

## Read these files (and no others until needed)
- AGENTS.md, ops/BATON.md, the plan file above (T1)
- expo/content/rotations.ts (`parseIcs`, `guessService`, `rotationOn`, `templatesForService`, `usualCase`)
- expo/app/(tabs)/log/rotations.tsx, expo/services/data.ts (`rotationStore`, `allStores`)
- expo/content/acgme/quickLog.ts (`cleanPrivateFields`), the de-identifier used by `parseIcs`
- expo/features/today/todayView.ts and expo/app/(tabs)/today/index.tsx (where the day line goes)
- RFC 5545 for VEVENT, DTSTART/DTEND, TZID, RRULE, EXDATE, STATUS:CANCELLED and line folding

## Spec

### 1. Verify before parsing (K-31)
Read the vendors' help pages for their personal calendar links in the research environment ("Anesthesia studio
(research access)"; qgenda.com is blocked in the default one), or ask the owner for a sample from the owner's own account
exported to a scratch file. Write `ops/design/CALENDAR.md`: link shape, whether events are all-day or timed, SUMMARY
patterns ("ANES OB Call", "OR - Main", "Vacation"), whether DESCRIPTION or LOCATION carry names, TZID use, refresh
expectations. Mark anything not read from a source `[UNSOURCED]`. Fixtures in tests are **synthetic**, written from
this note; never commit a real feed.

### 2. Model (K-32)
```ts
// content/schedule.ts: pure, no React, no I/O
type ShiftKind = "rotation" | "or" | "callIn" | "callHome" | "postCall" | "off" | "didactics" | "clinic" | "other";
type Shift = {
  id: string;            // stable: source + UID + date (RECURRENCE-ID when present)
  date: string;          // local YYYY-MM-DD the shift starts
  start?: string;        // local HH:MM; absent for all-day
  end?: string;          // local YYYY-MM-DDTHH:MM, may be the next day
  kind: ShiftKind;
  service: Service;      // from guessService, extended
  site?: string;         // from LOCATION or a site word in SUMMARY, de-identified, 40 chars max
  staff?: string[];      // names found in SUMMARY only, kept as suggestions (private field rules)
  title: string;         // de-identified SUMMARY, 60 chars max
  source: string;        // feed label, e.g. "QGenda"
};
parseFeed(text, { source, tz }): { shifts: Shift[]; skipped: { noDate: number; looksLikePatient: number; cancelled: number } }
classify(title): { kind; service } // rules table first; one table, unit-tested row by row
blocksFrom(shifts): Rotation[]      // runs of the same service ≥ 5 days become a rotation (feed source)
```
- Unfold lines; decode `\,` `\;` `\n`; honour TZID (convert to the phone's zone with `Intl`; no new dependency) and
  `Z` times; expand RRULE FREQ=DAILY/WEEKLY with COUNT/UNTIL/BYDAY and EXDATE, within 400 days of today; drop
  STATUS:CANCELLED; de-duplicate by UID+RECURRENCE-ID.
- `parseIcs` (blocks, D-10) keeps working unchanged; its tests stay as they are.

### 3. Privacy guard (K-33)
- Keep only SUMMARY, DTSTART, DTEND, LOCATION (and UID for identity). DESCRIPTION, ATTENDEE, ORGANIZER, URL and
  attachments are never stored.
- Every kept string goes through the on-device de-identifier. If it finds an identifier pattern (MRN-like number,
  date of birth, phone), the whole event is dropped and counted as "looked like patient details".
- The link is a bearer secret: store it with expo-secure-store under one key per feed; never in `allStores`, never in
  a backup, never in a console call, never in an error message (show the host only). Fetch it from the phone directly;
  never through Gas's server or the model proxy.

### 4. Screens (K-34 to K-37)
- **Log → Rotations → "Connect your schedule"**: link field (accepts `webcal://`, `https://`), Fetch, preview ("Found
  N assignments, <first month> to <last month>: R rotations, C call shifts, O days off" and the next 7 days), Save.
  Connected feeds list: label, "Updated HH:MM", Refresh, Disconnect (deletes the link and its shifts). Web: explain in
  one line that feeds connect on the phone and keep the file import.
- **Refresh**: on app foreground when the last fetch is older than 6 h, and by pull-to-refresh. Failure keeps the last
  good copy; one line says when it last worked. No background task (GAS2-CAL-2).
- **Today**: one line under the date from the day's shifts ("OB call · 17:00 to 07:00 · Main"; "Post-call"; "Off").
  Not a control; the surface budget must not rise.
- **Capture and case defaults**: a case started today gets the day's service and site; staff names from the day's
  shifts are offered as attending suggestions, never filled silently.
- **Plan**: "Tomorrow: <service> at <site>" above Preparations, with that service's templates.
- **Log → To finish**: "N workdays since <date> without a case logged", counting only days with an or/call/rotation
  shift, never off days; a tap lists those days.
- **Blocks**: `blocksFrom` writes feed rotations into `rotationStore` with `source: "feed"`; a hand-made rotation that
  overlaps wins and the feed block is not added.
- **End-of-shift reminder** (opt-in on the connect screen): one local notification at the shift end, text "<kind>
  ended. Log today's cases?" with no case detail; skipped if a case was logged after the shift began; none on off days.

## Files to create or change
- expo/content/schedule.ts (new), expo/tests/schedule.test.ts (new), expo/tests/schedule-labels.test.ts (new: the
  labelled set and the held-out set, reported separately)
- expo/services/scheduleFeed.ts (new: fetch, secure-store link, refresh policy)
- expo/app/(tabs)/log/rotations.tsx, expo/features/today/todayView.ts, expo/app/(tabs)/today/index.tsx,
  expo/app/(tabs)/plan.tsx, the To finish view of packet 007
- ops/design/CALENDAR.md (K-31)

## Acceptance tests and evidence required
- Parser: synthetic fixtures for all-day blocks, timed call across midnight, TZID other than the phone's, a weekly
  RRULE with EXDATE, a cancelled event, a duplicate UID, folded lines; all pass.
- Labelled set: at least 200 synthetic event titles labelled by hand **before** the rules are run; 50 held out and never
  tuned on. Kind accuracy ≥ 90% on the tuning set and on the held-out set, both reported in the ledger row; a miss stays
  written as a miss.
- Privacy: a DESCRIPTION holding a synthetic MRN is never stored; an event whose SUMMARY holds one is dropped and
  counted; the link is absent from every `allStores` value and from captured console output.
- Screens: e2e on a local fixture server (connect, preview, save, refresh failure keeps data, disconnect removes all);
  states audit (loading, error, empty) for the connect screen; flow audit shows Today's day line above the fold at
  375×667 with the control count unchanged.
- `npm run check`, `npm run test:e2e` and `npx expo export --platform web` green after every commit; no test weakened.
- The ledger rows record before and after numbers and the commits.

## Decisions it must respect
- D-07 (no PHI kept or sent), D-10/D-10a (rotation schedule and file import stay), D-11 (rotation-aware templates),
  D-13 (nothing to ACGME), D-60 FR6 (no new native dependency without the owner; background refresh is GAS2-CAL-2)
- Bundle ID unchanged; no app.json change
- Synthetic data only; no clinical value changed
