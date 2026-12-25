import ExpoModulesCore
import UIKit

public class GasSystemAppDelegateSubscriber: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Evidence for the plan's claim: under the scene life cycle this launch option is expected to be absent.
    // `.shortcutItem` is deprecated from iOS 26.0 (a warning). It is used because the raw key string was not read.
    QuickActionStore.shared.didFinishLaunching(launchOptionHadShortcut: launchOptions?[.shortcutItem] != nil)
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
