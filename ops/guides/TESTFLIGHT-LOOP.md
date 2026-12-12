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
  [ "$(git remote get-url origin)" = "$url" ] && [ "$(git branch --show-current)" = main ] && [ -z "$(git status --porcelain)" ] || { echo "Expected a clean Gas-TestFlight checkout on main."; exit 1; }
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

Confirm the project shown is gas-dev (`ahcrfvhhxblbvpfqkjov`). The helper selects the CLI's supported target flag
and runs from the repository root. The function authenticates requests internally. Check the success message and
the updated deployment in Supabase → Edge Functions → case-build. A Docker warning alone does not mean failure.
A missing entrypoint or HTTP 400 means deployment failed. Stop and keep the error text without secrets.

**3. Build and upload the iPhone app to TestFlight**

```bash
python3 "$HOME/Developer/Gas-TestFlight/scripts/testflight.py" build
```

This installs the locked dependencies and runs checks before EAS. It uploads to TestFlight, without submitting
for public review. Step 2 alone updates server behavior. New app screens need this build.

**4. Install and verify** — after Apple processes the upload, update Gas in TestFlight. Check the commit in
Today → Preferences → build information. With a synthetic plan, verify local suggestions offline and, after
sign-in and consent, the server-backed flow online. Check the case, tools, checklist, log and filing queue.

---

# Testing Gas between sessions, and sending feedback

**For:** the owner. **Updated:** 12 Dec 2026. For a release build follow steps 1–4 above (X-11).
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

If it lists changed files, stop and paste the output into the next session.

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
eas build --platform ios --profile production --auto-submit
```

EAS numbers the build, builds it in the cloud and uploads it to Apple (15–30 min). Apple emails you when it has been
processed (10–30 min more). Then: TestFlight app → Gas → Update. Check **Today → Preferences, backups & about → About
this build**: it shows `Version 2.0.0 · commit 037c362 · production build`, matching the final message.

When to do it: about every 1–2 weeks; when a final message says "TestFlight build recommended"; before showing the
app to an attending; and at least every 90 days (TestFlight builds expire). Never send a JavaScript-only update
(`eas update`) to an old build.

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
