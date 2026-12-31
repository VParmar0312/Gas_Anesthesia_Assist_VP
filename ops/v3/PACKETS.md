# After Gas 2.0: build notes by packet, and ideas without a row

Written 31 December 2026 from the review of 13 December, the first roadmap, the build packets and the plan inbox (all in
git at df2e1db4). Nothing here is approved to build: D-59 approved 2.0 only. The order of the stages is in
`ops/ROADMAP.md`, the rows are in `ops/LATER.md`. A row that says "packet 019" means section 019 here; numbers that are
missing were built, or are units of the craft program now. Read the one section you need.

## What each stage must reach

| Stage | Done when | Main risk, and the answer |
|---|---|---|
| 2.x: safe and synced | 1,000 synthetic cases restored twice with the same hashes; two devices with one account and an edit on each: both values visible, nothing lost; zero reads across users; cold start on a phone within 10% of 2.0 | Loss in a migration: backup first, and a copy that 2.0 can read until the new store is verified. Case data reaches a server for the first time: the encrypted vault (C-11) comes before any private text syncs |
| 3.0-1: outside the app; the atlas in a case | Case to scan in 2 taps and back to the same place; capture from outside Gas in 3 taps or fewer; native parts keep cold start in budget | A Lock Screen shows no private word; a clock never prompts a drug (D-05) |
| 3.0-2: learn from your cases | Logging a case from a curated setup gives three cited review cards; a checked deck of 300 cards opens in Anki; every card names its source; every citation resolves, or the feature stays off | Generated study text: drafted while developing, checked against the cited page, in Gas's own words, never at run time. Personal curricula and simulations stay deferred (D-58) |
| 3.0-3: together | Zero reads across two test institutions; a guideline change becomes a reviewed, cited change that Gas shows | Moderation, professional tone, separation of programs (F-04, F-08, F-13); the watch agent's budget (D-21) |
| 3.0-4: programs, on the web | Tests of small-cell suppression and row-level security pass, also where filters overlap; a program director walks through it | Needs residents who use Gas daily in one program. Nothing is charged before the owner changes D-03 |

## Rules for any prototype

- Three identities, linked and never mixed: the record's own id, Gas's case label (G-XXXXX), ACGME's number. A repeated tap
  reuses its action id; a deliberate repeat makes a new one.
- A write on the phone and a confirmation by ACGME's list are separate events. A later edit changes what Gas reports, never
  the receipt of what was sent. Uncertain delivery means "check the list", never "send again".
- A suggestion belongs to one reviewed input. If the case is closed, the input changes or consent is withdrawn, its result
  changes nothing.
- Notes, patient characteristics and plan text stay out of templates, shared items and study records.
- Write the expected answers before a study runs. Test in airplane mode, across midnight and a change of time zone.
- Shape to grow toward: thin routes; view-models as plain functions; one repository for cases (built, ADR-007); one registry
  for model tasks (012); content as packs (024); row-level security for every synced table.

## 012 · One registry for model tasks, and case-build schema 2 (2.x; E-32)

- `services/llm/` holds a list of tasks: name, schema version, prompt version, validate, merge, golden set, most dollars. One
  `run(task, input)` checks consent, checks de-identification again, queues, meters, and refuses a prompt version with no
  recorded evaluation.
- Schema 2, a to-do item: text, section, kind, basis (`note` or `gas`), then `evidence` (the note's words) or `sourceId` (a Gas
  page or tool from the list sent with the request), and tool ids. A question carries the field and at most a suggested value;
  the phone writes its words and options. Literature is a request of its own.
- The app accepts schemas 1 and 2 during the change. No deploy without a golden and a fresh held-out run per model.
- C5.8 (D-160) may build part of this in 2.0. Limits and targets: `ops/design/CASE-AI.md`.

## 015 · Attending card

Built (F-09). Left for 2.x: K-44, section 029.

## 016 · Dose arithmetic for the case weight

Built behind the switch `doseForWeight`, which is off until an attending's review of the weight-basis map is recorded (S-098,
D-109). To widen it: one cited source per drug class for the weight basis; the per-kilogram figure and the product both shown,
with formula, basis and source one tap away; no rounding advice; nothing on crisis pages; v1.0.0 values untouched (D-05, D-12, D-14).

## 017 and 018 · Deficit guidance; message to the attending; hand-off card

Built, but for the hand-off card (row K-20, unit C10.5): an outline read aloud, filled from confirmed fields, in the order of
Gas's PACU card, and never stored.

## 019 · The atlas inside a case (3.0-1; H rows)

Goal: from a case, the block for this surgery in 2 taps, with the capped local-anesthetic maximum filled in from the weight, and
Back to the same scroll position. "Blocks used for this surgery" is something to know, never an instruction.

**Study before any new image is made.** One attending chooses the landmark beforehand. Three blocks on one phone, today's Gas
against a prototype: a pair (interscalene), a labeled-only scan (PENG) and one without a still (axillary). Record taps, time to
the landmark, orientation errors after a mirror or a turn, zoom kept or lost, and whether VoiceOver comes back to the case. Each
label is tied to the image's hash and orientation; change the image during the study and its old labels must vanish. An invented
frame, a lost orientation warning or a missing credit fails the study.

Then: normalized anchors on the credited offline images, original positioning art marked as such, "Add block to case". Every image
has source, licence, hash and orientation (`ops/design/IMAGE-POLICY.md`, D-10, D-40, D-41). Scrubbing through clips waits for H-37.

## 024 · Content as packs (2.x)

The typed files stay the place where content is written and checked. A build step writes one JSON pack per kind with ids and a
content version; the app loads a kind when it is first needed. The content hash is the same before and after; cold start on a phone
improves or stays within 2%; the shared JavaScript shrinks (write the bytes down).

## 025 · Encrypted store and sign-in (2.x; C-05, C-09, C-26)

Email sign-in and account deletion are in 2.0. Left: the case store encrypted at rest under the same repository (a new native module,
so the owner approves it: D-60 FR6), moved with a backup first; Sign in with Apple as soon as any third-party sign-in exists (D-08);
users keyed by the backend's own id. Restore 1,000 synthetic cases twice into an empty store and compare counts and hashes for logs,
preparations, receipts and deletions. ADR-003 has the design.

## 026 · Sync, the private vault, the de-identified copy (2.x; C-03, C-04, C-10 to C-13)

Per record, with tombstones; a conflict on an ACGME field is shown, never settled by itself. Private text is encrypted end to end; the
program copy is de-identified and on by default, with one switch that turns it off and purges it (D-04). Test: an interrupted
restore, conflicting edits and tombstones in both orders, a revoked device, a lost key, a stale backup and two devices, zero extra
submissions in any replay. An independent review of key recovery comes before any real data; the owner sets up the email provider.

## 027 · Calendar feed (K-31, K-36, K-37, K-41)

Built in 2.0: paste a link, preview, refresh on opening and every 6 h, the day line, defaults, attending suggestions, the count of
workdays without a case, and a daily reminder at a time the resident picks (K-32 to K-35, K-36a, S-099).

- **K-31, check the feeds.** Read the vendors' help for QGenda, Amion, Google and Outlook personal links, or ask the owner for an
  export of his own kept outside the repository. Write `ops/design/CALENDAR.md`: shape of the link, all-day or timed events, title
  patterns, whether description or location carry names, time zones, how often it refreshes. That QGenda and Amion give each person
  a link is **unsourced** so far (qgenda.com was blocked). Fixtures are synthetic, never a real feed.
- **K-36, the log knows the schedule.** Five or more days in a row of one service become a rotation; a hand-made rotation wins.
  Pace counts the rotations still ahead ("2 OB blocks left this year"), from ACGME's rules only. Also asked for (P2, P3 below):
  holidays and weekend days worked; cases on call grouped by call day.
- **K-37, end of shift.** One local notification as a shift in the feed ends, counts only, none on days off, skipped if a case was
  logged since it began. Test across midnight and a change of daylight saving.
- **K-41** needs a background-task module, approved for 3.0-1 (D-63).
- Never: writing to the calendar (case details would sync elsewhere, D-07); duty hours; a QGenda API (vendor agreement, a key held by
  Gas); the hospital's operating schedule through a feed (it carries patient names). The link is a secret: in the Keychain, in no
  backup, log or message.

## 028 · App icon

Its rules are in `ops/design/icon/PROMPTS.md`. It ships with 2.0 (D-65, C10.4).

## 029 · Checklists you own

Built (S-046 to S-048). Left: **K-44** (2.x), "Dr A usually adds a TAP block: add it to your list?", from the attending card, saved
only on a tap; **K-08** (3.0-3), send a list or a template to a co-resident, end-to-end encrypted, no patient facts.

## AI levels (D-81)

One action, "Improve this case", with a level the resident picks. Quick: only what Gas holds, the two to four items most likely missed
(2.x). Thorough: guideline and literature points that change practice (3.0-1; needs real retrieval and a golden set of cited answers).
Deep: a diagram or a short explainer in a strip of its own (3.0-1). Additions are few, each with its source, taken or dismissed one at a
time (D-51). Drawings come from a fixed set of components that the model fills; never code written by a model. D-160 changed the
models; the cost of Deep against the monthly limit is open.

## Tour clips (Y-17)

The storyboard of 12 December had six silent scenes, 54 s in all: Today, Plan (paste, check one suggestion), Log (repeat, save), OR
(crisis first), Library (search, labels switch, note), a spoken case. A demo on the first screen shipped instead (Y-18). If it is
built: each scene at most 100 KiB, 600 KiB in all; skip at any time; a still with Reduce Motion or VoiceOver; never over a link, a
running case or a notification; no slower cold start than 5%; only Gas's own drawings.

## Ideas that have no row

Scores of the December review are left out: no resident had been asked.

| Idea | Note |
|---|---|
| Edit several cases at once: date, attending, site (P1) | Capnolog has it. Needs a select mode that VoiceOver can use |
| Lines placed alone in the ICU logged as a procedure, not a case (P4) | Read ACGME's rule for stand-alone procedures first |
| One optional teaching pearl after a case (P5) | Joins K-22; clinical text needs sources (D-52) |
| Recovery passphrase for an encrypted backup (P6) | Belongs with 026 |
| Save as your usual after three like cases | No reason is recorded for leaving it out of 2.0 |
| Every score that fits the case in one view, missing inputs asked | The scores exist; this is their presentation |
| Personal counts of blocks by side and type, and of lines and airway devices | From fields already logged |
| Scan trainer: hide the labels, tap the structure | Only where the image's licence allows it |
| Pages and cases tagged to the ABA content outline | The owner supplies the outline |
| Private reflection: a tag and two lines, never sent to ACGME | Private tags exist |
| Call mode on OR: emergency cards (K-17), logging several like cases, the call room's setups | 3.0-3 |

## Considered for 2.0 and left out (D-125)

| Idea | Why |
|---|---|
| One confirmed weight per crisis event with computed doses | `ops/REGULATORY.md` keeps patient-specific doses off crisis screens; D-108 |
| A crisis summary written into the case's notes | No reason recorded. The summary after End stays in memory (C9.5) |
| Cautions beside crisis steps; a "Next" marker | Changing the order of clinical statements needs an attending. Default: neither |
| Crisis in a Live Activity, a reader view, practice mode, read-aloud | A protocol's name on the Lock Screen needs its own threat row and the owner; read-aloud can mispronounce a dose |
| Any clock that alerts | D-05: nothing directive on a time-critical screen |
| Anticoagulation chooser by block type | Gas holds no interval per block type |
| Feature tips beyond the one for Scan Text | A screen that needs a tip is redesigned (Y-19 was cut) |
| A case arc on setup pages; a coverage map drawn by Gas | Original art and a clinician's look come first |
| A page that compares drug classes | Only the table component was wanted; the page waits until the owner names it |
| Any streak | It punishes vacation, ICU months and post-call days |
| Reconciliation against ACGME's list (D-28a) | Needs the live form checked first (row D-31) and a resident who agrees (D-73) |
| Control Center controls | No library: Swift by hand in a second extension, for little more than App Shortcuts give |
| An Apple Watch app (K-12) | A target of its own; a Live Activity already reaches a paired watch |
| iPad as a listed device | Needs a two-column layout and is hard to withdraw (not verified) |
| Skia, Lottie, Rive | SVG with the motion kit is enough; the others need authored files and tend to loop |
| Complete Data Protection | A start while the phone is locked could fail to read the cases, and a Lock Screen widget would go blank |
| A general chat assistant; dose or redose alarms; filing without a tap; leaderboards | Trust, D-05, D-13, privacy |
