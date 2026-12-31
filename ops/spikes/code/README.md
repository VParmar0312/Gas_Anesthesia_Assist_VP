# Code kept from the spikes of 24 and 25 December 2026

Reference only: nothing here is built or imported. Read it, do not copy it blindly. What was learned is in `ops/spikes/NATIVE.md`.

| File | What it is | Unit |
|---|---|---|
| `gas-system/` | The local Expo module as run in the spike: quick actions, Vision text reading, the share-in file view. The app's own `expo/modules/gas-system/` holds the launch readout only | C11, C12 |
| `gas-system/ios/spike/board-01.png` | An invented OR board, original, made for the spike, marked "not real patients" | C12.1 |
| `share-in.config.ts` | The patch to `expo-sharing` and the fix for two extensions under Xcode 27 | C12.3 |
| `app-intents/` | One App Shortcut and the JavaScript that takes its invocation | C11.3 |

Everything else of the spikes (records, protocols, the whole patch) is in git: `git show df2e1db4:ops/spikes/c0b/code/candidate-and-spikes.patch`.
