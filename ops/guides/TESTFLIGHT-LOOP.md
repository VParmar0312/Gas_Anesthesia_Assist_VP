# Quick redeploy to TestFlight (copy-paste)

**The short version the owner asked for (119th run).** Four steps: 1–2 update the app, 3 updates the AI features, 4
installs it. The rest of this file is the fuller explanation. First time only, run `eas login` and `supabase login`
once before these.

**1. Pull the latest `main` into your Mac copy** (replace the path with yours from Step 0 below if it differs):

```bash
cd ~/Developer/Gas_Anesthesia_Assist_VP && git checkout main && git pull && cd expo && npm ci
```

**2. Build and submit to TestFlight** (~30–45 min, mostly waiting; Apple processes the build after it uploads):

```bash
eas build --platform ios --profile production --auto-submit
```

**3. Update the AI case-builder** — only if you want the newest AI behaviour; the `production` build calls the
`ahcrfvhhxblbvpfqkjov` (gas-dev) project, so deploy there. Run it from the **repository root**, not from `expo/`: the
function lives in `supabase/functions/case-build/` at the root. The first part of the line moves you there from
anywhere inside the repository:

```bash
cd "$(git rev-parse --show-toplevel)" && supabase functions deploy case-build --project-ref ahcrfvhhxblbvpfqkjov --no-verify-jwt
```

Two warnings are harmless: "`--project-ref` is deprecated" (it still works in this CLI version) and "Docker is not
running" (the CLI then bundles the function on Supabase's servers). If you see "Entrypoint path does not exist", you
were still in `expo/`. To confirm it worked: in the Supabase dashboard, gas-dev → Edge Functions → case-build, the
version number goes up by one (it was 8 on 11 Dec 2026, carrying an older prompt than the repository's).

**4. Install it.** On the iPhone: TestFlight → Gas → **Update**, then open Gas. Confirm you have the new build under
**Today → Preferences, backups & about → About this build** (the commit there matches the latest on `main`; each
session's final message names that commit).

If the build stops on **export compliance**, answer in App Store Connect that the app uses only standard/exempt
encryption. The current new screens to look at after updating are named in the latest session's build advice.

---

# Testing Gas between sessions, and sending feedback

**For:** the owner. **Updated:** 11 Dec 2026 (120th run: step 3 runs from the repository root, X-01; 119th run: added the copy-paste quick-redeploy block at the top).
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
