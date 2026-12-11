# Expo SDK upgrade audit (P-03)

**Date:** 11 December 2026, 115th run. **Scope:** the path from Expo SDK 54 (the app today) to the current SDK, EAS
build and update set-up, the dev client. Feeds B-06a (SDK upgrade), B-03b (CI builds) and B-29c (Siri native module).
**Tools:** the npm registry (`npm view`, `npm pack`), trial upgrades of throwaway git worktrees of commit a15e2dc with
the repository's own checks. The expo plugin skill was not in the session (`ListPlugins` has no expo skill), so this
audit uses no skill advice. `npx expo install --check` could not run: it calls api.expo.dev, which this cloud
environment blocks; versions were pinned from each SDK's own `bundledNativeModules.json` instead (the list that
command reads). Nothing in `expo/` was changed by this audit.

## 1. Where the app stands

| Item | Value |
|---|---|
| Expo SDK | 54 (`expo` ~54.0.27; installed 54.0.38) |
| React Native, React | 0.81.5, 19.1.0; New Architecture on (`app.json` `newArchEnabled: true`) |
| expo-router | ~6.0.17 |
| Node in EAS builds | 22.23.5 (`eas.json` `build.base.node`) |
| EAS | `eas.json`: development (dev client, internal), simulator, preview, production (store, `autoIncrement`, App Store Connect id 6759681611); channels set on each profile |
| EAS Update | not installed: no `expo-updates`, no `runtimeVersion`; the channels in `eas.json` are unused |
| CI | `.github/workflows/verify.yml` (checks only); release builds from CI wait on the owner's `EXPO_TOKEN` secret (B-03b) |
| `npm audit` | 29 (24 moderate, 5 high) |

## 2. Released SDKs (npm registry, 11 Dec 2026)

| SDK | First release | Latest | React Native | React | expo-router | Notes for Gas |
|---|---|---|---|---|---|---|
| 54 | — | 54.0.38 | 0.81.5 | 19.1.0 | ~6.0.24 | today |
| 55 | 25 Feb 2026 | 55.0.32 | 0.83.10 | 19.2.0 | ~55.0.18 | module versions now follow the SDK number |
| 56 | 20 May 2026 | 56.0.24 | 0.85.3 | 19.2.3 | ~56.2.22 | |
| 57 | 30 Jun 2026 | 57.0.34 | 0.86.3 | 19.2.3 | ~57.0.32 | |
| 58 | 29 Sep 2026 | 58.1.2 (`latest`) | 0.88.2 | 19.3.0 | ~58.0.35 | react-native-gesture-handler 3 and react-native-webview 14 (both majors); Node ^22.13, ^24.3 or newer |
| 59 | 9 Dec 2026 | 59.0.0 (`next`) | — | — | — | not yet tagged `latest`; not trialled |

## 3. Trial upgrades (throwaway worktrees, same checks as HANDOFF §3)

Each trial set `expo`, every Expo module and every React Native package the app uses to the versions in that SDK's
`bundledNativeModules.json` (28 packages, plus `babel-preset-expo` and `eslint-config-expo`), deleted the lockfile and
ran `npm install`.

| Check | SDK 54 (now) | SDK 55 trial | SDK 58 trial |
|---|---|---|---|
| `npm install` | — | exit 0 (one ERESOLVE peer override warning) | exit 0 (same warning) |
| `npm audit` | 29: 24 moderate, 5 high | 28: 22 moderate, 6 high | **9: 9 moderate, 0 high** |
| `tsc --noEmit` | 0 errors | 0 | 0 |
| `eslint --max-warnings 0` | clean | clean | **12 errors** (§4) |
| `npm test` | 826/826 | 826/826 | 826/826 |
| `npm run test:e2e` | 15/15 | not run | 15/15 |
| `expo export --platform web` | exit 0 | exit 0 | exit 0 |
| `expo export --platform ios` | exit 0 | not run | exit 0 |
| Render check, 16 routes (Today, Plan, Log, Library, OR, tools, crisis, v1 screens, a setup, a drug, new case, paste-plan, account) | 0 errors | not run | 0 errors |
| iOS bytecode, `--source-maps` export | 6,798,960 bytes, 1,710 modules | not run | **8,700,972 bytes (+28%), 2,146 modules** |

**Audit findings by step.** SDK 55 clears image-size and tar (both high, in Metro and the Expo CLI) but adds zod
(high, through `expo`) and moves `expo` itself to high. SDK 58 clears every high finding (decode-uri-component through
expo-router, glob and minimatch through React Native, zod, tar, image-size). What remains at SDK 58 is moderate and
has no fix upstream yet: css-what and css-select through react-native-svg and so lucide-react-native (B-06f),
minimatch through `@expo/fingerprint` and so `expo`, and uuid through `@expo/ngrok` (a dev-only tunnel).

**A non-breaking fix on SDK 54 is not safe.** `npm audit fix --dry-run` on SDK 54 adds `@react-native/*` 0.89 and
`hermes-compiler` packages to a React Native 0.81 app (the trap recorded in HANDOFF run 101). The high findings leave
only through the SDK upgrade.

## 4. What the upgrade will need from the code

1. **React hooks rules (eslint-config-expo 58).** 12 errors in 8 files, all patterns the React Compiler rules now
   reject: `setState` called synchronously inside an effect (`app/(tabs)/log/index.tsx:118`, `features/Discovery.tsx:134`,
   `components/ui/AdaptiveSlider.tsx:166`: the B-38 and B-39 page resets and the slider sync), ref reads during render
   (`app/appstore/crisis/index.tsx:30` ×4, `components/ui/AdaptiveSlider.tsx:46`, `features/AppLock.tsx:76`), and impure
   calls during render (`app/(tabs)/or/crisis/[protocolId].tsx:45`, `app/account.tsx:33`). They are fixable on SDK 54
   today with the same plugin rules, so the upgrade commit does not mix behaviour fixes with version changes (row B-06h).
   `app/appstore/crisis/index.tsx` is a v1 screen: change its code, not its content (D-12).
2. **Bundle growth.** expo-router 58 brings react-native-reanimated 4.8 and react-native-worklets 0.14 (through
   react-native-drawer-layout and its optional peers): +974 kB and +230 kB of source; expo-router itself grows by 963 kB;
   gesture-handler by 184 kB. The iOS bytecode grows by 1.9 MB, more than B-37 removed. Worth a check in B-06a whether
   the drawer and reanimated can stay out (Gas uses no drawer), and a re-measure with `scripts/perf-check.js` and
   the iOS source map after each step.
3. **Native majors that only a device can check.** react-native-webview 14 carries the ACGME tab (D-13, D-50: the
   persistent session, AutoFill, injected scripts and the nonce of L-22); react-native-gesture-handler 3 carries the
   sliders and swipe actions; expo-notifications, expo-local-authentication (the app lock, B-14) and expo-secure-store
   move with the SDK. Each step needs a dev build on the phone and the TestFlight rows for those screens; the web
   preview cannot test them.
4. **Node.** SDK 58 requires Node ^22.13; `eas.json` already pins 22.23.5 and the cloud image runs 22.23.5.

## 5. Recommended path

- **First B-06h** (fix the 12 hooks findings on SDK 54; behaviour unchanged; measured with the existing tests and walks).
- **Then B-06a, one SDK per commit, 54 → 55 → 56 → 57 → 58**, each with the full HANDOFF §3 checks, the render check
  and the iOS export size. The trials show both end points install, type-check, pass all tests and export; 56 and 57 were
  not trialled. Stop at 58 (`latest`); take 59 only once it is tagged `latest`.
- **Then one TestFlight build** (a native change, D-45) with the ACGME tab, Face ID lock, notifications, sliders and
  swipe rows re-tested on the phone before the build replaces the current one.
- **B-29c (Siri module) after the upgrade**, so the config plugin is written once against the SDK it ships with.
- **EAS Update** is not set up; whether to add it (JavaScript-only fixes between store builds) is a new option, row K-30,
  not part of the upgrade.

## 6. Not checked

- Native builds (prebuild, Xcode, EAS) for any SDK: no Mac and no EAS access from this environment.
- SDKs 56 and 57, and `npm run test:e2e`, the iOS export and the render check on SDK 55.
- Release notes and breaking-change lists from expo.dev: the host is not reachable here; the findings above come from
  running the code, not from the changelog. B-06a should read each SDK's changelog before its step.
