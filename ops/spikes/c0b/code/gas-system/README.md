# Merged `gas-system` for the one candidate build (worktree B only, never merged)

Put this folder's content at `<worktree B>/expo/modules/gas-system/`. It is the three protocols' Swift joined into one
module, with no line of logic changed:

| File | From |
|---|---|
| `expo-module.config.json` | `protocol-S9.md` 3.1 (it keeps `appDelegateSubscribers`, which S12's version lacks) |
| `ios/GasSystem.podspec` | `protocol-S9.md` 3.2 (it keeps `resource_bundles`, which S12's version lacks) |
| `ios/QuickActionStore.swift` | `protocol-S9.md` 3.3, unchanged |
| `ios/GasSystemAppDelegateSubscriber.swift` | `protocol-S9.md` 3.4; one change: `launchOptions?[.shortcutItem]` in place of the raw key string, which was from memory (a deprecation warning from iOS 26.0, not an error) |
| `ios/GasSystemModule.swift` | `protocol-S9.md` 3.5 (quick action, board recognition, file list) + `protocol-S12.md` 3.3 (two functions and two helpers) + `protocol-S8.md` 2.3 (three functions and `shareGroupId`) |
| `ios/spike/board-01.png` | not here: made by `protocol-S9.md` 3.6 (a browser script through the heavy queue). The podspec's `resource_bundles` glob needs it before `pod install` |

**Not compiled.** Only two pieces were typechecked by the checkers, as stand-alone snippets: S12's two helper
functions (against `iPhoneSimulator27.2.sdk`) and the `where` tuple label with `QuickActionStore.take()`. The first
build is the test: read the log for `GasSystem` first.

If the share extension is dropped from the build (fallback order, `STACK-PLAN.md` section 6) the three `shareIn*`
functions stay: they read an Info.plist key that is then absent and return `false`, `["groupId": ""]` and `[]`.
