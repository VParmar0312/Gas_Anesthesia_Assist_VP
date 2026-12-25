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
