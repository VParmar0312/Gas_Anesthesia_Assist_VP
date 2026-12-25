# Code kept from the C0b spikes (reference only; nothing here is built or imported)

The spike worktrees are deleted at the end of C0b. These files are what later units are told to start from. They are
throwaway code: read, do not copy blindly, and never apply the patch to `main` as it stands.

| File | What it is | Which unit reads it |
|---|---|---|
| `candidate-and-spikes.patch` | `git diff main` of the spike worktree (candidate stack config plus every spike route), without `package-lock.json`. `expo/app.config.ts` in it holds the share-in patch to `expo-sharing` (`withShareIn`, `gasTextPayload`) and the Xcode 27.2 two-extension fix (`withUniqueGroupFileRefs`) | C1.0, C11.0, C12.3 |
| `package-json.diff` | The dependency moves of the candidate stack | C1.0 |
| `gas-system/` | The local Expo module as built: quick-action store, Vision text read, launch readout (`ios/`), and the spike's bundled board image `ios/spike/board-01.png` (original, made for the spike, synthetic names only, marked "not real patients") | C1.0, C11, C12 |
| `metro.config.B.js` | The Metro config with the engine switch (`GAS_MOTION_ENGINE`) | C3.1 |
| `engine-assert.js` | Counts engine source files in an export (the protocol's `grep -c` cannot tell the engines apart) | C3.1 |
| `scroll-check.js` | S13's scroll measure. Its p95 frame interval did not discriminate (16.7 to 16.8 ms in all 40 runs); count mounted rows instead | C6.1, C13.4 |
| `../protocols/protocol-S*.md` | Each spike's steps and proposed pass numbers, as run | any re-run, the iOS 18 steps |
| `../native-matrix-c0b.sh`, `../BASELINE-TAPS.md` | How the native baseline was taken | every later native matrix |

Rebuilding the candidate: `../STACK-PLAN.md` sections 1 to 5, then apply the patch in a throwaway worktree.
