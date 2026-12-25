# Spike S11: `expo-app-intents` (inline modules build, a shortcut from a cold start, the pending invocation)

> **Integrator's corrections, 24 Dec (`check-widgets.md`).** (1) The plain `.result()` return with
> `some IntentResult` **is** in the package (`templates/examples/mail/DeleteDraftIntent.swift:20-28`), so no
> `ProvidesDialog` fallback is needed on that ground; `authenticationPolicy` is in the same file (line 15). Only
> `supportedModes` has 0 hits. (2) Step 12's grep proved nothing and is replaced. (3) Install with
> `-- --save-exact` (`STACK-PLAN.md` section 1). (4) Step 10 gets a control run first. (5) If a cold run lands on
> Today, look first at the root hook: the package's own `skills/expo-app-intents/SKILL.md:139` says to mount the
> consumer only when navigation and storage are ready, and this hook calls `router.push` from an effect in `Layout()`.

Written 24 Dec 2026 by a read-only prep agent. Nothing here was built or run. Code was checked against the package
source on the `sdk-58` branch of github.com/expo/expo, whose `packages/expo-app-intents/package.json` says 0.5.24
(read with `gh api repos/expo/expo/contents/...?ref=sdk-58`). The package tarball was not downloaded and the package
is not in `expo/node_modules` today. Source references are `<package path>:<line>` on that branch.

Decides: C11.3. Plan guard: "intents carry an intent name and an entity id only, never text".

`$WT` is the throwaway worktree B (never merged). The app is `$WT/expo`. All data is synthetic.

## 1. Questions

1. Does the project build with Expo inline modules switched on and three Swift files compiled into the app target?
2. Does an App Shortcut run from a terminated app end on a named route?
3. What does a pending invocation hold, where is it kept, and is it gone after JavaScript handles it?

## 2. What the one candidate build must already contain

- Package: `expo-app-intents@0.5.24` (exact; alpha). It depends on `@expo/ui ^58.2.1`, `commander`, `prompts`. Its
  pod needs Swift 6.0, iOS 16.4 and the `ExpoUI` pod (`ios/ExpoAppIntents.podspec:13-23`).
- `expo/app.json`: add `"expo-app-intents"` to `plugins`, and under `experiments` (beside `typedRoutes`):

```json
"inlineModules": { "watchedDirectories": ["app-intents"] }
```

  The plugin only checks that setting and throws at prebuild without it (`plugin/src/withAppIntents.ts:76-101`). It
  warns if the directory is inside `app/` (`:114-124`): keep it at `expo/app-intents/`.
- The three Swift files of section 3 in `expo/app-intents/`, present before prebuild.
- Info.plist keys: none. Entitlements: none read in the plugin source. New target: none. App Group: none.
- `gas-system` Swift: none for S11.
- Do not run `npx expo-app-intents init` in the worktree unless you want to compare with section 3: it edits
  `app.json` itself (`cli/src/init.ts:1002-1010`).

## 3. Files to add (throwaway worktree only)

### `expo/app-intents/AppIntentsSetup.swift`

The text the initializer writes (`cli/src/init.ts:178-200`). The class name and the file name must stay as they are.

```swift
internal import ExpoAppIntents
internal import ExpoModulesCore

/// Registered Expo inline module that wires app-target App Intents code to expo-app-intents.
/// Do not change the name of this class.
final class AppIntentsSetup: Module {
  public func definition() -> ExpoModulesCore.ModuleDefinition {
    Name("AppIntentsSetup")

    OnCreate {
      Task {
        await AppIntentDispatcher.shared.setShortcutsRefreshHandler {
          AppShortcuts.updateAppShortcutParameters()
        }
        AppShortcuts.updateAppShortcutParameters()
      }
    }
  }
}
```

### `expo/app-intents/AppShortcuts.swift`

Shape from `cli/src/init.ts:203-236`. Every phrase carries `\(.applicationName)`.

```swift
import AppIntents

struct AppShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: OpenSpikeIntent(),
      phrases: [
        "Open the spike in \(.applicationName)"
      ],
      shortTitle: "Open spike",
      systemImageName: "hammer"
    )
  }
}
```

### `expo/app-intents/OpenSpikeIntent.swift`

Shape from the package's own example (`templates/examples/counter/IncreaseCounterIntent.swift`) and the SDK 58 docs
("Dispatch an invocation to JavaScript"). The invocation carries a name and two ids, never text.

```swift
import AppIntents
internal import ExpoAppIntents

/// Spike S11: open Gas and hand JavaScript an invocation that names a route and a synthetic entity id.
struct OpenSpikeIntent: AppIntent {
  static let title: LocalizedStringResource = "Open spike"
  static let openAppWhenRun: Bool = true

  @MainActor
  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(
      name: "openRoute",
      params: ["route": "spike/s11", "entity": "synthetic-1"]
    )
    return .result()
  }
}
```

Checked: `AppIntentDispatcher.shared.dispatch(name:params:)` `ios/AppIntentDispatcher.swift:68-76`;
`AppIntentParams` is `[String: AppIntentValue]`, which takes string literals (`ios/AppIntentValue.swift:4-11`). The
counter example returns `some IntentResult & ProvidesDialog` with `.result(dialog:)`. **Corrected:** the plain
`.result()` form used here is in the package too (`templates/examples/mail/DeleteDraftIntent.swift:20-28`:
`func perform() async throws -> some IntentResult { … return .result() }`), and the same file has
`static let authenticationPolicy: IntentAuthenticationPolicy = .requiresLocalDeviceAuthentication` (line 15).
`supportedModes` (the newer form named in the audit) has 0 hits in the tarball: not read, not used.

### `expo/features/spike/s11Intents.ts`

`expo-app-intents` is safe to import everywhere: it loads its native module with `requireOptionalNativeModule`
(`src/ExpoAppIntentsModule.ts:23`) and `useAppIntents` calls the handler once with an empty list when the module is
missing (`src/index.ts:68-70,157-161`).

```ts
import { useRouter } from "expo-router";
import {
  getPendingInvocationsAsync,
  isAvailable,
  removePendingInvocationAsync,
  useAppIntents,
  type AppIntentInvocation,
} from "expo-app-intents";

export type S11Seen = {
  /** "pending": found in the queue when JavaScript started. "live": arrived while JavaScript was running. */
  phase: "pending" | "live";
  seenAt: number;
  invocation: AppIntentInvocation;
  leftInQueue: number;
};

/** Module state on purpose: the spike page reads what the root handler saw before the page existed. */
export const s11Seen: S11Seen[] = [];
export const s11Available = isAvailable;

export function useS11Intents(): void {
  const router = useRouter();
  useAppIntents(async (pending, newIntent) => {
    const list = newIntent ? [newIntent] : pending;
    for (const invocation of list) {
      if (s11Seen.some((s) => s.invocation.id === invocation.id)) continue;
      const entry: S11Seen = { phase: newIntent ? "live" : "pending", seenAt: Date.now(), invocation, leftInQueue: -1 };
      s11Seen.push(entry);
      // Open only. An invocation never changes data.
      if (invocation.name === "openRoute" && invocation.params.route === "spike/s11") {
        router.push("/spike/s11" as never);
      }
      await removePendingInvocationAsync(invocation.id);
      entry.leftInQueue = (await getPendingInvocationsAsync()).length;
    }
  });
}
```

Checked: `useAppIntents(handler)` `src/index.ts:71`; handler arguments `(pendingIntents, newIntent | null)`
`src/ExpoAppIntents.types.ts:35-40`; `AppIntentInvocation { id, name, params, createdAt }` `:11-29`;
`removePendingInvocationAsync(id)` `src/index.ts:172`; `getPendingInvocationsAsync()` `:157`; `isAvailable()` `:24`.
The `as never` covers typed routes (`expo/app.json` `experiments.typedRoutes`) until the route types are regenerated.

### One line in `expo/app/_layout.tsx` (throwaway worktree only)

Inside `Layout()`, after `useSiriImport();` (`expo/app/_layout.tsx:85`):

```ts
useS11Intents();
```

with `import { useS11Intents } from "../features/spike/s11Intents";` at the top. The handler has to live at the root:
a hook inside the spike page would not exist on a cold start.

### `expo/app/spike/s11.tsx` (deep link `gas-anesthesia://spike/s11`)

`spike` is not a private route (`expo/content/appLock.ts:55-77`), so the lock cover does not sit over it.

```tsx
import React from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { getPendingInvocationsAsync } from "expo-app-intents";
import { s11Available, s11Seen } from "../../features/spike/s11Intents";

export default function SpikeS11() {
  const [, redraw] = React.useReducer((n: number) => n + 1, 0);
  const [queue, setQueue] = React.useState("not read");
  React.useEffect(() => {
    const id = setInterval(redraw, 500);
    return () => clearInterval(id);
  }, []);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 72 }}>
      <Text accessibilityRole="header" style={{ fontSize: 22, fontWeight: "700" }}>
        Spike S11
      </Text>
      <Text testID="s11-available">{"available: " + String(s11Available())}</Text>
      <Text testID="s11-count">{"invocations seen: " + s11Seen.length}</Text>
      {s11Seen.map((s) => (
        <Text key={s.invocation.id} selectable style={{ fontSize: 12, marginTop: 8 }}>
          {JSON.stringify(
            { ...s, ageMsWhenSeen: Math.round(s.seenAt - s.invocation.createdAt) },
            null,
            1,
          )}
        </Text>
      ))}
      <Pressable
        accessibilityRole="button"
        style={{ minHeight: 48, justifyContent: "center" }}
        onPress={() =>
          getPendingInvocationsAsync().then(
            (p) => setQueue(JSON.stringify(p)),
            (e) => setQueue("FAILED " + String(e)),
          )
        }
      >
        <Text style={{ fontSize: 17 }}>Read the queue now</Text>
      </Pressable>
      <Text testID="s11-queue" selectable style={{ fontSize: 12 }}>
        {queue}
      </Text>
    </ScrollView>
  );
}
```

## 4. Steps

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2); "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2); "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). `OUT=scratch/ultracode/c0b/s11`. `B=app.rork.anesthassist-medical-suite.dev`.

1. **Install** (lead, with the candidate stack; the entry made exact with `-- --save-exact`, `STACK-PLAN.md`
   section 1), then
   `npm ls expo-app-intents @expo/ui` (one `@expo/ui`). Add the config and files of sections 2 and 3.
2. **Prebuild:** `cd $WT/expo && APP_VARIANT=development npx expo prebuild -p ios --clean 2>&1 | tee $OUT/prebuild.log`.
   Record any line naming `expo-app-intents` or `inlineModules`. Then show the Swift reached the app target:
   `grep -n "AppIntentsSetup\|OpenSpikeIntent\|AppShortcuts" ios/Gasdev.xcodeproj/project.pbxproj | head` and
   `grep -rn "AppIntentsSetup" ios/Pods/Target\ Support\ Files/Pods-Gasdev/ExpoModulesProvider.swift`. If the
   widget target is in the same build, check the extension does not get them:
   `grep -c "AppIntentsSetup" ios/Pods/Target\ Support\ Files/Pods-ExpoWidgetsTarget/ExpoModulesProvider.swift`
   (expect 0 or no such file).
3. **Build** (the one simulator build). From the log record Swift errors in `app-intents/*.swift`, if any, word for
   word, and the lines of the App Intents metadata step (`grep -n -i "appintentsmetadataprocessor\|appintents" build.log | head -20`).
   On the built app: `ls "$APP/Metadata.appintents"` (the extracted metadata; the file names inside were not read, list them) and `grep -c "Open the spike" -r "$APP/Metadata.appintents"`.
4. **Install on "iPhone 17 Pro"**, start Metro (`npm run sim:metro` in `$WT/expo`), open the app once so the
   development client has a "most recent" bundle (`expo/app.config.ts:80-88`), then
   `xcrun simctl openurl <udid> "gas-anesthesia://spike/s11"`. Expect "available: true", "invocations seen: 0".
5. **The shortcut exists.** Open the Shortcuts app on the simulator
   (`xcrun simctl launch <udid> com.apple.shortcuts`); "Gas (dev)" is listed with "Open spike". Screenshot. Also
   search "Open spike" in Spotlight (swipe down on the Home Screen). Screenshot. If neither lists it, stop: no-go.
6. **Warm run.** With Gas open on Today, go to Shortcuts and tap "Open spike". Gas comes forward on the spike page
   with one entry, `phase: "live"`, `name: "openRoute"`, `params: {"route":"spike/s11","entity":"synthetic-1"}`,
   `leftInQueue: 0`. Screenshot.
7. **Cold run, three times.** `xcrun simctl terminate <udid> $B`. Start a recording
   (`xcrun simctl io <udid> recordVideo $OUT/cold-1.mov`), tap "Open spike" in Shortcuts, stop the recording when
   the spike page shows. Expect one entry with `phase: "pending"`, the same name and params, `leftInQueue: 0`, and
   `ageMsWhenSeen` (time from the intent's `perform()` to the JavaScript handler). Read the tap-to-page time off the
   recording. Repeat to `cold-2`, `cold-3`. Run once with the app lock on and the phone "locked" in Gas (leave Gas
   in the background past the lock time, or lock in Preferences): note whether the spike page or the lock cover
   shows, and that Today behind it is covered.
8. **What the invocation is at rest.** Stop Metro, `xcrun simctl terminate <udid> $B`, tap "Open spike" (the
   development client cannot load JavaScript, which is the point), then:
   ```sh
   D=$(xcrun simctl get_app_container <udid> $B data)
   python3 - "$D/Library/Preferences/$B.plist" <<'EOF'
   import plistlib, sys
   d = plistlib.load(open(sys.argv[1], "rb"))
   for k, v in d.items():
       if k.startswith("dev.expo.appintents"):
           print(k, v.decode() if isinstance(v, bytes) else v)
   EOF
   ```
   Expect the key `dev.expo.appintents.invocations.pending` (`ios/AppIntentInvocationStore.swift:16,35-37`, in
   `UserDefaults.standard`, `:24`) holding a JSON list with one object: `id`, `name`, `params`, `createdAt`
   (`ios/AppIntentInvocation.swift:6-12`). If the key is missing, the preferences daemon has not written yet: wait
   10 s and read again. Record the exact text. Start Metro, open Gas: the page shows that entry as `pending`; read
   the file again and expect an empty list.
9. **Twice before JavaScript.** Metro stopped, app terminated, run the shortcut twice. Start Metro and open Gas:
   two entries, both `pending`, one navigation result (the page is open once or twice: record which), queue empty.
10. **The older binary.** On "iPhone 18 Pro Max", which keeps the development build made from HEAD (no
    `ExpoAppIntents`), load this worktree's JavaScript and open `gas-anesthesia://spike/s11`: expect
    "available: false", no error, Today still opens (the root hook ran with an empty list). **Control first
    (corrected):** load the tree without this spike's files (commit B1 of `STACK-PLAN.md` section 5) on that
    binary and record whether Today opens; a red screen there comes from the rest of the candidate stack
    (expo-router 58.1.2 JavaScript on a 58.0.35 binary, for one), and then this step is "not judged".
11. **iOS 18: open until the owner installs the runtime** (steps 5 to 8 on "Gas 18"). Step 5 to 7 once on
    "iPhone 18 Pro Max" with the candidate build only if a second install is cheap; otherwise leave iOS 27.2 as not run.
12. **Web (corrected):** `dev.expo.appintents` is a Swift string and is never in a JavaScript bundle, so the old
    grep was empty. Make a web export of the tree with this spike's files and check two things:
    `grep -rl "ExpoAppIntents" <export>/_expo/static/js | wc -l` is 1 or more (the optional lookup is bundled), and
    the exported page loads once in a browser with no page error (the handler is called with an empty list on the
    web): serve the folder and open `/spike/s11`, expect "available: false".

## 5. What to record

| Measure | How |
|---|---|
| Prebuild and build exit codes; Swift errors word for word | steps 2, 3 |
| Metadata folder present and holding the phrase | step 3 |
| Shortcut listed in Shortcuts and Spotlight | step 5 |
| Cold run: lands on `/spike/s11`, 3 of 3; tap-to-page seconds; `ageMsWhenSeen` | step 7 |
| The stored invocation, exact JSON, and the key it sits under | step 8 |
| Queue length after handling | steps 6 to 9 (`leftInQueue`, the file) |
| Old binary: no error | step 10 |

## 6. Go / no-go

The plan gives no number for this spike. The numbers below are this agent's and are marked.

- **Inline modules build: go** when prebuild and the build exit 0 with the three Swift files compiled into the app
  target and `Metadata.appintents` in the app. A Swift 6 or inline-modules error that needs a change outside
  `app-intents/` is a no-go for C11.3 as written (then: write the three intents in the local module `gas-system`
  instead and ask the lead; that route was not read here).
- **Cold start: go** when 3 of 3 cold runs end on `/spike/s11` with `phase: "pending"` and the right name and
  params, and the warm run shows `phase: "live"`. One miss in three is a no-go until explained. Tap-to-page time is
  recorded; over 3 s on the simulator (this agent's mark, not the plan's) goes to the lead as a risk, since the
  development client adds its own start-up.
- **Pending invocation: go** when the stored object holds only `id`, `name`, `params` with the two ids, and
  `createdAt`, under the app's own preferences (not an App Group), and the list is empty after handling. Any
  free text in it, or an entry that survives handling, is a no-go.
- **Old binary: go** when step 10 shows no error.

## 7. What a simulator cannot show (phone list, never marked done by a session)

- The phrase by voice through Siri; the Action Button; Spotlight with Gas closed on a phone.
- The shortcut run from a locked phone (iOS asks for the passcode first; then Gas's own lock cover).
- A TestFlight build: the metadata extracted in a Release archive made by EAS.
- Data protection of the preferences file after a restart before the first unlock.
- VoiceOver in the Shortcuts list.

## 8. Not read

- Apple's App Intents pages (`openAppWhenRun`, `supportedModes`, authentication policy) were not opened in this
  session; the Swift follows the package's own example and docs only.
- Whether `xcrun simctl` can run an App Shortcut by name without the Shortcuts app.
- How `expo-modules-autolinking` 58.1.0 adds the watched Swift files to the Xcode project (the build files were
  listed, `expo/node_modules/expo-modules-autolinking/build/inlineModules/`, not read line by line). Step 2 checks it.
- The exact name of the metadata file inside `Metadata.appintents`.
