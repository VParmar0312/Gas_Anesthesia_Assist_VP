# Gas: Anesthesia Companion

Anesthesia companion app for students, residents and attendings, on the App Store (bundle
`app.rork.anesthassist-medical-suite`). Gas 2.0 is being built in `expo/` (Expo SDK 58, React Native 0.88.2, expo-router 58).

- App: [`expo/`](expo/) (`cd expo && npm ci && npm run check`)
- Rules for agents: [`AGENTS.md`](AGENTS.md)
- Plan, work list and decisions: [`ops/`](ops/) (`python3 scripts/ledger.py summary`)
- Privacy policy (App Store link): [`docs/privacy-policy.html`](docs/privacy-policy.html)

The v1.0.0 App Store source is preserved in git history (`main` at `5ca7f5b`); its content is carried into 2.0 under
`expo/content/appstore/`.
