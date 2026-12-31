# Gas 2.0: the app

Expo SDK 58, React Native 0.88.2, expo-router 58, TypeScript. iPhone first; a web export serves tests and previews.
Rules, commands and the record: `../AGENTS.md`, `../ops/HANDOFF.md`. The list of work: `python3 ../scripts/ledger.py summary`.

## Run

```sh
npm ci                  # not `npm install`; it also patches one line of expo-router (scripts/patch-router.js)
npm run check           # types, lint with 0 warnings, unit tests, content check
npm run test:e2e        # browser flows against a mock ACGME site
npm run export:web      # the web build that the scripts in ../scripts read
npm run sim:metro       # Metro and the mock ACGME site for a development build on a simulator
npm run release:check   # lists entries without a named clinical reviewer; it fails by design and stops nothing (D-12)
```

Builds and updates for the phone: `../ops/guides/TESTFLIGHT-LOOP.md`.

## Where things are

| Folder | Holds |
|---|---|
| `app/` | Routes. Five tabs: Today, Plan, OR, Log, Library. `appstore/` has the v1.0.0 screens |
| `components/`, `constants/` | The kit and the tokens (`constants/theme.ts`; the design: `../ops/design/FLOWLINE-2.md`) |
| `content/` | Clinical content with its sources, and the rules as plain functions. `content/appstore/` is the v1.0.0 content word for word; `tests/appstore-parity.test.ts` guards it |
| `features/`, `services/`, `utils/` | Screens' parts; storage, search, sign-in, export; arithmetic |
| `modules/gas-system/` | Gas's own native iPhone module |
| `tests/` | Unit tests and `tests/e2e/` |

## Before you change something

- No value of the v1.0.0 app is withheld or changed without a cited source and a row in `../ops/CORRECTIONS.md`.
- No patient details anywhere, test data included.
- Drug IDs: a first draft of September 2026 (pull request 1) used the same numbers for other drugs. Never carry favorites
  over by its IDs.
