# Which motion engine does Gas ship? How to measure it on your phone

Written 31 Dec 2026, checked against commit 95956b0e. File and line stand in brackets after each claim. Nothing here has been
tried on a phone yet, and no update has ever been published for Gas.

**What this decides.** Gas has two motion engines, the code that draws movement.
- `legacy`: today's engine. Gas ships on it unless you choose otherwise. It is a complete product.
- `reanimated`: the newer engine. It can move the layout and follow a finger without waiting for Gas's own code (`ops/prompts/CRAFT-PROGRAM.md:226-227`), but there is more code to load.

**The rule you approved** (`ops/prompts/CRAFT-PROGRAM.md:232-243`; decision D-133, `ops/DECISIONS.md:146`). `reanimated` ships only if all four hold:

| | Limit, `reanimated` compared with `legacy` | Who measures |
|---|---|---|
| Launch time | at most 100 ms slower | you, on the phone |
| Memory | at most 25 MB more | you, on the phone |
| Code size | at most 1.2 MB more | the session, on the Mac |
| Full check (13 automatic parts) | green on both | the session, on the Mac |

One "no" means `legacy` stays. If you do nothing, `legacy` stays.

**Your part:** two commands on the Mac, and 11 launches of Gas after each. I estimate 10 minutes of phone time per engine.

---

## 1. What is not possible before Build A

"Build" is the app you install through TestFlight. "Update" is new code sent to a build you already have.
Build A is the next big build, made after session K1.

- **No verdict.** The plan compares two updates on Build A (`CRAFT-PROGRAM.md:237-238`).
- **No update to an earlier build.** The project's rule is to publish nothing for the build before A (`ops/OWNER-REVIEW.md:262`).
  One reason: after a crash, a tester build can send part of an error's text to Expo. That fault (row S-821) must close in K1 first.
- **No verdict from simulators.** They swing too much. On the iPhone 17 Pro simulator, `reanimated` was 131 ms slower in one set of ten
  (1,264 against 1,133), and a second set went the other way (row T-C3.1 in `ops/LEDGER.md`).
- **No verdict from "Gas (dev)" on this Mac.** Builds made on the Mac cannot receive updates (`ops/guides/TESTFLIGHT-LOOP.md:89-92`).

**What can be done now:** code size and the full check. Both pass at commit 219a302a (section 6). They must be repeated on the final commit.

**What you can practise now:** if you make a build from today's `main` for your own phone, it already shows the launch times. That tests the readout, not the engines.

---

## 2. What the session prepares

The session publishes nothing.

1. **Build A is on the phone and on the same runtime string as `main`.** This string (now `2.0.0-n2`, `expo/app.json:76`) says which updates a build accepts.
   If K1 changes the iPhone part, the string goes up, and Build A must be made after that.
2. **Use a separate copy of the project, on `main`, that nobody else touches until the measuring is over.** The publish command stops if the commit or any file
   changed (`scripts/testflight.py:200-204`). Session K2 is planned for this same pause (`CRAFT-PROGRAM.md:517-521`), so it must not work in that copy.
3. **Prepare both updates from that one commit, one after the other:**

   ```bash
   python3 scripts/testflight.py update --engine legacy
   python3 scripts/testflight.py update --engine reanimated
   ```

   Each run does the full check, the offline crisis check and the export, and reads the engine back from the exported code
   (`testflight.py:166-182`). The full check alone took about 15 minutes per engine in the last gate (r17 logs). Each run then prints one publish command and stops.
4. **Save both printed commands word for word.** They are only printed, not stored. Do not run step 3 again for the same engine afterwards:
   it deletes the export that the first command points to (`testflight.py:162-163`).
5. **Measure the code size** of the two exports with the command in section 6, and fill in that table.
6. **Give the owner:** the two commands named L and R, the commit's first seven characters, and the runtime string.

---

## 3. Before you start

On the Mac:
- [ ] Sign in to Expo: `eas login`. Sign out when all measuring is over: `eas logout`.
- [ ] Once, before your first update ever, run `eas env:list production` in the `expo` folder of the copy. It must not list `APP_VARIANT`,
      `EAS_BUILD_PROFILE`, `EAS_BUILD_GIT_COMMIT_HASH` or any name starting `EXPO_PUBLIC_`. If it does, stop and tell the session (`TESTFLIGHT-LOOP.md:124-127`).

On the phone:
- [ ] Export a full backup from Gas.
- [ ] No case in the room, no filing under way. An update starts at the next fresh start of Gas, whatever you are doing (row S-823).
- [ ] No one else has Build A yet, or they know: an update reaches every phone with that build.
- [ ] Gas opens on **Today**. If you use Gas as a Planner it opens on Plan (`expo/content/useModes.ts:71-75`), and those launches are not counted
      (`expo/services/launchReadout.ts:47`). Change "How you use Gas" in Preferences, under "You: role, use…", first (`about.tsx:264`).
- [ ] **App lock on**, as it is by default (`expo/content/appLock.ts:16`), and the same for both engines. The app never mixes locked and unlocked launches.
- [ ] On Wi-Fi, Low Power Mode off, phone not hot. Change no phone or Gas setting until both sets are done.

**Where the numbers are:** Today → scroll to the bottom → **Preferences, backups & about** → open **About Gas: version and image credits**
(`expo/app/(tabs)/today/index.tsx:746`, `about.tsx:708-720`). You do not need to unlock. Other papers call this place "About this build".

You will see lines like these (invented numbers):

> Version 2.0.0 · commit abc1234 · testflight build · gas-dev
> Running the update 1a2b3c4d · runtime 2.0.0-n2 · motion legacy
> update 1a2b3c4d, legacy motion, locked · 10 launches · first frame 900 ms · layout 650 ms · memory 101.5 MB

**Which engine is running?** The word after "motion". It comes from the running code itself, not from a setting (`expo/components/ui/Motion.tsx:51`).

---

## 4. The steps

### Set 1: `legacy`

**Publish**
1. On the Mac, paste command L in Terminal. It starts with `(cd` and ends with `)`. Never type an `eas update` command yourself.
2. Write down the first eight characters of "iOS update ID" in the answer. If it prints "Run update again", nothing was published: stop and tell the session.

**Get it onto the phone**

3. Force-quit Gas: swipe up from the bottom and hold, then swipe Gas away.
4. Open Gas. Leave it open for one minute. This launch still runs the old code and downloads the new code.
5. Force-quit. Open Gas again. **Touch nothing for 8 seconds.**
6. Open About Gas. Check three things: the update's eight characters match, the commit matches, and it says **motion legacy**.
   If it still shows the old code, repeat 3 to 5.
   The line for this update should say "1 launch".

**Ten launches**

7. Force-quit Gas. Wait about 10 seconds.
8. Open Gas from its icon. **Touch nothing for 8 seconds, not even Unlock.** Gas reads the memory 5 seconds after it opens and only then keeps the launch
   (`launchReadout.ts:43-57`).
9. Do 7 and 8 ten times in all.
10. Still in the tenth launch, open About Gas. Find the line with this update's eight characters. It must say **10 launches**. If it says fewer, do that many more.
11. Write "first frame", "layout" and "memory" in the table. Take a screenshot.

You make 11 launches because Gas keeps only the last 10 of each kind (`expo/utils/launchTimes.ts:24`). So the very first start of the new code drops out.
You do no sums: each number is already the median, the middle value of the ten.

### Set 2: `reanimated`

Do steps 1 to 11 again with command R. In step 6 it must say **motion reanimated**. Do it on the same day, with the same settings.

The launches already on the phone from the built-in code do not count. Both engines must arrive as updates, so that the comparison is fair.

### If the launch difference is more than 50 ms, in either direction

Do a second pair: command L again, 11 launches; command R again, 11 launches. Each publish gets a new ID and so its own line in About Gas.
Pasting a command twice is allowed by its own checks, but has not been tried.

The plan asks for one pair; the lead accepted a second one on 31 Dec 2026. The earlier tests advised taking turns between the engines
(`ops/spikes/c0b/S1.md:80`, `ops/OWNER-REVIEW.md:238`), because one set can be off by chance. Rule: `reanimated` must pass in both pairs.

---

## 5. Table to fill in

Date: ________  iPhone model: ________  iOS: ________  Commit: ________  Runtime: ________  App lock: on / off

| Set | Engine shown | Update (8 characters) | Launches | **First frame, ms** | Layout, ms | **Memory, MB** |
|---|---|---|---|---|---|---|
| 1 | legacy | | | | | |
| 2 | reanimated | | | | | |
| 3 (if needed) | legacy | | | | | |
| 4 (if needed) | reanimated | | | | | |

| Question | Sum | Result | Limit | Pass? |
|---|---|---|---|---|
| Launch | set 2 first frame − set 1 first frame | ____ ms | at most +100 | |
| Memory | set 2 memory − set 1 memory | ____ MB | at most +25 | |
| Launch, second pair | set 4 − set 3 | ____ ms | at most +100 | |
| Memory, second pair | set 4 − set 3 | ____ MB | at most +25 | |

Use **first frame** for the verdict. The code defines launch that way (`launchTimes.ts:2-3`). "Layout" is an earlier moment, kept as a second look.

**What the launch time does not tell you.** The clock stops a little early. On simulators it stopped 47 to 54 ms before the start picture was gone, and
233 to 260 ms before on three slow starts (row S-888, point 18). That is good enough to compare two engines on one phone. Do not quote it as "Gas opens in x ms".

---

## 6. The session's two numbers

Run in the copy, with the commit's short name in place of `<commit>`. The last line of each answer gives the bytes.

```bash
node scripts/engine-check.js scratch/updates/<commit>-legacy/export legacy
node scripts/engine-check.js scratch/updates/<commit>-reanimated/export reanimated
```

| | `legacy` | `reanimated` | Difference | Limit | Pass? |
|---|---|---|---|---|---|
| Code size today, commit 219a302a (gate r17) | 13,509,756 bytes | 14,598,904 bytes | +1,089,148 | 1,200,000 | yes, 110,852 to spare |
| Code size, final commit | | | | 1,200,000 | |
| Full check today, commit 219a302a (gate r17) | 13 of 13 | 13 of 13 | | green on both | yes |
| Full check, final commit | | | | green on both | |

Sources: `ios.log` and `summary.txt` in `scratch/ultracode/c3/gate/r17-legacy` and `r17-reanimated`.
The limit is read as "compared with `legacy`". That is the default of an open question to you, GAS2-C0B-2 (`ops/OWNER-REVIEW.md:172`).

---

## 7. After the measuring

**All four pass.** Send the table to the session. The first round of session C4 makes `reanimated` the default and records your numbers
(`CRAFT-PROGRAM.md:241-243`). Your phone can stay on it.

**One fails, or you do not like how it feels.** Go back to `legacy`:
1. Paste command L again on the Mac. The newest published update wins on the phone, so `legacy` must be published last.
2. Do steps 3 to 6 of section 4. About Gas must say **motion legacy**.

Three things that do not take you back:
- **Doing nothing.** The phone stays on the last update, which is `reanimated`.
- **Deleting and reinstalling Gas.** It starts on the built-in `legacy` code, then downloads the newest update again. Deleting also removes your cases from the phone.
- **Any "roll back" command of `eas`.** The project's rule is to run only the printed command (`TESTFLIGHT-LOOP.md:85-88`).

**If something looks wrong**

| You see | It means | Do |
|---|---|---|
| "first frame not measured" on every launch | The phone did not give the start time, or more than 20 seconds had passed | Stop and send a screenshot. The readout has never run on a phone |
| One slow launch | iOS was busy, or had started Gas before you tapped | Nothing: the median ignores one odd value |
| A launch is not counted | Gas was closed too early, or opened on another page | Do one more |
| The old code after two openings | The download had not finished, or the runtime strings differ | Repeat steps 3 to 5 once; then compare the runtime in About Gas with the session's |
| Gas will not open on `reanimated` | A fail, whatever the numbers say | Publish command L, open Gas a few times on Wi-Fi, and do not delete the app |

---

## 8. For the lead: three points found while checking

1. **A pass does not stick by itself in the update script.** `update` without `--engine` always means `legacy` (`scripts/testflight.py:234`), and that beats the
   value in `eas.json` (`testflight.py:173`). After a pass, C4 must change this default too, or the next ordinary update puts the phone back on `legacy`.
2. **If the owner chooses that updates wait while a case is in the room** (S-823) and that goes into Build A, steps 3 to 6 of section 4 must be read again against the new code.
3. **The plan says launch ends at Today's first layout** (`CRAFT-PROGRAM.md:236`); **the code says the first frame after it.** This file follows the code. Say so when the verdict is recorded.

Checked by reading the code named above, the installed `expo-updates` (the newest update wins:
`expo/node_modules/expo-updates/ios/EXUpdates/SelectionPolicy/LauncherSelectionPolicyFilterAware.swift`) and the installed `eas` tool, version 28.5.0.
Also run: `tests/launch-readout.test.ts` with `tests/updates-config.test.ts` (17 of 17) and `scripts/test_testflight.py` (28 of 28, with a stand-in for `eas`).
Not checked: anything on a phone, any `eas` command, and whether this Mac is signed in to Expo.
