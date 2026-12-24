# Smoke tests on the simulator

**What this is:** seven short flows that say a build is worth testing, and the kill tests that say an interruption costs
nothing. Rows S-014, L-01, L-02, L-06; packet `ops/v3/fable/BUILD-PACKETS/014-maestro-smoke.md`. Development build, synthetic
demo cases and the mock ACGME server only: never a Release or TestFlight build, never a phone signed in to ACGME (D-13).

## Set up (once a sitting)

1. Start Metro with the mock. It listens on 127.0.0.1 ports 8081 and 8137:

   ```sh
   cd expo && npm run sim:metro
   ```

2. Boot an iPhone simulator that has the development build (`app.rork.anesthassist-medical-suite.dev`).
3. Enrol Face ID, since the app lock is on by default, and answer each prompt with a match (`U` is the simulator's id):

   ```sh
   xcrun simctl spawn $U notifyutil -s com.apple.BiometricKit.enrollmentChanged 1
   xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit.enrollmentChanged
   xcrun simctl spawn $U notifyutil -p com.apple.BiometricKit_Sim.pearl.match
   ```

   `pearl.nomatch` refuses it. Maestro cannot send these: send the match from a second Terminal tab when a flow waits on
   Face ID, or turn the app lock off in Preferences for flows 1 to 4, 6 and 7.

## The seven flows

`.maestro/*.yaml`, by visible label, so a changed label fails the flow:

```sh
maestro test .maestro
```

| Flow | Passes when |
|---|---|
| 1 launch | A cold start reaches Today, with Crisis scenarios and the next case on it |
| 2 capture | Three typed words become a case with its checklist |
| 3 log | A complete case is logged from its page; the receipt says when it can be filed |
| 4 crisis | Malignant hyperthermia is two taps from Today, no unlock asked |
| 5 app lock | After a relaunch the log is covered until the unlock; a crisis protocol still opens |
| 6 file | "ACGME host: mock" is read first; one case is submitted on the mock and reads Filed only after the list shows it |
| 7 typed log | A typed line opens the log sheet by itself after "Log it" and is logged (S-327: iOS dropped the sheet) |

**By hand with every release (S-648):** Tools, Pediatric sizing and doses; tap "Type a value", "Use slider", "Type a value"
again, then the Weight box. The number pad comes up. No unit test can show this: React Native reuses the holder of the Done
bar, and the second time it lay over the field and took its touches.

Before flow 6, `curl -s http://127.0.0.1:8137/mock/state` gives the submit count; it must rise by exactly one.

## Results

| Date | Device and build | How | Result |
|---|---|---|---|
| 21 Dec 2026 | iPhone 17 Pro, iOS 26.2 simulator, development build | Each flow walked step by step with the simulator tool. Maestro is not installed on this Mac, so the YAML itself has not run | 6 of 6 reached their end state |
| 21 Dec 2026 | The same | Flow 7 by hand from Log and from Today, before and after the S-327 fix. The YAML has not run | Before: no log sheet, 2 of 2. After: the sheet opened, 4 of 4 |
| 23 Dec 2026 | iPhone SE, iOS 26.2 simulator, development build, commit d5633444 | Each flow by hand; Maestro is still not installed | 7 of 7 reached their end state. Flow 6: submits 4 to 5, Filed as M-0005 only after the list was read |

S-014 stays open until the seven files have run with Maestro, and until flow 1 has run once on an iPad in compatibility mode.

## Kill tests (L-06, S-345)

Kill the app at the worst moment, read what is stored, reopen the app and read it again. `scripts/kill-test.py` does it on
a simulator that has the development build, with Metro and the mock running (Set up, step 1). `U` is the simulator's id:

```sh
python3 scripts/kill-test.py note   $U            # 1: type a note in Start a case, then press Return in the terminal
python3 scripts/kill-test.py log    $U --on log   # 2: tap Case done · log it, then Log case
python3 scripts/kill-test.py submit $U            # 3: tap Sign in on the mock page, then Submit in Gas
python3 scripts/kill-test.py state  $U            # only print what is stored
```

It boots the simulator, answers Face ID, loads the synthetic demo scene **in place of what the development build holds**,
opens the right screen and says what to tap. The taps are made by hand or with the simulator tool; `simctl` cannot tap.
`--on` names the part whose first write kills the app: `pages`, `log`, `trash`, `filing` or `any`. It prints the stored
state at the kill and after reopening, one OK or FAIL line per expectation, and exits 1 when one differs or when it saw
nothing to kill on. A store or a record that is listed but cannot be read is named after "not readable", and `state` then
exits 1 too. After reopening it asks Metro whether Gas itself runs, not only its process, and saves a screenshot to look
at. The OK and FAIL lines are written for `--on log`. For kill point 3, no one else may file on the mock at the same time: it counts the mock's submits.

Simulator results, 22 Dec 2026, iPhone 17 Pro, development build, old case stores (before the move of ADR-007):

| Killed when | At the kill | After reopening | Verdict |
|---|---|---|---|
| 1. A note is typed in Start a case, not yet started, and Gas is killed without leaving the app first | Nothing new: 1 case page, 139 log entries, 138 receipts, as before | The same; the typed text is gone | Consistent, exit 0 |
| 2. On the first write of the log after Log case | The case is in the log once (139 to 140 entries); its page still says Planned | The log is unchanged; the page is marked logged by the repair at launch (S-252) | No duplicate, exit 0 |
| 3. As the mock received Submit | The case is saved as submitted; the mock has one more submit | The same; the filing screen says "Submitted · awaiting confirmation" with Check again, no Submit; no second submit | No duplicate, exit 0 |

By hand, not with the script (S-346): type "62M quillen lap chole", go to the Home Screen, swipe Gas away, reopen. A cleaned
copy is back: the field reads "62M [NAME] lap chole" with "Kept from" and the time. After Cancel and Discard it is empty.
Two lines, "7:30a Stone knee scope" and "8:30a Power L shoulder", are a board and are never kept.

The 21 Dec 2026 run by hand had the same stored results; its page in kill point 2 stayed Planned because the S-252 repair
did not exist yet.

**After the move to one record per case (S-349), 23 Dec 2026, iPhone SE simulator, iOS 26.2, development build.** All three
exit 0. The script now expects a case on the records to be saved whole.

| Killed when | At the kill | After reopening |
|---|---|---|
| 1. A note is typed, not yet started | Nothing new: 1 case page, 139 log entries, 138 receipts | The same |
| 2. On the first write after Log case | The case is in the log once (140) and its page is marked logged, in the same write | The same |
| 3. As the mock received Submit | Saved as submitted; the mock has 1 submit | The same; still 1 submit |

**Again on commit d5633444, 23 Dec 2026, evening, the same simulator.** All three exit 0, every line OK: 1. nothing new
stored; 2. the case in the log once (139 to 140), its page marked logged in the same write; 3. saved as submitted, the mock's
submits 4 to 5 and still 5 after reopening. The reopened case offered only Check again, left ACGME's entry form blank, and
read Filed after the list was read.

The move itself, on a simulator of its own (iPhone 17 Pro size): the old stores were laid down, the new build opened and
Gas killed at a chosen or random number of storage files, one time in three killed twice. 42 kills in all: 15 with 139 log
entries and 40 pages, 15 with 1,000 and 300, 12 with 1,000 and 1,000. After reopening, each had every case, page and
receipt once, nothing unreadable and the old stores unchanged. Delete, Restore, a batch and a restored backup are killed at
every storage step in the tests (tests/case-change.test.ts, tests/case-records.test.ts), not on the simulator.

## The update from the TestFlight build (U8.1), 23 Dec 2026

iPhone SE simulator, iOS 26.2, development build. The code of the build on TestFlight (commit 543a38f) ran first and made its
own stored data; then today's code opened on the same phone (`scratch/ultracode/s8/upgrade-kill.py`, synthetic cases).

| What | Before | After the update |
|---|---|---|
| Log entries | 45 | 45, no field changed |
| Case pages | 32 | 32, no field changed |
| Filing receipts | 19 | 19 |
| Cases in Trash | 6 | 6 |
| Gas killed at four points of the move, then opened again | 58 records | 58, the same, 4 of 4 |

**Again on commit d5633444, 23 Dec 2026, evening:** killed after 1, 25, 60 and 60 new files; the old lists were whole each time, and
the next launch had 58 of 58 cases, the same as this build's own undisturbed update (`upgrade-kill.py --fresh`, exit 0). Against the
result saved in the afternoon two cases read otherwise, as they should since S-586: two cases the old build had put
in Trash while their pages still said "logged" (its delete stopped half way) now have the delete finished: the page is kept and no
longer says logged.

The same proof with backup files instead of the update (a new phone, both files, either order, refused writes) runs in the
tests (`expo/tests/old-backups-s585.test.ts`); it found S-585 to S-589 and S-595 to S-598. Not proven: a real phone, and a
phone whose storage is really full. An older build must not be installed over a newer one: it does not read the new records.
