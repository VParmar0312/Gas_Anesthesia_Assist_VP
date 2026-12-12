# Gas 2.0 • release sequence

See the [release and recovery plan](../guides/RELEASE-RECOVERY.md) for the build record, decision and incident response.

The two-week target is a TestFlight test window. Start the clock on the first signed build with the matching gas-dev function. The owner controls the public release date.

## Days 1–3 • Fingerprint one build

Use [the Mac guide](../guides/TESTFLIGHT-LOOP.md) and record the commit, build number, gas-dev function version and iOS version together. Compare the build shown on the phone with the helper's commit. Keep the last working TestFlight build available. A server rollback also needs its matching function source. A failed deploy is a stop for the deployment sequence only. Local features work without it.

Use [the TestFlight list](../TESTFLIGHT-REVIEW.md) against the last build actually installed.

- Start offline with 276–279. Type the names one character at a time. Repeat without restarting, check the switcher and interrupt both editors with Crisis.
- Carry forward any skipped checks in 240–264, including the lock, clinical changes and crisis sources.
- Start with 265, 267–269 and 272 using synthetic cases. Check 274 using disposable data. Use the approved development environment for 270–271 and keep earlier saved cases on the device for comparison.
- Keep 275 on the local mock. Test interruption, a changed date and an outdated form there. The live steps in 266 and 273 belong only in the separately authorized resident check. Never enter synthetic records on the live service.

Include a small iPhone, a larger one, Dynamic Type, Reduce Motion, VoiceOver, an airplane-mode start, lock and return, and a day boundary. Prioritize data loss, privacy, crash, wrong-case selection and stale filing state ahead of cosmetic findings. Give each failure a ledger row with exact steps and expected result.

## Days 4–9 • Follow a resident through one shift

Ask three residents independently to plan two cases, move between them, find one procedure, check the room, return after an interruption, finish one case and locate the other next morning. Then ask a student to repeat the personal log path. Have the owner check the real device filing flow separately. Automated runs stay on mocks.

Record taps, time, verbal prompts needed, wrong turns and any duplicate. No recorded plan text. Targets for the next candidate are zero duplicates or missing entries, one tap to resume a visible plan, two taps for a repeat template with known defaults and at most two to open a crisis protocol. Report actual counts beside targets. Fix the two most frequent wrong turns and repeat on a fresh install and an upgrade.

## Days 10–14 • Final candidate and store materials

Rebuild after native changes, rerun the ledger checks, compare App Store privacy answers to the actual binaries and data paths, and use the faculty review list. Keep every supported v1 path. If a check fails, record the failure, repair the smallest cause and run it again. Keep the previous build available while testing the fix.

Use real captures from the signed candidate, with synthetic cases and consistent dates. No patient details, staff identities, third-party sign-in screens, implied endorsements or future 3.0 features. The first three frames should work without reading the description.

| Order | Headline | Screen and proof |
|---|---|---|
| 1 | Plan tomorrow’s cases | Plan with the equipment illustration, Tomorrow selected and one partially completed checklist |
| 2 | Pick up where you left off | OR with the same procedure, checklist and crisis shortcuts |
| 3 | Log once. See what’s left. | Today with one unfinished case and its missing fields |
| 4 | Keep references close | Library search and a source-linked offline page |
| 5 | Review your week | Weekly totals and the next seven days, with the resident role selected |

**Draft release note**  
Plan your next case from a few details, a pasted plan or a dictated pre-chart. See your checklist progress by day, keep daily and between-case checks separate, and find older cases in your log. Your weekly review shows what still needs attention.

## Design rules for the next screens

Carry the Plan illustration's navy, mint and warm highlight into one distinct original scene per major entry point. A scene belongs beside an action and yields to large text. Reserve red for urgent actions. Keep crisis and calculator screens still. Animate changes of state once, honor Reduce Motion and never delay a tap. Show uncertainty as an editable question. Use separate labels for logged, awaiting confirmation and filed.

Keep Expo 58 and React Native for the shared interface. Use Swift modules only for capabilities that need them, starting with App Intents on the Mac. Keep the current store files readable. Before changing persistence, measure cold start, updates and recovery with 1,000 current-format cases. Compare a transactional SQLite prototype against that baseline and require an export, repeatable migration and rollback before adopting it.
