# Calendar feed (QGenda, Amion, any iCal link) and a 3D app icon: plan by Claude, 13 Dec 2026

Status: new
Read before writing: STATE-OF-2.0.md at commit 74ae0d7, DECISIONS through D-60
Asked for by: the owner, in chat, run 135 (13 Dec 2026): "add a QGenda/Calendar integration to the application roadmap
which will intelligently integrate with the users account/case log/schedule/case preparation, similar to and better
than Capnolog … add an application icon/logo redesign … an almost photorealistic/3-dimensional vibe … add high quality
instructions and thorough visions for these to the roadmap and work on them when best."

Build instructions: packet 027 (calendar) and packet 028 (icon) in `ops/v3/fable/BUILD-PACKETS/`. Ledger rows K-31 to
K-40 (Phase K) hold the work; the owner questions are GAS2-CAL-1, GAS2-CAL-2, GAS2-ICON-1 and GAS2-ICON-2 in
`ops/OWNER-REVIEW.md` (run 135).

## What was checked, and what was not

| Claim | Status | Source |
|---|---|---|
| Gas already imports a calendar export (`.ics`, file or paste) into rotation blocks, de-identifies each title and guesses the service | Verified in code | `expo/content/rotations.ts` `parseIcs`, `expo/app/(tabs)/log/rotations.tsx` (D-10, D-10a) |
| The current rotation orders the two-tap templates and offers the usual case | Verified in code | `expo/features/QuickLog.tsx`, `content/rotations.ts` `templatesForService`, `usualCase` (D-11) |
| Capnolog's rotation schedule: 13 blocks with label, dates and hospital, typed by hand; next block proposed; coverage bar shows gaps and overlaps; a case opens at that day's hospital; the form leads with what the rotation asks for; a backdated case is matched to its month's block; block label and pace hints on the Log tab; "Same block again" after a nerve-block case; the rotation learns after 3 cases; end-of-rotation summary on the last two days; per-rotation reminder times after 5 cases; stays on the device | Read 13 Dec 2026 | https://capnolog.com/help/rotation-schedule (PARITY S7) |
| Capnolog imports a calendar or a QGenda feed | Not found: the rotation-schedule page and /help do not mention calendar import. Absence on a help page is not proof | same |
| QGenda gives each user a personal iCal subscription link | **[UNSOURCED]** qgenda.com is blocked by this environment's proxy; verify in the research environment before building (K-32) | — |
| Amion offers an iCal export per person | **[UNSOURCED]** same | — |
| iCalendar structure: VEVENT, DTSTART, DTEND exclusive for all-day events, line folding, TZID, RRULE | Standard | RFC 5545 (2009), "Internet Calendaring and Scheduling Core Object Specification (iCalendar)" |
| Apple app icon rules: layered icons, Liquid Glass effects added by the system, 1024×1024 px square unmasked layers, default/dark/clear/tinted appearances, prefer illustration to photos, avoid fine detail and text, let the system add highlights and shadows, no replicas of Apple hardware | Read 13 Dec 2026 | https://developer.apple.com/design/human-interface-guidelines/app-icons (change log: 28 Oct 2026) |
| The owner's example icons (x.com post by manu_zurcher) | Not viewed: x.com is blocked by the proxy. The brief below works from the owner's description ("realistic, 3D, playfulness") | — |

---

## T1. Calendar feed: the schedule fills in the log

### Vision

A resident pastes one link, once. From then on Gas knows where they are and what they are doing each day, and it
uses that knowledge quietly in four places: the case they are logging, the case they are preparing, the pace they are
keeping and the days they forgot. Nothing about the schedule is typed twice, nothing is written back to the calendar,
and nothing leaves the phone.

Capnolog asks the resident to type 13 blocks and a hospital for each. Gas already reads an exported `.ics` file into
those blocks. The step past both is a **live feed of daily assignments**: QGenda and Amion know not only "OB block,
January" but "OB call 17:00–07:00 Tuesday, Main OR Thursday, post-call Wednesday, vacation the 20th". Daily detail is
what makes logging smart.

### The resident's experience

1. **Connect (one paste).** Log → Rotations → "Connect your schedule". Paste the QGenda, Amion, Google, Outlook or
   iCloud subscription link (a `webcal://` link is turned into `https://`). Gas fetches it from the phone, shows
   "Found 312 assignments, July 2026 to June 2027: 11 rotations, 46 call shifts, 18 days off", and a preview of the next
   seven days with each day's kind. One tap saves. The link is kept in the iPhone's Keychain (expo-secure-store,
   already a dependency), never in a backup file in plain text, never in a log and never sent to Gas's server or the
   model proxy.
2. **Today knows the day.** Under the date: "OB call · 17:00 to 07:00 · Main" (or "Post-call", "Off"). The capture bar's
   placeholder follows the day ("Paste tonight's board or say a labor epidural"). A case started today opens with the
   day's site and service, so the form leads with what the rotation asks for (Capnolog parity, from the feed instead
   of hand-typed blocks).
3. **Plan knows tomorrow.** "Tomorrow: Pediatrics at Children's" with the preparations and Library pages that service
   uses most, and the attending names in the feed offered as suggestions on tomorrow's cases (staff names follow the
   existing private-field rules; never filed to ACGME unless the resident picks them).
4. **Log notices the gaps.** "4 workdays since 2 Dec without a case logged" in To finish, counted only on days the feed
   says the resident worked; a tap opens a day list with "Log a case for Tue 8 Dec". Vacation and off days are never
   counted and never get a reminder.
5. **End of shift, one nudge (opt-in).** When a call or OR shift ends, one local notification: "OB call ended. Log
   tonight's cases?" It carries counts only, never a case detail (D-07), and it is skipped on days with cases already
   logged after the shift began. Uses expo-notifications, already a dependency.
6. **Pace with the future in it.** The pace card can say "2 OB blocks left this year: on pace for 40 of 40 labor
   epidurals" because the feed lists the remaining rotations (ties to packet 017, deficit guidance). Counts come from
   `rules.v1` only.
7. **Blocks build themselves.** Consecutive days of the same service collapse into a rotation in the existing
   `rotationStore`, so every D-10/D-11 behaviour (template order, usual case, rotation label on the Log tab) works with
   no typing. A hand-made block always wins over a feed block for the same dates.
8. **Stays fresh without a background task.** The feed refreshes when Gas opens and at most every 6 hours, with
   "Updated 07:02" and a pull-to-refresh. A refresh that fails keeps the last good copy and says so in one line.
   True background refresh needs a native module (GAS2-CAL-2).
9. **Several feeds.** A program schedule (QGenda) and a personal calendar (Google) side by side, each with a source
   label; a conflict on the same day shows both, never merges silently.

### What makes it better than Capnolog, specifically

| Capnolog (help page, 13 Dec 2026) | Gas with the feed |
|---|---|
| 13 blocks typed by hand, hospital per block | One link; blocks, daily shifts, calls and days off from the program's own schedule |
| A case opens at that day's hospital | Same, plus the service, the shift and suggested attendings for that day |
| Pace hints per block | Pace that counts the rotations still ahead |
| Reminder times per rotation after 5 cases | A reminder when the shift actually ends, skipped on off days and when cases are logged |
| No gap finder found | "Workdays without a case logged", counted from the feed |
| Schedule stays on the device | Same; the link is a secret in the Keychain |

### Items (ledger rows)

- **K-31** Verify the feeds: QGenda, Amion, Google and Outlook subscription links, what their VEVENTs carry (SUMMARY
  patterns, all-day vs timed, TZID, RRULE, LOCATION, DESCRIPTION), using the owner's own link or vendor help pages
  read in the research environment. Evidence: a short note with sources in `ops/design/CALENDAR.md`; any synthetic
  fixture written from it, never a real feed.
- **K-32** Daily-assignment parser: `content/schedule.ts` extends `parseIcs` to timed events, TZID, RRULE (weekly and
  daily only), cancelled events and duplicates; each event becomes `{date, start?, end?, kind, service, site?, staff?,
  source}`. Kinds: rotation, OR day, call (in-house), call (home), post-call, off, didactics, clinic, other. Rules
  first. Evidence: unit tests on synthetic fixtures; a hand-labelled set of at least 200 synthetic event titles written
  before the rules run, 50 of them held out and never tuned on; kind accuracy ≥ 90% on both, reported separately.
- **K-33** Privacy guard: only SUMMARY, DTSTART, DTEND and LOCATION are kept; DESCRIPTION is dropped; every kept string
  goes through the on-device de-identifier; an event whose text trips an identifier pattern (MRN-like number, date of
  birth) is dropped and counted ("2 events skipped: they looked like patient details"). The link lives in the
  Keychain. Evidence: tests that a DESCRIPTION with a synthetic MRN is never stored, that the link is in no store listed in
  `allStores` (`expo/services/data.ts`), so no backup carries it, and in no console call.
- **K-34** Connect screen and refresh: paste a link, preview, save, refresh on open and every 6 h at most, last good
  copy kept, disconnect deletes the link and the feed rows. On web the link field explains that feeds open on the
  phone (browsers block most feed hosts) and offers the existing file import. Evidence: e2e on a local fixture
  server; states audit for loading, error and empty.
- **K-35** Schedule-aware Today and Plan: the day line under the date, tomorrow's line on Plan, case defaults (site,
  service) from the day, attending suggestions from the feed. Evidence: view-model tests; flow audit shows the day line
  above the fold at 375×667 with no new control (surface budget unchanged or lower).
- **K-36** Schedule-aware Log: feed blocks into `rotationStore` (hand blocks win), the workday gap count in To finish,
  pace with remaining rotations (after packet 017). Evidence: tests for collapse, precedence, gap counting on off days.
- **K-37** End-of-shift reminder (opt-in): one local notification per shift end, counts only, skipped when cases are
  logged. Evidence: payload test (no case text), schedule test across a midnight and a daylight-saving change.

**Depends on:** D-10, D-11, packet 007 (Log tab) for To finish, packet 017 for pace with remaining rotations.
**Conflicts with:** none known. D-07 is kept (no PHI kept or sent). D-13 is untouched (nothing goes to ACGME). D-60 FR6
holds: no new native dependency; background refresh waits for GAS2-CAL-2.
**Size:** M to L (3–4 sessions). **Risk:** privacy (a feed link is a bearer secret; some hospital calendars put
patient details in event text), parsing (time zones, recurring events).

## T2. App icon: a small, real-looking object that says "Gas"

### Vision

The icon should look like a tiny, beautifully made physical object sitting in the hand: soft studio light, real
materials, a little humour. Among the flat clinical icons on a resident's Home Screen it should be the one that looks
touchable. It must still follow Apple's current rules, which now favour layered artwork that the system lights itself
(Liquid Glass), so "photorealistic" is achieved by modelled form and material in the foreground layer, not by a photo
and not by painted-on shine.

### Concepts (pick one; the brief and prompts are in packet 028)

| # | Concept | Why it fits | Risk |
|---|---|---|---|
| A | **The breathing bag.** A plump, slightly over-inflated reservoir bag in Gas teal silicone, a soft sheen, the neck and a short corrugated stub, on a deep teal-to-ink gradient | The one object every anesthesia trainee squeezes daily; reads as a balloon of "gas" to everyone else; one simple silhouette that survives at 29 pt | Must not look like a medical device photo; keep it toy-like |
| B | **Capnogram in glass.** The square-shouldered capnography waveform extruded as a thick glass-and-teal ribbon, one breath, floating | Distinctive, made for Liquid Glass refraction; signals monitoring | Abstract to non-anesthetists |
| C | **Vapour in a sphere.** A swirl of teal vapour sealed in a small glass orb with a brushed metal cap | "Gas" literally; beautiful in the clear and tinted appearances | Close to generic "AI orb" icons |
| D | **The tiny cylinder.** A chubby, toy-scale gas cylinder with a chrome valve, Gas teal body, no text | Playful, unmistakable, very 3D | Medical gas colour codes (a green or white cylinder implies oxygen); teal avoids a code but must not resemble one |

**Recommendation: A, the breathing bag.** It is the most specific to anesthesia, the silhouette is a single rounded
shape (HIG: "a minimal number of shapes"), and its humour is gentle: an inflated bag named Gas. D is the fallback.

### Items (ledger rows)

- **K-38** Icon brief and concepts: the brief in packet 028 (written with this plan), then concept boards for A–D at 1024,
  180, 120, 87, 60 and 40 px on light and dark Home Screen mock-ups. Evidence: `ops/design/icon/` concept PNGs with
  their licence recorded as "Original (Gas)" (D-10), and the owner's pick recorded as a decision.
- **K-39** Final layered artwork: foreground and background layers (1024×1024, square, unmasked), default, dark, clear
  and tinted appearances, checked in Icon Composer and on a device. Evidence: the layer files, screenshots in four
  appearances, the 40-px legibility check.
- **K-40** Swap the icon in a build: replace `assets/images/icon.png` (and the adaptive and splash images if the owner
  wants them to match) without changing the bundle ID; if the layered `.icon` format is used, the `app.json` change
  goes through the owner first (native configuration). Evidence: TestFlight build number and a Home Screen screenshot.

**Depends on:** the owner's choice of concept and of who makes the final art (GAS2-ICON-1). **Conflicts with:** none;
D-10 applies (original art, licence recorded). **Size:** S for the brief and concepts, S for the swap; the art itself
depends on the maker. **Risk:** App Store review (an icon that imitates a real device's trade dress; text in the icon).

## Not doing, and why

- **Writing to the calendar** (adding Gas cases as events): it would put case details in a synced calendar (D-07).
- **Duty-hour logging from the feed:** programs file duty hours in their own systems; a second tally invites conflicts.
  Worth a K row only if residents ask.
- **A QGenda API integration:** needs a vendor agreement and server-side credentials; the per-user subscription link
  does the job with nothing held by Gas.
- **Reading the hospital's OR schedule (Epic) through the feed:** those carry patient names; the board-photo and paste
  paths (E-06, packet 021) handle the OR list with de-identification first.
- **Generating the final icon with an image model from this environment:** no image model is available here, and the
  final art must be original with a recorded licence. The brief includes prompts the owner can use.

## Questions for the owner

1. **GAS2-CAL-1 · When does the calendar feed ship?** (a) 2.x, right after 2.0 (default); (b) pull the no-dependency
   core (K-31 to K-35) into 2.0 now, which delays the 2.0 finish line by about 3 sessions. If nothing is decided: (a),
   and K-31 (verification) may still be done in a spare session.
2. **GAS2-CAL-2 · Background refresh?** It needs a background-task module (a new native dependency, D-60 FR6) and a
   TestFlight build. (a) No: refresh when Gas opens (default); (b) yes, proposed in packet 027. If nothing is decided:
   (a).
3. **GAS2-ICON-1 · Which concept, and who makes the final art?** Concept: A (default), B, C or D. Maker: (a) the owner
   generates candidates with an image tool from the packet's prompts, then a session prepares the layers (default);
   (b) a commissioned designer; (c) a session draws a vector version in SVG (less photographic, fully original). If
   nothing is decided: concept boards for A–D are drawn as vectors (c) so the owner can compare, and the current icon
   stays.
4. **GAS2-ICON-2 · When does the new icon ship?** (a) In the 2.0 release build if the art is ready (default); (b) a
   later build. If nothing is decided: (a), and only if the art is approved.
