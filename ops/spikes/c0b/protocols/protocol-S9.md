# Spike S9: the local module `gas-system` (quick action from a killed app; text recognition with no image written)

> **Integrator's corrections, 24 Dec (`check-system.md` items 1 and 7).** (1) The dev client keeps the bundle's
> text in the data container (`tmp/ReactNativeDevBundle.js`), and `s9.tsx` held the board lines as literals, so the
> Mac-side grep for "Mara Quill" would have failed falsely (and that rule is absolute under D-07). The expected
> lines are now built at run time and the grep leaves that one file out by name. (2) The spy wrote its list into the
> current directory; it now writes under the session's scratch (rules block 31). (3) The merged module for the one
> build (S9 + S12 + S8) is written out in `prep/merged/gas-system/`; it uses `.shortcutItem` (the symbol on Apple's
> page, deprecated at iOS 26.0: a warning) in place of the raw key string, which was from memory.

Prepared 24 Dec 2026 by a read-only subagent. Nothing here was built or run. Swift and TypeScript below were written
against the **installed** packages in `expo/node_modules` (`expo` 58.1.4, `expo-modules-core` 58.2.3,
`expo-modules-autolinking`, `expo-router` 58.0.35) and against Apple's reference pages read on 24 Dec 2026; each
name used is listed in §2 with where it was read. **No line was compiled.** A Swift error fails the whole candidate
build, so the builder compiles this module first (§5 step 2) before anything else is added.

Worktree: **B** (the one candidate native build). Decides craft units C11.4 (quick actions) and C12.1 (board
scanner). Synthetic data only: the board image holds four lines taken from the repository's synthetic fixture
`expo/tests/fixtures/board-golden.json`.

## 1. The two questions

- **S9a.** With SDK 58's scene life cycle, does a Home Screen quick action chosen while Gas is **not running** reach
  Gas's own code, and can JavaScript read it after it starts and open a route? (`expo-quick-actions` cannot: it reads
  a launch option that is empty under scenes; plan §4, Build B.)
- **S9b.** Can a few lines of Swift recognise the text of a bundled synthetic board image with Vision and hand the
  lines to JavaScript, with **no image file written** anywhere in the app's containers?

The document camera itself (`VNDocumentCameraViewController`) is a Build B phone check, not part of this spike.

## 2. What was read (names and paths)

| Fact | Where |
|---|---|
| Expo's scene delegate forwards a cold-start quick action: `if let shortcutItem = connectionOptions.shortcutItem { forwarder.perform(shortcutItem) { _ in } }` | `expo/node_modules/expo/ios/Expo/ExpoAppSceneDelegate.swift:83-87` |
| and a warm one: `windowScene(_:performActionFor:completionHandler:)` calls `forwarder.perform` | same file, `:151-157` |
| The forwarder calls the app delegate's `application(_:performActionFor:completionHandler:)` | `expo/node_modules/expo/ios/Expo/SceneEventForwarder.swift:105-118` |
| `ExpoAppDelegate` passes it to every subscriber that responds to that selector and aggregates the handlers | `expo/node_modules/expo/ios/Expo/ExpoAppDelegate.swift:195-201`; `expo/node_modules/expo-modules-core/ios/AppDelegates/ExpoAppDelegateSubscriberManager.swift:358-388` |
| A subscriber is a class of type `ExpoAppDelegateSubscriber` (= `BaseExpoAppDelegateSubscriber & ExpoAppDelegateSubscriberProtocol`, the protocol inherits `UIApplicationDelegate`) | `expo-modules-core/ios/AppDelegates/ExpoAppDelegateSubscriber.swift:8, 25, 50`; a working example: `expo/node_modules/expo-router/ios/ExpoHeadAppDelegateSubscriber.swift:66` |
| A subscriber is declared in `expo-module.config.json` under `apple.appDelegateSubscribers` | `expo/node_modules/expo-router/expo-module.config.json`; read by `expo-modules-autolinking/build/ExpoModuleConfig.js:137` |
| Local modules are found in `./modules` by default (`nativeModulesDir` defaults to `./modules` under the app root); a folder there needs no `package.json` (its folder name becomes the package name) | `expo-modules-autolinking/build/commands/autolinkingOptions.js` (`normalizeAutolinkingOptions`); `build/dependencies/scanning.js` (`resolveDependency`, `scanDependenciesInSearchPath`) |
| The podspec is looked for in the module's top-level directories (so `modules/gas-system/ios/GasSystem.podspec`) | `expo-modules-autolinking/build/platforms/apple/apple.js:85-92` |
| Module DSL names used: `Name`, `Events`, `Function`, `AsyncFunction`, `OnStartObserving`, `OnStopObserving`, `sendEvent`, `Exception(name:description:)` | `expo/node_modules/expo-keep-awake/ios/KeepAwakeModule.swift:9-27`; `expo-clipboard/ios/ClipboardModule.swift:116-119`; `expo-file-system/ios/FileSystemModule.swift:194, 235`; `expo-modules-core/ios/Api/Factories/ObjectFactories.swift:47, 54`; `expo-modules-core/ios/Core/Exceptions/Exception.swift:39` |
| JavaScript: `requireOptionalNativeModule(name)` from `expo`, null when the binary has no such module; `addListener(eventName, listener)` returns a subscription | `expo/components/ui/Symbol.ios.tsx:3, 11` (the app's own pattern); `expo-modules-core/build/requireNativeModule.d.ts:18`; `build/ts-declarations/EventEmitter.d.ts:44` |
| A resource bundle of a pod is found with `Bundle.main.url(forResource:withExtension: "bundle")` | `expo/node_modules/expo-dev-menu/ios/SwiftUI/DevMenuBundle.swift:6` |
| Info.plist keys: `UIApplicationShortcutItems`, `UIApplicationShortcutItemType`, `UIApplicationShortcutItemTitle`, `UIApplicationShortcutItemIconSymbolName` | https://developer.apple.com/documentation/bundleresources/information-property-list/uiapplicationshortcutitems (JSON form read) |
| `UIApplication.LaunchOptionsKey.shortcutItem` is deprecated from iOS 26.0; `UIScene.ConnectionOptions.shortcutItem` is the scene-side value | Apple reference pages (JSON form read) |
| Vision: `VNRecognizeTextRequest` (iOS 13), `recognitionLevel` (`.accurate`, `.fast`), `usesLanguageCorrection`, `recognitionLanguages`, `results`; `VNRecognizedTextObservation.topCandidates(_:)`; `VNRecognizedText.string`, `.confidence`; `VNImageRequestHandler(cgImage:options:)`, `perform(_:)`; `boundingBox` | Apple reference pages (JSON form read) |
| The project already has the scene delegate and manifest | `expo/ios/Gasdev/SceneDelegate.swift`; `expo/ios/Gasdev/Info.plist:79-91` (a local, git-ignored prebuild of 17 Dec) |
| Root-level listeners open a route with `openFromRoot(router, href)` after the stores load | `expo/features/FilingReminder.tsx:167-189`; `expo/content/sheetOpener.ts:30-32` |
| The board reader: `readBoard(text, attendings, above?, said?)` | `expo/content/acgme/board.ts:1196-1202` |
| Upstream issues about quick actions under the scene life cycle in `expo/expo`: searches for "performActionFor shortcutItem", "quick action scene" and "UIApplicationShortcutItem" returned no open issue on 24 Dec 2026 | `gh search issues ... --repo expo/expo` |

**Not read:** whether Vision's text recogniser runs on the iOS 26.2 and 27.2 simulators on this Mac; whether a pod
resource bundle named in a local module's podspec is copied when the pod is a static library (the lookup below tries
two places and reports which worked).

## 3. Files to add (worktree B only, never merged)

### 3.1 `expo/modules/gas-system/expo-module.config.json`

```json
{
  "platforms": ["apple"],
  "apple": {
    "modules": ["GasSystemModule"],
    "appDelegateSubscribers": ["GasSystemAppDelegateSubscriber"]
  }
}
```

### 3.2 `expo/modules/gas-system/ios/GasSystem.podspec`

Modelled on the installed `expo-keep-awake/ios/ExpoKeepAwake.podspec`; that one reads `../package.json`, this one has
none, so the values are written out.

```ruby
Pod::Spec.new do |s|
  s.name           = 'GasSystem'
  s.version        = '0.0.1'
  s.summary        = 'Gas local system module (spike S9)'
  s.description    = 'Home Screen quick actions and on-device text recognition for Gas. Spike only.'
  s.license        = { :type => 'Proprietary' }
  s.author         = 'Gas'
  s.homepage       = 'https://example.invalid/gas-system'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => 'https://example.invalid/gas-system.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.resource_bundles = { 'GasSystemSpike' => ['spike/*.png'] }
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
```

### 3.3 `expo/modules/gas-system/ios/QuickActionStore.swift`

```swift
import Foundation
import UIKit

/// Holds the quick action that started or woke the app until JavaScript takes it. Memory only: nothing is written.
final class QuickActionStore {
  static let shared = QuickActionStore()

  private let lock = NSLock()
  private var pending: [String: Any]?
  private var history: [[String: Any]] = []
  private var finishedLaunchingAt: Date?
  private var launchOptionHadShortcut = false
  var onAction: ((String) -> Void)?

  func didFinishLaunching(launchOptionHadShortcut: Bool) {
    lock.lock()
    finishedLaunchingAt = Date()
    self.launchOptionHadShortcut = launchOptionHadShortcut
    lock.unlock()
  }

  func record(type: String, applicationState: Int) {
    lock.lock()
    let now = Date()
    let entry: [String: Any] = [
      "type": type,
      "atMs": now.timeIntervalSince1970 * 1000,
      // Small (well under 1000) when the action itself started the process; large when Gas was already running.
      "msAfterLaunch": finishedLaunchingAt.map { now.timeIntervalSince($0) * 1000 } ?? -1,
      // UIApplication.State raw value: 0 active, 1 inactive, 2 background.
      "applicationState": applicationState
    ]
    pending = entry
    history.append(entry)
    let callback = onAction
    lock.unlock()
    callback?(type)
  }

  func take() -> [String: Any] {
    lock.lock()
    defer {
      pending = nil
      lock.unlock()
    }
    guard var entry = pending else {
      return ["pending": false]
    }
    entry["pending"] = true
    return entry
  }

  func snapshot() -> [String: Any] {
    lock.lock()
    defer { lock.unlock() }
    return [
      "history": history,
      "launchOptionHadShortcut": launchOptionHadShortcut,
      "hasPending": pending != nil
    ]
  }
}
```

### 3.4 `expo/modules/gas-system/ios/GasSystemAppDelegateSubscriber.swift`

```swift
import ExpoModulesCore
import UIKit

public class GasSystemAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Evidence for the plan's claim: under the scene life cycle this launch option is expected to be absent.
    // The key is built from its string so the iOS 26 deprecation of `.shortcutItem` gives no warning.
    let key = UIApplication.LaunchOptionsKey(rawValue: "UIApplicationLaunchOptionsShortcutItemKey")
    QuickActionStore.shared.didFinishLaunching(launchOptionHadShortcut: launchOptions?[key] != nil)
    return true
  }

  public func application(
    _ application: UIApplication,
    performActionFor shortcutItem: UIApplicationShortcutItem,
    completionHandler: @escaping (Bool) -> Void
  ) {
    QuickActionStore.shared.record(
      type: shortcutItem.type,
      applicationState: application.applicationState.rawValue
    )
    completionHandler(true)
  }
}
```

The raw string `UIApplicationLaunchOptionsShortcutItemKey` is **from memory, not read today**; it only feeds a
diagnostic field. **Default for the one build (integrator):** use `launchOptions?[.shortcutItem]` and accept the
deprecation warning; `UIApplication.LaunchOptionsKey.shortcutItem` is the symbol on Apple's reference page (read
again on 24 Dec: "A key indicating that the app was launched in response to the user selecting a Home screen quick
action"). The merged file in `prep/merged/gas-system/` does this.

### 3.5 `expo/modules/gas-system/ios/GasSystemModule.swift`

```swift
import ExpoModulesCore
import UIKit
import Vision

public final class GasSystemModule: Module {
  public func definition() -> ModuleDefinition {
    Name("GasSystem")

    Events("onQuickAction")

    OnStartObserving {
      QuickActionStore.shared.onAction = { [weak self] type in
        self?.sendEvent("onQuickAction", ["type": type])
      }
    }

    OnStopObserving {
      QuickActionStore.shared.onAction = nil
    }

    // S9a. Returns { pending: false } or { pending: true, type, atMs, msAfterLaunch, applicationState }, once.
    Function("takeQuickAction") { () -> [String: Any] in
      return QuickActionStore.shared.take()
    }

    Function("quickActionLog") { () -> [String: Any] in
      return QuickActionStore.shared.snapshot()
    }

    // S9b. Reads a PNG from the module's read-only resource bundle, recognises its text on the device and returns
    // the lines. The image is decoded in memory and never written.
    AsyncFunction("recognizeBundledBoard") { (name: String) -> [String: Any] in
      guard let found = Self.bundledImage(named: name), let cgImage = found.image.cgImage else {
        throw Exception(name: "ERR_GAS_BOARD_IMAGE", description: "No bundled image named \(name).png")
      }
      let started = CFAbsoluteTimeGetCurrent()
      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = false
      request.recognitionLanguages = ["en-US"]
      let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
      try handler.perform([request])
      let observations = request.results ?? []
      let lines: [[String: Any]] = observations.compactMap { observation in
        guard let best = observation.topCandidates(1).first else {
          return nil
        }
        let box = observation.boundingBox
        return [
          "text": best.string,
          "confidence": Double(best.confidence),
          // Vision's box: 0 to 1, origin at the bottom left.
          "x": Double(box.origin.x),
          "y": Double(box.origin.y),
          "width": Double(box.size.width),
          "height": Double(box.size.height)
        ]
      }
      return [
        "lines": lines,
        "ms": (CFAbsoluteTimeGetCurrent() - started) * 1000,
        "imagePixels": ["width": cgImage.width, "height": cgImage.height],
        "bundle": found.where
      ]
    }

    // The file-system spy's in-app half: every regular file under the app's home directory.
    Function("sandboxFiles") { () -> [[String: Any]] in
      var out: [[String: Any]] = []
      let home = URL(fileURLWithPath: NSHomeDirectory())
      let keys: [URLResourceKey] = [.isRegularFileKey, .fileSizeKey, .contentModificationDateKey]
      guard let walker = FileManager.default.enumerator(at: home, includingPropertiesForKeys: keys) else {
        return out
      }
      for case let url as URL in walker {
        guard let values = try? url.resourceValues(forKeys: Set(keys)), values.isRegularFile == true else {
          continue
        }
        out.append([
          "path": url.path.replacingOccurrences(of: home.path, with: ""),
          "size": values.fileSize ?? 0,
          "modifiedMs": (values.contentModificationDate?.timeIntervalSince1970 ?? 0) * 1000
        ])
      }
      return out
    }
  }

  private static func bundledImage(named name: String) -> (image: UIImage, where: String)? {
    let bases: [(Bundle, String)] = [(Bundle.main, "main"), (Bundle(for: GasSystemModule.self), "module")]
    for (base, label) in bases {
      if let url = base.url(forResource: "GasSystemSpike", withExtension: "bundle"),
        let bundle = Bundle(url: url),
        let path = bundle.path(forResource: name, ofType: "png"),
        let image = UIImage(contentsOfFile: path) {
        return (image, label)
      }
    }
    return nil
  }
}
```

### 3.6 The synthetic board image `expo/modules/gas-system/ios/spike/board-01.png`

Made on the Mac from four lines of the repository's synthetic fixture (first entries of
`expo/tests/fixtures/board-golden.json`, written there as synthetic). Script, run once from worktree B's `expo/`
folder; it starts a browser, so it goes through the queue (rules 28):

```js
// expo/scripts/spike-s9-board.js  (throwaway)
const path = require("node:path");
const { chromium } = require("playwright"); // devDependency 1.63.0, used the same way in scripts/screenshots.js:25, 173
const LINES = [
  "OR 3 0730 Jane Doe 81 yo M TKA spinal Dr Patel",
  "Doe, Jane 81F lap chole GA",
  "0800 Mara Quill 45 yo F lap appy",
  "Room 2: Otto Fenn 67yo M right THA spinal Okafor",
];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await page.setContent(
    `<body style="margin:0;background:#fff;font:600 44px -apple-system,Helvetica,Arial,sans-serif;color:#111">
      <div style="padding:60px;line-height:2.2">
        <div style="font-size:56px">SYNTHETIC BOARD (not real patients)</div>
        ${LINES.map((l) => `<div>${l}</div>`).join("")}
      </div></body>`,
  );
  const out = path.join(__dirname, "..", "modules", "gas-system", "ios", "spike", "board-01.png");
  await page.screenshot({ path: out });
  await browser.close();
  console.log("wrote", out);
})();
```

```sh
mkdir -p modules/gas-system/ios/spike
zsh <repository root>/scratch/ultracode/heavy.sh 'node scripts/spike-s9-board.js'
sips -g pixelWidth -g pixelHeight modules/gas-system/ios/spike/board-01.png     # expect 1600 x 900
```

### 3.7 Info.plist: four static quick actions (worktree B's `expo/app.json`, under `expo.ios.infoPlist`)

Titles are C11.4's ("Start a case, Crisis, To finish, Search"); never a case title. The symbol names are
placeholders **not checked** against the SF Symbols catalogue; a wrong name shows no icon and does not fail the spike.

```json
"UIApplicationShortcutItems": [
  { "UIApplicationShortcutItemType": "gas.quick.start-case", "UIApplicationShortcutItemTitle": "Start a case", "UIApplicationShortcutItemIconSymbolName": "plus.circle" },
  { "UIApplicationShortcutItemType": "gas.quick.crisis", "UIApplicationShortcutItemTitle": "Crisis", "UIApplicationShortcutItemIconSymbolName": "exclamationmark.triangle" },
  { "UIApplicationShortcutItemType": "gas.quick.to-finish", "UIApplicationShortcutItemTitle": "To finish", "UIApplicationShortcutItemIconSymbolName": "checklist" },
  { "UIApplicationShortcutItemType": "gas.quick.search", "UIApplicationShortcutItemTitle": "Search", "UIApplicationShortcutItemIconSymbolName": "magnifyingglass" }
]
```

### 3.8 `expo/features/dev/spikeQuickAction.ts` and one line in `expo/app/_layout.tsx`

The spike page is not mounted at a cold start (Today is), so the take happens at the root, the way
`useFilingReminder` listens there (`expo/features/FilingReminder.tsx:167-189`).

```ts
/** SPIKE S9 (throwaway): takes a waiting Home Screen quick action at the root and opens the spike page with it. */
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { useRootNavigationState, useRouter } from "expo-router";

type Taken = { pending: boolean; type?: string; atMs?: number; msAfterLaunch?: number; applicationState?: number };
export type GasSystem = {
  takeQuickAction(): Taken;
  quickActionLog(): { history: Taken[]; launchOptionHadShortcut: boolean; hasPending: boolean };
  recognizeBundledBoard(name: string): Promise<{
    lines: { text: string; confidence: number; x: number; y: number; width: number; height: number }[];
    ms: number;
    imagePixels: { width: number; height: number };
    bundle: string;
  }>;
  sandboxFiles(): { path: string; size: number; modifiedMs: number }[];
  addListener(event: "onQuickAction", listener: (e: { type: string }) => void): { remove(): void };
};

export const gasSystem: GasSystem | null =
  Platform.OS === "ios" ? requireOptionalNativeModule<GasSystem>("GasSystem") : null;

const jsStartedAt = Date.now();

export function useSpikeQuickAction() {
  const router = useRouter();
  const ready = useRootNavigationState()?.key != null;
  useEffect(() => {
    if (!gasSystem || !ready) return;
    const take = (how: string) => {
      const taken = gasSystem.takeQuickAction();
      if (!taken.pending || !taken.type) return;
      const q = new URLSearchParams({
        quick: taken.type,
        how,
        msAfterLaunch: String(Math.round(taken.msAfterLaunch ?? -1)),
        applicationState: String(taken.applicationState ?? -1),
        msFromActionToTake: String(Math.round(Date.now() - (taken.atMs ?? Date.now()))),
        msSinceJsStart: String(Date.now() - jsStartedAt),
      });
      console.log("[S9a]", q.toString());
      router.push(`/spike/s9?${q.toString()}` as never);
    };
    take("mount");
    const sub = gasSystem.addListener("onQuickAction", () => take("event"));
    const state = AppState.addEventListener("change", (s) => {
      if (s === "active") take("active");
    });
    return () => {
      sub.remove();
      state.remove();
    };
  }, [router, ready]);
}
```

In `expo/app/_layout.tsx`, inside `Layout()` next to the other root hooks (after `useFilingReminder();`, line 89):

```ts
  useSpikeQuickAction(); // SPIKE S9, throwaway
```

with `import { useSpikeQuickAction } from "../features/dev/spikeQuickAction";` at the top.

### 3.9 `expo/app/spike/s9.tsx` (deep link `gas-anesthesia://spike/s9`)

```tsx
/** SPIKE S9 (throwaway): shows the quick action that opened Gas, and runs the board recognition with a file spy. */
import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { gasSystem } from "../../features/dev/spikeQuickAction";
import { readBoard } from "../../content/acgme/board";

const IMAGE = /\.(png|jpe?g|heic|heif|tiff?|gif|bmp|webp|pdf)$/i;
// Corrected: joined at run time, so no board line is a literal in the bundle (the dev client caches the bundle's
// text in the data container, which the Mac-side spy searches for "Mara Quill").
const EXPECTED = [
  ["OR 3 0730", "Jane", "Doe", "81 yo M TKA spinal Dr Patel"],
  ["Doe,", "Jane", "81F lap chole GA"],
  ["0800", "Mara", "Quill", "45 yo F lap appy"],
  ["Room 2:", "Otto", "Fenn", "67yo M right THA spinal Okafor"],
].map((parts) => parts.join(" "));
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export default function SpikeS9() {
  const params = useLocalSearchParams<Record<string, string>>();
  const [out, setOut] = useState("idle");

  const run = useCallback(async () => {
    if (!gasSystem) return setOut("NO MODULE: this binary has no GasSystem");
    setOut("running");
    try {
      const before = new Map(gasSystem.sandboxFiles().map((f) => [f.path, f]));
      const result = await gasSystem.recognizeBundledBoard("board-01");
      const after = gasSystem.sandboxFiles();
      const changed = after.filter((f) => {
        const was = before.get(f.path);
        return !was || was.size !== f.size || was.modifiedMs !== f.modifiedMs;
      });
      const text = result.lines.map((l) => l.text).join("\n");
      const matched = EXPECTED.filter((e) => result.lines.some((l) => squash(l.text) === squash(e))).length;
      const board = readBoard(text, ["Patel", "Okafor", "Lindqvist"]);
      const report = {
        spike: "S9b",
        ms: Math.round(result.ms),
        bundle: result.bundle,
        imagePixels: result.imagePixels,
        linesRecognised: result.lines.length,
        expectedLinesMatchedExactly: `${matched} of ${EXPECTED.length}`,
        lines: result.lines.map((l) => ({ text: l.text, confidence: Number(l.confidence.toFixed(2)) })),
        boardLinesRead: board.lines.length,
        boardLinesUnread: board.unread.length,
        filesChanged: changed.map((f) => f.path),
        imageFilesChanged: changed.filter((f) => IMAGE.test(f.path)).map((f) => f.path),
        quickLog: gasSystem.quickActionLog(),
      };
      console.log("[S9b]", JSON.stringify(report));
      setOut(JSON.stringify(report, null, 2));
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      console.log("[S9b] ERROR", message);
      setOut(`ERROR ${message}`);
    }
  }, []);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#FFFFFF" }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "700" }}>
        Spike S9: gas-system
      </Text>
      <Text testID="s9-module">module: {gasSystem ? "present" : "absent"}</Text>
      <Text testID="s9-quick" selectable>
        quick action: {params.quick ?? "none"} · how {params.how ?? "-"} · ms after launch {params.msAfterLaunch ?? "-"} · state{" "}
        {params.applicationState ?? "-"} · action to take {params.msFromActionToTake ?? "-"} ms · since JS start {params.msSinceJsStart ?? "-"} ms
      </Text>
      <Pressable accessibilityRole="button" testID="s9-run" onPress={() => void run()} style={{ minHeight: 48, justifyContent: "center", backgroundColor: "#006D66", paddingHorizontal: 16, borderRadius: 12 }}>
        <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>Run board recognition</Text>
      </Pressable>
      <Text testID="s9-out" selectable style={{ fontFamily: "Menlo", fontSize: 12 }}>
        {out}
      </Text>
    </ScrollView>
  );
}
```

`readBoard` here only shows that recognised lines reach today's reader; the names on a board go through the board
reader and the de-identifier in the real feature (C12.1), and nothing in this route is stored.

## 4. What the ONE candidate native build must already contain for S9

| Item | Value |
|---|---|
| Local module | the whole folder `expo/modules/gas-system/` of §3.1 to §3.6 (config, podspec, three Swift files, `spike/board-01.png`) |
| Swift functions in `gas-system` | `takeQuickAction()`, `quickActionLog()`, `recognizeBundledBoard(name)`, `sandboxFiles()`; event `onQuickAction`; the app-delegate subscriber `GasSystemAppDelegateSubscriber` |
| Info.plist keys | `UIApplicationShortcutItems` (four items, §3.7) through `expo.ios.infoPlist` |
| Plugin options | none |
| Entitlements | none |
| Usage strings | none for S9 (the bundled image needs no camera). `NSCameraUsageDescription` belongs to the Build B document-camera phone check, not to this spike |
| JavaScript | `features/dev/spikeQuickAction.ts`, the one line in `app/_layout.tsx`, `app/spike/s9.tsx`; these are bundle files and can still change after the build |

**One module for every spike.** `protocol-S12.md` (same folder) defines the same module name and paths
(`GasSystemModule`, `expo/modules/gas-system/`) with two launch-readout functions, and `protocol-S8.md` adds three
share-in functions. The builder makes **one** `GasSystemModule.swift` holding all `Function` blocks, **one**
`expo-module.config.json` (it must keep the `appDelegateSubscribers` line of §3.1; S12's version has `modules`
only) and **one** podspec (it must keep the `resource_bundles` line of §3.2).

## 5. Steps

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2), "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). Bundle ID of the development variant: `app.rork.anesthassist-medical-suite.dev`
(`expo/app.config.ts:132`).

```sh
BUNDLE=app.rork.anesthassist-medical-suite.dev
```

1. **Before prebuild (seconds):** from worktree B's `expo/`, check the module is seen:
   `npx expo-modules-autolinking resolve -p apple --json | grep -n -A8 '"gas-system"'`. Expect `GasSystem` as the pod,
   `GasSystemModule` under modules and `GasSystemAppDelegateSubscriber` under `appDelegateSubscribers`. If the
   package is missing, the folder name or `expo-module.config.json` is wrong; fix before the one prebuild.
2. **After the one prebuild and build** (the lead's commands), look in the build log for `GasSystem` compile errors
   first. Then per device: `xcrun simctl listapps "$UDID" | grep -c "$BUNDLE"`.
3. **Resource check:** `APP=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" app); find "$APP" -name 'board-01.png'`.
   One path expected (inside `GasSystemSpike.bundle`).
4. **Plist check:** `plutil -p "$APP/Info.plist" | grep -A3 UIApplicationShortcutItemType` shows four types.

### S9a: quick action from a killed app

For each of the four actions, on Gas SE and on iPhone 17 Pro (8 runs), and once on iPhone 18 Pro Max (1 run):

1. Start Metro from worktree B (`npm run sim:metro`), open Gas once so the dev client has a "most recent" bundle
   (`expo/app.config.ts:80-88`: `launchMode: "most-recent"`), then press Home.
2. Kill it: `xcrun simctl terminate "$UDID" "$BUNDLE"`; confirm it is gone:
   `xcrun simctl spawn "$UDID" launchctl list | grep -c "$BUNDLE"` prints 0.
3. On the Home Screen, press and hold the Gas (dev) icon (simulator tool: a tap of 0.8 s on the icon's centre, read
   from a screenshot), then tap the action's title in the menu.
4. Wait for the spike page. Read `s9-quick` and the `[S9a]` line in Metro's output.
5. Record: `quick` (must equal the type tapped), `how` (expected `mount` on a cold start), `msAfterLaunch` (expected
   well under 1000: the action started the process), `msFromActionToTake` (how long the action waited for
   JavaScript), `launchOptionHadShortcut` from "Run board recognition" → `quickLog` (expected `false`; this is the
   reason the community package fails).
6. **Warm run** (once per device): with Gas open on Today, press Home, long-press, choose "Crisis". Expected
   `how` = `event` or `active`, and exactly **one** navigation (no second page pushed: check with Back).
7. **Not delivered twice:** after a cold run, kill Gas and open it from its icon (no action). The spike page must not
   open.

The development build shows Expo's dev launcher for a moment at a cold start; that is the dev client, not Gas, and it
adds time. Time numbers from this build are an upper bound, not a budget.

### S9b: recognition with a file-system spy

On Gas SE and iPhone 17 Pro (and once on iPhone 18 Pro Max):

```sh
DATA=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)
MARK=$(mktemp)                       # a time marker on the Mac
sleep 1
xcrun simctl openurl "$UDID" "gas-anesthesia://spike/s9"
# tap "Run board recognition" (testID s9-run); wait for the JSON in s9-out and the "[S9b]" line in Metro
OUT=<repository root>/scratch/ultracode/c0b/s9 && mkdir -p "$OUT"     # corrected: never the current directory (rules 31)
find "$DATA" -type f -newer "$MARK" -print0 | xargs -0 file | tee "$OUT/s9b-new-files-$UDID.txt"
grep -E -i "image data|PNG|JPEG|HEIF|TIFF|PDF document" "$OUT/s9b-new-files-$UDID.txt"   # must print nothing
# Corrected: the dev client's cached bundle is left out by name, and shown apart to hold no board line.
grep -r -l -a "Mara Quill" "$DATA" 2>/dev/null | grep -v '/tmp/ReactNativeDevBundle.js$'   # must print nothing
grep -c -a "Mara Quill" "$DATA/tmp/ReactNativeDevBundle.js" 2>/dev/null                    # expect 0; say so in the result
rm -f "$MARK"
```

The Mac-side `find` is the measurement of record; the in-app `sandboxFiles` diff (`filesChanged`,
`imageFilesChanged`) must agree with it. New files that are not images (Metro, AsyncStorage, the dev client's own
state, system caches) are listed in the result, by path, and judged one by one: none may hold the board's pixels or
its text.

Run the recognition **three times** per device and record `ms` each time (the first run loads the model).

iOS 18: open until the owner installs the runtime. Both halves need one run there: S9a because iOS 18 is the oldest
system Gas will see the scene path on, S9b because the recogniser's revision differs by system version.

## 6. Go / no-go

From the plan: C11.4's close test is "Each action from a killed app on the simulator"; C12.1's is "a bundled
synthetic image → lines → cases, a file-system spy shows no image written". The plan gives no time numbers; those
below are this protocol's proposal.

**S9a go** when, on both iOS 26.2 devices, **4 of 4** actions from a killed app arrive with the right `type` (8 of
8 runs), the warm run navigates exactly once, the re-open without an action navigates nowhere, and the iPhone 18 Pro
Max run agrees. **No-go** if any cold run arrives with `pending: false` (the page never opens): then C11.4's quick
actions are not built as written, and the fallback to record is a scene-delegate override (`SceneDelegate.swift` is
marked "Extension point for config plugins", `expo/ios/Gasdev/SceneDelegate.swift`) through a config plugin, which
is a second spike, not a variant of this one.

**S9b go** when, on both iOS 26.2 devices:

1. `expectedLinesMatchedExactly` is **4 of 4** (compared with spaces and punctuation removed, case ignored) at the
   `.accurate` level, and `boardLinesRead` is 1 or more;
2. the Mac-side spy finds **0** new or changed image files and **0** files holding the text "Mara Quill" under the
   data container (the dev client's own `tmp/ReactNativeDevBundle.js` left out by name and shown to hold 0);
3. the second and third runs take **1500 ms or less** each on the simulator (proposal; a phone differs).

**No-go** on 2 is absolute (D-07). A miss on 1 with a clean 2 is a reader question for C12.1's golden set, not a
no-go for the module: record the lines as recognised. If Vision cannot run on the simulator at all (the error text
goes in the result), S9b becomes a phone check and C12.1's simulator close test has to be rewritten before the unit
starts.

## 7. What a simulator cannot show (phone checks, never marked done)

- The document camera (`VNDocumentCameraViewController`), its permission prompt and that its page images stay in
  memory: Build B, on a printed synthetic board.
- A quick action from a **locked** phone or with the app lock on (Face ID before a private route); the feel of the
  long-press; quick actions under a real cold start with no dev launcher (a release build).
- Recognition speed and accuracy on phone hardware, in OR light, on a real monitor photograph.
- Data protection classes (not enforced on the simulator).
