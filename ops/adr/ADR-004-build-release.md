# ADR-004: Build, signing and release

**Status:** adopted 29 November 2026 as D-26 (agent recommendation; the owner may override). **Row:** B-03.
**Question (GAS2-15):** keep building with Rork, publish from Xcode on the owner's laptop, or move to a service? The
owner asked for the set-up that is permanent, scales to a team and a company, and leaves room to change the technology.
**Step-by-step guide for the owner:** `ops/guides/BUILD-MIGRATION.md`.

## 1. Facts this rests on

| Fact | Source |
|---|---|
| The app is Expo SDK 54 / React Native 0.81 in `expo/`; bundle ID `app.rork.anesthassist-medical-suite`; version 2.0.0 | `expo/app.json`, `expo/package.json` |
| The repo has no `ios/` or `android/` folder: native projects are generated from `app.json` (Expo's continuous native generation, "CNG") | `git ls-files` |
| Nothing Rork-specific is left in the build scripts; the only Rork traces are the bundle ID (permanent) and a legacy `rork-app` URL scheme | `expo/package.json` scripts, `expo/app.json` |
| A transferred app keeps its bundle ID, reviews and ratings, and users keep getting updates; the bundle ID cannot change once a build has been uploaded | Apple, "Overview of app transfer", opened 29 Nov 2026 |
| To transfer an app: at least one version released, no version in review or pending release, TestFlight turned off for all beta versions, Xcode Cloud data removed, both accounts' agreements current; apps using Sign in with Apple need a transfer identifier generated for each user | Apple, "App transfer criteria" and "Overview of app transfer", opened 29 Nov 2026 |
| Enrolling an organization needs a legal entity (no DBAs), a D-U-N-S number, a public website on the organization's domain, a work email on that domain and a person with legal signing authority; the program is 99 USD a year; the organization's name is shown as the seller | Apple, "Enrollment" (developer.apple.com/programs/enroll), opened 29 Nov 2026 |
| eas-cli current version 27.11.0 | `npm view eas-cli version`, 29 Nov 2026 |
| EAS plan prices and build quotas | **Not verified:** expo.dev is not reachable from this environment. Check expo.dev/pricing before choosing a paid plan |

## 2. Options

| Option | What it is | For | Against |
|---|---|---|---|
| A. Keep Rork | Rork's hosted builder and publisher | Nothing to set up | A prompt-to-app tool, not a team build system; the build depends on a vendor's project and account; no review of what it changes; no CI gates |
| B. Xcode on the owner's laptop only | `npx expo prebuild`, open the workspace in Xcode, Archive, upload | Free; full native control; good for debugging | Builds depend on one Mac, its Xcode version and its keychain; signing certificates live on that Mac; no record of which commit made which build; a new teammate cannot ship without the laptop; no over-the-air fixes |
| C. Xcode Cloud | Apple's CI (included hours with the membership) | Apple-native, signing handled by Apple | Built for committed native projects; with CNG it needs a `ci_post_clone` script to run prebuild and npm; iOS only; no over-the-air updates |
| D. Fastlane on GitHub Actions macOS runners | Self-owned pipeline | No vendor beyond GitHub; full control | The studio maintains certificates (match), Xcode images and scripts; slow and costly macOS minutes; the most upkeep |
| **E. EAS Build + Submit + Update, with CNG, plus local Xcode builds** | Expo's build service builds from a git commit in the cloud; Submit uploads to App Store Connect; Update ships JavaScript and asset fixes over the air; the same repo builds locally in Xcode | Builds from any machine or from CI; credentials stored once for the organization and shared by role; profiles per environment (preview, production); build numbers managed remotely; iOS and Android from one config; the native layer stays regenerable, so SDK upgrades and new native modules stay cheap | A vendor (Expo) and a paid plan once build volume grows; over-the-air updates must follow App Store rules (no new features that change the app's purpose without review) |

## 3. Decision

**Option E.** It is not either/or with Xcode: the laptop stays the development machine (simulator, device debugging,
Instruments, and an Xcode archive whenever wanted), and EAS becomes the release path that any future teammate or CI
can run.

Why this is the permanent and scalable choice:

1. **Reproducible:** every store build comes from a commit on GitHub, through the same profile, with the build number
   held by EAS (`appVersionSource: remote`). "Which code is in build 14?" has one answer.
2. **Team-ready:** an Expo organization owns the project; Apple credentials and the App Store Connect API key are
   stored once and used by role; nobody shares the owner's Apple ID or a laptop keychain.
3. **Room to grow the technology:** continuous native generation keeps `ios/` out of the repo, so Expo SDK upgrades,
   new native modules (web view for ACGME filing, encrypted SQLite, on-device speech) and Android are config changes,
   not hand-merged Xcode projects. If the studio ever needs a fully native target (Watch app, widgets), a committed
   native project or a config plugin can be added then; nothing here blocks it.
4. **Over-the-air fixes:** EAS Update can ship a JavaScript fix without a new store build; clinical content updates go
   through the signed content bundles of row N-04 instead, so the guideline-watch pipeline does not depend on it.
5. **Exit cost is low:** EAS builds the same open project Xcode builds. Leaving EAS means running `expo prebuild` and
   Fastlane or Xcode Cloud; no lock-in in the code.

## 4. Company foundations (for a team later)

Each account below should be owned by the company (or by the owner with a company email) and have two-factor
authentication; give each teammate their own login with a role, never a shared password.

| Layer | Set-up | Why |
|---|---|---|
| Legal entity | An LLC (or corporation) with a D-U-N-S number, a domain, a public website and work email | Required to enrol an Apple organization account; the App Store then shows the company as the seller |
| Apple | Apple Developer Program **organization** membership; App Store Connect users with roles (Admin, App Manager, Developer, Marketing); an App Store Connect API key with App Manager role for EAS Submit | Teammates get access without the Account Holder's Apple ID |
| App ownership | Transfer Gas from the individual account to the organization when the owner forms a company (D-27: not now) | After Sign in with Apple users exist, a transfer needs a per-user transfer identifier and a user migration; C-26 keeps that to the Apple identity table only |
| Code | A GitHub organization owning both repos; `main` protected (CI required, no force-push) | Access by team, history kept, CI as the gate |
| Builds | An Expo organization owning the EAS project | Shared credentials and build history |
| Backend and AI | Supabase organization (D-15) and an Anthropic Console organization with separate dev and prod workspaces and spend limits (ADR-005) | Separate environments; per-workspace keys and budgets |
| Secrets | A shared password-manager vault for the account recovery codes; app secrets only in EAS, Supabase and GitHub secret stores | Studio rules §6 |

### 4a. Now: one owner, built so a team can join later (D-27, 30 November 2026)

The owner stays the only account holder. These choices cost little now and make a later company, team or app
transfer a configuration change rather than a rebuild:

| Foundation | Do now | Why it matters later |
|---|---|---|
| **User identity (C-26)** | Users are keyed by the backend's own user ID; Sign in with Apple, email and Google are linked identities on that user; the Apple `sub` is never a key in any table | Apple user identifiers are scoped to the developer team; after an app transfer they change, so anything keyed on them would need a migration of every row |
| **Everything as files in the repo** | Database schema and policies as Supabase migrations (C-03, C-04), build profiles in `eas.json`, CI in `.github/workflows/`, the model router table (C-23) and content bundles (N-04) in version control | A teammate or a new account is set up by running files, not by copying clicks from someone's memory |
| **Environments** | Separate dev and prod for Supabase, Anthropic workspaces (GAS2-20) and EAS profiles; preview builds never touch production data (C-21) | Adding people means giving them dev access without production keys |
| **Organizations with one member** | Expo organization and, optionally, a GitHub organization with the owner as the only member (both free) | Adding a person later is an invite, not a project transfer |
| **Secrets** | Keys only in EAS, Supabase, GitHub and Anthropic secret stores; recovery codes in a password manager | Nothing to rotate out of chat logs or laptops when someone joins or leaves |
| **Ownership records** | `ops/` holds which account owns what (this ADR, HANDOFF) | A future company can take over each account from a list |

The company steps below stay as the plan for when the owner decides; nothing in the code waits for them.

None of this blocks the first TestFlight build: EAS can be set up under the owner's personal Apple and Expo accounts
now and moved to the organization later (an Apple app transfer plus moving the EAS project to the Expo organization;
the Expo move is **not verified** from documentation in this session).

## 5. What the repo holds (done in B-03)

- `expo/eas.json`: `preview` (internal distribution to registered devices) and `production` (store build, build number
  incremented remotely) profiles; `submit.production` for App Store Connect.
- `expo/tests/build-config.test.ts`: the bundle ID never changes, the production profile auto-increments, the
  version source is remote, and no `ios/` or `android/` folder is committed.
- The legacy `rork-app` URL scheme stays, so any link a v1.0.0 user saved still opens the app; it has no build role.

## 6. What the owner does (blocked rows)

B-03a (first EAS build and TestFlight upload) needs the owner's Apple and Expo accounts: `ops/guides/BUILD-MIGRATION.md`
steps 1–10 (in progress on the owner's side from 30 Nov 2026). B-03b (build from CI on a tag) needs an `EXPO_TOKEN`
secret in GitHub. The company move waits for the owner (D-27, B-03d).
