# Smoke tests on the simulator

Seven short flows that say a build is worth testing, and the kill tests that say an interruption costs nothing. Rows S-014, L-06.
Development build, synthetic demo cases and the mock ACGME server only: never a Release or TestFlight build, never a phone signed in to
ACGME (D-13).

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

**Last results,** 23 December 2026, iPhone SE simulator, iOS 26.2, commit d5633444: 7 of 7 flows reached their end state, by hand; the three
kill tests below exit 0. S-014 stays open until the seven files have run in Maestro (not on this Mac) and flow 1 has run once on an iPad in
compatibility mode.

## Kill tests (L-06, S-345)

Kill Gas at the worst moment, read what is stored, reopen and read again. Needs Metro with the mock (Set up, step 1). `U` is the simulator's id:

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

| Killed when | Expected, at the kill and after reopening |
|---|---|
| 1. A note is typed, not yet started | Nothing new is stored |
| 2. On the first write after Log case | The case is in the log once and its page is marked logged, in the same write |
| 3. As the mock received Submit | Saved as submitted; the mock has one submit and still one after reopening; Gas offers Check again, no Submit |

By hand (S-346): type "62M quillen lap chole", go to the Home Screen, swipe Gas away, reopen. The field reads "62M [NAME] lap chole" with
"Kept from" and the time; after Cancel and Discard it is empty. Two lines such as "7:30a Stone knee scope" and "8:30a Power L shoulder"
are a board and are never kept.

**Updating from an old build** was proved on the simulator from commit 543a38f, also with kills during the move (45 log entries, 32 pages, 19
receipts, 6 in Trash, no field changed); backup files are proved in `expo/tests/old-backups-s585.test.ts`. Not proved: a real phone, and a phone whose storage is
full. **An older build must not be installed over a newer one:** it does not read the new records.

## Pictures that need taps

Links open most screens for the native pictures; these five states need taps, on the demo scene, once per size and in light and dark:

1. Log, Progress chosen.
2. The Ready to log sheet over the case Lap chole. Close it with Close; do not press Log case.
3. Today, "1 case is ready to file": the File page. First read "ACGME host: mock" in About Gas. Press nothing on the web page.
4. Tools, Apfel: Female Yes, History No, Nonsmoker Yes, Opioids Yes: 3 of 4, about 60%.
5. Older Clinical calculators, Fluids: opens with 70 kg and 8 h; type nothing.

For the largest text, set the text size first, then relaunch, load the scene and unlock. Take the dark picture of the same state without
tapping again, 5 seconds after the change: at 2 seconds an open sheet can still be drawn light. On iOS 27.2 set the Face ID enrolment
after the first launch if the match does not unlock.
