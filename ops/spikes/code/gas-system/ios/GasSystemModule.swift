import Darwin
import ExpoModulesCore
import UIKit
import Vision

// One module for the C0b candidate build. Sections: S12 (launch readout), S9a (quick actions), S9b (board
// recognition and the file list), S8 (share-in view). Throwaway; never merged.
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

    // ---- S12 (protocol-S12.md 3.3)
    // Wall-clock time the kernel recorded for this process, in milliseconds since 1970. -1 when it cannot be read.
    Function("processStartMs") { () -> Double in
      return gasProcessStartMs()
    }

    // The process's physical footprint in bytes (what iOS counts against the app's memory limit). -1 on failure.
    Function("memoryFootprintBytes") { () -> Double in
      return gasMemoryFootprintBytes()
    }

    // ---- S9a (protocol-S9.md 3.5)
    // Returns { pending: false } or { pending: true, type, atMs, msAfterLaunch, applicationState }, once.
    Function("takeQuickAction") { () -> [String: Any] in
      return QuickActionStore.shared.take()
    }

    Function("quickActionLog") { () -> [String: Any] in
      return QuickActionStore.shared.snapshot()
    }

    // ---- S9b (protocol-S9.md 3.5)
    // Reads a PNG from the module's read-only resource bundle, recognises its text on the device and returns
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

    // ---- S8 (protocol-S8.md 2.3)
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

  private static func shareGroupId() -> String? {
    // Written by expo-sharing's plugin (plugin/src/ios/withAppGroupId.ts); read the same way in SharingModule.swift.
    return Bundle.main.object(forInfoDictionaryKey: "ExpoShareIntoAppGroupId") as? String
  }
}

// S12: if `info.kp_proc.p_starttime` does not compile on an SDK, the field is `info.kp_proc.p_un.__p_starttime`
// (both spellings typechecked against iPhoneSimulator27.2.sdk by the checker). Record which one was needed.
private func gasProcessStartMs() -> Double {
  var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, getpid()]
  var info = kinfo_proc()
  var size = MemoryLayout<kinfo_proc>.stride
  let result = sysctl(&mib, UInt32(mib.count), &info, &size, nil, 0)
  if result != 0 || size == 0 {
    return -1
  }
  let start = info.kp_proc.p_starttime
  return Double(start.tv_sec) * 1000.0 + Double(start.tv_usec) / 1000.0
}

private func gasMemoryFootprintBytes() -> Double {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
  let result = withUnsafeMutablePointer(to: &info) { pointer in
    pointer.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { rebound in
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), rebound, &count)
    }
  }
  if result != KERN_SUCCESS {
    return -1
  }
  return Double(info.phys_footprint)
}
