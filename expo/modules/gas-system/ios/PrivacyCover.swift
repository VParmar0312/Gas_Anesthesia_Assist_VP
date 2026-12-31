import UIKit

/// S-891 (D-151): a blank page over every window and sheet of Gas while it is not in front, put up before iOS draws the
/// next frame, where JavaScript's cover (features/AppLock.tsx) came up to a third of a second later. JavaScript's own is
/// still drawn under it. Touches go through it and it is never the key window, so a field keeps the cursor. Face ID, the
/// passcode and iOS's own questions are drawn by iOS over the whole app, this page too.
@MainActor
final class PrivacyCover: NSObject {
  /// How long it waits for JavaScript once Gas is in front.
  static let limit: TimeInterval = 1
  /// The highest that UIKit takes, over every window of the app. The keyboard's is as high, and stays drawn over the cover
  /// (seen on iOS 26.2). It shows no typed word: autocorrection is off in the fields that hold a case (components/ui/Field.tsx).
  static let level = UIWindow.Level(rawValue: 10_000_000)

  private var rule = CoverRule()
  private var color = UIColor.systemBackground
  private var window: UIWindow?

  func start() {
    let center = NotificationCenter.default
    // Selectors run at once, in the turn of the run loop that iOS says it in. The first of each two does the work.
    for name in [UIScene.willDeactivateNotification, UIApplication.willResignActiveNotification, UIApplication.didEnterBackgroundNotification] {
      center.addObserver(self, selector: #selector(left), name: name, object: nil)
    }
    center.addObserver(self, selector: #selector(came), name: UIApplication.didBecomeActiveNotification, object: nil)
  }

  func stop() {
    NotificationCenter.default.removeObserver(self)
    rule = CoverRule()
    draw()
  }

  func want(_ wanted: Bool, _ color: UIColor) {
    rule.wanted = wanted
    self.color = color
  }

  func pageReady() {
    rule.pageReady()
    draw()
  }

  @objc private func left() {
    rule.left()
    draw()
  }

  @objc private func came() {
    rule.came()
    guard rule.up else { return }
    let turn = rule.turn
    DispatchQueue.main.asyncAfter(deadline: .now() + Self.limit) { [weak self] in
      self?.rule.timeUp(turn)
      self?.draw()
    }
  }

  private func draw() {
    if rule.up == (window != nil) { return }
    guard rule.up else {
      window?.isHidden = true
      window = nil
      return
    }
    let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
    guard let scene = scenes.first(where: { $0.session.role == .windowApplication }) else { return }
    let page = UIViewController()
    page.view.backgroundColor = color
    page.view.accessibilityElementsHidden = true
    let cover = UIWindow(windowScene: scene)
    cover.windowLevel = Self.level
    cover.isUserInteractionEnabled = false
    cover.rootViewController = page
    cover.isHidden = false
    window = cover
    CATransaction.flush()
  }
}
