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

Before flow 6, `curl -s http://127.0.0.1:8137/mock/state` gives the submit count; it must rise by exactly one.

## Results

| Date | Device and build | How | Result |
|---|---|---|---|
| 21 Dec 2026 | iPhone 17 Pro, iOS 26.2 simulator, development build | Each flow walked step by step with the simulator tool. Maestro is not installed on this Mac, so the YAML itself has not run | 6 of 6 reached their end state |
| 21 Dec 2026 | The same | Flow 7 by hand from Log and from Today, before and after the S-327 fix. The YAML has not run | Before: no log sheet, 2 of 2. After: the sheet opened, 4 of 4 |

S-014 stays open until the seven files have run with Maestro, and until flow 1 has run once on an iPad in compatibility mode.

## Kill tests (L-06)

Kill the app at the worst moment, reopen it, and compare what is stored. Simulator results, 21 Dec 2026, iPhone 17 Pro:

| Killed when | Stored after reopening | Verdict |
|---|---|---|
| A note is typed in Start a case, not yet started: type "62M quillen lap chole", go to the Home Screen, swipe Gas away, reopen | Since S-346 a cleaned copy: the field reads "62M [NAME] lap chole" with "Kept from" and the time. After Cancel and Discard it is empty. Two lines, "7:30a Stone knee scope" and "8:30a Power L shoulder", are a board and are never kept | Before S-346 the text was gone. Killed without leaving the app first, it still is |
| On the first storage write after Log case | The case is in the log once; its own page still said Planned. Logging it again kept one row | No duplicate; the page's word is row S-252 |
| As the mock received Submit | The case was already saved as submitted; Gas did not offer Submit again; the mock had 2 submits for 2 cases | No duplicate; that nothing on the Log tab says so is row S-253, and the way to the list is S-254 |
