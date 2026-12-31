# ADR-004: Build, signing and release

**Status:** adopted 29 November 2026 as D-26; row B-03. Shortened 31 December 2026; the options and the first set-up are in git.

## 3. Decision

1. **EAS Build and Submit, with Expo's generated native projects.** `ios/` and `android/` are never committed; they come from `app.json`. Every store build
   comes from a commit, and EAS holds the build number and the signing. `expo/tests/build-config.test.ts` guards this and the bundle ID.
2. **Xcode on the Mac stays** for the Simulator, debugging and, if EAS is ever gone, an archive (`npx expo prebuild --platform ios`, then Archive).
3. **Updates over the air** are for tester builds only (D-128, D-142, D-150). The commands and the rule: `ops/guides/TESTFLIGHT-LOOP.md`.

The old `rork-app` link scheme stays, so links saved in v1.0.0 still open Gas.

## 4. Moving to a company (row B-03d; D-27: not now)

What Apple asks (developer.apple.com, "Overview of app transfer", "App transfer criteria" and "Enrollment", opened 29 November 2026):

- A moved app keeps its bundle ID, reviews and ratings, and users keep getting updates.
- One version released; none in review or waiting for release; TestFlight off for all beta versions; Xcode Cloud data removed; the
  agreements of both accounts current; for Sign in with Apple a transfer identifier per user.
- A company account needs a legal entity (no trade name), a D-U-N-S number, a public website and a work email on the company's domain, and a
  person who may sign. 99 USD a year. The company is then shown as the seller.

In this order:

1. Form the company; get the D-U-N-S number, domain, public website and work email.
2. Enrol it in the Apple Developer Program as an organization.
3. Turn TestFlight off for all beta versions, make sure nothing is in review, then App Store Connect, the app, App Information, Transfer App. Sign in with
   Apple ids change with the team: C-26 keeps them in one table.
4. Run `eas credentials --platform ios` again under the company's team, so that EAS holds its certificate.

### 4a. Until then: one owner, built so that others can join (D-27)

Users are keyed by the backend's own id, never by Apple's (C-26). Schema, build profiles and CI are files in the repository. Test and real servers
are apart (C-21). Expo and GitHub organizations can have one member; a second is an invitation. Keys live only in EAS, Supabase, GitHub and Anthropic;
recovery codes in a password manager; each person gets an own login, never a shared one. Moving the EAS project to another Expo organization has not
been checked in its documentation.

A build from CI on a tag (B-03b) would need an `EXPO_TOKEN` secret in GitHub.
