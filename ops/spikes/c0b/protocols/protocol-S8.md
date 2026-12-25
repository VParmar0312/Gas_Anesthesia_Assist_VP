# Spike S8: share a note into Gas (where the text rests, and whether both URL schemes survive)

> **Integrator's corrections, 24 Dec (`check-system.md` items 1, 2, 4, 5, 6).** (1) The dev client keeps the whole
> JavaScript bundle on disk inside Gas's data container (`tmp/ReactNativeDevBundle.js`, 16.6 MB on the iPhone 17 Pro
> device), and the probe token was a literal in `s8.tsx`, so the spy would have listed that file every time. The
> token is now built at run time and the spy leaves that one file out by name. (2) The spy searched the whole
> shared App Group folder, where Reminders (`group.com.apple.reminders`) and Notes keep their own stores, so a
> probe typed into Reminders would have been listed. The verdict now rests on Gas's group, Gas's data container,
> Gas's own extension container and the device preferences; hits in other apps' containers are listed apart.
> (3) `PRODUCT_NAME` is at `addXCConfigurationList.ts:34`. (4) Pull request 53206 was merged into 53205's branch,
> 53205 into `main`, both on 9 Nov 2026. (5) `expo-widgets` and `expo-sharing` both default to the App Group
> `group.<bundle id>`: in the candidate build they share one group, so the group's preferences plist also holds
> the widget keys of S7.

Prepared 24 Dec 2026 by a read-only subagent. Nothing here was built or run. `expo-sharing` is **not installed**
today, so every `expo-sharing` name below was read from the **registry tarball of 58.0.25** over the CDN
(`https://unpkg.com/expo-sharing@58.0.25/<path>`); everything else from the **installed** packages in
`expo/node_modules`. **No line was compiled.** The Swift patch changes a template that Expo marks experimental; the
config code refuses to prebuild when the template no longer matches.

Worktree: **B** (the one candidate native build). Decides the share-in half of craft unit C12.3. Synthetic text
only: every note typed or shared in this spike is the probe line of §4.4.

## 1. The question, and what the source already answers

Plan rule (§4 Build B and §6): share-in is built "only if S8 passes: no raw text in `UserDefaults`, both URL schemes
kept (ADR-004)"; pass means "a complete-protection file deleted on read and after 24 hours, or memory only".

Read in the 58.0.25 tarball:

| Fact | Where |
|---|---|
| The extension writes every payload, shared **text included**, as JSON into `UserDefaults(suiteName: appGroupId)` under the key `expo-sharing`, then opens `<scheme>://expo-sharing` | `plugin/template-files/ios/ShareIntoViewController.swift:53-55, 79-91, 127-144, 257-265`; `ios/shared/Constants.swift:1` |
| Files (not text) go to `<App Group>/Library/Caches/expo-sharing/<UUID>/<name>` with no protection option; folders older than 24 hours are removed **only when the extension next handles a share** | `ios/shared/ShareIntoFileStore.swift:12, 20, 23-41`; `ShareIntoViewController.swift:64, 235-253` |
| The app reads with `getSharedPayloads()`; `clearSharedPayloads()` removes the defaults key and the whole `Library/Caches/expo-sharing` folder | `ios/SharingModule.swift:63-67, 92-95`; `src/Sharing.ts:42-44, 67-69` |
| The plugin passes `config.scheme` straight into the extension's `Info.plist` as `MainTargetUrlScheme`; the extension reads it `as? String` and calls `fatalError` otherwise | `plugin/src/withShareExtension.ts:37, 79`; `plugin/src/ios/createInfoPlistFile.ts:53`; `ShareIntoViewController.swift:11-16` |
| Gas's `scheme` is an array of two | `expo/app.json` (`"scheme": ["gas-anesthesia", "rork-app"]`) |
| The array defect is an open upstream issue; its fix was closed unmerged on 22 Dec 2026 | `gh issue view 53496 --repo expo/expo` (open, 13 Nov 2026); `gh pr view 53497 --repo expo/expo` (closed, not merged) |
| Defaults when no option is given: text **and one web URL** are accepted; the extension's bundle ID is `<bundle id>.expo-sharing-extension`; the App Group is `group.<bundle id>`; target name `expo-sharing-extension` | `plugin/src/withShareExtension.ts:14, 32-41` (the 24 Dec reports said `.ShareExtension`; the source says otherwise) |
| The share sheet would show the name `expo-sharing-extension`: the extension's `CFBundleDisplayName` is `$(PRODUCT_NAME)`, which is the target name. The plugin has no display-name option | `plugin/src/ios/createInfoPlistFile.ts:55`; `plugin/src/ios/xcode/addXCConfigurationList.ts:34`; `plugin/src/sharingPlugin.types.ts:75-87` |
| The plugin adds the App Group to the main app's entitlements and writes `ExpoShareIntoAppGroupId` into the main `Info.plist`; it also writes `extra.eas.build.experimental.ios.appExtensions` | `plugin/src/ios/withAppGroupId.ts`; `plugin/src/withConfig.ts:48-73` |
| With `expo-widgets` in the same project, Xcode 27 refuses the generated project ("The reference "Info.plist" is a member of more than one group"). Fixed on `main` (pull requests 53205 and 53206, merged 9 Nov 2026) but the 58.0.25 tarball and the `sdk-58` branch still have the old `addPbxGroup` | `gh issue view 52987 --repo expo/expo`; `plugin/src/ios/xcode/addPbxGroup.ts` in the tarball and at `raw.githubusercontent.com/expo/expo/sdk-58/...`; this Mac has Xcode 27.2 (`xcodebuild -version`) |
| Importing `expo-sharing` calls `requireNativeModule('ExpoSharing')` at load, so it throws in a binary without the module | `src/SharingNativeModule.ts` |
| The main app may read and delete files in its App Group through `expo-file-system`: App Group folders are among its permitted folders, taken from the app's entitlements at pod install | `expo/node_modules/expo-modules-core/ios/FileSystemUtilities/FileSystemUtilities.swift:81-87`; `ios/Core/AppContextConfig.swift:14-19`; `ios/Core/AppContext.swift:189` |

**So the answer for the package as shipped is already no:** shared text rests in a `UserDefaults` plist, and the
extension crashes with Gas's two schemes. This spike therefore measures a **patched** hand-off and keeps the stock
behaviour selectable in the same build, so one build shows both:

- **Mode `stock`:** the package's own text path (expected to fail the rule; measured for the record).
- **Mode `file` (default):** the text is written to `<App Group>/Library/Caches/expo-sharing/<UUID>/gas-share-in.txt`
  with `Data.WritingOptions.completeFileProtection`, the defaults entry holds only that file's address, and Gas
  reads the file, deletes it and clears on first read. If the write fails the share is dropped (nothing falls back
  to `UserDefaults`).

Apple names used were read on 24 Dec 2026 in the JSON form of the reference pages: `NSData.WritingOptions`
(`completeFileProtection`), `FileProtectionType` (`complete`), `FileAttributeKey.protectionKey`.

## 2. Files to add (worktree B only, never merged)

### 2.1 Install

`npx expo install expo-sharing` in worktree B (the lead's one install step). Expected `~58.0.25`: the installed
`expo` 58.1.4 pins `~58.0.24` and `expo` 58.1.5 pins `~58.0.25` (both ranges resolve to 58.0.25, the registry's
`latest`). **Do not** add `"expo-sharing"` to `plugins` in `app.json`: the plugin is applied in `app.config.ts`
below, because it must see a single scheme while the app keeps two.

### 2.2 `expo/app.config.ts` (worktree B): three additions

Add to the imports (the file already imports `withEntitlementsPlist, withInfoPlist` from `expo/config-plugins` and
`execSync` from `node:child_process`, `expo/app.config.ts:10-12`):

```ts
import fs from "node:fs";
import path from "node:path";
import { withDangerousMod, withEntitlementsPlist, withInfoPlist, withXcodeProject } from "expo/config-plugins";
```

Add above the default export:

```ts
// ---------------------------------------------------------------- SPIKE S8 (throwaway, never merged)
// expo-sharing 58.0.25: app.plugin.js re-exports plugin/build/withShareExtension, whose plugin is its `default`.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sharingPlugin = require("expo-sharing/app.plugin.js");
const withSharing: (config: ExpoConfig, props: unknown) => ExpoConfig = sharingPlugin.default ?? sharingPlugin;

const SHARE_TARGET = "expo-sharing-extension"; // plugin/src/withShareExtension.ts:14

/** The function put into the extension: text goes to a complete-protection file, never into UserDefaults. */
const GAS_TEXT_PAYLOAD = `
  // SPIKE S8 (Gas): shared text is written to a complete-protection file in the App Group. The defaults entry made
  // from this payload holds the file's address only. Mode "stock" keeps the package's own path, for comparison.
  private func gasTextPayload(_ text: String) -> SharePayload? {
    let mode = UserDefaults(suiteName: appGroupId)?.string(forKey: "gas.spike.s8.mode") ?? "file"
    if mode == "stock" {
      return SharePayload(type: .text, value: text, mimeType: "text/plain", metadata: nil)
    }
    guard let data = text.data(using: .utf8),
      let destinationURL = try? ShareIntoFileStore(appGroupId: appGroupId)?.makeDestination(fileName: "gas-share-in.txt") else {
      return nil
    }
    do {
      try data.write(to: destinationURL, options: .completeFileProtection)
    } catch {
      try? FileManager.default.removeItem(at: destinationURL.deletingLastPathComponent())
      return nil
    }
    return SharePayload(
      type: .file,
      value: destinationURL.absoluteString,
      mimeType: "text/plain",
      metadata: ShareMetadata(originalName: "gas-share-in.txt", size: data.count)
    )
  }
`;

/**
 * Patches the template expo-sharing has just copied into ios/expo-sharing-extension. Registered BEFORE the sharing
 * plugin: the mod added last runs first and then calls the one added before it
 * (@expo/config-plugins build/plugins/withMod.js, withBaseMod and withMod), so this runs after the copy.
 */
const withShareInPatch = (config: ExpoConfig): ExpoConfig =>
  withDangerousMod(config, [
    "ios",
    (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, SHARE_TARGET);
      const swiftPath = path.join(dir, "ShareIntoViewController.swift");
      let swift = fs.readFileSync(swiftPath, "utf8");
      const textPayload =
        /let payload = SharePayload\(\s*type: \.text,\s*value: text,\s*mimeType: "text\/plain",\s*metadata: nil\s*\)\s*continuation\.resume\(returning: payload\)/;
      const marker = "  // MARK: - File Management";
      if (!textPayload.test(swift) || !swift.includes(marker))
        throw new Error("S8: expo-sharing's ShareIntoViewController.swift no longer matches the patch anchors.");
      swift = swift.replace(textPayload, "continuation.resume(returning: self.gasTextPayload(text))");
      swift = swift.replace(marker, `${GAS_TEXT_PAYLOAD}\n${marker}`);
      fs.writeFileSync(swiftPath, swift);
      // The share sheet shows this name; the template's is the target name.
      const plistPath = path.join(dir, "Info.plist");
      const plist = fs.readFileSync(plistPath, "utf8");
      const named = plist.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, "$1Gas$2");
      if (named === plist) throw new Error("S8: CFBundleDisplayName not found in the extension's Info.plist.");
      fs.writeFileSync(plistPath, named);
      return c;
    },
  ]);

/**
 * Xcode 27 refuses a file reference that sits in two groups; expo-sharing 58.0.25 and expo-widgets 58.0.35 can both
 * put "Info.plist" in theirs (expo/expo issue 52987). Ported from the fix on expo's main branch
 * (packages/expo-sharing/plugin/src/ios/xcode/addPbxGroup.ts, copyFileReferencesFromOtherGroups). Registered first,
 * so it runs after every other Xcode-project mod. Harmless when nothing is shared.
 */
const withUniqueGroupFileRefs = (config: ExpoConfig): ExpoConfig =>
  withXcodeProject(config, (c) => {
    const project = c.modResults;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const objects = project.hash.project.objects as Record<string, Record<string, any>>;
    const groups = objects.PBXGroup ?? {};
    const refs = objects.PBXFileReference ?? {};
    const seen = new Set<string>();
    for (const group of Object.values(groups)) {
      if (typeof group !== "object" || !Array.isArray(group.children)) continue;
      for (const child of group.children as { value: string }[]) {
        if (!refs[child.value]) continue; // a sub-group
        if (!seen.has(child.value)) {
          seen.add(child.value);
          continue;
        }
        const uuid = project.generateUuid();
        refs[uuid] = { ...refs[child.value] };
        const comment = refs[`${child.value}_comment`];
        if (comment) refs[`${uuid}_comment`] = comment;
        child.value = uuid;
      }
    }
    return c;
  });

/** The share extension, text only, seeing ONE scheme while the app keeps both (expo/expo issue 53496). */
const withShareIn = (config: ExpoConfig): ExpoConfig => {
  const all = config.scheme;
  const first = Array.isArray(all) ? all[0] : all;
  const patched = withShareInPatch(config);
  const shared = withSharing(
    { ...patched, scheme: first },
    { ios: { enabled: true, activationRule: { supportsText: true } } },
  );
  return { ...shared, scheme: all };
};
// ---------------------------------------------------------------- end SPIKE S8
```

Change the default export so the three run on the finished config (the development variant's `.dev` bundle ID must
already be set, because the plugin derives the App Group and the extension's ID from it):

```ts
export default ({ config }: ConfigContext): ExpoConfig =>
  withShareIn(
    withUniqueGroupFileRefs(
      withReleaseTrim({
        /* ...the existing object, unchanged... */
      } as ExpoConfig),
    ),
  );
```

`tests/updates-config.test.ts` and `tests/runtime-version.test.ts` read this file; they are not run in a throwaway
worktree and are not changed.

### 2.3 Swift in the local module `gas-system` (added to `GasSystemModule.swift` of protocol S9, inside `definition()`)

These give the spike page a view of the App Group without showing the text, and a second way to read the file if
`expo-file-system` refuses the path.

```swift
    // ---- SPIKE S8
    Function("shareInSetMode") { (mode: String) -> Bool in
      guard let group = Self.shareGroupId(), let defaults = UserDefaults(suiteName: group) else {
        return false
      }
      defaults.set(mode, forKey: "gas.spike.s8.mode")
      defaults.synchronize()
      return true
    }

    // What rests in the App Group right now. `probe` is searched for; the text itself is never returned.
    Function("shareInState") { (probe: String) -> [String: Any] in
      guard let group = Self.shareGroupId() else {
        return ["groupId": ""]
      }
      let defaults = UserDefaults(suiteName: group)
      let data = defaults?.data(forKey: "expo-sharing")
      var files: [[String: Any]] = []
      if let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) {
        let root = container.appendingPathComponent("Library/Caches/expo-sharing", isDirectory: true)
        if let walker = FileManager.default.enumerator(at: root, includingPropertiesForKeys: [.isRegularFileKey]) {
          for case let url as URL in walker {
            guard (try? url.resourceValues(forKeys: [.isRegularFileKey]))?.isRegularFile == true else {
              continue
            }
            let attributes = try? FileManager.default.attributesOfItem(atPath: url.path)
            let raw = attributes?[.protectionKey]
            let protection = (raw as? FileProtectionType)?.rawValue ?? (raw as? String) ?? "none reported"
            files.append([
              "path": url.path.replacingOccurrences(of: container.path, with: ""),
              "size": (attributes?[.size] as? Int) ?? 0,
              "protection": protection,
              "holdsProbe": (try? String(contentsOf: url, encoding: .utf8))?.contains(probe) ?? false
            ])
          }
        }
      }
      return [
        "groupId": group,
        "mode": defaults?.string(forKey: "gas.spike.s8.mode") ?? "file",
        "defaultsHasPayload": data != nil,
        "defaultsBytes": data?.count ?? 0,
        "defaultsHoldsProbe": data.flatMap { String(data: $0, encoding: .utf8) }?.contains(probe) ?? false,
        "files": files
      ]
    }

    // Fallback reader: returns each waiting text file's content and deletes the file.
    Function("shareInTake") { () -> [String] in
      guard let group = Self.shareGroupId(),
        let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else {
        return []
      }
      let root = container.appendingPathComponent("Library/Caches/expo-sharing", isDirectory: true)
      var texts: [String] = []
      if let walker = FileManager.default.enumerator(at: root, includingPropertiesForKeys: nil) {
        for case let url as URL in walker where url.lastPathComponent == "gas-share-in.txt" {
          if let text = try? String(contentsOf: url, encoding: .utf8) {
            texts.append(text)
          }
          try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
        }
      }
      return texts
    }
```

and beside `bundledImage(named:)`:

```swift
  private static func shareGroupId() -> String? {
    // Written by expo-sharing's plugin (plugin/src/ios/withAppGroupId.ts:24); read the same way in SharingModule.swift:10.
    return Bundle.main.object(forInfoDictionaryKey: "ExpoShareIntoAppGroupId") as? String
  }
```

Add to the `GasSystem` type in `expo/features/dev/spikeQuickAction.ts`:

```ts
  shareInSetMode(mode: "file" | "stock"): boolean;
  shareInState(probe: string): {
    groupId: string;
    mode?: string;
    defaultsHasPayload?: boolean;
    defaultsBytes?: number;
    defaultsHoldsProbe?: boolean;
    files?: { path: string; size: number; protection: string; holdsProbe: boolean }[];
  };
  shareInTake(): string[];
```

### 2.4 `expo/app/expo-sharing.tsx` (the address the extension opens)

The extension opens `gas-anesthesia://expo-sharing`; `expo/app/+native-intent.tsx:21-33` turns that into the route
`/expo-sharing`.

```tsx
/** SPIKE S8 (throwaway): the share extension opens <scheme>://expo-sharing; send it to the spike page. */
import React from "react";
import { Redirect } from "expo-router";

export default function ExpoSharingArrival() {
  return <Redirect href={"/spike/s8?arrived=1" as never} />;
}
```

### 2.5 `expo/app/spike/s8.tsx` (deep link `gas-anesthesia://spike/s8`)

```tsx
/** SPIKE S8 (throwaway): shares a synthetic probe out, then shows where a shared-in text rests and takes it once. */
import React, { useCallback, useState } from "react";
import { Platform, Pressable, ScrollView, Share, Text } from "react-native";
import { requireOptionalNativeModule } from "expo";
import { File } from "expo-file-system";
import { useLocalSearchParams } from "expo-router";
import { gasSystem } from "../../features/dev/spikeQuickAction";

// Corrected: built at run time so the token is not a literal in the bundle (the dev client caches the bundle's text
// in the data container, which the Mac-side spy searches).
const TOKEN = ["GASPROBE", "S8", "7Q4ZKX"].join("-");
const PROBE = `${TOKEN} synthetic note: 64M lap chole, GA, Dr Patel`;

type SharingApi = typeof import("expo-sharing");
// Optional-module lookup before the import that would throw on a binary without it (rules-block rule 18).
const Sharing: SharingApi | null =
  Platform.OS === "ios" && requireOptionalNativeModule("ExpoSharing") != null
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require("expo-sharing") as SharingApi)
    : null;

function Btn({ id, title, onPress }: { id: string; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" testID={id} onPress={onPress} style={{ minHeight: 48, justifyContent: "center", backgroundColor: "#006D66", paddingHorizontal: 16, borderRadius: 12 }}>
      <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>{title}</Text>
    </Pressable>
  );
}

export default function SpikeS8() {
  const params = useLocalSearchParams<Record<string, string>>();
  const [out, setOut] = useState("idle");
  const show = (label: string, value: unknown) => {
    console.log(`[S8] ${label}`, JSON.stringify(value));
    setOut(`${label}\n${JSON.stringify(value, null, 2)}`);
  };

  /** What is waiting, without the text: kinds, lengths and whether the probe token is in the defaults entry. */
  const state = useCallback(() => {
    const payloads = Sharing ? Sharing.getSharedPayloads() : [];
    return {
      payloads: payloads.map((p) => ({
        shareType: p.shareType,
        mimeType: p.mimeType,
        valueLength: p.value.length,
        valueHoldsProbe: p.value.includes(TOKEN),
        valueIsFileAddress: p.value.startsWith("file:"),
      })),
      group: gasSystem ? gasSystem.shareInState(TOKEN) : "no GasSystem module",
    };
  }, []);

  const take = useCallback(async () => {
    if (!Sharing) return show("take", "no ExpoSharing module");
    const texts: { via: string; matchesProbe: boolean; length: number }[] = [];
    for (const p of Sharing.getSharedPayloads()) {
      if (p.shareType === "text") {
        texts.push({ via: "UserDefaults (stock)", matchesProbe: p.value === PROBE, length: p.value.length });
      } else if (p.shareType === "file" && p.value.startsWith("file:")) {
        try {
          const file = new File(p.value);
          const text = await file.text();
          if (file.exists) file.delete();
          texts.push({ via: "expo-file-system", matchesProbe: text === PROBE, length: text.length });
        } catch (e) {
          const fallback = gasSystem ? gasSystem.shareInTake() : [];
          texts.push({
            via: `gas-system fallback after: ${e instanceof Error ? e.message : String(e)}`,
            matchesProbe: fallback[0] === PROBE,
            length: fallback[0]?.length ?? 0,
          });
        }
      }
    }
    Sharing.clearSharedPayloads();
    show("take", { texts, after: state() });
  }, [state]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#FFFFFF" }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "700" }}>
        Spike S8: share-in
      </Text>
      <Text testID="s8-modules">
        ExpoSharing {Sharing ? "present" : "absent"} · GasSystem {gasSystem ? "present" : "absent"} · arrived by the extension: {params.arrived ?? "no"}
      </Text>
      <Btn id="s8-mode-file" title="Mode: file (patched)" onPress={() => show("mode", gasSystem?.shareInSetMode("file"))} />
      <Btn id="s8-mode-stock" title="Mode: stock (UserDefaults)" onPress={() => show("mode", gasSystem?.shareInSetMode("stock"))} />
      <Btn id="s8-share-out" title="Share the probe out" onPress={() => void Share.share({ message: PROBE })} />
      <Btn id="s8-state" title="State (no read)" onPress={() => show("state", state())} />
      <Btn id="s8-take" title="Take (read, delete, clear)" onPress={() => void take()} />
      <Btn id="s8-clear" title="Clear only (the launch step)" onPress={() => (Sharing?.clearSharedPayloads(), show("clear", state()))} />
      <Text testID="s8-out" selectable style={{ fontFamily: "Menlo", fontSize: 12 }}>
        {out}
      </Text>
    </ScrollView>
  );
}
```

Nothing on this page auto-reads on arrival, on purpose: the text has to rest so its resting place can be inspected.
The real feature reads at once (C12.3: "the payload removed on first read and at every launch").

## 3. What the ONE candidate native build must already contain for S8

| Item | Value |
|---|---|
| Package | `expo-sharing@~58.0.25` (resolves to 58.0.25) |
| Plugin options | applied in `app.config.ts` (§2.2), not in `app.json`: `{ ios: { enabled: true, activationRule: { supportsText: true } } }`; `appGroupId` and `extensionBundleIdentifier` left to the defaults, which for the development variant are `group.app.rork.anesthassist-medical-suite.dev` and `app.rork.anesthassist-medical-suite.dev.expo-sharing-extension` |
| Extension source | the package's `ShareIntoViewController.swift` **with the §2.2 patch** (`gasTextPayload`, mode flag `gas.spike.s8.mode`), and `CFBundleDisplayName` "Gas" in the extension's `Info.plist` |
| Xcode project | `withUniqueGroupFileRefs` (needed with `expo-widgets` under Xcode 27.2) |
| Entitlements | `com.apple.security.application-groups` with the group, on the app and on the extension (the plugin writes both). The simulator needs no provisioning for it; a phone build needs the owner's interactive EAS run |
| Info.plist keys (app) | `ExpoShareIntoAppGroupId` (plugin); `CFBundleURLTypes` with **both** schemes (Expo's own scheme step, from the array left in the config) |
| Info.plist keys (extension) | `MainTargetUrlScheme` = the string `gas-anesthesia`; `AppGroupId`; `NSExtensionActivationRule` = `{ NSExtensionActivationSupportsText: true }` only |
| Swift functions in `gas-system` | `shareInSetMode(mode)`, `shareInState(probe)`, `shareInTake()` (§2.3) |
| Route files (bundle, can change after the build) | `app/expo-sharing.tsx`, `app/spike/s8.tsx` |

`CFBundleDocumentTypes` for plain text ("Open in Gas") is a separate C12.3 item, not measured by S8. If the lead
wants it in the same build for a first look, the keys are `CFBundleDocumentTypes` with `CFBundleTypeName`,
`LSHandlerRank`, `LSItemContentTypes: ["public.plain-text"]` (key names read on Apple's `CFBundleDocumentTypes`
page; the type identifier and the rank value were **not read today**), and nothing in `+native-intent.tsx` handles a
`file:` address yet (`expo/app/+native-intent.tsx:21-33` would turn it into a route that does not exist).

## 4. Steps

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2), "iPhone 17 Pro"
`2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2), "iPhone 18 Pro Max" `F4E203EA-E1C5-42AE-9F9A-46C4D268348D`
(iOS 27.2). Run §4.2 to §4.6 on iPhone 17 Pro and on iPhone 18 Pro Max (the open-the-app step is the one Apple may
change between versions); §4.2 and §4.4 once on Gas SE.

### 4.1 After prebuild, before the build (minutes, no simulator)

```sh
cd <worktree B>/expo
xcodebuild -list -project ios/*.xcodeproj            # must list the app, expo-sharing-extension and the widget target; no "more than one group" error
grep -c "gasTextPayload" ios/expo-sharing-extension/ShareIntoViewController.swift      # 2 (the call and the function); 0 means the patch ran before the copy
plutil -p ios/expo-sharing-extension/Info.plist | grep -E "MainTargetUrlScheme|AppGroupId|CFBundleDisplayName|NSExtensionActivation"
#   MainTargetUrlScheme => "gas-anesthesia" (a string, not an array); only NSExtensionActivationSupportsText
plutil -p ios/*/Info.plist | grep -A4 CFBundleURLSchemes | grep -E "gas-anesthesia|rork-app"   # both
grep -A3 "application-groups" ios/*/*.entitlements ios/expo-sharing-extension/*.entitlements
```

If the patch count is 0, swap the order inside `withShareIn` (apply `withShareInPatch` after `withSharing`) and
prebuild again; say so in the result.

### 4.2 Both schemes still open Gas

```sh
BUNDLE=app.rork.anesthassist-medical-suite.dev
xcrun simctl openurl "$UDID" "gas-anesthesia://spike/s8"    # the page opens
xcrun simctl openurl "$UDID" "rork-app://spike/s8"          # the page opens
APP=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" app)
plutil -p "$APP/Info.plist" | grep -A5 CFBundleURLSchemes
plutil -p "$APP/PlugIns/expo-sharing-extension.appex/Info.plist" | grep -E "MainTargetUrlScheme|CFBundleDisplayName"
```

### 4.3 Paths for the spy

```sh
GROUP=group.$BUNDLE
G=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" "$GROUP")       # the App Group container
DATA=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)
DEV=~/Library/Developer/CoreSimulator/Devices/$UDID/data
TOKEN=GASPROBE-S8-7Q4ZKX          # in the shell only; the app builds it at run time
# Gas's own share-extension container (PluginKitPlugin holds every app's extensions; pick Gas's by its metadata):
EXT=$(for d in "$DEV"/Containers/Data/PluginKitPlugin/*/; do
  plutil -p "$d.com.apple.mobile_container_manager.metadata.plist" 2>/dev/null | grep -q "$BUNDLE.expo-sharing-extension" && echo "$d"; done | head -1)
echo "extension container: ${EXT:-not created yet (it appears after the extension has run once)}"
# The verdict: Gas's group, Gas's data, Gas's extension, the device preferences. The dev client's cached bundle is left out by name.
spy() { sleep 3; grep -r -l -a "$TOKEN" "$G" "$DATA" ${EXT:+"$EXT"} "$DEV/Library/Preferences" 2>/dev/null | grep -v '/tmp/ReactNativeDevBundle.js$' | sort -u; }
# For the record only, never for the verdict: the source app's own copy (Reminders, Notes) and anything else on the device.
spy_others() { grep -r -l -a "$TOKEN" "$DEV/Containers/Shared/AppGroup" "$DEV/Containers/Data" 2>/dev/null | grep -v -e "^$G" -e "^$DATA" ${EXT:+-e "^$EXT"} | sort -u; }
# Proof that the exclusion hides nothing: the cached bundle must not hold the token now that it is built at run time.
grep -c -a "$TOKEN" "$DATA/tmp/ReactNativeDevBundle.js" 2>/dev/null    # expect 0 (or no such file on a Release build)
```

`spy` prints every file that holds the probe token in Gas's App Group, Gas's own container, Gas's extension
container and the device's preferences folder. The 3 second wait lets the preferences daemon write. Re-run the
`EXT=` line after the first share (the container may not exist before). Say in the result that
`tmp/ReactNativeDevBundle.js` was left out and what the last `grep -c` printed. `spy_others` lists the copy the
source app keeps (a reminder typed into Reminders lives in `group.com.apple.reminders`); it is reported, not judged.

### 4.4 Mode `file` (the candidate)

1. Open `gas-anesthesia://spike/s8`. Tap "Mode: file (patched)", then "Clear only". Run `spy`: **no output**. This
   is the baseline; if it prints anything, stop and find out what before judging a later step.
2. Tap "Share the probe out". In the share sheet choose **Gas** (the extension). If Gas does not appear in a sheet
   opened by Gas itself (whether iOS lists an app's own extension there was **not read**), share from another app:
   type the probe line (§2.5, `PROBE`) into the Reminders app as a reminder's title, select the text and choose
   Share from the edit menu. Record which source was used. If neither offers Gas, that is a result: write down
   what the sheet listed and stop S8 there.
3. The extension opens Gas at `/expo-sharing`, which lands on the spike page with "arrived by the extension: 1".
   Record whether that happened (yes or no per device; this is the step Expo's docs call not supported by Apple).
4. **Text at rest, before any read.** Tap "State (no read)" and run `spy`. Record both. Expected:
   `payloads: [{ shareType: "file", valueHoldsProbe: false, valueIsFileAddress: true }]`,
   `defaultsHoldsProbe: false`, one file `…/Library/Caches/expo-sharing/<UUID>/gas-share-in.txt` with
   `holdsProbe: true`; `spy` prints exactly that one file.
5. Tap "Take (read, delete, clear)". Expected `texts: [{ via: "expo-file-system", matchesProbe: true }]`, and in
   `after`: no payload, no file. Run `spy`: **no output**. If `via` is the fallback, record the error text: it
   means C12.3 reads through `gas-system`, not `expo-file-system`.
6. **Killed app.** Kill Gas (`xcrun simctl terminate "$UDID" "$BUNDLE"`), share the probe again from the other app
   (Reminders), let the extension start Gas cold. Repeat 4 and 5.
7. **Not taken, then relaunch.** Share again, do not tap Take, kill Gas, open it from its icon, open the spike page,
   tap "Clear only" (this is what the launch step will call). `spy`: no output.
8. **The 24 hour sweep.** Share again and do not take. Age the folder on the Mac:
   `D=$(dirname "$(spy | head -1)"); SetFile -d "01/01/2026 00:00:00" "$D"; stat -f "%SB" "$D"` (the birth date must
   now read 1 Jan 2026; `ShareIntoFileStore.removeStaleFiles` compares the folder's creation date). Share once more. (`dirname` of the
   first `spy` line is the UUID folder only when that line is `gas-share-in.txt`; check it.)
   `ls "$G/Library/Caches/expo-sharing"` must show one folder, the new one. If `SetFile` cannot change the date,
   write "24 hour sweep: not measured" and do not guess.
9. **A URL or an image is not accepted.** In Safari, share a page: Gas must be absent from the sheet (text-only rule).

### 4.5 Mode `stock` (for the record)

Tap "Mode: stock", share the probe, tap "State (no read)", run `spy`. Expected (from the source): `shareType:
"text"`, `valueHoldsProbe: true`, `defaultsHoldsProbe: true`, and `spy` prints a preferences plist. Write its path
down: that is where the package as shipped keeps a shared note. Then "Take" and `spy` again (no output expected),
and set the mode back to `file`.

### 4.6 Out, not only in (the Build A use)

From the spike page nothing more is needed for share-out; S10's route covers handing a file to the share sheet. One
observation to record here because it shows on this build: a share sheet opened from a development build on iOS 26
may be drawn as a small corner popover (`gh issue view 46476 --repo expo/expo`, reported on SDK 56 with React
Native's `Share.share`, closed without a reproduction; whether SDK 58 still does it was not read). If it is small,
say so and treat it as a dev-client artefact to recheck on a TestFlight build.

iOS 18: open until the owner installs the runtime. The whole of §4.4 needs one run there (the open-the-app step and
the App Group file read are the version-sensitive parts).

## 5. Go / no-go

**Go for share-in in C12.3, through the patched hand-off,** when on iPhone 17 Pro (iOS 26.2) and iPhone 18 Pro Max
(iOS 27.2), in mode `file`:

1. at rest (step 4): `spy` finds the probe in **exactly 1** file, the `gas-share-in.txt` under the App Group's
   `Library/Caches/expo-sharing`, and in **0** preferences plists; `defaultsHoldsProbe` is false;
2. after Take (step 5), after the killed-app run (6) and after the relaunch clear (7): `spy` finds **0** files;
3. the extension opened Gas in **every** attempt (warm and killed), and the text read back equals the probe;
4. both `gas-anesthesia://spike/s8` and `rork-app://spike/s8` open the page, and the built `Info.plist` lists both;
5. a web page cannot be shared to Gas (step 9);
6. the build did not need a change to `app.json`'s `scheme`.

**No-go** (C12.3 ships Open in Gas only; the share extension stays out of Build B) when any of 1 to 4 fails on either
system version, or when the extension cannot open Gas on iOS 27.2. A failure of 3 on iOS 27.2 only is still a no-go:
the route would break for testers on the current system.

**Known before the run, and part of the verdict either way:**

- The package as shipped fails the rule (text in `UserDefaults`; crash with two schemes). A go means Gas carries a
  patch to an experimental template and a scheme wrapper, both re-checked at every `expo-sharing` bump (the config
  code throws when the anchors move).
- "Deleted after 24 hours" is only as strong as this: the sweep runs when the extension handles the **next** share,
  and Gas clears at every launch. A note shared and never opened, with no later share, stays until one of those
  happens. Complete protection is what covers that gap while the phone is locked; that class cannot be seen on a
  simulator (§6).
- The first phone build with the extension needs the owner at the keyboard (a new App ID and the App Group).

## 6. What a simulator cannot show (phone checks, never marked done)

- **The protection class.** The simulator does not enforce data protection, and `shareInState`'s `protection` field
  is expected to read "none reported" there. On a phone (Build B): the field must read
  `NSFileProtectionComplete` for `gas-share-in.txt`, and a share made while the phone is locked must either fail
  closed or succeed without the app reading until unlock. Never marked done by a session.
- Sharing from Messages, Mail and the hospital's schedule app; what the sheet shows as the extension's name and icon.
- Whether the development variant and the store app, both installed, fight over `gas-anesthesia://` (they share both
  schemes; the extension of one could open the other).
- App Review's view of an extension that opens its app (Expo's page: not officially supported by Apple).
- EAS credentials for the extension's App ID and the App Group.
