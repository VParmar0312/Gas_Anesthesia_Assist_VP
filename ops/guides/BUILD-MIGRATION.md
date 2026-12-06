# Moving Gas from Rork to EAS: step-by-step

**For:** the owner, on his Mac. **Why:** `ops/adr/ADR-004-build-release.md` (D-26). **Time:** about 2 hours the first
time, most of it waiting for the first cloud build. **Cost:** the Apple membership you already pay; EAS has a free tier
(check expo.dev/pricing; prices were not verifiable from the cloud session).

Nothing here changes the live v1.0.0 app. The bundle ID stays `app.rork.anesthassist-medical-suite` forever.

When something in a step differs from what you see, stop and tell a session; do not guess.

---

## Step 1. Find where the app lives now (10 minutes)

1. Sign in to **appstoreconnect.apple.com** with your Apple developer account.
2. Open **Apps**. If "Gas: Anesthesia Companion" is listed, the app is in your account: continue. If it is not, Rork
   published it under another account; stop and tell a session (an app transfer to your account comes first).
3. Open the app, then **TestFlight** and **iOS builds**: write down the highest build number for version 1.0.0
   (probably 2). You need it in step 7.
4. Open **App Information** and write down the **Apple ID** of the app (a number). EAS Submit may ask for it.
5. On **developer.apple.com/account**, open **Membership details** and note the **Team ID**.
6. Still there, open **Certificates, IDs & Profiles → Identifiers** and check that
   `app.rork.anesthassist-medical-suite` is listed.

## Step 2. Install the tools (20 minutes)

1. Install **Xcode** from the Mac App Store, open it once, accept the licence, and let it install the iOS simulator.
2. In Terminal:

```bash
xcode-select --install
```

```bash
brew install node@22 git
```

```bash
npm install -g eas-cli
```

```bash
eas --version
```

The last command should print 27.x or later (27.11.0 was current on 29 Nov 2026).

## Step 3. Create the Expo organization (5 minutes)

1. Create an account at **expo.dev** (use the email you want the company to own; turn on two-factor authentication).
2. From the account menu, create an **organization** (for example "gas-studio"). The project will belong to it, so
   teammates can be added later with their own logins.

## Step 4. Get the code (5 minutes)

Corrected 6 Dec 2026: build from `main` (it holds all work, D-33). An earlier version of this step named the old branch
`claude/gas-2-0-plan-vpqc9l`, so the first TestFlight build was the 1 December state.

```bash
git clone https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP.git
```

```bash
cd Gas_Anesthesia_Assist_VP && git checkout main && cd expo
```

```bash
npm ci && npm run check
```

`npm run check` should end with "Content structure valid". If it fails, stop and send the output to a session.

## Step 5. Link the project to EAS (5 minutes)

```bash
eas login
```

```bash
eas init
```

Choose the **organization** from step 3 as the owner. `eas init` adds `owner` and `extra.eas.projectId` to
`expo/app.json`. Commit that change and push it:

```bash
git add app.json && git commit -m "Link the app to its EAS project" && git push
```

`expo/eas.json` is already in the repo (profiles `preview` and `production`).

## Step 6. Let EAS manage signing (10 minutes)

```bash
eas credentials --platform ios
```

Choose the `production` profile, sign in with your Apple ID when asked, and let EAS **generate or reuse** the
distribution certificate and the App Store provisioning profile for `app.rork.anesthassist-medical-suite`.

- If Apple says you already have the maximum number of distribution certificates, let EAS reuse one it can see, or
  revoke an old one you know is unused. Revoking a distribution certificate does not remove the live app from the
  store; it only invalidates profiles that used it.
- Never paste the Apple password or a certificate into a chat or a file in the repo.

## Step 7. Set the build number (2 minutes)

EAS keeps the build number on its server. Set it to the number from step 1.3, so the next build is one higher:

```bash
eas build:version:set --platform ios
```

## Step 8. First cloud build (30–60 minutes, mostly waiting)

```bash
eas build --platform ios --profile production
```

The build runs on Expo's servers. When it finishes, the terminal and expo.dev show a link to the build.

## Step 9. Upload to TestFlight (15 minutes)

1. In App Store Connect: **Users and Access → Integrations → App Store Connect API**. Create a **team key** with the
   **App Manager** role. Download the `.p8` file once and keep it in your password manager.
2. Then:

```bash
eas submit --platform ios --latest
```

Give EAS the key when it asks (it stores it for the organization). After Apple finishes processing (minutes to an
hour), the build appears under **TestFlight**.

3. Add yourself as an **internal tester** (App Store Connect users, up to 100, no Beta App Review). External testers
   (residents, faculty, D-17) need a short Beta App Review the first time.

## Step 10. Disconnect Rork (10 minutes, only after step 9 worked)

1. App Store Connect → **Users and Access**: remove any user or API key that Rork created or used.
2. In Rork's project settings, disconnect the GitHub repository and the Apple account.
3. Tell a session; it will mark B-03a done with the build number as evidence.

---

## Building locally in Xcode (any time)

The same repo builds on your Mac without EAS:

```bash
npx expo run:ios
```

That builds and opens the simulator. For an archive you upload yourself:

```bash
npx expo prebuild --platform ios
```

```bash
open ios/*.xcworkspace
```

In Xcode: select the team from step 1.5, **Product → Archive**, then **Distribute App**. The generated `ios/` folder
is never committed (continuous native generation); delete it when done. EAS can also run the cloud build on your Mac:

```bash
eas build --platform ios --profile production --local
```

## Development build on your phone (B-03c)

Expo Go cannot load native modules Gas will add (the background ACGME web view, SQLite, speech, Siri). A development
build is your own copy of Gas with a developer menu that loads JavaScript from your Mac, so a change shows on the phone
in seconds. It uses the same bundle ID as the App Store app, so installing it replaces the TestFlight or App Store copy
on that phone until you reinstall from TestFlight; cases saved on the phone are kept, but export a backup first.

1. Register the phone once (EAS asks for the device and gives a link to open on it):

```bash
eas device:create
```

2. Build it (the `development` profile in `expo/eas.json`, internal distribution):

```bash
eas build --platform ios --profile development
```

3. Open the install link EAS gives on the phone. On iOS 16 and later, turn on **Settings → Privacy & Security →
   Developer Mode** when asked, and restart the phone.
4. On the Mac, from `expo/`, start the server and open the app on the phone (same Wi-Fi):

```bash
npx expo start --dev-client
```

Rebuild only when a native module or `app.json` changes; JavaScript changes need only step 4.

## Later, only if you form a company (D-27: not planned now)

1. Form the LLC, get a D-U-N-S number, a domain, a public website and a work email.
2. Enrol the company in the Apple Developer Program as an **organization**.
3. Turn TestFlight off for all beta versions, make sure no version is in review, then transfer Gas from your
   individual account to the organization (App Store Connect → the app → App Information → Transfer App). The app keeps
   its bundle ID, reviews and ratings. If Sign in with Apple accounts already exist, Apple's transfer identifiers are
   needed for them; the backend keeps that to one table (ledger row C-26).
4. Re-run step 6 under the organization's team so EAS holds the organization's certificate.
