# The TestFlight loop: from a session's work to your phone and back

**For:** the owner. **Written:** 6 Dec 2026 (68th run). **Why:** so every TestFlight build you test is the newest
work, and your feedback reaches the next session as ledger rows (D-45, M-09).

The loop has five steps: a session pushes `main` → you build on EAS → Apple processes it → you test on the phone →
you paste feedback into the next session.

## Once only (most of it is done)

1. EAS works on your Mac and phone (D-42). The App Store record is set in `expo/eas.json`
   (`submit.production.ios.ascAppId` = 6759681611), so `eas submit` will not ask which app.
2. In App Store Connect → Gas → TestFlight → **Internal Testing**, make a group (for example "Me"), add yourself,
   and turn on **automatic distribution**, so each processed build reaches your phone without a click.
3. Install the **TestFlight** app on the iPhone and sign in with the same Apple ID.
4. Optional, saves a question per build: Apple asks about export compliance (encryption) for every build unless the
   app declares it. If you agree that Gas uses only standard HTTPS encryption, tell a session and it will add
   `ITSAppUsesNonExemptEncryption: false` to `app.json`. This is your declaration to Apple, so a session will not add
   it without your word.

## Every cycle

**1. Read the session's final message.** It ends with the commit `main` was fast-forwarded to (for example
`main = a1b2c3d`). That commit is the build to test.

**2. Get that code on the Mac.**

```bash
cd ~/path/to/Gas_Anesthesia_Assist_VP
```

```bash
git checkout main && git pull
```

```bash
git log -1 --format=%h
```

The last command must print the commit from the final message. If it prints an older one, the session's push did not
reach `main`: tell the next session; do not build.

**3. Build and send to TestFlight in one command** (about 15–30 min on EAS, then Apple processing):

```bash
cd expo && npm ci && eas build --platform ios --profile production --auto-submit
```

EAS gives the build the next build number by itself (`autoIncrement`), builds in the cloud, and uploads to App Store
Connect. You can close the terminal once it says the build is queued; the EAS website shows progress.

**4. Wait for Apple.** You get an email when the build has been processed (usually 10–30 min after upload). With
automatic distribution it then appears in the TestFlight app; otherwise add it to your group in App Store Connect.

**5. Install and check it is the right build.** TestFlight app → Gas → **Update**. Open Gas → Today tab → **Preferences, backups &
about** (near the bottom) → **About this build**: it reads `Version 2.0.0 · commit a1b2c3d · production build`. The commit must match
step 1. (Builds made before commit `d54655f` do not show a commit.)

**6. Test and note feedback.** For each finding, one line is enough:

- **Where:** the screen (for example "Library → Cesarean section setup → Case checklist").
- **What happened** and **what you expected**.
- A screenshot if useful. Synthetic data only: no patient names, dates or MRNs anywhere (D-07).

TestFlight's own "Send Beta Feedback" (screenshot + note) works too, but sessions cannot read App Store Connect, so
copy those notes into the chat.

**7. Start the next session with the feedback.** Paste the usual prompt and add a section, for example:

```text
TestFlight feedback on commit a1b2c3d:
1. Library → Cesarean setup → checklist: ...
2. Log → Quick log: ...
```

The session turns each item into a ledger row (M-09, D-19), works the rows, pushes, fast-forwards `main`, and its
final message names the new commit. Back to step 1.

## What not to do

- Do not build from another branch or from a folder that has local edits: `git status` should say
  "nothing to commit".
- Do not run `eas update` (an over-the-air JavaScript update) to an older build: native modules added since then
  (clipboard, print, file picker, file system) would be missing and the app could crash.
- Do not paste API keys or real patient details into a session.

## Faster paths (optional)

- **Development build** (`ops/guides/BUILD-MIGRATION.md`, "Development build on your phone"): for quick looks at
  JavaScript changes without TestFlight. Rebuild it only when native modules change.
- **Builds from CI** (ledger B-03b): add an `EXPO_TOKEN` secret to the GitHub repo and a session can wire a
  workflow that builds and submits whenever `main` moves, so step 2–3 happen without your Mac.

## If something fails

| Symptom | What to do |
|---|---|
| `git log -1` shows an older commit than the final message | Tell the next session; it checks the push to `main` |
| `npm ci` fails | Make sure Node 22 is installed (`node -v`); paste the error into the next session |
| EAS build fails | Open the build link EAS printed, copy the first red error, paste it into the next session |
| Build never appears in TestFlight | App Store Connect → TestFlight: check whether Apple asked the export-compliance question or the build is still processing |
| About this build shows "commit not recorded" | The build was made before `d54655f`, or outside git; rebuild from `main` |
