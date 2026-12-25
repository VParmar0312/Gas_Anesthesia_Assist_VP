# Update Gas from any Mac Terminal window

Run these in order. Each block works from your home folder. The first block uses a separate folder for TestFlight,
leaves your working copy alone and refuses to overwrite local changes. Requires GitHub access, Python 3, Node 22.23.5,
the Supabase CLI and EAS CLI. Sign in with `supabase login` and `eas login` once.

**1. Get a clean copy of main and verify the function, app and target**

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

Confirm the commit and prompt version. Stop if this fails. A prompt ending in `~ %` means you started at home.
The old nested `cd "$(git rev-parse --show-toplevel)"` could fail there and still launch Supabase.

**2. Deploy only case-build to gas-dev**

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" deploy
```

If this exact function version already deployed successfully, continue with step 3. The target line printed by the helper describes your local files. Confirm deployment separately in the dashboard.

Confirm the project shown is gas-dev (`ahcrfvhhxblbvpfqkjov`). The helper selects the CLI's supported target flag
and runs from the repository root. The function authenticates requests internally. Check the success message and
the updated deployment in Supabase → Edge Functions → case-build. A Docker warning alone does not mean failure.
A missing entrypoint or HTTP 400 means deployment failed. Stop and keep the error text without secrets.

**3. Build and upload the iPhone app to TestFlight**

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" build
```

This installs the locked dependencies, runs checks and verifies the checkout again before EAS. It uploads to TestFlight, without submitting
for public review. Step 2 alone updates server behavior. A change to the app itself reaches a phone through this
build or, for JavaScript-only work on a build you already have, through an update you publish (step 5). Anything
native, and any new surface outside the app, needs this build.
Testflight-profile builds are never submitted for App Store review: they use gas-dev, and Preferences → About Gas
shows "testflight build · gas-dev" on them. Only a production-profile build, which uses gas-prod, goes to App Store
review.

**4. Install and verify** — after Apple processes the upload, update Gas in TestFlight. Check the commit in
Today → Preferences → build information. With a synthetic plan, verify local suggestions offline and, after
sign-in and consent, the server-backed flow online. Check the case, tools, checklist, log and filing queue.

**5. Between builds: an update over the air (JavaScript only)**

Run block 1 first: it puts this folder on the newest `main` and stops on local changes. Then:

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" update
```

It works from `main` only and refuses a checkout with changes. It runs the whole gate (`scripts/gate.sh`, 13 steps)
and the offline crisis check, exports the bundle with the testflight profile's variables and nothing else from your
shell, checks that same export (no mock ACGME origin; the motion engine asked for: `legacy`, or from craft unit C3.1
`--engine reanimated`) and prints one command. **It publishes nothing.** The printed command publishes exactly that
export, with no second bundling, to the `testflight` channel, and refuses if the commit, the checkout or the
bundle's bytes changed since the checks.

To take the update on the phone: force-quit Gas, open it, leave it open about a minute on Wi-Fi, force-quit it, open
it again. About this build then shows the update's commit. (How the module downloads and applies an update is read
from its code; it is first tried on a phone at `ops/TESTFLIGHT-REVIEW.md` item 462.)

**Updates: the rule** (craft program, session C0a step 3; D-128 and D-142):

- **Only you publish.** No session runs an `eas update` command; a session prepares the export and says what it
  holds. Never type an `eas update` command yourself: run only the one the helper prints. It carries
  `EAS_BUILD_PROFILE=testflight`; without that, `eas update` and `eas update:roll-back-to-embedded` stop with a
  configuration error and advise adding `updates.url` by hand. Never follow that advice: the address is kept out of
  every build but the tester builds on purpose.
- **The `testflight` channel only.** A build EAS makes with the `testflight` or `development` profile can receive
  updates. Every other build has updates switched off and holds no update address: the `production` profile, a
  preview, a simulator build, and anything built on the Mac (`expo/app.config.ts`;
  `expo/tests/updates-config.test.ts` reads the Expo.plist that prebuild writes).
- **A testflight build is signed for the store too,** and sits in the same App Store Connect record as a production
  build. Nothing in the binary stops it being chosen for review. Before Submit for Review, check the chosen build
  (`ops/TESTFLIGHT-REVIEW.md` item 463): About this build reads "production build", and its Expo.plist has updates
  off.
- **What may go out:** a whole session's JavaScript, when that session made no native change (no package, `app.json`,
  `app.config.ts`, `eas.json` build profile or local-module change), its END gate is green and the runtime string is
  unchanged.
- **The runtime string** (`runtimeVersion` in `expo/app.json`, now `2.0.0-n0`) is set by hand. The lead raises the
  number in the same commit as any native change, and a build loads only updates that carry its own string.
  `expo/tests/runtime-version.test.ts` fails when what a build is made of changes without it, and when a recorded
  entry is edited. An `npm audit fix` moves installed packages, so it raises the string and needs a new build before
  the next update. `ops/BATON.md` names each build's runtime string. Nothing is published for a string no build of
  yours has.
- **Never a new surface outside the app** over the air (a widget, a Live Activity, a shortcut, a quick action, a
  document or share type): those arrive with a build.
- **When an update is taken.** Gas's own code never reloads it, and a launch does not wait for the update check, so
  an update is taken only when Gas starts cold. iOS can end Gas in the background during a case; the next opening
  then runs an update that was downloaded earlier (ledger row S-823). So publish when no case is in the room on a
  tester's phone, and do not force-quit Gas mid-case to take one.
- **Unsigned until you decide.** Code signing for updates needs a paid Expo plan and is asked at the Build A pause.
  Until then these can change the JavaScript on testers' phones: whoever can sign in to the Expo account, any
  process on this Mac while `eas login` is in force (a coding session can run the command; only this rule stops
  it), an access token made for the account, and a network whose certificate the phone trusts. Keep two-factor
  sign-in on; `eas logout` after a build or a publish closes the second door (ledger row S-825).
- **An update that adds a stored field is never rolled back,** only fixed forward: an older bundle may not read the
  newer data. A broken update is fixed on `main` and published again with this step. Once an update has drawn its
  first screen the module does not return to the built-in bundle by itself; that comes back with a reinstall of the
  build.
- **The store channel is closed.** If a later decision opens it, it takes fixes, copy, layout and sourced corrections
  only (App Review Guideline 2.5.2; Apple Developer Program License Agreement 3.3.1(B)).
- **The EAS environment.** The command names `production`, the environment a testflight build itself uses.
  Variables stored on EAS for it replace the ones in the command when the config is read, so once, before the first
  update, run `eas env:list production` in `expo/`: it must show no `APP_VARIANT`, `EAS_BUILD_PROFILE`,
  `EAS_BUILD_GIT_COMMIT_HASH` or `EXPO_PUBLIC_` name.
- **What a tester build sends when it checks,** at each cold start, to Expo's update server: the runtime string, the
  platform, the channel, a random installation id made by Expo's client module (kept on the phone and in its
  backup), the ids of the bundles it holds and of any that failed to start, headers the server asked it to send
  back, and after a fatal error near start-up up to 1,024 characters of that error's text. Like any request it shows
  Expo the phone's IP address, iOS version and language. Downloads of an update's files carry the same id. No case
  field is sent on purpose; an error's text could quote one, which is ledger row S-821, open, placed in K1 round 1.

### Existing checkout stopped with “Local changes found”

Use the folder printed after the commit in the helper output. An older TestFlight clone might already be stored in
`$gas_dir`. In a new Terminal, set `gas_dir` to the full path printed by the helper. Check it first.

```bash
git -C "${gas_dir:?Set gas_dir to the TestFlight folder first}" status --short --untracked-files=all
```

After a deploy, older copies such as `543a38f` can show only these two untracked entries.

```text
?? supabase/.temp/cli-latest
?? supabase/.temp/linked-project.json
```

They are generated by the Supabase CLI. Updated copies ignore the project-local cache automatically. To finish
the same build from an older copy, run the following **only if those are the only changes**. It keeps both files
and excludes only those paths in that clone. If the deploy succeeded, there is no need to deploy again.

```bash
(
  set -e
  cd "${gas_dir:?Set gas_dir to the TestFlight folder first}"
  printf '\n/supabase/.temp/cli-latest\n/supabase/.temp/linked-project.json\n' >> .git/info/exclude
  python3 scripts/testflight.py build
)
```

If other changes are present, keep the working copy intact. To build a separate copy of the latest published
main from the same Terminal window, run this block, confirm the target, then use the printed folder for the
remaining steps. No local edits are copied.

```bash
gas_dir=$(mktemp -d "$HOME/GasTestFlight.XXXXXX") &&
git clone --depth 1 --branch main https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP.git "$gas_dir" &&
python3 "$gas_dir/scripts/testflight.py" check
```

For that temporary checkout, use `python3 "$gas_dir/scripts/testflight.py" deploy` if needed, then
`python3 "$gas_dir/scripts/testflight.py" build`. Stop on any failure. Do not run a second build if EAS already
accepted the first one.

---

# Testing Gas between sessions, and sending feedback

**For:** the owner. **Updated:** 24 Dec 2026 (step 5 and the update rule, craft session C0a); before that 12 Dec 2026.
For a release build follow steps 1–4 above (X-11).
Earlier: 6 Dec 2026 (68th run). **Rows:** B-03e–B-03h, R-04, M-09.

There are three ways to see the newest work, from fastest to most realistic. Use the fast ones often and TestFlight
now and then.

| Way | What it shows | Time per look | How often |
|---|---|---|---|
| **1. Web preview on the Mac** | All screens and content in a browser at phone size | 2–5 min | After every session |
| **2. Dev build: "Gas (dev)" on the iPhone or the Mac's iOS Simulator** | The real iOS app with today's code, updated live from the Mac | 2 min (after a one-time build) | After every session, or whenever you have 10 minutes |
| **3. TestFlight** | The exact App Store build, on the phone, no Mac needed | 30–60 min (mostly waiting) | About every 1–2 weeks, or when a session's final message says "TestFlight build recommended" |

Every session's final message now ends with **build advice**: whether a TestFlight build is worth it, or whether
the web preview or dev build is enough, and which screens to look at.

---

## Step 0. Find the folder on your Mac (once)

`~/path/to/…` in the earlier version of this guide was a placeholder, not a real folder. Find where your copy
actually is:

```bash
find ~ -maxdepth 4 -type d -name Gas_Anesthesia_Assist_VP 2>/dev/null
```

It prints a path such as `/Users/viren/Gas_Anesthesia_Assist_VP`. Use that path in every `cd` below. If it prints
nothing, make a fresh copy in a Developer folder:

```bash
mkdir -p ~/Developer && git clone https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP.git ~/Developer/Gas_Anesthesia_Assist_VP
```

The commands below assume `~/Developer/Gas_Anesthesia_Assist_VP`; replace it with your path if it differs.

**Switch that copy to `main` (once).** Your copy is on the old branch `claude/gas-2-0-plan-vpqc9l`, which is why
your first TestFlight build showed the 1 December app. Your EAS link commit is now on `main` as well, so nothing is
lost:

```bash
cd ~/Developer/Gas_Anesthesia_Assist_VP
```

```bash
git status
```

If `git status` says "nothing to commit", switch:

```bash
git checkout main && git pull
```

If it lists changed files, stop and paste the output into the next session. If the only changed files are `expo/app.json`, `expo/package.json` and `expo/package-lock.json` (left by an
earlier `eas` or `expo install` command; `main` already has the EAS project link), keep a copy and set them aside:

```bash
git stash push -m "local expo edits before update" && git stash show -p > ~/Desktop/gas-local-edits.diff
```

Then continue with `git checkout main && git pull`. Paste `~/Desktop/gas-local-edits.diff` into the next session if you
want it checked; `git stash pop` brings the edits back.

## Every time: get the newest code

```bash
cd ~/Developer/Gas_Anesthesia_Assist_VP && git checkout main && git pull && cd expo && npm ci
```

```bash
git log -1 --format=%h
```

The second command prints the commit, for example `037c362`. It should match the commit at the end of the session's
final message.

---

## Way 1. Web preview (no Xcode, seconds)

From the `expo` folder:

```bash
npx expo start --web
```

The browser opens the app at `http://localhost:8081`. To see it at phone size in Safari: Settings → Advanced → "Show
features for web developers", then Develop → Enter Responsive Design Mode → iPhone. Stop with Ctrl+C.

Good for: content, checklists, layout, navigation, calculators, the case log. Not the same as the phone for:
haptics, the iOS file picker, printing and sharing, Siri, and how big things feel under a thumb.

## Way 2. Dev build: the real app, updated live

The dev build is your own copy of Gas named **"Gas (dev)"** with its own bundle ID, so it installs **next to** the
TestFlight app instead of replacing it. Build it once, then each session only needs one command on the Mac.

### 2a. On the iPhone

Once (about 30 min, mostly waiting), from the `expo` folder:

```bash
eas device:create
```

Open the link it gives on the iPhone to register the phone. Then:

```bash
eas build --platform ios --profile development
```

Open the install link EAS prints on the iPhone. iOS asks you to turn on **Settings → Privacy & Security → Developer
Mode** and restart. The first time, EAS may ask to create the new `.dev` app identifier; say yes.

Each session (Mac and iPhone on the same Wi-Fi):

```bash
npx expo start --dev-client
```

Open "Gas (dev)" on the phone; it loads the code from the Mac (or scan the QR code in the terminal with the
camera). Code changes appear without reinstalling. **Rebuild only when a final message says "native change"** (a new
native module or an `app.json` change).

### 2b. In the Mac's iOS Simulator (needs Xcode)

Install **Xcode** from the Mac App Store once (large download). Then either:

- **Cloud build, no local compiling:**

  ```bash
  eas build --platform ios --profile simulator
  ```

  ```bash
  eas build:run --platform ios --latest
  ```

  The second command opens the Simulator and installs "Gas (dev)". Each session after that:
  `npx expo start --dev-client`, then press `i`.

- **Local build** (first build 10–20 min; needs CocoaPods: `brew install cocoapods`):

  ```bash
  APP_VARIANT=development npx expo run:ios
  ```

In the Simulator, Cmd+S saves a screenshot to the desktop for feedback.

## Way 3. TestFlight (the real release build)

**Once:** in App Store Connect → Gas → TestFlight → Internal Testing, create a group with yourself and turn on
automatic distribution; install the TestFlight app on the iPhone.

**Each time** (after "Every time: get the newest code"), from the `expo` folder:

```bash
eas build --platform ios --profile testflight --auto-submit-with-profile testflight
```

This is what `scripts/testflight.py build` runs. The `production` profile points at gas-prod (D-68) and is used only for the App Store release, after GAS2-PROD-2.

EAS numbers the build, builds it in the cloud and uploads it to Apple (15–30 min). Apple emails you when it has been
processed (10–30 min more). Then: TestFlight app → Gas → Update. Check **Today → Preferences, backups & about → About
this build**: it shows `Version 2.0.0 · commit 037c362 · testflight build · gas-dev`, matching the final message
(a build made with the `production` profile reads "production build").

When to do it: about every 1–2 weeks; when a final message says "TestFlight build recommended"; before showing the
app to an attending; and at least every 90 days (TestFlight builds expire). Never type an `eas update` command
yourself: run only the one that `python3 scripts/testflight.py update` prints, under the rule in step 5 above. A build made before 24 Dec 2026 (the last was commit 543a38f, 11 Dec) has no update module in it and cannot
receive one; neither can a build whose runtime string differs.

---

## Sending feedback: the GitHub "App feedback" form

Feedback goes in as GitHub issues, so every session reads it automatically at the start, turns each one into a
ledger row, and closes it with the commit that fixed it. You then see "fixed in abc1234" on the issue and can check
it in the next build.

**On the iPhone:** install the **GitHub** app → the Gas repository → Issues → New → **App feedback**. On the Mac:
https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/issues/new/choose

The form asks for:
- the build commit (from About this build, or `git log -1 --format=%h` for web or dev);
- where you saw it (TestFlight, dev build, Simulator, web);
- the screen ("Library → Cesarean section setup → Case checklist");
- the kind: bug, clinical content, design, or idea;
- how much it matters;
- what happened, and what you want instead;
- screenshots (paste them in).

**Tips:**
- One finding per issue, so each one is tracked and closed on its own.
- Screenshots on the iPhone: take one, tap the thumbnail to mark it up, then share it into the issue. Synthetic data
  only; the form has a required privacy box (D-07).
- To report a batch quickly, keep an Apple Note while testing and file the issues afterwards, or paste the note into
  the next session's prompt. Sessions treat pasted feedback the same way.
- TestFlight's own "Send Beta Feedback" goes to App Store Connect, which sessions cannot read; use the GitHub form
  instead.

**What a session does with it (AGENTS.md, R-04):**
1. It lists open `feedback` issues that you opened.
2. It adds a ledger row naming each issue.
3. It works the rows.
4. It comments the fixing commit and closes the issue.
5. Its final message lists what was fixed and gives the build advice.

---

## If something fails

| Symptom | What to do |
|---|---|
| `cd: no such file or directory` | Run the `find` command in Step 0 and use the path it prints |
| `git log -1` shows an older commit than the final message | `git checkout main && git pull`; if it is still older, tell the next session |
| `npm ci` fails | Check Node 22 (`node -v`); paste the error into the next session or a feedback issue |
| An EAS build fails | Open the build link EAS printed, copy the first red error, paste it into the next session |
| "Gas (dev)" opens but shows an error screen | Make sure `npx expo start --dev-client` is running and the phone is on the same Wi-Fi |
| The build never appears in TestFlight | App Store Connect → TestFlight: Apple may be asking the export-compliance question, or still processing |
| About this build says "commit not recorded" | The build is older than commit `d54655f`; rebuild from `main` |
| An update broke Gas on a tester's phone | Fix it on `main`, run step 5 again and publish. The built-in bundle comes back only with a reinstall of the build from TestFlight |
| `eas update` stops with "Cannot automatically write to dynamic config" | It was typed without the helper's variables. Change nothing in `app.json` or `app.config.ts`; run step 5 and use the printed command |
