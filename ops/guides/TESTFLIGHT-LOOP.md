# Test Gas between sessions, and send what you see

| Way | What it shows | Time per look | When |
|---|---|---|---|
| Web preview on the Mac | Every screen in a browser at phone size. Not vibration, sharing, Siri or how big things feel | 2 to 5 min | After any session |
| Dev build "Gas (dev)", on the iPhone or in the Simulator | The real iOS app with today's code from the Mac | 2 min after a one-time build | After any session |
| TestFlight | The build other people get, no Mac needed | 30 to 60 min, mostly waiting | When a session's last message says so; before you show Gas to anyone; at least every 90 days, when a build expires |

Each session's last message says which of these is worth it and which screens to look at. What to check on the phone:
`ops/guides/PHONE-PACK.md`.

## TestFlight, from any Terminal window

Needs access to the GitHub repository, Python 3, Node 22.23.5 and the EAS CLI. Use `eas login` for each build or update and
`eas logout` when finished, including after an error (D-165). Only step 2 needs the Supabase CLI and `supabase login`.

**1. Get a clean copy of main and check it.** It uses its own folder and refuses to overwrite changes. Stop if it fails.

```bash
(
  set -e
  app="$HOME/Developer/Gas-TestFlight"
  url=https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP.git
  mkdir -p "$HOME/Developer"
  if [ ! -e "$app" ]; then git clone --branch main "$url" "$app"; fi
  cd "$app"
  [ "$(git remote get-url origin)" = "$url" ] && [ "$(git branch --show-current)" = main ] || { echo "Expected the Gas repository on main."; exit 1; }
  changes=$(git status --porcelain --untracked-files=all)
  if [ -n "$changes" ]; then
    printf '%s\n' "$changes"
    echo "Stop here. See the existing checkout instructions below."
    exit 1
  fi
  git pull --ff-only origin main
  test "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" || { echo "Local main differs from GitHub."; exit 1; }
  python3 scripts/testflight.py check
)
```

**2. Skip the test server update while D-166 is in effect.** Once the owner lifts the hold, deploy to gas-dev only if case-build changed.

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" deploy
```

Check that the project shown is gas-dev (`ahcrfvhhxblbvpfqkjov`), then look for the new deployment in Supabase, Edge Functions,
case-build. A Docker warning alone is no failure. A missing entrypoint or HTTP 400 is: stop, and keep the text without secrets.

**3. Build, and send it to TestFlight**

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" build
```

The script installs the locked packages, runs the checks and starts the cloud build (15 to 30 min). Sign out with
`eas logout` when the command finishes. Apple needs 10 to 30 min
more and sends you an email. Anything native, and any new surface outside the app, needs this step.
Testflight-profile builds are never submitted for App Store review: they use gas-dev, and Preferences → About Gas shows
"testflight build · gas-dev" on them. Only a production-profile build, which uses gas-prod (D-68), goes to App Store review;
its command is written here by unit C15.4.

**4. Install and look.** TestFlight, Gas, Update. Today → Preferences → About Gas shows the version, the commit and the profile;
the commit is the one in the session's last message. The first time: App Store Connect, Gas, TestFlight, Internal Testing, make a group with
yourself and turn on automatic distribution.

**5. Between builds: an update over the air, JavaScript only.** Run block 1 first, then:

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" update
```

It works from a clean `main` only, runs the whole gate and the offline crisis check, exports the bundle, checks that export (no
mock ACGME address; the motion engine is `legacy`, or the one named with `--engine`) and prints one command. **It publishes
nothing.** The printed command publishes exactly that export to the `testflight` channel, and refuses if the commit, the folder or the
bundle changed since. Run `eas logout` after the update. On the phone, force-quit Gas, open it, leave it open a minute on Wi-Fi, force-quit, open again. About Gas then
shows the update's commit (never tried on a phone yet: item 462 of the phone pack).

## Updates: the rule

Decisions D-128, D-142 and D-150.

- **Only you publish.** A session prepares the export and says what it holds. Run only the command the helper prints, never an `eas update`
  you type yourself: the printed one carries `EAS_BUILD_PROFILE=testflight`. Without it `eas update` and `eas update:roll-back-to-embedded`
  stop and advise adding `updates.url` by hand. Never do that: the address is kept out of every other build on purpose.
- **The `testflight` channel only.** Builds that EAS makes with the `testflight` or `development` profile can take updates. Every other build
  has them off and holds no address: `production`, a preview, a simulator build, anything built on the Mac (`expo/app.config.ts`;
  `expo/tests/updates-config.test.ts`).
- **A testflight build is signed for the store too** and stands in the same App Store Connect record. Nothing in it stops it being chosen
  for review. Before Submit for Review do item 463 of the phone pack.
- **What may go out:** a whole session's JavaScript, when it made no native change (no package, `app.json`, `app.config.ts`, `eas.json` build
  profile or local module), its END gate is green and the runtime string is unchanged. Never a new surface outside the app (a widget,
  Live Activity, shortcut, quick action, document or share type): those come with a build.
- **The runtime string** (`runtimeVersion` in `expo/app.json`) is set by hand. The lead raises it in the same commit as any native change; a build
  loads only updates with its own string. `expo/tests/runtime-version.test.ts` fails when a build's ingredients change without it. `npm audit fix`
  moves packages, so it raises the string too. `ops/BATON.md` names each build's string. Publish nothing for a string that no build of yours has.
- **When an update is taken (D-150).** Only at a start of Gas with no case In room, nothing being filed and no crisis event running, as Gas
  was last left. `expo/services/updateHold.ts` looks for an update when Gas opens or comes back, at most every 30 minutes, only in front and with
  nothing under way; it holds one back while a case is under way and never reloads Gas. "About Gas" says whether an update waits and why.
  Builds before runtime `2.0.0-n3` take a downloaded update at any cold start.
- **Rolling back:** `eas update:roll-back-to-embedded` does nothing on builds from `2.0.0-n3` on. Replace a broken update with a new, good one.
  An update that fails before its first screen closes Gas once; the next opening runs the bundle inside the build. So open each update twice on
  your own phone before testers get it.
- **Unsigned.** Signing needs a paid Expo plan. Until then these can change the code on testers' phones: whoever can sign in to the
  Expo account, any program on this Mac while `eas login` holds, an access token of the account, and a network whose certificate the phone trusts.
  Keep two-factor sign-in on. Run `eas logout` after every build or update (D-165, S-825).
- **An update that adds a stored field is never rolled back,** only fixed forward: an older bundle may not read the newer data. Fix it on `main`
  and publish again. Once an update has drawn its first screen, only a reinstall brings the built-in bundle back.
- **The store channel is closed.** If a later decision opens it: fixes, copy, layout and sourced corrections only (App Review Guideline
  2.5.2; Apple Developer Program License Agreement 3.3.1(B)).
- **The EAS environment.** The printed command names `production`, as the testflight build does. Variables stored there replace the ones in the
  command. Once, before the first update, run `eas env:list production` in `expo/`: it must show no `APP_VARIANT`, `EAS_BUILD_PROFILE`,
  `EAS_BUILD_GIT_COMMIT_HASH` or `EXPO_PUBLIC_` name.
- **What a tester build sends when it checks,** when Gas opens or comes back and nothing is under way, at most every 30 minutes, to Expo's server: runtime string, platform, channel, a random
  installation id (kept on the phone and in its backup), the ids of its bundles and of any that failed, headers the server asked for, and nothing of
  a fatal error's words (S-821, checked on a simulator). Expo sees the IP address, iOS version and language, as with any
  request. No case field is sent.

## Web preview and dev build

**During K1 recovery**, the unfinished work is on the lead branch. To preview it on this Mac with the installed
dependencies, run the block below. It checks the branch and prints the commit before starting the local preview.
Use synthetic cases. Leave filing to the local mock tests.

```bash
cd "$HOME/Developer/Gas-TestFlight" &&
  test "$(git branch --show-current)" = claude/craft-k1-lead &&
  git log -1 --format=%h &&
  cd expo && npx expo start --web --localhost
```

**After the session reaches main**, start from the newest main. Check the printed commit against the handoff.

```bash
cd "$HOME/Developer/Gas-TestFlight" && git checkout main && git pull && cd expo && npm ci && git log -1 --format=%h
```

**Web:** `npx expo start --web`, then http://localhost:8081. For phone size in Safari: Settings, Advanced, "Show features for web
developers"; then Develop, Enter Responsive Design Mode.

**Gas (dev) on the iPhone.** It has its own bundle ID and installs beside the TestFlight app. Once: `eas device:create`, open its link on
the phone, then `eas build --platform ios --profile development` and open the install link; turn on Settings, Privacy & Security, Developer
Mode. Each time, phone and Mac on one Wi-Fi: `npx expo start --dev-client`, then open Gas (dev). Build again only when a session says
"native change".

**Gas (dev) in the Simulator** (needs Xcode): `eas build --platform ios --profile simulator`, then `eas build:run --platform ios --latest`; or on the
Mac, with CocoaPods, `APP_VARIANT=development npx expo run:ios`. Then `npx expo start --dev-client` and press `i`. Cmd+S saves a picture.

## Send what you see

On the phone: the GitHub app, the Gas repository, Issues, New, **App feedback**. On the Mac:
https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/issues/new/choose

One finding per issue, with the build's commit, the screen and a picture. Invented data only (D-07). For many at once, keep a note
and paste it into the next session. TestFlight's own "Send Beta Feedback" goes where sessions cannot read it. A session makes a
ledger row of each issue, and closes the issue with the commit that fixed it.

## If the first block says "Local changes found"

Set `gas_dir` to the folder it prints, then look:

```bash
git -C "${gas_dir:?Set gas_dir to the TestFlight folder first}" status --short --untracked-files=all
```

**Only these two files** (the Supabase CLI makes them; older copies did not ignore them):

```text
?? supabase/.temp/cli-latest
?? supabase/.temp/linked-project.json
```

```bash
(
  set -e
  cd "${gas_dir:?Set gas_dir to the TestFlight folder first}"
  printf '\n/supabase/.temp/cli-latest\n/supabase/.temp/linked-project.json\n' >> .git/info/exclude
  python3 scripts/testflight.py build
)
```

**Anything else:** leave that folder alone and build from a second copy. For it, use `python3 "$gas_dir/scripts/testflight.py"` with `deploy`,
`build` or `update`.

```bash
gas_dir=$(mktemp -d "$HOME/GasTestFlight.XXXXXX") &&
git clone --depth 1 --branch main https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP.git "$gas_dir" &&
python3 "$gas_dir/scripts/testflight.py" check
```

## If something fails

| You see | Do |
|---|---|
| `npm ci` fails | Check Node 22 (`node -v`); paste the error into the next session |
| A build fails | Open the link EAS printed, copy the first red error, paste it. Do not start a second build if EAS accepted the first |
| The build never shows in TestFlight | App Store Connect, TestFlight: Apple may be asking the export question, or still at work |
| "Gas (dev)" shows an error screen | `npx expo start --dev-client` must run, and the phone be on the same Wi-Fi |
| About Gas shows an old commit, or "commit not recorded" | The build is older than your copy: build again from `main` |
| A phone takes no update | Its build has another runtime string, or is from before 24 December 2026 and has no update module |
| An update broke Gas on a phone | Fix on `main`, step 5, publish. Only a reinstall brings back the built-in bundle; it also deletes the cases, so back up first |
| `eas update` says "Cannot automatically write to dynamic config" | It was typed without the helper's variables. Change nothing; use step 5's printed command |
