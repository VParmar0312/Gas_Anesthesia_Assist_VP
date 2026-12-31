// Reference only: the share-in part of the spike's expo/app.config.ts, as built and run (ops/spikes/NATIVE.md, "Share a note into Gas").
// Remove the "stock" branch and the gas.spike.s8.mode key before anything of this ships (row S-837).
import fs from "node:fs";
import path from "node:path";
import type { ExpoConfig } from "expo/config";
import { withDangerousMod, withXcodeProject } from "expo/config-plugins";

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

// The default export ran them on the finished config (the development variant's bundle ID must already be set):
//   withShareIn(withUniqueGroupFileRefs(withReleaseTrim({ ... } as ExpoConfig)))
