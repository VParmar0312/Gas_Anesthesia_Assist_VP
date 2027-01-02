# Which motion engine does Gas ship? Measure it on Build A

`legacy` is today's engine and a complete product. `reanimated` is the newer one: it can move the layout and follow a finger
without waiting for Gas's own code, but there is more code to load. It ships only if all four hold (D-133, `CRAFT-PROGRAM.md` section 3.4).
One "no", or no measuring, means `legacy` stays. Delete this paper when the verdict stands in `ops/DECISIONS.md`.

| `reanimated` against `legacy` | Limit | Who |
|---|---|---|
| Launch time | at most 100 ms slower | owner, on the phone |
| Memory | at most 25 MB more | owner, on the phone |
| Code size | at most 1,200,000 bytes more | session, on the Mac |
| Full check, 13 parts | green on both | session, on the Mac |

The owner's part: two commands and 11 launches after each, about 10 minutes of phone time per engine. It needs Build A: earlier builds get no
update, and simulators swing too much (row T-C3.1: +131 ms in one set of ten, the other way in the next).

## The session prepares

1. A separate copy of `main` that nobody touches until the measuring is over. The publish command stops if a file changed.
2. From that one commit, one after the other (about 15 minutes each):

   ```bash
   python3 scripts/testflight.py update --engine legacy
   python3 scripts/testflight.py update --engine reanimated
   ```

3. Save both printed commands word for word, as L and R. Do not run step 2 again: it deletes the export that the first command needs.
4. The code size, from the last line of each: `node scripts/engine-check.js scratch/updates/<commit>-<engine>/export <engine>`.
   At commit 219a302a: 13,509,756 and 14,598,904 bytes, +1,089,148, within the limit; the full check 13 of 13 on both. Repeat both on
   the final commit.
5. Give the owner L, R, the commit's first seven characters and the runtime string.

## Before you start

- On the Mac, follow the one-time environment check in `ops/guides/TESTFLIGHT-LOOP.md`, "Updates: the rule".
  Run `eas login` before each update command and `eas logout` immediately afterward, even on error.
  This applies to L, R and any return to L (D-165).
- Phone: a full backup saved; no case in the room; nobody else on Build A without knowing. On Wi-Fi, Low Power Mode off, phone not hot.
- Gas opens on Today (a Planner opens on Plan, and those launches do not count). App lock on, the same for both engines. Change no setting between.
- The numbers: Today → Preferences → About Gas. "motion" names the engine that runs.

## The steps

1. Mac: paste command L. Write down the first eight characters of "iOS update ID". "Run update again" means nothing was published: stop.
2. Phone: force-quit Gas, open it, leave it open one minute, force-quit, open it again and **touch nothing for 8 seconds**.
3. About Gas: the eight characters and the commit match, and it says **motion legacy**. If not, repeat step 2 once, then compare the runtime strings.
4. Force-quit, wait 10 seconds, open from the icon, touch nothing for 8 seconds, not even Unlock. Ten times. (Gas keeps the last 10 launches, so
   the first start of new code drops out.)
5. About Gas: this update's line says **10 launches**; if fewer, do more. Write its numbers down and take a screenshot. They are already medians.
6. The same with command R, the same day: **motion reanimated**.
7. If the launch times differ by more than 50 ms either way, do a second pair, L then R. `reanimated` must pass in both.

iPhone model, iOS, commit, runtime, lock: ________

| Set | Engine | Update | Launches | First frame, ms | Layout, ms | Memory, MB |
|---|---|---|---|---|---|---|
| 1 | legacy | | | | | |
| 2 | reanimated | | | | | |
| 3, 4 if needed | | | | | | |

Launch = first frame of set 2 minus set 1, at most +100. Memory at most +25. The clock stops 47 to 260 ms before the start picture is gone,
so the number compares two engines on one phone; do not quote it as "Gas opens in x ms".

## Afterwards

- **All pass:** send the table. The first round of session C4 makes `reanimated` the default.
- **One fails, or it feels wrong:** paste command L again and do steps 2 and 3: the newest published update wins. Doing nothing leaves the phone on
  `reanimated`. Reinstalling does not help and deletes your cases. Use no `eas` roll-back command.
- "First frame not measured" every time: stop, send a screenshot. One slow launch: ignore it. Gas will not open on `reanimated`: that is a
  fail; publish L, open Gas a few times on Wi-Fi, do not delete it.

## For the lead

- After a pass change the default in `scripts/testflight.py` too: `update` without `--engine` means `legacy` and beats `eas.json`.
- When updates wait for a quiet moment (D-150, row S-823), read steps 1 to 6 again against that code before Build A.
- The plan ends a launch at Today's first layout, the code at the first frame after it. This paper follows the code; say so with the verdict.
- Simulator, spike S1, 25 December 2026, `reanimated` minus `legacy`: launch +1 ms on the SE (724 against 723) and +28 ms on the 17 Pro (775.5 against
  747.5, 20 launches each); memory +8.75 and +8.35 MB; embedded code +1,082,986 bytes; web Today +168 ms at the median. Exported code in bytes:
  `today` 12,163,632, `legacy` 12,418,936, `reanimated` 13,343,936.
