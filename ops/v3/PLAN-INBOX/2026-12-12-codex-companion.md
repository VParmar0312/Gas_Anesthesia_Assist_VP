# Gas 3.0 • The resident's shift, proposed by Codex

Status: taken in (7768eb0)
Read before writing: STATE-OF-2.0.md at commit ed73306, DECISIONS through D-58

## Themes in recommended order

### T1. Plan tonight, resume in the room

**Problem.** A board line, a preparation, an eventual log entry and a filing record are different objects. W-22 and W-23 bridge the views, but a schedule change, an edit on another screen or a crash can still leave the copies apart.

**Outcome.** One tap from Today or OR to a visible preparation. Two to move a case to tomorrow. In a simulated week of 50 cases, every change of date, room or status keeps its checklist, notes and filing link. No duplicates after replay.

1. Map the existing keys for a case, draft and filing. Add a stable internal identifier and revision without changing the label on ACGME. Round-trip a 2.0 backup and prove rollback.
2. Build a compact agenda with reorder, postpone and undo. Show today's room and tomorrow's preparation separately. Test a swapped list and a midnight shift. Preserve actual case dates until explicitly changed.
3. Convert preparation tasks to a short list by phase and due time. Offer a single view of unfinished items across cases. Prove that completing an item affects only its source case. Reminders contain counts only.
4. Add a review of changes since the last pre-chart. Distinguish pasted, spoken, suggested and confirmed values. Keep the original choice on conflicts and show evidence beside each proposed edit. Test offline and out-of-order responses.
5. Extend Plan's illustration style to Today and empty states. Use a brief checklist completion transition, a static Reduce Motion equivalent and a deliberate haptic after durable save. Measure text scaling, launch time and crisis reach against 2.0.

Depends on W-22, W-23 and B-15. Compatible with D-07, D-51 and D-55. Size L. Principal risks are data migration and wrong-case edits.

### T2. Voice capture and filing without retyping

**Problem.** The Siri inbox already parses and reviews spoken cases (B-29k/l). Native capture and repeated handoffs still need iPhone testing. The filing flow already supports read-back and reconciliation.

**Outcome.** One phrase produces one editable draft. A routine repeat takes at most two app taps through local save with known defaults. Only the resident initiates submission. No draft becomes filed before list confirmation.

1. Finish B-29b–j using App Intents on the Mac. Test the 30-phrase set per intent, with a locked phone, interrupted speech, offline mode and repeated delivery. Retain no raw audio.
2. Unite the Siri inbox, paste and dictation review cards. Reuse on-device identifier review, current consent and staff minimization. Measure corrections per field on a new synthetic holdout before tuning.
3. Add a compact log queue for missing details, ready, submitted, confirmed and changed. Deep-link each row to the next action. Persist progress across app restarts and verify each transition on mock pages.
4. Add a duplicate comparison showing matched fields and differences after an interrupted submission. Exercise a slow list refresh, a changed form and two identical procedures on one day. Keep the existing manual fallback.

Depends on T1 identity, D-13, D-39, D-49 and D-50. No change to sign-in ownership, filing rules or network policy. Size L. Principal risks are duplicate filing, speech privacy and device-specific behavior.

### T3. Private restore and learning from one's own cases

**Problem.** Cases and personal notes are device-local. A replacement phone and an offline edit on two devices are higher priority than a new feed.

**Outcome.** Restore a synthetic 1,000-case log onto a fresh phone. Replay edits and deletes in either order without silent loss. Private case text stays unreadable on the server. Find a prior case and reuse a chosen preparation item in three taps.

1. Stage C-10–13 with a versioned outbox, tombstones and idempotent writes. Test loss of connectivity between each pair of steps. Distinguish local save from pending sync.
2. Prototype the private encrypted vault with device-wrapped keys and explicit recovery. Test new device, revoked device, lost key, logout, deletion and old backups. Review the cryptographic design before real data.
3. Keep D-04's de-identified program copy under a separate schema and switch. Test opt-out and server purge. Never copy notes, dictation, staff lists or patient-level identifiers into program counts.
4. Add optional case reflections and a local 'Last time' card filtered by procedure and rotation. Preview and copy only selected tasks. Never carry forward patient attributes or automatically apply a prior plan. Verify isolation between roles.

Depends on T1, C-10–13, D-04 and D-07. No change to D-04 assumed. Size L. Highest risks are key recovery and accidental sharing.

### T4. Regional atlas in the case workflow

**Problem.** H-33, H-38 and H-40 already provide selection, structured guidance and zoom. Eight missing stills (H-03b), uneven image pairs (H-39) and orientation changes limit side-by-side learning.

**Outcome.** A resident can go from a selected block to a full-screen, correctly oriented view in two taps, toggle annotations without losing zoom and return to the same case. Every released asset works offline with credit, scope and orientation.

1. Prototype three representative blocks with faculty, including one paired image, one labelled-only and one without a still. Measure time to locate a named structure against 2.0.
2. Build a linked view of original positioning art, probe marker, anatomy layer and credited ultrasound. Anchor labels to normalized image coordinates. Test portrait, landscape, zoom and VoiceOver with a text list of landmarks.
3. Add scrub and freeze to licensed clips (H-37). Persist the current frame locally. Keep orientation visible at every zoom. Preserve original labels when no unlabelled frame is available.
4. Route the selected block back to the existing checklist, dose planner and LAST reference. Test return position and identity. Keep clinical wording under the existing source and faculty process.
5. Maintain an asset manifest with creator, license, redistribution terms, review and file hash. Verify the exact permitted use before any commercial change or store imagery. Never label an illustration as an acquired scan.

Depends on H-35, H-37, H-39 and D-10/40/41. No license expansion assumed. Size L. Risks include anatomical accuracy, rights and app size. Start the three-block design study after T1.

### T5. Program collaboration after the personal product is stable

**Problem.** Local attending preferences already exist. Phase F and I need durable program boundaries before useful collaboration.

**Outcome.** Two simulated institutions cannot read each other's records. Residents share a reusable task list deliberately. Faculty see aggregate experience gaps with no route to private cases.

1. Pilot institution-scoped preferences with attribution to the program, freshness, revision history, correction and reporting. Test join, removal and transfer against F-01–10.
2. Add a preview of exactly what a co-resident receives. Share only selected reusable tasks, with no free-text plan, private note or filing identifier. Exercise revoke and stale cached access.
3. Prototype counts by rotation with small-group suppression. Test exports, access logs, deletion, role changes and inference from overlapping filters. Compare aggregates to synthetic source counts.

Depends on T3 isolation, D-04, D-18, F and I. Size L. Risks include re-identification, moderation and App Store user-generated content rules.

## Deferred scope

No simulations, personalized curriculum, public social feed, unattended submissions or wholesale rewrite. Keep proposals out of the active ledger until intake and approval. Use the next model for an independent review of migration, recovery, access boundaries and device evidence before each theme advances.

## Owner decisions

No new decision needed to test 2.0. At intake, default to T1, then T2, with the T4 design study before full atlas production. Leave new cloud writes and program pilots off until their designs and pilot scope are approved.
